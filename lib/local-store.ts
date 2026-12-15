import {
  applyExp,
  BATTLE,
  CLASS_BASE_STATS,
  DEFAULT_PROGRESSION,
  expToNextLevel,
  LEVEL_UP_GROWTH,
  titleForLevel,
} from "@/shared/game/progression";
import type { MaterialAnalysis } from "@/shared/schemas/analysis";
import type { Language } from "@/shared/schemas/api";
import {
  ProgressFlagsSchema,
  QuestObjectivesSchema,
  WorldConfigSchema,
  type Landmark,
  type ProgressFlags,
  type QuestObjective,
  type WorldConfig,
} from "@/shared/schemas/world";
import { QuestionConfigSchema, type PlayerAnswer } from "@/shared/schemas/question";
import { DEMO_ACHIEVEMENTS, DIGESTIVE_TEXT, DIGESTIVE_WORLD_CONFIG } from "./demo-seed";
import {
  correctAnswerText,
  gradeAnswer,
  hintFor,
  toPublicQuestion,
  type StoredQuestion,
} from "./local-grading";

/**
 * Browser-only temporary storage (`localStorage`).
 * Clearing browser cache/site data or switching devices wipes all uploaded PDFs,
 * generated worlds, characters, and progress cleanly — no database is used.
 */
const STORE_KEY = "materiaplay_temp_store_v1";

