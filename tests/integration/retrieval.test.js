import mongoose from "mongoose";
import assert from "node:assert/strict";
import test from "node:test";

import { retrieveRelevantChunks } from "../../src/services/retrieval/semantic-retrieval.service.js";
import { createTestClient } from "../helpers/test-app.js";

const client = createTestClient();

const TEST_USER_A = new mongoose.Types.ObjectId();
const TEST_USER_B = new mongoose.Types.ObjectId();

const fakeEmbedding = Array(1024).fill(0.1);

test("retrieval endpoint rejects unauthenticated requests", async () => {
  const response = await client.post("/api/v1/retrieval/search").send({
    query: "Explain Node.js",
  });

  assert.equal(response.status, 401);
});

test("semantic retrieval filters results by authenticated userId", async () => {
  let capturedPipeline;

  const userAId = TEST_USER_A.toString();

  const fakeResults = [
    {
      _id: new mongoose.Types.ObjectId(),
      documentId: new mongoose.Types.ObjectId(),
      chunkIndex: 0,
      content: "Node.js uses an event loop.",
      score: 0.95,
      documentName: "nodejs-guide.txt",
    },
  ];

  const results = await retrieveRelevantChunks({
    query: "Explain Node.js",
    userId: userAId,
    limit: 5,

    dependencies: {
      generateEmbedding: async (text, inputType) => {
        assert.equal(text, "Explain Node.js");
        assert.equal(inputType, "query");

        return fakeEmbedding;
      },

      aggregateChunks: async (pipeline) => {
        capturedPipeline = pipeline;

        return fakeResults;
      },
    },
  });

  assert.ok(Array.isArray(capturedPipeline));

  const vectorSearchStage = capturedPipeline[0].$vectorSearch;

  assert.ok(vectorSearchStage);

  assert.equal(vectorSearchStage.filter.userId.$eq, userAId);

  assert.deepEqual(results, fakeResults);
});

test("semantic retrieval applies documentId filter when provided", async () => {
  let capturedPipeline;

  const documentId = new mongoose.Types.ObjectId();

  await retrieveRelevantChunks({
    query: "Explain Express",
    userId: TEST_USER_A.toString(),
    documentId: documentId.toString(),
    limit: 5,

    dependencies: {
      generateEmbedding: async () => fakeEmbedding,

      aggregateChunks: async (pipeline) => {
        capturedPipeline = pipeline;

        return [];
      },
    },
  });

  const vectorSearchStage = capturedPipeline[0].$vectorSearch;

  assert.equal(vectorSearchStage.filter.userId.$eq, TEST_USER_A.toString());

  assert.equal(
    vectorSearchStage.filter.documentId.$eq.toString(),
    documentId.toString(),
  );
});

test("semantic retrieval rejects missing userId", async () => {
  await assert.rejects(
    retrieveRelevantChunks({
      query: "Explain MongoDB",
      userId: null,
      dependencies: {
        generateEmbedding: async () => fakeEmbedding,
        aggregateChunks: async () => [],
      },
    }),
    /User ID is required/,
  );
});

test("semantic retrieval does not mix users' results", async () => {
  const userAId = TEST_USER_A.toString();
  const userBId = TEST_USER_B.toString();

  const userAResults = [
    {
      content: "Private information belonging to User A",
    },
  ];

  const userBResults = [
    {
      content: "Private information belonging to User B",
    },
  ];

  async function retrieveForUser(userId) {
    let capturedPipeline;

    const results = await retrieveRelevantChunks({
      query: "Find private information",
      userId,
      dependencies: {
        generateEmbedding: async () => fakeEmbedding,

        aggregateChunks: async (pipeline) => {
          capturedPipeline = pipeline;

          // Simulate MongoDB returning only documents
          // belonging to the user in the vector filter.
          const filterUserId = pipeline[0].$vectorSearch.filter.userId.$eq;

          return filterUserId === userAId ? userAResults : userBResults;
        },
      },
    });

    return {
      results,
      capturedPipeline,
    };
  }

  const userA = await retrieveForUser(userAId);
  const userB = await retrieveForUser(userBId);

  assert.equal(
    userA.capturedPipeline[0].$vectorSearch.filter.userId.$eq,
    userAId,
  );

  assert.equal(
    userB.capturedPipeline[0].$vectorSearch.filter.userId.$eq,
    userBId,
  );

  assert.equal(
    userA.results[0].content,
    "Private information belonging to User A",
  );

  assert.equal(
    userB.results[0].content,
    "Private information belonging to User B",
  );

  assert.notEqual(userA.results[0].content, userB.results[0].content);
});
