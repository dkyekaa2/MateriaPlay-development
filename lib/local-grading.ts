import {
  ChoiceAnswerSchema,
  ChoicePayloadSchema,
  FillBlankAnswerSchema,
  MatchingAnswerSchema,
  MatchingPayloadSchema,
  OrderingAnswerSchema,
  TrueFalseAnswerSchema,
  type PlayerAnswer,
  type PublicQuestion,
  type QuestionConfig,
} from "@/shared/schemas/question";

export type StoredQuestion = QuestionConfig & {
  id: string;
  regionId: string;
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();

export function toPublicQuestion(q: StoredQuestion): PublicQuestion {
  return {
    id: q.id,
    type: q.type,
    prompt: q.prompt,
    payload: (q.payload ?? {}) as Record<string, unknown>,
    difficulty: q.difficulty,
  };
}

export function correctAnswerText(q: StoredQuestion): string {
  switch (q.type) {
    case "MULTIPLE_CHOICE":
    case "SCENARIO": {
      const { options } = ChoicePayloadSchema.parse(q.payload);
      return options[ChoiceAnswerSchema.parse(q.answer).index] ?? "";
    }
    case "TRUE_FALSE":
      return TrueFalseAnswerSchema.parse(q.answer).value ? "True" : "False";
    case "FILL_BLANK":
      return FillBlankAnswerSchema.parse(q.answer).accepted[0];
    case "ORDERING":
      return OrderingAnswerSchema.parse(q.answer).order.map((x, i) => `${i + 1}. ${x}`).join("  ");
    case "MATCHING": {
      const { left, right } = MatchingPayloadSchema.parse(q.payload);
      const { pairs } = MatchingAnswerSchema.parse(q.answer);
      return left.map((l, i) => `${l} → ${right[pairs[i]]}`).join("; ");
    }
  }
}

export function gradeAnswer(q: StoredQuestion, answer: PlayerAnswer): boolean {
  switch (q.type) {
    case "MULTIPLE_CHOICE":
    case "SCENARIO":
      return "index" in answer && answer.index === ChoiceAnswerSchema.parse(q.answer).index;
    case "TRUE_FALSE":
      return "value" in answer && answer.value === TrueFalseAnswerSchema.parse(q.answer).value;
    case "FILL_BLANK":
      return "text" in answer && FillBlankAnswerSchema.parse(q.answer).accepted.some((a) => norm(a) === norm(answer.text));
    case "ORDERING": {
      if (!("order" in answer)) return false;
      const expected = OrderingAnswerSchema.parse(q.answer).order;
      return expected.length === answer.order.length && expected.every((x, i) => x === answer.order[i]);
    }
    case "MATCHING": {
      if (!("pairs" in answer)) return false;
      const expected = MatchingAnswerSchema.parse(q.answer).pairs;
      return expected.length === answer.pairs.length && expected.every((x, i) => x === answer.pairs[i]);
    }
  }
}

export function hintFor(q: StoredQuestion): { eliminate?: number[]; text: string } {
  switch (q.type) {
    case "MULTIPLE_CHOICE":
    case "SCENARIO": {
      const { options } = ChoicePayloadSchema.parse(q.payload);
      const correct = ChoiceAnswerSchema.parse(q.answer).index;
      const wrong = options.map((_, i) => i).filter((i) => i !== correct);
      const eliminate = wrong.slice(0, Math.max(0, Math.min(2, options.length - 2)));
      return {
        eliminate,
        text: eliminate.length ? "Two misleading options fade away..." : "Trust the option you can explain.",
      };
    }
    case "FILL_BLANK": {
      const a = FillBlankAnswerSchema.parse(q.answer).accepted[0];
      return { text: `The answer starts with "${a[0]}" and has ${a.length} characters.` };
    }
    case "ORDERING":
      return { text: `The first item is: "${OrderingAnswerSchema.parse(q.answer).order[0]}"` };
    case "MATCHING": {
      const { left, right } = MatchingPayloadSchema.parse(q.payload);
      const { pairs } = MatchingAnswerSchema.parse(q.answer);
      return { text: `"${left[0]}" matches "${right[pairs[0]]}".` };
    }
    case "TRUE_FALSE":
      return {
        text: `Recall the source: "${q.sourceExcerpt.slice(0, 140)}${q.sourceExcerpt.length > 140 ? "…" : ""}"`,
      };
  }
}
