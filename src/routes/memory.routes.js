import { Router } from "express";
import { getMemories, removeMemory } from "../controllers/memory.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();
router.use(requireAuth);

router.get("/", getMemories);
router.delete("/:id", removeMemory);

export default router;
