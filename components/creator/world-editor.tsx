"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Gamepad2, Globe, Save } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { Badge, Button, Card, Input, Select, Textarea } from "@/components/ui/primitives";

interface EditableWorld {
  id: string;
  name: string;
  description: string;
  subject: string;
  storyIntro: string;
  storyGoal: string;
  storyEnding: string;
  audience: string;
  difficulty: string;
  status: "DRAFT" | "PUBLISHED";
  isDemo: boolean;
  stats: { needsReview: number; questionCount: number };
  items: Array<{
    id: string;
    key: string;
    name: string;
    description: string;
    type: string;
    attackBonus: number;
    defenseBonus: number;
    intelligenceBonus: number;
    healAmount: number;
  }>;
  regions: Array<{
    id: string;
    key: string;
    name: string;
    description: string;
    topicTitle: string;
    terrain: string;
    npcs: Array<{
      id: string;
      name: string;
      role: string;
      hint: string;
      dialogue: {
        greeting: string;
        lessons: Array<{ text: string; sourceExcerpt: string }>;
        farewell: string;
      };
    }>;
    quests: Array<{
      id: string;
      type: string;
      title: string;
      description: string;
      learningObjective: string;
      rewardExp: number;
      rewardGold: number;
    }>;
    enemies: Array<{
      id: string;
      name: string;
      description: string;
      level: number;
      hp: number;
      attack: number;
      rewardExp: number;
      rewardGold: number;
      isBoss: boolean;
    }>;
    questions: Array<{
      id: string;
      key: string;
      type: string;
      prompt: string;
      payload: Record<string, unknown>;
      answer: Record<string, unknown>;
      explanation: string;
      sourceExcerpt: string;
      difficulty: "EASY" | "MEDIUM" | "HARD";
      needsReview: boolean;
    }>;
  }>;
}

type EditorTab = "world" | "regions" | "npcs" | "quests" | "questions" | "enemies" | "items";

