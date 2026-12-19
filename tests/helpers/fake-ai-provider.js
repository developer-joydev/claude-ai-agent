export function createFakeAIProvider({
  response = "This is a test response.",
} = {}) {
  return {
    async generateResponse() {
      return {
        content: [
          {
            type: "text",
            text: response,
          },
        ],
        stopReason: "end_turn",
        usage: {
          inputTokens: 10,
          outputTokens: 5,
        },
      };
    },

    async generateResponseStream({ onTextDelta } = {}) {
      const text = response;

      if (onTextDelta) {
        onTextDelta(text);
      }

      return {
        content: [
          {
            type: "text",
            text,
          },
        ],
        stopReason: "end_turn",
        usage: {
          inputTokens: 10,
          outputTokens: 5,
        },
      };
    },
  };
}
