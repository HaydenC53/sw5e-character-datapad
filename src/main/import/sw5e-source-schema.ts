import { z } from "zod";

const sw5eUnknownRecordSchema = z.record(z.string(), z.unknown());

export const Sw5eOnlineAbilityScoresSchema = z
  .object({
    Strength: z.number(),
    Dexterity: z.number(),
    Constitution: z.number(),
    Intelligence: z.number(),
    Wisdom: z.number(),
    Charisma: z.number(),
  })
  .passthrough();

export const Sw5eOnlineSpeciesSchema = z
  .object({
    name: z.string(),
  })
  .passthrough();

export const Sw5eOnlineClassSchema = z
  .object({
    name: z.string(),
    levels: z.number(),
    forcePowers: z.array(z.string()).optional(),
    techPowers: z.array(z.string()).optional(),
  })
  .passthrough();

export const Sw5eOnlineBackgroundSchema = z
  .object({
    name: z.string(),
  })
  .passthrough();

export const Sw5eOnlineEquipmentSchema = z
  .object({
    name: z.string(),
    quantity: z.union([z.number(), z.string()]).optional(),
    category: z.string().optional(),
  })
  .passthrough();

export const Sw5eOnlineCurrentStatsSchema = z
  .object({
    hitPointsLost: z.number().optional(),
    temporaryHitPoints: z.number().optional(),
    techPointsUsed: z.number().optional(),
    forcePointsUsed: z.number().optional(),
    deathSaves: z.unknown().optional(),
    conditions: z.array(z.unknown()).optional(),
    exhaustion: z.unknown().optional(),
  })
  .passthrough();

export const Sw5eOnlineCharacterSourceSchema = z
  .object({
    name: z.string(),
    id: z.string(),
    userId: z.string(),
    builderVersion: z.string(),
    image: z.string().optional(),
    user: z.string().optional(),
    experiencePoints: z.number().optional(),
    species: Sw5eOnlineSpeciesSchema,
    classes: z.array(Sw5eOnlineClassSchema).min(1),
    baseAbilityScores: Sw5eOnlineAbilityScoresSchema,
    background: Sw5eOnlineBackgroundSchema.optional(),
    characteristics: sw5eUnknownRecordSchema.optional(),
    credits: z.number().optional(),
    equipment: z.array(Sw5eOnlineEquipmentSchema).optional(),
    currentStats: Sw5eOnlineCurrentStatsSchema,
    customFeatures: z.array(z.unknown()).optional(),
    customFeats: z.array(z.unknown()).optional(),
    customTechPowers: z.array(z.unknown()).optional(),
    customForcePowers: z.array(z.unknown()).optional(),
    customEquipment: z.array(z.unknown()).optional(),
    settings: sw5eUnknownRecordSchema.optional(),
    notes: z.unknown().optional(),
    createdAt: z.number().optional(),
    changedAt: z.number().optional(),
    localId: z.string().optional(),
  })
  .passthrough();

export type Sw5eOnlineCharacterSource = z.infer<
  typeof Sw5eOnlineCharacterSourceSchema
>;
