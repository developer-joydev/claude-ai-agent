import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { env } from "../config/env.js";

// Parse the allowed frontend origins.
const allowedOrigins = env.CORS_ORIGINS.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Security-related HTTP headers.
export const securityHeaders = helmet({
  strictTransportSecurity: env.NODE_ENV === "production" ? undefined : false,
});

// CORS allowlist.
export const corsOptions = {
  origin(origin, callback) {
    // Allow requests without an Origin header (e.g. curl).
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  methods: ["GET", "POST", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
  maxAge: 600,
};

// General API rate limiter.
export const apiRateLimiter = rateLimit({
  windowMs: env.API_RATE_LIMIT_WINDOW_MS,
  limit: env.API_RATE_LIMIT_MAX,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },

  handler(_req, res) {
    return res.status(429).json({
      success: false,
      message: "Too many requests. Please try again later.",
    });
  },
});

// Stricter rate limiter for expensive AI operations.
export const aiRateLimiter = rateLimit({
  windowMs: env.API_RATE_LIMIT_WINDOW_MS,
  limit: env.AI_RATE_LIMIT_MAX,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler(_req, res) {
    return res.status(429).json({
      success: false,
      message: "AI request limit exceeded. Please try again later.",
    });
  },
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many authentication attempts. Try again later.",
  },
});
