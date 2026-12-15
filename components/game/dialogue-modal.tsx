"use client";

import React, { useState } from "react";
import { BookOpen, CheckCircle2, HelpCircle, ScrollText, Sparkles, X } from "lucide-react";
import type { PublicQuestion, RuntimeNpc, RuntimeQuest } from "./types";
import { Badge, Button, Card } from "@/components/ui/primitives";

export function DialogueModal({
  npc,
  quests,
  onClose,
  onAcceptQuest,
  onCompleteQuest,
  onStartChallenge,
}: {
  npc: RuntimeNpc;
  quests: RuntimeQuest[];
  onClose: () => void;
  onAcceptQuest: (questId: string) => void;
  onCompleteQuest: (questId: string) => void;
  onStartChallenge: (question: PublicQuestion) => void;
}) {
  const pages = [
    { kind: "greeting" as const, text: npc.dialogue.greeting, source: "" },
    ...npc.dialogue.lessons.map((l, idx) => ({
      kind: "lesson" as const,
      title: `Lesson ${idx + 1} of ${npc.dialogue.lessons.length}`,
      text: l.text,
      source: l.sourceExcerpt,
    })),
    { kind: "farewell" as const, text: npc.dialogue.farewell, source: "" },
  ];

  const [pageIdx, setPageIdx] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const current = pages[pageIdx] ?? pages[0];

  const npcQuests = quests.filter((q) => q.giverNpcKey === npc.key);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3 sm:items-center sm:p-6">
      <Card className="w-full max-w-2xl border-violet-500/50 bg-[#0d142b] p-5 sm:p-6 space-y-4 shadow-2xl">
        {/* Speaker bar */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-amber-500 text-lg font-extrabold text-white shadow">
              {npc.name[0]}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white">{npc.name}</h3>
                <Badge tone="purple">{npc.role}</Badge>
              </div>
              <p className="text-xs text-slate-400">
                Dialogue {pageIdx + 1} / {pages.length}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close dialogue"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Visual novel text box */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 space-y-2.5 min-h-[120px]">
          {current.kind === "lesson" && (
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400">
              <BookOpen className="h-3.5 w-3.5" />
              {current.title}
            </div>
          )}
          <p className="text-sm sm:text-base text-slate-100 leading-relaxed">{current.text}</p>
          {current.source && (
            <p className="rounded-lg bg-slate-950/80 p-2 text-[11px] text-slate-400 italic">
              Source Excerpt: &ldquo;{current.source}&rdquo;
            </p>
          )}
        </div>

        {/* Study Hint */}
        {showHint && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-950/30 p-3 text-xs text-amber-200">
            <strong>Mentor Hint:</strong> {npc.hint}
          </div>
        )}

        {/* Dialogue choices & progression */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={() => setShowHint((v) => !v)}>
            <HelpCircle className="h-4 w-4 text-amber-400" />
            {showHint ? "Hide Hint" : "Ask for Study Hint"}
          </Button>
          <div className="flex gap-2">
            {pageIdx > 0 && (
              <Button variant="secondary" size="sm" onClick={() => setPageIdx((i) => i - 1)}>
                Previous
              </Button>
            )}
            {pageIdx < pages.length - 1 ? (
              <Button variant="gold" size="sm" onClick={() => setPageIdx((i) => i + 1)}>
                Next Lesson →
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={onClose}>
                Farewell
              </Button>
            )}
          </div>
        </div>

        {/* Associated Quests & Challenges */}
        {npcQuests.length > 0 && (
          <div className="space-y-2.5 border-t border-slate-800 pt-3">
            <span className="text-xs font-bold uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
              <ScrollText className="h-3.5 w-3.5" />
              Mentor Quests
            </span>
            {npcQuests.map((q) => {
              const allDone = q.objectives.every((o) => o.done);
              const pendingQuestions = q.objectives
                .flatMap((o) => o.questions ?? [])
                .filter((question) => !question.answered);

              return (
                <div
                  key={q.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Badge tone={q.type === "MAIN" ? "gold" : "purple"}>{q.type}</Badge>
                      <span className="text-sm font-semibold text-white">{q.title}</span>
                    </div>
                    <p className="text-xs text-slate-400">{q.learningObjective}</p>
                    <p className="text-[11px] text-amber-300">
                      Reward: +{q.rewardExp} EXP • +{q.rewardGold} Gold
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {q.status === "COMPLETED" ? (
                      <Badge tone="emerald">
                        <CheckCircle2 className="h-3 w-3" /> Completed
                      </Badge>
                    ) : allDone ? (
                      <Button variant="gold" size="sm" onClick={() => onCompleteQuest(q.id)}>
                        <Sparkles className="h-3.5 w-3.5" />
                        Claim Reward
                      </Button>
                    ) : (
                      <>
                        {q.status === "AVAILABLE" && (
                          <Button variant="primary" size="sm" onClick={() => onAcceptQuest(q.id)}>
                            Accept Quest
                          </Button>
                        )}
                        {pendingQuestions.length > 0 && (
                          <Button
                            variant="gold"
                            size="sm"
                            onClick={() => onStartChallenge(pendingQuestions[0])}
                          >
                            Take Challenge ({pendingQuestions.length})
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
