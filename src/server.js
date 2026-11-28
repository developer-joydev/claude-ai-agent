import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import logger from "./utils/logger.js";

const startServer = async () => {
  try {
    // Connect to MongoDB first
    await connectDatabase();

    // Start Express server
    const server = app.listen(env.PORT, () => {
      logger.info(`Server running on port ${env.PORT}`);
    });

    // Graceful shutdown
    const shutdown = (signal) => {
      logger.info(`${signal} received. Shutting down...`);

      server.close(async () => {
        try {
          const mongoose = await import("mongoose");

          await mongoose.default.disconnect();

          logger.info("Database disconnected");
          process.exit(0);
        } catch (error) {
          logger.error({ err: error }, "Shutdown failed");
          process.exit(1);
        }
      });
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    logger.fatal({ err: error }, "Application startup failed");

    process.exit(1);
  }
};

startServer();
