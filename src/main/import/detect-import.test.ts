import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { AppCharacterFile } from "../../shared/character";
import { detectCharacterImport } from "./detect-import";

const sampleCharacterPath = join(process.cwd(), "tmp", "sample", "sav.json");

describe("detectCharacterImport", () => {
  it("detects a raw SW5e online character export", () => {
    const source = JSON.parse(readFileSync(sampleCharacterPath, "utf8")) as unknown;
    const result = detectCharacterImport(source);

    expect(result.kind).toBe("sw5e-online");

    if (result.kind === "sw5e-online") {
      expect(result.source.name).toBe("Sav");
      expect(result.source.builderVersion).toBe("0.7.6");
    }
  });

  it("detects an app-native character file", () => {
    const result = detectCharacterImport(createAppCharacterFixture());

    expect(result.kind).toBe("app-character");

    if (result.kind === "app-character") {
      expect(result.characterFile.character.id).toBe("app-character-1");
    }
  });

  it("returns unsupported for unrelated JSON", () => {
    const result = detectCharacterImport({});

    expect(result.kind).toBe("unsupported");
  });
});

function createAppCharacterFixture(): AppCharacterFile {
  return {
    schemaVersion: 1,
    savedAt: "2026-07-02T00:00:00.000Z",
    character: {
      schemaVersion: 1,
      id: "app-character-1",
      name: "Sav",
      createdAt: "2026-07-02T00:00:00.000Z",
      updatedAt: "2026-07-02T00:00:00.000Z",
      summary: {
        classLine: "Consular 3",
        details: "Sith Pureblood / Ex-Cultist",
      },
      source: {
        kind: "manual",
      },
      identity: {
        playerName: "",
        image: "",
        experiencePoints: 900,
        alignment: "Lawful Balanced",
      },
      abilities: {
        Strength: 8,
        Dexterity: 10,
        Constitution: 13,
        Intelligence: 14,
        Wisdom: 15,
        Charisma: 12,
      },
      classes: [
        {
          name: "Consular",
          levels: 3,
        },
      ],
      species: {
        name: "Sith Pureblood",
      },
      background: {
        name: "Ex-Cultist",
      },
      characteristics: {},
      equipment: [],
      powers: [],
      features: [],
      feats: [],
      currentStats: {
        hitPointsLost: 0,
        temporaryHitPoints: 0,
        deathSaveSuccesses: 0,
        deathSaveFailures: 0,
        exhaustionLevel: 0,
        forcePointsUsed: 0,
        techPointsUsed: 0,
        conditions: [],
        raw: {},
      },
      notes: {},
      extensions: {},
    },
  };
}
