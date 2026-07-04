import type { CampaignStorageError, StoredCharacterIndexEntry } from "./storage";

export type CharacterImportSourceType = "app-character" | "sw5e-online";

export type CharacterImportOperation = "imported" | "saved";

export type ImportedCharacterResult = {
  sourceType: CharacterImportSourceType;
  operation: CharacterImportOperation;
  character: StoredCharacterIndexEntry;
  archiveFilename?: string;
  message: string;
};

export type CharacterImportDialogError =
  | CampaignStorageError
  | {
      code: "canceled";
      message: string;
    };

export type CharacterImportDialogResult =
  | {
      ok: true;
      value: ImportedCharacterResult;
    }
  | {
      ok: false;
      error: CharacterImportDialogError;
    };

export type ExportedCharacterResult = {
  character: StoredCharacterIndexEntry;
  filename: string;
  message: string;
};

export type CharacterExportDialogError =
  | CampaignStorageError
  | {
      code: "canceled";
      message: string;
    };

export type CharacterExportDialogResult =
  | {
      ok: true;
      value: ExportedCharacterResult;
    }
  | {
      ok: false;
      error: CharacterExportDialogError;
    };
