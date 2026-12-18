import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  ANTHROPIC_API_KEY: z.string().min(1, "ANTHROPIC_API_KEY is required"),
  ANTHROPIC_MODEL: z.string().default("claude-haiku-5-5"),
  ANTHROPIC_MODEL: z
    .string()
    .min(1, "ANTHROPIC_MODEL is required")
    .default("claude-haiku-5-5"),
  VOYAGE_API_KEY: z.string().min(1),
  VOYAGE_MODEL: z.string().default("voyage-4-lite"),
  VOYAGE_EMBEDDING_DIMENSIONS: z.coerce.number().int().positive().default(1024),
  CORS_ORIGINS: z.string().default("http://localhost:3000"),
  API_RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900000),
  API_RATE_LIMIT_MAX: z.coerce.number().default(100),
  AI_RATE_LIMIT_MAX: z.coerce.number().default(20),
  JWT_SECRET: z.string().min(32),
  JWT_ISSUER: z.string().default("claude-agent-api"),
  JWT_AUDIENCE: z.string().default("claude-agent-client"),
  JWT_ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  TRUST_PROXY: z
    .enum(["false", "true"])
    .default("false")
    .transform((value) => value === "true"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error("Invalid environment configuration");
  console.error(z.treeifyError(parsedEnv.error));
  process.exit(1);
}

const env = parsedEnv.data;

if (env.NODE_ENV === "production") {
  if (env.TRUST_PROXY !== true) {
    throw new Error(
      "TRUST_PROXY must be enabled when running behind a trusted production proxy.",
    );
  }

  if (
    env.CORS_ORIGINS.includes("localhost") ||
    env.CORS_ORIGINS.includes("*")
  ) {
    throw new Error(
      "Production CORS_ORIGINS must not contain localhost or wildcard origins.",
    );
  }

  if (
    env.JWT_SECRET.toLowerCase().includes("replace-with") ||
    env.JWT_SECRET.length < 32
  ) {
    throw new Error("A strong production JWT_SECRET is required.");
  }
}

export { env };
