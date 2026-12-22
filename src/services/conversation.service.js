import mongoose from "mongoose";
import { runAgent } from "../agents/agent.service.js";
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import { createAgentTrace } from "../utils/agent-trace.js";
import { withTimeout } from "../utils/with-timeout.js";
import { extractAndSaveMemories } from "./memory/memory-extraction.service.js";

// Create a new conversation
const createConversation = async ({ title, userId }) => {
  const conversation = new Conversation({
    title: title || "New Conversation",
    userId,
  });
  await conversation.save();
  return conversation;
};

// Get conversations with pagination
const getConversations = async ({ page, limit, userId }) => {
  const skip = (page - 1) * limit;
  const [conversations, total] = await Promise.all([
    Conversation.find({ userId })
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Conversation.countDocuments({ userId }),
  ]);

  return {
    conversations,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get a conversation by ID
const getConversationById = async (conversationId, userId) => {
  if (!mongoose.isValidObjectId(conversationId)) {
    return null;
  }
  const conversation = await Conversation.findOne({
    _id: conversationId,
    userId,
  }).lean();
  return conversation;
};

// Get messages for a conversation with pagination
const getConversationMessages = async (conversationId, { page, limit }) => {
  if (!mongoose.isValidObjectId(conversationId)) {
    return null;
  }
  const skip = (page - 1) * limit;
  const [messages, total] = await Promise.all([
    Message.find({ conversationId })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Message.countDocuments({ conversationId }),
  ]);
  return {
    messages: messages.reverse(),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Send a message in a conversation
const sendMessage = async ({
  conversationId,
  message,
  onTextDelta,
  planning = false,
  userId,
  requestId,
}) => {
  if (!mongoose.isValidObjectId(conversationId)) {
    const error = new Error("Conversation not found");
    error.statusCode = 404;
    throw error;
  }
  const conversation = await Conversation.findOne({
    _id: conversationId,
    userId,
  });
  if (!conversation) {
    const error = new Error("Conversation not found");
    error.statusCode = 404;
    throw error;
  }

  // store the user message
  await Message.create({
    conversationId,
    role: "user",
    content: [
      {
        type: "text",
        text: message,
      },
    ],
  });

  // Update title using the first user message
  if (!conversation.title || conversation.title === "New Conversation") {
    conversation.title = message.slice(0, 60);
    // await conversation.save();
  }

  // Retrive conversation history (last 20 messages)
  const history = await Message.find({ conversationId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(20)
    .lean();

  // Claude expects messages in chronological order
  const claudeMessages = history.reverse().map((msg) => ({
    role: msg.role,
    content: Array.isArray(msg.content)
      ? msg.content.map((block) =>
          typeof block === "string" ? { type: "text", text: block } : block,
        )
      : msg.content,
  }));

  // added trace for agent execution
  const trace = createAgentTrace({
    requestId,
    userId,
    conversationId,
  });

  let result;

  // Generate claude response
  try {
    result = await withTimeout(
      runAgent({
        messages: claudeMessages,
        userId,
        onTextDelta,
        planning,
        requestId,
        traceId: trace.traceId,
      }),
      120000,
      "Agent execution time out",
    );

    trace.complete({
      planningEnabled: planning,
    });
  } catch (error) {
    trace.fail(error);
    throw error;
  }

  // Save claude response
  const assistantMessage = await Message.create({
    conversationId,
    role: "assistant",
    content: [
      {
        type: "text",
        text: result.message,
      },
    ],
    usage: result.usage,
    metadata: {
      model: result.metadata.model,
      stopReason: result.metadata.stopReason,
    },
  });

  await extractAndSaveMemories({
    userId,
    conversationId,
    userMessage: message,
    assistantResponse: result.message,
  });

  // Update conversation activity
  conversation.updatedAt = new Date();
  await conversation.save();

  return {
    message: assistantMessage,
    response: result.message,
    usage: result.usage,
    metadata: result.metadata,
  };
};

// Delete a conversation
const deleteConversation = async (conversationId, userId) => {
  if (!mongoose.isValidObjectId(conversationId)) {
    return null;
  }
  const conversation = await Conversation.findOneAndDelete({
    _id: conversationId,
    userId,
  });
  if (!conversation) {
    return false;
  }
  // Delete all messages belonging to this conversation
  await Message.deleteMany({ conversationId });
  return true;
};

export default {
  createConversation,
  getConversations,
  getConversationById,
  getConversationMessages,
  sendMessage,
  deleteConversation,
};
