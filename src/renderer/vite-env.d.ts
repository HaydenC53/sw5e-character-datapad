/// <reference types="vite/client" />

import type { CampaignFolderState } from "../shared/storage";

declare global {
  interface DatapadApi {
    getCampaignState: () => Promise<CampaignFolderState>;
    selectCampaignFolder: () => Promise<CampaignFolderState>;
    clearCampaignFolder: () => Promise<CampaignFolderState>;
  }

  interface Window {
    datapad?: DatapadApi;
  }
}

export {};
