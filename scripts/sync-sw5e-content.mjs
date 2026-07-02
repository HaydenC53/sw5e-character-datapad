import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SW5E_API_BASE_URL = "https://sw5eapi.azurewebsites.net/api";
const SW5E_CONTENT_SCHEMA_VERSION = 1;
const DATAPAD_ID_STRATEGY_VERSION = 1;

const SW5E_CORE_CONTENT_ENTITY_TYPES = [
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
];

const SW5E_PROGRESSION_CONTENT_ENTITY_TYPES = [
  "ClassImprovement",
  "MulticlassImprovement",
  "SplashclassImprovement",
  "WeaponFocus",
  "WeaponSupremacy"
];

const SW5E_CONTENT_ENTITY_TYPES = [
  ...SW5E_CORE_CONTENT_ENTITY_TYPES,
  ...SW5E_PROGRESSION_CONTENT_ENTITY_TYPES
];

const REPLACEMENT_CHARACTER = "\uFFFD";
const STANDALONE_REPLACEMENT_VALUE = "-";
const DASH_REPLACEMENT_VALUE = "-";
const QUOTE_REPLACEMENT_VALUE = "'";
const UNKNOWN_REPLACEMENT_VALUE = "i";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const outputDirectory = path.join(
  projectRoot,
  "src",
  "shared",
  "content",
  "generated"
);

const manifestPath = path.join(outputDirectory, "manifest.json");

async function fetchEntityType(entityType) {
  const url = `${SW5E_API_BASE_URL}/${entityType}`;
  console.log(`Fetching ${entityType} from ${url}`);

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      `${entityType} returned ${response.status} ${response.statusText}`
    );
  }

  const payload = await response.json();

  if (!Array.isArray(payload)) {
    throw new Error(`${entityType} returned a non-array JSON payload`);
  }

  console.log(`Fetched ${entityType}: ${payload.length} records`);
  return payload;
}

async function syncContentCatalog() {
  const counts = {};
  const replacementCharacterReports = {};

  await mkdir(outputDirectory, { recursive: true });

  for (const entityType of SW5E_CONTENT_ENTITY_TYPES) {
    const payload = await fetchEntityType(entityType);
    const replacementCharacterReport = createReplacementCharacterReport();
    const normalizedPayload = normalizeContentPayload(
      payload,
      replacementCharacterReport
    );
    const enrichedPayload = addDatapadIds(entityType, normalizedPayload);

    counts[entityType] = payload.length;
    replacementCharacterReports[entityType] = replacementCharacterReport;

    logReplacementCharacterReport(entityType, replacementCharacterReport);

    const entityOutputPath = path.join(outputDirectory, `${entityType}.json`);
    await writeJsonFile(entityOutputPath, enrichedPayload);
    console.log(`Wrote ${entityType} catalog to ${entityOutputPath}`);
  }

  const manifest = {
    schemaVersion: SW5E_CONTENT_SCHEMA_VERSION,
    datapadIdStrategy: {
      version: DATAPAD_ID_STRATEGY_VERSION,
      fieldName: "datapadId",
      description:
        "Generated as <entityType>:<normalized-name>; duplicate name slugs receive a deterministic short hash suffix."
    },
    generatedAt: new Date().toISOString(),
    sourceBaseUrl: SW5E_API_BASE_URL,
    entityTypes: SW5E_CONTENT_ENTITY_TYPES,
    counts,
    replacementCharacterReports
  };

  await writeJsonFile(manifestPath, manifest);
  console.log(`Wrote SW5e content manifest to ${manifestPath}`);
}

function addDatapadIds(entityType, payload) {
  const idCandidates = payload.map((entity, index) => {
    if (!entity || typeof entity !== "object" || Array.isArray(entity)) {
      throw new Error(
        `${entityType} item at index ${index} is not a JSON object`
      );
    }

    const baseId = createDatapadIdBase(entityType, entity, index);

    return {
      entity,
      baseId,
      duplicateSeed: createDatapadDuplicateSeed(entityType, entity, index)
    };
  });

  const baseIdCounts = new Map();

  for (const candidate of idCandidates) {
    baseIdCounts.set(
      candidate.baseId,
      (baseIdCounts.get(candidate.baseId) ?? 0) + 1
    );
  }

  const usedDatapadIds = new Set();

  return idCandidates.map((candidate) => {
    const datapadId =
      baseIdCounts.get(candidate.baseId) === 1
        ? candidate.baseId
        : `${candidate.baseId}-${createShortHash(candidate.duplicateSeed)}`;
    const uniqueDatapadId = createUniqueDatapadId(datapadId, usedDatapadIds);
    const { datapadId: _sourceDatapadId, ...sourceEntity } = candidate.entity;

    return {
      datapadId: uniqueDatapadId,
      ...sourceEntity
    };
  });
}

