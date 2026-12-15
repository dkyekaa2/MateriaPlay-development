import { z } from "zod";
import {
  AudienceSchema,
  DifficultySchema,
  ItemTypeSchema,
  KeySchema,
  NpcRoleSchema,
  QuestTypeSchema,
  TerrainSchema,
  ThemeSchema,
} from "./enums";
import { QuestionConfigSchema } from "./question";

/**
 * WorldConfig is the single structured contract produced by the generation
 * pipeline (AI or deterministic demo). It contains *data only*; the Phaser
 * runtime interprets it with predefined mechanics. It is also used to
 * duplicate worlds (export -> rebuild).
 */

export const LandmarkSchema = z.object({
  key: KeySchema,
  name: z.string().min(1).max(120),
  description: z.string().min(1).max(600),
  fact: z.string().min(1).max(800),
});
export type Landmark = z.infer<typeof LandmarkSchema>;

export const NpcDialogueSchema = z.object({
  greeting: z.string().min(1).max(600),
  lessons: z
    .array(z.object({ text: z.string().min(1).max(900), sourceExcerpt: z.string().max(1500).default("") }))
    .min(1)
    .max(6),
  farewell: z.string().min(1).max(300),
});
export type NpcDialogue = z.infer<typeof NpcDialogueSchema>;

export const NpcConfigSchema = z.object({
  key: KeySchema,
  name: z.string().min(1).max(120),
  role: NpcRoleSchema,
  dialogue: NpcDialogueSchema,
  hint: z.string().min(1).max(600),
});

export const QuestObjectiveSchema = z.discriminatedUnion("kind", [
  z.object({ id: z.string().min(1).max(40), kind: z.literal("TALK"), npcKey: KeySchema, label: z.string().max(200) }),
  z.object({ id: z.string().min(1).max(40), kind: z.literal("DEFEAT"), enemyKey: KeySchema, label: z.string().max(200) }),
  z.object({ id: z.string().min(1).max(40), kind: z.literal("DISCOVER"), landmarkKey: KeySchema, label: z.string().max(200) }),
  z.object({
    id: z.string().min(1).max(40),
    kind: z.literal("ANSWER"),
    questionKeys: z.array(z.string().min(1).max(60)).min(1).max(5),
    label: z.string().max(200),
  }),
]);
export type QuestObjective = z.infer<typeof QuestObjectiveSchema>;
export const QuestObjectivesSchema = z.array(QuestObjectiveSchema).min(1).max(6);

export const QuestConfigSchema = z.object({
  key: KeySchema,
  type: QuestTypeSchema,
  title: z.string().min(1).max(160),
  description: z.string().min(1).max(1200),
  learningObjective: z.string().min(1).max(600),
  giverNpcKey: KeySchema.nullable().default(null),
  objectives: QuestObjectivesSchema,
  rewardExp: z.number().int().min(0).max(1000).default(50),
  rewardGold: z.number().int().min(0).max(1000).default(10),
  rewardItemKey: KeySchema.nullable().default(null),
});

export const EnemyConfigSchema = z.object({
  key: KeySchema,
  name: z.string().min(1).max(120),
  description: z.string().min(1).max(800),
  level: z.number().int().min(1).max(50).default(1),
  hp: z.number().int().min(10).max(2000).default(60),
  attack: z.number().int().min(1).max(200).default(8),
  isBoss: z.boolean().default(false),
  questionKeys: z.array(z.string().min(1).max(60)).min(1).max(20),
  rewardExp: z.number().int().min(0).max(2000).default(40),
  rewardGold: z.number().int().min(0).max(2000).default(10),
  rewardItemKey: KeySchema.nullable().default(null),
  sprite: z.enum(["slime", "bat", "golem", "wisp", "dragon"]).default("slime"),
});

export const ItemConfigSchema = z.object({
  key: KeySchema,
  name: z.string().min(1).max(120),
  description: z.string().min(1).max(500),
  type: ItemTypeSchema,
  attackBonus: z.number().int().min(0).max(20).default(0),
  defenseBonus: z.number().int().min(0).max(20).default(0),
  intelligenceBonus: z.number().int().min(0).max(10).default(0),
  healAmount: z.number().int().min(0).max(200).default(0),
});

