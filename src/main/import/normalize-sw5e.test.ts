import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AppCharacterFileSchema } from "../../shared/character";
import { Sw5eOnlineCharacterSourceSchema } from "./sw5e-source-schema";
import { normalizeSw5eOnlineCharacter } from "./normalize-sw5e";

const sampleCharacterPath = join(process.cwd(), "tmp", "sample", "sav.json");
const sentinelCharacterPath = join(
  process.cwd(),
  "tmp",
  "sample",
  "testSentinel.json",
);
const importedAt = new Date("2026-07-02T00:00:00.000Z");

describe("normalizeSw5eOnlineCharacter", () => {
  it("normalizes the sample SW5e online character into an app character file", () => {
    const source = Sw5eOnlineCharacterSourceSchema.parse(
      JSON.parse(readFileSync(sampleCharacterPath, "utf8")),
    );
    const characterFile = normalizeSw5eOnlineCharacter(source, {
      now: importedAt,
    });
    const validationResult = AppCharacterFileSchema.safeParse(characterFile);

    expect(validationResult.success).toBe(true);
    expect(characterFile.character.name).toBe("Sav");
    expect(characterFile.character.id).toBe(`sw5e-online:${source.id}`);
    expect(characterFile.character.summary.classLine).toBe("Consular 3");
    expect(characterFile.character.summary.details).toBe(
      "Sith Pureblood / Ex-Cultist",
    );
    expect(characterFile.character.source).toMatchObject({
      kind: "sw5e-online",
      characterId: source.id,
      userId: source.userId,
      builderVersion: "0.7.6",
      importedAt: importedAt.toISOString(),
    });
    expect(characterFile.character.classes[0]?.catalogReference?.datapadId).toBe(
      "class:consular",
    );
    expect(characterFile.character.species?.catalogReference?.datapadId).toBe(
      "species:sith-pureblood",
    );
    expect(characterFile.character.background?.catalogReference?.datapadId).toBe(
      "background:ex-cultist",
    );
    expect(characterFile.character.background?.feat?.catalogReference?.datapadId).toBe(
      "feat:loremaster",
    );
    expect(
      characterFile.character.equipment.find((item) => item.name === "Lightsaber")
        ?.catalogReference?.datapadId,
    ).toBe("equipment:lightsaber");
    expect(
      characterFile.character.equipment.find(
        (item) => item.name === "Sith Warrior's Robe",
      )?.catalogReference?.datapadId,
    ).toBe("enhancedItem:sith-warriors-robe");
    expect(
      characterFile.character.powers.find((power) => power.name === "Shock")
        ?.catalogReference?.datapadId,
    ).toBe("power:shock");
    expect(characterFile.character.currentStats.hitPointsLost).toBe(0);
    expect(characterFile.character.currentStats.forcePointsUsed).toBe(0);
    expect(characterFile.character.extensions.credits).toBe(0);
  });

  it("normalizes the Sentinel sample and coerces exporter quantity strings", () => {
    const source = Sw5eOnlineCharacterSourceSchema.parse(
      JSON.parse(readFileSync(sentinelCharacterPath, "utf8")),
    );
    const characterFile = normalizeSw5eOnlineCharacter(source, {
      now: importedAt,
    });
    const validationResult = AppCharacterFileSchema.safeParse(characterFile);

    expect(validationResult.success).toBe(true);
    expect(characterFile.character.name).toBe("Test-Sentinel");
    expect(characterFile.character.summary.classLine).toBe("Sentinel 7");
    expect(characterFile.character.summary.details).toBe("Chiss / Force Adept");
    expect(characterFile.character.classes[0]?.catalogReference?.datapadId).toBe(
      "class:sentinel",
    );
    expect(characterFile.character.species?.catalogReference?.datapadId).toBe(
      "species:chiss",
    );
    expect(characterFile.character.background?.catalogReference?.datapadId).toBe(
      "background:force-adept",
    );
    expect(characterFile.character.background?.feat?.catalogReference?.datapadId).toBe(
      "feat:empathic",
    );
    expect(
      characterFile.character.equipment.find((item) => item.name === "Lightsaber"),
    ).toMatchObject({
      quantity: 2,
      catalogReference: {
        datapadId: "equipment:lightsaber",
      },
    });
    expect(
      characterFile.character.powers.find(
        (power) => power.name === "Force Push/Pull",
      )?.catalogReference?.datapadId,
    ).toBe("power:force-push-pull");
    expect(characterFile.character.powers.length).toBeGreaterThan(10);
  });
});