function uid(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}`;
}

export interface StoredUser {
  id: string;
  username: string;
  primaryRole: "CREATOR" | "PLAYER";
  preferredLanguage: Language;
  createdAt: string;
}

export interface StoredMaterial {
  id: string;
  ownerId: string;
  title: string;
  sourceType: "PDF" | "DOCX" | "TXT" | "TEXT";
  fileName: string | null;
  mimeType: string | null;
  sizeBytes: number;
  extractedText: string;
  charCount: number;
  status: "UPLOADED" | "EXTRACTED" | "ANALYZING" | "ANALYZED" | "FAILED";
  analysis: MaterialAnalysis | null;
  analysisMode: string | null;
  isDemo: boolean;
  createdAt: string;
  topics: Array<{
    id: string;
    order: number;
    title: string;
    description: string;
    objectives: string[];
    concepts: Array<{ term: string; definition: string }>;
    explanation: string;
    sourceExcerpt: string;
    difficulty: "EASY" | "MEDIUM" | "HARD";
  }>;
}

export interface StoredItem {
  id: string;
  worldId: string;
  key: string;
  name: string;
  description: string;
  type: "WEAPON" | "ARMOR" | "ACCESSORY" | "CONSUMABLE" | "COLLECTIBLE";
  attackBonus: number;
  defenseBonus: number;
  intelligenceBonus: number;
  healAmount: number;
}

export interface StoredNpc {
  id: string;
  regionId: string;
  key: string;
  name: string;
  role: "GUIDE" | "TEACHER" | "RESEARCHER" | "MERCHANT" | "VILLAGER";
  dialogue: {
    greeting: string;
    lessons: Array<{ text: string; sourceExcerpt: string }>;
    farewell: string;
  };
  hint: string;
}

export interface StoredQuest {
  id: string;
  regionId: string;
  key: string;
  order: number;
  type: "MAIN" | "SIDE" | "EXPLORATION" | "CHALLENGE";
  title: string;
  description: string;
  learningObjective: string;
  giverNpcKey: string | null;
  objectives: QuestObjective[];
  rewardExp: number;
  rewardGold: number;
  rewardItemKey: string | null;
}

export interface StoredEnemy {
  id: string;
  regionId: string;
  key: string;
  name: string;
  description: string;
  level: number;
  hp: number;
  attack: number;
  isBoss: boolean;
  questionKeys: string[];
  rewardExp: number;
  rewardGold: number;
  rewardItemKey: string | null;
  sprite: "slime" | "bat" | "golem" | "wisp" | "dragon";
}

export interface StoredRegion {
  id: string;
  worldId: string;
  key: string;
  order: number;
  name: string;
  description: string;
  topicTitle: string;
  terrain: string;
  landmarks: Landmark[];
  npcs: StoredNpc[];
  quests: StoredQuest[];
  enemies: StoredEnemy[];
  questions: StoredQuestion[];
}

export interface StoredWorld {
  id: string;
  ownerId: string;
  materialId: string | null;
  name: string;
  description: string;
  subject: string;
  storyIntro: string;
  storyGoal: string;
  storyEnding: string;
  audience: "CHILDREN" | "TEENAGERS" | "UNIVERSITY" | "ADULTS";
  difficulty: "EASY" | "MEDIUM" | "HARD";
  theme: string;
  status: "DRAFT" | "PUBLISHED";
  generationMode: string;
  isDemo: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: StoredItem[];
  regions: StoredRegion[];
}

export interface StoredCharacter {
  id: string;
  userId: string;
  name: string;
  characterClass: string;
  appearance: string;
  level: number;
  exp: number;
  maxHp: number;
  hp: number;
  maxMana: number;
  mana: number;
  intelligence: number;
  gold: number;
  inventory: Array<{ id: string; itemId: string; quantity: number; equipped: boolean; itemSnapshot: StoredItem }>;
  achievements: Array<{ id: string; key: string; name: string; description: string; earnedAt: string }>;
}

export interface StoredProgress {
  id: string;
  characterId: string;
  worldId: string;
  currentRegionKey: string;
  flags: ProgressFlags;
  positionX: number;
  positionY: number;
  expEarned: number;
  timeSpentSec: number;
  completedAt: string | null;
  startedAt: string;
  updatedAt: string;
  questAttempts: Array<{ questId: string; status: "ACCEPTED" | "COMPLETED"; completedAt: string | null }>;
  questionAttempts: Array<{
    id: string;
    questionId: string;
    battleId: string | null;
    context: string;
    correct: boolean;
    createdAt: string;
  }>;
}

export interface StoredBattle {
  id: string;
  progressId: string;
  worldId: string;
  enemyId: string;
  status: "ACTIVE" | "WON" | "LOST" | "FLED";
  playerHp: number;
  playerMaxHp: number;
  enemyHp: number;
  enemyMaxHp: number;
  streak: number;
  turn: number;
  phase: number;
  questionQueue: string[];
  currentQuestionId: string | null;
  hintUsed: boolean;
  correctCount: number;
  wrongCount: number;
}

export interface TempStore {
  currentUserId: string | null;
  users: StoredUser[];
  materials: StoredMaterial[];
  worlds: StoredWorld[];
  characters: StoredCharacter[];
  progresses: StoredProgress[];
  battles: StoredBattle[];
}

export class LocalStoreError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export function buildStoredWorld(
  config: WorldConfig,
  opts: { ownerId: string; materialId?: string | null; generationMode: string; isDemo: boolean; status?: "DRAFT" | "PUBLISHED" },
): StoredWorld {
  const worldId = uid("world");
  const now = new Date().toISOString();
  const items: StoredItem[] = config.items.map((i) => ({ ...i, id: uid("item"), worldId }));
  const regions: StoredRegion[] = config.regions.map((r, order) => {
    const regionId = uid("reg");
    return {
      id: regionId,
      worldId,
      key: r.key,
      order,
      name: r.name,
      description: r.description,
      topicTitle: r.topicTitle,
      terrain: r.terrain,
      landmarks: r.landmarks,
      npcs: r.npcs.map((n) => ({ ...n, id: uid("npc"), regionId })),
      quests: r.quests.map((q, qi) => ({
        ...q,
        id: uid("quest"),
        regionId,
        order: qi,
        giverNpcKey: q.giverNpcKey ?? null,
        rewardItemKey: q.rewardItemKey ?? null,
      })),
      enemies: r.enemies.map((e) => ({
        ...e,
        id: uid("enemy"),
        regionId,
        rewardItemKey: e.rewardItemKey ?? null,
      })),
      questions: r.questions.map((q) => ({ ...q, id: uid("q"), regionId })),
    };
  });

  return {
    id: worldId,
    ownerId: opts.ownerId,
    materialId: opts.materialId ?? null,
    name: config.name,
    description: config.description,
    subject: config.subject,
    storyIntro: config.story.intro,
    storyGoal: config.story.goal,
    storyEnding: config.story.ending,
    audience: config.audience,
    difficulty: config.difficulty,
    theme: config.theme,
    status: opts.status ?? "DRAFT",
    generationMode: opts.generationMode,
    isDemo: opts.isDemo,
    publishedAt: opts.status === "PUBLISHED" ? now : null,
    createdAt: now,
    updatedAt: now,
    items,
    regions,
  };
}

function createInitialStore(): TempStore {
  const creatorId = "user_demo_creator";
  const playerId = "user_demo_player";
  const now = new Date().toISOString();

  const demoWorld = buildStoredWorld(WorldConfigSchema.parse(DIGESTIVE_WORLD_CONFIG), {
    ownerId: creatorId,
    materialId: "mat_demo_digestive",
    generationMode: "demo",
    isDemo: true,
    status: "PUBLISHED",
  });

  const demoMaterial: StoredMaterial = {
    id: "mat_demo_digestive",
    ownerId: creatorId,
    title: "Human Digestive System (Sample Biology Notes)",
    sourceType: "TEXT",
    fileName: null,
    mimeType: "text/plain",
    sizeBytes: DIGESTIVE_TEXT.length,
    extractedText: DIGESTIVE_TEXT,
    charCount: DIGESTIVE_TEXT.length,
    status: "ANALYZED",
    analysis: {
      subject: "Human Digestive System",
      overview: "Overview of mechanical and enzymatic digestion from the oral cavity to intestinal absorption.",
      topics: demoWorld.regions.map((r) => ({
        title: r.topicTitle,
        description: r.description,
        objectives: r.quests.map((q) => q.learningObjective),
        concepts: [],
        facts: r.landmarks.map((l) => l.fact),
        examples: [],
        explanation: r.description,
        sourceExcerpt: r.landmarks[0]?.fact ?? r.description,
        difficulty: "MEDIUM",
      })),
      relationships: [],
      insufficient: false,
      warnings: [],
    },
    analysisMode: "demo",
    isDemo: true,
    createdAt: now,
    topics: demoWorld.regions.map((r, idx) => ({
      id: uid("topic"),
      order: idx,
      title: r.topicTitle,
      description: r.description,
      objectives: r.quests.map((q) => q.learningObjective),
      concepts: [],
      explanation: r.description,
      sourceExcerpt: r.landmarks[0]?.fact ?? r.description,
      difficulty: "MEDIUM",
    })),
  };

  return {
    currentUserId: null,
    users: [
      {
        id: creatorId,
        username: "Prof. Aria",
        primaryRole: "CREATOR",
        preferredLanguage: "en",
        createdAt: now,
      },
      {
        id: playerId,
        username: "Aiden",
        primaryRole: "PLAYER",
        preferredLanguage: "en",
        createdAt: now,
      },
    ],
    materials: [demoMaterial],
    worlds: [demoWorld],
    characters: [
      {
        id: "char_demo_aiden",
        userId: playerId,
        name: "Aiden",
        characterClass: "Scholar",
        appearance: "azure",
        level: 1,
        exp: 0,
        maxHp: 90,
        hp: 90,
        maxMana: 40,
        mana: 40,
        intelligence: 7,
        gold: 0,
        inventory: [],
        achievements: [],
      },
    ],
    progresses: [],
    battles: [],
  };
}

let memoryFallback: TempStore | null = null;

export function readStore(): TempStore {
  if (typeof window === "undefined") {
    if (!memoryFallback) memoryFallback = createInitialStore();
    return memoryFallback;
  }
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) {
      const init = createInitialStore();
      window.localStorage.setItem(STORE_KEY, JSON.stringify(init));
      return init;
    }
    const parsed = JSON.parse(raw) as TempStore;
    // If stale cache from an earlier version lacks `username`, reset cleanly
    if (
      !parsed ||
      !Array.isArray(parsed.users) ||
      parsed.users.some((u) => typeof u.username !== "string")
    ) {
      const init = createInitialStore();
      window.localStorage.setItem(STORE_KEY, JSON.stringify(init));
      return init;
    }
    return parsed;
  } catch {
    const init = createInitialStore();
    return init;
  }
}

export function writeStore(store: TempStore): void {
  if (typeof window === "undefined") {
    memoryFallback = store;
    return;
  }
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    throw new LocalStoreError(413, "Browser temporary storage is full. Please delete older materials or clear cache.");
  }
}

export function clearTemporaryStore(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORE_KEY);
  }
  memoryFallback = null;
}

function requireUser(store: TempStore): StoredUser {
  const u = store.users.find((x) => x.id === store.currentUserId);
  if (!u) throw new LocalStoreError(401, "Authentication required");
  return u;
}

function requireCharacter(store: TempStore, userId: string): StoredCharacter {
  const c = store.characters.find((x) => x.userId === userId);
  if (!c) throw new LocalStoreError(400, "Create your character first", { code: "NO_CHARACTER" });
  return c;
}

function serializeChar(c: StoredCharacter) {
  return {
    ...c,
    title: titleForLevel(c.level),
    expToNext: expToNextLevel(c.level, DEFAULT_PROGRESSION),
  };
}

function equipmentBonuses(c: StoredCharacter) {
  return c.inventory
    .filter((i) => i.equipped)
    .reduce(
      (acc, e) => ({
        attack: acc.attack + e.itemSnapshot.attackBonus,
        defense: acc.defense + e.itemSnapshot.defenseBonus,
        intelligence: acc.intelligence + e.itemSnapshot.intelligenceBonus,
      }),
      { attack: 0, defense: 0, intelligence: 0 },
    );
}

function awardAchievement(c: StoredCharacter, key: string): string[] {
  const def = DEMO_ACHIEVEMENTS.find((a) => a.key === key);
  if (!def || c.achievements.some((a) => a.key === key)) return [];
  c.achievements.push({ id: def.id, key: def.key, name: def.name, description: def.description, earnedAt: new Date().toISOString() });
  return [def.name];
}

function grantRewards(
  c: StoredCharacter,
  progress: StoredProgress,
  world: StoredWorld,
  reward: { exp: number; gold: number; itemKey?: string | null },
) {
  const lv = applyExp(c.level, c.exp, reward.exp, DEFAULT_PROGRESSION);
  const growth = lv.levelsGained;
  c.level = lv.level;
  c.exp = lv.exp;
  c.gold += reward.gold;
  c.maxHp += growth * LEVEL_UP_GROWTH.maxHp;
  c.maxMana += growth * LEVEL_UP_GROWTH.maxMana;
  c.intelligence += growth * LEVEL_UP_GROWTH.intelligence;
  if (growth > 0) {
    c.hp = c.maxHp;
    c.mana = c.maxMana;
  }
  progress.expEarned += reward.exp;

  let item: { key: string; name: string } | null = null;
  if (reward.itemKey) {
    const it = world.items.find((x) => x.key === reward.itemKey);
    if (it) {
      const existing = c.inventory.find((inv) => inv.itemSnapshot.key === it.key && inv.itemSnapshot.worldId === world.id);
      if (existing) {
        existing.quantity += 1;
      } else {
        c.inventory.push({ id: uid("inv"), itemId: it.id, quantity: 1, equipped: false, itemSnapshot: it });
      }
      item = { key: it.key, name: it.name };
    }
  }
  const achievements: string[] = [];
  if (lv.level >= 5) achievements.push(...awardAchievement(c, "level-5"));
  if (lv.level >= 10) achievements.push(...awardAchievement(c, "level-10"));
  return { exp: reward.exp, gold: reward.gold, item, levelsGained: growth, newLevel: lv.level, achievements };
}

const flagId = (rKey: string, key: string) => `${rKey}:${key}`;

function unlockedRegionKeys(world: StoredWorld, progress: StoredProgress): Set<string> {
  const unlocked = new Set<string>();
  const statusMap = new Map(progress.questAttempts.map((qa) => [qa.questId, qa.status]));
  for (const [i, region] of world.regions.entries()) {
    if (i === 0) {
      unlocked.add(region.key);
      continue;
    }
    const prev = world.regions[i - 1];
    const prevMainDone = prev.quests.filter((q) => q.type === "MAIN").every((q) => statusMap.get(q.id) === "COMPLETED");
    if (prevMainDone && unlocked.has(prev.key)) unlocked.add(region.key);
    else break;
  }
  return unlocked;
}

function objectiveDone(
  o: QuestObjective,
  regionKey: string,
  flags: ProgressFlags,
  qIndex: Map<string, string>,
): boolean {
  switch (o.kind) {
    case "TALK":
      return flags.talkedNpcs.includes(flagId(regionKey, o.npcKey));
    case "DEFEAT":
      return flags.defeated.includes(flagId(regionKey, o.enemyKey));
    case "DISCOVER":
      return flags.discovered.includes(flagId(regionKey, o.landmarkKey));
    case "ANSWER":
      return o.questionKeys.every((k) => {
        const id = qIndex.get(flagId(regionKey, k));
        return !!id && flags.answered.includes(id);
      });
  }
}

function buildGameState(world: StoredWorld, progress: StoredProgress) {
  const flags = ProgressFlagsSchema.parse(progress.flags);
  const statusMap = new Map(progress.questAttempts.map((qa) => [qa.questId, qa.status]));
  const unlocked = unlockedRegionKeys(world, progress);
  const qIndex = new Map<string, string>();
  const allQuestions = new Map<string, StoredQuestion>();
  for (const r of world.regions) {
    for (const q of r.questions) {
      qIndex.set(flagId(r.key, q.key), q.id);
      allQuestions.set(q.id, q);
    }
  }

  return {
    world: {
      id: world.id,
      name: world.name,
      subject: world.subject,
      description: world.description,
      theme: world.theme,
      audience: world.audience,
      isDemo: world.isDemo,
      generationMode: world.generationMode,
      status: world.status,
      story: { intro: world.storyIntro, goal: world.storyGoal, ending: world.storyEnding },
    },
    regions: world.regions.map((r) => ({
      id: r.id,
      key: r.key,
      order: r.order,
      name: r.name,
      description: r.description,
      topicTitle: r.topicTitle,
      terrain: r.terrain,
      unlocked: unlocked.has(r.key),
      landmarks: r.landmarks.map((l) => ({ ...l, discovered: flags.discovered.includes(flagId(r.key, l.key)) })),
      npcs: r.npcs.map((n) => ({
        ...n,
        talked: flags.talkedNpcs.includes(flagId(r.key, n.key)),
      })),
      enemies: r.enemies.map((e) => ({
        id: e.id,
        key: e.key,
        name: e.name,
        description: e.description,
        level: e.level,
        hp: e.hp,
        isBoss: e.isBoss,
        sprite: e.sprite,
        defeated: flags.defeated.includes(flagId(r.key, e.key)),
      })),
      quests: r.quests.map((q) => {
        const objectives = QuestObjectivesSchema.parse(q.objectives);
        return {
          ...q,
          status: statusMap.get(q.id) ?? "AVAILABLE",
          objectives: objectives.map((o) => ({
            ...o,
            done: objectiveDone(o, r.key, flags, qIndex),
            questions:
              o.kind === "ANSWER"
                ? o.questionKeys
                    .map((k) => qIndex.get(flagId(r.key, k)))
                    .filter((id): id is string => !!id)
                    .map((id) => ({ ...toPublicQuestion(allQuestions.get(id)!), answered: flags.answered.includes(id) }))
                : undefined,
          })),
        };
      }),
    })),
    progress: {
      id: progress.id,
      currentRegionKey: unlocked.has(progress.currentRegionKey) ? progress.currentRegionKey : world.regions[0]?.key ?? "",
      position: { x: progress.positionX, y: progress.positionY },
      completedAt: progress.completedAt,
      isNew: flags.talkedNpcs.length === 0 && progress.questAttempts.length === 0,
    },
  };
}

function summarizeWorld(store: TempStore, w: StoredWorld) {
  const owner = store.users.find((u) => u.id === w.ownerId);
  return {
    id: w.id,
    name: w.name,
    description: w.description,
    subject: w.subject,
    audience: w.audience,
    difficulty: w.difficulty,
    theme: w.theme,
    status: w.status,
    generationMode: w.generationMode,
    isDemo: w.isDemo,
    publishedAt: w.publishedAt,
    createdAt: w.createdAt,
    updatedAt: w.updatedAt,
    owner: { displayName: owner?.username ?? "Creator" },
    _count: {
      regions: w.regions.length,
      progresses: store.progresses.filter((p) => p.worldId === w.id).length,
    },
  };
}

function exportWorldToConfig(w: StoredWorld): WorldConfig {
  return WorldConfigSchema.parse({
    name: w.name,
    description: w.description,
    subject: w.subject,
    theme: w.theme,
    audience: w.audience,
    difficulty: w.difficulty,
    story: { intro: w.storyIntro, goal: w.storyGoal, ending: w.storyEnding },
    items: w.items.map((i) => ({
      key: i.key,
      name: i.name,
      description: i.description,
      type: i.type,
      attackBonus: i.attackBonus,
      defenseBonus: i.defenseBonus,
      intelligenceBonus: i.intelligenceBonus,
      healAmount: i.healAmount,
    })),
    regions: w.regions.map((r) => ({
      key: r.key,
      name: r.name,
      description: r.description,
      topicTitle: r.topicTitle,
      terrain: r.terrain,
      landmarks: r.landmarks,
      npcs: r.npcs.map((n) => ({ key: n.key, name: n.name, role: n.role, dialogue: n.dialogue, hint: n.hint })),
      questions: r.questions.map((q) => ({
        key: q.key,
        type: q.type,
        prompt: q.prompt,
        payload: q.payload,
        answer: q.answer,
        explanation: q.explanation,
        sourceExcerpt: q.sourceExcerpt,
        difficulty: q.difficulty,
        needsReview: q.needsReview,
      })),
      quests: r.quests.map((q) => ({
        key: q.key,
        type: q.type,
        title: q.title,
        description: q.description,
        learningObjective: q.learningObjective,
        giverNpcKey: q.giverNpcKey,
        objectives: q.objectives,
        rewardExp: q.rewardExp,
        rewardGold: q.rewardGold,
        rewardItemKey: q.rewardItemKey,
      })),
      enemies: r.enemies.map((e) => ({
        key: e.key,
        name: e.name,
        description: e.description,
        level: e.level,
        hp: e.hp,
        attack: e.attack,
        isBoss: e.isBoss,
        questionKeys: e.questionKeys,
        rewardExp: e.rewardExp,
        rewardGold: e.rewardGold,
        rewardItemKey: e.rewardItemKey,
        sprite: e.sprite,
      })),
    })),
  });
}

function getOrCreateProgress(store: TempStore, characterId: string, world: StoredWorld): StoredProgress {
  let p = store.progresses.find((x) => x.characterId === characterId && x.worldId === world.id);
  if (!p) {
    const now = new Date().toISOString();
    p = {
      id: uid("prog"),
      characterId,
      worldId: world.id,
      currentRegionKey: world.regions[0]?.key ?? "",
      flags: { talkedNpcs: [], discovered: [], defeated: [], answered: [] },
      positionX: 0,
      positionY: 0,
      expEarned: 0,
      timeSpentSec: 0,
      completedAt: null,
      startedAt: now,
      updatedAt: now,
      questAttempts: [],
      questionAttempts: [],
    };
    store.progresses.push(p);
  }
  return p;
}

/**
 * Handles all local-temporary state operations matching the MateriaPlay REST API paths.
 * Stateless extraction & AI generation endpoints are forwarded to the Express backend by `lib/api.ts`.
 */
export async function handleLocalApi(path: string, init: RequestInit = {}): Promise<unknown> {
  const url = new URL(path, "http://local.test");
  const pathname = url.pathname;
  const method = (init.method || "GET").toUpperCase();
  const body =
    typeof init.body === "string" && init.body.trim().startsWith("{")
      ? (JSON.parse(init.body) as Record<string, unknown>)
      : {};

  const store = readStore();

  // ---- LOCAL PROFILE (username only, stored in localStorage) ----
  if ((pathname === "/api/auth/profile" || pathname === "/api/auth/register" || pathname === "/api/auth/login") && method === "POST") {
    const username = String(body.username || body.displayName || "").trim();
    if (username.length < 2) throw new LocalStoreError(400, "Username must be at least 2 characters");
    const role: "CREATOR" | "PLAYER" = body.primaryRole === "CREATOR" ? "CREATOR" : "PLAYER";
    const lang: Language = body.preferredLanguage === "id" ? "id" : "en";

    const existingDemo = store.users.find(
      (u) => typeof u.username === "string" && u.username.toLowerCase() === username.toLowerCase(),
    );

    const user: StoredUser = existingDemo
      ? { ...existingDemo, primaryRole: role, preferredLanguage: lang }
      : {
          id: uid("prof"),
          username,
          primaryRole: role,
          preferredLanguage: lang,
          createdAt: new Date().toISOString(),
        };

    if (existingDemo) {
      Object.assign(existingDemo, user);
    } else {
      store.users.push(user);
    }
    store.currentUserId = user.id;
    writeStore(store);
    return {
      user: {
        id: user.id,
        username: user.username,
        primaryRole: user.primaryRole,
        preferredLanguage: user.preferredLanguage,
      },
    };
  }

  if (pathname === "/api/auth/logout" && method === "POST") {
    store.currentUserId = null;
    writeStore(store);
    return { ok: true };
  }

  if (pathname === "/api/auth/me" && method === "GET") {
    const user = requireUser(store);
    const char = store.characters.find((c) => c.userId === user.id);
    return {
      user: {
        id: user.id,
        username: user.username,
        primaryRole: user.primaryRole,
        preferredLanguage: user.preferredLanguage,
        createdAt: user.createdAt,
        character: char ? { id: char.id, name: char.name, level: char.level } : null,
      },
    };
  }

  if (pathname === "/api/auth/settings" && method === "PATCH") {
    const user = requireUser(store);
    if (typeof body.username === "string" && body.username.trim().length >= 2) {
      user.username = body.username.trim();
    }
    if (body.primaryRole === "CREATOR" || body.primaryRole === "PLAYER") {
      user.primaryRole = body.primaryRole;
    }
    if (body.preferredLanguage === "en" || body.preferredLanguage === "id") {
      user.preferredLanguage = body.preferredLanguage;
    }
    writeStore(store);
    const char = store.characters.find((c) => c.userId === user.id);
    return {
      user: {
        id: user.id,
        username: user.username,
        primaryRole: user.primaryRole,
        preferredLanguage: user.preferredLanguage,
        character: char ? { id: char.id, name: char.name, level: char.level } : null,
      },
    };
  }

  // ---- MATERIALS (local temporary storage) ----
  if (pathname === "/api/materials" && method === "GET") {
    const user = requireUser(store);
    const materials = store.materials
      .filter((m) => m.ownerId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((m) => ({
        id: m.id,
        title: m.title,
        sourceType: m.sourceType,
        fileName: m.fileName,
        sizeBytes: m.sizeBytes,
        charCount: m.charCount,
        status: m.status,
        analysisMode: m.analysisMode,
        isDemo: m.isDemo,
        createdAt: m.createdAt,
        _count: {
          topics: m.topics.length,
          worlds: store.worlds.filter((w) => w.materialId === m.id).length,
        },
      }));
    return { materials };
  }

  const matMatch = pathname.match(/^\/api\/materials\/([^/]+)$/);
  if (matMatch) {
    const user = requireUser(store);
    const mat = store.materials.find((m) => m.id === matMatch[1]);
    if (!mat || mat.ownerId !== user.id) throw new LocalStoreError(404, "Material not found");
    if (method === "GET") {
      return {
        material: {
          ...mat,
          preview: mat.extractedText.slice(0, 4000),
        },
      };
    }
    if (method === "DELETE") {
      store.materials = store.materials.filter((m) => m.id !== mat.id);
      writeStore(store);
      return { ok: true };
    }
  }

  // ---- WORLDS ----
  if (pathname === "/api/worlds" && method === "GET") {
    const scope = url.searchParams.get("scope") === "mine" ? "mine" : "library";
    const q = (url.searchParams.get("q") || "").trim().toLowerCase();
    if (scope === "mine") {
      const user = requireUser(store);
      return {
        worlds: store.worlds
          .filter((w) => w.ownerId === user.id)
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
          .map((w) => summarizeWorld(store, w)),
      };
    }
    return {
      worlds: store.worlds
        .filter((w) => w.status === "PUBLISHED")
        .filter((w) => !q || w.name.toLowerCase().includes(q) || w.subject.toLowerCase().includes(q))
        .map((w) => summarizeWorld(store, w)),
    };
  }

  const worldIdMatch = pathname.match(/^\/api\/worlds\/([^/]+)$/);
  if (worldIdMatch) {
    const w = store.worlds.find((x) => x.id === worldIdMatch[1]);
    if (!w) throw new LocalStoreError(404, "World not found");
    if (method === "GET") {
      const isOwner = store.currentUserId === w.ownerId;
      if (isOwner) {
        const needsReview = w.regions.reduce((a, r) => a + r.questions.filter((q) => q.needsReview).length, 0);
        const questionCount = w.regions.reduce((a, r) => a + r.questions.length, 0);
        return { world: { ...w, stats: { needsReview, questionCount } }, isOwner: true };
      }
      if (w.status !== "PUBLISHED") throw new LocalStoreError(404, "World not found");
      return { world: summarizeWorld(store, w), isOwner: false };
    }
    const user = requireUser(store);
    if (w.ownerId !== user.id) throw new LocalStoreError(403, "Forbidden");
    if (method === "PATCH") {
      Object.assign(w, body, { updatedAt: new Date().toISOString() });
      writeStore(store);
      return { world: summarizeWorld(store, w) };
    }
    if (method === "DELETE") {
      store.worlds = store.worlds.filter((x) => x.id !== w.id);
      store.progresses = store.progresses.filter((p) => p.worldId !== w.id);
      writeStore(store);
      return { ok: true };
    }
  }

  const worldActionMatch = pathname.match(/^\/api\/worlds\/([^/]+)\/(publish|unpublish|duplicate)$/);
  if (worldActionMatch && method === "POST") {
    const user = requireUser(store);
    const w = store.worlds.find((x) => x.id === worldActionMatch[1]);
    if (!w || w.ownerId !== user.id) throw new LocalStoreError(404, "World not found");
    const action = worldActionMatch[2];
    if (action === "publish") {
      const pending = w.regions.reduce((a, r) => a + r.questions.filter((q) => q.needsReview).length, 0);
      if (pending > 0 && !body.acknowledgeReview) {
        throw new LocalStoreError(
          400,
          `${pending} question(s) are flagged for review. Review them or confirm publishing anyway.`,
          { needsReview: pending },
        );
      }
      w.status = "PUBLISHED";
      w.publishedAt = new Date().toISOString();
      w.updatedAt = w.publishedAt;
      writeStore(store);
      return { world: summarizeWorld(store, w) };
    }
    if (action === "unpublish") {
      w.status = "DRAFT";
      w.updatedAt = new Date().toISOString();
      writeStore(store);
      return { world: summarizeWorld(store, w) };
    }
    if (action === "duplicate") {
      const cfg = exportWorldToConfig(w);
      const copy = buildStoredWorld(
        { ...cfg, name: `${cfg.name} (Copy)`.slice(0, 160) },
        { ownerId: user.id, materialId: w.materialId, generationMode: w.generationMode, isDemo: w.isDemo },
      );
      store.worlds.push(copy);
      writeStore(store);
      return { id: copy.id };
    }
  }

  // ---- WORLD EDITOR CHILD PATCHES ----
  const editorMatch = pathname.match(/^\/api\/worlds\/([^/]+)\/(regions|npcs|quests|questions|enemies|items)\/([^/]+)$/);
  if (editorMatch && method === "PATCH") {
    const user = requireUser(store);
    const [, worldId, entityType, entityId] = editorMatch;
    const w = store.worlds.find((x) => x.id === worldId);
    if (!w || w.ownerId !== user.id) throw new LocalStoreError(404, "World not found");
    w.updatedAt = new Date().toISOString();

    if (entityType === "items") {
      const item = w.items.find((i) => i.id === entityId);
      if (!item) throw new LocalStoreError(404, "Item not found");
      Object.assign(item, body);
      writeStore(store);
      return { item };
    }
    for (const r of w.regions) {
      if (entityType === "regions" && r.id === entityId) {
        Object.assign(r, body);
        writeStore(store);
        return { region: r };
      }
      if (entityType === "npcs") {
        const npc = r.npcs.find((n) => n.id === entityId);
        if (npc) {
          Object.assign(npc, body);
          writeStore(store);
          return { npc };
        }
      }
      if (entityType === "quests") {
        const quest = r.quests.find((q) => q.id === entityId);
        if (quest) {
          Object.assign(quest, body);
          writeStore(store);
          return { quest };
        }
      }
      if (entityType === "enemies") {
        const enemy = r.enemies.find((e) => e.id === entityId);
        if (enemy) {
          Object.assign(enemy, body);
          writeStore(store);
          return { enemy };
        }
      }
      if (entityType === "questions") {
        const q = r.questions.find((x) => x.id === entityId);
        if (q) {
          const parsed = QuestionConfigSchema.parse({ ...body, key: q.key, sourceExcerpt: body.sourceExcerpt ?? q.sourceExcerpt });
          Object.assign(q, parsed);
          writeStore(store);
          return { question: q };
        }
      }
    }
    throw new LocalStoreError(404, "Entity not found");
  }

  // ---- PLAYER PROFILE, INVENTORY, ADVENTURES, STATS ----
  if (pathname === "/api/player/character") {
    const user = requireUser(store);
    if (method === "GET") {
      const c = store.characters.find((x) => x.userId === user.id);
      if (!c) return { character: null };
      return {
        character: {
          ...serializeChar(c),
          bonuses: equipmentBonuses(c),
          inventory: c.inventory.map((inv) => ({ ...inv, item: inv.itemSnapshot })),
          achievements: c.achievements,
        },
      };
    }
    if (method === "POST") {
      if (store.characters.some((x) => x.userId === user.id)) {
        throw new LocalStoreError(409, "You already created an RPG character");
      }
      const cls = String(body.characterClass || "Scholar");
      const stats = CLASS_BASE_STATS[cls] ?? CLASS_BASE_STATS.Scholar;
      const c: StoredCharacter = {
        id: uid("char"),
        userId: user.id,
        name: String(body.name || "Adventurer").trim(),
        characterClass: cls,
        appearance: String(body.appearance || "azure"),
        level: 1,
        exp: 0,
        maxHp: stats.maxHp,
        hp: stats.maxHp,
        maxMana: stats.maxMana,
        mana: stats.maxMana,
        intelligence: stats.intelligence,
        gold: 0,
        inventory: [],
        achievements: [],
      };
      store.characters.push(c);
      writeStore(store);
      return { character: serializeChar(c) };
    }
  }

  const invMatch = pathname.match(/^\/api\/player\/inventory\/([^/]+)\/(equip|use)$/);
  if (invMatch && method === "POST") {
    const user = requireUser(store);
    const c = requireCharacter(store, user.id);
    const inv = c.inventory.find((x) => x.id === invMatch[1]);
    if (!inv) throw new LocalStoreError(404, "Inventory entry not found");
    if (invMatch[2] === "equip") {
      const next = !inv.equipped;
      if (next) {
        c.inventory.forEach((other) => {
          if (other.itemSnapshot.type === inv.itemSnapshot.type) other.equipped = false;
        });
      }
      inv.equipped = next;
      writeStore(store);
      return { equipped: next };
    }
    if (invMatch[2] === "use") {
      if (inv.itemSnapshot.type !== "CONSUMABLE") throw new LocalStoreError(400, "Item is not consumable");
      c.hp = Math.min(c.maxHp, c.hp + Math.max(10, inv.itemSnapshot.healAmount));
      c.mana = Math.min(c.maxMana, c.mana + 10);
      if (inv.quantity <= 1) {
        c.inventory = c.inventory.filter((x) => x.id !== inv.id);
      } else {
        inv.quantity -= 1;
      }
      writeStore(store);
      return { character: serializeChar(c) };
    }
  }

  if (pathname === "/api/player/adventures" && method === "GET") {
    const user = requireUser(store);
    const c = store.characters.find((x) => x.userId === user.id);
    if (!c) return { adventures: [] };
    const adventures = store.progresses
      .filter((p) => p.characterId === c.id)
      .map((p) => {
        const w = store.worlds.find((x) => x.id === p.worldId);
        if (!w) return null;
        const totalQuests = w.regions.reduce((a, r) => a + r.quests.length, 0);
        return {
          progressId: p.id,
          worldId: w.id,
          worldName: w.name,
          subject: w.subject,
          theme: w.theme,
          difficulty: w.difficulty,
          isDemo: w.isDemo,
          currentRegionKey: p.currentRegionKey,
          expEarned: p.expEarned,
          timeSpentSec: p.timeSpentSec,
          completedQuests: p.questAttempts.filter((qa) => qa.status === "COMPLETED").length,
          totalQuests,
          completedAt: p.completedAt,
          updatedAt: p.updatedAt,
        };
      })
      .filter(Boolean);
    return { adventures };
  }

  if (pathname === "/api/player/stats" && method === "GET") {
    const user = requireUser(store);
    const c = store.characters.find((x) => x.userId === user.id);
    if (!c) {
      return {
        stats: {
          worldsStarted: 0,
          worldsCompleted: 0,
          completedQuests: 0,
          totalAnswers: 0,
          correctAnswers: 0,
          accuracy: null,
          totalTimeSec: 0,
          topicMastery: [],
        },
      };
    }
    const progresses = store.progresses.filter((p) => p.characterId === c.id);
    const completedQuests = progresses.reduce(
      (a, p) => a + p.questAttempts.filter((q) => q.status === "COMPLETED").length,
      0,
    );
    const byTopic = new Map<string, { topicTitle: string; worldName: string; attempts: number; correct: number }>();
    let totalAnswers = 0;
    let correctAnswers = 0;
    for (const p of progresses) {
      const w = store.worlds.find((x) => x.id === p.worldId);
      if (!w) continue;
      for (const ans of p.questionAttempts) {
        totalAnswers++;
        if (ans.correct) correctAnswers++;
        const reg = w.regions.find((r) => r.questions.some((q) => q.id === ans.questionId));
        if (!reg) continue;
        const entry = byTopic.get(reg.id) ?? { topicTitle: reg.topicTitle, worldName: w.name, attempts: 0, correct: 0 };
        entry.attempts++;
        if (ans.correct) entry.correct++;
        byTopic.set(reg.id, entry);
      }
    }
    return {
      stats: {
        worldsStarted: progresses.length,
        worldsCompleted: progresses.filter((p) => !!p.completedAt).length,
        completedQuests,
        totalAnswers,
        correctAnswers,
        incorrectAnswers: totalAnswers - correctAnswers,
        accuracy: totalAnswers ? Math.round((correctAnswers / totalAnswers) * 100) : null,
        totalTimeSec: progresses.reduce((a, p) => a + p.timeSpentSec, 0),
        topicMastery: Array.from(byTopic.values()).map((t) => ({
          ...t,
          accuracy: Math.round((t.correct / t.attempts) * 100),
          needsReview: t.correct / t.attempts < 0.7,
        })),
      },
    };
  }

  // ---- GAMEPLAY RUNTIME ----
  if (pathname === "/api/game/start" && method === "POST") {
    const user = requireUser(store);
    const c = requireCharacter(store, user.id);
    const w = store.worlds.find((x) => x.id === body.worldId);
    if (!w) throw new LocalStoreError(404, "World not found");
    if (w.status !== "PUBLISHED" && w.ownerId !== user.id) throw new LocalStoreError(403, "World is not published");
    const progress = getOrCreateProgress(store, c.id, w);
    writeStore(store);
    return {
      sessionId: uid("sess"),
      character: serializeChar(c),
      ...buildGameState(w, progress),
    };
  }

  const gameWorldMatch = pathname.match(/^\/api\/game\/([^/]+)\/(progress|event|heartbeat|report)$/);
  if (gameWorldMatch) {
    const user = requireUser(store);
    const c = requireCharacter(store, user.id);
    const [, worldId, sub] = gameWorldMatch;
    const w = store.worlds.find((x) => x.id === worldId);
    if (!w) throw new LocalStoreError(404, "World not found");
    const progress = getOrCreateProgress(store, c.id, w);

    if (sub === "progress" && method === "GET") {
      return { character: serializeChar(c), ...buildGameState(w, progress) };
    }
    if (sub === "heartbeat" && method === "POST") {
      progress.timeSpentSec += Number(body.seconds || 20);
      progress.updatedAt = new Date().toISOString();
      writeStore(store);
      return { ok: true };
    }
    if (sub === "event" && method === "POST") {
      const currentRegion = w.regions.find((r) => r.key === progress.currentRegionKey) ?? w.regions[0];
      let rewards = null;
      if (body.type === "ENTER_REGION") {
        const unlocked = unlockedRegionKeys(w, progress);
        if (!unlocked.has(String(body.regionKey))) throw new LocalStoreError(403, "Region is locked");
        progress.currentRegionKey = String(body.regionKey);
        progress.positionX = 0;
        progress.positionY = 0;
        writeStore(store);
        return { state: buildGameState(w, progress) };
      }
      if (body.type === "POSITION") {
        progress.positionX = Number(body.x || 0);
        progress.positionY = Number(body.y || 0);
        writeStore(store);
        return { ok: true };
      }
      if (body.type === "TALK") {
        const fid = flagId(currentRegion.key, String(body.npcKey));
        if (!progress.flags.talkedNpcs.includes(fid)) progress.flags.talkedNpcs.push(fid);
      }
      if (body.type === "DISCOVER") {
        const fid = flagId(currentRegion.key, String(body.landmarkKey));
        if (!progress.flags.discovered.includes(fid)) {
          progress.flags.discovered.push(fid);
          rewards = grantRewards(c, progress, w, { exp: 15, gold: 5 });
          if (progress.flags.discovered.length >= 3) {
            rewards.achievements.push(...awardAchievement(c, "curious-explorer"));
          }
        }
      }
      progress.updatedAt = new Date().toISOString();
      writeStore(store);
      return { rewards, character: serializeChar(c), state: buildGameState(w, progress) };
    }
    if (sub === "report" && method === "GET") {
      const completedQuests = progress.questAttempts.filter((q) => q.status === "COMPLETED").length;
      const totalQuests = w.regions.reduce((a, r) => a + r.quests.length, 0);
      const correctCount = progress.questionAttempts.filter((a) => a.correct).length;
      const incorrectCount = progress.questionAttempts.length - correctCount;
      const regionMastery = w.regions.map((r) => {
        const qIds = new Set(r.questions.map((q) => q.id));
        const rAns = progress.questionAttempts.filter((a) => qIds.has(a.questionId));
        const rCorr = rAns.filter((a) => a.correct).length;
        const accuracy = rAns.length ? Math.round((rCorr / rAns.length) * 100) : null;
        return {
          regionKey: r.key,
          regionName: r.name,
          topicTitle: r.topicTitle,
          attempts: rAns.length,
          correct: rCorr,
          accuracy,
          questsCompleted: r.quests.filter((q) =>
            progress.questAttempts.some((qa) => qa.questId === q.id && qa.status === "COMPLETED"),
          ).length,
          questsTotal: r.quests.length,
          needsReview: accuracy !== null && accuracy < 70,
        };
      });
      return {
        report: {
          worldId: w.id,
          worldName: w.name,
          subject: w.subject,
          completedAt: progress.completedAt,
          timeSpentSec: progress.timeSpentSec,
          expEarned: progress.expEarned,
          completedQuests,
          totalQuests,
          correctAnswers: correctCount,
          incorrectAnswers: incorrectCount,
          accuracy: progress.questionAttempts.length
            ? Math.round((correctCount / progress.questionAttempts.length) * 100)
            : null,
          improvement: null,
          regionMastery,
          weakTopics: regionMastery.filter((m) => m.needsReview).map((m) => m.topicTitle),
        },
      };
    }
  }

  const questActionMatch = pathname.match(/^\/api\/game\/quest\/([^/]+)\/(accept|complete)$/);
  if (questActionMatch && method === "POST") {
    const user = requireUser(store);
    const c = requireCharacter(store, user.id);
    const [, questId, action] = questActionMatch;
    let foundWorld: StoredWorld | null = null;
    let foundRegion: StoredRegion | null = null;
    let foundQuest: StoredQuest | null = null;
    for (const w of store.worlds) {
      for (const r of w.regions) {
        const q = r.quests.find((x) => x.id === questId);
        if (q) {
          foundWorld = w;
          foundRegion = r;
          foundQuest = q;
        }
      }
    }
    if (!foundWorld || !foundRegion || !foundQuest) throw new LocalStoreError(404, "Quest not found");
    const progress = getOrCreateProgress(store, c.id, foundWorld);

    if (action === "accept") {
      if (!progress.questAttempts.some((qa) => qa.questId === foundQuest.id)) {
        progress.questAttempts.push({ questId: foundQuest.id, status: "ACCEPTED", completedAt: null });
      }
      writeStore(store);
      return { state: buildGameState(foundWorld, progress) };
    }
    if (action === "complete") {
      const existing = progress.questAttempts.find((qa) => qa.questId === foundQuest.id);
      if (existing?.status === "COMPLETED") throw new LocalStoreError(400, "Quest already completed");
      const qIndex = new Map<string, string>();
      for (const r of foundWorld.regions) for (const q of r.questions) qIndex.set(flagId(r.key, q.key), q.id);
      const allDone = foundQuest.objectives.every((o) => objectiveDone(o, foundRegion!.key, progress.flags, qIndex));
      if (!allDone) throw new LocalStoreError(400, "Complete all quest objectives before turning in this quest");

      if (existing) {
        existing.status = "COMPLETED";
        existing.completedAt = new Date().toISOString();
      } else {
        progress.questAttempts.push({ questId: foundQuest.id, status: "COMPLETED", completedAt: new Date().toISOString() });
      }

      const rewards = grantRewards(c, progress, foundWorld, {
        exp: foundQuest.rewardExp,
        gold: foundQuest.rewardGold,
        itemKey: foundQuest.rewardItemKey,
      });
      rewards.achievements.push(...awardAchievement(c, "first-quest"));

      const mainQuests = foundWorld.regions.flatMap((r) => r.quests.filter((q) => q.type === "MAIN"));
      const allMainDone = mainQuests.every((mq) =>
        progress.questAttempts.some((qa) => qa.questId === mq.id && qa.status === "COMPLETED"),
      );
      if (allMainDone && !progress.completedAt) {
        progress.completedAt = new Date().toISOString();
        rewards.achievements.push(...awardAchievement(c, "world-conqueror"));
      }
      writeStore(store);
      return { rewards, character: serializeChar(c), state: buildGameState(foundWorld, progress) };
    }
  }

  if (pathname === "/api/game/challenge/answer" && method === "POST") {
    const user = requireUser(store);
    const c = requireCharacter(store, user.id);
    const w = store.worlds.find((x) => x.id === body.worldId);
    if (!w) throw new LocalStoreError(404, "World not found");
    const progress = getOrCreateProgress(store, c.id, w);
    const question = w.regions.flatMap((r) => r.questions).find((q) => q.id === body.questionId);
    if (!question) throw new LocalStoreError(404, "Question not found");

    const correct = gradeAnswer(question, body.answer as PlayerAnswer);
    progress.questionAttempts.push({
      id: uid("qa"),
      questionId: question.id,
      battleId: null,
      context: "CHALLENGE",
      correct,
      createdAt: new Date().toISOString(),
    });
    let rewards = null;
    if (correct && !progress.flags.answered.includes(question.id)) {
      progress.flags.answered.push(question.id);
      rewards = grantRewards(c, progress, w, { exp: 10, gold: 3 });
    }
    writeStore(store);
    return {
      feedback: {
        correct,
        correctAnswerText: correctAnswerText(question),
        explanation: question.explanation,
        sourceExcerpt: question.sourceExcerpt,
      },
      rewards,
      character: serializeChar(c),
      state: buildGameState(w, progress),
    };
  }

  if (pathname === "/api/game/battle/start" && method === "POST") {
    const user = requireUser(store);
    const c = requireCharacter(store, user.id);
    const w = store.worlds.find((x) => x.id === body.worldId);
    if (!w) throw new LocalStoreError(404, "World not found");
    const region = w.regions.find((r) => r.enemies.some((e) => e.id === body.enemyId));
    const enemy = region?.enemies.find((e) => e.id === body.enemyId);
    if (!region || !enemy) throw new LocalStoreError(404, "Enemy not found");
    const progress = getOrCreateProgress(store, c.id, w);

    const keys = new Set(enemy.questionKeys);
    const local = region.questions.filter((q) => keys.has(q.key));
    const others = w.regions.filter((r) => r.id !== region.id).flatMap((r) => r.questions.filter((q) => keys.has(q.key)));
    const pool = [...local, ...others].sort(() => Math.random() - 0.5);
    if (!pool.length) throw new LocalStoreError(400, "No questions configured for this enemy");

    const b: StoredBattle = {
      id: uid("bat"),
      progressId: progress.id,
      worldId: w.id,
      enemyId: enemy.id,
      status: "ACTIVE",
      playerHp: Math.max(1, Math.min(c.hp, c.maxHp)),
      playerMaxHp: c.maxHp,
      enemyHp: enemy.hp,
      enemyMaxHp: enemy.hp,
      streak: 0,
      turn: 0,
      phase: 1,
      questionQueue: pool.slice(1).map((q) => q.id),
      currentQuestionId: pool[0].id,
      hintUsed: false,
      correctCount: 0,
      wrongCount: 0,
    };
    store.battles.push(b);
    writeStore(store);
    return {
      battle: { ...b, enemy },
      question: toPublicQuestion(pool[0]),
      mana: c.mana,
    };
  }

  const battleMatch = pathname.match(/^\/api\/game\/battle\/([^/]+)\/(answer|hint|flee)$/);
  if (battleMatch && method === "POST") {
    const user = requireUser(store);
    const c = requireCharacter(store, user.id);
    const [, battleId, action] = battleMatch;
    const b = store.battles.find((x) => x.id === battleId);
    if (!b) throw new LocalStoreError(404, "Battle not found");
    const w = store.worlds.find((x) => x.id === b.worldId)!;
    const progress = store.progresses.find((p) => p.id === b.progressId)!;
    const region = w.regions.find((r) => r.enemies.some((e) => e.id === b.enemyId))!;
    const enemy = region.enemies.find((e) => e.id === b.enemyId)!;
    const allQ = new Map(w.regions.flatMap((r) => r.questions.map((q) => [q.id, q] as const)));

    if (action === "hint") {
      if (b.hintUsed || !b.currentQuestionId) throw new LocalStoreError(400, "Hint unavailable");
      if (c.mana < BATTLE.hintManaCost) throw new LocalStoreError(400, "Not enough mana");
      c.mana -= BATTLE.hintManaCost;
      b.hintUsed = true;
      writeStore(store);
      return { hint: hintFor(allQ.get(b.currentQuestionId)!), mana: c.mana };
    }
    if (action === "flee") {
      b.status = "FLED";
      c.hp = b.playerHp;
      writeStore(store);
      return { status: "FLED" };
    }

    // answer
    const question = allQ.get(String(body.questionId));
    if (!question || b.currentQuestionId !== question.id) throw new LocalStoreError(400, "Invalid question");
    const bonus = equipmentBonuses(c);
    const correct = gradeAnswer(question, body.answer as PlayerAnswer);
    const diffMult = question.difficulty === "HARD" ? 1.25 : question.difficulty === "EASY" ? 0.9 : 1;
    const log: string[] = [];
    let critical = false;
    let damageDealt = 0;
    let damageTaken = 0;

    if (correct) {
      b.streak += 1;
      b.correctCount += 1;
      critical = b.streak >= BATTLE.critStreak;
      const base = BATTLE.baseDamage + (c.intelligence + bonus.intelligence) * BATTLE.intelligenceFactor + bonus.attack;
      damageDealt = Math.round(base * diffMult * (critical ? BATTLE.critMultiplier : 1));
      b.enemyHp = Math.max(0, b.enemyHp - damageDealt);
      log.push(critical ? `Critical knowledge strike! ${damageDealt} damage!` : `Correct! You deal ${damageDealt} damage.`);
    } else {
      b.streak = 0;
      b.wrongCount += 1;
      damageTaken = Math.max(1, Math.round(enemy.attack * (b.phase === 2 ? 1.3 : 1) * BATTLE.wrongAnswerDamageFactor) - bonus.defense);
      b.playerHp = Math.max(0, b.playerHp - damageTaken);
      log.push(`Not quite. ${enemy.name} strikes for ${damageTaken} damage.`);
    }

    if (enemy.isBoss && b.phase === 1 && b.enemyHp > 0 && b.enemyHp <= b.enemyMaxHp / 2) {
      b.phase = 2;
      log.push(`${enemy.name} enters its second phase!`);
    }

    b.turn += 1;
    b.hintUsed = false;
    progress.questionAttempts.push({
      id: uid("qa"),
      questionId: question.id,
      battleId: b.id,
      context: "BATTLE",
      correct,
      createdAt: new Date().toISOString(),
    });

    if (b.enemyHp <= 0) b.status = "WON";
    else if (b.playerHp <= 0 || b.turn >= BATTLE.maxTurns) b.status = "LOST";

    let queue = b.questionQueue.filter((id) => id !== question.id);
    if (!correct) queue.push(question.id);
    if (!queue.length) {
      queue = Array.from(allQ.values())
        .filter((q) => enemy.questionKeys.includes(q.key) && q.id !== question.id)
        .map((q) => q.id);
      if (!queue.length) queue = [question.id];
    }
    b.currentQuestionId = b.status === "ACTIVE" ? queue[0] : null;
    b.questionQueue = b.status === "ACTIVE" ? queue.slice(1) : queue;

    let rewards = null;
    if (b.status !== "ACTIVE") {
      const fid = flagId(region.key, enemy.key);
      const firstWin = b.status === "WON" && !progress.flags.defeated.includes(fid);
      rewards = grantRewards(c, progress, w, {
        exp: b.correctCount * BATTLE.questionExp + (firstWin ? enemy.rewardExp : 0),
        gold: firstWin ? enemy.rewardGold : 0,
        itemKey: firstWin ? enemy.rewardItemKey : null,
      });
      if (firstWin) {
        progress.flags.defeated.push(fid);
        rewards.achievements.push(...awardAchievement(c, "first-victory"));
        if (enemy.isBoss) rewards.achievements.push(...awardAchievement(c, "boss-slayer"));
        if (b.wrongCount === 0) rewards.achievements.push(...awardAchievement(c, "flawless"));
      }
      c.hp = b.status === "WON" ? Math.max(1, Math.min(c.maxHp, rewards.levelsGained ? c.maxHp : b.playerHp)) : Math.ceil(c.maxHp / 2);
    }

    writeStore(store);
    const nextQuestion = b.currentQuestionId ? toPublicQuestion(allQ.get(b.currentQuestionId)!) : null;
    const review =
      b.status === "LOST"
        ? Array.from(
            new Set(progress.questionAttempts.filter((a) => a.battleId === b.id && !a.correct).map((a) => a.questionId)),
          ).map((qid) => {
            const q = allQ.get(qid)!;
            return { prompt: q.prompt, correctAnswer: correctAnswerText(q), explanation: q.explanation, sourceExcerpt: q.sourceExcerpt };
          })
        : [];

    return {
      feedback: {
        correct,
        correctAnswerText: correctAnswerText(question),
        explanation: question.explanation,
        sourceExcerpt: question.sourceExcerpt,
      },
      critical,
      damageDealt,
      damageTaken,
      log,
      battle: { ...b, enemy },
      nextQuestion,
      rewards,
      review,
      character: serializeChar(c),
    };
  }

  // ---- CREATOR ANALYTICS ----
  if (pathname === "/api/analytics/creator/overview" && method === "GET") {
    const user = requireUser(store);
    const worlds = store.worlds.filter((w) => w.ownerId === user.id);
    const wIds = new Set(worlds.map((w) => w.id));
    const progresses = store.progresses.filter((p) => wIds.has(p.worldId));
    const allAns = progresses.flatMap((p) => p.questionAttempts);
    const corr = allAns.filter((a) => a.correct).length;
    return {
      overview: {
        totalWorlds: worlds.length,
        publishedWorlds: worlds.filter((w) => w.status === "PUBLISHED").length,
        draftWorlds: worlds.filter((w) => w.status === "DRAFT").length,
        materialsCount: store.materials.filter((m) => m.ownerId === user.id).length,
        totalPlayers: new Set(progresses.map((p) => p.characterId)).size,
        totalAnswers: allAns.length,
        averageAccuracy: allAns.length ? Math.round((corr / allAns.length) * 100) : null,
        worlds: worlds.map((w) => summarizeWorld(store, w)),
        recentActivity: progresses.slice(0, 10).map((p) => {
          const w = worlds.find((x) => x.id === p.worldId)!;
          const ch = store.characters.find((x) => x.id === p.characterId);
          return {
            id: p.id,
            worldId: w.id,
            worldName: w.name,
            playerName: ch?.name ?? "Adventurer",
            playerClass: ch?.characterClass ?? "Scholar",
            playerLevel: ch?.level ?? 1,
            questsCompleted: p.questAttempts.filter((qa) => qa.status === "COMPLETED").length,
            expEarned: p.expEarned,
            timeSpentSec: p.timeSpentSec,
            completedAt: p.completedAt,
            updatedAt: p.updatedAt,
          };
        }),
      },
    };
  }

  const analyticsWorldMatch = pathname.match(/^\/api\/analytics\/creator\/worlds\/([^/]+)$/);
  if (analyticsWorldMatch && method === "GET") {
    const user = requireUser(store);
    const w = store.worlds.find((x) => x.id === analyticsWorldMatch[1]);
    if (!w || w.ownerId !== user.id) throw new LocalStoreError(404, "World not found");
    const progresses = store.progresses.filter((p) => p.worldId === w.id);
    const answers = progresses.flatMap((p) => p.questionAttempts);
    const totalQuests = w.regions.reduce((a, r) => a + r.quests.length, 0);
    const totalCorrect = answers.filter((a) => a.correct).length;
    return {
      analytics: {
        world: { id: w.id, name: w.name, subject: w.subject, status: w.status },
        totalPlayers: progresses.length,
        completions: progresses.filter((p) => !!p.completedAt).length,
        totalAnswers: answers.length,
        overallAccuracy: answers.length ? Math.round((totalCorrect / answers.length) * 100) : null,
        averageTimeSec: progresses.length
          ? Math.round(progresses.reduce((a, p) => a + p.timeSpentSec, 0) / progresses.length)
          : 0,
        regionBreakdown: w.regions.map((r) => {
          const qIds = new Set(r.questions.map((q) => q.id));
          const rAns = answers.filter((a) => qIds.has(a.questionId));
          const rCorr = rAns.filter((a) => a.correct).length;
          return {
            regionId: r.id,
            regionName: r.name,
            topicTitle: r.topicTitle,
            attempts: rAns.length,
            correct: rCorr,
            accuracy: rAns.length ? Math.round((rCorr / rAns.length) * 100) : null,
            questCompletions: 0,
            maxPossibleCompletions: progresses.length * r.quests.length,
          };
        }),
        hardestQuestions: [],
        players: progresses.map((p) => {
          const ch = store.characters.find((x) => x.id === p.characterId);
          const pCorr = p.questionAttempts.filter((a) => a.correct).length;
          return {
            progressId: p.id,
            characterName: ch?.name ?? "Adventurer",
            characterClass: ch?.characterClass ?? "Scholar",
            level: ch?.level ?? 1,
            questsCompleted: p.questAttempts.filter((qa) => qa.status === "COMPLETED").length,
            totalQuests,
            attempts: p.questionAttempts.length,
            accuracy: p.questionAttempts.length ? Math.round((pCorr / p.questionAttempts.length) * 100) : null,
            expEarned: p.expEarned,
            timeSpentSec: p.timeSpentSec,
            completedAt: p.completedAt,
          };
        }),
      },
    };
  }

  throw new LocalStoreError(404, `Unknown local endpoint: ${method} ${pathname}`);
}

/** Saves an extracted PDF/DOCX/TXT payload into temporary browser storage. */
export function saveTemporaryMaterial(extracted: {
  title: string;
  sourceType: "PDF" | "DOCX" | "TXT" | "TEXT";
  fileName: string | null;
  mimeType: string;
  sizeBytes: number;
  extractedText: string;
  charCount: number;
}) {
  const store = readStore();
  const user = requireUser(store);
  const mat: StoredMaterial = {
    id: uid("mat"),
    ownerId: user.id,
    title: extracted.title,
    sourceType: extracted.sourceType,
    fileName: extracted.fileName,
    mimeType: extracted.mimeType,
    sizeBytes: extracted.sizeBytes,
    extractedText: extracted.extractedText,
    charCount: extracted.charCount,
    status: "EXTRACTED",
    analysis: null,
    analysisMode: null,
    isDemo: false,
    createdAt: new Date().toISOString(),
    topics: [],
  };
  store.materials.unshift(mat);
  writeStore(store);
  return {
    id: mat.id,
    title: mat.title,
    sourceType: mat.sourceType,
    fileName: mat.fileName,
    sizeBytes: mat.sizeBytes,
    charCount: mat.charCount,
    status: mat.status,
    preview: mat.extractedText.slice(0, 1200),
  };
}

export function saveMaterialAnalysis(materialId: string, analysis: MaterialAnalysis, analysisMode: string) {
  const store = readStore();
  const mat = store.materials.find((m) => m.id === materialId);
  if (!mat) throw new LocalStoreError(404, "Material not found");
  mat.status = "ANALYZED";
  mat.analysis = analysis;
  mat.analysisMode = analysisMode;
  mat.topics = analysis.topics.map((t, order) => ({
    id: uid("topic"),
    order,
    title: t.title,
    description: t.description,
    objectives: t.objectives,
    concepts: t.concepts,
    explanation: t.explanation,
    sourceExcerpt: t.sourceExcerpt,
    difficulty: t.difficulty,
  }));
  writeStore(store);
}

export function saveGeneratedWorld(
  worldConfig: WorldConfig,
  opts: { materialId: string; generationMode: string; isDemo: boolean },
) {
  const store = readStore();
  const user = requireUser(store);
  const world = buildStoredWorld(worldConfig, {
    ownerId: user.id,
    materialId: opts.materialId,
    generationMode: opts.generationMode,
    isDemo: opts.isDemo,
    status: "DRAFT",
  });
  store.worlds.push(world);
  writeStore(store);
  return world.id;
}
