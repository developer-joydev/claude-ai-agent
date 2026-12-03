/**
 * Middleware to require authentication for protected routes
 * This middleware will:
 * 1. Read the bearer token.
 * 2. Verify its signature and claims.
 * 3. Load the corresponding user.
 * 4. Reject missing or disabled users.
 * 5. Attach the verified identity to req.user.
 */

import mongoose from "mongoose";
import User from "../models/user.model.js";
import { verifyAccessToken } from "../services/auth/token.service.js";

export async function requireAuth(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  let payload;

  try {
    payload = await verifyAccessToken(token);
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication.",
    });
  }

  if (!mongoose.Types.ObjectId.isValid(payload.sub)) {
    return res.status(401).json({
      success: false,
      message: "Invalid authentication.",
    });
  }

  try {
    const user = await User.findById(payload.sub).select(
      "_id name email status",
    );

    if (!user || user.status !== "active") {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired authentication.",
      });
    }

    req.user = {
      id: String(user._id),
      name: user.name,
      email: user.email,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}
