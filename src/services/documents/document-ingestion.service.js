import mongoose from "mongoose";

import DocumentChunk from "../../models/document-chunk.model.js";
import Document from "../../models/document.model.js";

import { env } from "../../config/env.js";
import { chunkText } from "../../utils/text-chunker.js";
import { generateEmbeddings } from "../embeddings/voyage.service.js";
import { extractDocumentText } from "./document-extractor.service.js";

const EMBEDDING_BATCH_SIZE = 32;

export const ingestDocument = async ({ file, userId = env.DEV_USER_ID }) => {
  if (!file) {
    throw new Error("Document file is required.");
  }

  if (!userId) {
    throw new Error("User identity is required.");
  }

  // Generate our own filename. Never use the original filename
  // as a storage identifier.
  const documentId = new mongoose.Types.ObjectId();

  const document = await Document.create({
    _id: documentId,
    userId,
    filename: `${documentId.toString()}`,
    originalName: file.originalname,
    mimeType: file.mimetype,
    fileSize: file.size,
    status: "processing",
  });

  try {
    // 1. Extract text.
    const extracted = await extractDocumentText(file);

    // 2. Split text into overlapping chunks.
    const chunks = chunkText(extracted.text, {
      chunkSize: 4000,
      overlap: 500,
    });

    if (chunks.length === 0) {
      throw new Error("No usable text chunks were generated.");
    }

    const savedChunks = [];

    // 3. Generate embeddings in batches.
    for (let start = 0; start < chunks.length; start += EMBEDDING_BATCH_SIZE) {
      const batch = chunks.slice(start, start + EMBEDDING_BATCH_SIZE);

      const embeddings = await generateEmbeddings(batch, "document");

      if (
        embeddings.some(
          (embedding) =>
            !Array.isArray(embedding) ||
            embedding.length !== env.VOYAGE_EMBEDDING_DIMENSIONS,
        )
      ) {
        throw new Error("Invalid embedding dimensions received.");
      }

      // 4. Prepare chunk documents.
      const chunkDocuments = batch.map((content, index) => ({
        documentId,
        userId,
        chunkIndex: start + index,
        content,
        embedding: embeddings[index],
      }));

      // 5. Persist this batch.
      const inserted = await DocumentChunk.insertMany(chunkDocuments, {
        ordered: true,
      });

      savedChunks.push(...inserted);
    }

    // 6. Mark ingestion as complete.
    document.status = "completed";
    document.chunkCount = savedChunks.length;

    await document.save();

    return {
      document,
      chunkCount: savedChunks.length,
      pageCount: extracted.pageCount,
    };
  } catch (error) {
    // Remove partially inserted chunks if ingestion fails.
    await DocumentChunk.deleteMany({
      documentId,
      userId,
    });

    document.status = "failed";
    document.errorMessage = error.message;

    await document.save();

    throw error;
  }
};
