import { Router } from "express";
import {
  getCurrentUserController,
  loginController,
  registerController,
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { authRateLimiter } from "../middleware/security.middleware.js";

const router = Router();

router.post("/register", authRateLimiter, registerController);
router.post("/login", authRateLimiter, loginController);
router.get("/me", requireAuth, getCurrentUserController);

export default router;
