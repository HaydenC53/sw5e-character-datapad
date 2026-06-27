import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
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
  } catch {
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
  } catch {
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
