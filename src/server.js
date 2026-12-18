import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { validateProductionConfiguration } from "./config/production-check.js";
import logger from "./utils/logger.js";

const startServer = async () => {
  try {
    // Connect to MongoDB first
    await connectDatabase();

    // Validate production configuration
    validateProductionConfiguration();

    // Start Express server
    const server = app.listen(env.PORT, () => {
      logger.info(`Server running on port ${env.PORT}`);
    });

    let isShuttingDown = false;

    // Graceful shutdown
    async function shutdown(signal) {
      if (isShuttingDown) return;

      isShuttingDown = true;

      logger.info({
        event: "server_shutdown_started",
        signal,
      });

      const forceExitTimer = setTimeout(() => {
        logger.error({
          event: "server_shutdown_timeout",
        });

        process.exit(1);
      }, 10000);

      forceExitTimer.unref();

      try {
        await new Promise((resolve) => {
          server.close(resolve);
        });

        await mongoose.disconnect();

        clearTimeout(forceExitTimer);

        logger.info({
          event: "server_shutdown_completed",
        });

        process.exit(0);
      } catch (error) {
        logger.error({
          event: "server_shutdown_failed",
          errorName: error?.name ?? "UnknownError",
        });

        process.exit(1);
      }
    }

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    logger.fatal({ err: error }, "Application startup failed");

    process.exit(1);
  }
};

startServer();
