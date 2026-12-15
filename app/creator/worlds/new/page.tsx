"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Gamepad2,
  Globe,
  Sparkles,
  Wand2,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { Badge, Button, Card, Input, Select } from "@/components/ui/primitives";
import { MaterialUploader } from "@/components/creator/material-uploader";
import type { Audience, Difficulty, QuestionType, Theme } from "@/shared/schemas/enums";

interface MaterialOption {
  id: string;
  title: string;
  status: string;
  charCount: number;
  _count: { topics: number };
}

interface MaterialFull {
  id: string;
  title: string;
  status: string;
  analysisMode: string | null;
  topics: Array<{
    id: string;
    title: string;
    description: string;
    objectives: string[];
    difficulty: string;
  }>;
}

interface GeneratedWorldPreview {
  id: string;
  name: string;
  description: string;
  subject: string;
  storyIntro: string;
  storyGoal: string;
  status: "DRAFT" | "PUBLISHED";
  isDemo: boolean;
  generationMode: string;
  stats: { needsReview: number; questionCount: number };
  regions: Array<{
    id: string;
    name: string;
    topicTitle: string;
    terrain: string;
    npcs: Array<{ id: string; name: string; role: string }>;
    quests: Array<{ id: string; title: string; type: string }>;
    enemies: Array<{ id: string; name: string; isBoss: boolean; level: number }>;
    questions: Array<{ id: string; prompt: string; type: string; needsReview: boolean }>;
  }>;
}

const QUESTION_TYPES: Array<{ key: QuestionType; label: string }> = [
  { key: "MULTIPLE_CHOICE", label: "Multiple Choice" },
  { key: "TRUE_FALSE", label: "True / False" },
  { key: "FILL_BLANK", label: "Fill in the Blank" },
  { key: "MATCHING", label: "Concept Matching" },
  { key: "ORDERING", label: "Sequence Ordering" },
  { key: "SCENARIO", label: "Scenario Challenge" },
];

const STEPS = [
  "1. Upload Material",
  "2. Analyze Content",
  "3. Configure RPG",
  "4. Generate World",
  "5. Review Content",
  "6. Publish & Play",
];

