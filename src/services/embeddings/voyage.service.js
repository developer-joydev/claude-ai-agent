import { env } from "../../config/env.js";

const VOYAGE_API_URL = "https://api.voyageai.com/v1/embeddings";

export const generateEmbeddings = async (texts, inputType) => {
  if (!Array.isArray(texts) || texts.length === 0) {
    throw new Error("At least one text is required for embedding generation");
  }

  if (!["document", "query"].includes(inputType)) {
    throw new Error("inputType must be document or query");
  }

  const response = await fetch(VOYAGE_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.VOYAGE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      input: texts,
      model: env.VOYAGE_MODEL,
      input_type: inputType,
      output_dimension: env.VOYAGE_EMBEDDING_DIMENSIONS,
      output_dtype: "float",
      truncation: false,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();

    throw new Error(
      `Voyage embedding request failed (${response.status}): ${errorBody}`,
    );
  }

  const result = await response.json();

  if (!Array.isArray(result.data) || result.data.length !== texts.length) {
    throw new Error("Invalid embedding response from Voyage AI");
  }

  return result.data.map((item) => item.embedding);
};

export const generateEmbedding = async (text, inputType = "document") => {
  const [embedding] = await generateEmbeddings([text], inputType);
  return embedding;
};
