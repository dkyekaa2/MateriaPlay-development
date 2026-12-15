import { z } from "zod";
import { AudienceSchema, DifficultySchema, QuestionTypeSchema, ThemeSchema } from "./enums";

/** Output of STEP 2/3 (content analysis + structuring). */
export const AnalyzedTopicSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(1500),
  objectives: z.array(z.string().min(1).max(300)).min(1).max(6),
  concepts: z
    .array(z.object({ term: z.string().min(1).max(120), definition: z.string().min(1).max(600) }))
    .max(10),
  facts: z.array(z.string().min(1).max(600)).max(12),
  examples: z.array(z.string().min(1).max(600)).max(6).default([]),
  explanation: z.string().min(1).max(3000),
  sourceExcerpt: z.string().max(1500),
  difficulty: DifficultySchema,
});
export type AnalyzedTopic = z.infer<typeof AnalyzedTopicSchema>;

export const MaterialAnalysisSchema = z.object({
  subject: z.string().min(1).max(160),
  overview: z.string().min(1).max(2000),
  topics: z.array(AnalyzedTopicSchema).min(1).max(8),
  relationships: z
    .array(z.object({ from: z.string().max(200), to: z.string().max(200), description: z.string().max(400) }))
    .max(12)
    .default([]),
  insufficient: z.boolean().default(false),
  warnings: z.array(z.string().max(400)).max(10).default([]),
});
export type MaterialAnalysis = z.infer<typeof MaterialAnalysisSchema>;

/** Creator configuration for world generation (Create World — step 3). */
export const GenerationConfigSchema = z.object({
  materialId: z.string().min(1),
  worldName: z.string().max(160).optional(),
  audience: AudienceSchema,
  difficulty: DifficultySchema,
  theme: ThemeSchema,
  regionCount: z.number().int().min(1).max(6),
  questionsPerRegion: z.number().int().min(3).max(8),
  includeBoss: z.boolean(),
  questionTypes: z.array(QuestionTypeSchema).min(1),
});
export type GenerationConfig = z.infer<typeof GenerationConfigSchema>;
