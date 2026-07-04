import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { AppCharacterFile } from "../../shared/character";
import { AppCharacterFileSchema } from "../../shared/character";
import { getCampaignFolderPaths } from "../storage/paths";
import { importCharacterFromFile, importCharacterFromJson } from "./import-character";

const importedAt = new Date("2026-07-02T00:00:00.000Z");
const savSamplePath = join(process.cwd(), "tmp", "sample", "sav.json");
const savSampleId = "9565c140-297a-40a5-9849-a1383e67c15d";

describe("importCharacterFromFile", () => {
  it("imports a SW5e online export, archives the source, and saves an app character", async () => {
    const root = await createTemporaryCampaignRoot();
    const campaignPaths = getCampaignFolderPaths(root);

    try {
      const result = await importCharacterFromFile(campaignPaths, savSamplePath, {
        now: importedAt,
      });

      expect(result.ok).toBe(true);
      if (!result.ok) {
        return;
      }
      expect(result.value).toMatchObject({
        sourceType: "sw5e-online",
        operation: "imported",
        archiveFilename: "Sav.9565c140.2026_07_02T00_00_00_000Z.sw5e-source.json",
        character: {
          id: `sw5e-online:${savSampleId}`,
          name: "Sav",
          classLine: "Consular 3",
          details: "Sith Pureblood / Ex-Cultist",
        },
      });

      const characterFile = JSON.parse(
        await readFile(
          join(
            campaignPaths.characters,
            "Sav.sw5e_online_9565c140_297a_40a5_9849_a1383e67c15d.sw5echar.json",
          ),
          "utf8",
        ),
      ) as unknown;
      const archiveFilenames = await readdir(campaignPaths.imports);

      expect(AppCharacterFileSchema.safeParse(characterFile).success).toBe(true);
      expect(archiveFilenames).toEqual([
        "Sav.9565c140.2026_07_02T00_00_00_000Z.sw5e-source.json",
      ]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("saves an app-native character without archiving a source import", async () => {
    const root = await createTemporaryCampaignRoot();
    const campaignPaths = getCampaignFolderPaths(root);
    const appCharacterFile = createAppCharacterFixture();

    try {
      const result = await importCharacterFromJson(campaignPaths, appCharacterFile, {
        now: importedAt,
      });
      const characterFilenames = await readdir(campaignPaths.characters);

      expect(result.ok).toBe(true);
      if (!result.ok) {
        return;
      }
      expect(result.value).toMatchObject({
        sourceType: "app-character",
        operation: "saved",
        character: {
          id: "app-character-1",
          name: "Imported App Character",
        },
      });
      expect(characterFilenames).toEqual([
        "Imported_App_Character.app_character_1.sw5echar.json",
      ]);
      await expect(readdir(campaignPaths.imports)).rejects.toMatchObject({
        code: "ENOENT",
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("returns a friendly result for unsupported JSON", async () => {
    const root = await createTemporaryCampaignRoot();
    const campaignPaths = getCampaignFolderPaths(root);
    const unsupportedPath = join(root, "unsupported.json");

    try {
      await writeFile(unsupportedPath, '{"hello":"there"}\n', "utf8");

      const result = await importCharacterFromFile(campaignPaths, unsupportedPath);

      expect(result).toEqual({
        ok: false,
        error: {
          code: "read-failed",
          message:
            "This JSON file is not a SW5e Character Datapad file or supported SW5e online export.",
        },
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

const createTemporaryCampaignRoot = async (): Promise<string> => {
  return mkdtemp(join(tmpdir(), "sw5e-datapad-import-service-"));
};

const createAppCharacterFixture = (): AppCharacterFile => {
  return {
    schemaVersion: 1,
    savedAt: importedAt.toISOString(),
    character: {
      schemaVersion: 1,
      id: "app-character-1",
      name: "Imported App Character",
      createdAt: importedAt.toISOString(),
      updatedAt: importedAt.toISOString(),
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
