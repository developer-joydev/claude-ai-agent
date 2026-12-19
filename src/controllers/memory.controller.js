/**
 * Memory Controller
 * Handles memory retrieval and management operations
 */
import {
  deleteMemory,
  getAllMemories,
} from "../services/memory/memory.service.js";

const getMemories = async (req, res, next) => {
  try {
    const memories = await getAllMemories({ userId: req.user.id });
    res.status(200).json({
      success: true,
      data: memories,
    });
  } catch (error) {
    next(error);
  }
};

const removeMemory = async (req, res, next) => {
  try {
    const deleted = await deleteMemory({
      userId: req.user.id,
      memoryId: req.params.id,
    });
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Memory not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Memory removed successfully",
    });
  } catch (error) {
    next(error);
  }
};

export { getMemories, removeMemory };
