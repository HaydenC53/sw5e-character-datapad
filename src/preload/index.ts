import { contextBridge, ipcRenderer } from "electron";

const api = {
  selectCampaignFolder: async (): Promise<string | null> => {
    const selectedFolder = await ipcRenderer.invoke("campaign:select-folder");

    return typeof selectedFolder === "string" ? selectedFolder : null;
  },
};

contextBridge.exposeInMainWorld("datapad", api);
