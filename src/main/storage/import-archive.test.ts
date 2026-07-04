import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getCampaignFolderPaths } from "./paths";
import { archiveLatestSourceImport } from "./import-archive";

describe("archiveLatestSourceImport", () => {
  it("archives a pretty-printed source import under the campaign imports folder", async () => {
    const root = await createTemporaryCampaignRoot();
    const campaignPaths = getCampaignFolderPaths(root);

    try {
      const result = await archiveLatestSourceImport(campaignPaths, {
        characterName: "Sav",
        sourceCharacterId: "9565c140-bef6-402c-9fba-c4d15063d764",
        importedAt: new Date("2026-06-26T12:08:00.000Z"),
        source: {
          name: "Sav",
          id: "9565c140-bef6-402c-9fba-c4d15063d764",
        },
      });

      expect(result.ok).toBe(true);
      if (!result.ok) {
        return;
      }
      expect(result.value.filename).toBe(
        "Sav.9565c140.2026_06_26T12_08_00_000Z.sw5e-source.json",
      );
      await expect(readFile(result.value.filePath, "utf8")).resolves.toBe(
        '{\n  "name": "Sav",\n  "id": "9565c140-bef6-402c-9fba-c4d15063d764"\n}\n',
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps only the latest archive for a source character", async () => {
    const root = await createTemporaryCampaignRoot();
    const campaignPaths = getCampaignFolderPaths(root);
    const sourceCharacterId = "9565c140-bef6-402c-9fba-c4d15063d764";

    try {
      await mkdir(campaignPaths.imports, { recursive: true });
      await writeFile(
        join(campaignPaths.imports, "Old_Name.9565c140.2026_06_25T00_00_00_000Z.sw5e-source.json"),
        "{}\n",
        "utf8",
      );
      await writeFile(
        join(campaignPaths.imports, "Other.aaaaaaaa.2026_06_25T00_00_00_000Z.sw5e-source.json"),
        "{}\n",
        "utf8",
      );

      const result = await archiveLatestSourceImport(campaignPaths, {
        characterName: "New Name",
        sourceCharacterId,
        importedAt: new Date("2026-06-26T12:08:00.000Z"),
        source: {
          name: "New Name",
        },
      });
      const filenames = await readdir(campaignPaths.imports);

      expect(result.ok).toBe(true);
      expect(filenames.sort()).toEqual([
        "New_Name.9565c140.2026_06_26T12_08_00_000Z.sw5e-source.json",
        "Other.aaaaaaaa.2026_06_25T00_00_00_000Z.sw5e-source.json",
      ]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

const createTemporaryCampaignRoot = async (): Promise<string> => {
  return mkdtemp(join(tmpdir(), "sw5e-datapad-import-archive-"));
};
