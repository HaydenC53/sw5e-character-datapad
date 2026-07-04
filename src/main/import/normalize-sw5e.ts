import type {
  AppCatalogLink,
  AppCharacter,
  AppCharacterBackground,
  AppCharacterClass,
  AppCharacterCurrentStats,
  AppCharacterEquipment,
  AppCharacterFeature,
  AppCharacterFile,
  AppCharacterPower,
} from "../../shared/character";
import {
  APP_CHARACTER_FILE_SCHEMA_VERSION,
  APP_CHARACTER_SCHEMA_VERSION,
  AppCharacterFileSchema,
} from "../../shared/character";
import type { Sw5eContentEntityType } from "../../shared/content/catalog";
import { resolveContentReferenceByName } from "../../shared/content/content-index";
import type { Sw5eOnlineCharacterSource } from "./sw5e-source-schema";

export type NormalizeSw5eOnlineCharacterOptions = {
  now?: Date;
};

export function normalizeSw5eOnlineCharacter(
  source: Sw5eOnlineCharacterSource,
  options: NormalizeSw5eOnlineCharacterOptions = {},
): AppCharacterFile {
  const now = options.now ?? new Date();
  const nowIso = now.toISOString();
  const classLine = createClassLine(source.classes);
  const species = createCatalogLink("species", source.species.name);
  const background = source.background
    ? createBackground(source.background)
    : undefined;
  const character: AppCharacter = {
    schemaVersion: APP_CHARACTER_SCHEMA_VERSION,
    id: createAppCharacterId(source),
    name: source.name,
    createdAt: toIsoDate(source.createdAt) ?? nowIso,
    updatedAt: toIsoDate(source.changedAt) ?? nowIso,
    summary: {
      classLine,
      details: createDetailsLine(species, background),
    },
    source: {
      kind: "sw5e-online",
      characterId: source.id,
      userId: source.userId,
      builderVersion: source.builderVersion,
      importedAt: nowIso,
      sourceChangedAt: toIsoDate(source.changedAt),
    },
    identity: {
      playerName: source.user ?? "",
      image: source.image ?? "",
      experiencePoints: source.experiencePoints ?? null,
      alignment: getStringRecordValue(source.characteristics, "alignment"),
    },
    abilities: source.baseAbilityScores,
    classes: source.classes.map(createClass),
    species,
    background,
    characteristics: source.characteristics ?? {},
    equipment: (source.equipment ?? []).map(createEquipment),
    powers: createPowers(source),
    features: createFeatures(source.customFeatures, "Custom Feature"),
    feats: [
      ...(background?.feat ? [toFeatureLink(background.feat, "Background Feat")] : []),
      ...createFeatures(source.customFeats, "Custom Feat"),
    ],
    currentStats: createCurrentStats(source.currentStats),
    notes: createNotes(source.notes),
    extensions: createExtensions(source),
  };
  const file: AppCharacterFile = {
    schemaVersion: APP_CHARACTER_FILE_SCHEMA_VERSION,
    savedAt: nowIso,
    character,
  };

  return AppCharacterFileSchema.parse(file);
}

function createAppCharacterId(source: Sw5eOnlineCharacterSource): string {
  return `sw5e-online:${source.id}`;
}

function createClassLine(classes: Sw5eOnlineCharacterSource["classes"]): string {
  return classes
    .map((characterClass) => `${characterClass.name} ${characterClass.levels}`)
    .join(" / ");
}

function createDetailsLine(
  species: AppCatalogLink | undefined,
  background: AppCharacterBackground | undefined,
): string {
  return [species?.name, background?.name].filter(Boolean).join(" / ");
}

function createClass(sourceClass: Sw5eOnlineCharacterSource["classes"][number]): AppCharacterClass {
  return {
    ...createCatalogLink("class", sourceClass.name),
    levels: sourceClass.levels,
  };
}

function createBackground(
  background: NonNullable<Sw5eOnlineCharacterSource["background"]>,
): AppCharacterBackground {
  const featName = getNestedName(background.feat);
  const featureName = typeof background.feature === "string" ? background.feature : "";

  return {
    ...createCatalogLink("background", background.name),
    feat: featName ? createCatalogLink("feat", featName) : undefined,
    feature: featureName ? createCatalogLink("feature", featureName) : undefined,
  };
}

function createEquipment(
  equipment: NonNullable<Sw5eOnlineCharacterSource["equipment"]>[number],
): AppCharacterEquipment {
  const entityType = equipment.category === "EnhancedItem" ? "enhancedItem" : "equipment";

  return {
    ...createCatalogLink(entityType, equipment.name),
    quantity: getOptionalNumber(equipment.quantity),
    category: equipment.category ?? "Equipment",
    equipped: getOptionalBoolean(equipment.equipped),
    attuned: getOptionalBoolean(equipment.attuned),
  };
}