function createDatapadIdBase(entityType, entity, index) {
  const sourceName = getStringProperty(entity, "name");
  const fallbackValue =
    sourceName ??
    getStringProperty(entity, "rowKey") ??
    getStringProperty(entity, "partitionKey") ??
    getStringProperty(entity, "eTag") ??
    `item-${index + 1}`;

  return `${entityType}:${normalizeDatapadIdSegment(fallbackValue)}`;
}

function createDatapadDuplicateSeed(entityType, entity, index) {
  const seedFields = {
    entityType,
    index,
    name: getStringProperty(entity, "name"),
    sourceName: getStringProperty(entity, "sourceName"),
    source: getStringProperty(entity, "source"),
    contentType: getStringProperty(entity, "contentType"),
    rowKey: getStringProperty(entity, "rowKey"),
    partitionKey: getStringProperty(entity, "partitionKey"),
    eTag: getStringProperty(entity, "eTag")
  };

  return JSON.stringify(seedFields);
}

function createUniqueDatapadId(datapadId, usedDatapadIds) {
  if (!usedDatapadIds.has(datapadId)) {
    usedDatapadIds.add(datapadId);
    return datapadId;
  }

  let suffix = 2;
  let nextDatapadId = `${datapadId}-${suffix}`;

  while (usedDatapadIds.has(nextDatapadId)) {
    suffix += 1;
    nextDatapadId = `${datapadId}-${suffix}`;
  }

  usedDatapadIds.add(nextDatapadId);
  return nextDatapadId;
}

function createShortHash(value) {
  return createHash("sha1").update(value).digest("hex").slice(0, 8);
}

function getStringProperty(entity, key) {
  const value = entity[key];

  if (typeof value === "string" && value.trim()) {
    return value;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return undefined;
}

function normalizeDatapadIdSegment(value) {
  const normalizedValue = String(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalizedValue || "unnamed";
}

function createReplacementCharacterReport() {
  return {
    occurrences: 0,
    stringValues: 0,
    normalizedStandaloneValues: 0,
    normalizedTablePlaceholders: 0,
    normalizedQuoteMarks: 0,
    normalizedDashSeparators: 0,
    normalizedUnknownValues: 0,
    remainingOccurrences: 0,
    remainingStringValues: 0
  };
}

function normalizeContentPayload(value, replacementCharacterReport) {
  if (Array.isArray(value)) {
    return value.map((item) =>
      normalizeContentPayload(item, replacementCharacterReport)
    );
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        normalizeContentPayload(item, replacementCharacterReport)
      ])
    );
  }

  if (typeof value !== "string") {
    return value;
  }

  const occurrenceCount = countOccurrences(value, REPLACEMENT_CHARACTER);

  if (occurrenceCount === 0) {
    return value;
  }

  replacementCharacterReport.occurrences += occurrenceCount;
  replacementCharacterReport.stringValues += 1;

  if (value === REPLACEMENT_CHARACTER) {
    replacementCharacterReport.normalizedStandaloneValues += 1;
    return STANDALONE_REPLACEMENT_VALUE;
  }

  const normalizedValue = normalizeReplacementCharactersInString(
    value,
    replacementCharacterReport
  );
  const remainingOccurrenceCount = countOccurrences(
    normalizedValue,
    REPLACEMENT_CHARACTER
  );

  replacementCharacterReport.remainingOccurrences += remainingOccurrenceCount;

  if (remainingOccurrenceCount > 0) {
    replacementCharacterReport.remainingStringValues += 1;
  }

  return normalizedValue;
}

function countOccurrences(value, searchValue) {
  return value.split(searchValue).length - 1;
}

