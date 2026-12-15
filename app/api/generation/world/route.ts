import { NextResponse } from "next/server";
import { z, type ZodType } from "zod";
import { extractJson, generationModeLabel, getProvider, type LLMProvider } from "@/server/src/modules/ai/provider";
import { repairPrompt, worldPrompt } from "@/server/src/modules/ai/prompts";
import { generateDemoWorld } from "@/server/src/modules/ai/demo/demoWorldGenerator";
import { applyGrounding } from "@/server/src/modules/generation/grounding";
import { normalizeWorldJson } from "@/server/src/modules/generation/normalizeWorld";
import { GenerationConfigSchema, MaterialAnalysisSchema } from "@/shared/schemas/analysis";
import { WorldConfigSchema, type WorldConfig } from "@/shared/schemas/world";

export const maxDuration = 60;

const RequestSchema = z.object({
  extractedText: z.string().min(50).max(200_000),
  analysis: MaterialAnalysisSchema,
  config: GenerationConfigSchema,
  lang: z.enum(["en", "id"]).default("en"),
});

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

export async function POST(req: Request) {
  try {
    const parsed = RequestSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 400 });
    }
    const { extractedText, analysis, config: cfg, lang } = parsed.data;
    const provider = getProvider();
    let config: WorldConfig = provider
      ? await generateValidated(
          provider,
          worldPrompt(analysis, cfg, lang),
          WorldConfigSchema,
          (raw) => normalizeWorldJson(raw, analysis),
        )
      : WorldConfigSchema.parse(generateDemoWorld(analysis, cfg));

    config = {
      ...config,
      audience: cfg.audience,
      difficulty: cfg.difficulty,
      theme: cfg.theme,
    };
    const { config: grounded, flagged } = applyGrounding(config, extractedText, analysis.insufficient);

    return NextResponse.json({
      worldConfig: grounded,
      generationMode: generationModeLabel(),
      isDemo: !provider,
      flagged,
    });
  } catch (err) {
    console.error("[api/generation/world]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "World generation failed" },
      { status: 500 },
    );
  }
}