function createPowers(source: Sw5eOnlineCharacterSource): AppCharacterPower[] {
  return [
    ...source.classes.flatMap((characterClass) => [
      ...(characterClass.forcePowers ?? []).map((powerName) =>
        createPower(powerName, "force"),
      ),
      ...(characterClass.techPowers ?? []).map((powerName) =>
        createPower(powerName, "tech"),
      ),
    ]),
    ...(source.customForcePowers ?? []).map((power) =>
      createPower(getUnknownName(power), "force"),
    ),
    ...(source.customTechPowers ?? []).map((power) =>
      createPower(getUnknownName(power), "tech"),
    ),
  ].filter((power) => power.name);
}

function createPower(
  name: string,
  powerType: AppCharacterPower["powerType"],
): AppCharacterPower {
  return {
    ...createCatalogLink("power", name),
    powerType,
  };
}

function createFeatures(
  values: unknown[] | undefined,
  source: string,
): AppCharacterFeature[] {
  return (values ?? [])
    .map((value) => toFeatureLink(createCatalogLink("feature", getUnknownName(value)), source))
    .filter((feature) => feature.name);
}

function toFeatureLink(link: AppCatalogLink, source: string): AppCharacterFeature {
  return {
    ...link,
    source,
  };
}

function createCurrentStats(
  currentStats: Sw5eOnlineCharacterSource["currentStats"],
): AppCharacterCurrentStats {
  const deathSaves = getRecordValue(currentStats, "deathSaves");

  return {
    hitPointsLost: getNumberRecordValue(currentStats, "hitPointsLost"),
    temporaryHitPoints: getNumberRecordValue(currentStats, "temporaryHitPoints"),
    deathSaveSuccesses: getNumberRecordValue(deathSaves, "successes"),
    deathSaveFailures: getNumberRecordValue(deathSaves, "failures"),
    exhaustionLevel: getNumberRecordValue(currentStats, "exhaustion"),
    forcePointsUsed: getNumberRecordValue(currentStats, "forcePointsUsed"),
    techPointsUsed: getNumberRecordValue(currentStats, "techPointsUsed"),
    conditions: (currentStats.conditions ?? [])
      .map((condition) => createCatalogLink("conditions", getUnknownName(condition)))
      .filter((condition) => condition.name),
    raw: { ...currentStats },
  };
}

function createNotes(notes: unknown): Record<string, unknown> {
  if (notes && typeof notes === "object" && !Array.isArray(notes)) {
    return notes as Record<string, unknown>;
  }

  return {
    text: typeof notes === "string" ? notes : "",
  };
}

function createExtensions(source: Sw5eOnlineCharacterSource): Record<string, unknown> {
  return {
    credits: source.credits ?? 0,
    localId: source.localId,
    settings: source.settings ?? {},
    tweaks: getRecordValue(source, "tweaks") ?? {},
    customProficiencies: getRecordArrayValue(source, "customProficiencies"),
    customLanguages: getRecordArrayValue(source, "customLanguages"),
    customEquipment: source.customEquipment ?? [],
  };
}

function createCatalogLink(
  entityType: Sw5eContentEntityType,
  name: string,
): AppCatalogLink {
  const normalizedName = name.trim();
  const catalogReference = normalizedName
    ? resolveContentReferenceByName(entityType, normalizedName)
    : undefined;

  return {
    name: normalizedName,
    catalogReference,
  };
}

function toIsoDate(value: number | string | undefined): string | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return new Date(value).toISOString();
  }

  if (typeof value === "string" && value.trim()) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
  }

  return undefined;
}

function getStringRecordValue(
  value: Record<string, unknown> | undefined,
  key: string,
): string {
  const recordValue = value?.[key];
  return typeof recordValue === "string" ? recordValue : "";
}

function getNumberRecordValue(value: unknown, key: string): number | null {
  const record = getRecordValue(value);
  const recordValue = record?.[key];
  return typeof recordValue === "number" && Number.isFinite(recordValue)
    ? recordValue
    : null;
}

function getRecordValue(value: unknown, key?: string): Record<string, unknown> | undefined {
  const recordValue =
    key && value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)[key]
      : value;

  return recordValue && typeof recordValue === "object" && !Array.isArray(recordValue)
    ? (recordValue as Record<string, unknown>)
    : undefined;
}

function getRecordArrayValue(value: unknown, key: string): unknown[] {
  const recordValue = getRecordValue(value)?.[key];
  return Array.isArray(recordValue) ? recordValue : [];
}

function getNestedName(value: unknown): string {
  if (!value) {
    return "";
  }

  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "object" && !Array.isArray(value)) {
    const name = (value as Record<string, unknown>).name;
    return typeof name === "string" ? name : "";
  }

  return "";
}

function getUnknownName(value: unknown): string {
  return getNestedName(value);
}

function getOptionalBoolean(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

function getOptionalNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim()) {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? numericValue : null;
  }

  return null;
}
