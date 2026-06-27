import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { logger } from "../logger";
import { getCampaignFolderPaths } from "./paths";
import type {
  CampaignFolderSettings,
  CampaignFolderState,
  CampaignFolderValidation,
  CampaignStorageError,
} from "./types";

const APP_NAME = "SW5e Character Datapad";

export const getDefaultCampaignFolderSettings = (
  now = new Date().toISOString(),
): CampaignFolderSettings => {
  return {
    appName: APP_NAME,
    schemaVersion: 1,
    createdAt: now,
    updatedAt: now,
  };
};

export const getNotSelectedCampaignFolderState = (): CampaignFolderState => {
  return {
    status: "not-selected",
    folderPath: null,
    paths: null,
    settings: null,
    characters: [],
    message: "No campaign folder selected.",
  };
};

export const getMissingCampaignFolderState = (folderPath: string): CampaignFolderState => {
  return {
    status: "missing",
    folderPath,
    paths: getCampaignFolderPaths(folderPath),
    settings: null,
    characters: [],
    message: "The selected campaign folder could not be found.",
  };
};

export const initializeCampaignFolder = async (
  folderPath: string,
): Promise<CampaignFolderValidation> => {
  const paths = getCampaignFolderPaths(folderPath);

  try {
    await mkdir(paths.root, { recursive: true });
    await mkdir(paths.characters, { recursive: true });
    await mkdir(paths.imports, { recursive: true });
    await mkdir(paths.trash, { recursive: true });

    const existingSettings = await readCampaignFolderSettings(paths.settings);

    if (existingSettings.ok) {
      return {
        ok: true,
        value: {
          folderPath,
          paths,
          settings: existingSettings.value,
        },
      };
    }

    if (existingSettings.error.code !== "missing-folder") {
      return {
        ok: false,
        error: existingSettings.error,
      };
    }

    const settings = getDefaultCampaignFolderSettings();
    await writeFile(paths.settings, `${JSON.stringify(settings, null, 2)}\n`, "utf8");

    return {
      ok: true,
      value: {
        folderPath,
        paths,
        settings,
      },
    };
  } catch (error) {
    logger.error("Unable to initialize campaign folder.", { folderPath, error });

    return {
      ok: false,
      error: {
        code: "write-failed",
        message: "Unable to initialize campaign folder.",
      },
    };
  }
};

export const validateCampaignFolder = async (
  folderPath: string,
): Promise<CampaignFolderValidation> => {
  const paths = getCampaignFolderPaths(folderPath);
  const rootExists = await isDirectory(paths.root);

  if (!rootExists) {
    return {
      ok: false,
      error: {
        code: "missing-folder",
        message: "The selected campaign folder could not be found.",
      },
    };
  }

  const requiredDirectories = [paths.characters, paths.imports, paths.trash];
  const requiredDirectoriesExist = await Promise.all(requiredDirectories.map(isDirectory));

  if (requiredDirectoriesExist.some((exists) => !exists)) {
    return {
      ok: false,
      error: {
        code: "invalid-folder",
        message: "The selected folder is missing required campaign files.",
      },
    };
  }

  const settings = await readCampaignFolderSettings(paths.settings);

  if (!settings.ok) {
    return {
      ok: false,
      error: settings.error,
    };
  }

  return {
    ok: true,
    value: {
      folderPath,
      paths,
      settings: settings.value,
    },
  };
};

const readCampaignFolderSettings = async (
  settingsPath: string,
): Promise<
  | {
      ok: true;
      value: CampaignFolderSettings;
    }
  | {
      ok: false;
      error: CampaignStorageError;
    }
> => {
  try {
    const content = await readFile(settingsPath, "utf8");
    const parsedSettings: unknown = JSON.parse(content);

    if (isCampaignFolderSettings(parsedSettings)) {
      return {
        ok: true,
        value: parsedSettings,
      };
    }

    logger.warn("Campaign settings file has an invalid shape.", { settingsPath });

    return {
      ok: false,
      error: {
        code: "invalid-folder",
        message: "Campaign settings are invalid.",
      },
    };
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") {
      return {
        ok: false,
        error: {
          code: "missing-folder",
          message: "Campaign settings file is missing.",
        },
      };
    }

    logger.warn("Unable to read campaign settings.", { settingsPath, error });

    return {
      ok: false,
      error: {
        code: "read-failed",
        message: "Unable to read campaign settings.",
      },
    };
  }
};

const isDirectory = async (path: string): Promise<boolean> => {
  try {
    const pathStats = await stat(path);

    return pathStats.isDirectory();
  } catch (error) {
    if (!isNodeError(error) || error.code !== "ENOENT") {
      logger.warn("Unable to inspect campaign path.", { path, error });
    }

    return false;
  }
};

const isCampaignFolderSettings = (value: unknown): value is CampaignFolderSettings => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<CampaignFolderSettings>;

  return (
    candidate.appName === APP_NAME &&
    candidate.schemaVersion === 1 &&
    typeof candidate.createdAt === "string" &&
    typeof candidate.updatedAt === "string"
  );
};

const isNodeError = (error: unknown): error is NodeJS.ErrnoException => {
  return error instanceof Error && "code" in error;
};
