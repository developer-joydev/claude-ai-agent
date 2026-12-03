/**
 * Authentication Controller
 * Handles user authentication and
 */
import { z } from "zod";
import User from "../models/user.model.js";
import { loginUser, registerUser } from "../services/auth/auth.service.js";
import { loginSchema, registerSchema } from "../validators/auth.validator.js";

export const registerController = async (req, res, next) => {
  try {
    const validation = registerSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed.",
        errors: z.flattenError(validation.error),
      });
    }

    const result = await registerUser(validation.data);

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      data: result,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    next(error);
  }
};

export const loginController = async (req, res, next) => {
  try {
    const validation = loginSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed.",
        errors: z.flattenError(validation.error),
      });
    }

    const result = await loginUser(validation.data);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: result,
    });
  } catch (error) {
    if (error.message === "Invalid email or password.") {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    next(error);
  }
};

export const getCurrentUserController = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select(
      "name email status createdAt",
    );

    if (!user || user.status !== "active") {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};
