"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Copy,
  Edit3,
  Gamepad2,
  Globe,
  Lock,
  PlusCircle,
  Share2,
  Trash2,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useLanguage } from "@/components/providers/language-provider";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface CreatorWorld {
  id: string;
  name: string;
  description: string;
  subject: string;
  audience: string;
  difficulty: string;
  theme: string;
  status: "DRAFT" | "PUBLISHED";
  generationMode: string;
  isDemo: boolean;
  updatedAt: string;
  _count: { regions: number; progresses: number };
}

export default function MyWorldsPage() {
  const { t } = useLanguage();
  const [worlds, setWorlds] = useState<CreatorWorld[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { worlds: data } = await apiFetch<{ worlds: CreatorWorld[] }>("/api/worlds?scope=mine");
      setWorlds(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<{ worlds: CreatorWorld[] }>("/api/worlds?scope=mine")
      .then((d) => {
        if (active) setWorlds(d.worlds);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const togglePublish = async (w: CreatorWorld) => {
    setError(null);
    setNotice(null);
    try {
      if (w.status === "PUBLISHED") {
        await apiFetch(`/api/worlds/${w.id}/unpublish`, { method: "POST" });
        setNotice(`"${w.name}" moved back to draft.`);
      } else {
        try {
          await apiFetch(`/api/worlds/${w.id}/publish`, {
            method: "POST",
            body: JSON.stringify({ acknowledgeReview: false }),
          });
        } catch (err) {
          if (err instanceof ApiError && err.status === 400) {
            const proceed = confirm(`${err.message}\n\nPublish anyway?`);
            if (!proceed) return;
            await apiFetch(`/api/worlds/${w.id}/publish`, {
              method: "POST",
              body: JSON.stringify({ acknowledgeReview: true }),
            });
          } else {
            throw err;
          }
        }
        setNotice(`"${w.name}" is now published in the Game Library!`);
      }
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Action failed");
    }
  };

  const duplicateWorld = async (w: CreatorWorld) => {
    setError(null);
    await apiFetch(`/api/worlds/${w.id}/duplicate`, { method: "POST" });
    setNotice(`Duplicated "${w.name}".`);
    await load();
  };

  const deleteWorld = async (w: CreatorWorld) => {
    if (!confirm(`Delete "${w.name}" permanently?`)) return;
    await apiFetch(`/api/worlds/${w.id}`, { method: "DELETE" });
    setNotice(`Deleted "${w.name}".`);
    await load();
  };

  const shareWorld = async (w: CreatorWorld) => {
    const url = `${window.location.origin}/play/${w.id}`;
    await navigator.clipboard.writeText(url).catch(() => {});
    setNotice(`Copied shareable link: ${url}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">{t.creator.myWorldsTitle}</h1>
          <p className="text-sm text-slate-400">{t.creator.myWorldsSub}</p>
        </div>
        <Link href="/creator/worlds/new">
          <Button variant="gold">
            <PlusCircle className="h-4 w-4" />
            {t.nav.createNewWorld}
          </Button>
        </Link>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/50 p-3 text-sm text-emerald-200">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 p-3 text-sm text-rose-200">{error}</div>
      )}

      {loading ? (
        <p className="text-sm text-slate-400">Loading worlds...</p>
      ) : worlds.length === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <p className="text-slate-300">No worlds created yet.</p>
          <Link href="/creator/worlds/new">
            <Button variant="gold">Create Your First RPG World</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {worlds.map((w) => (
            <Card key={w.id} className="flex flex-col justify-between p-5 space-y-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={w.status === "PUBLISHED" ? "emerald" : "gold"}>{w.status}</Badge>
                  <Badge tone="purple">{w.subject}</Badge>
                  <Badge tone="sky">{w.difficulty}</Badge>
                  <Badge>{w.audience}</Badge>
                  {w.isDemo && <Badge tone="gold">DEMO</Badge>}
                </div>
                <h2 className="text-xl font-bold text-white">{w.name}</h2>
                <p className="line-clamp-2 text-sm text-slate-400">{w.description}</p>
                <p className="text-xs text-slate-500">
                  {w._count.regions} regions • {w._count.progresses} players • Mode: {w.generationMode}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-4">
                <Link href={`/play/${w.id}`}>
                  <Button variant="primary" size="sm">
                    <Gamepad2 className="h-3.5 w-3.5" />
                    {t.creator.playPreview}
                  </Button>
                </Link>
                <Link href={`/creator/worlds/${w.id}/edit`}>
                  <Button variant="secondary" size="sm">
                    <Edit3 className="h-3.5 w-3.5" />
                    {t.creator.gameEditor}
                  </Button>
                </Link>
                <Button variant="outline" size="sm" onClick={() => void togglePublish(w)}>
                  {w.status === "PUBLISHED" ? (
                    <>
                      <Lock className="h-3.5 w-3.5" /> {t.creator.unpublish}
                    </>
                  ) : (
                    <>
                      <Globe className="h-3.5 w-3.5" /> {t.creator.publish}
                    </>
                  )}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => void duplicateWorld(w)} title="Duplicate world">
                  <Copy className="h-3.5 w-3.5" />
                </Button>
                {w.status === "PUBLISHED" && (
                  <Button variant="ghost" size="sm" onClick={() => void shareWorld(w)} title="Copy share link">
                    <Share2 className="h-3.5 w-3.5" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-auto text-slate-400 hover:text-rose-300"
                  onClick={() => void deleteWorld(w)}
                  title="Delete world"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
