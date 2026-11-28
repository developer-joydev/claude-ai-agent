import { Router } from "express";
import mongoose from "mongoose";

const router = Router();

router.get("/", (_req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  const status = databaseConnected ? "healthy" : "unhealthy";
  res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected,
    message: "Claude AI Agent API health check",
    data: {
      status,
      database: databaseConnected ? "connected" : "disconnected",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
