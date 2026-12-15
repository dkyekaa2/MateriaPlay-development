import type { AnswerFeedback, PlayerAnswer, PublicQuestion } from "@/shared/schemas/question";

export interface RuntimeCharacter {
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
}

export interface RuntimeLandmark {
  key: string;
  name: string;
  description: string;
  fact: string;
  discovered: boolean;
}

export interface RuntimeNpc {
  id: string;
  key: string;
  name: string;
  role: string;
  dialogue: {
    greeting: string;
    lessons: Array<{ text: string; sourceExcerpt: string }>;
    farewell: string;
  };
  hint: string;
  talked: boolean;
}

export interface RuntimeEnemy {
  id: string;
  key: string;
  name: string;
  description: string;
  level: number;
  hp: number;
  isBoss: boolean;
  sprite: "slime" | "bat" | "golem" | "wisp" | "dragon";
  defeated: boolean;
}

export interface RuntimeQuestObjective {
  id: string;
  kind: "TALK" | "DEFEAT" | "DISCOVER" | "ANSWER";
  label: string;
  done: boolean;
  npcKey?: string;
  enemyKey?: string;
  landmarkKey?: string;
  questionKeys?: string[];
  questions?: Array<PublicQuestion & { answered: boolean }>;
}

export interface RuntimeQuest {
  id: string;
  key: string;
  type: "MAIN" | "SIDE" | "EXPLORATION" | "CHALLENGE";
  title: string;
  description: string;
  learningObjective: string;
  giverNpcKey: string | null;
  rewardExp: number;
  rewardGold: number;
  rewardItemKey: string | null;
  status: "AVAILABLE" | "ACCEPTED" | "COMPLETED";
  objectives: RuntimeQuestObjective[];
}

export interface RuntimeRegion {
  id: string;
  key: string;
  order: number;
  name: string;
  description: string;
  topicTitle: string;
  terrain: string;
  unlocked: boolean;
  landmarks: RuntimeLandmark[];
  npcs: RuntimeNpc[];
  enemies: RuntimeEnemy[];
  quests: RuntimeQuest[];
}

export interface RuntimeWorld {
  id: string;
  name: string;
  subject: string;
  description: string;
  theme: string;
  audience: string;
  isDemo: boolean;
  generationMode: string;
  status: string;
  story: { intro: string; goal: string; ending: string };
}

export interface RuntimeState {
  world: RuntimeWorld;
  regions: RuntimeRegion[];
  progress: {
    id: string;
    currentRegionKey: string;
    position: { x: number; y: number };
    completedAt: string | null;
    isNew: boolean;
  };
}

export interface RewardSummary {
  exp: number;
  gold: number;
  item: { key: string; name: string } | null;
  levelsGained: number;
  newLevel: number;
  achievements: string[];
}

export interface RuntimeBattle {
  id: string;
  status: "ACTIVE" | "WON" | "LOST" | "FLED";
  playerHp: number;
  playerMaxHp: number;
  enemyHp: number;
  enemyMaxHp: number;
  streak: number;
  turn: number;
  phase: number;
  hintUsed: boolean;
  correctCount: number;
  wrongCount: number;
  enemy: {
    id: string;
    key: string;
    name: string;
    description: string;
    level: number;
    isBoss: boolean;
    sprite: "slime" | "bat" | "golem" | "wisp" | "dragon";
  };
}

export interface BattleAnswerResponse {
  feedback: AnswerFeedback;
  critical: boolean;
  damageDealt: number;
  damageTaken: number;
  log: string[];
  battle: RuntimeBattle;
  nextQuestion: PublicQuestion | null;
  rewards: RewardSummary | null;
  review: Array<{ prompt: string; correctAnswer: string; explanation: string; sourceExcerpt: string }>;
  character: RuntimeCharacter;
}

export type { PublicQuestion, PlayerAnswer, AnswerFeedback };
