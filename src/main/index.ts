import { app, BrowserWindow, dialog, ipcMain } from "electron";
import { join } from "node:path";
import type {
  CharacterExportDialogResult,
  CharacterImportDialogResult,
} from "../shared/import-export";
import type {
  StoredCharacterLoadResult,
  TrashedCharacterResult,
} from "../shared/storage";
import type { WorkspaceState, WorkspaceStateResult } from "../shared/workspace";
import {
  createSuggestedCharacterExportFilename,
  exportCharacterToFile,
} from "./export/export-character";
import { logger } from "./logger";
import { importCharacterFromFile } from "./import/import-character";
import {
  clearActiveCampaignFolder,
  readAppSettings,
  rememberActiveCampaignFolder,
} from "./storage/app-settings";
import {
  getMissingCampaignFolderState,
  getNotSelectedCampaignFolderState,
  initializeCampaignFolder,
  validateCampaignFolder,
} from "./storage/campaign-folder";
import {
  listStoredCharacters,
  loadStoredCharacter,
  trashStoredCharacter,
} from "./storage/character-repository";
import { getCampaignFolderPaths } from "./storage/paths";
import {
  readWorkspaceState,
  saveWorkspaceState,
} from "./storage/workspace-state";
import type {
  CampaignFolderState,
  CampaignFolderValidation,
  CampaignStorageError,
  StoredCharacterIndexEntry,
} from "./storage/types";

