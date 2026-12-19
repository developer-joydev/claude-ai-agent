import assert from "node:assert/strict";
import test, { after, before, beforeEach } from "node:test";

import {
  clearTestDatabase,
  connectTestDatabase,
  disconnectTestDatabase,
} from "../helpers/database.js";

import { authHeader, createTestUser } from "../helpers/auth.js";
import { createTestClient } from "../helpers/test-app.js";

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

test("GET /api/v1/auth/me requires authentication", async () => {
  const response = await client.get("/api/v1/auth/me");

  assert.equal(response.status, 401);
});

test("GET /api/v1/auth/me returns authenticated user", async () => {
  const { user, token } = await createTestUser();

  const response = await client.get("/api/v1/auth/me").set(authHeader(token));

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.email, user.email);
});

test("disabled user cannot access protected routes", async () => {
  const { user, token } = await createTestUser();

  user.status = "disabled";
  await user.save();

  const response = await client.get("/api/v1/auth/me").set(authHeader(token));

  assert.equal(response.status, 401);
});
