import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import {
  connectTestDatabase,
  disconnectTestDatabase,
} from "../helpers/database.js";
import { createTestClient } from "../helpers/test-app.js";

const client = createTestClient();

before(async () => {
  await connectTestDatabase();
});

after(async () => {
  await disconnectTestDatabase();
});

test("API response includes a request ID", async () => {
  const response = await client.get("/api/v1/health/live");

  assert.equal(response.status, 200);

  const requestId = response.headers["x-request-id"];

  assert.ok(requestId);
  assert.match(requestId, /^[0-9a-f-]{36}$/i);
});

test("liveness endpoint returns alive status", async () => {
  const response = await client.get("/api/v1/health/live");

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.status, "alive");
});

test("readiness endpoint reports database connected", async () => {
  const response = await client.get("/api/v1/health/ready");

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.status, "ready");
  assert.equal(response.body.checks.database, "connected");
});
