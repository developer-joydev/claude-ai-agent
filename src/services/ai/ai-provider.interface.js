export class AIProvider {
  async generateResponse({ model, maxTokens, system, messages }) {
    throw new Error(
      "generateResponse() must be implemented by an AI provider.",
    );
  }
}
