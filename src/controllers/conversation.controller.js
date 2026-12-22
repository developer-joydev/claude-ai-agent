/**
 * Conversation Controller
 * Handles conversation creation, retrieval, and message sending
 */
import conversationService from "../services/conversation.service.js";
import { sendSSE } from "../utils/sse.js";
import {
  createConversationSchema,
  paginationSchema,
  sendConversationMessageSchema,
} from "../validators/conversation.validator.js";

const createConversation = async (req, res, next) => {
  try {
    const validation = createConversationSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid request data",
        errors: validation.error.issues,
      });
    }

    const conversation = await conversationService.createConversation({
      ...validation.data,
      userId: req.user.id,
    });
    return res.status(201).json({
      success: true,
      message: "Conversation created successfully",
      data: conversation,
    });
  } catch (error) {
    next(error);
  }
};

const getConversations = async (req, res, next) => {
  try {
    const validation = paginationSchema.safeParse(req.query);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
        errors: validation.error.issues,
      });
    }

    const { page, limit } = validation.data;
    const result = await conversationService.getConversations({
      page,
      limit,
      userId: req.user.id,
    });
    return res.status(200).json({
      success: true,
      message: "Conversations retrieved successfully",
      data: result.conversations,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const getConversation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const conversation = await conversationService.getConversationById(
      id,
      req.user.id,
    );
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    const validation = paginationSchema.safeParse(req.query);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
        errors: validation.error.issues,
      });
    }

    const result = await conversationService.getConversationMessages(
      id,
      validation.data,
      req.user.id,
    );

    return res.status(200).json({
      success: true,
      pagination: result.pagination,
      data: {
        conversation,
        messages: result.messages,
      },
    });
  } catch (error) {
    next(error);
  }
};

const sendMessage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const validation = sendConversationMessageSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid request data",
        errors: validation.error.issues,
      });
    }

    const result = await conversationService.sendMessage({
      conversationId: id,
      userId: req.user.id,
      message: validation.data.message,
      planning: validation.data.planning ?? false,
      requestId: req.requestId,
    });

    return res.status(200).json({
      success: true,
      message: "Message sent successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const deleteConversation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await conversationService.deleteConversation(
      id,
      req.user.id,
    );
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }
    return res.status(200).json({
      success: true,
      message: "Conversation deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

const streamMessage = async (req, res, _next) => {
  const { id: conversationId } = req.params;
  const validation = sendConversationMessageSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid request data",
      errors: validation.error.issues,
    });
  }

  const { message, planning } = validation.data;

  // Set Server-Sent Events headers.
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  res.flushHeaders();

  sendSSE(res, "start", {
    message: "Response generation started",
  });

  try {
    const result = await conversationService.sendMessage({
      conversationId,
      userId: req.user.id,
      message,
      planning,
      onTextDelta: (text) => {
        sendSSE(res, "text", { text });
      },
      requestId: req.requestId,
    });

    sendSSE(res, "done", {
      message: result.message,
      response: result.response,
      usage: result.usage,
      metadata: result.metadata,
    });

    res.end();
  } catch (error) {
    console.error("[Streaming] Error:", error);

    sendSSE(res, "error", {
      message: error.message || "Streaming response failed",
    });

    res.end();
  }
};

export default {
  createConversation,
  getConversations,
  getConversation,
  sendMessage,
  deleteConversation,
  streamMessage,
};
