import { env } from "../config/env.js";
import {
  deleteMemory,
  getAllMemories,
} from "../services/memory/memory.service.js";

const getMemories = async (_req, res, next) => {
  try {
    const memories = await getAllMemories({ userId: env.DEV_USER_ID });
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
    const deleted = await deleteMemory(env.DEV_USER_ID, req.params.id);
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
