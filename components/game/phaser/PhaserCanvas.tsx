"use client";

import React, { useEffect, useRef } from "react";
import { GAME_EVENTS, gameBus } from "./eventBus";

export function PhaserCanvas({
  onReady,
  onDispose,
}: {
  onReady?: () => void;
  onDispose?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onReadyRef = useRef(onReady);
  const onDisposeRef = useRef(onDispose);

  useEffect(() => {
    onReadyRef.current = onReady;
    onDisposeRef.current = onDispose;
  }, [onReady, onDispose]);

  useEffect(() => {
    let destroyed = false;
    let gameInstance: { destroy: (removeCanvas: boolean) => void } | null = null;

    const unsubReady = gameBus.on<undefined>(GAME_EVENTS.SCENE_READY, () => {
      if (!destroyed) {
        onReadyRef.current?.();
      }
    });

    void (async () => {
      const Phaser = await import("phaser");
      const { WorldScene } = await import("./WorldScene");
      const { BattleScene } = await import("./BattleScene");

      if (destroyed || !containerRef.current) return;

      const game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: containerRef.current,
        width: 960,
        height: 540,
        backgroundColor: "#080c1a",
        scale: {
          mode: Phaser.Scale.FIT,
          autoCenter: Phaser.Scale.CENTER_BOTH,
        },
        physics: {
          default: "arcade",
          arcade: {
            gravity: { x: 0, y: 0 },
            debug: false,
          },
        },
        scene: [WorldScene, BattleScene],
      });

      gameInstance = game;
    })();

    return () => {
      destroyed = true;
      unsubReady();
      onDisposeRef.current?.();
      if (gameInstance) {
        gameInstance.destroy(true);
        gameInstance = null;
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-video overflow-hidden rounded-2xl border border-slate-800 bg-[#080c1a] shadow-2xl"
    />
  );
}
