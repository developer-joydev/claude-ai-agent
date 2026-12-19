import assert from "node:assert/strict";
import test, { after, before, beforeEach } from "node:test";

import {
  clearTestDatabase,
  connectTestDatabase,
  disconnectTestDatabase,
} from "../helpers/database.js";

import { authHeader, createTestUser } from "../helpers/auth.js";
import { createTestClient } from "../helpers/test-app.js";

import Conversation from "../../src/models/conversation.model.js";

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

test("user cannot access another user's conversation", async () => {
  const userA = await createTestUser({
    email: "user-a@example.com",
  });

  const userB = await createTestUser({
    email: "user-b@example.com",
  });

  const conversation = await Conversation.create({
    userId: userA.user._id,
    title: "User A private conversation",
  });

  const response = await client
    .get(`/api/v1/conversations/${conversation._id}`)
    .set(authHeader(userB.token));

  assert.equal(response.status, 404);
});

test("user cannot delete another user's conversation", async () => {
  const userA = await createTestUser({
    email: "user-a@example.com",
  });

  const userB = await createTestUser({
    email: "user-b@example.com",
  });

  const conversation = await Conversation.create({
    userId: userA.user._id,
    title: "Private conversation",
  });

  const response = await client
    .delete(`/api/v1/conversations/${conversation._id}`)
    .set(authHeader(userB.token));

  assert.equal(response.status, 404);

  const stillExists = await Conversation.findById(conversation._id);

  assert.ok(stillExists);
});

test("user can access their own conversation", async () => {
  const { user, token } = await createTestUser();

  const conversation = await Conversation.create({
    userId: user._id,
    title: "My conversation",
  });

  const response = await client
    .get(`/api/v1/conversations/${conversation._id}`)
    .set(authHeader(token));

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
});
