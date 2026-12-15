import { z } from "zod";

/** Enumerations shared by frontend, backend and the AI pipeline. */
export const AudienceSchema = z.enum(["CHILDREN", "TEENAGERS", "UNIVERSITY", "ADULTS"]);
export const DifficultySchema = z.enum(["EASY", "MEDIUM", "HARD"]);
export const QuestTypeSchema = z.enum(["MAIN", "SIDE", "EXPLORATION", "CHALLENGE"]);
export const NpcRoleSchema = z.enum(["GUIDE", "TEACHER", "RESEARCHER", "MERCHANT", "VILLAGER"]);
export const ItemTypeSchema = z.enum(["WEAPON", "ARMOR", "ACCESSORY", "CONSUMABLE", "COLLECTIBLE"]);
export const TerrainSchema = z.enum(["meadow", "forest", "desert", "cave", "snow", "volcano", "castle"]);
export const ThemeSchema = z.enum(["fantasy", "scifi", "nature", "mystery"]);
export const QuestionTypeSchema = z.enum([
  "MULTIPLE_CHOICE",
  "TRUE_FALSE",
  "FILL_BLANK",
  "ORDERING",
  "MATCHING",
  "SCENARIO",
]);

export type Audience = z.infer<typeof AudienceSchema>;
export type Difficulty = z.infer<typeof DifficultySchema>;
export type QuestType = z.infer<typeof QuestTypeSchema>;
export type QuestionType = z.infer<typeof QuestionTypeSchema>;
export type Terrain = z.infer<typeof TerrainSchema>;
export type Theme = z.infer<typeof ThemeSchema>;
export type ItemType = z.infer<typeof ItemTypeSchema>;

/** Keys are short slugs used to reference entities inside a world config. */
export const KeySchema = z
  .string()
  .min(1)
  .max(60)
  .regex(/^[a-z0-9][a-z0-9_-]*$/, "Keys must be lowercase slugs");
