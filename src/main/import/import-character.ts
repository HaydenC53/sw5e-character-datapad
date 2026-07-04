import { readFile } from "node:fs/promises";
import type { ImportedCharacterResult } from "../../shared/import-export";
import type { StoredCharacterFile, StoredCharacterIndexEntry } from "../../shared/storage";
import { archiveLatestSourceImport } from "../storage/import-archive";
import { createCharacterFilename } from "../storage/filenames";
import { saveStoredCharacter } from "../storage/character-repository";
import type { CampaignFolderPaths, StorageResult } from "../storage/types";
import { detectCharacterImport } from "./detect-import";
import { normalizeSw5eOnlineCharacter } from "./normalize-sw5e";

export type ImportCharacterFromFileOptions = {
  now?: Date;
};

export type ImportCharacterResult = StorageResult<ImportedCharacterResult>;

export const importCharacterFromFile = async (
  campaignPaths: CampaignFolderPaths,
  filePath: string,
  options: ImportCharacterFromFileOptions = {},
): Promise<ImportCharacterResult> => {
  const parsedJson = await readJsonFile(filePath);

  if (!parsedJson.ok) {
    return parsedJson;
  }

  return importCharacterFromJson(campaignPaths, parsedJson.value, options);
};

export const importCharacterFromJson = async (
  campaignPaths: CampaignFolderPaths,
  value: unknown,
  options: ImportCharacterFromFileOptions = {},
): Promise<ImportCharacterResult> => {
  const detectedImport = detectCharacterImport(value);
  const importedAt = options.now ?? new Date();

  switch (detectedImport.kind) {
    case "app-character":
      return saveImportedCharacter(
        campaignPaths,
        detectedImport.characterFile,
        "app-character",
        "Saved app-native character file.",
      );

    case "sw5e-online": {
      const characterFile = normalizeSw5eOnlineCharacter(detectedImport.source, {
        now: importedAt,
      });
      const archiveResult = await archiveLatestSourceImport(campaignPaths, {
        characterName: characterFile.character.name,
        sourceCharacterId: detectedImport.source.id,
        source: detectedImport.source,
        importedAt,
      });

      if (!archiveResult.ok) {
        return archiveResult;
      }

      const savedResult = await saveImportedCharacter(
        campaignPaths,
        characterFile,
        "sw5e-online",
        "Imported SW5e online character export.",
      );

      if (!savedResult.ok) {
        return savedResult;
      }

      return {
        ok: true,
        value: {
          ...savedResult.value,
          archiveFilename: archiveResult.value.filename,
        },
      };
    }

    case "unsupported":
      return {
        ok: false,
        error: {
          code: "read-failed",
          message: detectedImport.message,
        },
      };
  }
};

const readJsonFile = async (
  filePath: string,
): Promise<StorageResult<unknown>> => {
  try {
    return {
      ok: true,
      value: JSON.parse(await readFile(filePath, "utf8")) as unknown,
    };
  } catch {
    return {
      ok: false,
      error: {
        code: "read-failed",
        message: "Selected character file could not be read as JSON.",
      },
    };
  }
};

const saveImportedCharacter = async (
  campaignPaths: CampaignFolderPaths,
  characterFile: StoredCharacterFile,
  sourceType: ImportedCharacterResult["sourceType"],
  message: string,
): Promise<ImportCharacterResult> => {
  const saveResult = await saveStoredCharacter(campaignPaths, characterFile);

  if (!saveResult.ok) {
    return saveResult;
  }

  return {
    ok: true,
    value: {
      sourceType,
      operation: sourceType === "sw5e-online" ? "imported" : "saved",
      character: createStoredCharacterIndexEntry(characterFile),
      message,
    },
  };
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
