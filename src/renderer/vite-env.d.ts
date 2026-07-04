/// <reference types="vite/client" />

import type {
  CharacterExportDialogResult,
  CharacterImportDialogResult,
} from "../shared/import-export";
import type { CampaignFolderState, StoredCharacterIndexEntry } from "../shared/storage";

declare global {
  interface DatapadApi {
    getCampaignState: () => Promise<CampaignFolderState>;
    selectCampaignFolder: () => Promise<CampaignFolderState>;
    clearCampaignFolder: () => Promise<CampaignFolderState>;
    listStoredCharacters: () => Promise<StoredCharacterIndexEntry[]>;
    importCharacterFile: () => Promise<CharacterImportDialogResult>;
    exportCharacterFile: (idOrFilename: string) => Promise<CharacterExportDialogResult>;
  }

  interface Window {
    datapad?: DatapadApi;
  }
}

export {};
