import type { AppCharacterFile } from "./character";

export type CampaignFolderStatus = "not-selected" | "ready" | "missing" | "invalid" | "error";

export type CampaignFolderPaths = {
  root: string;
  characters: string;
  imports: string;
  trash: string;
  settings: string;
  workspace: string;
};

export type CampaignFolderSettings = {
  appName: "SW5e Character Datapad";
  schemaVersion: 1;
  createdAt: string;
  updatedAt: string;
};

export type AppSettings = {
  schemaVersion: 1;
  activeCampaignFolder: string | null;
};

export type StoredCharacterIndexEntry = {
  id: string;
  name: string;
  classLine: string;
  details: string;
  filename: string;
  updatedAt: string;
};

export type StoredCharacterFile = AppCharacterFile;

export type TrashedCharacterFile = {
  filename: string;
  trashedFilename: string;
};

export type CampaignFolderState = {
  status: CampaignFolderStatus;
  folderPath: string | null;
  paths: CampaignFolderPaths | null;
  settings: CampaignFolderSettings | null;
  characters: StoredCharacterIndexEntry[];
  message: string;
};

export type CampaignStorageError = {
  code:
    | "not-selected"
    | "missing-folder"
    | "invalid-folder"
    | "not-found"
    | "read-failed"
    | "write-failed";
  message: string;
};

export type CampaignStorageResult<T> =
  | {
      ok: true;
      value: T;
    }
  | {
      ok: false;
      error: CampaignStorageError;
    };

export type StoredCharacterLoadResult = CampaignStorageResult<StoredCharacterFile>;

export type TrashedCharacterResult = CampaignStorageResult<TrashedCharacterFile>;
