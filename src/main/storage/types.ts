import type {
  AppSettings,
  CampaignFolderPaths,
  CampaignFolderSettings,
  CampaignFolderState,
  CampaignStorageError,
  StoredCharacterFile,
  StoredCharacterIndexEntry,
} from "../../shared/storage";
import type { WorkspaceState } from "../../shared/workspace";

export type {
  AppSettings,
  CampaignFolderPaths,
  CampaignFolderSettings,
  CampaignFolderState,
  CampaignStorageError,
  StoredCharacterFile,
  StoredCharacterIndexEntry,
};

export type StorageResult<T> =
  | {
      ok: true;
      value: T;
    }
  | {
      ok: false;
      error: CampaignStorageError;
    };

export type CampaignFolderValidation = StorageResult<{
  folderPath: string;
  paths: CampaignFolderPaths;
  settings: CampaignFolderSettings;
}>;

export type CharacterIndexResult = StorageResult<StoredCharacterIndexEntry[]>;

export type StoredCharacterResult = StorageResult<StoredCharacterFile>;

export type TrashedCharacterResult = StorageResult<{
  filename: string;
  trashedFilename: string;
}>;

export type CampaignStateResult = StorageResult<CampaignFolderState>;

export type WorkspaceStateResult = StorageResult<WorkspaceState>;
