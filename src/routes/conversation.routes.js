import { Router } from "express";
import conversationController from "../controllers/conversation.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();
router.use(requireAuth);

router.post("/", conversationController.createConversation);
router.get("/", conversationController.getConversations);
router.get("/:id", conversationController.getConversation);
router.post("/:id/messages", conversationController.sendMessage);
router.delete("/:id", conversationController.deleteConversation);
router.post("/:id/messages/stream", conversationController.streamMessage);

export default router;
