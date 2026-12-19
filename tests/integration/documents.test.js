import assert from "node:assert/strict";
import test, { after, before, beforeEach } from "node:test";

import {
  clearTestDatabase,
  connectTestDatabase,
  disconnectTestDatabase,
} from "../helpers/database.js";

import { authHeader, createTestUser } from "../helpers/auth.js";
import { createTestClient } from "../helpers/test-app.js";

import Document from "../../src/models/document.model.js";

const client = createTestClient();

before(async () => {
  await connectTestDatabase();
});

beforeEach(async () => {
  await clearTestDatabase();
});

after(async () => {
  await disconnectTestDatabase();
});

test("user cannot access another user's document", async () => {
  const userA = await createTestUser({
    email: "document-a@example.com",
  });

  const userB = await createTestUser({
    email: "document-b@example.com",
  });

  const document = await Document.create({
    userId: userA.user._id,
    filename: "private-document.txt",
    fileSize: 1024,
    originalName: "private-document.txt",
    mimeType: "text/plain",
    status: "completed",
  });

  const response = await client
    .get(`/api/v1/documents/${document._id}`)
    .set(authHeader(userB.token));

  assert.equal(response.status, 404);
});
