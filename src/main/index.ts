import { app, BrowserWindow, dialog, ipcMain } from "electron";
import { join } from "node:path";
import { logger } from "./logger";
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
import { listStoredCharacters } from "./storage/character-repository";
import { getCampaignFolderPaths } from "./storage/paths";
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

ipcMain.handle("campaign:get-state", async (): Promise<CampaignFolderState> => {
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
    return getNotSelectedCampaignFolderState();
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
