import cors from "cors";
import express from "express";
import { randomUUID } from "node:crypto";
import pinoHttp from "pino-http";
import { env } from "./config/env.js";
import errorMiddleware from "./middleware/error.middleware.js";
import notFoundMiddleware from "./middleware/not-found.middleware.js";
import { requestContext } from "./middleware/request-context.middleware.js";
import {
  aiRateLimiter,
  apiRateLimiter,
  corsOptions,
  securityHeaders,
} from "./middleware/security.middleware.js";
import authRoutes from "./routes/auth.routes.js";
import chatRoutes from "./routes/chat.routes.js";
import conversationRoutes from "./routes/conversation.routes.js";
import documentRoutes from "./routes/document.routes.js";
import healthRoutes from "./routes/health.routes.js";
import memoryRoutes from "./routes/memory.routes.js";
import retrievalRoutes from "./routes/retrieval.routes.js";
import logger from "./utils/logger.js";

const app = express();

/**
 * Middleware order:
 * Request context → pino-http → security middleware → routes → error handler.
 */

// Trust proxy for production behind reverse proxy
if (env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}
// Add request ID to each request
app.use(requestContext);

// Request logging
// - req.requestId: your middleware-generated ID.
// - req.id: the ID managed by pino-http.
app.use(
  pinoHttp({
    logger,
    genReqId: (req, res) => {
      const requestId = req.requestId || randomUUID();
      res.setHeader("X-Request-ID", requestId);
      return requestId;
    },
    customProps: (req) => ({
      requestId: req.id,
    }),
    serializers: {
      req: (req) => ({
        method: req.method,
        url: req.url,
        requestId: req.id,
      }),
      res: (res) => ({
        statusCode: res.statusCode,
      }),
    },
  }),
);

// Security headers
app.use(securityHeaders);

// CORS restrictions
app.use(cors(corsOptions));
// Parse JSON bodies
app.use(express.json({ limit: "1mb" }));
// Parse URL-encoded bodies
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// General API rate limiting
app.use("/api", apiRateLimiter);

// API routes
app.use("/api/v1/health", healthRoutes);
app.use("/api/v1/chat", aiRateLimiter, chatRoutes);
app.use("/api/v1/conversations", aiRateLimiter, conversationRoutes);
app.use("/api/v1/memories", memoryRoutes);
app.use("/api/v1/documents", documentRoutes);
app.use("/api/v1/retrieval", aiRateLimiter, retrievalRoutes);
app.use("/api/v1/auth", authRoutes);

// Handle unknown routes
app.use(notFoundMiddleware);

// Centralized error handling (must be last middleware after all routes)
app.use(errorMiddleware);

export default app;
