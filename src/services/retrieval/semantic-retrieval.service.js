import mongoose from "mongoose";
import { performance } from "node:perf_hooks";
import logger from "../../utils/logger.js";

import { AGENT_SECURITY } from "../../config/agent-security.config.js";
import { env } from "../../config/env.js";
import DocumentChunk from "../../models/document-chunk.model.js";
import { generateEmbedding } from "../embeddings/voyage.service.js";

const VECTOR_INDEX_NAME = "document_chunks_vector_index";

const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 20; // not used as implemented RAG context budget

export const retrieveRelevantChunks = async ({
  query,
  userId,
  documentId,
  limit = DEFAULT_LIMIT,
  dependencies = {},
}) => {
  if (!query || typeof query !== "string" || !query.trim()) {
    throw new Error("Search query is required.");
  }

  if (!userId) {
    throw new Error("User ID is required for document retrieval.");
  }

  // Added retrieval observability
  const retrievalStartedAt = performance.now();

  logger.info({
    event: "rag_retrieval_started",
    userId: userId.toString(),
    documentScoped: Boolean(documentId),
  });

  const embeddingGenerator =
    dependencies.generateEmbedding ?? generateEmbedding; // added to cover test dependencies

  const aggregateChunks =
    dependencies.aggregateChunks ??
    ((pipeline) => DocumentChunk.aggregate(pipeline)); // added to cover test dependencies

  const normalizedLimit = Math.min(
    Math.max(Number(limit) || DEFAULT_LIMIT, 1),
    AGENT_SECURITY.maxRetrievedChunks,
  );

  // Validate an optional document ID before using it as a filter.
  if (documentId && !mongoose.Types.ObjectId.isValid(documentId)) {
    throw new Error("Invalid document ID.");
  }

  // Generate an embedding specifically for a search query.
  const queryVector = await embeddingGenerator(query.trim(), "query");

  if (
    !Array.isArray(queryVector) ||
    queryVector.length !== Number(env.VOYAGE_EMBEDDING_DIMENSIONS)
  ) {
    throw new Error("Invalid query embedding dimensions.");
  }

  // Always scope retrieval to the current user.
  const filter = {
    userId: { $eq: userId },
  };

  // Optionally restrict retrieval to one uploaded document.
  if (documentId) {
    filter.documentId = {
      $eq: new mongoose.Types.ObjectId(documentId),
    };
  }

  const results = await aggregateChunks([
    {
      $vectorSearch: {
        // The $vectorSearch stage must be the first stage in this aggregation pipeline
        index: VECTOR_INDEX_NAME,
        path: "embedding",
        queryVector,
        numCandidates: Math.max(normalizedLimit * 20, 100), //numCandidates controls how many candidate vectors MongoDB considers before returning the requested number of results. We're starting with at least 100 candidates
        limit: normalizedLimit,
        filter,
      },
    },
    {
      $lookup: {
        from: "documents",
        localField: "documentId",
        foreignField: "_id",
        as: "document",
      },
    },
    {
      $unwind: {
        path: "$document",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $project: {
        _id: 1,
        documentId: 1,
        chunkIndex: 1,
        content: 1,
        metadata: 1,
        documentName: "$document.originalName",
        score: {
          $meta: "vectorSearchScore",
        },
      },
    },
  ]);

  logger.info({
    event: "rag_retrieval_completed",
    userId: userId.toString(),
    resultCount: results.length,
    durationMs: Math.round(performance.now() - retrievalStartedAt),
  });

  return results;
};
