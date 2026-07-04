import { mkdir, writeFile } from "node:fs/promises";
import { basename, dirname } from "node:path";
import { AppCharacterFileSchema } from "../../shared/character";
import type { ExportedCharacterResult } from "../../shared/import-export";
import type { StoredCharacterFile, StoredCharacterIndexEntry } from "../../shared/storage";
import { logger } from "../logger";
import { loadStoredCharacter } from "../storage/character-repository";
import {
  createCharacterFilename,
  STORED_CHARACTER_EXTENSION,
} from "../storage/filenames";
import type { CampaignFolderPaths, StorageResult } from "../storage/types";

export type ExportCharacterResult = StorageResult<ExportedCharacterResult>;

export const exportCharacterToFile = async (
  campaignPaths: CampaignFolderPaths,
  idOrFilename: string,
  targetFilePath: string,
): Promise<ExportCharacterResult> => {
  const characterResult = await loadStoredCharacter(campaignPaths, idOrFilename);

  if (!characterResult.ok) {
    return characterResult;
  }

  const validationResult = AppCharacterFileSchema.safeParse(characterResult.value);

  if (!validationResult.success) {
    logger.warn("Stored character is not valid for export.", {
      idOrFilename,
      issues: validationResult.error.issues,
    });

    return {
      ok: false,
      error: {
        code: "read-failed",
        message: "Stored character is not valid for export.",
      },
    };
  }

  const exportFilePath = ensureExportExtension(targetFilePath);

  try {
    await mkdir(dirname(exportFilePath), { recursive: true });
    await writeFile(
      exportFilePath,
      `${JSON.stringify(validationResult.data, null, 2)}\n`,
      "utf8",
    );

    return {
      ok: true,
      value: {
        character: createStoredCharacterIndexEntry(validationResult.data),
        filename: basename(exportFilePath),
        message: "Exported app-native character file.",
      },
    };
  } catch (error) {
    logger.error("Unable to export stored character.", {
      idOrFilename,
      targetFilePath: exportFilePath,
      error,
    });

    return {
      ok: false,
      error: {
        code: "write-failed",
        message: "Unable to export stored character.",
      },
    };
  }
};

export const createSuggestedCharacterExportFilename = (
  characterFile: StoredCharacterFile,
): string => {
  return createCharacterFilename(characterFile.character.name, characterFile.character.id);
};

const ensureExportExtension = (targetFilePath: string): string => {
  return targetFilePath.endsWith(STORED_CHARACTER_EXTENSION)
    ? targetFilePath
    : `${targetFilePath}${STORED_CHARACTER_EXTENSION}`;
};

const createStoredCharacterIndexEntry = (
  characterFile: StoredCharacterFile,
): StoredCharacterIndexEntry => {
  return {
    id: characterFile.character.id,
    name: characterFile.character.name,
    classLine: characterFile.character.summary.classLine,
    details: characterFile.character.summary.details,
    filename: createCharacterFilename(
      characterFile.character.name,
      characterFile.character.id,
    ),
    updatedAt: characterFile.character.updatedAt,
  };
};
