export const AGENT_SECURITY = {
  // Only tools explicitly listed here can be called by the agent.
  allowedTools: ["calculator", "get_current_datetime", "search_documents"],

  // Maximum tool executions across one agent request.
  maxToolCallsPerRequest: 5,

  // Maximum serialized tool result sent back to Claude.
  maxToolResultCharacters: 12000,

  // RAG context limits.
  maxRetrievedChunks: 5,
  maxChunkCharacters: 3000,

  // Planning limits.
  maxPlanningSteps: 5,
};