const createMainWindow = (): void => {
  const mainWindow = new BrowserWindow({
    width: 1920,
    height: 1080,
    minWidth: 1280,
    minHeight: 720,
    resizable: true,
    show: false,
    title: "SW5e Character Datapad",
    backgroundColor: "#071013",
    webPreferences: {
      preload: join(__dirname, "../preload/index.mjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  if (process.env.ELECTRON_RENDERER_URL) {
    void mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    void mainWindow.loadFile(join(__dirname, "../renderer/index.html"));
  }
};

const getUserDataPath = (): string => {
  return app.getPath("userData");
};

const createReadyCampaignFolderState = (
  validation: Extract<CampaignFolderValidation, { ok: true }>["value"],
  message = "Campaign folder ready.",
  characters: StoredCharacterIndexEntry[] = [],
): CampaignFolderState => {
  return {
    status: "ready",
    folderPath: validation.folderPath,
    paths: validation.paths,
    settings: validation.settings,
    characters,
    message,
  };
};

const createFailedCampaignFolderState = (
  folderPath: string | null,
  error: CampaignStorageError,
): CampaignFolderState => {
  logger.warn("Campaign folder operation failed.", { folderPath, error });

  if (error.code === "missing-folder" && folderPath) {
    return getMissingCampaignFolderState(folderPath);
  }

  return {
    status: error.code === "invalid-folder" ? "invalid" : "error",
    folderPath,
    paths: folderPath ? getCampaignFolderPaths(folderPath) : null,
    settings: null,
    characters: [],
    message: error.message,
  };
};

const getCurrentCampaignFolderState = async (): Promise<CampaignFolderState> => {
  const appSettings = await readAppSettings(getUserDataPath());

  if (!appSettings.activeCampaignFolder) {
    return getNotSelectedCampaignFolderState();
  }

  const validation = await validateCampaignFolder(appSettings.activeCampaignFolder);

  if (validation.ok) {
    const characters = await listStoredCharacters(validation.value.paths);

    return createReadyCampaignFolderState(
      validation.value,
      "Campaign folder ready.",
      characters.ok ? characters.value : [],
    );
  }

  return createFailedCampaignFolderState(appSettings.activeCampaignFolder, validation.error);
};

ipcMain.handle("campaign:get-state", async (): Promise<CampaignFolderState> => {
  return getCurrentCampaignFolderState();
});

ipcMain.handle("campaign:list-characters", async (): Promise<StoredCharacterIndexEntry[]> => {
  const appSettings = await readAppSettings(getUserDataPath());

  if (!appSettings.activeCampaignFolder) {
    return [];
  }

  const validation = await validateCampaignFolder(appSettings.activeCampaignFolder);

  if (!validation.ok) {
    return [];
  }

  const characters = await listStoredCharacters(validation.value.paths);

  return characters.ok ? characters.value : [];
});

ipcMain.handle("campaign:select-folder", async (): Promise<CampaignFolderState> => {
  const result = await dialog.showOpenDialog({
    title: "Select Campaign Folder",
    properties: ["openDirectory", "createDirectory"],
  });

  if (result.canceled || result.filePaths.length === 0) {
    return getCurrentCampaignFolderState();
  }

  const folderPath = result.filePaths[0];
  const initializedFolder = await initializeCampaignFolder(folderPath);

  if (!initializedFolder.ok) {
    return createFailedCampaignFolderState(folderPath, initializedFolder.error);
  }

  const rememberedFolder = await rememberActiveCampaignFolder(getUserDataPath(), folderPath);

  if (!rememberedFolder.ok) {
    return createFailedCampaignFolderState(folderPath, rememberedFolder.error);
  }

  const characters = await listStoredCharacters(initializedFolder.value.paths);

  return createReadyCampaignFolderState(
    initializedFolder.value,
    "Campaign folder ready.",
    characters.ok ? characters.value : [],
  );
});

ipcMain.handle("campaign:clear-folder", async (): Promise<CampaignFolderState> => {
  const clearedFolder = await clearActiveCampaignFolder(getUserDataPath());

  if (!clearedFolder.ok) {
    return createFailedCampaignFolderState(null, clearedFolder.error);
  }

  return getNotSelectedCampaignFolderState();
});

ipcMain.handle(
  "character:import-file",
  async (event): Promise<CharacterImportDialogResult> => {
    const appSettings = await readAppSettings(getUserDataPath());

    if (!appSettings.activeCampaignFolder) {
      return {
        ok: false,
        error: {
          code: "not-selected",
          message: "Select a campaign folder before importing characters.",
        },
      };
    }

    const validation = await validateCampaignFolder(appSettings.activeCampaignFolder);

    if (!validation.ok) {
      return {
        ok: false,
        error: validation.error,
      };
    }

    const browserWindow = BrowserWindow.fromWebContents(event.sender);
    const dialogOptions: Electron.OpenDialogOptions = {
      title: "Import Character",
      properties: ["openFile"],
      filters: [
        {
          name: "Character JSON",
          extensions: ["json"],
        },
      ],
    };
    const result = browserWindow
      ? await dialog.showOpenDialog(browserWindow, dialogOptions)
      : await dialog.showOpenDialog(dialogOptions);

    if (result.canceled || result.filePaths.length === 0) {
      return {
        ok: false,
        error: {
          code: "canceled",
          message: "Character import was canceled.",
        },
      };
    }

    const importResult = await importCharacterFromFile(
      validation.value.paths,
      result.filePaths[0],
    );

    if (!importResult.ok) {
      logger.warn("Character import failed.", { error: importResult.error });
    }

    return importResult;
  },
);

ipcMain.handle(
  "character:export-file",
  async (
    event,
    idOrFilename: string,
  ): Promise<CharacterExportDialogResult> => {
    const appSettings = await readAppSettings(getUserDataPath());

    if (!appSettings.activeCampaignFolder) {
      return {
        ok: false,
        error: {
          code: "not-selected",
          message: "Select a campaign folder before exporting characters.",
        },
      };
    }

    const validation = await validateCampaignFolder(appSettings.activeCampaignFolder);

    if (!validation.ok) {
      return {
        ok: false,
        error: validation.error,
      };
    }

    const characterResult = await loadStoredCharacter(validation.value.paths, idOrFilename);

    if (!characterResult.ok) {
      return characterResult;
    }

    const browserWindow = BrowserWindow.fromWebContents(event.sender);
    const dialogOptions: Electron.SaveDialogOptions = {
      title: "Export Character",
      defaultPath: createSuggestedCharacterExportFilename(characterResult.value),
      filters: [
        {
          name: "SW5e Character Datapad",
          extensions: ["sw5echar.json"],
        },
      ],
    };
    const result = browserWindow
      ? await dialog.showSaveDialog(browserWindow, dialogOptions)
      : await dialog.showSaveDialog(dialogOptions);

    if (result.canceled || !result.filePath) {
      return {
        ok: false,
        error: {
          code: "canceled",
          message: "Character export was canceled.",
        },
      };
    }

    const exportResult = await exportCharacterToFile(
      validation.value.paths,
      idOrFilename,
      result.filePath,
    );

    if (!exportResult.ok) {
      logger.warn("Character export failed.", { error: exportResult.error });
    }

    return exportResult;
  },
);

ipcMain.handle(
  "character:load-stored",
  async (_event, idOrFilename: string): Promise<StoredCharacterLoadResult> => {
    const appSettings = await readAppSettings(getUserDataPath());

    if (!appSettings.activeCampaignFolder) {
      return {
        ok: false,
        error: {
          code: "not-selected",
          message: "Select a campaign folder before loading characters.",
        },
      };
    }

    const validation = await validateCampaignFolder(appSettings.activeCampaignFolder);

    if (!validation.ok) {
      return {
        ok: false,
        error: validation.error,
      };
    }

    return loadStoredCharacter(validation.value.paths, idOrFilename);
  },
);

ipcMain.handle(
  "character:trash-stored",
  async (_event, filename: string): Promise<TrashedCharacterResult> => {
    const appSettings = await readAppSettings(getUserDataPath());

    if (!appSettings.activeCampaignFolder) {
      return {
        ok: false,
        error: {
          code: "not-selected",
          message: "Select a campaign folder before deleting characters.",
        },
      };
    }

    const validation = await validateCampaignFolder(appSettings.activeCampaignFolder);

    if (!validation.ok) {
      return {
        ok: false,
        error: validation.error,
      };
    }

    return trashStoredCharacter(validation.value.paths, filename);
  },
);

ipcMain.handle("workspace:get-state", async (): Promise<WorkspaceStateResult> => {
  const appSettings = await readAppSettings(getUserDataPath());

  if (!appSettings.activeCampaignFolder) {
    return {
      ok: false,
      error: {
        code: "not-selected",
        message: "Select a campaign folder before loading workspace state.",
      },
    };
  }

  const validation = await validateCampaignFolder(appSettings.activeCampaignFolder);

  if (!validation.ok) {
    return {
      ok: false,
      error: validation.error,
    };
  }

  return readWorkspaceState(validation.value.paths);
});

ipcMain.handle(
  "workspace:save-state",
  async (_event, workspaceState: WorkspaceState): Promise<WorkspaceStateResult> => {
    const appSettings = await readAppSettings(getUserDataPath());

    if (!appSettings.activeCampaignFolder) {
      return {
        ok: false,
        error: {
          code: "not-selected",
          message: "Select a campaign folder before saving workspace state.",
        },
      };
    }

    const validation = await validateCampaignFolder(appSettings.activeCampaignFolder);

    if (!validation.ok) {
      return {
        ok: false,
        error: validation.error,
      };
    }

    return saveWorkspaceState(validation.value.paths, workspaceState);
  },
);

app.whenReady().then(() => {
  logger.info("SW5e Character Datapad main process started.");

  createMainWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
