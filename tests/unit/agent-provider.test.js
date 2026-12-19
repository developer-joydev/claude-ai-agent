import assert from "node:assert/strict";
import test from "node:test";

import { createFakeAIProvider } from "../helpers/fake-ai-provider.js";

test("fake AI provider returns a predictable response", async () => {
  const provider = createFakeAIProvider({
    response: "Testing the Claude agent.",
  });

  const result = await provider.generateResponse({
    messages: [
      {
        role: "user",
        content: "Hello",
      },
    ],
  });

  assert.equal(result.content[0].text, "Testing the Claude agent.");
  assert.equal(result.stopReason, "end_turn");
});

test("fake AI provider supports streaming callbacks", async () => {
  const provider = createFakeAIProvider({
    response: "Streaming test",
  });

  let receivedText = "";

  await provider.generateResponseStream({
    onTextDelta: (delta) => {
      receivedText += delta;
    },
  });

  assert.equal(receivedText, "Streaming test");
});
