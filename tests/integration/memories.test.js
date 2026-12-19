import assert from "node:assert/strict";
import test, { after, before, beforeEach } from "node:test";

import {
  clearTestDatabase,
  connectTestDatabase,
  disconnectTestDatabase,
} from "../helpers/database.js";

import { authHeader, createTestUser } from "../helpers/auth.js";
import { createTestClient } from "../helpers/test-app.js";

import Memory from "../../src/models/memory.model.js";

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

test("user cannot delete another user's memory", async () => {
  const userA = await createTestUser({
    email: "memory-a@example.com",
  });

  const userB = await createTestUser({
    email: "memory-b@example.com",
  });

  const memory = await Memory.create({
    userId: userA.user._id,
    content: "User A private memory",
    category: "general",
    isActive: true,
  });

  const response = await client
    .delete(`/api/v1/memories/${memory._id}`)
    .set(authHeader(userB.token));

  assert.equal(response.status, 404);

  const stillExists = await Memory.findById(memory._id);

  assert.ok(stillExists);
});

test("user only receives their own memories", async () => {
  const userA = await createTestUser({
    email: "memory-list-a@example.com",
  });

  const userB = await createTestUser({
    email: "memory-list-b@example.com",
  });

  await Memory.create([
    {
      userId: userA.user._id,
      content: "User A memory",
      category: "general",
      isActive: true,
    },
    {
      userId: userB.user._id,
      content: "User B memory",
      category: "general",
      isActive: true,
    },
  ]);

  const response = await client
    .get("/api/v1/memories")
    .set(authHeader(userA.token));

  assert.equal(response.status, 200);

  const contents = response.body.data.map((memory) => memory.content);

  assert.ok(contents.includes("User A memory"));
  assert.ok(!contents.includes("User B memory"));
});
