"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Compass,
  FileUp,
  Gamepad2,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Wand2,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { apiFetch } from "@/lib/api";

interface PublicWorldSummary {
  id: string;
  name: string;
  description: string;
  subject: string;
  audience: string;
  difficulty: string;
  isDemo: boolean;
  _count: { regions: number; progresses: number };
}

export default function HomePage() {
  const { user, mode } = useAuth();
  const { t } = useLanguage();
  const [featured, setFeatured] = useState<PublicWorldSummary[]>([]);

  useEffect(() => {
    apiFetch<{ worlds: PublicWorldSummary[] }>("/api/worlds")
      .then((d) => setFeatured(d.worlds.slice(0, 3)))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top bar */}
      <header className="border-b border-slate-800/80 bg-[#080d1f]/80 backdrop-blur sticky top-0 z-30">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-amber-500 shadow-lg shadow-violet-950/60">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white">MateriaPlay</span>
              <span className="ml-2 hidden text-xs text-amber-400 sm:inline">
                {t.home.tagline}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <LanguageSwitcher />
            <Badge tone={mode.demo ? "gold" : "emerald"} className="hidden sm:inline-flex">
              {mode.demo ? t.common.demoMode : `AI: ${mode.provider}`}
            </Badge>
            {user ? (
              <>
                <Link href="/player">
                  <Button variant="secondary" size="sm">
                    {t.common.playerRealm}
                  </Button>
                </Link>
                <Link href="/creator">
                  <Button variant="gold" size="sm">
                    {t.common.creatorStudio}
                  </Button>
                </Link>
              </>
            ) : (
              <Link href="/login">
                <Button variant="gold" size="sm">
                  {t.common.getStarted}
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 lg:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-950/40 px-3.5 py-1.5 text-xs font-medium text-violet-200">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              {t.home.pill}
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.1]">
              {t.home.heroTitle1}{" "}
              <span className="bg-gradient-to-r from-violet-400 via-fuchsia-300 to-amber-300 bg-clip-text text-transparent">
                {t.home.heroTitleHighlight}
              </span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              {t.home.heroBody}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link href={user ? "/player" : "/login"}>
                <Button variant="gold" size="lg">
                  <Gamepad2 className="h-5 w-5" />
                  {t.home.playDemoBtn}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href={user ? "/creator/worlds/new" : "/register"}>
                <Button variant="secondary" size="lg">
                  <Wand2 className="h-5 w-5 text-violet-400" />
                  {t.home.createBtn}
                </Button>
              </Link>
            </div>
          </div>

          {/* Pipeline showcase card */}
          <Card className="p-6 lg:col-span-5 border-violet-500/25 bg-gradient-to-b from-[#131b38] to-[#0c1226]">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                {t.home.pipelineHeader}
              </span>
              <Badge tone="purple">Phaser 2D Engine</Badge>
            </div>
            <div className="space-y-3.5">
              {[
                { icon: FileUp, title: t.home.step1Title, desc: t.home.step1Desc },
                { icon: Wand2, title: t.home.step2Title, desc: t.home.step2Desc },
                { icon: Compass, title: t.home.step3Title, desc: t.home.step3Desc },
                { icon: Swords, title: t.home.step4Title, desc: t.home.step4Desc },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.title}
                    className="flex items-start gap-3.5 rounded-xl border border-slate-800/90 bg-slate-900/60 p-3.5"
                  >
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-600/20 text-amber-300">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-white">{step.title}</h3>
                      <p className="mt-0.5 text-xs text-slate-400">{step.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </section>

      {/* Featured Playable Worlds */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white">{t.home.publishedTitle}</h2>
            <p className="text-sm text-slate-400">{t.home.publishedSub}</p>
          </div>
          <Link href={user ? "/player" : "/login"} className="text-sm font-medium text-amber-400 hover:text-amber-300">
            {t.home.browseAll}
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {featured.map((w) => (
            <Card key={w.id} className="flex flex-col justify-between p-5 hover:border-violet-500/40 transition-colors">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="purple">{w.subject}</Badge>
                  <Badge tone="sky">{w.difficulty}</Badge>
                  {w.isDemo && <Badge tone="gold">{t.common.demoMode}</Badge>}
                </div>
                <h3 className="text-lg font-bold text-white">{w.name}</h3>
                <p className="line-clamp-3 text-sm text-slate-400">{w.description}</p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
                <span className="text-xs text-slate-400">
                  {w._count.regions} {t.common.regions} • {w.audience}
                </span>
                <Link href={user ? `/play/${w.id}` : "/login"}>
                  <Button variant="primary" size="sm">
                    <Gamepad2 className="h-3.5 w-3.5" />
                    {t.home.enterWorld}
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Dual Role Feature Grid */}
      <section className="border-t border-slate-800/80 bg-[#0a1024]/70 py-14">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:px-6 md:grid-cols-2">
          <Card className="p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-amber-400">
              <BookOpen className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-wider">{t.home.educatorTag}</span>
            </div>
            <h3 className="text-xl font-bold text-white">{t.home.educatorTitle}</h3>
            <p className="text-sm text-slate-300">{t.home.educatorBody}</p>
          </Card>

          <Card className="p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-violet-400">
              <Trophy className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-wider">{t.home.learnerTag}</span>
            </div>
            <h3 className="text-xl font-bold text-white">{t.home.learnerTitle}</h3>
            <p className="text-sm text-slate-300">{t.home.learnerBody}</p>
          </Card>
        </div>
      </section>
    </div>
  );
}
