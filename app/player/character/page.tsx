"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Award, Coins, Heart, Shield, Sparkles, Zap } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Badge, Card, ProgressBar } from "@/components/ui/primitives";
import { CharacterCreator } from "@/components/player/character-creator";
import { useAuth } from "@/components/providers/auth-provider";
import { useLanguage } from "@/components/providers/language-provider";

export interface FullCharacter {
  id: string;
  name: string;
  characterClass: string;
  appearance: string;
  level: number;
  title: string;
  exp: number;
  expToNext: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  intelligence: number;
  gold: number;
  bonuses: { attack: number; defense: number; intelligence: number };
  inventory: Array<{
    id: string;
    quantity: number;
    equipped: boolean;
    item: {
      id: string;
      name: string;
      description: string;
      type: string;
      attackBonus: number;
      defenseBonus: number;
      intelligenceBonus: number;
      healAmount: number;
    };
  }>;
  achievements: Array<{
    id: string;
    key: string;
    name: string;
    description: string;
    earnedAt: string;
  }>;
}

export default function CharacterProfilePage() {
  const { refresh } = useAuth();
  const { t } = useLanguage();
  const [character, setCharacter] = useState<FullCharacter | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { character: c } = await apiFetch<{ character: FullCharacter | null }>("/api/player/character");
      setCharacter(c);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<{ character: FullCharacter | null }>("/api/player/character")
      .then((d) => {
        if (active) setCharacter(d.character);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <div className="text-sm text-slate-400">Loading character sheet...</div>;

  if (!character) {
    return (
      <CharacterCreator
        onCreated={() => {
          void refresh();
          void load();
        }}
      />
    );
  }

  const equipped = character.inventory.filter((i) => i.equipped);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">{t.player.characterTitle}</h1>
        <p className="text-sm text-slate-400">{t.player.characterDisclaimer}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-amber-500 shadow-lg">
                <Shield className="h-8 w-8 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl font-bold text-white">{character.name}</h2>
                  <Badge tone="gold">Lv. {character.level}</Badge>
                </div>
                <p className="text-sm text-amber-300 font-medium">
                  {character.title} • {character.characterClass}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-950/40 px-3.5 py-2 text-amber-300 font-bold">
              <Coins className="h-4 w-4" />
              {character.gold} Gold
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-amber-300">{t.player.experience}</span>
                <span className="text-slate-300">
                  {character.exp} / {character.expToNext} EXP (Lv. {character.level + 1})
                </span>
              </div>
              <ProgressBar value={character.exp} max={character.expToNext} tone="gold" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="inline-flex items-center gap-1 text-rose-300 font-semibold">
                    <Heart className="h-3.5 w-3.5" /> {t.player.health}
                  </span>
                  <span className="text-slate-300">
                    {character.hp} / {character.maxHp}
                  </span>
                </div>
                <ProgressBar value={character.hp} max={character.maxHp} tone="rose" />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="inline-flex items-center gap-1 text-sky-300 font-semibold">
                    <Zap className="h-3.5 w-3.5" /> {t.player.mana}
                  </span>
                  <span className="text-slate-300">
                    {character.mana} / {character.maxMana}
                  </span>
                </div>
                <ProgressBar value={character.mana} max={character.maxMana} tone="sky" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-center">
              <p className="text-xs text-slate-400">{t.player.intelligence}</p>
              <p className="mt-1 text-xl font-bold text-white">
                {character.intelligence}
                {character.bonuses.intelligence > 0 && (
                  <span className="text-xs text-emerald-400"> +{character.bonuses.intelligence}</span>
                )}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-center">
              <p className="text-xs text-slate-400">{t.player.attackBonus}</p>
              <p className="mt-1 text-xl font-bold text-amber-300">+{character.bonuses.attack}</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-center">
              <p className="text-xs text-slate-400">{t.player.defenseBonus}</p>
              <p className="mt-1 text-xl font-bold text-sky-300">+{character.bonuses.defense}</p>
            </div>
          </div>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <Card className="p-6 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-400" />
              {t.player.equippedGear} ({equipped.length}/3)
            </h3>
            {equipped.length === 0 ? (
              <p className="text-xs text-slate-400">
                No equipment worn yet. Earn gear from quests and equip it in your Inventory!
              </p>
            ) : (
              <div className="space-y-2.5">
                {equipped.map((e) => (
                  <div key={e.id} className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-white">{e.item.name}</span>
                      <Badge tone="purple">{e.item.type}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">{e.item.description}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-6 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-400" />
              {t.player.achievements} ({character.achievements.length})
            </h3>
            {character.achievements.length === 0 ? (
              <p className="text-xs text-slate-400">
                Complete quests, discover landmarks, and win knowledge battles to earn badges.
              </p>
            ) : (
              <div className="space-y-2.5">
                {character.achievements.map((a) => (
                  <div key={a.id} className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3">
                    <p className="text-sm font-semibold text-amber-300">{a.name}</p>
                    <p className="text-xs text-slate-300">{a.description}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
