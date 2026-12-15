import { z } from "zod";

/** Centralised, validated environment configuration for the stateless API server. */
const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  API_PORT: z.coerce.number().int().default(4000),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  /**
   * auto = uses Gemini automatically when GEMINI_API_KEY (or AI_API_KEY) is set, otherwise Demo Mode.
   * Or force "gemini" | "openai" | "demo".
   */
  AI_PROVIDER: z.enum(["auto", "demo", "openai", "gemini"]).default("auto"),
  GEMINI_API_KEY: z.string().optional(),
  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().optional(),
  AI_BASE_URL: z.string().optional(),
  AI_TIMEOUT_MS: z.coerce.number().int().default(120_000),
  MAX_UPLOAD_MB: z.coerce.number().default(10),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment configuration:", parsed.error.issues);
  process.exit(1);
}

export const env = parsed.data;

/** Resolved Gemini API key (accepts either GEMINI_API_KEY or AI_API_KEY). */
export const geminiApiKey = (env.GEMINI_API_KEY || env.AI_API_KEY || "").trim();

/** Effective active provider ("gemini" | "openai" | "demo"). */
export function resolveActiveProvider(): "gemini" | "openai" | "demo" {
  if (env.AI_PROVIDER === "demo") return "demo";
  if (env.AI_PROVIDER === "openai") return "openai";
  if (env.AI_PROVIDER === "gemini") return "gemini";
  return geminiApiKey ? "gemini" : "demo";
}

if (resolveActiveProvider() === "gemini" && !geminiApiKey) {
  console.warn("[config] AI_PROVIDER=gemini but GEMINI_API_KEY is missing; generation requests will fail until you add it to .env.");
}
