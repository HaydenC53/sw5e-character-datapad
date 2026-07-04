import { mkdir, readdir, rename, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { logger } from "../logger";
import {
  createSourceImportFilename,
  createSourceImportFilenameMatcher,
  SOURCE_IMPORT_EXTENSION,
  TEMPORARY_FILE_EXTENSION,
} from "./filenames";
import type { CampaignFolderPaths, StorageResult } from "./types";

export type ArchivedSourceImport = {
  filename: string;
  filePath: string;
};

export type ArchiveSourceImportInput = {
  characterName: string;
  sourceCharacterId: string;
  source: unknown;
  importedAt?: Date;
};

export type ArchiveSourceImportResult = StorageResult<ArchivedSourceImport>;

export const archiveLatestSourceImport = async (
  campaignPaths: CampaignFolderPaths,
  input: ArchiveSourceImportInput,
): Promise<ArchiveSourceImportResult> => {
  const importedAt = input.importedAt ?? new Date();
  const filename = createSourceImportFilename(
    input.characterName,
    input.sourceCharacterId,
    importedAt.toISOString(),
  );
  const filePath = join(campaignPaths.imports, filename);
  const temporaryFilePath = `${filePath}${TEMPORARY_FILE_EXTENSION}`;

  try {
    await mkdir(campaignPaths.imports, { recursive: true });
    await writeFile(temporaryFilePath, `${JSON.stringify(input.source, null, 2)}\n`, "utf8");
    await rename(temporaryFilePath, filePath);
    await removeOlderSourceImports(campaignPaths.imports, input.sourceCharacterId, filename);

    return {
      ok: true,
      value: {
        filename,
        filePath,
      },
    };
  } catch (error) {
    logger.error("Unable to archive source import.", {
      sourceCharacterId: input.sourceCharacterId,
      filename,
      error,
    });

    return {
      ok: false,
      error: {
        code: "write-failed",
        message: "Unable to archive source import.",
      },
    };
  }
};

const removeOlderSourceImports = async (
  importsPath: string,
  sourceCharacterId: string,
  latestFilename: string,
): Promise<void> => {
  const matcher = createSourceImportFilenameMatcher(sourceCharacterId);
  const filenames = await readdir(importsPath);
  const staleFilenames = filenames.filter(
    (filename) =>
      filename !== latestFilename &&
      filename.endsWith(SOURCE_IMPORT_EXTENSION) &&
      matcher.test(filename),
  );

  await Promise.all(
    staleFilenames.map((filename) => unlink(join(importsPath, filename))),
  );
};
