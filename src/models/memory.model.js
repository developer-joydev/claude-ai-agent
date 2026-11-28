import mongoose from "mongoose";

const memorySchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    content: { type: String, required: true, trim: true, maxlength: 1000 },
    category: {
      type: String,
      enum: ["professional", "preference", "project", "general"],
      default: "general",
    },
    sourceConversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      default: null,
    },
    isActive: { type: Boolean, default: true },
    lastAccessedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  },
);

memorySchema.index({ userId: 1, content: 1 }, { unique: true });
memorySchema.index({ userId: 1, isActive: 1, updatedAt: -1 });

export default mongoose.model("Memory", memorySchema);
