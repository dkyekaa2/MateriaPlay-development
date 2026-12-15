import type { RuntimeBattle, RuntimeEnemy, RuntimeLandmark, RuntimeNpc, RuntimeRegion } from "../types";

export interface MinimapSnapshot {
  cols: number;
  rows: number;
  player: { tx: number; ty: number };
  npcs: Array<{ tx: number; ty: number; name: string }>;
  enemies: Array<{ tx: number; ty: number; name: string; defeated: boolean; isBoss: boolean }>;
  landmarks: Array<{ tx: number; ty: number; name: string; discovered: boolean }>;
  portals: Array<{ tx: number; ty: number; label: string; unlocked: boolean }>;
}

export type InteractionPayload =
  | { kind: "NPC"; npc: RuntimeNpc }
  | { kind: "LANDMARK"; landmark: RuntimeLandmark }
  | { kind: "ENEMY"; enemy: RuntimeEnemy }
  | { kind: "PORTAL"; targetRegionKey: string; unlocked: boolean; targetName: string };

type Listener<T> = (payload: T) => void;

class GameEventBus {
  private listeners = new Map<string, Set<Listener<unknown>>>();

  on<T>(event: string, fn: Listener<T>): () => void {
    const set = this.listeners.get(event) ?? new Set();
    set.add(fn as Listener<unknown>);
    this.listeners.set(event, set);
    return () => {
      set.delete(fn as Listener<unknown>);
    };
  }

  emit<T>(event: string, payload: T) {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) fn(payload);
  }
}

export const gameBus = new GameEventBus();

// Typed event helpers
export const GAME_EVENTS = {
  SCENE_READY: "scene:ready",
  INTERACT: "game:interact",
  PROXIMITY: "game:proximity",
  MINIMAP: "game:minimap",
  POSITION_SAVE: "game:position-save",
  LOAD_REGION: "scene:load-region",
  PAUSE_INPUT: "scene:pause-input",
  VIRTUAL_INPUT: "input:virtual",
  TRIGGER_INTERACT: "input:interact",
  BATTLE_ENTER: "battle:enter",
  BATTLE_ANIMATE: "battle:animate",
  BATTLE_EXIT: "battle:exit",
} as const;

export interface LoadRegionCommand {
  region: RuntimeRegion;
  appearance: string;
  prevRegion: { key: string; name: string; unlocked: boolean } | null;
  nextRegion: { key: string; name: string; unlocked: boolean } | null;
}

export interface BattleEnterCommand {
  battle: RuntimeBattle;
  appearance: string;
  terrain: string;
}

export interface BattleAnimateCommand {
  battle: RuntimeBattle;
  correct: boolean;
  critical: boolean;
  damageDealt: number;
  damageTaken: number;
}
