import { Router } from "express";
import { semanticSearchController } from "../controllers/retrieval.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();
router.use(requireAuth);

router.post("/search", semanticSearchController);

export default router;
