import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import {
  WORKSPACE_STATE_SCHEMA_VERSION,
  WorkspaceStateSchema,
  type WorkspaceState,
} from "../../shared/workspace";
import { logger } from "../logger";
import type { CampaignFolderPaths, WorkspaceStateResult } from "./types";

export const getDefaultWorkspaceState = (
  now = new Date().toISOString(),
): WorkspaceState => {
  return {
    schemaVersion: WORKSPACE_STATE_SCHEMA_VERSION,
    openedCharacterIds: [],
    activeCharacterId: null,
    activeViewId: "overview",
    activeOverviewSubTabId: "stats",
    updatedAt: now,
  };
};

export const readWorkspaceState = async (
  campaignPaths: CampaignFolderPaths,
): Promise<WorkspaceStateResult> => {
  try {
    const content = await readFile(campaignPaths.workspace, "utf8");
    const parsedWorkspace: unknown = JSON.parse(content);
    const validationResult = WorkspaceStateSchema.safeParse(parsedWorkspace);

    if (validationResult.success) {
      return {
        ok: true,
        value: validationResult.data,
      };
    }

    logger.warn("Workspace state file has an invalid shape.", {
      workspacePath: campaignPaths.workspace,
      issues: validationResult.error.issues,
    });

    return {
      ok: true,
      value: getDefaultWorkspaceState(),
    };
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") {
      return {
        ok: true,
        value: getDefaultWorkspaceState(),
      };
    }

    logger.warn("Unable to read workspace state.", {
      workspacePath: campaignPaths.workspace,
      error,
    });

    return {
      ok: true,
      value: getDefaultWorkspaceState(),
    };
  }
};

export const saveWorkspaceState = async (
  campaignPaths: CampaignFolderPaths,
  workspaceState: WorkspaceState,
): Promise<WorkspaceStateResult> => {
  const validationResult = WorkspaceStateSchema.safeParse(workspaceState);

  if (!validationResult.success) {
    logger.warn("Workspace state could not be saved because it is invalid.", {
      workspacePath: campaignPaths.workspace,
      issues: validationResult.error.issues,
    });

    return {
      ok: false,
      error: {
        code: "write-failed",
        message: "Workspace state is invalid.",
      },
    };
  }

  try {
    await mkdir(dirname(campaignPaths.workspace), { recursive: true });
    await writeFile(
      campaignPaths.workspace,
      `${JSON.stringify(validationResult.data, null, 2)}\n`,
      "utf8",
    );

    return {
      ok: true,
      value: validationResult.data,
    };
  } catch (error) {
    logger.error("Unable to save workspace state.", {
      workspacePath: campaignPaths.workspace,
      error,
    });

    return {
      ok: false,
      error: {
        code: "write-failed",
        message: "Unable to save workspace state.",
      },
    };
  }
};

const isNodeError = (error: unknown): error is NodeJS.ErrnoException => {
  return error instanceof Error && "code" in error;
};
