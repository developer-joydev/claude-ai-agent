import Memory from "../../models/memory.model.js";

const STOP_WORDS = new Set([
  "about",
  "after",
  "again",
  "also",
  "and",
  "are",
  "because",
  "been",
  "being",
  "between",
  "but",
  "can",
  "could",
  "did",
  "does",
  "for",
  "from",
  "had",
  "has",
  "have",
  "here",
  "how",
  "into",
  "its",
  "just",
  "more",
  "most",
  "not",
  "our",
  "out",
  "over",
  "she",
  "should",
  "some",
  "such",
  "than",
  "that",
  "their",
  "them",
  "then",
  "there",
  "these",
  "they",
  "this",
  "those",
  "through",
  "was",
  "were",
  "what",
  "when",
  "where",
  "which",
  "who",
  "will",
  "with",
  "would",
  "you",
  "your",
]);

const tokenize = (value) => {
  return (
    value
      .toLowerCase()
      .match(/[a-z0-9]+/g)
      ?.filter((word) => word.length > 2 && !STOP_WORDS.has(word)) ?? []
  );
};

export const saveMemory = async ({
  userId,
  content,
  category = "general",
  sourceConversationId = null,
}) => {
  const normalizedContent = content.trim();
  if (!userId || !normalizedContent) {
    throw new Error("User ID and memory content are required");
  }

  return Memory.findOneAndUpdate(
    { userId, content: normalizedContent },
    {
      $set: { category, sourceConversationId, isActive: true },
      $setOnInsert: { userId, content: normalizedContent },
    },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );
};

export const getRelevantMemories = async ({ userId, query, limit = 5 }) => {
  if (!userId || !query?.trim()) {
    return [];
  }

  const memories = await Memory.find({ userId, isActive: true })
    .sort({ updatedAt: -1 })
    .limit(100)
    .lean();
  const queryWords = new Set(tokenize(query));

  const rankedMemories = memories
    .map((memory) => {
      const memoryWords = new Set(tokenize(memory.content));
      const overlap = [...memoryWords].filter((word) =>
        queryWords.has(word),
      ).length;

      return {
        ...memory,
        relevanceScore: overlap,
      };
    })
    .filter((memory) => memory.relevanceScore > 0)
    .sort(
      (a, b) =>
        b.relevanceScore - a.relevanceScore ||
        new Date(b.updatedAt) - new Date(a.updatedAt),
    )
    .slice(0, limit);

  if (rankedMemories.length > 0) {
    await Memory.updateMany(
      { _id: { $in: rankedMemories.map((memory) => memory._id) } },
      { $set: { lastAccessedAt: new Date() } },
    );
  }

  return rankedMemories;
};

export const getAllMemories = async ({ userId }) => {
  if (!userId) {
    throw new Error("User ID is required");
  }

  return Memory.find({ userId, isActive: true }).sort({ updatedAt: -1 }).lean();
};

export const deleteMemory = async ({ userId, memoryId }) => {
  if (!userId || !memoryId) {
    throw new Error("User ID and memory ID are required");
  }

  const memory = await Memory.findOneAndUpdate(
    { userId, _id: memoryId },
    { $set: { isActive: false } },
    { returnDocument: "after" },
  );

  return Boolean(memory);
};

export default {
  saveMemory,
  getRelevantMemories,
  getAllMemories,
  deleteMemory,
};
