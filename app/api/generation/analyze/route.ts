import { NextResponse } from "next/server";
import { z, type ZodType } from "zod";
import { extractJson, generationModeLabel, getProvider, type LLMProvider } from "@/server/src/modules/ai/provider";
import { analysisPrompt, repairPrompt } from "@/server/src/modules/ai/prompts";
import { heuristicAnalyze } from "@/server/src/modules/ai/demo/heuristicAnalyzer";
import { MaterialAnalysisSchema, type MaterialAnalysis } from "@/shared/schemas/analysis";

export const maxDuration = 60;

const RequestSchema = z.object({
  title: z.string().min(1).max(200),
  extractedText: z.string().min(200).max(200_000),
  lang: z.enum(["en", "id"]).default("en"),
});

async function generateValidated<T>(
  provider: LLMProvider,
  prompt: { system: string; user: string },
  schema: ZodType<T>,
): Promise<T> {
  let raw = await provider.completeJSON(prompt);
  for (let attempt = 0; attempt < 2; attempt++) {
    let issues: string;
    try {
      const parsed = schema.safeParse(extractJson(raw));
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
    const { title, extractedText, lang } = parsed.data;
    const provider = getProvider();
    const analysis: MaterialAnalysis = provider
      ? await generateValidated(provider, analysisPrompt(extractedText, lang), MaterialAnalysisSchema)
      : MaterialAnalysisSchema.parse(heuristicAnalyze(extractedText, title));

    return NextResponse.json({
      analysis,
      analysisMode: generationModeLabel(),
      isDemo: !provider,
    });
  } catch (err) {
    console.error("[api/generation/analyze]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Analysis failed" },
      { status: 500 },
    );
  }
}
