import { Router } from "express";
import { semanticSearchController } from "../controllers/retrieval.controller.js";

const router = Router();

router.post("/search", semanticSearchController);

export default router;
