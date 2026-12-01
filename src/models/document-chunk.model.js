import mongoose from "mongoose";

const documentChunkSchema = new mongoose.Schema(
  {
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
      required: true,
    },
    userId: {
      type: String,
      required: true,
    },
    chunkIndex: {
      type: Number,
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    embedding: {
      type: [Number],
      required: true,
    },
    metadata: {
      page: {
        type: Number,
        default: null,
      },
    },
  },
  {
    timestamps: true,
  },
);

documentChunkSchema.index({
  documentId: 1,
  chunkIndex: 1,
});

documentChunkSchema.index({
  userId: 1,
  documentId: 1,
});

const DocumentChunk = mongoose.model("DocumentChunk", documentChunkSchema);

export default DocumentChunk;
