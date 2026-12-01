import { Router } from "express";

import {
  getDocumentController,
  getDocumentsController,
  uploadDocumentController,
} from "../controllers/document.controller.js";

import { uploadDocument } from "../middleware/upload.middleware.js";

const router = Router();

router.post("/upload", uploadDocument, uploadDocumentController);
router.get("/", getDocumentsController);
router.get("/:id", getDocumentController);

export default router;
