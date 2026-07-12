import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getCampaignFolderPaths } from "./paths";
import {
  getDefaultWorkspaceState,
  readWorkspaceState,
  saveWorkspaceState,
} from "./workspace-state";

const fixedNow = "2026-07-04T00:00:00.000Z";

describe("workspace state storage", () => {
  it("returns a default workspace state when workspace.json is missing", async () => {
    const root = await createTemporaryCampaignRoot();
    const campaignPaths = getCampaignFolderPaths(root);

    try {
      const result = await readWorkspaceState(campaignPaths);

      expect(result).toEqual({
        ok: true,
        value: expect.objectContaining({
          schemaVersion: 1,
          openedCharacterIds: [],
          activeCharacterId: null,
          activeViewId: "overview",
          activeOverviewSubTabId: "stats",
        }),
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("reads a valid workspace state", async () => {
    const root = await createTemporaryCampaignRoot();
    const campaignPaths = getCampaignFolderPaths(root);
    const workspaceState = {
      schemaVersion: 1,
      openedCharacterIds: ["character-1", "character-2"],
      activeCharacterId: "character-2",
      activeViewId: "powers",
      activeOverviewSubTabId: "details",
      updatedAt: fixedNow,
    };

    try {
      await writeFile(
        campaignPaths.workspace,
        `${JSON.stringify(workspaceState, null, 2)}\n`,
        "utf8",
      );

      const result = await readWorkspaceState(campaignPaths);

      expect(result).toEqual({
        ok: true,
        value: workspaceState,
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("falls back to a default workspace state for invalid JSON shape", async () => {
    const root = await createTemporaryCampaignRoot();
    const campaignPaths = getCampaignFolderPaths(root);

    try {
      await writeFile(campaignPaths.workspace, '{"schemaVersion":999}\n', "utf8");

      const result = await readWorkspaceState(campaignPaths);

      expect(result).toEqual({
        ok: true,
        value: expect.objectContaining({
          schemaVersion: 1,
          openedCharacterIds: [],
          activeCharacterId: null,
          activeViewId: "overview",
          activeOverviewSubTabId: "stats",
        }),
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("saves pretty-printed workspace state", async () => {
    const root = await createTemporaryCampaignRoot();
    const campaignPaths = getCampaignFolderPaths(root);
    const workspaceState = {
      ...getDefaultWorkspaceState(fixedNow),
      openedCharacterIds: ["character-1"],
      activeCharacterId: "character-1",
      activeViewId: "saveLoad" as const,
    };

    try {
      const result = await saveWorkspaceState(campaignPaths, workspaceState);
      const content = await readFile(campaignPaths.workspace, "utf8");

      expect(result).toEqual({
        ok: true,
        value: workspaceState,
      });
      expect(content).toBe(`${JSON.stringify(workspaceState, null, 2)}\n`);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

const createTemporaryCampaignRoot = async (): Promise<string> => {
  return mkdtemp(join(tmpdir(), "sw5e-datapad-workspace-state-"));
};
