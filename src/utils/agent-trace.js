/**
HTTP Request
    |
    v
Conversation Service
    |
    v
Agent Execution
    |
    +----> Claude API
    |
    +----> Tool Execution
    |
    +----> RAG Retrieval
    |
    v
Assistant Response
 */

import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
import logger from "./logger.js";

export function createAgentTrace({ requestId, userId, conversationId }) {
  const traceId = randomUUID();
  const startedAt = performance.now();

  const context = {
    traceId,
    requestId,
    userId: userId?.toString(),
    conversationId: conversationId?.toString(),
  };

  logger.info({
    event: "agent_execution_started",
    ...context,
  });

  return {
    traceId,
    context,

    complete(metadata = {}) {
      logger.info({
        event: "agent_execution_completed",
        ...context,
        durationMs: Math.round(performance.now() - startedAt),
        ...metadata,
      });
    },

    fail(error) {
      logger.error({
        event: "agent_execution_failed",
        ...context,
        durationMs: Math.round(performance.now() - startedAt),
        errorName: error?.name ?? "UnknownError",
      });
    },
  };
}
