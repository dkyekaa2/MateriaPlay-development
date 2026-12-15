import type * as PhaserTypes from "phaser";

const BIOME_PALETTES: Record<string, { groundA: number; groundB: number; path: number; wall: number; accent: number }> = {
  meadow: { groundA: 0x2d5a3c, groundB: 0x346845, path: 0x9c7c54, wall: 0x1b3b28, accent: 0x6ee7b7 },
  forest: { groundA: 0x1e4032, groundB: 0x254d3c, path: 0x785c3e, wall: 0x112920, accent: 0x34d399 },
  desert: { groundA: 0xa67c46, groundB: 0xb58950, path: 0xd4b07b, wall: 0x6e4e26, accent: 0xfbbf24 },
  cave: { groundA: 0x2a273b, groundB: 0x333047, path: 0x4d4766, wall: 0x171524, accent: 0xa78bfa },
  snow: { groundA: 0x8aa4bf, groundB: 0x9bb5cf, path: 0x6b7f99, wall: 0x495c75, accent: 0xe0f2fe },
  volcano: { groundA: 0x3b2226, groundB: 0x4a292e, path: 0x66393d, wall: 0x211114, accent: 0xf97316 },
  castle: { groundA: 0x2c334a, groundB: 0x353d59, path: 0x576182, wall: 0x181c2b, accent: 0xf59e0b },
};

const CLOAK_COLORS: Record<string, number> = {
  azure: 0x38bdf8,
  crimson: 0xf43f5e,
  emerald: 0x10b981,
  amber: 0xf59e0b,
};

/** Generates crisp procedural pixel/RPG textures once during BootScene so no external assets can 404. */
export function registerProceduralTextures(scene: PhaserTypes.Scene) {
  const g = scene.make.graphics({ x: 0, y: 0 });

  // Biome tiles (40x40)
  for (const [biome, pal] of Object.entries(BIOME_PALETTES)) {
    g.clear();
    g.fillStyle(pal.groundA, 1);
    g.fillRect(0, 0, 40, 40);
    g.fillStyle(pal.groundB, 1);
    g.fillRect(4, 4, 8, 8);
    g.fillRect(24, 20, 10, 10);
    g.fillStyle(pal.accent, 0.18);
    g.fillRect(14, 28, 4, 4);
    g.generateTexture(`tile-ground-${biome}`, 40, 40);

    g.clear();
    g.fillStyle(pal.path, 1);
    g.fillRect(0, 0, 40, 40);
    g.lineStyle(1, 0x000000, 0.18);
    g.strokeRect(1, 1, 38, 38);
    g.generateTexture(`tile-path-${biome}`, 40, 40);

    g.clear();
    g.fillStyle(pal.wall, 1);
    g.fillRect(0, 0, 40, 40);
    g.fillStyle(pal.accent, 0.25);
    g.fillRoundedRect(5, 5, 30, 26, 6);
    g.lineStyle(2, 0x000000, 0.45);
    g.strokeRect(1, 1, 38, 38);
    g.generateTexture(`tile-wall-${biome}`, 40, 40);
  }

  // Player sprites by cloak color (36x36)
  for (const [name, color] of Object.entries(CLOAK_COLORS)) {
    g.clear();
    g.fillStyle(0x000000, 0.35);
    g.fillEllipse(18, 32, 22, 8);
    g.fillStyle(color, 1);
    g.fillRoundedRect(8, 13, 20, 18, 6);
    g.fillStyle(0xfde68a, 1);
    g.fillCircle(18, 10, 7);
    g.fillStyle(0x1e293b, 1);
    g.fillCircle(15.5, 9.5, 1.4);
    g.fillCircle(20.5, 9.5, 1.4);
    g.lineStyle(2, 0xffffff, 0.6);
    g.strokeRoundedRect(8, 13, 20, 18, 6);
    g.generateTexture(`player-${name}`, 36, 36);
  }

  // NPC mentor sprite (36x36)
  g.clear();
  g.fillStyle(0x000000, 0.35);
  g.fillEllipse(18, 32, 22, 8);
  g.fillStyle(0x8b5cf6, 1);
  g.fillRoundedRect(7, 13, 22, 18, 6);
  g.fillStyle(0xfef3c7, 1);
  g.fillCircle(18, 10, 7);
  g.fillStyle(0xf59e0b, 1);
  g.fillTriangle(9, 6, 27, 6, 18, 0);
  g.generateTexture("npc-mentor", 36, 36);

  // Landmark knowledge obelisk (36x42)
  g.clear();
  g.fillStyle(0x000000, 0.35);
  g.fillEllipse(18, 38, 26, 8);
  g.fillStyle(0x475569, 1);
  g.fillRoundedRect(8, 10, 20, 28, 4);
  g.fillStyle(0x38bdf8, 0.9);
  g.fillCircle(18, 19, 5);
  g.lineStyle(2, 0xfbbf24, 0.9);
  g.strokeRoundedRect(8, 10, 20, 28, 4);
  g.generateTexture("landmark-obelisk", 36, 42);

  // Portals (unlocked gold vs locked slate)
  for (const [state, color] of [
    ["open", 0xf59e0b],
    ["locked", 0x64748b],
  ] as const) {
    g.clear();
    g.fillStyle(color, 0.28);
    g.fillCircle(22, 22, 20);
    g.lineStyle(3, color, 1);
    g.strokeCircle(22, 22, 17);
    g.lineStyle(2, 0xffffff, state === "open" ? 0.8 : 0.3);
    g.strokeCircle(22, 22, 10);
    g.generateTexture(`portal-${state}`, 44, 44);
  }

  // Enemy sprites (slime, bat, golem, wisp, dragon boss)
  const enemies: Array<[string, number, number]> = [
    ["slime", 0x22c55e, 40],
    ["bat", 0xa855f7, 40],
    ["golem", 0xd97706, 44],
    ["wisp", 0x38bdf8, 40],
    ["dragon", 0xef4444, 58],
  ];
  for (const [kind, color, sz] of enemies) {
    g.clear();
    const half = sz / 2;
    g.fillStyle(0x000000, 0.4);
    g.fillEllipse(half, sz - 5, sz * 0.7, 9);
    g.fillStyle(color, 1);
    if (kind === "dragon") {
      g.fillTriangle(4, half, half, 4, sz - 4, half);
      g.fillRoundedRect(10, 14, sz - 20, sz - 20, 10);
      g.lineStyle(3, 0xfbbf24, 1);
      g.strokeRoundedRect(10, 14, sz - 20, sz - 20, 10);
    } else if (kind === "golem") {
      g.fillRoundedRect(6, 6, sz - 12, sz - 12, 6);
      g.lineStyle(2, 0xfde68a, 0.8);
      g.strokeRoundedRect(6, 6, sz - 12, sz - 12, 6);
    } else {
      g.fillCircle(half, half, half - 6);
      g.lineStyle(2, 0xffffff, 0.6);
      g.strokeCircle(half, half, half - 6);
    }
    // Eyes
    g.fillStyle(0x0f172a, 1);
    g.fillCircle(half - 6, half - 2, 3);
    g.fillCircle(half + 6, half - 2, 3);
    g.fillStyle(0xfef08a, 1);
    g.fillCircle(half - 6, half - 2, 1.4);
    g.fillCircle(half + 6, half - 2, 1.4);
    g.generateTexture(`enemy-${kind}`, sz, sz);
  }

  g.destroy();
}

export function biomeColor(terrain: string): number {
  return BIOME_PALETTES[terrain]?.groundA ?? BIOME_PALETTES.meadow.groundA;
}
