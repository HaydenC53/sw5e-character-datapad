import { join } from "node:path";
import type { CampaignFolderPaths } from "./types";

export const APP_SETTINGS_FILENAME = "app-settings.json";

export const CAMPAIGN_SETTINGS_FILENAME = "settings.json";

export const CAMPAIGN_WORKSPACE_FILENAME = "workspace.json";

export const CAMPAIGN_DIRECTORIES = {
  characters: "characters",
  imports: "imports",
  trash: "trash",
} as const;

export const getAppSettingsPath = (userDataPath: string): string => {
  return join(userDataPath, APP_SETTINGS_FILENAME);
};

export const getCampaignFolderPaths = (folderPath: string): CampaignFolderPaths => {
  return {
    root: folderPath,
    characters: join(folderPath, CAMPAIGN_DIRECTORIES.characters),
    imports: join(folderPath, CAMPAIGN_DIRECTORIES.imports),
    trash: join(folderPath, CAMPAIGN_DIRECTORIES.trash),
    settings: join(folderPath, CAMPAIGN_SETTINGS_FILENAME),
    workspace: join(folderPath, CAMPAIGN_WORKSPACE_FILENAME),
  };
};
