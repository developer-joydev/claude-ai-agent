import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    content: {
      type: [mongoose.Schema.Types.Mixed],
      required: true,
    },
    usage: {
      inputTokens: { type: Number, default: 0 },
      outputTokens: { type: Number, default: 0 },
    },
    metadata: {
      model: { type: String },
      stopReason: { type: String },
      agentId: { type: String },
      agentName: { type: String },
      provider: { type: String },
      toolCallCount: { type: Number, default: 0 },
      toolExecutions: [
        {
          name: String,
          status: {
            type: String,
            enum: ["success", "error"],
          },
          error: String,
        },
      ],
      planning: {
        type: mongoose.Schema.Types.Mixed,
        default: null,
      },
    },
  },
  {
    timestamps: true,
  },
);

messageSchema.index({ conversationId: 1, createdAt: 1, _id: 1 });
const Message = mongoose.model("Message", messageSchema);

export default Message;
