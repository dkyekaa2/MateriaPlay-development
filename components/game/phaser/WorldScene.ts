import * as Phaser from "phaser";
import {
  GAME_EVENTS,
  gameBus,
  type BattleEnterCommand,
  type InteractionPayload,
  type LoadRegionCommand,
} from "./eventBus";
import { registerProceduralTextures } from "./textures";

const TILE = 40;
const COLS = 26;
const ROWS = 18;
const SPEED = 190;

interface InteractiveSpot {
  x: number;
  y: number;
  radius: number;
  label: string;
  payload: InteractionPayload;
}

export class WorldScene extends Phaser.Scene {
  private player?: Phaser.Physics.Arcade.Sprite;
  private walls?: Phaser.Physics.Arcade.StaticGroup;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd?: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };
  private interactKey?: Phaser.Input.Keyboard.Key;
  private spaceKey?: Phaser.Input.Keyboard.Key;

  private spots: InteractiveSpot[] = [];
  private nearest: InteractiveSpot | null = null;
  private promptBadge?: Phaser.GameObjects.Text;
  private inputPaused = false;
  private virtualDir = { x: 0, y: 0 };
  private currentRegionData: LoadRegionCommand | null = null;
  private unsubscribers: Array<() => void> = [];
  private minimapTimer = 0;
  private saveTimer = 0;

  constructor() {
    super("WorldScene");
  }

  private isAlive(): boolean {
    return Boolean(this.sys && this.sys.isActive !== undefined && this.scene && this.add && this.physics?.world);
  }

  private cleanupListeners() {
    this.unsubscribers.forEach((u) => u());
    this.unsubscribers = [];
  }

  create() {
    this.cleanupListeners();
    registerProceduralTextures(this);

    if (this.input.keyboard) {
      // enableCapture = false so HTML inputs (e.g. Fill-in-the-Blank answers) are never blocked
      this.cursors = this.input.keyboard.createCursorKeys();
      this.input.keyboard.removeCapture([
        Phaser.Input.Keyboard.KeyCodes.UP,
        Phaser.Input.Keyboard.KeyCodes.DOWN,
        Phaser.Input.Keyboard.KeyCodes.LEFT,
        Phaser.Input.Keyboard.KeyCodes.RIGHT,
        Phaser.Input.Keyboard.KeyCodes.SPACE,
      ]);
      this.wasd = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W, false),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A, false),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S, false),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D, false),
      };
      this.interactKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E, false);
      this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE, false);
    }

    this.unsubscribers.push(
      gameBus.on<LoadRegionCommand>(GAME_EVENTS.LOAD_REGION, (cmd) => {
        if (!this.isAlive()) return;
        this.currentRegionData = cmd;
        if (this.scene.isActive("BattleScene")) {
          this.scene.stop("BattleScene");
        }
        if (this.scene.isSleeping("WorldScene")) {
          this.scene.wake("WorldScene");
        }
        this.buildRegion(cmd);
      }),
      gameBus.on<boolean>(GAME_EVENTS.PAUSE_INPUT, (paused) => {
        if (!this.isAlive()) return;
        this.inputPaused = paused;
        if (this.input?.keyboard) {
          this.input.keyboard.enabled = !paused;
        }
        if (paused && this.player?.body) {
          this.player.setVelocity(0, 0);
        }
      }),
      gameBus.on<{ x: number; y: number }>(GAME_EVENTS.VIRTUAL_INPUT, (dir) => {
        if (!this.isAlive()) return;
        this.virtualDir = dir;
      }),
      gameBus.on<undefined>(GAME_EVENTS.TRIGGER_INTERACT, () => {
        if (!this.isAlive()) return;
        this.triggerInteraction();
      }),
      gameBus.on<BattleEnterCommand>(GAME_EVENTS.BATTLE_ENTER, (cmd) => {
        if (!this.isAlive()) return;
        this.player?.setVelocity(0, 0);
        this.scene.sleep("WorldScene");
        this.scene.launch("BattleScene", cmd);
      }),
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanupListeners());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanupListeners());

    if (this.currentRegionData) {
      this.buildRegion(this.currentRegionData);
    }

    gameBus.emit(GAME_EVENTS.SCENE_READY, undefined);
  }

  private buildRegion(cmd: LoadRegionCommand) {
    if (!this.isAlive()) return;
    // Preserve player position when refreshing the same region (e.g., after talking or quest turn-in)
    const prevRegionKey = (this.registry.get("regionKey") as string | undefined) ?? "";
    const sameRegion = prevRegionKey === cmd.region.key && Boolean(this.player?.active);
    const prevPos = sameRegion && this.player ? { x: this.player.x, y: this.player.y } : null;
    this.registry.set("regionKey", cmd.region.key);

    this.children.removeAll(true);
    if (this.walls?.children) {
      this.walls.clear(false, true);
    }
    this.player = undefined;
    this.spots = [];
    this.nearest = null;

    const biome = [
      "meadow",
      "forest",
      "desert",
      "cave",
      "snow",
      "volcano",
      "castle",
    ].includes(cmd.region.terrain)
      ? cmd.region.terrain
      : "meadow";

    const worldWidth = COLS * TILE;
    const worldHeight = ROWS * TILE;
    this.physics.world.setBounds(0, 0, worldWidth, worldHeight);
    this.walls = this.physics.add.staticGroup();

    // Deterministic obstacle layout seeded from region key
    const seed = cmd.region.key.split("").reduce((a, c) => a + c.charCodeAt(0), 0);

    for (let ry = 0; ry < ROWS; ry++) {
      for (let rx = 0; rx < COLS; rx++) {
        const cx = rx * TILE + TILE / 2;
        const cy = ry * TILE + TILE / 2;
        const isBorder = rx === 0 || ry === 0 || rx === COLS - 1 || ry === ROWS - 1;
        const isMainRoad = ry === 9 || rx === 13 || (ry >= 7 && ry <= 11 && rx >= 4 && rx <= 21);
        const isPillar =
          !isBorder &&
          !isMainRoad &&
          ((rx % 5 === 2 && ry % 4 === 2) || ((rx * 7 + ry * 13 + seed) % 19 === 0 && ry > 2 && ry < ROWS - 3));

        if (isBorder || isPillar) {
          this.add.image(cx, cy, `tile-ground-${biome}`);
          const wall = this.walls.create(cx, cy, `tile-wall-${biome}`) as Phaser.Physics.Arcade.Sprite;
          wall.refreshBody();
        } else if (ry === 9 || rx === 13) {
          this.add.image(cx, cy, `tile-path-${biome}`);
        } else {
          this.add.image(cx, cy, `tile-ground-${biome}`);
        }
      }
    }

    // Region banner on canvas
    this.add
      .text(worldWidth / 2, 22, `${cmd.region.name} — ${cmd.region.topicTitle}`, {
        fontFamily: "system-ui, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#fef3c7",
        backgroundColor: "rgba(15,23,42,0.78)",
        padding: { x: 12, y: 5 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(5);

    // Portals (West = previous region, East = next region)
    if (cmd.prevRegion) {
      this.spawnPortal(2 * TILE, 9 * TILE, cmd.prevRegion.key, cmd.prevRegion.name, true, "← Prev");
    }
    if (cmd.nextRegion) {
      this.spawnPortal(
        (COLS - 2) * TILE,
        9 * TILE,
        cmd.nextRegion.key,
        cmd.nextRegion.name,
        cmd.nextRegion.unlocked,
        cmd.nextRegion.unlocked ? "Next →" : "Locked",
      );
    }

    // NPC Mentors
    const npcSlots = [
      [7, 6],
      [12, 5],
      [8, 12],
      [16, 6],
    ];
    cmd.region.npcs.forEach((npc, idx) => {
      const [tx, ty] = npcSlots[idx % npcSlots.length];
      const x = tx * TILE + TILE / 2;
      const y = ty * TILE + TILE / 2;
      this.add.image(x, y, "npc-mentor").setDepth(3);
      const hasQuest = cmd.region.quests.some((q) => q.giverNpcKey === npc.key && q.status !== "COMPLETED");
      this.add
        .text(x, y - 28, `${hasQuest ? "! " : ""}${npc.name}`, {
          fontFamily: "system-ui, sans-serif",
          fontSize: "11px",
          fontStyle: "bold",
          color: hasQuest ? "#fbbf24" : "#e2e8f0",
          backgroundColor: "rgba(15,23,42,0.8)",
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5);

      this.spots.push({
        x,
        y,
        radius: 56,
        label: `Talk to ${npc.name}`,
        payload: { kind: "NPC", npc },
      });
    });

    // Knowledge Landmarks
    const lmSlots = [
      [6, 14],
      [18, 14],
      [5, 4],
      [20, 4],
    ];
    cmd.region.landmarks.forEach((lm, idx) => {
      const [tx, ty] = lmSlots[idx % lmSlots.length];
      const x = tx * TILE + TILE / 2;
      const y = ty * TILE + TILE / 2;
      const img = this.add.image(x, y, "landmark-obelisk").setDepth(3);
      if (lm.discovered) img.setAlpha(0.75);
      this.add
        .text(x, y - 30, `${lm.discovered ? "✓ " : "✦ "}${lm.name}`, {
          fontFamily: "system-ui, sans-serif",
          fontSize: "11px",
          color: lm.discovered ? "#86efac" : "#7dd3fc",
          backgroundColor: "rgba(15,23,42,0.8)",
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5);

      this.spots.push({
        x,
        y,
        radius: 56,
        label: `Inspect ${lm.name}`,
        payload: { kind: "LANDMARK", landmark: lm },
      });
    });

    // Enemies & Final Boss
    const enemySlots = [
      [18, 9],
      [21, 7],
      [19, 12],
    ];
    cmd.region.enemies.forEach((enemy, idx) => {
      const [tx, ty] = enemy.isBoss ? [21, 9] : enemySlots[idx % enemySlots.length];
      const x = tx * TILE + TILE / 2;
      const y = ty * TILE + TILE / 2;
      const sprite = this.add.image(x, y, `enemy-${enemy.sprite}`).setDepth(3);
      if (enemy.defeated) {
        sprite.setAlpha(0.45);
      } else {
        this.tweens.add({
          targets: sprite,
          y: y - 5,
          duration: 850,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });
      }
      this.add
        .text(
          x,
          y - (enemy.isBoss ? 38 : 30),
          `${enemy.defeated ? "✓ " : enemy.isBoss ? "★ BOSS: " : "⚔ "}${enemy.name} (Lv.${enemy.level})`,
          {
            fontFamily: "system-ui, sans-serif",
            fontSize: "11px",
            fontStyle: "bold",
            color: enemy.defeated ? "#94a3b8" : enemy.isBoss ? "#fda4af" : "#fca5a5",
            backgroundColor: "rgba(15,23,42,0.85)",
            padding: { x: 6, y: 2 },
          },
        )
        .setOrigin(0.5);

      this.spots.push({
        x,
        y,
        radius: enemy.isBoss ? 68 : 56,
        label: enemy.defeated ? `Rematch ${enemy.name}` : `Battle ${enemy.name}`,
        payload: { kind: "ENEMY", enemy },
      });
    });

    // Spawn Player
    const startX = prevPos ? prevPos.x : 4 * TILE + TILE / 2;
    const startY = prevPos ? prevPos.y : 9 * TILE + TILE / 2;
    const cloak = ["azure", "crimson", "emerald", "amber"].includes(cmd.appearance) ? cmd.appearance : "azure";
    this.player = this.physics.add.sprite(startX, startY, `player-${cloak}`).setDepth(4);
    this.player.setCollideWorldBounds(true);
    if (this.player.body) {
      this.player.body.setSize(22, 22);
      this.player.body.setOffset(7, 10);
    }
    this.physics.add.collider(this.player, this.walls);

    this.cameras.main.setBounds(0, 0, worldWidth, worldHeight);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

    this.promptBadge = this.add
      .text(0, 0, "", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#0f172a",
        backgroundColor: "#fbbf24",
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(10)
      .setVisible(false);

    this.emitMinimap(cmd);
  }

  private spawnPortal(x: number, y: number, targetKey: string, targetName: string, unlocked: boolean, tag: string) {
    const portal = this.add.image(x, y, unlocked ? "portal-open" : "portal-locked").setDepth(2);
    if (unlocked) {
      this.tweens.add({ targets: portal, angle: 360, duration: 7000, repeat: -1 });
    }
    this.add
      .text(x, y - 30, `${tag}: ${targetName}`, {
        fontFamily: "system-ui, sans-serif",
        fontSize: "11px",
        fontStyle: "bold",
        color: unlocked ? "#fde68a" : "#94a3b8",
        backgroundColor: "rgba(15,23,42,0.85)",
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5);

    this.spots.push({
      x,
      y,
      radius: 54,
      label: unlocked ? `Travel to ${targetName}` : `${targetName} (Complete Main Quest to unlock)`,
      payload: { kind: "PORTAL", targetRegionKey: targetKey, unlocked, targetName },
    });
  }

  private triggerInteraction() {
    if (this.inputPaused || !this.nearest) return;
    gameBus.emit(GAME_EVENTS.INTERACT, this.nearest.payload);
  }

  private emitMinimap(cmd: LoadRegionCommand) {
    if (!this.player) return;
    gameBus.emit(GAME_EVENTS.MINIMAP, {
      cols: COLS,
      rows: ROWS,
      player: { tx: Math.round(this.player.x / TILE), ty: Math.round(this.player.y / TILE) },
      npcs: this.spots
        .filter((s) => s.payload.kind === "NPC")
        .map((s) => ({
          tx: Math.round(s.x / TILE),
          ty: Math.round(s.y / TILE),
          name: s.payload.kind === "NPC" ? s.payload.npc.name : "",
        })),
      enemies: this.spots
        .filter((s) => s.payload.kind === "ENEMY")
        .map((s) => ({
          tx: Math.round(s.x / TILE),
          ty: Math.round(s.y / TILE),
          name: s.payload.kind === "ENEMY" ? s.payload.enemy.name : "",
          defeated: s.payload.kind === "ENEMY" ? s.payload.enemy.defeated : false,
          isBoss: s.payload.kind === "ENEMY" ? s.payload.enemy.isBoss : false,
        })),
      landmarks: this.spots
        .filter((s) => s.payload.kind === "LANDMARK")
        .map((s) => ({
          tx: Math.round(s.x / TILE),
          ty: Math.round(s.y / TILE),
          name: s.payload.kind === "LANDMARK" ? s.payload.landmark.name : "",
          discovered: s.payload.kind === "LANDMARK" ? s.payload.landmark.discovered : false,
        })),
      portals: [
        ...(cmd.prevRegion ? [{ tx: 2, ty: 9, label: cmd.prevRegion.name, unlocked: true }] : []),
        ...(cmd.nextRegion
          ? [{ tx: COLS - 2, ty: 9, label: cmd.nextRegion.name, unlocked: cmd.nextRegion.unlocked }]
          : []),
      ],
    });
  }

  update(_time: number, delta: number) {
    if (!this.player || !this.player.body) return;

    if (this.inputPaused) {
      this.player.setVelocity(0, 0);
      return;
    }

    let vx = this.virtualDir.x;
    let vy = this.virtualDir.y;

    if (this.cursors?.left.isDown || this.wasd?.A.isDown) vx -= 1;
    if (this.cursors?.right.isDown || this.wasd?.D.isDown) vx += 1;
    if (this.cursors?.up.isDown || this.wasd?.W.isDown) vy -= 1;
    if (this.cursors?.down.isDown || this.wasd?.S.isDown) vy += 1;

    const len = Math.hypot(vx, vy);
    if (len > 0) {
      this.player.setVelocity((vx / len) * SPEED, (vy / len) * SPEED);
    } else {
      this.player.setVelocity(0, 0);
    }

    // Proximity check
    let best: InteractiveSpot | null = null;
    let bestDist = Infinity;
    for (const s of this.spots) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, s.x, s.y);
      if (d <= s.radius && d < bestDist) {
        best = s;
        bestDist = d;
      }
    }

    if (best !== this.nearest) {
      this.nearest = best;
      gameBus.emit(GAME_EVENTS.PROXIMITY, best ? best.label : null);
    }

    if (this.promptBadge) {
      if (best) {
        this.promptBadge.setText(`[E] ${best.label}`);
        this.promptBadge.setPosition(this.player.x, this.player.y - 34);
        this.promptBadge.setVisible(true);
      } else {
        this.promptBadge.setVisible(false);
      }
    }

    if (
      (this.interactKey && Phaser.Input.Keyboard.JustDown(this.interactKey)) ||
      (this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey))
    ) {
      this.triggerInteraction();
    }

    this.minimapTimer += delta;
    if (this.minimapTimer > 350 && this.currentRegionData) {
      this.minimapTimer = 0;
      this.emitMinimap(this.currentRegionData);
    }

    this.saveTimer += delta;
    if (this.saveTimer > 5000 && len > 0) {
      this.saveTimer = 0;
      gameBus.emit(GAME_EVENTS.POSITION_SAVE, {
        x: Math.round(this.player.x),
        y: Math.round(this.player.y),
      });
    }
  }
}
