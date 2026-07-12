/// <reference types="vite/client" />

import type {
  CharacterExportDialogResult,
  CharacterImportDialogResult,
} from "../shared/import-export";
import type {
  CampaignFolderState,
  StoredCharacterIndexEntry,
  StoredCharacterLoadResult,
  TrashedCharacterResult,
} from "../shared/storage";
import type { WorkspaceState, WorkspaceStateResult } from "../shared/workspace";

declare global {
  interface DatapadApi {
    getCampaignState: () => Promise<CampaignFolderState>;
    selectCampaignFolder: () => Promise<CampaignFolderState>;
    clearCampaignFolder: () => Promise<CampaignFolderState>;
    listStoredCharacters: () => Promise<StoredCharacterIndexEntry[]>;
    importCharacterFile: () => Promise<CharacterImportDialogResult>;
    exportCharacterFile: (idOrFilename: string) => Promise<CharacterExportDialogResult>;
    loadStoredCharacter: (idOrFilename: string) => Promise<StoredCharacterLoadResult>;
    trashStoredCharacter: (filename: string) => Promise<TrashedCharacterResult>;
    getWorkspaceState: () => Promise<WorkspaceStateResult>;
    saveWorkspaceState: (workspaceState: WorkspaceState) => Promise<WorkspaceStateResult>;
  }

  interface Window {
    datapad?: DatapadApi;
  }
}

export {};
