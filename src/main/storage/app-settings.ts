import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { logger } from "../logger";
import { getAppSettingsPath } from "./paths";
import type { AppSettings, StorageResult } from "./types";

export const getDefaultAppSettings = (): AppSettings => {
  return {
    schemaVersion: 1,
    activeCampaignFolder: null,
  };
};

export const readAppSettings = async (userDataPath: string): Promise<AppSettings> => {
  const settingsPath = getAppSettingsPath(userDataPath);

  try {
    const content = await readFile(settingsPath, "utf8");
    const parsedSettings: unknown = JSON.parse(content);

    if (isAppSettings(parsedSettings)) {
      return parsedSettings;
    }
    logger.warn("App settings file has an invalid shape.", { settingsPath });
  } catch (error) {
    if (!isNodeError(error) || error.code !== "ENOENT") {
      logger.warn("Unable to read app settings. Falling back to defaults.", {
        settingsPath,
        error,
      });
    }

    return getDefaultAppSettings();
  }

  return getDefaultAppSettings();
};

export const writeAppSettings = async (
  userDataPath: string,
  settings: AppSettings,
): Promise<StorageResult<AppSettings>> => {
  const settingsPath = getAppSettingsPath(userDataPath);

  try {
    await mkdir(dirname(settingsPath), { recursive: true });
    await writeFile(settingsPath, `${JSON.stringify(settings, null, 2)}\n`, "utf8");

    return {
      ok: true,
      value: settings,
    };
  } catch (error) {
    logger.error("Unable to write app settings.", { settingsPath, error });

    return {
      ok: false,
      error: {
        code: "write-failed",
        message: "Unable to write app settings.",
      },
    };
  }
};

export const rememberActiveCampaignFolder = async (
  userDataPath: string,
  folderPath: string,
): Promise<StorageResult<AppSettings>> => {
  return writeAppSettings(userDataPath, {
    schemaVersion: 1,
    activeCampaignFolder: folderPath,
  });
};

export const clearActiveCampaignFolder = async (
  userDataPath: string,
): Promise<StorageResult<AppSettings>> => {
  return writeAppSettings(userDataPath, getDefaultAppSettings());
};

const isAppSettings = (value: unknown): value is AppSettings => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<AppSettings>;

  return (
    candidate.schemaVersion === 1 &&
    (typeof candidate.activeCampaignFolder === "string" ||
      candidate.activeCampaignFolder === null)
  );
};

const isNodeError = (error: unknown): error is NodeJS.ErrnoException => {
  return error instanceof Error && "code" in error;
};
