import { randomUUID } from "node:crypto";

export const STORED_CHARACTER_EXTENSION = ".sw5echar.json";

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

export const createTrashedCharacterFilename = (
  filename: string,
  now = new Date().toISOString(),
): string => {
  const sanitizedTimestamp = now.replace(/[^0-9A-Za-z_]+/g, "_").replace(/^_+|_+$/g, "");

  if (filename.endsWith(STORED_CHARACTER_EXTENSION)) {
    return filename.replace(
      STORED_CHARACTER_EXTENSION,
      `.${sanitizedTimestamp}.trashed${STORED_CHARACTER_EXTENSION}`,
    );
  }

  return `${sanitizeFilenameSegment(filename)}.${sanitizedTimestamp}.trashed${STORED_CHARACTER_EXTENSION}`;
};