export const RegionConfigSchema = z.object({
  key: KeySchema,
  name: z.string().min(1).max(160),
  description: z.string().min(1).max(1200),
  topicTitle: z.string().min(1).max(200),
  terrain: TerrainSchema,
  landmarks: z.array(LandmarkSchema).max(4).default([]),
  npcs: z.array(NpcConfigSchema).min(1).max(4),
  questions: z.array(QuestionConfigSchema).min(1).max(20),
  quests: z.array(QuestConfigSchema).min(1).max(6),
  enemies: z.array(EnemyConfigSchema).min(1).max(4),
});

export const WorldConfigSchema = z
  .object({
    name: z.string().min(1).max(160),
    description: z.string().min(1).max(1500),
    subject: z.string().min(1).max(160),
    theme: ThemeSchema.default("fantasy"),
    audience: AudienceSchema,
    difficulty: DifficultySchema,
    story: z.object({
      intro: z.string().min(1).max(3000),
      goal: z.string().min(1).max(1500),
      ending: z.string().min(1).max(2000),
    }),
    regions: z.array(RegionConfigSchema).min(1).max(8),
    items: z.array(ItemConfigSchema).max(30).default([]),
  })
  .superRefine((w, ctx) => {
    // Referential integrity inside the config: every key reference must resolve.
    const itemKeys = new Set(w.items.map((i) => i.key));
    const allQuestionKeys = new Set(w.regions.flatMap((r) => r.questions.map((q) => q.key)));
    const regionKeys = new Set<string>();
    w.regions.forEach((r, ri) => {
      if (regionKeys.has(r.key)) ctx.addIssue({ code: "custom", message: `Duplicate region key ${r.key}`, path: ["regions", ri, "key"] });
      regionKeys.add(r.key);
      const npcKeys = new Set(r.npcs.map((n) => n.key));
      const enemyKeys = new Set(r.enemies.map((e) => e.key));
      const landmarkKeys = new Set(r.landmarks.map((l) => l.key));
      const localQuestions = new Set(r.questions.map((q) => q.key));
      r.quests.forEach((q, qi) => {
        const path = ["regions", ri, "quests", qi];
        if (q.giverNpcKey && !npcKeys.has(q.giverNpcKey)) ctx.addIssue({ code: "custom", message: `Unknown giver ${q.giverNpcKey}`, path });
        if (q.rewardItemKey && !itemKeys.has(q.rewardItemKey)) ctx.addIssue({ code: "custom", message: `Unknown item ${q.rewardItemKey}`, path });
        q.objectives.forEach((o) => {
          const bad =
            (o.kind === "TALK" && !npcKeys.has(o.npcKey)) ||
            (o.kind === "DEFEAT" && !enemyKeys.has(o.enemyKey)) ||
            (o.kind === "DISCOVER" && !landmarkKeys.has(o.landmarkKey)) ||
            (o.kind === "ANSWER" && o.questionKeys.some((k) => !localQuestions.has(k)));
          if (bad) ctx.addIssue({ code: "custom", message: `Objective ${o.id} references a missing entity`, path });
        });
      });
      r.enemies.forEach((e, ei) => {
        if (e.questionKeys.some((k) => !allQuestionKeys.has(k)))
          ctx.addIssue({ code: "custom", message: `Enemy ${e.key} references unknown questions`, path: ["regions", ri, "enemies", ei] });
        if (e.rewardItemKey && !itemKeys.has(e.rewardItemKey))
          ctx.addIssue({ code: "custom", message: `Unknown item ${e.rewardItemKey}`, path: ["regions", ri, "enemies", ei] });
      });
    });
  });

export type WorldConfig = z.infer<typeof WorldConfigSchema>;
export type RegionConfig = z.infer<typeof RegionConfigSchema>;
export type QuestConfig = z.infer<typeof QuestConfigSchema>;
export type EnemyConfig = z.infer<typeof EnemyConfigSchema>;
export type NpcConfig = z.infer<typeof NpcConfigSchema>;
export type ItemConfig = z.infer<typeof ItemConfigSchema>;

/** Persisted progress flags (PlayerProgress.flags). */
export const ProgressFlagsSchema = z.object({
  talkedNpcs: z.array(z.string()).default([]),
  discovered: z.array(z.string()).default([]),
  defeated: z.array(z.string()).default([]),
  answered: z.array(z.string()).default([]),
});
export type ProgressFlags = z.infer<typeof ProgressFlagsSchema>;
