/**
 * Retrieval Controller
 * Handles semantic search and retrieval operations
 */
import { z } from "zod";
import { retrieveRelevantChunks } from "../services/retrieval/semantic-retrieval.service.js";
import { semanticSearchSchema } from "../validators/retrieval.validator.js";

export const semanticSearchController = async (req, res, next) => {
  try {
    const validation = semanticSearchSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed.",
        errors: z.flattenError(validation.error).fieldErrors,
      });
    }

    const { query, documentId, limit } = validation.data;

    // Temporary development identity.
    // Replace with req.user.id after authentication is implemented.
    const userId = req.user.id;

    const results = await retrieveRelevantChunks({
      query,
      userId,
      documentId,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "Semantic search completed successfully.",
      data: {
        query,
        resultCount: results.length,
        results,
      },
    });
  } catch (error) {
    next(error);
  }
};
