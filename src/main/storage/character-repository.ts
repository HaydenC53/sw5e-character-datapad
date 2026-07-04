import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { AppCharacterFileSchema } from "../../shared/character";
import { logger } from "../logger";
import {
  createCharacterFilename,
  createTrashedCharacterFilename,
  STORED_CHARACTER_EXTENSION,
  TEMPORARY_FILE_EXTENSION,
} from "./filenames";
import type {
  CampaignFolderPaths,
  CharacterIndexResult,
  StoredCharacterFile,
  StoredCharacterIndexEntry,
  StoredCharacterResult,
  TrashedCharacterResult,
} from "./types";

export const listStoredCharacters = async (
  campaignPaths: CampaignFolderPaths,
): Promise<CharacterIndexResult> => {
  try {
    const filenames = await readdir(campaignPaths.characters);
    const characterEntries = await Promise.all(
      filenames.filter(isStoredCharacterFilename).map(async (filename) => {
        const character = await readStoredCharacterFile(
          join(campaignPaths.characters, filename),
        );

        if (!character) {
          return null;
        }

        return createCharacterIndexEntry(character, filename);
      }),
    );

    return {
      ok: true,
      value: characterEntries
        .filter((entry): entry is StoredCharacterIndexEntry => entry !== null)
        .sort((left, right) => left.name.localeCompare(right.name)),
    };
  } catch (error) {
    logger.warn("Unable to list stored characters.", {
      charactersPath: campaignPaths.characters,
      error,
    });

    return {
      ok: false,
      error: {
        code: "read-failed",
        message: "Unable to list stored characters.",
      },
    };
  }
};

export const loadStoredCharacter = async (
  campaignPaths: CampaignFolderPaths,
  idOrFilename: string,
): Promise<StoredCharacterResult> => {
  const filename = await resolveStoredCharacterFilename(campaignPaths, idOrFilename);

  if (!filename) {
    return {
      ok: false,
      error: {
        code: "not-found",
        message: "Stored character could not be found.",
      },
    };
  }

  const character = await readStoredCharacterFile(join(campaignPaths.characters, filename));

  if (!character) {
    logger.warn("Stored character file could not be loaded.", {
      charactersPath: campaignPaths.characters,
      idOrFilename,
      filename,
    });

    return {
      ok: false,
      error: {
        code: "read-failed",
        message: "Unable to load stored character.",
      },
    };
  }

  return {
    ok: true,
    value: character,
  };
};

export const saveStoredCharacter = async (
  campaignPaths: CampaignFolderPaths,
  character: StoredCharacterFile,
): Promise<StoredCharacterResult> => {
  const filename = createCharacterFilename(
    character.character.name,
    character.character.id,
  );
  const filePath = join(campaignPaths.characters, filename);
  const temporaryFilePath = `${filePath}${TEMPORARY_FILE_EXTENSION}`;

  try {
    await mkdir(campaignPaths.characters, { recursive: true });
    await writeFile(temporaryFilePath, `${JSON.stringify(character, null, 2)}\n`, "utf8");
    await rename(temporaryFilePath, filePath);

    return {
      ok: true,
      value: character,
    };
  } catch (error) {
    logger.error("Unable to save stored character.", {
      characterId: character.character.id,
      filename,
      error,
    });

    return {
      ok: false,
      error: {
        code: "write-failed",
        message: "Unable to save stored character.",
      },
    };
  }
};

export const trashStoredCharacter = async (
  campaignPaths: CampaignFolderPaths,
  filename: string,
): Promise<TrashedCharacterResult> => {
  const safeFilename = basename(filename);

  if (!isStoredCharacterFilename(safeFilename)) {
    return {
      ok: false,
      error: {
        code: "not-found",
        message: "Stored character could not be found.",
      },
    };
  }

  const trashedFilename = createTrashedCharacterFilename(safeFilename);

  try {
    await mkdir(campaignPaths.trash, { recursive: true });
    await rename(
      join(campaignPaths.characters, safeFilename),
      join(campaignPaths.trash, trashedFilename),
    );

    return {
      ok: true,
      value: {
        filename: safeFilename,
        trashedFilename,
      },
    };
  } catch (error) {
    logger.error("Unable to move stored character to trash.", {
      filename: safeFilename,
      trashedFilename,
      error,
    });

    return {
      ok: false,
      error: {
        code: "write-failed",
        message: "Unable to move stored character to trash.",
      },
    };
  }
};

const resolveStoredCharacterFilename = async (
  campaignPaths: CampaignFolderPaths,
  idOrFilename: string,
): Promise<string | null> => {
  const safeIdOrFilename = basename(idOrFilename);

  if (isStoredCharacterFilename(safeIdOrFilename)) {
    return safeIdOrFilename;
  }

  const index = await listStoredCharacters(campaignPaths);

  if (!index.ok) {
    return null;
  }

  return index.value.find((entry) => entry.id === idOrFilename)?.filename ?? null;
};

const readStoredCharacterFile = async (filePath: string): Promise<StoredCharacterFile | null> => {
  try {
    const content = await readFile(filePath, "utf8");
    const parsedCharacter: unknown = JSON.parse(content);

    return isStoredCharacterFile(parsedCharacter) ? parsedCharacter : null;
  } catch (error) {
    logger.warn("Unable to read stored character file.", { filePath, error });

    return null;
  }
};

const createCharacterIndexEntry = (
  character: StoredCharacterFile,
  filename: string,
): StoredCharacterIndexEntry => {
  return {
    id: character.character.id,
    name: character.character.name,
    classLine: character.character.summary.classLine,
    details: character.character.summary.details,
    filename,
    updatedAt: character.character.updatedAt,
  };
};

const isStoredCharacterFilename = (filename: string): boolean => {
  return filename.endsWith(STORED_CHARACTER_EXTENSION);
};

const isStoredCharacterFile = (value: unknown): value is StoredCharacterFile => {
  const result = AppCharacterFileSchema.safeParse(value);

  if (!result.success) {
    logger.warn("Stored character file has an invalid shape.", {
      issues: result.error.issues,
    });
  }

  return result.success;
};
