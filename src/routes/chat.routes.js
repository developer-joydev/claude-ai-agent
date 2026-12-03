import { Router } from "express";
import chatController from "../controllers/chat.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.use(requireAuth);

router.post("/", chatController.sendMessage);

export default router;
