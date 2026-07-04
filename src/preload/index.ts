import { contextBridge, ipcRenderer } from "electron";
import type {
  CharacterExportDialogResult,
  CharacterImportDialogResult,
} from "../shared/import-export";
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

  importCharacterFile: async (): Promise<CharacterImportDialogResult> => {
    return ipcRenderer.invoke("character:import-file") as Promise<CharacterImportDialogResult>;
  },

  exportCharacterFile: async (
    idOrFilename: string,
  ): Promise<CharacterExportDialogResult> => {
    return ipcRenderer.invoke(
      "character:export-file",
      idOrFilename,
    ) as Promise<CharacterExportDialogResult>;
  },
};

contextBridge.exposeInMainWorld("datapad", api);
