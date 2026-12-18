/**
 * Document Controller
 * Handles document upload and ingestion, retrieval, and processing
 */
import Document from "../models/document.model.js";
import { ingestDocument } from "../services/documents/document-ingestion.service.js";
import { validateUploadedFile } from "../utils/file-validation.js";

export const uploadDocumentController = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF or TXT file.",
      });
    }

    validateUploadedFile(req.file);

    const result = await ingestDocument({
      file: req.file,
      userId: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Document uploaded and processed successfully.",
      data: {
        document: result.document,
        chunkCount: result.chunkCount,
        pageCount: result.pageCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getDocumentsController = async (req, res, next) => {
  try {
    const documents = await Document.find({
      userId: req.user.id,
    })
      .sort({ createdAt: -1 })
      .select("-__v");

    return res.status(200).json({
      success: true,
      data: documents,
    });
  } catch (error) {
    next(error);
  }
};

export const getDocumentController = async (req, res, next) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user.id,
    }).select("-__v");

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: document,
    });
  } catch (error) {
    next(error);
  }
};
