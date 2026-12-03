/**
 * Chat Controller
 * Handles chat message sending and response generation
 */
import claudeService from "../services/claude.service.js";
import { chatSchema } from "../validators/chat.validator.js";

const sendMessage = async (req, res, next) => {
  try {
    // Validate request body
    const validation = chatSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid request data",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const { message } = validation.data;

    // Generate response from Claude
    const result = await claudeService.generateResponse({
      messages: [{ role: "user", content: message }],
    });

    return res.status(200).json({
      success: true,
      message: "Response generated successfully",
      data: {
        response: result.message,
        usage: result.usage,
        metadata: result.metadata,
      },
    });
  } catch (error) {
    next(error);
  }
};

export default {
  sendMessage,
};
