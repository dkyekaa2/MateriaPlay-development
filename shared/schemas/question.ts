import { z } from "zod";

/**
 * Question payload/answer contracts. The payload is safe to send to players;
 * the answer key stays on the server and is only exposed to the world owner.
 */
const options = z.array(z.string().min(1).max(300)).min(2).max(6);

export const ChoicePayloadSchema = z.object({ options });
export const ChoiceAnswerSchema = z.object({ index: z.number().int().min(0).max(5) });

export const TrueFalsePayloadSchema = z.object({});
export const TrueFalseAnswerSchema = z.object({ value: z.boolean() });

export const FillBlankPayloadSchema = z.object({ options: options.optional() });
export const FillBlankAnswerSchema = z.object({
  accepted: z.array(z.string().min(1).max(120)).min(1).max(5),
});

export const OrderingPayloadSchema = z.object({
  items: z.array(z.string().min(1).max(200)).min(2).max(6),
});
export const OrderingAnswerSchema = z.object({
  order: z.array(z.string().min(1).max(200)).min(2).max(6),
});

export const MatchingPayloadSchema = z.object({
  left: z.array(z.string().min(1).max(200)).min(2).max(5),
  right: z.array(z.string().min(1).max(300)).min(2).max(5),
});
export const MatchingAnswerSchema = z.object({
  pairs: z.array(z.number().int().min(0).max(4)).min(2).max(5),
});

const base = {
  key: z.string().min(1).max(60),
  prompt: z.string().min(3).max(1000),
  explanation: z.string().min(1).max(1500),
  sourceExcerpt: z.string().max(1500).default(""),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
  needsReview: z.boolean().default(false),
};

export const QuestionConfigSchema = z
  .discriminatedUnion("type", [
    z.object({ ...base, type: z.literal("MULTIPLE_CHOICE"), payload: ChoicePayloadSchema, answer: ChoiceAnswerSchema }),
    z.object({ ...base, type: z.literal("SCENARIO"), payload: ChoicePayloadSchema, answer: ChoiceAnswerSchema }),
    z.object({ ...base, type: z.literal("TRUE_FALSE"), payload: TrueFalsePayloadSchema, answer: TrueFalseAnswerSchema }),
    z.object({ ...base, type: z.literal("FILL_BLANK"), payload: FillBlankPayloadSchema, answer: FillBlankAnswerSchema }),
    z.object({ ...base, type: z.literal("ORDERING"), payload: OrderingPayloadSchema, answer: OrderingAnswerSchema }),
    z.object({ ...base, type: z.literal("MATCHING"), payload: MatchingPayloadSchema, answer: MatchingAnswerSchema }),
  ])
  .superRefine((q, ctx) => {
    if ((q.type === "MULTIPLE_CHOICE" || q.type === "SCENARIO") && q.answer.index >= q.payload.options.length) {
      ctx.addIssue({ code: "custom", message: "Answer index out of range", path: ["answer"] });
    }
    if (q.type === "ORDERING") {
      const a = [...q.answer.order].sort().join("|");
      const b = [...q.payload.items].sort().join("|");
      if (a !== b) ctx.addIssue({ code: "custom", message: "Ordering answer must use payload items", path: ["answer"] });
    }
    if (q.type === "MATCHING") {
      const { left, right } = q.payload;
      if (left.length !== right.length || q.answer.pairs.length !== left.length) {
        ctx.addIssue({ code: "custom", message: "Matching sides and pairs must have equal length", path: ["answer"] });
      } else if (new Set(q.answer.pairs).size !== q.answer.pairs.length || q.answer.pairs.some((p) => p >= right.length)) {
        ctx.addIssue({ code: "custom", message: "Matching pairs must be a permutation", path: ["answer"] });
      }
    }
  });

export type QuestionConfig = z.infer<typeof QuestionConfigSchema>;

/** What a player submits for each question type. */
export const PlayerAnswerSchema = z.union([
  z.object({ index: z.number().int().min(0).max(5) }),
  z.object({ value: z.boolean() }),
  z.object({ text: z.string().max(200) }),
  z.object({ order: z.array(z.string().max(200)).max(6) }),
  z.object({ pairs: z.array(z.number().int().min(0).max(4)).max(5) }),
]);
export type PlayerAnswer = z.infer<typeof PlayerAnswerSchema>;

/** Sanitized question sent to players. */
export interface PublicQuestion {
  id: string;
  type: QuestionConfig["type"];
  prompt: string;
  payload: Record<string, unknown>;
  difficulty: "EASY" | "MEDIUM" | "HARD";
}

export interface AnswerFeedback {
  correct: boolean;
  correctAnswerText: string;
  explanation: string;
  sourceExcerpt: string;
}
