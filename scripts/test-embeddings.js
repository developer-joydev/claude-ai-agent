import { generateEmbedding } from "../src/services/embeddings/voyage.service.js";

try {
  const embedding = await generateEmbedding(
    "Node.js is a JavaScript runtime used for backend development.",
    "document",
  );

  console.log("Embedding generated successfully.");
  console.log("Dimensions:", embedding.length);
  console.log("First 5 values:", embedding.slice(0, 5));
} catch (error) {
  console.error("Embedding test failed:", error);
  process.exitCode = 1;
}
