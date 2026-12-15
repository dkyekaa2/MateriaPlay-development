"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useLanguage } from "@/components/providers/language-provider";
import { Badge, Card, ProgressBar, Select } from "@/components/ui/primitives";
import { formatDuration } from "@/lib/utils";

interface WorldOption {
  id: string;
  name: string;
  status: string;
}

interface WorldAnalytics {
  world: { id: string; name: string; subject: string; status: string };
  totalPlayers: number;
  completions: number;
  totalAnswers: number;
  overallAccuracy: number | null;
  averageTimeSec: number;
  regionBreakdown: Array<{
    regionId: string;
    regionName: string;
    topicTitle: string;
    attempts: number;
    correct: number;
    accuracy: number | null;
    questCompletions: number;
    maxPossibleCompletions: number;
  }>;
  hardestQuestions: Array<{
    id: string;
    regionName: string;
    topicTitle: string;
    prompt: string;
    type: string;
    difficulty: string;
    attempts: number;
    accuracy: number | null;
  }>;
  players: Array<{
    progressId: string;
    characterName: string;
    characterClass: string;
    level: number;
    questsCompleted: number;
    totalQuests: number;
    attempts: number;
    accuracy: number | null;
    expEarned: number;
    timeSpentSec: number;
    completedAt: string | null;
  }>;
}

export default function CreatorAnalyticsPage() {
  const { t } = useLanguage();
  const [worlds, setWorlds] = useState<WorldOption[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [analytics, setAnalytics] = useState<WorldAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ worlds: WorldOption[] }>("/api/worlds?scope=mine")
      .then((d) => {
        setWorlds(d.worlds);
        if (d.worlds[0]) setSelectedId(d.worlds[0].id);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    apiFetch<{ analytics: WorldAnalytics }>(`/api/analytics/creator/worlds/${selectedId}`)
      .then((d) => setAnalytics(d.analytics))
      .catch(() => setAnalytics(null));
  }, [selectedId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">{t.creator.analyticsTitle}</h1>
          <p className="text-sm text-slate-400">{t.creator.analyticsSub}</p>
        </div>
        {worlds.length > 0 && (
          <div className="w-full sm:w-72">
            <Select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
              {worlds.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.status})
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-slate-400">Loading analytics...</p>
      ) : !analytics ? (
        <Card className="p-8 text-center text-sm text-slate-400">
          Create a world first to view player learning analytics.
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-5">
              <p className="text-xs uppercase text-slate-400">{t.creator.activeLearners}</p>
              <p className="mt-1 text-3xl font-extrabold text-white">{analytics.totalPlayers}</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs uppercase text-slate-400">{t.creator.worldCompletions}</p>
              <p className="mt-1 text-3xl font-extrabold text-emerald-400">{analytics.completions}</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs uppercase text-slate-400">{t.creator.answerAccuracy}</p>
              <p className="mt-1 text-3xl font-extrabold text-amber-400">
                {analytics.overallAccuracy !== null ? `${analytics.overallAccuracy}%` : "—"}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs uppercase text-slate-400">{t.creator.avgStudyTime}</p>
              <p className="mt-1 text-3xl font-extrabold text-violet-300">
                {formatDuration(analytics.averageTimeSec)}
              </p>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="p-6 lg:col-span-7 space-y-4">
              <h2 className="text-lg font-bold text-white">{t.creator.topicMasteryByRegion}</h2>
              <div className="space-y-4">
                {analytics.regionBreakdown.map((r) => (
                  <div key={r.regionId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <div>
                        <span className="font-semibold text-white">{r.regionName}</span>
                        <span className="ml-2 text-xs text-slate-400">({r.topicTitle})</span>
                      </div>
                      <span className="text-xs font-semibold text-amber-300">
                        {r.accuracy !== null ? `${r.accuracy}% (${r.correct}/${r.attempts})` : "No attempts yet"}
                      </span>
                    </div>
                    <ProgressBar
                      value={r.accuracy ?? 0}
                      tone={(r.accuracy ?? 0) >= 75 ? "emerald" : (r.accuracy ?? 0) >= 50 ? "gold" : "rose"}
                    />
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6 lg:col-span-5 space-y-4">
              <h2 className="text-lg font-bold text-white">{t.creator.hardestQuestions}</h2>
              {analytics.hardestQuestions.length === 0 ? (
                <p className="text-sm text-slate-400">No question attempts recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {analytics.hardestQuestions.map((q) => (
                    <div key={q.id} className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <Badge tone="purple">{q.topicTitle}</Badge>
                        <Badge tone={(q.accuracy ?? 0) < 60 ? "rose" : "gold"}>
                          {q.accuracy}% ({q.attempts} tries)
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-200 line-clamp-2">{q.prompt}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-bold text-white">{t.creator.learnerRoster}</h2>
            {analytics.players.length === 0 ? (
              <p className="text-sm text-slate-400">No learners have entered this world yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                    <tr>
                      <th className="py-2 pr-4">Character</th>
                      <th className="py-2 pr-4">Quests</th>
                      <th className="py-2 pr-4">Accuracy</th>
                      <th className="py-2 pr-4">EXP Earned</th>
                      <th className="py-2 pr-4">Time</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {analytics.players.map((p) => (
                      <tr key={p.progressId}>
                        <td className="py-3 pr-4 font-medium text-white">
                          {p.characterName}{" "}
                          <span className="text-xs text-slate-400">
                            (Lv.{p.level} {p.characterClass})
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-slate-300">
                          {p.questsCompleted} / {p.totalQuests}
                        </td>
                        <td className="py-3 pr-4 text-slate-300">
                          {p.accuracy !== null ? `${p.accuracy}%` : "—"}
                        </td>
                        <td className="py-3 pr-4 text-amber-300">+{p.expEarned}</td>
                        <td className="py-3 pr-4 text-slate-400">{formatDuration(p.timeSpentSec)}</td>
                        <td className="py-3">
                          <Badge tone={p.completedAt ? "emerald" : "sky"}>
                            {p.completedAt ? "Completed" : "In Progress"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-xs text-slate-500">
              Note: Game EXP, titles, and accuracy metrics reflect practice progress within MateriaPlay, not general
              cognitive ability or intelligence.
            </p>
          </Card>
        </>
      )}
    </div>
  );
}
