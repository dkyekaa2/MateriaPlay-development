"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Sparkles, Trash2, Wand2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useLanguage } from "@/components/providers/language-provider";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { MaterialUploader } from "@/components/creator/material-uploader";
import { formatBytes } from "@/lib/utils";

interface MaterialItem {
  id: string;
  title: string;
  sourceType: "PDF" | "DOCX" | "TXT" | "TEXT";
  fileName: string | null;
  sizeBytes: number;
  charCount: number;
  status: "UPLOADED" | "EXTRACTED" | "ANALYZING" | "ANALYZED" | "FAILED";
  analysisMode: string | null;
  isDemo: boolean;
  createdAt: string;
  _count: { topics: number; worlds: number };
}

interface MaterialDetail extends MaterialItem {
  preview: string;
  topics: Array<{
    id: string;
    order: number;
    title: string;
    description: string;
    objectives: string[];
    concepts: Array<{ term: string; definition: string }>;
    sourceExcerpt: string;
    difficulty: string;
  }>;
}

export default function MaterialLibraryPage() {
  const { t } = useLanguage();
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [selected, setSelected] = useState<MaterialDetail | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { materials: list } = await apiFetch<{ materials: MaterialItem[] }>("/api/materials");
    setMaterials(list);
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<{ materials: MaterialItem[] }>("/api/materials")
      .then((d) => {
        if (active) setMaterials(d.materials);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const inspectMaterial = async (id: string) => {
    const { material } = await apiFetch<{ material: MaterialDetail }>(`/api/materials/${id}`);
    setSelected(material);
  };

  const runAnalysis = async (id: string) => {
    setError(null);
    setBusyId(id);
    try {
      const { job } = await apiFetch<{ job: { id: string } }>("/api/generation/analyze", {
        method: "POST",
        body: JSON.stringify({ materialId: id }),
      });
      // Poll job status until complete
      for (let i = 0; i < 60; i++) {
        await new Promise((r) => setTimeout(r, 1000));
        const { job: status } = await apiFetch<{ job: { status: string; error?: string | null } }>(
          `/api/generation/${job.id}/status`,
        );
        if (status.status === "SUCCEEDED") break;
        if (status.status === "FAILED") throw new Error(status.error || "Analysis failed");
      }
      await load();
      await inspectMaterial(id);
    } catch (err) {
      setError(err instanceof ApiError || err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setBusyId(null);
    }
  };

  const deleteMaterial = async (id: string) => {
    if (!confirm("Delete this learning material?")) return;
    await apiFetch(`/api/materials/${id}`, { method: "DELETE" });
    if (selected?.id === id) setSelected(null);
    await load();
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">{t.creator.materialsTitle}</h1>
        <p className="text-sm text-slate-400">{t.creator.materialsSub}</p>
      </div>

      <MaterialUploader onUploaded={() => void load()} />

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 p-3 text-sm text-rose-200">{error}</div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-6 space-y-4">
          <h2 className="text-lg font-bold text-white">
            {t.creator.uploadedDocs} ({materials.length})
          </h2>
          {!materials.length ? (
            <p className="text-sm text-slate-400 py-6 text-center">No materials uploaded yet.</p>
          ) : (
            <div className="space-y-3">
              {materials.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl border p-4 space-y-3 transition-colors ${
                    selected?.id === m.id
                      ? "border-violet-500 bg-violet-950/20"
                      : "border-slate-800 bg-slate-900/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-white">{m.title}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {m.sourceType} • {formatBytes(m.sizeBytes)} • {m.charCount.toLocaleString()} chars
                      </p>
                    </div>
                    <Badge
                      tone={
                        m.status === "ANALYZED"
                          ? "emerald"
                          : m.status === "FAILED"
                            ? "rose"
                            : "gold"
                      }
                    >
                      {m.status}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="secondary" size="sm" onClick={() => void inspectMaterial(m.id)}>
                      <Eye className="h-3.5 w-3.5" />
                      Inspect ({m._count.topics} units)
                    </Button>
                    {m.status !== "ANALYZED" && (
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={busyId === m.id}
                        onClick={() => void runAnalysis(m.id)}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {busyId === m.id ? "Analyzing..." : "Analyze Content"}
                      </Button>
                    )}
                    {m.status === "ANALYZED" && (
                      <Link href={`/creator/worlds/new?materialId=${m.id}`}>
                        <Button variant="gold" size="sm">
                          <Wand2 className="h-3.5 w-3.5" />
                          Create RPG World
                        </Button>
                      </Link>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-auto text-slate-400 hover:text-rose-300"
                      onClick={() => void deleteMaterial(m.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Inspector */}
        <Card className="p-5 lg:col-span-6 space-y-4">
          <h2 className="text-lg font-bold text-white">{t.creator.structuredUnits}</h2>
          {!selected ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              Select &quot;Inspect&quot; on any material to view extracted text, structured topics, concepts, and source
              excerpts.
            </p>
          ) : (
            <div className="space-y-4 max-h-[640px] overflow-y-auto pr-1">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase text-amber-400">Extracted Text Preview</span>
                  {selected.analysisMode && <Badge tone="purple">Mode: {selected.analysisMode}</Badge>}
                </div>
                <p className="text-xs text-slate-300 whitespace-pre-line line-clamp-6 font-mono">
                  {selected.preview}
                </p>
              </div>

              {selected.topics.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center space-y-2">
                  <p className="text-sm text-slate-300">This material has not been analyzed into learning units yet.</p>
                  <Button
                    variant="gold"
                    size="sm"
                    disabled={busyId === selected.id}
                    onClick={() => void runAnalysis(selected.id)}
                  >
                    Run Content Analysis
                  </Button>
                </div>
              ) : (
                selected.topics.map((t, idx) => (
                  <div key={t.id} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">
                        Unit {idx + 1}: {t.title}
                      </span>
                      <Badge tone="sky">{t.difficulty}</Badge>
                    </div>
                    <p className="text-xs text-slate-300">{t.description}</p>
                    {Array.isArray(t.concepts) && t.concepts.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-[11px] font-semibold uppercase text-violet-300">Key Concepts</span>
                        <div className="flex flex-wrap gap-1.5">
                          {t.concepts.map((c) => (
                            <Badge key={c.term} tone="purple">
                              {c.term}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="rounded-lg bg-slate-950/70 p-2 text-[11px] text-slate-400 italic">
                      Source: &ldquo;{t.sourceExcerpt}&rdquo;
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
