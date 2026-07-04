import type { AppCharacterFile } from "../../shared/character";
import { AppCharacterFileSchema } from "../../shared/character";
import {
  Sw5eOnlineCharacterSourceSchema,
  type Sw5eOnlineCharacterSource,
} from "./sw5e-source-schema";

export type DetectedCharacterImport =
  | {
      kind: "app-character";
      characterFile: AppCharacterFile;
    }
  | {
      kind: "sw5e-online";
      source: Sw5eOnlineCharacterSource;
    }
  | {
      kind: "unsupported";
      message: string;
    };

export const UNSUPPORTED_CHARACTER_IMPORT_MESSAGE =
  "This JSON file is not a SW5e Character Datapad file or supported SW5e online export.";

export function detectCharacterImport(value: unknown): DetectedCharacterImport {
  const appCharacterResult = AppCharacterFileSchema.safeParse(value);

  if (appCharacterResult.success) {
    return {
      kind: "app-character",
      characterFile: appCharacterResult.data,
    };
  }

  const sw5eOnlineResult = Sw5eOnlineCharacterSourceSchema.safeParse(value);

  if (sw5eOnlineResult.success) {
    return {
      kind: "sw5e-online",
      source: sw5eOnlineResult.data,
    };
  }

  return {
    kind: "unsupported",
    message: UNSUPPORTED_CHARACTER_IMPORT_MESSAGE,
  };
}
