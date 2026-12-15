"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Compass,
  FileEdit,
  Gamepad2,
  PlusCircle,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLanguage } from "@/components/providers/language-provider";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { formatDuration } from "@/lib/utils";

interface CreatorOverview {
  totalWorlds: number;
  publishedWorlds: number;
  draftWorlds: number;
  materialsCount: number;
  totalPlayers: number;
  totalAnswers: number;
  averageAccuracy: number | null;
  worlds: Array<{
    id: string;
    name: string;
    status: "DRAFT" | "PUBLISHED";
    subject: string;
    isDemo: boolean;
    updatedAt: string;
    _count: { progresses: number; regions: number };
  }>;
  recentActivity: Array<{
    id: string;
    worldId: string;
    worldName: string;
    playerName: string;
    playerClass: string;
    playerLevel: number;
    questsCompleted: number;
    expEarned: number;
    timeSpentSec: number;
    completedAt: string | null;
    updatedAt: string;
  }>;
}

export default function CreatorDashboardPage() {
  const { t } = useLanguage();
  const [overview, setOverview] = useState<CreatorOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ overview: CreatorOverview }>("/api/analytics/creator/overview")
      .then((d) => setOverview(d.overview))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="text-sm text-slate-400">Loading Creator Studio overview...</div>;
  }

  const stats = [
    { label: t.creator.totalWorlds, value: overview?.totalWorlds ?? 0, icon: Compass, tone: "text-violet-400" },
    { label: t.creator.publishedWorlds, value: overview?.publishedWorlds ?? 0, icon: CheckCircle2, tone: "text-emerald-400" },
    { label: t.creator.draftWorlds, value: overview?.draftWorlds ?? 0, icon: FileEdit, tone: "text-amber-400" },
    { label: t.creator.totalPlayers, value: overview?.totalPlayers ?? 0, icon: Users, tone: "text-sky-400" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">{t.creator.dashboardTitle}</h1>
          <p className="text-sm text-slate-400">{t.creator.dashboardSub}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/creator/materials">
            <Button variant="secondary">
              {t.creator.manageMaterials} ({overview?.materialsCount ?? 0})
            </Button>
          </Link>
          <Link href="/creator/worlds/new">
            <Button variant="gold">
              <PlusCircle className="h-4 w-4" />
              {t.nav.createNewWorld}
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{s.label}</p>
                <p className="mt-1.5 text-3xl font-extrabold text-white">{s.value}</p>
              </div>
              <div className="rounded-xl bg-slate-800/80 p-3">
                <Icon className={`h-6 w-6 ${s.tone}`} />
              </div>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Worlds */}
        <Card className="p-6 lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">{t.creator.yourWorlds}</h2>
            <Link href="/creator/worlds" className="text-xs font-semibold text-amber-400 hover:text-amber-300">
              {t.creator.viewAll}
            </Link>
          </div>

          {!overview?.worlds.length ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center space-y-3">
              <p className="text-sm text-slate-400">{t.creator.noWorldsYet}</p>
              <Link href="/creator/worlds/new">
                <Button variant="gold" size="sm">
                  {t.creator.buildFirstWorld}
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {overview.worlds.slice(0, 5).map((w) => (
                <div
                  key={w.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-slate-900/50 p-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white">{w.name}</span>
                      <Badge tone={w.status === "PUBLISHED" ? "emerald" : "gold"}>{w.status}</Badge>
                      {w.isDemo && <Badge tone="purple">DEMO</Badge>}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {w.subject} • {w._count.regions} regions • {w._count.progresses} players
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link href={`/play/${w.id}`}>
                      <Button variant="secondary" size="sm">
                        <Gamepad2 className="h-3.5 w-3.5" />
                        Preview
                      </Button>
                    </Link>
                    <Link href={`/creator/worlds/${w.id}/edit`}>
                      <Button variant="outline" size="sm">
                        Edit
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Recent Player Activity */}
        <Card className="p-6 lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">{t.creator.recentActivity}</h2>
            <Link href="/creator/analytics" className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400">
              <BarChart3 className="h-3.5 w-3.5" />
              {t.nav.analytics}
            </Link>
          </div>

          {!overview?.recentActivity.length ? (
            <p className="text-sm text-slate-400 py-6 text-center">{t.creator.noActivityYet}</p>
          ) : (
            <div className="space-y-3">
              {overview.recentActivity.slice(0, 6).map((a) => (
                <div key={a.id} className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">
                      {a.playerName} <span className="text-slate-400">(Lv.{a.playerLevel} {a.playerClass})</span>
                    </span>
                    <Badge tone={a.completedAt ? "emerald" : "sky"}>
                      {a.completedAt ? "Completed" : `${a.questsCompleted} quests`}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-300 truncate">{a.worldName}</p>
                  <div className="flex items-center gap-3 text-[11px] text-slate-400">
                    <span>+{a.expEarned} EXP</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDuration(a.timeSpentSec)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
