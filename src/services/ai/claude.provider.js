import anthropic from "../../config/anthropic.js";
import { AIProvider } from "./ai-provider.interface.js";

class ClaudeProvider extends AIProvider {
  // Generate a single response from Claude
  async generateResponse({ model, maxTokens, system, messages, tools = [] }) {
    try {
      const response = await anthropic.messages.create({
        model: model || "claude-3-5-sonnet-20241022",
        max_tokens: maxTokens || 1024,
        system,
        messages,
        ...(tools.length > 0 && { tools }),
      });
      const text = response.content
        .filter((content) => content.type === "text")
        .map((content) => content.text)
        .join("\n");
      return {
        message: text,
        content: response.content,
        usage: {
          inputTokens: response.usage.input_tokens,
          outputTokens: response.usage.output_tokens,
        },
        metadata: {
          model: response.model,
          id: response.id,
          stopReason: response.stop_reason,
        },
      };
    } catch (error) {
      const providerError = new Error(
        "Failed to generate a response from the AI provider.",
      );
      providerError.statusCode = 502;
      providerError.cause = error;
      throw providerError;
    }
  }

  // Generate a streaming response from Claude
  async generateResponseStream({
    model,
    maxTokens,
    system,
    messages,
    tools = [],
    onTextDelta,
  }) {
    const stream = anthropic.messages.stream({
      model,
      max_tokens: maxTokens,
      system,
      messages,
      ...(tools.length > 0 ? { tools } : {}),
    });

    // Forward text chunks as Claude generates them.
    for await (const event of stream) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        onTextDelta?.(event.delta.text);
      }
    }

    // Retrieve the complete message after the stream ends.
    const response = await stream.finalMessage();

    const message = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n");

    return {
      message,
      content: response.content,
      usage: {
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
      },
      metadata: {
        id: response.id,
        model: response.model,
        stopReason: response.stop_reason,
      },
    };
  }
}

const claudeProvider = new ClaudeProvider();

export default claudeProvider;