function CreateWorldWizardInner() {
  const searchParams = useSearchParams();
  const initialMatId = searchParams.get("materialId") ?? "";

  const [step, setStep] = useState(1);
  const [materials, setMaterials] = useState<MaterialOption[]>([]);
  const [materialId, setMaterialId] = useState(initialMatId);
  const [material, setMaterial] = useState<MaterialFull | null>(null);

  const [worldName, setWorldName] = useState("");
  const [audience, setAudience] = useState<Audience>("TEENAGERS");
  const [difficulty, setDifficulty] = useState<Difficulty>("MEDIUM");
  const [theme, setTheme] = useState<Theme>("fantasy");
  const [regionCount, setRegionCount] = useState(3);
  const [questionsPerRegion, setQuestionsPerRegion] = useState(4);
  const [includeBoss, setIncludeBoss] = useState(true);
  const [questionTypes, setQuestionTypes] = useState<QuestionType[]>([
    "MULTIPLE_CHOICE",
    "TRUE_FALSE",
    "FILL_BLANK",
    "MATCHING",
  ]);

  const [jobMessage, setJobMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedWorld, setGeneratedWorld] = useState<GeneratedWorldPreview | null>(null);

  const loadMaterials = useCallback(async () => {
    const { materials: list } = await apiFetch<{ materials: MaterialOption[] }>("/api/materials");
    setMaterials(list);
  }, []);

  const selectMaterial = useCallback(async (id: string) => {
    setMaterialId(id);
    if (!id) return;
    const { material: full } = await apiFetch<{ material: MaterialFull }>(`/api/materials/${id}`);
    setMaterial(full);
    if (full.status === "ANALYZED" && full.topics.length > 0) {
      setRegionCount(Math.min(6, Math.max(1, full.topics.length)));
      setStep(3);
    } else {
      setStep(2);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<{ materials: MaterialOption[] }>("/api/materials")
      .then((d) => {
        if (active) setMaterials(d.materials);
      })
      .catch(() => {});
    if (initialMatId) {
      apiFetch<{ material: MaterialFull }>(`/api/materials/${initialMatId}`)
        .then(({ material: full }) => {
          if (!active) return;
          setMaterial(full);
          if (full.status === "ANALYZED" && full.topics.length > 0) {
            setRegionCount(Math.min(6, Math.max(1, full.topics.length)));
            setStep(3);
          } else {
            setStep(2);
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [initialMatId]);

  const pollJob = async (jobId: string) => {
    for (let i = 0; i < 90; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      const { job } = await apiFetch<{
        job: { status: string; worldId?: string | null; message?: string | null; error?: string | null };
      }>(`/api/generation/${jobId}/status`);
      if (job.message) setJobMessage(job.message);
      if (job.status === "SUCCEEDED") return job;
      if (job.status === "FAILED") throw new Error(job.error || "Generation job failed");
    }
    throw new Error("Timed out waiting for generation job");
  };

  const handleAnalyze = async () => {
    if (!materialId) return;
    setError(null);
    setBusy(true);
    setJobMessage("Extracting topics, concepts, definitions, and source references...");
    try {
      const { job } = await apiFetch<{ job: { id: string } }>("/api/generation/analyze", {
        method: "POST",
        body: JSON.stringify({ materialId }),
      });
      await pollJob(job.id);
      const { material: full } = await apiFetch<{ material: MaterialFull }>(`/api/materials/${materialId}`);
      setMaterial(full);
      setRegionCount(Math.min(6, Math.max(1, full.topics.length)));
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateWorld = async () => {
    if (!materialId || questionTypes.length === 0) {
      setError("Select at least one educational question type.");
      return;
    }
    setError(null);
    setBusy(true);
    setStep(4);
    setJobMessage("Constructing regions, NPC mentors, quests, grounded challenges, and boss encounter...");
    try {
      const { job } = await apiFetch<{ job: { id: string } }>("/api/generation/world", {
        method: "POST",
        body: JSON.stringify({
          materialId,
          worldName: worldName.trim() || undefined,
          audience,
          difficulty,
          theme,
          regionCount,
          questionsPerRegion,
          includeBoss,
          questionTypes,
        }),
      });
      const done = await pollJob(job.id);
      if (!done.worldId) throw new Error("World ID was not returned");
      const { world } = await apiFetch<{ world: GeneratedWorldPreview }>(`/api/worlds/${done.worldId}`);
      setGeneratedWorld(world);
      setStep(5);
    } catch (err) {
      setError(err instanceof Error ? err.message : "World generation failed");
      setStep(3);
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async (acknowledgeReview = false) => {
    if (!generatedWorld) return;
    setError(null);
    setBusy(true);
    try {
      await apiFetch(`/api/worlds/${generatedWorld.id}/publish`, {
        method: "POST",
        body: JSON.stringify({ acknowledgeReview }),
      });
      const { world } = await apiFetch<{ world: GeneratedWorldPreview }>(`/api/worlds/${generatedWorld.id}`);
      setGeneratedWorld(world);
      setStep(6);
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && !acknowledgeReview) {
        if (confirm(`${err.message}\n\nPublish anyway?`)) {
          await handlePublish(true);
          return;
        }
      } else {
        setError(err instanceof Error ? err.message : "Failed to publish world");
      }
    } finally {
      setBusy(false);
    }
  };

  const toggleQuestionType = (qt: QuestionType) => {
    setQuestionTypes((prev) =>
      prev.includes(qt) ? (prev.length > 1 ? prev.filter((x) => x !== qt) : prev) : [...prev, qt],
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Create New RPG World</h1>
        <p className="text-sm text-slate-400">
          Follow the 6-step pipeline from raw learning material to a published 2D RPG adventure.
        </p>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {STEPS.map((label, idx) => {
          const num = idx + 1;
          const active = step === num;
          const done = step > num;
          return (
            <div
              key={label}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "border-amber-400 bg-amber-500/15 text-amber-300"
                  : done
                    ? "border-emerald-600/50 bg-emerald-950/30 text-emerald-300"
                    : "border-slate-800 bg-slate-900/50 text-slate-500"
              }`}
            >
              {label}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 p-3.5 text-sm text-rose-200">{error}</div>
      )}

      {/* STEP 1: Upload or Pick Material */}
      {step === 1 && (
        <div className="space-y-6">
          {materials.length > 0 && (
            <Card className="p-5 space-y-3">
              <h2 className="text-base font-bold text-white">Choose From Existing Material Library</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {materials.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => void selectMaterial(m.id)}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 text-left hover:border-violet-500 transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="font-semibold text-white text-sm">{m.title}</p>
                      <p className="text-xs text-slate-400">
                        {m.charCount.toLocaleString()} chars • {m._count.topics} units
                      </p>
                    </div>
                    <Badge tone={m.status === "ANALYZED" ? "emerald" : "gold"}>{m.status}</Badge>
                  </button>
                ))}
              </div>
            </Card>
          )}

          <MaterialUploader
            onUploaded={(mat) => {
              void loadMaterials();
              void selectMaterial(mat.id);
            }}
          />
        </div>
      )}

      {/* STEP 2: Analyze Material */}
      {step === 2 && material && (
        <Card className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <Badge tone="purple">Step 2: Content Analysis</Badge>
              <h2 className="mt-2 text-xl font-bold text-white">{material.title}</h2>
              <p className="text-sm text-slate-400">
                Extract main topics, definitions, key facts, learning objectives, and verbatim source excerpts.
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
              Change Material
            </Button>
          </div>

          {jobMessage && busy && (
            <div className="rounded-xl border border-violet-500/40 bg-violet-950/30 p-4 text-sm text-violet-200 flex items-center gap-3">
              <Sparkles className="h-5 w-5 animate-spin text-amber-400" />
              <span>{jobMessage}</span>
            </div>
          )}

          <div className="flex items-center gap-3">
            <Button variant="gold" onClick={() => void handleAnalyze()} disabled={busy}>
              <Sparkles className="h-4 w-4" />
              {busy ? "Analyzing Material..." : "Analyze & Structure Learning Units"}
            </Button>
          </div>
        </Card>
      )}

      {/* STEP 3: Configure RPG Settings */}
      {step === 3 && material && (
        <Card className="p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Badge tone="purple">Step 3: Configure RPG Experience</Badge>
              <h2 className="mt-1.5 text-xl font-bold text-white">
                Source: {material.title} ({material.topics.length} units detected)
              </h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
              Switch Material
            </Button>
          </div>

          {/* Detected Units Summary */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {material.topics.map((t, i) => (
              <div key={t.id} className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-300">Region {i + 1} Topic</span>
                  <Badge tone="sky">{t.difficulty}</Badge>
                </div>
                <p className="mt-1 text-sm font-semibold text-white">{t.title}</p>
                <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">{t.description}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
              <label className="text-xs font-medium text-slate-300">
                Custom World Name (optional — leave blank to auto-title)
              </label>
              <Input
                placeholder="e.g. Chronicles of the Solar Frontier"
                value={worldName}
                onChange={(e) => setWorldName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Target Audience</label>
              <Select value={audience} onChange={(e) => setAudience(e.target.value as Audience)}>
                <option value="CHILDREN">Children (8–12)</option>
                <option value="TEENAGERS">Teenagers</option>
                <option value="UNIVERSITY">University Students</option>
                <option value="ADULTS">Adults &amp; Independent Learners</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Difficulty Level</label>
              <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">World Theme</label>
              <Select value={theme} onChange={(e) => setTheme(e.target.value as Theme)}>
                <option value="fantasy">High Fantasy Kingdom</option>
                <option value="scifi">Sci-Fi Citadel</option>
                <option value="nature">Living Nature Realm</option>
                <option value="mystery">Arcane Mystery</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">
                Number of Regions (1–{Math.min(6, Math.max(1, material.topics.length))})
              </label>
              <Input
                type="number"
                min={1}
                max={Math.min(6, Math.max(1, material.topics.length))}
                value={regionCount}
                onChange={(e) => setRegionCount(Number(e.target.value))}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Questions per Region (3–8)</label>
              <Input
                type="number"
                min={3}
                max={8}
                value={questionsPerRegion}
                onChange={(e) => setQuestionsPerRegion(Number(e.target.value))}
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeBoss}
                  onChange={(e) => setIncludeBoss(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
                Include Final Multi-Topic Boss Encounter
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-300">Educational Challenge Formats</span>
            <div className="flex flex-wrap gap-2">
              {QUESTION_TYPES.map((qt) => {
                const active = questionTypes.includes(qt.key);
                return (
                  <button
                    key={qt.key}
                    type="button"
                    onClick={() => toggleQuestionType(qt.key)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "border-violet-400 bg-violet-600/30 text-white"
                        : "border-slate-800 bg-slate-900/60 text-slate-400"
                    }`}
                  >
                    {qt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <Button variant="gold" size="lg" onClick={() => void handleGenerateWorld()} disabled={busy}>
              <Wand2 className="h-5 w-5" />
              Generate Structured RPG World
            </Button>
          </div>
        </Card>
      )}

      {/* STEP 4: Generating */}
      {step === 4 && (
        <Card className="p-10 text-center space-y-4">
          <Wand2 className="mx-auto h-10 w-10 animate-pulse text-amber-400" />
          <h2 className="text-xl font-bold text-white">Forging Your RPG Learning World...</h2>
          <p className="text-sm text-slate-300">{jobMessage}</p>
        </Card>
      )}

      {/* STEP 5: Review Generated World */}
      {step === 5 && generatedWorld && (
        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="emerald">Generated ({generatedWorld.generationMode})</Badge>
                  {generatedWorld.isDemo && <Badge tone="gold">DEMO MODE OUTPUT</Badge>}
                  <Badge tone="purple">{generatedWorld.regions.length} Regions</Badge>
                  <Badge tone="sky">{generatedWorld.stats.questionCount} Grounded Questions</Badge>
                </div>
                <h2 className="text-2xl font-bold text-white pt-1">{generatedWorld.name}</h2>
                <p className="text-sm text-slate-300">{generatedWorld.description}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/play/${generatedWorld.id}`}>
                  <Button variant="secondary">
                    <Gamepad2 className="h-4 w-4" />
                    Preview in Phaser
                  </Button>
                </Link>
                <Link href={`/creator/worlds/${generatedWorld.id}/edit`}>
                  <Button variant="outline">
                    <Edit3 className="h-4 w-4" />
                    Open Full Game Editor
                  </Button>
                </Link>
                <Button variant="gold" onClick={() => void handlePublish(false)} disabled={busy}>
                  <Globe className="h-4 w-4" />
                  {busy ? "Publishing..." : "Publish World"}
                </Button>
              </div>
            </div>

            {generatedWorld.stats.needsReview > 0 && (
              <div className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-950/40 p-3.5 text-xs text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
                <div>
                  <span className="font-semibold">{generatedWorld.stats.needsReview} question(s)</span> are flagged for
                  creator review (e.g. sequence/scenario items). You can edit &amp; approve them in the Game Editor or
                  acknowledge when publishing.
                </div>
              </div>
            )}

            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">Storyline Introduction</h3>
              <p className="text-sm text-slate-200">{generatedWorld.storyIntro}</p>
              <p className="text-xs text-slate-400">Quest Goal: {generatedWorld.storyGoal}</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {generatedWorld.regions.map((r, idx) => (
                <div key={r.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">
                      Region {idx + 1}: {r.name}
                    </span>
                    <Badge>{r.terrain}</Badge>
                  </div>
                  <p className="text-xs text-violet-300">Unit: {r.topicTitle}</p>
                  <p className="text-xs text-slate-400">
                    NPCs: {r.npcs.map((n) => n.name).join(", ")} • Enemies:{" "}
                    {r.enemies.map((e) => `${e.name}${e.isBoss ? " (BOSS)" : ""}`).join(", ")}
                  </p>
                  <p className="text-xs text-slate-400">
                    {r.quests.length} Quests • {r.questions.length} Questions
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* STEP 6: Published */}
      {step === 6 && generatedWorld && (
        <Card className="p-8 text-center space-y-5">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
          <h2 className="text-2xl font-bold text-white">&ldquo;{generatedWorld.name}&rdquo; Is Live!</h2>
          <p className="mx-auto max-w-lg text-sm text-slate-300">
            Learners can now discover and enter your RPG world from the Game Library. You can edit content or inspect
            analytics at any time.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href={`/play/${generatedWorld.id}`}>
              <Button variant="gold" size="lg">
                <Gamepad2 className="h-5 w-5" />
                Enter &amp; Play Now
              </Button>
            </Link>
            <Link href={`/creator/worlds/${generatedWorld.id}/edit`}>
              <Button variant="secondary" size="lg">
                Open Game Editor
              </Button>
            </Link>
            <Link href="/creator/worlds">
              <Button variant="outline" size="lg">
                Back to My Worlds
              </Button>
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
}

export default function CreateNewWorldPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-400">Loading World Creation Studio...</div>}>
      <CreateWorldWizardInner />
    </Suspense>
  );
}
