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

// Liveness: process is running
router.get("/live", (req, res) => {
  res.status(200).json({
    success: true,
    status: "alive",
  });
});

// Readiness: required database is connected
router.get("/ready", (req, res) => {
  const databaseReady = mongoose.connection.readyState === 1;

  if (!databaseReady) {
    return res.status(503).json({
      success: false,
      status: "not_ready",
      checks: {
        database: "disconnected",
      },
    });
  }

  return res.status(200).json({
    success: true,
    status: "ready",
    checks: {
      database: "connected",
    },
  });
});

export default router;
