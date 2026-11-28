import { env } from "../config/env.js";
import logger from "../utils/logger.js";

const errorMiddleware = (err, req, res, next) => {
  logger.error(
    {
      err,
      cause: err.cause,
      method: req.method,
      url: req.originalUrl,
    },
    "Application error occurred",
  );

  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";

  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON in request body";
  } else if (err.type === "entity.too.large") {
    statusCode = 413;
    message = "Request body too large";
  }

  const body = {
    success: false,
    message,
  };

  if (env.NODE_ENV !== "production" && err.cause) {
    body.details = err.cause.message || String(err.cause);
  }

  res.status(statusCode).json(body);
};

export default errorMiddleware;
