import assert from "node:assert/strict";
import test from "node:test";

import {
  createToolExecutionContext,
  executeSecureTool,
} from "../../../src/services/agent-tool-security.service.js";

test("rejects an unauthorized tool", async () => {
  const context = createToolExecutionContext("test-user");

  await assert.rejects(
    executeSecureTool({
      name: "run_shell_command",
      input: {},
      context,
    }),
    /Tool is not permitted/,
  );
});

test("requires an authenticated user context", () => {
  assert.throws(
    () => createToolExecutionContext(null),
    /Authenticated user context/,
  );
});

test("enforces the tool execution limit", async () => {
  const context = createToolExecutionContext("test-user");

  context.executionState.toolCalls = 5;

  await assert.rejects(
    executeSecureTool({
      name: "calculator",
      input: {},
      context,
    }),
    /Tool execution limit reached/,
  );
});
