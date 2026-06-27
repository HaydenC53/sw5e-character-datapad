import { contextBridge, ipcRenderer } from "electron";
import type { CampaignFolderState, StoredCharacterIndexEntry } from "../shared/storage";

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

  listStoredCharacters: async (): Promise<StoredCharacterIndexEntry[]> => {
    return ipcRenderer.invoke("campaign:list-characters") as Promise<StoredCharacterIndexEntry[]>;
  },
};

contextBridge.exposeInMainWorld("datapad", api);
