/**
 * Claude Service
 * Provides a simple interface for generating responses using Claude
 */
import { aiConfig } from "../config/ai.config.js";
import claudeProvider from "./ai/claude.provider.js";

export async function generateResponse({ messages }) {
  return claudeProvider.generateResponse({
    model: aiConfig.model,
    maxTokens: aiConfig.maxTokens,
    system: aiConfig.systemPrompt,
    messages,
  });
}

export default {
  generateResponse,
};
