import { Router } from "express";
import { z } from "zod";
import type { ZodType } from "zod";
import { asyncHandler, parse } from "../../lib/http";
import { aiLimiter } from "../../middleware/rateLimit";
import { env, resolveActiveProvider } from "../../config/env";
import { extractJson, generationModeLabel, getProvider, type LLMProvider } from "../ai/provider";
import { analysisPrompt, repairPrompt, worldPrompt } from "../ai/prompts";
import { heuristicAnalyze } from "../ai/demo/heuristicAnalyzer";
import { generateDemoWorld } from "../ai/demo/demoWorldGenerator";
import { applyGrounding } from "./grounding";
import { normalizeWorldJson } from "./normalizeWorld";
import {
  GenerationConfigSchema,
  MaterialAnalysisSchema,
  type MaterialAnalysis,
} from "../../../../shared/schemas/analysis";
import { WorldConfigSchema, type WorldConfig } from "../../../../shared/schemas/world";

export const generationRouter = Router();

/** Calls the LLM, parses JSON, validates with Zod, and attempts one repair round. */
async function generateValidated<T>(
  provider: LLMProvider,
  prompt: { system: string; user: string },
  schema: ZodType<T>,
  preprocess?: (raw: unknown) => unknown,
): Promise<T> {
  let raw = await provider.completeJSON(prompt);
  for (let attempt = 0; attempt < 2; attempt++) {
    let issues: string;
    try {
      const json = extractJson(raw);
      const parsed = schema.safeParse(preprocess ? preprocess(json) : json);
      if (parsed.success) return parsed.data;
      issues = parsed.error.issues
        .slice(0, 30)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("\n");
    } catch (e) {
      issues = e instanceof Error ? e.message : "Invalid JSON";
    }
    if (attempt === 1) throw new Error(`AI output failed validation: ${issues.slice(0, 500)}`);
    raw = await provider.completeJSON({ system: prompt.system, user: repairPrompt(raw, issues) });
  }
  throw new Error("AI output failed validation");
}

generationRouter.get("/mode", (_req, res) => {
  const active = resolveActiveProvider();
  res.json({
    provider: active,
    demo: active === "demo",
    model: active === "demo" ? null : env.AI_MODEL?.trim() || (active === "gemini" ? "gemini-3.5-flash-lite" : null),
  });
});

/**
 * POST /api/generation/analyze
 * Stateless analysis: receives { title, extractedText, lang } and returns MaterialAnalysis JSON.
 */
generationRouter.post(
  "/analyze",
  aiLimiter,
  asyncHandler(async (req, res) => {
    const body = parse(
      z.object({
        title: z.string().min(1).max(200),
        extractedText: z.string().min(200).max(200_000),
        lang: z.enum(["en", "id"]).default("en"),
      }),
      req.body,
    );

    const provider = getProvider();
    const analysis: MaterialAnalysis = provider
      ? await generateValidated(provider, analysisPrompt(body.extractedText, body.lang), MaterialAnalysisSchema)
      : MaterialAnalysisSchema.parse(heuristicAnalyze(body.extractedText, body.title));

    res.json({
      analysis,
      analysisMode: generationModeLabel(),
      isDemo: !provider,
    });
  }),
);

/**
 * POST /api/generation/world
 * Stateless RPG generation: receives { extractedText, analysis, config, lang }
 * and returns a grounded, Zod-validated WorldConfig JSON.
 */
generationRouter.post(
  "/world",
  aiLimiter,
  asyncHandler(async (req, res) => {
    const body = parse(
      z.object({
        extractedText: z.string().min(50).max(200_000),
        analysis: MaterialAnalysisSchema,
        config: GenerationConfigSchema,
        lang: z.enum(["en", "id"]).default("en"),
      }),
      req.body,
    );

    const provider = getProvider();
    let config: WorldConfig = provider
      ? await generateValidated(
          provider,
          worldPrompt(body.analysis, body.config, body.lang),
          WorldConfigSchema,
          (raw) => normalizeWorldJson(raw, body.analysis),
        )
      : WorldConfigSchema.parse(generateDemoWorld(body.analysis, body.config));

    config = {
      ...config,
      audience: body.config.audience,
      difficulty: body.config.difficulty,
      theme: body.config.theme,
    };
    const { config: grounded, flagged } = applyGrounding(
      config,
      body.extractedText,
      body.analysis.insufficient,
    );

    res.json({
      worldConfig: grounded,
      generationMode: generationModeLabel(),
      isDemo: !provider,
      flagged,
    });
  }),
);
