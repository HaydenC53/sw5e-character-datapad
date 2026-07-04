import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { AppCharacterFile } from "../../shared/character";
import { AppCharacterFileSchema } from "../../shared/character";
import { saveStoredCharacter } from "../storage/character-repository";
import { getCampaignFolderPaths } from "../storage/paths";
import { exportCharacterToFile } from "./export-character";

const savedAt = "2026-07-04T00:00:00.000Z";

describe("exportCharacterToFile", () => {
  it("exports a stored app-native character as pretty JSON", async () => {
    const root = await createTemporaryCampaignRoot();
    const campaignPaths = getCampaignFolderPaths(root);
    const characterFile = createAppCharacterFixture();
    const targetFilePath = join(root, "exports", "sentinel-export");

    try {
      await saveStoredCharacter(campaignPaths, characterFile);

      const result = await exportCharacterToFile(
        campaignPaths,
        characterFile.character.id,
        targetFilePath,
      );
      const exportedContent = await readFile(
        `${targetFilePath}.sw5echar.json`,
        "utf8",
      );
      const exportedJson = JSON.parse(exportedContent) as unknown;

      expect(result).toMatchObject({
        ok: true,
        value: {
          filename: "sentinel-export.sw5echar.json",
          character: {
            id: "app-character-1",
            name: "Imported App Character",
          },
        },
      });
      expect(exportedContent.endsWith("\n")).toBe(true);
      expect(AppCharacterFileSchema.safeParse(exportedJson).success).toBe(true);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("returns a friendly error when the stored character is missing", async () => {
    const root = await createTemporaryCampaignRoot();
    const campaignPaths = getCampaignFolderPaths(root);

    try {
      const result = await exportCharacterToFile(
        campaignPaths,
        "missing-character",
        join(root, "missing.sw5echar.json"),
      );

      expect(result).toEqual({
        ok: false,
        error: {
          code: "not-found",
          message: "Stored character could not be found.",
        },
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

const createTemporaryCampaignRoot = async (): Promise<string> => {
  return mkdtemp(join(tmpdir(), "sw5e-datapad-export-service-"));
};

const createAppCharacterFixture = (): AppCharacterFile => {
  return {
    schemaVersion: 1,
    savedAt,
    character: {
      schemaVersion: 1,
      id: "app-character-1",
      name: "Imported App Character",
      createdAt: savedAt,
      updatedAt: savedAt,
      summary: {
        classLine: "Sentinel 1",
        details: "Human",
      },
      source: {
        kind: "manual",
        characterId: null,
        userId: null,
        builderVersion: null,
        importedAt: null,
        sourceChangedAt: null,
      },
      identity: {
        playerName: "",
        image: "",
        experiencePoints: null,
        alignment: "",
      },
      abilities: {
        Strength: 10,
        Dexterity: 10,
        Constitution: 10,
        Intelligence: 10,
        Wisdom: 10,
        Charisma: 10,
      },
      classes: [],
      characteristics: {},
      equipment: [],
      powers: [],
      features: [],
      feats: [],
      currentStats: {
        hitPointsLost: null,
        temporaryHitPoints: null,
        deathSaveSuccesses: null,
        deathSaveFailures: null,
        exhaustionLevel: null,
        forcePointsUsed: null,
        techPointsUsed: null,
        conditions: [],
        raw: {},
      },
      notes: {},
      extensions: {},
    },
  };
};
