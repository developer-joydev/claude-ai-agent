import { env } from "./env.js";

export function validateProductionConfiguration() {
  if (env.NODE_ENV !== "production") {
    return;
  }

  const requiredChecks = [
    {
      name: "MongoDB URI",
      valid: Boolean(env.MONGODB_URI),
    },
    {
      name: "Anthropic API key",
      valid: Boolean(env.ANTHROPIC_API_KEY),
    },
    {
      name: "JWT secret",
      valid: Boolean(env.JWT_SECRET && env.JWT_SECRET.length >= 32),
    },
    {
      name: "CORS configuration",
      valid:
        Boolean(env.CORS_ORIGINS) &&
        !env.CORS_ORIGINS.includes("*") &&
        !env.CORS_ORIGINS.includes("localhost"),
    },
    {
      name: "Trusted proxy",
      valid: env.TRUST_PROXY === true,
    },
  ];

  const failedChecks = requiredChecks.filter((check) => !check.valid);

  if (failedChecks.length > 0) {
    throw new Error(
      `Production configuration validation failed: ${failedChecks
        .map((check) => check.name)
        .join(", ")}`,
    );
  }
}
