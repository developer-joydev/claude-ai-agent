import { performance } from "node:perf_hooks";
import { AGENT_SECURITY } from "../config/agent-security.config.js";
import { executeTool } from "../tools/tool.registry.js";
import logger from "../utils/logger.js";

export const createToolExecutionContext = (userId) => {
  if (!userId) {
    throw new Error("Authenticated user context is required.");
  }

  return {
    userId,
    executionState: {
      toolCalls: 0,
    },
  };
};

export const executeSecureTool = async ({ name, input, context }) => {
  if (!AGENT_SECURITY.allowedTools.includes(name)) {
    throw new Error("Tool is not permitted.");
  }

  if (!context?.userId) {
    throw new Error("Authenticated user context is required.");
  }

  if (!context.executionState) {
    throw new Error("Tool execution context is invalid.");
  }

  if (
    context.executionState.toolCalls >= AGENT_SECURITY.maxToolCallsPerRequest
  ) {
    throw new Error("Tool execution limit reached.");
  }

  // Count attempted executions, including failed ones.
  context.executionState.toolCalls += 1;

  // Added tool execution observability
  const startedAt = performance.now();

  const traceContext = {
    traceId: context.traceId,
    requestId: context.requestId,
    userId: context.userId,
    toolName: name,
  };

  logger.info({
    event: "agent_tool_started",
    ...traceContext,
  });

  try {
    const result = await executeTool(name, input, context);
    const serialized = JSON.stringify(result) ?? "null";

    const finalResult =
      serialized.length > AGENT_SECURITY.maxToolResultCharacters
        ? {
            success: true,
            truncated: true,
            message: "Tool result was shortened to fit the context limit.",
            preview: serialized.slice(
              0,
              AGENT_SECURITY.maxToolResultCharacters,
            ),
          }
        : result;

    logger.info({
      event: "agent_tool_completed",
      ...traceContext,
      durationMs: Math.round(performance.now() - startedAt),
      truncated: serialized.length > AGENT_SECURITY.maxToolResultCharacters,
    });

    return finalResult;
  } catch (error) {
    // Added tool execution observability
    logger.error({
      event: "agent_tool_failed",
      ...traceContext,
      durationMs: Math.round(performance.now() - startedAt),
      errorName: error?.name ?? "UnknownError",
    });
    // Do not expose internal errors or external service details to Claude.
    throw new Error(`Tool execution failed: ${name}`);
  }
};
