"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, FileBarChart2, Gamepad2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLanguage } from "@/components/providers/language-provider";
import { Badge, Button, Card, ProgressBar } from "@/components/ui/primitives";
import { formatDuration } from "@/lib/utils";

interface Adventure {
  progressId: string;
  worldId: string;
  worldName: string;
  subject: string;
  theme: string;
  difficulty: string;
  isDemo: boolean;
  expEarned: number;
  timeSpentSec: number;
  completedQuests: number;
  totalQuests: number;
  completedAt: string | null;
}

interface WorldReport {
  worldName: string;
  subject: string;
  accuracy: number | null;
  correctAnswers: number;
  incorrectAnswers: number;
  improvement: number | null;
  weakTopics: string[];
  regionMastery: Array<{
    regionKey: string;
    regionName: string;
    topicTitle: string;
    accuracy: number | null;
    questsCompleted: number;
    questsTotal: number;
    needsReview: boolean;
  }>;
}

export default function MyAdventuresPage() {
  const { t } = useLanguage();
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [report, setReport] = useState<WorldReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ adventures: Adventure[] }>("/api/player/adventures")
      .then((d) => setAdventures(d.adventures))
      .finally(() => setLoading(false));
  }, []);

  const openReport = async (worldId: string) => {
    const { report: r } = await apiFetch<{ report: WorldReport }>(`/api/game/${worldId}/report`);
    setReport(r);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">{t.player.adventuresTitle}</h1>
        <p className="text-sm text-slate-400">{t.player.adventuresSub}</p>
      </div>

      {report && (
        <Card className="p-6 border-violet-500/50 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Badge tone="purple">World Learning Report</Badge>
              <h2 className="mt-1 text-xl font-bold text-white">{report.worldName}</h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setReport(null)}>
              Close
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-900/70 p-3">
              <p className="text-xs text-slate-400">Overall Accuracy</p>
              <p className="text-xl font-bold text-amber-300">
                {report.accuracy !== null ? `${report.accuracy}%` : "No answers yet"}
              </p>
            </div>
            <div className="rounded-xl bg-slate-900/70 p-3">
              <p className="text-xs text-slate-400">Correct / Incorrect</p>
              <p className="text-xl font-bold text-white">
                {report.correctAnswers} / {report.incorrectAnswers}
              </p>
            </div>
            <div className="rounded-xl bg-slate-900/70 p-3">
              <p className="text-xs text-slate-400">Learning Trend</p>
              <p className="text-xl font-bold text-emerald-400">
                {report.improvement !== null
                  ? `${report.improvement >= 0 ? "+" : ""}${report.improvement}%`
                  : "Keep practicing"}
              </p>
            </div>
          </div>
          <div className="space-y-2.5">
            {report.regionMastery.map((rm) => (
              <div key={rm.regionKey} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-200">
                    {rm.regionName} — <span className="text-slate-400">{rm.topicTitle}</span>
                  </span>
                  <span className="text-amber-300">
                    {rm.accuracy !== null ? `${rm.accuracy}%` : "—"} ({rm.questsCompleted}/{rm.questsTotal} quests)
                  </span>
                </div>
                <ProgressBar value={rm.accuracy ?? 0} tone={rm.needsReview ? "rose" : "emerald"} />
              </div>
            ))}
          </div>
          {report.weakTopics.length > 0 && (
            <p className="text-xs text-amber-300">
              Suggested review topics: {report.weakTopics.join(", ")}. Re-visit the region NPCs for guided explanations!
            </p>
          )}
        </Card>
      )}

      {loading ? (
        <p className="text-sm text-slate-400">Loading your adventures...</p>
      ) : adventures.length === 0 ? (
        <Card className="p-10 text-center space-y-3">
          <p className="text-slate-300">You haven&apos;t entered any worlds yet.</p>
          <Link href="/player">
            <Button variant="gold">Browse the Game Library</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {adventures.map((a) => (
            <Card key={a.progressId} className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone={a.completedAt ? "emerald" : "sky"}>
                      {a.completedAt ? "Completed" : "In Progress"}
                    </Badge>
                    <Badge tone="purple">{a.subject}</Badge>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-white">{a.worldName}</h2>
                </div>
                <span className="text-xs font-semibold text-amber-300">+{a.expEarned} EXP</span>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>{t.player.questProgress}</span>
                  <span>
                    {a.completedQuests} / {a.totalQuests}
                  </span>
                </div>
                <ProgressBar value={a.completedQuests} max={Math.max(1, a.totalQuests)} tone="emerald" />
              </div>

              <div className="flex items-center justify-between border-t border-slate-800 pt-3">
                <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                  <Clock className="h-3.5 w-3.5" />
                  {formatDuration(a.timeSpentSec)}
                </span>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => void openReport(a.worldId)}>
                    <FileBarChart2 className="h-3.5 w-3.5" />
                    {t.player.report}
                  </Button>
                  <Link href={`/play/${a.worldId}`}>
                    <Button variant="gold" size="sm">
                      <Gamepad2 className="h-3.5 w-3.5" />
                      {a.completedAt ? t.player.replayBtn : t.player.continueBtn}
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
