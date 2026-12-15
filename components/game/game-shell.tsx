"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Backpack,
  BookOpen,
  CheckCircle2,
  Coins,
  Compass,
  Flag,
  Heart,
  HelpCircle,
  Lock,
  MapPin,
  ScrollText,
  Sparkles,
  Swords,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { CharacterCreator } from "@/components/player/character-creator";
import type { FullCharacter } from "@/app/player/character/page";
import { Badge, Button, Card, ProgressBar } from "@/components/ui/primitives";
import { PhaserCanvas } from "./phaser/PhaserCanvas";
import {
  GAME_EVENTS,
  gameBus,
  type InteractionPayload,
  type MinimapSnapshot,
} from "./phaser/eventBus";
import { DialogueModal } from "./dialogue-modal";
import { QuestionWidget } from "./question-widget";
import type {
  AnswerFeedback,
  BattleAnswerResponse,
  PlayerAnswer,
  PublicQuestion,
  RewardSummary,
  RuntimeBattle,
  RuntimeCharacter,
  RuntimeLandmark,
  RuntimeNpc,
  RuntimeRegion,
  RuntimeState,
} from "./types";

export function GameShell({ worldId }: { worldId: string }) {
  const { user, loading: authLoading, refresh: refreshAuth } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();

  const [needsCharacter, setNeedsCharacter] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [character, setCharacter] = useState<RuntimeCharacter | null>(null);
  const [state, setState] = useState<RuntimeState | null>(null);
  const [phaserReady, setPhaserReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [proximityLabel, setProximityLabel] = useState<string | null>(null);
  const [minimap, setMinimap] = useState<MinimapSnapshot | null>(null);

  // Overlays
  const [showStoryModal, setShowStoryModal] = useState<"intro" | "ending" | null>(null);
  const [activeNpc, setActiveNpc] = useState<RuntimeNpc | null>(null);
  const [activeLandmark, setActiveLandmark] = useState<RuntimeLandmark | null>(null);
  const [challengeQ, setChallengeQ] = useState<PublicQuestion | null>(null);
  const [challengeFeedback, setChallengeFeedback] = useState<AnswerFeedback | null>(null);
  const [showInventory, setShowInventory] = useState(false);
  const [fullChar, setFullChar] = useState<FullCharacter | null>(null);

  // Battle state
  const [battle, setBattle] = useState<RuntimeBattle | null>(null);
  const [battleQuestion, setBattleQuestion] = useState<PublicQuestion | null>(null);
  const [pendingNextQuestion, setPendingNextQuestion] = useState<PublicQuestion | null>(null);
  const [battleFeedback, setBattleFeedback] = useState<AnswerFeedback | null>(null);
  const [battleLog, setBattleLog] = useState<string[]>([]);
  const [battleHint, setBattleHint] = useState<{ text: string; eliminate?: number[] } | null>(null);
  const [battleRewards, setBattleRewards] = useState<RewardSummary | null>(null);
  const [battleReview, setBattleReview] = useState<BattleAnswerResponse["review"]>([]);
  const [battleBusy, setBattleBusy] = useState(false);

  const stateRef = useRef<RuntimeState | null>(null);
  const charRef = useRef<RuntimeCharacter | null>(null);

  useEffect(() => {
    stateRef.current = state;
    charRef.current = character;
  }, [state, character]);

  const flashToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 4200);
  }, []);

  const announceRewards = useCallback(
    (r: RewardSummary | null | undefined, prefix = "Reward") => {
      if (!r) return;
      const parts = [`+${r.exp} EXP`];
      if (r.gold > 0) parts.push(`+${r.gold} Gold`);
      if (r.item) parts.push(`Item: ${r.item.name}`);
      if (r.levelsGained > 0) parts.push(`LEVEL UP → Lv.${r.newLevel}!`);
      if (r.achievements.length > 0) parts.push(`Achievement: ${r.achievements.join(", ")}`);
      flashToast(`${prefix}: ${parts.join(" • ")}`);
    },
    [flashToast],
  );

  const startSession = useCallback(async () => {
    setError(null);
    try {
      const res = await apiFetch<
        RuntimeState & { sessionId: string; character: RuntimeCharacter }
      >("/api/game/start", {
        method: "POST",
        body: JSON.stringify({ worldId }),
      });
      setNeedsCharacter(false);
      setSessionId(res.sessionId);
      setCharacter(res.character);
      setState({ world: res.world, regions: res.regions, progress: res.progress });
      if (res.progress.isNew) {
        setShowStoryModal("intro");
      }
    } catch (err) {
      if (
        err instanceof ApiError &&
        typeof err.details === "object" &&
        err.details !== null &&
        "code" in err.details &&
        (err.details as { code?: string }).code === "NO_CHARACTER"
      ) {
        setNeedsCharacter(true);
      } else {
        setError(err instanceof ApiError ? err.message : "Could not load world");
      }
    }
  }, [worldId]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
      return;
    }
    if (!authLoading && user) {
      let active = true;
      apiFetch<RuntimeState & { sessionId: string; character: RuntimeCharacter }>(
        "/api/game/start",
        {
          method: "POST",
          body: JSON.stringify({ worldId }),
        },
      )
        .then((res) => {
          if (!active) return;
          setNeedsCharacter(false);
          setSessionId(res.sessionId);
          setCharacter(res.character);
          setState({ world: res.world, regions: res.regions, progress: res.progress });
          if (res.progress.isNew) {
            setShowStoryModal("intro");
          }
        })
        .catch((err) => {
          if (!active) return;
          if (
            err instanceof ApiError &&
            typeof err.details === "object" &&
            err.details !== null &&
            "code" in err.details &&
            (err.details as { code?: string }).code === "NO_CHARACTER"
          ) {
            setNeedsCharacter(true);
          } else {
            setError(err instanceof ApiError ? err.message : "Could not load world");
          }
        });
      return () => {
        active = false;
      };
    }
  }, [authLoading, user, router, worldId]);

  // Sync current region to Phaser WorldScene whenever state or phaserReady updates
  useEffect(() => {
    if (!phaserReady || !state || !character || battle) return;
    const idx = Math.max(
      0,
      state.regions.findIndex((r) => r.key === state.progress.currentRegionKey),
    );
    const region = state.regions[idx] ?? state.regions[0];
    const prev = idx > 0 ? state.regions[idx - 1] : null;
    const next = idx < state.regions.length - 1 ? state.regions[idx + 1] : null;

    gameBus.emit(GAME_EVENTS.LOAD_REGION, {
      region,
      appearance: character.appearance,
      prevRegion: prev ? { key: prev.key, name: prev.name, unlocked: prev.unlocked } : null,
      nextRegion: next ? { key: next.key, name: next.name, unlocked: next.unlocked } : null,
    });
  }, [phaserReady, state, character, battle]);

  // Pause Phaser movement whenever a modal/battle is open
  const modalOpen = Boolean(
    showStoryModal || activeNpc || activeLandmark || challengeQ || showInventory || battle,
  );
  useEffect(() => {
    gameBus.emit(GAME_EVENTS.PAUSE_INPUT, modalOpen);
  }, [modalOpen]);

  // Heartbeat play-time tracking every 20 seconds
  useEffect(() => {
    if (!sessionId || !state) return;
    const timer = setInterval(() => {
      void apiFetch(`/api/game/${worldId}/heartbeat`, {
        method: "POST",
        body: JSON.stringify({ sessionId, seconds: 20 }),
      }).catch(() => {});
    }, 20_000);
    return () => clearInterval(timer);
  }, [sessionId, state, worldId]);

  const travelToRegion = useCallback(
    async (regionKey: string) => {
      try {
        const res = await apiFetch<{ state: RuntimeState }>(`/api/game/${worldId}/event`, {
          method: "POST",
          body: JSON.stringify({ type: "ENTER_REGION", regionKey }),
        });
        setState(res.state);
        flashToast(`Entered ${res.state.regions.find((r) => r.key === regionKey)?.name ?? regionKey}`);
      } catch (err) {
        flashToast(err instanceof ApiError ? err.message : "Region is still locked");
      }
    },
    [worldId, flashToast],
  );

  const launchBattle = useCallback(
    async (enemyId: string) => {
      const curState = stateRef.current;
      const curChar = charRef.current;
      if (!curState || !curChar) return;
      try {
        const res = await apiFetch<{
          battle: RuntimeBattle;
          question: PublicQuestion;
          mana: number;
        }>("/api/game/battle/start", {
          method: "POST",
          body: JSON.stringify({ worldId, enemyId }),
        });
        const region =
          curState.regions.find((r) => r.key === curState.progress.currentRegionKey) ??
          curState.regions[0];
        setBattle(res.battle);
        setBattleQuestion(res.question);
        setPendingNextQuestion(null);
        setBattleFeedback(null);
        setBattleHint(null);
        setBattleRewards(null);
        setBattleReview([]);
        setBattleLog([`${res.battle.enemy.name} challenges your mastery of ${region.topicTitle}!`]);
        gameBus.emit(GAME_EVENTS.BATTLE_ENTER, {
          battle: res.battle,
          appearance: curChar.appearance,
          terrain: region.terrain,
        });
      } catch (err) {
        flashToast(err instanceof ApiError ? err.message : "Could not start battle");
      }
    },
    [worldId, flashToast],
  );

  // Subscribe to Phaser interaction, proximity, minimap, and position events
  useEffect(() => {
    const unsubs = [
      gameBus.on<string | null>(GAME_EVENTS.PROXIMITY, setProximityLabel),
      gameBus.on<MinimapSnapshot>(GAME_EVENTS.MINIMAP, setMinimap),
      gameBus.on<{ x: number; y: number }>(GAME_EVENTS.POSITION_SAVE, (pos) => {
        void apiFetch(`/api/game/${worldId}/event`, {
          method: "POST",
          body: JSON.stringify({ type: "POSITION", x: pos.x, y: pos.y }),
        }).catch(() => {});
      }),
      gameBus.on<InteractionPayload>(GAME_EVENTS.INTERACT, (payload) => {
        if (payload.kind === "NPC") {
          setActiveNpc(payload.npc);
          void apiFetch<{ state: RuntimeState; character: RuntimeCharacter }>(
            `/api/game/${worldId}/event`,
            {
              method: "POST",
              body: JSON.stringify({ type: "TALK", npcKey: payload.npc.key }),
            },
          )
            .then((res) => {
              setState(res.state);
              setCharacter(res.character);
            })
            .catch(() => {});
        } else if (payload.kind === "LANDMARK") {
          setActiveLandmark(payload.landmark);
          void apiFetch<{
            rewards: RewardSummary | null;
            state: RuntimeState;
            character: RuntimeCharacter;
          }>(`/api/game/${worldId}/event`, {
            method: "POST",
            body: JSON.stringify({ type: "DISCOVER", landmarkKey: payload.landmark.key }),
          })
            .then((res) => {
              setState(res.state);
              setCharacter(res.character);
              announceRewards(res.rewards, "Landmark Discovered");
            })
            .catch(() => {});
        } else if (payload.kind === "ENEMY") {
          void launchBattle(payload.enemy.id);
        } else if (payload.kind === "PORTAL") {
          if (!payload.unlocked) {
            flashToast(`Complete the Main Quest in this region to unlock ${payload.targetName}!`);
          } else {
            void travelToRegion(payload.targetRegionKey);
          }
        }
      }),
    ];
    return () => unsubs.forEach((u) => u());
  }, [worldId, announceRewards, flashToast, launchBattle, travelToRegion]);

  // Quest handlers
  const acceptQuest = async (questId: string) => {
    const res = await apiFetch<{ state: RuntimeState }>(`/api/game/quest/${questId}/accept`, {
      method: "POST",
    });
    setState(res.state);
    flashToast("Quest accepted! Track objectives in your Quest Log.");
  };

  const completeQuest = async (questId: string) => {
    try {
      const prevCompleted = Boolean(state?.progress.completedAt);
      const res = await apiFetch<{
        rewards: RewardSummary;
        character: RuntimeCharacter;
        state: RuntimeState;
      }>(`/api/game/quest/${questId}/complete`, { method: "POST" });
      setCharacter(res.character);
      setState(res.state);
      announceRewards(res.rewards, "Quest Completed");
      if (!prevCompleted && res.state.progress.completedAt) {
        setActiveNpc(null);
        setShowStoryModal("ending");
      }
    } catch (err) {
      flashToast(err instanceof ApiError ? err.message : "Complete all objectives first");
    }
  };

  // Non-battle challenge handler
  const submitChallengeAnswer = async (answer: PlayerAnswer) => {
    if (!challengeQ) return;
    const res = await apiFetch<{
      feedback: AnswerFeedback;
      rewards: RewardSummary | null;
      character: RuntimeCharacter;
      state: RuntimeState;
    }>("/api/game/challenge/answer", {
      method: "POST",
      body: JSON.stringify({ worldId, questionId: challengeQ.id, answer }),
    });
    setChallengeFeedback(res.feedback);
    setCharacter(res.character);
    setState(res.state);
    announceRewards(res.rewards, "Challenge Solved");
  };

  // Battle handlers
  const submitBattleAnswer = async (answer: PlayerAnswer) => {
    if (!battle || !battleQuestion || battleBusy) return;
    setBattleBusy(true);
    try {
      const res = await apiFetch<BattleAnswerResponse>(`/api/game/battle/${battle.id}/answer`, {
        method: "POST",
        body: JSON.stringify({ questionId: battleQuestion.id, answer }),
      });
      setBattle(res.battle);
      setCharacter(res.character);
      setBattleFeedback(res.feedback);
      setPendingNextQuestion(res.nextQuestion);
      setBattleLog((prev) => [...res.log, ...prev].slice(0, 8));
      setBattleRewards(res.rewards);
      setBattleReview(res.review);

      gameBus.emit(GAME_EVENTS.BATTLE_ANIMATE, {
        battle: res.battle,
        correct: res.feedback.correct,
        critical: res.critical,
        damageDealt: res.damageDealt,
        damageTaken: res.damageTaken,
      });

      if (res.battle.status !== "ACTIVE") {
        // Refresh world state flags (enemy defeated, quest objective check)
        const fresh = await apiFetch<RuntimeState & { character: RuntimeCharacter }>(
          `/api/game/${worldId}/progress`,
        );
        setState({ world: fresh.world, regions: fresh.regions, progress: fresh.progress });
        setCharacter(fresh.character);
      }
    } catch (err) {
      flashToast(err instanceof ApiError ? err.message : "Failed to submit answer");
    } finally {
      setBattleBusy(false);
    }
  };

  const advanceBattleTurn = () => {
    setBattleFeedback(null);
    setBattleHint(null);
    if (battle?.status === "ACTIVE" && pendingNextQuestion) {
      setBattleQuestion(pendingNextQuestion);
      setPendingNextQuestion(null);
    }
  };

  const castBattleHint = async () => {
    if (!battle || battle.hintUsed) return;
    try {
      const res = await apiFetch<{ hint: { text: string; eliminate?: number[] }; mana: number }>(
        `/api/game/battle/${battle.id}/hint`,
        { method: "POST" },
      );
      setBattleHint(res.hint);
      setCharacter((c) => (c ? { ...c, mana: res.mana } : c));
      setBattle((b) => (b ? { ...b, hintUsed: true } : b));
    } catch (err) {
      flashToast(err instanceof ApiError ? err.message : "Cannot use hint");
    }
  };

  const fleeCurrentBattle = async () => {
    if (!battle) return;
    await apiFetch(`/api/game/battle/${battle.id}/flee`, { method: "POST" }).catch(() => {});
    exitBattleArena();
  };

  const exitBattleArena = () => {
    if (battleRewards) announceRewards(battleRewards, "Battle Rewards");
    setBattle(null);
    setBattleQuestion(null);
    setBattleFeedback(null);
    setBattleHint(null);
    setBattleRewards(null);
    setBattleReview([]);
    gameBus.emit(GAME_EVENTS.BATTLE_EXIT, undefined);
  };

  const openInventoryModal = async () => {
    setShowInventory(true);
    const { character: c } = await apiFetch<{ character: FullCharacter | null }>("/api/player/character");
    setFullChar(c);
  };

  if (needsCharacter) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <CharacterCreator
          onCreated={() => {
            void refreshAuth();
            void startSession();
          }}
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md p-6 text-center space-y-4">
          <p className="text-rose-300 font-semibold">{error}</p>
          <Link href="/player">
            <Button variant="secondary">Return to Game Library</Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (!state || !character) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-300">
          <Sparkles className="h-5 w-5 animate-pulse text-amber-400" />
          <span>Entering RPG World...</span>
        </div>
      </div>
    );
  }

  const currentRegion: RuntimeRegion =
    state.regions.find((r) => r.key === state.progress.currentRegionKey) ?? state.regions[0];

  const holdDir = (x: number, y: number) => () => gameBus.emit(GAME_EVENTS.VIRTUAL_INPUT, { x, y });
  const releaseDir = () => gameBus.emit(GAME_EVENTS.VIRTUAL_INPUT, { x: 0, y: 0 });

  return (
    <div className="min-h-screen flex flex-col bg-[#070b18]">
      {/* Top Character HUD Bar */}
      <header className="border-b border-slate-800/90 bg-[#0b1126]/95 px-3 py-2.5 backdrop-blur sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/player">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4" />
                {t.game.exit}
              </Button>
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-sm sm:text-base">{state.world.name}</span>
                {state.world.isDemo && <Badge tone="gold">DEMO</Badge>}
                {state.world.status === "DRAFT" && <Badge tone="purple">PREVIEW</Badge>}
              </div>
              <p className="text-[11px] text-slate-400">
                {character.name} • Lv.{character.level} {character.title} ({character.characterClass})
              </p>
            </div>
          </div>

          {/* Gauges */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="w-28 space-y-0.5">
              <div className="flex justify-between text-[11px] text-rose-300 font-semibold">
                <span className="inline-flex items-center gap-1">
                  <Heart className="h-3 w-3" /> HP
                </span>
                <span>
                  {character.hp}/{character.maxHp}
                </span>
              </div>
              <ProgressBar value={character.hp} max={character.maxHp} tone="rose" className="h-2" />
            </div>

            <div className="w-24 space-y-0.5">
              <div className="flex justify-between text-[11px] text-sky-300 font-semibold">
                <span className="inline-flex items-center gap-1">
                  <Zap className="h-3 w-3" /> MP
                </span>
                <span>
                  {character.mana}/{character.maxMana}
                </span>
              </div>
              <ProgressBar value={character.mana} max={character.maxMana} tone="sky" className="h-2" />
            </div>

            <div className="w-28 space-y-0.5">
              <div className="flex justify-between text-[11px] text-amber-300 font-semibold">
                <span>EXP</span>
                <span>
                  {character.exp}/{character.expToNext}
                </span>
              </div>
              <ProgressBar value={character.exp} max={character.expToNext} tone="gold" className="h-2" />
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-950/30 px-2.5 py-1 text-xs font-bold text-amber-300">
              <Coins className="h-3.5 w-3.5" />
              {character.gold}
            </div>

            <Button variant="secondary" size="sm" onClick={() => void openInventoryModal()}>
              <Backpack className="h-3.5 w-3.5" />
              {t.game.bag}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowStoryModal("intro")}>
              <BookOpen className="h-3.5 w-3.5" />
              {t.game.lore}
            </Button>
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      {toast && (
        <div className="mx-auto mt-3 max-w-2xl rounded-xl border border-amber-400/50 bg-amber-950/80 px-4 py-2 text-center text-xs font-semibold text-amber-200 shadow-lg">
          {toast}
        </div>
      )}

      {/* Main RPG Viewport + Side Trackers */}
      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-4 p-3 sm:p-5 lg:grid-cols-12">
        {/* Phaser Canvas Column */}
        <div className="space-y-3 lg:col-span-8">
          <PhaserCanvas
            onReady={() => setPhaserReady(true)}
            onDispose={() => setPhaserReady(false)}
          />

          {/* Controls hint & Touch D-Pad */}
          {!battle && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0d142b]/90 p-3">
              <div className="text-xs text-slate-300">
                <span className="font-semibold text-amber-300">{t.game.controls}</span> {t.game.moveWith}{" "}
                <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px]">WASD</kbd> {t.game.or}{" "}
                <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px]">Arrow Keys</kbd> • {t.game.interactWith}{" "}
                <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px]">E</kbd> {t.game.or}{" "}
                <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px]">Space</kbd>
                {proximityLabel && (
                  <span className="ml-2 font-semibold text-emerald-300">
                    • {t.game.nearby} {proximityLabel}
                  </span>
                )}
              </div>

              {/* Mobile / Touch Controls */}
              <div className="flex items-center gap-2">
                <div className="inline-grid grid-cols-3 gap-1">
                  <span />
                  <button
                    type="button"
                    aria-label="Move up"
                    onPointerDown={holdDir(0, -1)}
                    onPointerUp={releaseDir}
                    onPointerLeave={releaseDir}
                    className="rounded-lg bg-slate-800 p-2 text-slate-200 active:bg-violet-600"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <span />
                  <button
                    type="button"
                    aria-label="Move left"
                    onPointerDown={holdDir(-1, 0)}
                    onPointerUp={releaseDir}
                    onPointerLeave={releaseDir}
                    className="rounded-lg bg-slate-800 p-2 text-slate-200 active:bg-violet-600"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move down"
                    onPointerDown={holdDir(0, 1)}
                    onPointerUp={releaseDir}
                    onPointerLeave={releaseDir}
                    className="rounded-lg bg-slate-800 p-2 text-slate-200 active:bg-violet-600"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move right"
                    onPointerDown={holdDir(1, 0)}
                    onPointerUp={releaseDir}
                    onPointerLeave={releaseDir}
                    className="rounded-lg bg-slate-800 p-2 text-slate-200 active:bg-violet-600"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <Button
                  type="button"
                  variant="gold"
                  size="sm"
                  disabled={!proximityLabel}
                  onClick={() => gameBus.emit(GAME_EVENTS.TRIGGER_INTERACT, undefined)}
                >
                  {t.game.interactBtn}
                </Button>
              </div>
            </div>
          )}

          {/* Turn-Based Knowledge Battle Deck (Docked beneath the Phaser BattleScene Canvas) */}
          {battle && (
            <Card className="border-violet-500/50 bg-[#0d142b] p-5 space-y-4">
              {battle.status === "ACTIVE" && battleQuestion ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                      <Swords className="h-4 w-4 text-amber-400" />
                      <span className="text-sm font-bold text-white">
                        Turn {battle.turn + 1} • {battle.enemy.name}
                      </span>
                      {battle.phase >= 2 && <Badge tone="rose">BOSS PHASE 2</Badge>}
                      {battle.streak >= 2 && (
                        <Badge tone="gold">Streak x{battle.streak} (3 = Crit!)</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={battle.hintUsed || character.mana < 10 || !!battleFeedback}
                        onClick={() => void castBattleHint()}
                      >
                        <HelpCircle className="h-3.5 w-3.5 text-sky-400" />
                        Mana Hint (10 MP)
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => void fleeCurrentBattle()}>
                        <Flag className="h-3.5 w-3.5" />
                        Retreat
                      </Button>
                    </div>
                  </div>

                  {battleHint && (
                    <div className="rounded-xl border border-sky-500/40 bg-sky-950/40 p-3 text-xs text-sky-200">
                      <strong>Arcane Insight:</strong> {battleHint.text}
                    </div>
                  )}

                  <QuestionWidget
                    question={battleQuestion}
                    eliminatedIndices={battleHint?.eliminate ?? []}
                    disabled={battleBusy}
                    feedback={battleFeedback}
                    onSubmit={(ans) => void submitBattleAnswer(ans)}
                    onContinue={battleFeedback ? advanceBattleTurn : undefined}
                    continueLabel="Next Turn →"
                  />
                </>
              ) : (
                /* Battle Result Screen */
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Trophy
                        className={`h-6 w-6 ${
                          battle.status === "WON" ? "text-amber-400" : "text-sky-400"
                        }`}
                      />
                      <h3 className="text-xl font-bold text-white">
                        {battle.status === "WON"
                          ? `Victory over ${battle.enemy.name}!`
                          : "Regroup & Review — No Progress Lost!"}
                      </h3>
                    </div>
                    <Badge tone={battle.status === "WON" ? "emerald" : "gold"}>
                      {battle.correctCount} Correct / {battle.wrongCount} Missed
                    </Badge>
                  </div>

                  {battleFeedback && (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-300">
                      <strong>Final Question Explanation:</strong> {battleFeedback.explanation}
                    </div>
                  )}

                  {battleRewards && (
                    <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-3.5 text-sm text-amber-200">
                      Earned <strong>+{battleRewards.exp} EXP</strong>
                      {battleRewards.gold > 0 && (
                        <>
                          {" "}
                          • <strong>+{battleRewards.gold} Gold</strong>
                        </>
                      )}
                      {battleRewards.item && (
                        <>
                          {" "}
                          • Looted <strong>{battleRewards.item.name}</strong>
                        </>
                      )}
                      {battleRewards.levelsGained > 0 && (
                        <>
                          {" "}
                          • <strong>Leveled up to Lv.{battleRewards.newLevel}!</strong>
                        </>
                      )}
                    </div>
                  )}

                  {battleReview.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase text-amber-300">
                        Study Guide for Missed Concepts
                      </p>
                      {battleReview.map((item, idx) => (
                        <div key={idx} className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs space-y-1">
                          <p className="font-semibold text-white">{item.prompt}</p>
                          <p className="text-emerald-300">Correct Answer: {item.correctAnswer}</p>
                          <p className="text-slate-300">{item.explanation}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex justify-end">
                    <Button variant="gold" onClick={exitBattleArena}>
                      Return to {currentRegion.name}
                    </Button>
                  </div>
                </div>
              )}

              {battleLog.length > 0 && (
                <div className="rounded-xl bg-slate-950/70 p-2.5 text-[11px] text-slate-400 space-y-0.5 max-h-20 overflow-y-auto">
                  {battleLog.map((line, i) => (
                    <div key={i}>• {line}</div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>

        {/* Right HUD Sidebar: Minimap, Region Travel, Quest Tracker */}
        <div className="space-y-4 lg:col-span-4">
          {/* Minimap & Region Switcher */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5" />
                {t.game.regionAndRadar}
              </span>
              <Badge tone="purple">
                {currentRegion.order + 1} / {state.regions.length}
              </Badge>
            </div>

            {minimap && (
              <div className="relative h-32 w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950/90">
                {/* Portals */}
                {minimap.portals.map((p, i) => (
                  <span
                    key={`p-${i}`}
                    title={p.label}
                    className={`absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                      p.unlocked ? "bg-amber-400" : "bg-slate-600"
                    }`}
                    style={{
                      left: `${(p.tx / minimap.cols) * 100}%`,
                      top: `${(p.ty / minimap.rows) * 100}%`,
                    }}
                  />
                ))}
                {/* Landmarks */}
                {minimap.landmarks.map((l, i) => (
                  <span
                    key={`l-${i}`}
                    title={l.name}
                    className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-sky-400"
                    style={{
                      left: `${(l.tx / minimap.cols) * 100}%`,
                      top: `${(l.ty / minimap.rows) * 100}%`,
                    }}
                  />
                ))}
                {/* NPCs */}
                {minimap.npcs.map((n, i) => (
                  <span
                    key={`n-${i}`}
                    title={n.name}
                    className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-400"
                    style={{
                      left: `${(n.tx / minimap.cols) * 100}%`,
                      top: `${(n.ty / minimap.rows) * 100}%`,
                    }}
                  />
                ))}
                {/* Enemies */}
                {minimap.enemies.map((e, i) => (
                  <span
                    key={`e-${i}`}
                    title={e.name}
                    className={`absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                      e.defeated ? "bg-slate-600" : e.isBoss ? "bg-rose-500 ring-2 ring-amber-300" : "bg-rose-400"
                    }`}
                    style={{
                      left: `${(e.tx / minimap.cols) * 100}%`,
                      top: `${(e.ty / minimap.rows) * 100}%`,
                    }}
                  />
                ))}
                {/* Player */}
                <span
                  title="You"
                  className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400 ring-2 ring-white transition-all"
                  style={{
                    left: `${(minimap.player.tx / minimap.cols) * 100}%`,
                    top: `${(minimap.player.ty / minimap.rows) * 100}%`,
                  }}
                />
              </div>
            )}

            <div className="flex flex-wrap gap-3 text-[10px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 rounded-full bg-emerald-400" /> {t.game.you}
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 rounded-full bg-violet-400" /> {t.game.mentor}
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 bg-sky-400 rotate-45" /> {t.game.landmark}
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 rounded-full bg-rose-400" /> {t.game.enemy}
              </span>
            </div>

            {/* Region fast-travel pills */}
            <div className="space-y-1.5 pt-1">
              {state.regions.map((r, idx) => {
                const isCurrent = r.key === currentRegion.key;
                return (
                  <button
                    key={r.key}
                    type="button"
                    disabled={!r.unlocked || isCurrent || !!battle}
                    onClick={() => void travelToRegion(r.key)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                      isCurrent
                        ? "border-amber-400/70 bg-amber-500/15 text-amber-200 font-semibold"
                        : r.unlocked
                          ? "border-slate-800 bg-slate-900/60 text-slate-200 hover:border-violet-500 cursor-pointer"
                          : "border-slate-900 bg-slate-950/40 text-slate-600 cursor-not-allowed"
                    }`}
                  >
                    <span className="truncate">
                      {idx + 1}. {r.name}
                    </span>
                    {!r.unlocked ? (
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                    ) : isCurrent ? (
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Quest Tracker */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
                <ScrollText className="h-3.5 w-3.5" />
                {t.game.regionQuests} ({currentRegion.name})
              </span>
            </div>

            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {currentRegion.quests.map((q) => {
                const allDone = q.objectives.every((o) => o.done);
                const pendingQuestions = q.objectives
                  .flatMap((o) => o.questions ?? [])
                  .filter((question) => !question.answered);

                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-slate-800 bg-slate-900/65 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={q.type === "MAIN" ? "gold" : "purple"}>{q.type}</Badge>
                      <Badge
                        tone={
                          q.status === "COMPLETED"
                            ? "emerald"
                            : q.status === "ACCEPTED"
                              ? "sky"
                              : "default"
                        }
                      >
                        {q.status}
                      </Badge>
                    </div>
                    <h3 className="text-sm font-bold text-white">{q.title}</h3>
                    <p className="text-xs text-slate-400">{q.description}</p>

                    <ul className="space-y-1 pt-1">
                      {q.objectives.map((o) => (
                        <li
                          key={o.id}
                          className={`flex items-center gap-1.5 text-xs ${
                            o.done ? "text-emerald-300 line-through" : "text-slate-200"
                          }`}
                        >
                          <CheckCircle2
                            className={`h-3.5 w-3.5 shrink-0 ${
                              o.done ? "text-emerald-400" : "text-slate-600"
                            }`}
                          />
                          <span>{o.label}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2">
                      <span className="text-[11px] text-amber-300">
                        +{q.rewardExp} EXP • +{q.rewardGold}G
                      </span>
                      <div className="flex gap-1.5">
                        {q.status === "AVAILABLE" && !allDone && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => void acceptQuest(q.id)}
                          >
                            Accept
                          </Button>
                        )}
                        {q.status !== "COMPLETED" && pendingQuestions.length > 0 && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => {
                              setChallengeFeedback(null);
                              setChallengeQ(pendingQuestions[0]);
                            }}
                          >
                            Answer ({pendingQuestions.length})
                          </Button>
                        )}
                        {q.status !== "COMPLETED" && allDone && (
                          <Button
                            variant="gold"
                            size="sm"
                            onClick={() => void completeQuest(q.id)}
                          >
                            Claim Reward
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      {/* Visual Novel NPC Dialogue Modal */}
      {activeNpc && (
        <DialogueModal
          npc={activeNpc}
          quests={currentRegion.quests}
          onClose={() => setActiveNpc(null)}
          onAcceptQuest={(id) => void acceptQuest(id)}
          onCompleteQuest={(id) => void completeQuest(id)}
          onStartChallenge={(q) => {
            setActiveNpc(null);
            setChallengeFeedback(null);
            setChallengeQ(q);
          }}
        />
      )}

      {/* Landmark Knowledge Discovery Modal */}
      {activeLandmark && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <Card className="w-full max-w-lg border-sky-500/40 bg-[#0d142b] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <Badge tone="sky">Knowledge Landmark Discovered</Badge>
              <button
                type="button"
                onClick={() => setActiveLandmark(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <h3 className="text-xl font-bold text-white">{activeLandmark.name}</h3>
            <p className="text-xs text-slate-400">{activeLandmark.description}</p>
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 text-sm text-slate-100 leading-relaxed">
              {activeLandmark.fact}
            </div>
            <div className="flex justify-end">
              <Button variant="gold" onClick={() => setActiveLandmark(null)}>
                Record in Field Journal
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Non-battle Educational Challenge Modal */}
      {challengeQ && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <Card className="w-full max-w-xl border-violet-500/50 bg-[#0d142b] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-amber-400">Field Knowledge Challenge</span>
              <button
                type="button"
                onClick={() => {
                  setChallengeQ(null);
                  setChallengeFeedback(null);
                }}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <QuestionWidget
              question={challengeQ}
              feedback={challengeFeedback}
              onSubmit={(ans) => void submitChallengeAnswer(ans)}
              onContinue={() => {
                // Move to next unanswered challenge question in the current region if any
                const nextPending = currentRegion.quests
                  .flatMap((q) => q.objectives)
                  .flatMap((o) => o.questions ?? [])
                  .find((q) => !q.answered && q.id !== challengeQ.id);
                setChallengeFeedback(null);
                setChallengeQ(nextPending ?? null);
              }}
              continueLabel="Done"
            />
          </Card>
        </div>
      )}

      {/* Storyline Intro / Victory Modal */}
      {showStoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <Card className="w-full max-w-xl border-amber-500/40 bg-[#0d142b] p-6 sm:p-8 space-y-5">
            <Badge tone="gold">
              {showStoryModal === "ending" ? "Realm Restored — Victory!" : "Chronicle of the Realm"}
            </Badge>
            <h2 className="text-2xl font-extrabold text-white">{state.world.name}</h2>
            <p className="text-sm text-slate-200 leading-relaxed">
              {showStoryModal === "ending" ? state.world.story.ending : state.world.story.intro}
            </p>
            {showStoryModal === "intro" && (
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 text-xs text-amber-200">
                <strong>Your Objective:</strong> {state.world.story.goal}
              </div>
            )}
            <div className="flex justify-end gap-2">
              {showStoryModal === "ending" && (
                <Link href="/player/adventures">
                  <Button variant="secondary">View Learning Report</Button>
                </Link>
              )}
              <Button variant="gold" onClick={() => setShowStoryModal(null)}>
                {showStoryModal === "ending" ? "Continue Exploring" : "Begin Adventure"}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Quick In-Game Inventory Modal */}
      {showInventory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <Card className="w-full max-w-lg border-slate-700 bg-[#0d142b] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Backpack className="h-5 w-5 text-amber-400" />
                Adventurer Backpack
              </h3>
              <button
                type="button"
                onClick={() => setShowInventory(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!fullChar || fullChar.inventory.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">
                No items yet — complete quests and defeat enemies to earn equipment and potions!
              </p>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {fullChar.inventory.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white">{entry.item.name}</span>
                        <Badge tone={entry.equipped ? "gold" : "purple"}>{entry.item.type}</Badge>
                        <span className="text-xs text-slate-400">x{entry.quantity}</span>
                      </div>
                      <p className="text-xs text-slate-400">{entry.item.description}</p>
                    </div>
                    {["WEAPON", "ARMOR", "ACCESSORY"].includes(entry.item.type) && (
                      <Button
                        variant={entry.equipped ? "outline" : "gold"}
                        size="sm"
                        onClick={async () => {
                          await apiFetch(`/api/player/inventory/${entry.id}/equip`, { method: "POST" });
                          await openInventoryModal();
                        }}
                      >
                        {entry.equipped ? "Unequip" : "Equip"}
                      </Button>
                    )}
                    {entry.item.type === "CONSUMABLE" && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={async () => {
                          const res = await apiFetch<{ character: RuntimeCharacter }>(
                            `/api/player/inventory/${entry.id}/use`,
                            { method: "POST" },
                          );
                          setCharacter(res.character);
                          await openInventoryModal();
                          flashToast(`Used ${entry.item.name}!`);
                        }}
                      >
                        Use
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
