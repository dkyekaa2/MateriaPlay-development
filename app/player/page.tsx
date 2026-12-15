"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Compass, Gamepad2, Search, Users } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLanguage } from "@/components/providers/language-provider";
import { Badge, Button, Card, Input } from "@/components/ui/primitives";

interface LibraryWorld {
  id: string;
  name: string;
  description: string;
  subject: string;
  audience: string;
  difficulty: string;
  theme: string;
  isDemo: boolean;
  owner: { displayName: string };
  _count: { regions: number; progresses: number };
}

export default function GameLibraryPage() {
  const { t } = useLanguage();
  const [worlds, setWorlds] = useState<LibraryWorld[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const url = q.trim() ? `/api/worlds?q=${encodeURIComponent(q.trim())}` : "/api/worlds";
      const { worlds: data } = await apiFetch<{ worlds: LibraryWorld[] }>(url);
      setWorlds(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void load(query), 200);
    return () => clearTimeout(t);
  }, [query, load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">{t.player.libraryTitle}</h1>
          <p className="text-sm text-slate-400">{t.player.librarySub}</p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder={t.player.searchPlaceholder}
            className="pl-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-slate-400">Loading published RPG worlds...</p>
      ) : worlds.length === 0 ? (
        <Card className="p-10 text-center space-y-3">
          <p className="text-slate-300">No published worlds matched your search.</p>
          <Link href="/creator/worlds/new">
            <Button variant="gold">Switch to Creator Studio &amp; Build One</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {worlds.map((w) => (
            <Card
              key={w.id}
              className="flex flex-col justify-between p-5 hover:border-violet-500/50 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="purple">{w.subject}</Badge>
                  <Badge tone="sky">{w.difficulty}</Badge>
                  <Badge>{w.audience}</Badge>
                  {w.isDemo && <Badge tone="gold">DEMO</Badge>}
                </div>
                <h2 className="text-lg font-bold text-white">{w.name}</h2>
                <p className="line-clamp-3 text-sm text-slate-400">{w.description}</p>
              </div>

              <div className="mt-5 space-y-3 border-t border-slate-800 pt-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Compass className="h-3.5 w-3.5 text-violet-400" />
                    {w._count.regions} {t.common.regions}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-amber-400" />
                    {w._count.progresses} {t.player.adventurers}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    {t.player.byAuthor} {w.owner.displayName}
                  </span>
                  <Link href={`/play/${w.id}`}>
                    <Button variant="gold" size="sm">
                      <Gamepad2 className="h-4 w-4" />
                      {t.home.enterWorld}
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
