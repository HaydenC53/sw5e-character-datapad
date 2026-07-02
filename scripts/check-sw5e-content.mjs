import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPLACEMENT_CHARACTER = "\uFFFD";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const generatedDirectory = path.join(
  projectRoot,
  "src",
  "shared",
  "content",
  "generated"
);
const manifestPath = path.join(generatedDirectory, "manifest.json");

async function checkContentCatalog() {
  const manifest = await readJsonFile(manifestPath);
  const failures = [];

  if (!Array.isArray(manifest.entityTypes)) {
    failures.push("manifest.json must contain an entityTypes array.");
  }

  const entityTypes = Array.isArray(manifest.entityTypes)
    ? manifest.entityTypes
    : [];

  for (const entityType of entityTypes) {
    const entityPath = path.join(generatedDirectory, `${entityType}.json`);
    const payload = await readJsonFile(entityPath, failures);

    if (!payload) {
      continue;
    }

    if (!Array.isArray(payload)) {
      failures.push(`${entityType}.json must contain a top-level array.`);
      continue;
    }

    const expectedCount = manifest.counts?.[entityType];

    if (payload.length !== expectedCount) {
      failures.push(
        `${entityType}.json has ${payload.length} item(s), but manifest expects ${expectedCount}.`
      );
    }

    checkDatapadIds(entityType, payload, failures);
    checkReplacementCharacters(entityType, payload, manifest, failures);
  }

  if (failures.length > 0) {
    console.error("SW5e content catalog check failed:");

    for (const failure of failures) {
      console.error(`- ${failure}`);
    }

    process.exitCode = 1;
    return;
  }

  console.log(
    `SW5e content catalog check passed for ${entityTypes.length} endpoint file(s).`
  );
}

async function readJsonFile(filePath, failures = []) {
  try {
    return JSON.parse(await readFile(filePath, "utf8"));
  } catch (error) {
    failures.push(`${path.relative(projectRoot, filePath)} could not be read as JSON.`);
    return undefined;
  }
}

function checkDatapadIds(entityType, payload, failures) {
  const seenDatapadIds = new Set();

  payload.forEach((entity, index) => {
    if (!entity || typeof entity !== "object" || Array.isArray(entity)) {
      failures.push(`${entityType}.json item ${index} must be an object.`);
      return;
    }

    if (typeof entity.datapadId !== "string" || !entity.datapadId.trim()) {
      failures.push(`${entityType}.json item ${index} is missing datapadId.`);
      return;
    }

    if (seenDatapadIds.has(entity.datapadId)) {
      failures.push(
        `${entityType}.json contains duplicate datapadId "${entity.datapadId}".`
      );
      return;
    }

    seenDatapadIds.add(entity.datapadId);
  });
}

function checkReplacementCharacters(entityType, payload, manifest, failures) {
  const replacementCharacterCount = countReplacementCharacters(payload);
  const report = manifest.replacementCharacterReports?.[entityType];

  if (replacementCharacterCount > 0) {
    failures.push(
      `${entityType}.json contains ${replacementCharacterCount} replacement character(s).`
    );
  }

  if (!report) {
    failures.push(`${entityType} is missing a replacement character report.`);
    return;
  }

  if (report.remainingOccurrences !== 0 || report.remainingStringValues !== 0) {
    failures.push(
      `${entityType} manifest report has remaining replacement character values.`
    );
  }
}

function countReplacementCharacters(value) {
  if (Array.isArray(value)) {
    return value.reduce(
      (total, item) => total + countReplacementCharacters(item),
      0
    );
  }

  if (value && typeof value === "object") {
    return Object.values(value).reduce(
      (total, item) => total + countReplacementCharacters(item),
      0
    );
  }

  if (typeof value === "string") {
    return value.split(REPLACEMENT_CHARACTER).length - 1;
  }

  return 0;
}

checkContentCatalog().catch((error) => {
  console.error("Failed to check SW5e content catalog.");
  console.error(error);
  process.exitCode = 1;
});
