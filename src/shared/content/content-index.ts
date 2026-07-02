import type {
  Sw5eContentCatalogManifest,
  Sw5eContentEntityMap,
  Sw5eContentEntityType,
  Sw5eContentReference,
  Sw5eRawContentEntity
} from "./catalog";
import { normalizeContentLookupKey } from "./slugs";

import archetypeJson from "./generated/archetype.json";
import armorPropertyJson from "./generated/armorProperty.json";
import backgroundJson from "./generated/background.json";
import classJson from "./generated/class.json";
import classImprovementJson from "./generated/ClassImprovement.json";
import conditionsJson from "./generated/conditions.json";
import enhancedItemJson from "./generated/enhancedItem.json";
import equipmentJson from "./generated/equipment.json";
import featJson from "./generated/feat.json";
import featureJson from "./generated/feature.json";
import fightingMasteryJson from "./generated/fightingMastery.json";
import fightingStyleJson from "./generated/fightingStyle.json";
import lightsaberFormJson from "./generated/lightsaberForm.json";
import maneuversJson from "./generated/maneuvers.json";
import manifestJson from "./generated/manifest.json";
import monsterJson from "./generated/monster.json";
import multiclassImprovementJson from "./generated/MulticlassImprovement.json";
import powerJson from "./generated/power.json";
import speciesJson from "./generated/species.json";
import splashclassImprovementJson from "./generated/SplashclassImprovement.json";
import weaponFocusJson from "./generated/WeaponFocus.json";
import weaponPropertyJson from "./generated/weaponProperty.json";
import weaponSupremacyJson from "./generated/WeaponSupremacy.json";

type ContentEntityIndex = {
  byDatapadId: Map<string, Sw5eRawContentEntity>;
  bySlug: Map<string, Sw5eRawContentEntity>;
};

const contentManifest =
  manifestJson as unknown as Sw5eContentCatalogManifest;

const contentEntities = {
  species: speciesJson,
  background: backgroundJson,
  class: classJson,
  archetype: archetypeJson,
  feature: featureJson,
  feat: featJson,
  equipment: equipmentJson,
  power: powerJson,
  enhancedItem: enhancedItemJson,
  maneuvers: maneuversJson,
  conditions: conditionsJson,
  weaponProperty: weaponPropertyJson,
  armorProperty: armorPropertyJson,
  fightingStyle: fightingStyleJson,
  fightingMastery: fightingMasteryJson,
  lightsaberForm: lightsaberFormJson,
  monster: monsterJson,
  ClassImprovement: classImprovementJson,
  MulticlassImprovement: multiclassImprovementJson,
  SplashclassImprovement: splashclassImprovementJson,
  WeaponFocus: weaponFocusJson,
  WeaponSupremacy: weaponSupremacyJson
} as unknown as Sw5eContentEntityMap;

const contentIndexes = new Map<Sw5eContentEntityType, ContentEntityIndex>();

export function getContentManifest(): Sw5eContentCatalogManifest {
  return contentManifest;
}

export function getContentEntities(
  entityType: Sw5eContentEntityType
): Sw5eRawContentEntity[] {
  return contentEntities[entityType];
}

export function findContentByDatapadId(
  entityType: Sw5eContentEntityType,
  datapadId: string
): Sw5eRawContentEntity | undefined {
  return getContentIndex(entityType).byDatapadId.get(datapadId.trim());
}

export function resolveContentReferenceByDatapadId(
  entityType: Sw5eContentEntityType,
  datapadId: string
): Sw5eContentReference | undefined {
  const entity = findContentByDatapadId(entityType, datapadId);
  return entity ? toContentReference(entityType, entity) : undefined;
}

export function findContentByName(
  entityType: Sw5eContentEntityType,
  name: string
): Sw5eRawContentEntity | undefined {
  return findContentBySlug(entityType, normalizeContentLookupKey(name));
}

export function resolveContentReferenceByName(
  entityType: Sw5eContentEntityType,
  name: string
): Sw5eContentReference | undefined {
  const entity = findContentByName(entityType, name);
  return entity ? toContentReference(entityType, entity) : undefined;
}

export function findContentBySlug(
  entityType: Sw5eContentEntityType,
  slug: string
): Sw5eRawContentEntity | undefined {
  return getContentIndex(entityType).bySlug.get(normalizeContentLookupKey(slug));
}

export function getContentSlug(entity: Sw5eRawContentEntity): string {
  return normalizeContentLookupKey(entity.name ?? entity.datapadId);
}

export function toContentReference(
  entityType: Sw5eContentEntityType,
  entity: Sw5eRawContentEntity
): Sw5eContentReference {
  return {
    entityType,
    datapadId: entity.datapadId,
    name: entity.name ?? entity.datapadId
  };
}

function getContentIndex(entityType: Sw5eContentEntityType): ContentEntityIndex {
  const existingIndex = contentIndexes.get(entityType);

  if (existingIndex) {
    return existingIndex;
  }

  const nextIndex = buildContentIndex(entityType);
  contentIndexes.set(entityType, nextIndex);
  return nextIndex;
}

function buildContentIndex(entityType: Sw5eContentEntityType): ContentEntityIndex {
  const byDatapadId = new Map<string, Sw5eRawContentEntity>();
  const bySlug = new Map<string, Sw5eRawContentEntity>();

  for (const entity of getContentEntities(entityType)) {
    byDatapadId.set(entity.datapadId, entity);
    setFirstMatch(bySlug, getContentSlug(entity), entity);
  }

  return {
    byDatapadId,
    bySlug
  };
}

function setFirstMatch(
  index: Map<string, Sw5eRawContentEntity>,
  key: string,
  entity: Sw5eRawContentEntity
) {
  if (!key || index.has(key)) {
    return;
  }

  index.set(key, entity);
}
