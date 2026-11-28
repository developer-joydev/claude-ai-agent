import { Router } from "express";
import { getMemories, removeMemory } from "../controllers/memory.controller.js";

const router = Router();

router.get("/", getMemories);
router.delete("/:id", removeMemory);

export default router;
