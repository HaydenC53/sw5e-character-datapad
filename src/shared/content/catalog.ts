export const SW5E_API_BASE_URL = "https://sw5eapi.azurewebsites.net/api";

export const SW5E_CONTENT_SCHEMA_VERSION = 1;

export const SW5E_DATAPAD_ID_STRATEGY_VERSION = 1;

export const SW5E_CORE_CONTENT_ENTITY_TYPES = [
  "species",
  "background",
  "class",
  "archetype",
  "feature",
  "feat",
  "equipment",
  "power",
  "enhancedItem",
  "maneuvers",
  "conditions",
  "weaponProperty",
  "armorProperty",
  "fightingStyle",
  "fightingMastery",
  "lightsaberForm",
  "monster"
] as const;

export const SW5E_PROGRESSION_CONTENT_ENTITY_TYPES = [
  "ClassImprovement",
  "MulticlassImprovement",
  "SplashclassImprovement",
  "WeaponFocus",
  "WeaponSupremacy"
] as const;

export const SW5E_CONTENT_ENTITY_TYPES = [
  ...SW5E_CORE_CONTENT_ENTITY_TYPES,
  ...SW5E_PROGRESSION_CONTENT_ENTITY_TYPES
] as const;

export type Sw5eContentEntityType = (typeof SW5E_CONTENT_ENTITY_TYPES)[number];

export type Sw5eRawContentEntity = {
  datapadId: string;
  id?: number | string;
  name?: string;
  contentType?: string;
  [key: string]: unknown;
};

export type Sw5eContentReference = {
  entityType: Sw5eContentEntityType;
  datapadId: string;
  name: string;
};

export type Sw5eContentReplacementCharacterReport = {
  occurrences: number;
  stringValues: number;
  normalizedStandaloneValues: number;
  normalizedTablePlaceholders: number;
  normalizedQuoteMarks: number;
  normalizedDashSeparators: number;
  normalizedUnknownValues: number;
  remainingOccurrences: number;
  remainingStringValues: number;
};

export type Sw5eDatapadIdStrategy = {
  version: typeof SW5E_DATAPAD_ID_STRATEGY_VERSION;
  fieldName: "datapadId";
  description: string;
};

export type Sw5eContentCatalogMetadata = {
  schemaVersion: typeof SW5E_CONTENT_SCHEMA_VERSION;
  datapadIdStrategy: Sw5eDatapadIdStrategy;
  generatedAt: string;
  sourceBaseUrl: typeof SW5E_API_BASE_URL;
  entityTypes: Sw5eContentEntityType[];
  counts: Record<Sw5eContentEntityType, number>;
  replacementCharacterReports: Record<
    Sw5eContentEntityType,
    Sw5eContentReplacementCharacterReport
  >;
};

export type Sw5eContentEntityMap = Record<
  Sw5eContentEntityType,
  Sw5eRawContentEntity[]
>;

export type Sw5eContentCatalogManifest = Sw5eContentCatalogMetadata;

export type Sw5eContentCatalog = {
  metadata: Sw5eContentCatalogMetadata;
  entities: Sw5eContentEntityMap;
};
