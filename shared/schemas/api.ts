import { z } from "zod";
import { AudienceSchema, DifficultySchema, QuestTypeSchema, TerrainSchema, ItemTypeSchema, NpcRoleSchema } from "./enums";
import { NpcDialogueSchema, LandmarkSchema, QuestObjectivesSchema } from "./world";

/** Request body schemas for the REST API. */
export const LanguageSchema = z.enum(["en", "id"]);
export type Language = z.infer<typeof LanguageSchema>;

export const ProfileSchema = z.object({
  username: z.string().trim().min(2, "Username must be at least 2 characters").max(40),
  primaryRole: z.enum(["CREATOR", "PLAYER"]).default("PLAYER"),
  preferredLanguage: LanguageSchema.optional(),
});

export const UpdateUserSettingsSchema = z.object({
  username: z.string().trim().min(2).max(40).optional(),
  primaryRole: z.enum(["CREATOR", "PLAYER"]).optional(),
  preferredLanguage: LanguageSchema.optional(),
});

export const TextMaterialSchema = z.object({
  title: z.string().trim().min(2).max(200),
  text: z.string().trim().min(200, "Please provide at least 200 characters of material").max(200_000),
});

export const CHARACTER_CLASSES = ["Scholar", "Warrior", "Mage", "Ranger"] as const;
export const APPEARANCES = ["azure", "crimson", "emerald", "amber"] as const;

export const CreateCharacterSchema = z.object({
  name: z.string().trim().min(2).max(40),
  characterClass: z.enum(CHARACTER_CLASSES),
  appearance: z.enum(APPEARANCES),
});

export const UpdateWorldSchema = z.object({
  name: z.string().min(1).max(160).optional(),
  description: z.string().min(1).max(1500).optional(),
  storyIntro: z.string().min(1).max(3000).optional(),
  storyGoal: z.string().min(1).max(1500).optional(),
  storyEnding: z.string().min(1).max(2000).optional(),
  audience: AudienceSchema.optional(),
  difficulty: DifficultySchema.optional(),
});

export const UpdateRegionSchema = z.object({
  name: z.string().min(1).max(160).optional(),
  description: z.string().min(1).max(1200).optional(),
  terrain: TerrainSchema.optional(),
  landmarks: z.array(LandmarkSchema).max(4).optional(),
});

export const UpdateNpcSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  role: NpcRoleSchema.optional(),
  dialogue: NpcDialogueSchema.optional(),
  hint: z.string().min(1).max(600).optional(),
});

export const UpdateQuestSchema = z.object({
  title: z.string().min(1).max(160).optional(),
  description: z.string().min(1).max(1200).optional(),
  learningObjective: z.string().min(1).max(600).optional(),
  type: QuestTypeSchema.optional(),
  objectives: QuestObjectivesSchema.optional(),
  rewardExp: z.number().int().min(0).max(1000).optional(),
  rewardGold: z.number().int().min(0).max(1000).optional(),
});

export const UpdateEnemySchema = z.object({
  name: z.string().min(1).max(120).optional(),
  description: z.string().min(1).max(800).optional(),
  level: z.number().int().min(1).max(50).optional(),
  hp: z.number().int().min(10).max(2000).optional(),
  attack: z.number().int().min(1).max(200).optional(),
  rewardExp: z.number().int().min(0).max(2000).optional(),
  rewardGold: z.number().int().min(0).max(2000).optional(),
});

export const UpdateItemSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  description: z.string().min(1).max(500).optional(),
  type: ItemTypeSchema.optional(),
  attackBonus: z.number().int().min(0).max(20).optional(),
  defenseBonus: z.number().int().min(0).max(20).optional(),
  intelligenceBonus: z.number().int().min(0).max(10).optional(),
  healAmount: z.number().int().min(0).max(200).optional(),
});

/** Question edits are re-validated as a whole QuestionConfig on the server. */
export const UpdateQuestionSchema = z.object({
  type: z.string(),
  prompt: z.string(),
  payload: z.unknown(),
  answer: z.unknown(),
  explanation: z.string(),
  sourceExcerpt: z.string().optional(),
  difficulty: DifficultySchema,
  needsReview: z.boolean(),
});

export const GameEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("TALK"), npcKey: z.string().max(60) }),
  z.object({ type: z.literal("DISCOVER"), landmarkKey: z.string().max(60) }),
  z.object({ type: z.literal("ENTER_REGION"), regionKey: z.string().max(60) }),
  z.object({ type: z.literal("POSITION"), x: z.number().int().min(0).max(10000), y: z.number().int().min(0).max(10000) }),
]);
export type GameEvent = z.infer<typeof GameEventSchema>;
