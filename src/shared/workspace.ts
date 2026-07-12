import { z } from "zod";
import type { CampaignStorageResult } from "./storage";

export const WORKSPACE_STATE_SCHEMA_VERSION = 1;

export const WorkspaceViewIdSchema = z.enum([
  "overview",
  "combat",
  "inventory",
  "powers",
  "features",
  "importExport",
  "saveLoad",
]);

export const WorkspaceOverviewSubTabIdSchema = z.enum([
  "stats",
  "skills",
  "saves",
  "details",
]);

export const WorkspaceStateSchema = z.object({
  schemaVersion: z.literal(WORKSPACE_STATE_SCHEMA_VERSION),
  openedCharacterIds: z.array(z.string()).default([]),
  activeCharacterId: z.string().nullable(),
  activeViewId: WorkspaceViewIdSchema,
  activeOverviewSubTabId: WorkspaceOverviewSubTabIdSchema,
  updatedAt: z.string(),
});

export type WorkspaceViewId = z.infer<typeof WorkspaceViewIdSchema>;

export type WorkspaceOverviewSubTabId = z.infer<
  typeof WorkspaceOverviewSubTabIdSchema
>;

export type WorkspaceState = z.infer<typeof WorkspaceStateSchema>;

export type WorkspaceStateResult = CampaignStorageResult<WorkspaceState>;
