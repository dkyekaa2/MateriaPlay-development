"use client";

import React, { useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, XCircle } from "lucide-react";
import type { AnswerFeedback, PlayerAnswer, PublicQuestion } from "./types";
import { Badge, Button, Input, Select } from "@/components/ui/primitives";

export function QuestionWidget({
  question,
  eliminatedIndices = [],
  disabled = false,
  feedback,
  onSubmit,
  onContinue,
  continueLabel = "Continue",
}: {
  question: PublicQuestion;
  eliminatedIndices?: number[];
  disabled?: boolean;
  feedback: AnswerFeedback | null;
  onSubmit: (answer: PlayerAnswer) => void;
  onContinue?: () => void;
  continueLabel?: string;
}) {
  const options = Array.isArray(question.payload.options)
    ? (question.payload.options as string[])
    : [];
  const orderingItems = Array.isArray(question.payload.items)
    ? (question.payload.items as string[])
    : [];
  const matchLeft = Array.isArray(question.payload.left)
    ? (question.payload.left as string[])
    : [];
  const matchRight = Array.isArray(question.payload.right)
    ? (question.payload.right as string[])
    : [];

  const [prevQId, setPrevQId] = useState(question.id);
  const [fillText, setFillText] = useState("");
  const [orderList, setOrderList] = useState<string[]>(orderingItems);
  const [pairs, setPairs] = useState<number[]>(() => matchLeft.map((_, i) => i % Math.max(1, matchRight.length)));

  if (prevQId !== question.id) {
    setPrevQId(question.id);
    setFillText("");
    setOrderList(orderingItems);
    setPairs(matchLeft.map((_, i) => i % Math.max(1, matchRight.length)));
  }

  const moveItem = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= orderList.length) return;
    const copy = [...orderList];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setOrderList(copy);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge tone="purple">{question.type.replace("_", " ")}</Badge>
        <Badge
          tone={
            question.difficulty === "HARD"
              ? "rose"
              : question.difficulty === "MEDIUM"
                ? "gold"
                : "emerald"
          }
        >
          {question.difficulty}
        </Badge>
      </div>

      <p className="text-base font-semibold text-white leading-snug">{question.prompt}</p>

      {!feedback && (
        <>
          {(question.type === "MULTIPLE_CHOICE" || question.type === "SCENARIO") && (
            <div className="grid gap-2 sm:grid-cols-2">
              {options.map((opt, idx) => {
                const hiddenByHint = eliminatedIndices.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={disabled || hiddenByHint}
                    onClick={() => onSubmit({ index: idx })}
                    className={`rounded-xl border p-3 text-left text-sm transition-all cursor-pointer ${
                      hiddenByHint
                        ? "border-slate-800 bg-slate-900/30 text-slate-600 line-through opacity-40"
                        : "border-slate-700 bg-slate-900/80 text-slate-100 hover:border-amber-400 hover:bg-violet-950/40"
                    }`}
                  >
                    <span className="mr-2 font-bold text-amber-400">{String.fromCharCode(65 + idx)}.</span>
                    {opt}
                  </button>
                );
              })}
            </div>
          )}

          {question.type === "TRUE_FALSE" && (
            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="secondary"
                disabled={disabled}
                onClick={() => onSubmit({ value: true })}
              >
                True
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={disabled}
                onClick={() => onSubmit({ value: false })}
              >
                False
              </Button>
            </div>
          )}

          {question.type === "FILL_BLANK" && (
            <div className="space-y-3">
              {options.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {options.map((word) => (
                    <button
                      key={word}
                      type="button"
                      disabled={disabled}
                      onClick={() => setFillText(word)}
                      className={`rounded-lg border px-3 py-1 text-xs font-semibold cursor-pointer ${
                        fillText === word
                          ? "border-amber-400 bg-amber-500/20 text-amber-200"
                          : "border-slate-700 bg-slate-900 text-slate-300 hover:border-violet-400"
                      }`}
                    >
                      {word}
                    </button>
                  ))}
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (fillText.trim()) onSubmit({ text: fillText.trim() });
                }}
                className="flex gap-2"
              >
                <Input
                  placeholder="Type or click the missing term..."
                  value={fillText}
                  onChange={(e) => setFillText(e.target.value)}
                  disabled={disabled}
                />
                <Button type="submit" variant="gold" disabled={disabled || !fillText.trim()}>
                  Submit
                </Button>
              </form>
            </div>
          )}

          {question.type === "ORDERING" && (
            <div className="space-y-2.5">
              {orderList.map((item, idx) => (
                <div
                  key={item}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-slate-100"
                >
                  <span>
                    <strong className="mr-2 text-amber-400">{idx + 1}.</strong>
                    {item}
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      aria-label="Move up"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0 || disabled}
                      className="rounded bg-slate-800 p-1 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Move down"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === orderList.length - 1 || disabled}
                      className="rounded bg-slate-800 p-1 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="gold"
                disabled={disabled}
                onClick={() => onSubmit({ order: orderList })}
              >
                Confirm Sequence
              </Button>
            </div>
          )}

          {question.type === "MATCHING" && (
            <div className="space-y-3">
              {matchLeft.map((term, idx) => (
                <div
                  key={term}
                  className="grid items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 sm:grid-cols-12"
                >
                  <span className="text-xs font-semibold text-amber-300 sm:col-span-4">{term}</span>
                  <div className="sm:col-span-8">
                    <Select
                      value={String(pairs[idx] ?? 0)}
                      disabled={disabled}
                      onChange={(e) => {
                        const next = [...pairs];
                        next[idx] = Number(e.target.value);
                        setPairs(next);
                      }}
                    >
                      {matchRight.map((desc, rIdx) => (
                        <option key={rIdx} value={rIdx}>
                          {desc}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="gold"
                disabled={disabled}
                onClick={() => onSubmit({ pairs })}
              >
                Submit Matches
              </Button>
            </div>
          )}
        </>
      )}

      {feedback && (
        <div
          className={`rounded-2xl border p-4 space-y-2.5 ${
            feedback.correct
              ? "border-emerald-500/50 bg-emerald-950/40"
              : "border-amber-500/50 bg-amber-950/35"
          }`}
        >
          <div className="flex items-center gap-2 font-bold text-sm">
            {feedback.correct ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Correct! Knowledge Strike Landed!
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-amber-300">
                <XCircle className="h-4 w-4" />
                Review Moment — Correct Answer: {feedback.correctAnswerText}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">{feedback.explanation}</p>
          {feedback.sourceExcerpt && (
            <p className="rounded-lg bg-slate-950/70 p-2 text-[11px] text-slate-400 italic">
              Source Reference: &ldquo;{feedback.sourceExcerpt}&rdquo;
            </p>
          )}
          {onContinue && (
            <div className="pt-1 flex justify-end">
              <Button type="button" variant="gold" size="sm" onClick={onContinue}>
                {continueLabel}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
