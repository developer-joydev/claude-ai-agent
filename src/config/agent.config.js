import { aiConfig } from "./ai.config.js";

export const agentConfig = {
  assistant: {
    id: "assistant",
    name: "AI Assistant",
    description:
      "A general purpose AI assistant that can answer questions and perform tasks",
    provider: aiConfig.provider,
    model: aiConfig.model,
    maxTokens: aiConfig.maxTokens,
    instructions: `
    You are a helpful AI assistant.
    Your responsibilities:
    - Understand the user's request.
    - Provide accurate and useful answers.
    - Use the available conversation history when relevant.
    - Ask clarifying questions when necessary.
    - Be honest when you are uncertain.
    - Never invent facts or claim to have performed actions you did not perform.  
    `.trim(),
    limits: {
      maxMessages: 20,
      maxToolIterations: 5, // maximum number of tool iterations per request to avoid infinite loops
    },
  },
};