function normalizeReplacementCharactersInString(
  value,
  replacementCharacterReport
) {
  const characters = [...value];

  return characters
    .map((character, index) => {
      if (character !== REPLACEMENT_CHARACTER) {
        return character;
      }

      return getReplacementCharacterValue(
        characters,
        index,
        replacementCharacterReport
      );
    })
    .join("");
}

function getReplacementCharacterValue(
  characters,
  index,
  replacementCharacterReport
) {
  const previous = characters[index - 1] ?? "";
  const next = characters[index + 1] ?? "";
  const previousIsWord = isWordCharacter(previous);
  const nextIsWord = isWordCharacter(next);
  const previousIsWhitespace = /\s/.test(previous);
  const nextIsWhitespace = /\s/.test(next);
  const previousIsPunctuation = isPunctuation(previous);
  const nextIsPunctuation = isPunctuation(next);
  const nextWord = getNextWord(characters, index);

  if (previous === '"' && next === '"') {
    replacementCharacterReport.normalizedTablePlaceholders += 1;
    return DASH_REPLACEMENT_VALUE;
  }

  if (previousIsWord && nextIsWord && isApostropheSuffix(nextWord)) {
    replacementCharacterReport.normalizedQuoteMarks += 1;
    return QUOTE_REPLACEMENT_VALUE;
  }

  if (
    previousIsWhitespace &&
    nextIsWord &&
    hasMatchingLaterQuote(characters, index)
  ) {
    replacementCharacterReport.normalizedQuoteMarks += 1;
    return QUOTE_REPLACEMENT_VALUE;
  }

  if (
    (previousIsWord || previousIsPunctuation) &&
    (nextIsWhitespace || nextIsPunctuation || next === "") &&
    hasMatchingEarlierQuote(characters, index)
  ) {
    replacementCharacterReport.normalizedQuoteMarks += 1;
    return QUOTE_REPLACEMENT_VALUE;
  }

  if (
    (previousIsWord && nextIsWord) ||
    (previousIsWhitespace && nextIsWhitespace) ||
    (previousIsWord && nextIsWhitespace) ||
    (previousIsWhitespace && nextIsWord) ||
    (previousIsPunctuation && nextIsWhitespace)
  ) {
    replacementCharacterReport.normalizedDashSeparators += 1;
    return DASH_REPLACEMENT_VALUE;
  }

  replacementCharacterReport.normalizedUnknownValues += 1;
  return UNKNOWN_REPLACEMENT_VALUE;
}

function hasMatchingLaterQuote(characters, index) {
  const window = characters.slice(index + 1, index + 80);
  return window.includes(REPLACEMENT_CHARACTER);
}

function hasMatchingEarlierQuote(characters, index) {
  const window = characters.slice(Math.max(0, index - 80), index);
  return window.includes(REPLACEMENT_CHARACTER);
}

function isWordCharacter(value) {
  return /^[A-Za-z0-9]$/.test(value);
}

function isPunctuation(value) {
  return /^[.,;:!?)\]}"]$/.test(value);
}

function getNextWord(characters, index) {
  let word = "";

  for (let cursor = index + 1; cursor < characters.length; cursor += 1) {
    if (!isWordCharacter(characters[cursor])) {
      break;
    }

    word += characters[cursor];
  }

  return word;
}

function isApostropheSuffix(word) {
  return /^(s|t|re|ve|ll|d|m)$/i.test(word);
}

function logReplacementCharacterReport(entityType, report) {
  if (report.occurrences === 0) {
    return;
  }

  console.warn(
    [
      `${entityType} contains ${report.occurrences} replacement character(s)`,
      `across ${report.stringValues} string value(s).`,
      `Normalized ${report.normalizedStandaloneValues} standalone placeholder value(s).`,
      `Normalized ${report.normalizedTablePlaceholders} embedded table/list placeholder(s).`,
      `Normalized ${report.normalizedQuoteMarks} quote/apostrophe mark(s).`,
      `Normalized ${report.normalizedDashSeparators} dash separator(s).`,
      `Normalized ${report.normalizedUnknownValues} unknown value(s) to "${UNKNOWN_REPLACEMENT_VALUE}".`,
      `${report.remainingOccurrences} replacement character(s) remain embedded in prose/data.`
    ].join(" ")
  );
}

async function writeJsonFile(filePath, value) {
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

syncContentCatalog().catch((error) => {
  console.error("Failed to sync SW5e content catalog.");
  console.error(error);
  process.exitCode = 1;
});
