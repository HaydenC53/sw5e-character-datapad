import { randomUUID } from "node:crypto";

export const STORED_CHARACTER_EXTENSION = ".sw5echar.json";

export const SOURCE_IMPORT_EXTENSION = ".sw5e-source.json";

export const TEMPORARY_FILE_EXTENSION = ".tmp";

export const sanitizeFilenameSegment = (segment: string): string => {
  const sanitizedSegment = segment
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9_]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");

  return sanitizedSegment || "Character";
};

export const createShortId = (): string => {
  return randomUUID().replace(/-/g, "").slice(0, 8);
};

export const createCharacterFilename = (name: string, id: string): string => {
  return `${sanitizeFilenameSegment(name)}.${sanitizeFilenameSegment(id)}${STORED_CHARACTER_EXTENSION}`;
};

export const createSourceImportFilename = (
  characterName: string,
  sourceCharacterId: string,
  now = new Date().toISOString(),
): string => {
  return [
    sanitizeFilenameSegment(characterName),
    createSourceCharacterIdSegment(sourceCharacterId),
    sanitizeTimestamp(now),
  ].join(".") + SOURCE_IMPORT_EXTENSION;
};

export const createSourceImportFilenameMatcher = (
  sourceCharacterId: string,
): RegExp => {
  const idSegment = createSourceCharacterIdSegment(sourceCharacterId);
  return new RegExp(`^[^.]+\\.${escapeRegExp(idSegment)}\\.[^.]+${escapeRegExp(SOURCE_IMPORT_EXTENSION)}$`);
};

export const createTrashedCharacterFilename = (
  filename: string,
  now = new Date().toISOString(),
): string => {
  const sanitizedTimestamp = sanitizeTimestamp(now);

  if (filename.endsWith(STORED_CHARACTER_EXTENSION)) {
    return filename.replace(
      STORED_CHARACTER_EXTENSION,
      `.${sanitizedTimestamp}.trashed${STORED_CHARACTER_EXTENSION}`,
    );
  }

  return `${sanitizeFilenameSegment(filename)}.${sanitizedTimestamp}.trashed${STORED_CHARACTER_EXTENSION}`;
};

const createSourceCharacterIdSegment = (sourceCharacterId: string): string => {
  return sanitizeFilenameSegment(sourceCharacterId).slice(0, 8);
};

const sanitizeTimestamp = (timestamp: string): string => {
  return timestamp.replace(/[^0-9A-Za-z_]+/g, "_").replace(/^_+|_+$/g, "");
};

const escapeRegExp = (value: string): string => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};
