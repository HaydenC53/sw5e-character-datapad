import { z } from "zod";
import { SW5E_CONTENT_ENTITY_TYPES } from "./content/catalog";
import type { Sw5eContentReference } from "./content/catalog";

export const APP_CHARACTER_FILE_SCHEMA_VERSION = 1;
export const APP_CHARACTER_SCHEMA_VERSION = 1;

const nullableStringSchema = z.string().nullable().optional();
const unknownRecordSchema = z.record(z.string(), z.unknown());

export const Sw5eContentReferenceSchema = z.object({
  entityType: z.enum(SW5E_CONTENT_ENTITY_TYPES),
  datapadId: z.string().min(1),
  name: z.string().min(1),
}) satisfies z.ZodType<Sw5eContentReference>;

export const AppCatalogLinkSchema = z.object({
  name: z.string(),
  catalogReference: Sw5eContentReferenceSchema.optional(),
});

export const AppCharacterSourceSchema = z.object({
  kind: z.enum(["sw5e-online", "sw5e-datapad", "manual"]),
  characterId: nullableStringSchema,
  userId: nullableStringSchema,
  builderVersion: nullableStringSchema,
  importedAt: nullableStringSchema,
  sourceChangedAt: nullableStringSchema,
});

export const AppCharacterSummarySchema = z.object({
  classLine: z.string(),
  details: z.string(),
});

export const AppAbilityScoresSchema = z.object({
  Strength: z.number(),
  Dexterity: z.number(),
  Constitution: z.number(),
  Intelligence: z.number(),
  Wisdom: z.number(),
  Charisma: z.number(),
});

export const AppCharacterIdentitySchema = z.object({
  playerName: z.string(),
  image: z.string(),
  experiencePoints: z.number().nullable(),
  alignment: z.string(),
});

export const AppCharacterClassSchema = AppCatalogLinkSchema.extend({
  levels: z.number().int().nonnegative(),
});

export const AppCharacterBackgroundSchema = AppCatalogLinkSchema.extend({
  feat: AppCatalogLinkSchema.optional(),
  feature: AppCatalogLinkSchema.optional(),
});

export const AppCharacterEquipmentSchema = AppCatalogLinkSchema.extend({
  quantity: z.number().nullable(),
  category: z.string(),
  equipped: z.boolean().optional(),
  attuned: z.boolean().optional(),
});

export const AppCharacterPowerSchema = AppCatalogLinkSchema.extend({
  powerType: z.enum(["force", "tech", "custom", "unknown"]),
});

export const AppCharacterFeatureSchema = AppCatalogLinkSchema.extend({
  source: z.string().optional(),
});

export const AppCharacterCurrentStatsSchema = z.object({
  hitPointsLost: z.number().nullable(),
  temporaryHitPoints: z.number().nullable(),
  deathSaveSuccesses: z.number().nullable(),
  deathSaveFailures: z.number().nullable(),
  exhaustionLevel: z.number().nullable(),
  forcePointsUsed: z.number().nullable(),
  techPointsUsed: z.number().nullable(),
  conditions: z.array(AppCatalogLinkSchema),
  raw: unknownRecordSchema,
});

export const AppCharacterSchema = z.object({
  schemaVersion: z.literal(APP_CHARACTER_SCHEMA_VERSION),
  id: z.string().min(1),
  name: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
  summary: AppCharacterSummarySchema,
  source: AppCharacterSourceSchema,
  identity: AppCharacterIdentitySchema,
  abilities: AppAbilityScoresSchema,
  classes: z.array(AppCharacterClassSchema),
  species: AppCatalogLinkSchema.optional(),
  background: AppCharacterBackgroundSchema.optional(),
  characteristics: unknownRecordSchema,
  equipment: z.array(AppCharacterEquipmentSchema),
  powers: z.array(AppCharacterPowerSchema),
  features: z.array(AppCharacterFeatureSchema),
  feats: z.array(AppCharacterFeatureSchema),
  currentStats: AppCharacterCurrentStatsSchema,
  notes: unknownRecordSchema,
  extensions: unknownRecordSchema,
});

export const AppCharacterFileSchema = z.object({
  schemaVersion: z.literal(APP_CHARACTER_FILE_SCHEMA_VERSION),
  savedAt: z.string(),
  character: AppCharacterSchema,
});

export type AppCatalogLink = z.infer<typeof AppCatalogLinkSchema>;
export type AppCharacterSource = z.infer<typeof AppCharacterSourceSchema>;
export type AppCharacterSummary = z.infer<typeof AppCharacterSummarySchema>;
export type AppAbilityScores = z.infer<typeof AppAbilityScoresSchema>;
export type AppCharacterIdentity = z.infer<typeof AppCharacterIdentitySchema>;
export type AppCharacterClass = z.infer<typeof AppCharacterClassSchema>;
export type AppCharacterBackground = z.infer<typeof AppCharacterBackgroundSchema>;
export type AppCharacterEquipment = z.infer<typeof AppCharacterEquipmentSchema>;
export type AppCharacterPower = z.infer<typeof AppCharacterPowerSchema>;
export type AppCharacterFeature = z.infer<typeof AppCharacterFeatureSchema>;
export type AppCharacterCurrentStats = z.infer<typeof AppCharacterCurrentStatsSchema>;
export type AppCharacter = z.infer<typeof AppCharacterSchema>;
export type AppCharacterFile = z.infer<typeof AppCharacterFileSchema>;
