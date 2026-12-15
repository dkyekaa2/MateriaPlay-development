"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useLanguage } from "@/components/providers/language-provider";
import { Badge, Card, ProgressBar } from "@/components/ui/primitives";
import { formatDuration } from "@/lib/utils";

interface PlayerStats {
  worldsStarted: number;
  worldsCompleted: number;
  completedQuests: number;
  totalAnswers: number;
  correctAnswers: number;
  incorrectAnswers?: number;
  accuracy: number | null;
  totalTimeSec: number;
  topicMastery: Array<{
    topicTitle: string;
    worldName: string;
    attempts: number;
    correct: number;
    accuracy: number;
    needsReview: boolean;
  }>;
}

export default function LearningStatsPage() {
  const { t } = useLanguage();
  const [stats, setStats] = useState<PlayerStats | null>(null);

  useEffect(() => {
    apiFetch<{ stats: PlayerStats }>("/api/player/stats").then((d) => setStats(d.stats));
  }, []);

  if (!stats) return <div className="text-sm text-slate-400">Loading learning statistics...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">{t.player.statsTitle}</h1>
        <p className="text-sm text-slate-400">{t.player.statsSub}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs uppercase text-slate-400">{t.player.completedQuests}</p>
          <p className="mt-1 text-3xl font-extrabold text-white">{stats.completedQuests}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase text-slate-400">{t.player.correctAnswers}</p>
          <p className="mt-1 text-3xl font-extrabold text-emerald-400">
            {stats.correctAnswers}{" "}
            <span className="text-sm font-normal text-slate-400">/ {stats.totalAnswers}</span>
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase text-slate-400">{t.player.masteryAccuracy}</p>
          <p className="mt-1 text-3xl font-extrabold text-amber-400">
            {stats.accuracy !== null ? `${stats.accuracy}%` : "—"}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase text-slate-400">{t.player.activeStudyTime}</p>
          <p className="mt-1 text-3xl font-extrabold text-violet-300">{formatDuration(stats.totalTimeSec)}</p>
        </Card>
      </div>

      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-bold text-white">{t.player.topicBreakdown}</h2>
        {stats.topicMastery.length === 0 ? (
          <p className="text-sm text-slate-400">
            Complete challenges or knowledge battles inside any RPG world to populate topic mastery.
          </p>
        ) : (
          <div className="space-y-4">
            {stats.topicMastery.map((tm, idx) => (
              <div key={`${tm.worldName}-${idx}`} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div>
                    <span className="font-semibold text-white">{tm.topicTitle}</span>
                    <span className="ml-2 text-xs text-slate-400">({tm.worldName})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {tm.needsReview && <Badge tone="rose">{t.player.suggestedReview}</Badge>}
                    <span className="text-xs font-semibold text-amber-300">
                      {tm.accuracy}% ({tm.correct}/{tm.attempts})
                    </span>
                  </div>
                </div>
                <ProgressBar value={tm.accuracy} tone={tm.needsReview ? "rose" : "emerald"} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
