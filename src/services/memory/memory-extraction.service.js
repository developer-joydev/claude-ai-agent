import { aiConfig } from "../../config/ai.config.js";
import claudeProvider from "../ai/claude.provider.js";
import { saveMemory } from "./memory.service.js";

const MEMORY_SIGNAL_REGEX =
  /\b(remember|i prefer|i like|i work|i am|i'm|my goal|my project|my role|my profession)\b/i;

const EXTRACTION_SYSTEM_PROMPT = `
You are a memory extraction service.

Your job is to identify stable, useful facts explicitly stated by the user.

Only extract facts that:
- Were explicitly stated by the user
- Are likely to remain useful in future conversations
- Are not temporary or conversational noise
- Do not contain passwords, API keys, tokens, secrets, or credentials
- Do not contain sensitive personal information

Allowed categories:
- professional
- preference
- project
- general

Return ONLY valid JSON.

Required format:

{
  "memories": [
    {
      "content": "short factual statement",
      "category": "professional"
    }
  ]
}

If there are no useful memories, return:

{
  "memories": []
}

Do not wrap the JSON in markdown code fences.
Do not add explanations before or after the JSON.
`;

function extractJson(text) {
  if (!text || typeof text !== "string") {
    return null;
  }

  const trimmed = text.trim();

  // Best case: Claude returned pure JSON.
  try {
    return JSON.parse(trimmed);
  } catch {
    // Continue with fallback parsing.
  }

  // Fallback: remove markdown code fences if Claude added them.
  const withoutCodeFence = trimmed
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(withoutCodeFence);
  } catch {
    // Continue with object extraction.
  }

  // Last fallback: locate the first JSON object.
  const start = withoutCodeFence.indexOf("{");
  const end = withoutCodeFence.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    return null;
  }

  try {
    return JSON.parse(withoutCodeFence.slice(start, end + 1));
  } catch {
    return null;
  }
}

export async function extractAndSaveMemories({
  userId,
  conversationId,
  userMessage,
  assistantResponse,
}) {
  if (!userMessage || typeof userMessage !== "string") {
    return [];
  }

  // Avoid sending every normal conversation message to Claude.
  if (!MEMORY_SIGNAL_REGEX.test(userMessage)) {
    return [];
  }

  try {
    console.log("[Memory] Extracting memories...");

    const result = await claudeProvider.generateResponse({
      system: EXTRACTION_SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: JSON.stringify({
            userMessage,
            assistantResponse,
          }),
        },
      ],
      model: aiConfig.model,
      maxTokens: 500,
    });

    console.log("[Memory] Claude extraction response:", result.message);

    const parsed = extractJson(result.message);

    if (!parsed) {
      console.error(
        "[Memory] Failed to parse Claude extraction response as JSON.",
      );

      return [];
    }

    if (!Array.isArray(parsed.memories)) {
      console.error(
        "[Memory] Extraction response does not contain a memories array:",
        parsed,
      );

      return [];
    }

    const memories = parsed.memories
      .filter(
        (memory) =>
          memory &&
          typeof memory.content === "string" &&
          typeof memory.category === "string",
      )
      .filter((memory) =>
        ["professional", "preference", "project", "general"].includes(
          memory.category,
        ),
      )
      .slice(0, 5);

    const savedMemories = [];

    for (const memory of memories) {
      const saved = await saveMemory({
        userId,
        content: memory.content.trim(),
        category: memory.category,
        sourceConversationId: conversationId,
      });

      savedMemories.push(saved);
    }

    console.log(`[Memory] Saved ${savedMemories.length} memory/memories.`);

    return savedMemories;
  } catch (error) {
    console.error("[Memory] Extraction failed:", error);
    return [];
  }
}
