"use client";

import React, { useState } from "react";
import { Shield, Sparkles } from "lucide-react";
import { APPEARANCES, CHARACTER_CLASSES } from "@/shared/schemas/api";
import { CLASS_BASE_STATS } from "@/shared/game/progression";
import { apiFetch, ApiError } from "@/lib/api";
import { Button, Card, Input } from "@/components/ui/primitives";

const APPEARANCE_COLORS: Record<string, string> = {
  azure: "from-sky-500 to-blue-600",
  crimson: "from-rose-500 to-red-600",
  emerald: "from-emerald-500 to-teal-600",
  amber: "from-amber-400 to-orange-500",
};

export function CharacterCreator({ onCreated }: { onCreated: () => void }) {
  const [name, setName] = useState("");
  const [characterClass, setCharacterClass] = useState<(typeof CHARACTER_CLASSES)[number]>("Scholar");
  const [appearance, setAppearance] = useState<(typeof APPEARANCES)[number]>("azure");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stats = CLASS_BASE_STATS[characterClass];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError("Character name must be at least 2 characters.");
      return;
    }
    setBusy(true);
    try {
      await apiFetch("/api/player/character", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), characterClass, appearance }),
      });
      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create character");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mx-auto max-w-xl p-6 sm:p-8 space-y-6">
      <div className="flex items-center gap-3">
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${APPEARANCE_COLORS[appearance]} shadow-lg`}
        >
          <Shield className="h-6 w-6 text-white" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">Create Your RPG Adventurer</h2>
          <p className="text-xs text-slate-400">
            Your character carries your level, equipment, and achievements across every learning world.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 p-3 text-sm text-rose-200">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-1.5">
          <label htmlFor="char-name" className="text-xs font-medium text-slate-300">
            Adventurer Name
          </label>
          <Input
            id="char-name"
            placeholder="e.g. Lyra Dawnseeker"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            required
          />
        </div>

        <div className="space-y-2">
          <span className="text-xs font-medium text-slate-300">Character Class</span>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {CHARACTER_CLASSES.map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => setCharacterClass(cls)}
                className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                  characterClass === cls
                    ? "border-amber-400 bg-amber-500/15 text-white"
                    : "border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white"
                }`}
              >
                <div className="text-sm font-bold">{cls}</div>
                <div className="mt-1 text-[11px] text-slate-400">
                  HP {CLASS_BASE_STATS[cls].maxHp} • INT {CLASS_BASE_STATS[cls].intelligence}
                </div>
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400">
            Base attributes — Max HP: <strong className="text-white">{stats.maxHp}</strong> • Max Mana:{" "}
            <strong className="text-white">{stats.maxMana}</strong> • Intelligence:{" "}
            <strong className="text-white">{stats.intelligence}</strong>
          </p>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-medium text-slate-300">Cloak Palette</span>
          <div className="flex gap-3">
            {APPEARANCES.map((app) => (
              <button
                key={app}
                type="button"
                onClick={() => setAppearance(app)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold capitalize cursor-pointer ${
                  appearance === app ? "border-white text-white bg-slate-800" : "border-slate-800 text-slate-400"
                }`}
              >
                <span className={`h-3.5 w-3.5 rounded-full bg-gradient-to-br ${APPEARANCE_COLORS[app]}`} />
                {app}
              </button>
            ))}
          </div>
        </div>

        <Button type="submit" variant="gold" className="w-full" size="lg" disabled={busy}>
          <Sparkles className="h-4 w-4" />
          {busy ? "Awakening Adventurer..." : "Begin Your Journey"}
        </Button>
      </form>
    </Card>
  );
}
