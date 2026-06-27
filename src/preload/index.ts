import { contextBridge, ipcRenderer } from "electron";
import type { CampaignFolderState } from "../shared/storage";

const api = {
  getCampaignState: async (): Promise<CampaignFolderState> => {
    return ipcRenderer.invoke("campaign:get-state") as Promise<CampaignFolderState>;
  },

  selectCampaignFolder: async (): Promise<CampaignFolderState> => {
    return ipcRenderer.invoke("campaign:select-folder") as Promise<CampaignFolderState>;
  },

  clearCampaignFolder: async (): Promise<CampaignFolderState> => {
    return ipcRenderer.invoke("campaign:clear-folder") as Promise<CampaignFolderState>;
  },
};

contextBridge.exposeInMainWorld("datapad", api);
