"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Backpack, ShieldCheck, Sparkles } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useLanguage } from "@/components/providers/language-provider";
import { Badge, Button, Card } from "@/components/ui/primitives";
import type { FullCharacter } from "../character/page";

export default function InventoryPage() {
  const { t } = useLanguage();
  const [character, setCharacter] = useState<FullCharacter | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { character: c } = await apiFetch<{ character: FullCharacter | null }>("/api/player/character");
    setCharacter(c);
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<{ character: FullCharacter | null }>("/api/player/character")
      .then((d) => {
        if (active) setCharacter(d.character);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const toggleEquip = async (invId: string) => {
    setError(null);
    try {
      const { equipped } = await apiFetch<{ equipped: boolean }>(`/api/player/inventory/${invId}/equip`, {
        method: "POST",
      });
      setNotice(equipped ? "Equipment equipped!" : "Equipment unequipped.");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to equip item");
    }
  };

  const consumeItem = async (invId: string, name: string) => {
    setError(null);
    try {
      await apiFetch(`/api/player/inventory/${invId}/use`, { method: "POST" });
      setNotice(`Used ${name}! HP & Mana restored.`);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not use item");
    }
  };

  if (!character) {
    return (
      <Card className="p-8 text-center text-sm text-slate-400">
        Create your RPG character on the Character Profile page first to manage your inventory.
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">{t.player.inventoryTitle}</h1>
          <p className="text-sm text-slate-400">
            HP: {character.hp}/{character.maxHp} • Mana: {character.mana}/{character.maxMana} • Gold:{" "}
            <span className="text-amber-300 font-semibold">{character.gold}</span>
          </p>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/50 p-3 text-sm text-emerald-200">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 p-3 text-sm text-rose-200">{error}</div>
      )}

      {character.inventory.length === 0 ? (
        <Card className="p-10 text-center space-y-2">
          <Backpack className="mx-auto h-10 w-10 text-slate-500" />
          <p className="text-slate-300">{t.player.emptyBag}</p>
          <p className="text-xs text-slate-400">
            Complete quests and triumph over enemies in RPG worlds to collect gear, potions, and relics!
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {character.inventory.map((entry) => {
            const { item } = entry;
            const equippable = ["WEAPON", "ARMOR", "ACCESSORY"].includes(item.type);
            return (
              <Card
                key={entry.id}
                className={`p-5 flex flex-col justify-between space-y-4 ${
                  entry.equipped ? "border-amber-400/70 bg-amber-950/15" : ""
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge tone={entry.equipped ? "gold" : "purple"}>{item.type}</Badge>
                    <span className="text-xs text-slate-400">x{entry.quantity}</span>
                  </div>
                  <h2 className="text-base font-bold text-white">{item.name}</h2>
                  <p className="text-xs text-slate-300">{item.description}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] text-amber-300">
                    {item.attackBonus > 0 && <span>+{item.attackBonus} ATK</span>}
                    {item.defenseBonus > 0 && <span>+{item.defenseBonus} DEF</span>}
                    {item.intelligenceBonus > 0 && <span>+{item.intelligenceBonus} INT</span>}
                    {item.healAmount > 0 && <span>+{item.healAmount} HP</span>}
                  </div>
                </div>

                <div>
                  {equippable && (
                    <Button
                      variant={entry.equipped ? "outline" : "gold"}
                      size="sm"
                      className="w-full"
                      onClick={() => void toggleEquip(entry.id)}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {entry.equipped ? t.player.unequip : t.player.equip}
                    </Button>
                  )}
                  {item.type === "CONSUMABLE" && (
                    <Button
                      variant="primary"
                      size="sm"
                      className="w-full"
                      onClick={() => void consumeItem(entry.id, item.name)}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {t.player.consumePotion}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