export function WorldEditor({ worldId }: { worldId: string }) {
  const [world, setWorld] = useState<EditableWorld | null>(null);
  const [tab, setTab] = useState<EditorTab>("world");
  const [regionIdx, setRegionIdx] = useState(0);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { world: w } = await apiFetch<{ world: EditableWorld }>(`/api/worlds/${worldId}`);
    setWorld(w);
  }, [worldId]);

  useEffect(() => {
    let active = true;
    apiFetch<{ world: EditableWorld }>(`/api/worlds/${worldId}`)
      .then((d) => {
        if (active) setWorld(d.world);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [worldId]);

  const flashSaved = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  if (!world) {
    return <div className="text-sm text-slate-400">Loading Game Editor...</div>;
  }

  const activeRegion = world.regions[regionIdx] ?? world.regions[0];

  const saveWorldMeta = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      await apiFetch(`/api/worlds/${world.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: String(fd.get("name")),
          description: String(fd.get("description")),
          storyIntro: String(fd.get("storyIntro")),
          storyGoal: String(fd.get("storyGoal")),
          storyEnding: String(fd.get("storyEnding")),
          audience: String(fd.get("audience")),
          difficulty: String(fd.get("difficulty")),
        }),
      });
      await load();
      flashSaved("World overview & storyline saved.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save world");
    }
  };

  const publishNow = async () => {
    setError(null);
    try {
      await apiFetch(`/api/worlds/${world.id}/publish`, {
        method: "POST",
        body: JSON.stringify({ acknowledgeReview: true }),
      });
      await load();
      flashSaved("World published!");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Publish failed");
    }
  };

  const tabs: Array<{ id: EditorTab; label: string }> = [
    { id: "world", label: "World & Story" },
    { id: "regions", label: "Regions" },
    { id: "npcs", label: "NPC Dialogue" },
    { id: "quests", label: "Quests" },
    { id: "questions", label: `Questions (${world.stats.questionCount})` },
    { id: "enemies", label: "Enemies & Boss" },
    { id: "items", label: "Items & Rewards" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge tone={world.status === "PUBLISHED" ? "emerald" : "gold"}>{world.status}</Badge>
            {world.stats.needsReview > 0 && (
              <Badge tone="rose">{world.stats.needsReview} need review</Badge>
            )}
          </div>
          <h1 className="mt-1 text-2xl font-bold text-white">Game Editor: {world.name}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/play/${world.id}`}>
            <Button variant="secondary">
              <Gamepad2 className="h-4 w-4" />
              Preview in Phaser
            </Button>
          </Link>
          {world.status === "DRAFT" && (
            <Button variant="gold" onClick={() => void publishNow()}>
              <Globe className="h-4 w-4" />
              Publish World
            </Button>
          )}
        </div>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/50 p-3 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4" />
          {savedNotice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 p-3 text-sm text-rose-200">{error}</div>
      )}

      {/* Editor Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/80 p-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              tab === t.id ? "bg-violet-600 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Region selector for region-scoped tabs */}
      {tab !== "world" && tab !== "items" && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase text-slate-400">Region:</span>
          {world.regions.map((r, i) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRegionIdx(i)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                regionIdx === i
                  ? "border-amber-400 bg-amber-500/15 text-amber-300"
                  : "border-slate-800 bg-slate-900/60 text-slate-400"
              }`}
            >
              {i + 1}. {r.name}
            </button>
          ))}
        </div>
      )}

      {/* TAB: WORLD */}
      {tab === "world" && (
        <Card className="p-6">
          <form onSubmit={saveWorldMeta} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-1 space-y-1">
                <label className="text-xs font-medium text-slate-300">World Name</label>
                <Input name="name" defaultValue={world.name} required />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Target Audience</label>
                <Select name="audience" defaultValue={world.audience}>
                  <option value="CHILDREN">CHILDREN</option>
                  <option value="TEENAGERS">TEENAGERS</option>
                  <option value="UNIVERSITY">UNIVERSITY</option>
                  <option value="ADULTS">ADULTS</option>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Difficulty</label>
                <Select name="difficulty" defaultValue={world.difficulty}>
                  <option value="EASY">EASY</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HARD">HARD</option>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">World Description</label>
              <Textarea name="description" rows={2} defaultValue={world.description} required />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Storyline Opening</label>
              <Textarea name="storyIntro" rows={3} defaultValue={world.storyIntro} required />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Adventure Goal</label>
                <Textarea name="storyGoal" rows={3} defaultValue={world.storyGoal} required />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Victory Epilogue</label>
                <Textarea name="storyEnding" rows={3} defaultValue={world.storyEnding} required />
              </div>
            </div>

            <Button type="submit" variant="gold">
              <Save className="h-4 w-4" />
              Save World &amp; Storyline
            </Button>
          </form>
        </Card>
      )}

      {/* TAB: REGIONS */}
      {tab === "regions" && activeRegion && (
        <Card key={activeRegion.id} className="p-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              await apiFetch(`/api/worlds/${world.id}/regions/${activeRegion.id}`, {
                method: "PATCH",
                body: JSON.stringify({
                  name: String(fd.get("name")),
                  description: String(fd.get("description")),
                  terrain: String(fd.get("terrain")),
                }),
              });
              await load();
              flashSaved(`Region "${activeRegion.name}" updated.`);
            }}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Region Name</label>
                <Input name="name" defaultValue={activeRegion.name} required />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Tile Terrain Biome</label>
                <Select name="terrain" defaultValue={activeRegion.terrain}>
                  {["meadow", "forest", "desert", "cave", "snow", "volcano", "castle"].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Region Description</label>
              <Textarea name="description" rows={3} defaultValue={activeRegion.description} required />
            </div>
            <Button type="submit" variant="gold">
              <Save className="h-4 w-4" />
              Save Region
            </Button>
          </form>
        </Card>
      )}

      {/* TAB: NPCS */}
      {tab === "npcs" && activeRegion && (
        <div className="space-y-4">
          {activeRegion.npcs.map((npc) => (
            <Card key={npc.id} className="p-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  const lessonTexts = npc.dialogue.lessons.map((l, idx) => ({
                    text: String(fd.get(`lesson-${idx}`) ?? l.text),
                    sourceExcerpt: l.sourceExcerpt,
                  }));
                  await apiFetch(`/api/worlds/${world.id}/npcs/${npc.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                      name: String(fd.get("name")),
                      role: String(fd.get("role")),
                      hint: String(fd.get("hint")),
                      dialogue: {
                        greeting: String(fd.get("greeting")),
                        lessons: lessonTexts,
                        farewell: String(fd.get("farewell")),
                      },
                    }),
                  });
                  await load();
                  flashSaved(`Saved NPC "${npc.name}".`);
                }}
                className="space-y-3"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300">NPC Name</label>
                    <Input name="name" defaultValue={npc.name} required />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300">Role</label>
                    <Select name="role" defaultValue={npc.role}>
                      {["GUIDE", "TEACHER", "RESEARCHER", "MERCHANT", "VILLAGER"].map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Opening Greeting</label>
                  <Textarea name="greeting" rows={2} defaultValue={npc.dialogue.greeting} required />
                </div>
                {npc.dialogue.lessons.map((l, idx) => (
                  <div key={idx} className="space-y-1">
                    <label className="text-xs font-medium text-violet-300">Educational Lesson #{idx + 1}</label>
                    <Textarea name={`lesson-${idx}`} rows={2} defaultValue={l.text} required />
                  </div>
                ))}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300">Study Hint</label>
                    <Input name="hint" defaultValue={npc.hint} required />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300">Farewell Line</label>
                    <Input name="farewell" defaultValue={npc.dialogue.farewell} required />
                  </div>
                </div>
                <Button type="submit" variant="secondary" size="sm">
                  <Save className="h-3.5 w-3.5" />
                  Save NPC Dialogue
                </Button>
              </form>
            </Card>
          ))}
        </div>
      )}

      {/* TAB: QUESTS */}
      {tab === "quests" && activeRegion && (
        <div className="space-y-4">
          {activeRegion.quests.map((q) => (
            <Card key={q.id} className="p-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  await apiFetch(`/api/worlds/${world.id}/quests/${q.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                      title: String(fd.get("title")),
                      type: String(fd.get("type")),
                      description: String(fd.get("description")),
                      learningObjective: String(fd.get("learningObjective")),
                      rewardExp: Number(fd.get("rewardExp")),
                      rewardGold: Number(fd.get("rewardGold")),
                    }),
                  });
                  await load();
                  flashSaved(`Quest "${q.title}" saved.`);
                }}
                className="space-y-3"
              >
                <div className="grid gap-3 sm:grid-cols-4">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-medium text-slate-300">Quest Title</label>
                    <Input name="title" defaultValue={q.title} required />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300">Category</label>
                    <Select name="type" defaultValue={q.type}>
                      {["MAIN", "SIDE", "EXPLORATION", "CHALLENGE"].map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-300">EXP</label>
                      <Input name="rewardExp" type="number" min={0} defaultValue={q.rewardExp} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-300">Gold</label>
                      <Input name="rewardGold" type="number" min={0} defaultValue={q.rewardGold} />
                    </div>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Description</label>
                  <Textarea name="description" rows={2} defaultValue={q.description} required />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Learning Objective</label>
                  <Input name="learningObjective" defaultValue={q.learningObjective} required />
                </div>
                <Button type="submit" variant="secondary" size="sm">
                  <Save className="h-3.5 w-3.5" />
                  Save Quest
                </Button>
              </form>
            </Card>
          ))}
        </div>
      )}

      {/* TAB: QUESTIONS */}
      {tab === "questions" && activeRegion && (
        <div className="space-y-4">
          {activeRegion.questions.map((q) => (
            <Card key={q.id} className="p-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  await apiFetch(`/api/worlds/${world.id}/questions/${q.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                      type: q.type,
                      prompt: String(fd.get("prompt")),
                      payload: q.payload,
                      answer: q.answer,
                      explanation: String(fd.get("explanation")),
                      sourceExcerpt: String(fd.get("sourceExcerpt")),
                      difficulty: String(fd.get("difficulty")),
                      needsReview: fd.get("approved") !== "on",
                    }),
                  });
                  await load();
                  flashSaved("Question updated.");
                }}
                className="space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone="purple">{q.type}</Badge>
                    {q.needsReview ? (
                      <Badge tone="rose">Flagged for Review</Badge>
                    ) : (
                      <Badge tone="emerald">Verified</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <Select name="difficulty" defaultValue={q.difficulty} className="w-28 h-8 text-xs">
                      <option value="EASY">EASY</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HARD">HARD</option>
                    </Select>
                    <label className="flex items-center gap-1.5 text-xs text-slate-200 cursor-pointer">
                      <input type="checkbox" name="approved" defaultChecked={!q.needsReview} className="accent-emerald-500" />
                      Approved
                    </label>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Question Prompt</label>
                  <Textarea name="prompt" rows={2} defaultValue={q.prompt} required />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300">Post-Answer Explanation</label>
                    <Textarea name="explanation" rows={2} defaultValue={q.explanation} required />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300">Source Material Excerpt</label>
                    <Textarea name="sourceExcerpt" rows={2} defaultValue={q.sourceExcerpt} />
                  </div>
                </div>

                <Button type="submit" variant="secondary" size="sm">
                  <Save className="h-3.5 w-3.5" />
                  Save Question
                </Button>
              </form>
            </Card>
          ))}
        </div>
      )}

      {/* TAB: ENEMIES */}
      {tab === "enemies" && activeRegion && (
        <div className="space-y-4">
          {activeRegion.enemies.map((enemy) => (
            <Card key={enemy.id} className="p-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  await apiFetch(`/api/worlds/${world.id}/enemies/${enemy.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                      name: String(fd.get("name")),
                      description: String(fd.get("description")),
                      level: Number(fd.get("level")),
                      hp: Number(fd.get("hp")),
                      attack: Number(fd.get("attack")),
                      rewardExp: Number(fd.get("rewardExp")),
                      rewardGold: Number(fd.get("rewardGold")),
                    }),
                  });
                  await load();
                  flashSaved(`Enemy "${enemy.name}" saved.`);
                }}
                className="space-y-3"
              >
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white">{enemy.name}</span>
                  {enemy.isBoss && <Badge tone="gold">FINAL BOSS</Badge>}
                </div>
                <div className="grid gap-3 sm:grid-cols-6">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-medium text-slate-300">Name</label>
                    <Input name="name" defaultValue={enemy.name} required />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300">Level</label>
                    <Input name="level" type="number" min={1} defaultValue={enemy.level} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300">HP</label>
                    <Input name="hp" type="number" min={10} defaultValue={enemy.hp} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300">Attack</label>
                    <Input name="attack" type="number" min={1} defaultValue={enemy.attack} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300">EXP / Gold</label>
                    <div className="grid grid-cols-2 gap-1">
                      <Input name="rewardExp" type="number" min={0} defaultValue={enemy.rewardExp} />
                      <Input name="rewardGold" type="number" min={0} defaultValue={enemy.rewardGold} />
                    </div>
                  </div>
                </div>
                <Textarea name="description" rows={2} defaultValue={enemy.description} required />
                <Button type="submit" variant="secondary" size="sm">
                  <Save className="h-3.5 w-3.5" />
                  Save Enemy
                </Button>
              </form>
            </Card>
          ))}
        </div>
      )}

      {/* TAB: ITEMS */}
      {tab === "items" && (
        <div className="grid gap-4 md:grid-cols-2">
          {world.items.map((item) => (
            <Card key={item.id} className="p-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  await apiFetch(`/api/worlds/${world.id}/items/${item.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                      name: String(fd.get("name")),
                      description: String(fd.get("description")),
                      attackBonus: Number(fd.get("attackBonus")),
                      defenseBonus: Number(fd.get("defenseBonus")),
                      intelligenceBonus: Number(fd.get("intelligenceBonus")),
                      healAmount: Number(fd.get("healAmount")),
                    }),
                  });
                  await load();
                  flashSaved(`Item "${item.name}" saved.`);
                }}
                className="space-y-3"
              >
                <div className="flex items-center justify-between">
                  <Input name="name" defaultValue={item.name} className="font-semibold" />
                  <Badge tone="gold" className="ml-2 shrink-0">
                    {item.type}
                  </Badge>
                </div>
                <Textarea name="description" rows={2} defaultValue={item.description} />
                <div className="grid grid-cols-4 gap-2 text-xs">
                  <div>
                    <label className="text-slate-400">ATK</label>
                    <Input name="attackBonus" type="number" min={0} max={20} defaultValue={item.attackBonus} />
                  </div>
                  <div>
                    <label className="text-slate-400">DEF</label>
                    <Input name="defenseBonus" type="number" min={0} max={20} defaultValue={item.defenseBonus} />
                  </div>
                  <div>
                    <label className="text-slate-400">INT</label>
                    <Input
                      name="intelligenceBonus"
                      type="number"
                      min={0}
                      max={10}
                      defaultValue={item.intelligenceBonus}
                    />
                  </div>
                  <div>
                    <label className="text-slate-400">Heal</label>
                    <Input name="healAmount" type="number" min={0} max={200} defaultValue={item.healAmount} />
                  </div>
                </div>
                <Button type="submit" variant="secondary" size="sm">
                  <Save className="h-3.5 w-3.5" />
                  Save Item
                </Button>
              </form>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
