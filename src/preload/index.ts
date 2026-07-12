import { contextBridge, ipcRenderer } from "electron";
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

  loadStoredCharacter: async (
    idOrFilename: string,
  ): Promise<StoredCharacterLoadResult> => {
    return ipcRenderer.invoke(
      "character:load-stored",
      idOrFilename,
    ) as Promise<StoredCharacterLoadResult>;
  },

  trashStoredCharacter: async (filename: string): Promise<TrashedCharacterResult> => {
    return ipcRenderer.invoke(
      "character:trash-stored",
      filename,
    ) as Promise<TrashedCharacterResult>;
  },

  getWorkspaceState: async (): Promise<WorkspaceStateResult> => {
    return ipcRenderer.invoke("workspace:get-state") as Promise<WorkspaceStateResult>;
  },

  saveWorkspaceState: async (
    workspaceState: WorkspaceState,
  ): Promise<WorkspaceStateResult> => {
    return ipcRenderer.invoke(
      "workspace:save-state",
      workspaceState,
    ) as Promise<WorkspaceStateResult>;
  },
};

contextBridge.exposeInMainWorld("datapad", api);
