/// <reference types="vite/client" />

import type { CampaignFolderState, StoredCharacterIndexEntry } from "../shared/storage";

declare global {
  interface DatapadApi {
    getCampaignState: () => Promise<CampaignFolderState>;
    selectCampaignFolder: () => Promise<CampaignFolderState>;
    clearCampaignFolder: () => Promise<CampaignFolderState>;
    listStoredCharacters: () => Promise<StoredCharacterIndexEntry[]>;
  }

  interface Window {
    datapad?: DatapadApi;
  }
}

export {};
