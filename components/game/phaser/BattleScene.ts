import * as Phaser from "phaser";
import {
  GAME_EVENTS,
  gameBus,
  type BattleAnimateCommand,
  type BattleEnterCommand,
} from "./eventBus";
import { biomeColor } from "./textures";

/**
 * Phaser Canvas Turn-Based Knowledge Battle Scene.
 * Renders the combat arena, hero & enemy sprites, HP gauges, critical attack bursts,
 * boss phase-2 aura, and floating damage indicators directly on the Phaser canvas.
 */
export class BattleScene extends Phaser.Scene {
  private heroSprite?: Phaser.GameObjects.Image;
  private enemySprite?: Phaser.GameObjects.Image;
  private heroHpFill?: Phaser.GameObjects.Rectangle;
  private enemyHpFill?: Phaser.GameObjects.Rectangle;
  private heroHpLabel?: Phaser.GameObjects.Text;
  private enemyHpLabel?: Phaser.GameObjects.Text;
  private streakLabel?: Phaser.GameObjects.Text;
  private bossAura?: Phaser.GameObjects.Arc;
  private unsubscribers: Array<() => void> = [];

  constructor() {
    super("BattleScene");
  }

  create(cmd: BattleEnterCommand) {
    const w = this.scale.width;
    const h = this.scale.height;

    // Arena backdrop
    const bg = biomeColor(cmd.terrain);
    this.add.rectangle(w / 2, h / 2, w, h, 0x090d1f, 1);
    this.add.ellipse(w / 2, h * 0.56, w * 0.82, h * 0.45, bg, 0.35);
    this.add.ellipse(w * 0.25, h * 0.62, 160, 44, 0x1e293b, 0.9);
    this.add.ellipse(w * 0.75, h * 0.52, 190, 52, 0x1e293b, 0.9);

    // Header banner
    this.add
      .text(
        w / 2,
        28,
        cmd.battle.enemy.isBoss
          ? `★ BOSS ENCOUNTER: ${cmd.battle.enemy.name} ★`
          : `⚔ KNOWLEDGE BATTLE: ${cmd.battle.enemy.name}`,
        {
          fontFamily: "system-ui, sans-serif",
          fontSize: "16px",
          fontStyle: "bold",
          color: cmd.battle.enemy.isBoss ? "#fbbf24" : "#e2e8f0",
          backgroundColor: "rgba(15,23,42,0.85)",
          padding: { x: 14, y: 6 },
        },
      )
      .setOrigin(0.5);

    const cloak = ["azure", "crimson", "emerald", "amber"].includes(cmd.appearance) ? cmd.appearance : "azure";
    this.heroSprite = this.add.image(w * 0.25, h * 0.56, `player-${cloak}`).setScale(2.2);

    this.bossAura = this.add
      .circle(w * 0.75, h * 0.45, 58, 0xef4444, 0.22)
      .setVisible(cmd.battle.phase >= 2);

    this.enemySprite = this.add
      .image(w * 0.75, h * 0.45, `enemy-${cmd.battle.enemy.sprite}`)
      .setScale(cmd.battle.enemy.isBoss ? 2.1 : 2.3);

    this.tweens.add({
      targets: this.enemySprite,
      y: h * 0.43,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    // Canvas HP Bars
    const barW = 170;
    this.add.rectangle(w * 0.25, h * 0.73, barW + 4, 16, 0x0f172a).setStrokeStyle(1, 0x475569);
    this.heroHpFill = this.add
      .rectangle(w * 0.25 - barW / 2, h * 0.73, barW, 12, 0x10b981)
      .setOrigin(0, 0.5);
    this.heroHpLabel = this.add
      .text(w * 0.25, h * 0.78, "", { fontSize: "12px", color: "#e2e8f0", fontStyle: "bold" })
      .setOrigin(0.5);

    this.add.rectangle(w * 0.75, h * 0.66, barW + 4, 16, 0x0f172a).setStrokeStyle(1, 0x475569);
    this.enemyHpFill = this.add
      .rectangle(w * 0.75 - barW / 2, h * 0.66, barW, 12, 0xf43f5e)
      .setOrigin(0, 0.5);
    this.enemyHpLabel = this.add
      .text(w * 0.75, h * 0.71, "", { fontSize: "12px", color: "#fecdd3", fontStyle: "bold" })
      .setOrigin(0.5);

    this.streakLabel = this.add
      .text(w / 2, h * 0.22, "", {
        fontSize: "14px",
        fontStyle: "bold",
        color: "#fbbf24",
      })
      .setOrigin(0.5);

    this.syncBars(cmd.battle, barW);

    this.cleanupListeners();
    this.unsubscribers.push(
      gameBus.on<BattleAnimateCommand>(GAME_EVENTS.BATTLE_ANIMATE, (anim) => {
        if (!this.scene || !this.sys) return;
        this.playTurnAnimation(anim, barW);
      }),
      gameBus.on<undefined>(GAME_EVENTS.BATTLE_EXIT, () => {
        if (!this.scene || !this.sys) return;
        if (this.scene.isSleeping("WorldScene")) {
          this.scene.wake("WorldScene");
        }
        this.scene.stop("BattleScene");
      }),
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanupListeners());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanupListeners());
  }

  private cleanupListeners() {
    this.unsubscribers.forEach((u) => u());
    this.unsubscribers = [];
  }

  private syncBars(battle: BattleEnterCommand["battle"], barW: number) {
    const pPct = Math.max(0, Math.min(1, battle.playerHp / Math.max(1, battle.playerMaxHp)));
    const ePct = Math.max(0, Math.min(1, battle.enemyHp / Math.max(1, battle.enemyMaxHp)));
    this.heroHpFill?.setDisplaySize(barW * pPct, 12);
    this.enemyHpFill?.setDisplaySize(barW * ePct, 12);
    this.heroHpLabel?.setText(`Hero HP: ${battle.playerHp}/${battle.playerMaxHp}`);
    this.enemyHpLabel?.setText(`${battle.enemy.name} (Lv.${battle.enemy.level}): ${battle.enemyHp}/${battle.enemyMaxHp}`);
    this.streakLabel?.setText(battle.streak >= 2 ? `🔥 Knowledge Streak x${battle.streak}!` : "");
    this.bossAura?.setVisible(battle.phase >= 2);
  }

  private playTurnAnimation(anim: BattleAnimateCommand, barW: number) {
    const w = this.scale.width;
    const h = this.scale.height;

    if (anim.correct && this.heroSprite && this.enemySprite) {
      const startX = this.heroSprite.x;
      this.tweens.add({
        targets: this.heroSprite,
        x: startX + 75,
        duration: 140,
        yoyo: true,
        ease: "Quad.easeOut",
      });
      this.cameras.main.shake(anim.critical ? 240 : 120, anim.critical ? 0.012 : 0.005);
      this.spawnFloatingText(
        w * 0.75,
        h * 0.34,
        anim.critical ? `CRIT -${anim.damageDealt}!` : `-${anim.damageDealt}`,
        anim.critical ? "#fbbf24" : "#4ade80",
      );
    } else if (!anim.correct && this.enemySprite && this.heroSprite) {
      const startX = this.enemySprite.x;
      this.tweens.add({
        targets: this.enemySprite,
        x: startX - 75,
        duration: 150,
        yoyo: true,
        ease: "Quad.easeOut",
      });
      this.cameras.main.shake(150, 0.007);
      this.spawnFloatingText(w * 0.25, h * 0.44, `-${anim.damageTaken}`, "#fb7185");
    }

    this.syncBars(anim.battle, barW);
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string) {
    const label = this.add
      .text(x, y, text, {
        fontFamily: "system-ui, sans-serif",
        fontSize: "20px",
        fontStyle: "bold",
        color,
        stroke: "#090d1f",
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    this.tweens.add({
      targets: label,
      y: y - 36,
      alpha: 0,
      duration: 950,
      onComplete: () => label.destroy(),
    });
  }
}
