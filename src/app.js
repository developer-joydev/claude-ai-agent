import cors from "cors";
import express from "express";
import pinoHttp from "pino-http";
import errorMiddleware from "./middleware/error.middleware.js";
import notFoundMiddleware from "./middleware/not-found.middleware.js";
import chatRoutes from "./routes/chat.routes.js";
import conversationRoutes from "./routes/conversation.routes.js";
import documentRoutes from "./routes/document.routes.js";
import healthRoutes from "./routes/health.routes.js";
import memoryRoutes from "./routes/memory.routes.js";
import retrievalRoutes from "./routes/retrieval.routes.js";
import logger from "./utils/logger.js";

const app = express();

// Request logging
app.use(pinoHttp({ logger }));

// CORS
app.use(cors());
// Parse JSON bodies
app.use(express.json({ limit: "1mb" }));
// Parse URL-encoded bodies
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// API routes
app.use("/api/v1/health", healthRoutes);
app.use("/api/v1/chat", chatRoutes);
app.use("/api/v1/conversations", conversationRoutes);
app.use("/api/v1/memories", memoryRoutes);
app.use("/api/v1/documents", documentRoutes);
app.use("/api/v1/retrieval", retrievalRoutes);

// Handle unknown routes
app.use(notFoundMiddleware);

// Centralized error handling
app.use(errorMiddleware);

export default app;
