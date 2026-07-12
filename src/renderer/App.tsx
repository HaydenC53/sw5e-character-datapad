import { useEffect, useState } from "react";
import { BookOpen, FileJson, FolderOpen, Save, Trash2, UserPlus } from "lucide-react";
import type {
  CampaignFolderState,
  StoredCharacterFile,
  StoredCharacterIndexEntry,
} from "../shared/storage";
import {
  WORKSPACE_STATE_SCHEMA_VERSION,
  type WorkspaceState,
  type WorkspaceViewId,
} from "../shared/workspace";
import {
  characterTabs,
  navViews,
  overviewDetailRows,
  overviewRows,
  overviewSaveColumns,
  overviewSaveRows,
  overviewStatColumns,
  overviewSkillColumns,
  overviewSkillRows,
  splitViewDetails,
  splitViewItems,
  subTabs,
  type CharacterTab,
  type NavView,
  type OverviewSubTabId,
  type SplitViewId,
  type ViewId,
} from "./data/placeholder";
import {
  clearDirtyCharacter,
  hasDirtyCharacters,
  markCharacterClean,
  pruneDirtyCharacters,
  type DirtyCharacterState,
} from "./workspace/dirty-state";

const DESKTOP_BRIDGE_UNAVAILABLE_STATE: CampaignFolderState = {
  status: "error",
  folderPath: null,
  paths: null,
  settings: null,
  characters: [],
  message: "Desktop bridge is unavailable.",
};

const getActiveCharacter = (activeCharacterId: string): CharacterTab => {
  return characterTabs.find((character) => character.id === activeCharacterId) ?? characterTabs[0];
};

const getActiveView = (activeViewId: ViewId): NavView => {
  return navViews.find((view) => view.id === activeViewId) ?? navViews[0];
};

const isSplitViewId = (viewId: ViewId): viewId is SplitViewId => {
  return viewId !== "overview";
};

type RestoredWorkspace = {
  openedCharacters: Record<string, StoredCharacterFile>;
  activeOpenedCharacterId: string | null;
  selectedSavedCharacterId: string | null;
  activeViewId: ViewId;
  activeOverviewSubTabId: OverviewSubTabId;
};

type WorkspaceSnapshotInput = {
  openedCharacters: Record<string, StoredCharacterFile>;
  activeOpenedCharacterId: string | null;
  activeViewId: ViewId;
  activeOverviewSubTabId: OverviewSubTabId;
};

const createWorkspaceState = ({
  openedCharacters,
  activeOpenedCharacterId,
  activeViewId,
  activeOverviewSubTabId,
}: WorkspaceSnapshotInput): WorkspaceState => {
  const openedCharacterIds = Object.keys(openedCharacters);
  const normalizedActiveCharacterId =
    activeOpenedCharacterId && openedCharacterIds.includes(activeOpenedCharacterId)
      ? activeOpenedCharacterId
      : null;

  return {
    schemaVersion: WORKSPACE_STATE_SCHEMA_VERSION,
    openedCharacterIds,
    activeCharacterId: normalizedActiveCharacterId,
    activeViewId,
    activeOverviewSubTabId,
    updatedAt: new Date().toISOString(),
  };
};

const normalizeWorkspaceViewId = (workspaceViewId: WorkspaceViewId): ViewId => {
  return workspaceViewId === "saveLoad" ? "importExport" : workspaceViewId;
};

const persistWorkspaceState = async (workspaceState: WorkspaceState): Promise<void> => {
  if (!window.datapad) {
    return;
  }

  try {
    await window.datapad.saveWorkspaceState(workspaceState);
  } catch {
    // Workspace persistence is best-effort and should not block normal datapad use.
  }
};

const restoreWorkspace = async (
  campaignState: CampaignFolderState,
): Promise<RestoredWorkspace | null> => {
  if (!window.datapad || campaignState.status !== "ready") {
    return null;
  }

  const workspaceResult = await window.datapad.getWorkspaceState();

  if (!workspaceResult.ok) {
    return null;
  }

  const availableCharacterIds = new Set(
    campaignState.characters.map((character) => character.id),
  );
  const restoredCharacterIds = Array.from(
    new Set(workspaceResult.value.openedCharacterIds),
  ).filter((characterId) => availableCharacterIds.has(characterId));
  const restoredCharacters: Record<string, StoredCharacterFile> = {};

  for (const characterId of restoredCharacterIds) {
    const loadResult = await window.datapad.loadStoredCharacter(characterId);

    if (loadResult.ok && availableCharacterIds.has(loadResult.value.character.id)) {
      restoredCharacters[loadResult.value.character.id] = loadResult.value;
    }
  }

  const openedCharacterIds = Object.keys(restoredCharacters);
  const activeOpenedCharacterId =
    workspaceResult.value.activeCharacterId &&
    openedCharacterIds.includes(workspaceResult.value.activeCharacterId)
      ? workspaceResult.value.activeCharacterId
      : openedCharacterIds[0] ?? null;
  const activeViewId = normalizeWorkspaceViewId(workspaceResult.value.activeViewId);
  const activeOverviewSubTabId = workspaceResult.value.activeOverviewSubTabId;

  return {
    openedCharacters: restoredCharacters,
    activeOpenedCharacterId,
    selectedSavedCharacterId:
    activeOpenedCharacterId ??
      getNextSelectedSavedCharacterId(
        campaignState,
        null,
        workspaceResult.value.activeCharacterId ?? undefined,
      ),
    activeViewId,
    activeOverviewSubTabId,
  };
};

export function App() {
  const [campaignState, setCampaignState] = useState<CampaignFolderState | null>(null);
  const [activeViewId, setActiveViewId] = useState<ViewId>("overview");
  const [activeOverviewSubTabId, setActiveOverviewSubTabId] =
    useState<OverviewSubTabId>("stats");
  const [selectedSavedCharacterId, setSelectedSavedCharacterId] = useState<string | null>(null);
  const [openedCharacters, setOpenedCharacters] = useState<Record<string, StoredCharacterFile>>(
    {},
  );
  const [activeOpenedCharacterId, setActiveOpenedCharacterId] = useState<string | null>(null);
  const [dirtyCharacters, setDirtyCharacters] = useState<DirtyCharacterState>({});
  const [isIdentitySwitcherOpen, setIsIdentitySwitcherOpen] = useState(false);
  const [isImportingCharacter, setIsImportingCharacter] = useState(false);
  const [isExportingCharacter, setIsExportingCharacter] = useState(false);
  const [isOpeningCharacter, setIsOpeningCharacter] = useState(false);
  const [isDeletingCharacter, setIsDeletingCharacter] = useState(false);
  const [importStatus, setImportStatus] = useState<{
    tone: "idle" | "success" | "error";
    message: string;
  }>({
    tone: "idle",
    message: "Save/load console standing by.",
  });

  const placeholderCharacter = getActiveCharacter(characterTabs[0].id);
  const activeView = getActiveView(activeViewId);
  const campaignStatus = campaignState?.message ?? "Loading campaign folder...";
  const campaignFolder = campaignState?.folderPath;
  const savedCharacterSummary =
    campaignState?.status === "ready"
      ? getSavedCharacterSummary(campaignState.characters.length)
      : null;
  const selectedSavedCharacter = getSelectedSavedCharacter(
    campaignState,
    selectedSavedCharacterId,
  );
  const savedCharacters = campaignState?.status === "ready" ? campaignState.characters : [];
  const activeOpenedCharacter = activeOpenedCharacterId
    ? openedCharacters[activeOpenedCharacterId] ?? null
    : null;
  const identityCharacter = getIdentityCharacter(
    placeholderCharacter,
    activeOpenedCharacter,
    selectedSavedCharacter,
  );
  const campaignSecondaryStatus = [campaignFolder, savedCharacterSummary]
    .filter((value): value is string => Boolean(value))
    .join(" | ");

  const saveWorkspaceSnapshot = async ({
    nextOpenedCharacters = openedCharacters,
    nextActiveOpenedCharacterId = activeOpenedCharacterId,
    nextActiveViewId = activeViewId,
    nextActiveOverviewSubTabId = activeOverviewSubTabId,
  }: {
    nextOpenedCharacters?: Record<string, StoredCharacterFile>;
    nextActiveOpenedCharacterId?: string | null;
    nextActiveViewId?: ViewId;
    nextActiveOverviewSubTabId?: OverviewSubTabId;
  } = {}): Promise<void> => {
    if (campaignState?.status !== "ready") {
      return;
    }

    await persistWorkspaceState(
      createWorkspaceState({
        openedCharacters: nextOpenedCharacters,
        activeOpenedCharacterId: nextActiveOpenedCharacterId,
        activeViewId: nextActiveViewId,
        activeOverviewSubTabId: nextActiveOverviewSubTabId,
      }),
    );
  };

  const confirmDirtyTransition = (
    characterIds: string[],
    message: string,
  ): boolean => {
    if (!hasDirtyCharacters(dirtyCharacters, characterIds)) {
      return true;
    }

    const confirmed = window.confirm(message);

    if (confirmed) {
      setDirtyCharacters((currentDirtyCharacters) =>
        characterIds.reduce(
          (nextDirtyCharacters, characterId) =>
            clearDirtyCharacter(nextDirtyCharacters, characterId),
          currentDirtyCharacters,
        ),
      );
    }

    return confirmed;
  };

  useEffect(() => {
    let isCurrent = true;

    const loadCampaignState = async (): Promise<void> => {
      if (!window.datapad) {
        setCampaignState(DESKTOP_BRIDGE_UNAVAILABLE_STATE);
        return;
      }

      try {
        const loadedCampaignState = await window.datapad.getCampaignState();
        const restoredWorkspace = await restoreWorkspace(loadedCampaignState);

        if (isCurrent) {
          setCampaignState(loadedCampaignState);

          if (restoredWorkspace) {
            setOpenedCharacters(restoredWorkspace.openedCharacters);
            setActiveOpenedCharacterId(restoredWorkspace.activeOpenedCharacterId);
            setActiveViewId(restoredWorkspace.activeViewId);
            setActiveOverviewSubTabId(restoredWorkspace.activeOverviewSubTabId);
            setSelectedSavedCharacterId(restoredWorkspace.selectedSavedCharacterId);
            setDirtyCharacters({});

            if (restoredWorkspace.activeOpenedCharacterId) {
              setImportStatus({
                tone: "success",
                message: "Workspace restored.",
              });
            }
          } else {
            setSelectedSavedCharacterId((currentSelectedId) =>
              getNextSelectedSavedCharacterId(loadedCampaignState, currentSelectedId),
            );
          }
        }
      } catch {
        if (isCurrent) {
          setCampaignState({
            ...DESKTOP_BRIDGE_UNAVAILABLE_STATE,
            message: "Unable to load campaign folder state.",
          });
        }
      }
    };

    void loadCampaignState();

    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    if (savedCharacters.length === 0) {
      setIsIdentitySwitcherOpen(false);
      setActiveOpenedCharacterId(null);
      setOpenedCharacters({});
      setDirtyCharacters({});
    }
  }, [savedCharacters.length]);

  useEffect(() => {
    if (savedCharacters.length === 0) {
      return;
    }

    const savedCharacterIds = new Set(savedCharacters.map((character) => character.id));

    setOpenedCharacters((currentOpenedCharacters) => {
      const nextOpenedCharacters = Object.fromEntries(
        Object.entries(currentOpenedCharacters).filter(([characterId]) =>
          savedCharacterIds.has(characterId),
        ),
      );

      return Object.keys(nextOpenedCharacters).length ===
        Object.keys(currentOpenedCharacters).length
        ? currentOpenedCharacters
        : nextOpenedCharacters;
    });

    setActiveOpenedCharacterId((currentActiveCharacterId) =>
      currentActiveCharacterId && savedCharacterIds.has(currentActiveCharacterId)
        ? currentActiveCharacterId
        : null,
    );
    setDirtyCharacters((currentDirtyCharacters) =>
      pruneDirtyCharacters(currentDirtyCharacters, savedCharacterIds),
    );
  }, [savedCharacters]);

  const handleSelectFolder = async (): Promise<void> => {
    if (!window.datapad) {
      setCampaignState(DESKTOP_BRIDGE_UNAVAILABLE_STATE);
      return;
    }

    if (
      !confirmDirtyTransition(
        Object.keys(openedCharacters),
        "Change campaign folders and discard unsaved character changes?",
      )
    ) {
      return;
    }

    const selectedFolder = await window.datapad.selectCampaignFolder();
    const didChangeCampaignFolder = selectedFolder.folderPath !== campaignState?.folderPath;

    setCampaignState(selectedFolder);

    if (didChangeCampaignFolder) {
      setOpenedCharacters({});
      setActiveOpenedCharacterId(null);
      setDirtyCharacters({});
      setIsIdentitySwitcherOpen(false);
    }

    setSelectedSavedCharacterId((currentSelectedId) =>
      getNextSelectedSavedCharacterId(selectedFolder, currentSelectedId),
    );
  };

  const handleOpenStoredCharacter = async (characterId: string): Promise<void> => {
    if (
      activeOpenedCharacterId &&
      activeOpenedCharacterId !== characterId &&
      !confirmDirtyTransition(
        [activeOpenedCharacterId],
        "Switch characters and discard unsaved changes?",
      )
    ) {
      return;
    }

    setSelectedSavedCharacterId(characterId);

    const cachedCharacter = openedCharacters[characterId];

    if (cachedCharacter) {
      setActiveOpenedCharacterId(characterId);
      setImportStatus({
        tone: "success",
        message: `${cachedCharacter.character.name} active.`,
      });
      void saveWorkspaceSnapshot({
        nextActiveOpenedCharacterId: characterId,
      });
      return;
    }

    if (!window.datapad) {
      setCampaignState(DESKTOP_BRIDGE_UNAVAILABLE_STATE);
      setImportStatus({
        tone: "error",
        message: "Desktop bridge is unavailable.",
      });
      return;
    }

    setIsOpeningCharacter(true);
    setImportStatus({
      tone: "idle",
      message: "Opening character.",
    });

    try {
      const loadResult = await window.datapad.loadStoredCharacter(characterId);

      if (!loadResult.ok) {
        setImportStatus({
          tone: "error",
          message: loadResult.error.message,
        });
        return;
      }

      const nextOpenedCharacters = {
        ...openedCharacters,
        [loadResult.value.character.id]: loadResult.value,
      };

      setOpenedCharacters(nextOpenedCharacters);
      setActiveOpenedCharacterId(loadResult.value.character.id);
      setDirtyCharacters((currentDirtyCharacters) =>
        markCharacterClean(currentDirtyCharacters, loadResult.value.character.id),
      );
      setSelectedSavedCharacterId(loadResult.value.character.id);
      setImportStatus({
        tone: "success",
        message: `${loadResult.value.character.name} opened.`,
      });
      void saveWorkspaceSnapshot({
        nextOpenedCharacters,
        nextActiveOpenedCharacterId: loadResult.value.character.id,
      });
    } catch {
      setImportStatus({
        tone: "error",
        message: "Character open failed.",
      });
    } finally {
      setIsOpeningCharacter(false);
    }
  };

  const handleSelectIdentityCharacter = async (characterId: string): Promise<void> => {
    setIsIdentitySwitcherOpen(false);
    await handleOpenStoredCharacter(characterId);
  };

  const handleImportCharacter = async (): Promise<void> => {
    if (!window.datapad) {
      setCampaignState(DESKTOP_BRIDGE_UNAVAILABLE_STATE);
      setImportStatus({
        tone: "error",
        message: "Desktop bridge is unavailable.",
      });
      return;
    }

    setIsImportingCharacter(true);
    setImportStatus({
      tone: "idle",
      message: "Import in progress.",
    });

    try {
      const importResult = await window.datapad.importCharacterFile();

      if (!importResult.ok) {
        setImportStatus({
          tone: importResult.error.code === "canceled" ? "idle" : "error",
          message: importResult.error.message,
        });
        return;
      }

      const characters = await window.datapad.listStoredCharacters();

      setCampaignState((currentCampaignState) =>
        currentCampaignState?.status === "ready"
          ? {
              ...currentCampaignState,
              characters,
              message: "Campaign folder ready.",
            }
          : currentCampaignState,
      );
      setSelectedSavedCharacterId((currentSelectedId) =>
        getNextSelectedSavedCharacterIdFromCharacters(
          characters,
          currentSelectedId,
          importResult.value.character.id,
        ),
      );
      setImportStatus({
        tone: "success",
        message: `${importResult.value.character.name} - ${importResult.value.character.classLine}`,
      });
    } catch {
      setImportStatus({
        tone: "error",
        message: "Character import failed.",
      });
    } finally {
      setIsImportingCharacter(false);
    }
  };

  const handleExportCharacter = async (): Promise<void> => {
    if (!window.datapad) {
      setCampaignState(DESKTOP_BRIDGE_UNAVAILABLE_STATE);
      setImportStatus({
        tone: "error",
        message: "Desktop bridge is unavailable.",
      });
      return;
    }

    const characterToExport = selectedSavedCharacter;

    if (!characterToExport) {
      setImportStatus({
        tone: "error",
        message: "No saved character is available to export.",
      });
      return;
    }

    setIsExportingCharacter(true);
    setImportStatus({
      tone: "idle",
      message: "Export in progress.",
    });

    try {
      const exportResult = await window.datapad.exportCharacterFile(characterToExport.id);

      if (!exportResult.ok) {
        setImportStatus({
          tone: exportResult.error.code === "canceled" ? "idle" : "error",
          message: exportResult.error.message,
        });
        return;
      }

      setImportStatus({
        tone: "success",
        message: `${exportResult.value.character.name} exported to ${exportResult.value.filename}`,
      });
    } catch {
      setImportStatus({
        tone: "error",
        message: "Character export failed.",
      });
    } finally {
      setIsExportingCharacter(false);
    }
  };

  const handleDeleteCharacter = async (): Promise<void> => {
    if (!window.datapad) {
      setCampaignState(DESKTOP_BRIDGE_UNAVAILABLE_STATE);
      setImportStatus({
        tone: "error",
        message: "Desktop bridge is unavailable.",
      });
      return;
    }

    const characterToDelete = selectedSavedCharacter;

    if (!characterToDelete) {
      setImportStatus({
        tone: "error",
        message: "No saved character is selected.",
      });
      return;
    }

    if (
      !confirmDirtyTransition(
        [characterToDelete.id],
        `Delete ${characterToDelete.name} and discard unsaved changes?`,
      )
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Move ${characterToDelete.name} to this campaign's trash folder?`,
    );

    if (!confirmed) {
      return;
    }

    setIsDeletingCharacter(true);
    setImportStatus({
      tone: "idle",
      message: "Deleting character.",
    });

    try {
      const deleteResult = await window.datapad.trashStoredCharacter(
        characterToDelete.filename,
      );

      if (!deleteResult.ok) {
        setImportStatus({
          tone: "error",
          message: deleteResult.error.message,
        });
        return;
      }

      const characters = await window.datapad.listStoredCharacters();
      const nextSelectedCharacterId = getNextSelectedSavedCharacterIdFromCharacters(
        characters,
        null,
      );
      const nextOpenedCharacters = Object.fromEntries(
        Object.entries(openedCharacters).filter(
          ([characterId]) => characterId !== characterToDelete.id,
        ),
      );
      const nextActiveOpenedCharacterId =
        activeOpenedCharacterId === characterToDelete.id ? null : activeOpenedCharacterId;

      setCampaignState((currentCampaignState) =>
        currentCampaignState?.status === "ready"
          ? {
              ...currentCampaignState,
              characters,
              message: "Campaign folder ready.",
            }
          : currentCampaignState,
      );
      setOpenedCharacters(nextOpenedCharacters);
      setActiveOpenedCharacterId(nextActiveOpenedCharacterId);
      setDirtyCharacters((currentDirtyCharacters) =>
        clearDirtyCharacter(currentDirtyCharacters, characterToDelete.id),
      );
      setSelectedSavedCharacterId(nextSelectedCharacterId);
      setIsIdentitySwitcherOpen(false);
      setImportStatus({
        tone: "success",
        message: `${characterToDelete.name} moved to trash.`,
      });
      void saveWorkspaceSnapshot({
        nextOpenedCharacters,
        nextActiveOpenedCharacterId,
      });
    } catch {
      setImportStatus({
        tone: "error",
        message: "Character delete failed.",
      });
    } finally {
      setIsDeletingCharacter(false);
    }
  };

  const handleSelectView = (viewId: ViewId): void => {
    setActiveViewId(viewId);
    void saveWorkspaceSnapshot({
      nextActiveViewId: viewId,
    });
  };

  const handleSelectOverviewSubTab = (overviewSubTabId: OverviewSubTabId): void => {
    setActiveOverviewSubTabId(overviewSubTabId);
    void saveWorkspaceSnapshot({
      nextActiveOverviewSubTabId: overviewSubTabId,
    });
  };

  return (
    <main className="app-shell" data-datapad-theme="kotor2">
      <section className="datapad-frame" aria-labelledby="app-title">
        <div className="datapad-screen">
          <header className="datapad-topbar">
            <div className="screen-title-pill">
              <span id="app-title">{activeView.screenTitle}</span>
            </div>

            <nav className="view-icon-tabs" aria-label="Datapad views">
              {navViews.map((view) => {
                const Icon = view.icon;
                const isActive = view.id === activeViewId;

                return (
                  <button
                    aria-label={view.label}
                    className="view-icon-tab"
                    data-active={isActive}
                    key={view.id}
                    title={view.label}
                    type="button"
                    onClick={() => handleSelectView(view.id)}
                  >
                    <Icon aria-hidden="true" size={28} strokeWidth={2.4} />
                  </button>
                );
              })}
            </nav>
          </header>

          <div className="subtab-strip" aria-label="Overview subtabs">
            {subTabs.map((tab) => (
              <button
                className="subtab-button"
                data-active={activeViewId === "overview" && tab.id === activeOverviewSubTabId}
                key={tab.id}
                type="button"
                onClick={() => handleSelectOverviewSubTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <section className="screen-content" aria-label={`${activeView.label} panel`}>
            {isSplitViewId(activeViewId) ? (
              <SplitPanel
                activeViewId={activeViewId}
                campaignState={campaignState}
                importStatus={importStatus}
                isImportingCharacter={isImportingCharacter}
                isExportingCharacter={isExportingCharacter}
                isOpeningCharacter={isOpeningCharacter}
                isDeletingCharacter={isDeletingCharacter}
                selectedSavedCharacter={selectedSavedCharacter}
                selectedSavedCharacterId={selectedSavedCharacterId}
                onSelectSavedCharacter={setSelectedSavedCharacterId}
                onImportCharacter={handleImportCharacter}
                onExportCharacter={handleExportCharacter}
                onOpenCharacter={handleOpenStoredCharacter}
                onDeleteCharacter={handleDeleteCharacter}
              />
            ) : (
              <OverviewPanel
                activeCharacter={identityCharacter}
                activeOverviewSubTabId={activeOverviewSubTabId}
              />
            )}
          </section>

          <footer className="datapad-footer">
            <button className="footer-action" type="button" onClick={handleSelectFolder}>
              <FolderOpen aria-hidden="true" size={17} />
              <span>Campaign Folder</span>
            </button>

            <div className="campaign-status">
              <span>{campaignStatus}</span>
              {campaignSecondaryStatus ? <strong>{campaignSecondaryStatus}</strong> : null}
            </div>

            <CharacterIdentity
              activeCharacter={identityCharacter}
              characters={savedCharacters}
              isOpen={isIdentitySwitcherOpen}
              selectedCharacterId={activeOpenedCharacterId ?? selectedSavedCharacter?.id ?? null}
              onSelectCharacter={handleSelectIdentityCharacter}
              onToggle={() => setIsIdentitySwitcherOpen((isOpen) => !isOpen)}
            />
          </footer>
        </div>
      </section>
    </main>
  );
}

function getSavedCharacterSummary(savedCharacterCount: number): string {
  if (savedCharacterCount === 0) {
    return "No saved characters yet";
  }

  if (savedCharacterCount === 1) {
    return "1 saved character";
  }

  return `${savedCharacterCount} saved characters`;
}

function getSelectedSavedCharacter(
  campaignState: CampaignFolderState | null,
  selectedSavedCharacterId: string | null,
): StoredCharacterIndexEntry | null {
  if (campaignState?.status !== "ready" || campaignState.characters.length === 0) {
    return null;
  }

  return (
    campaignState.characters.find((character) => character.id === selectedSavedCharacterId) ??
    campaignState.characters[0]
  );
}

function getNextSelectedSavedCharacterId(
  campaignState: CampaignFolderState | null,
  currentSelectedId: string | null,
  preferredCharacterId?: string,
): string | null {
  if (campaignState?.status !== "ready" || campaignState.characters.length === 0) {
    return null;
  }

  return getNextSelectedSavedCharacterIdFromCharacters(
    campaignState.characters,
    currentSelectedId,
    preferredCharacterId,
  );
}

function getNextSelectedSavedCharacterIdFromCharacters(
  characters: StoredCharacterIndexEntry[],
  currentSelectedId: string | null,
  preferredCharacterId?: string,
): string | null {
  if (characters.length === 0) {
    return null;
  }

  if (preferredCharacterId && characters.some((character) => character.id === preferredCharacterId)) {
    return preferredCharacterId;
  }

  if (currentSelectedId && characters.some((character) => character.id === currentSelectedId)) {
    return currentSelectedId;
  }

  return characters[0].id;
}

function getIdentityCharacter(
  activeCharacter: CharacterTab,
  activeOpenedCharacter: StoredCharacterFile | null,
  selectedSavedCharacter: StoredCharacterIndexEntry | null,
): CharacterTab {
  if (activeOpenedCharacter) {
    return getStoredCharacterIdentity(activeOpenedCharacter);
  }

  if (!selectedSavedCharacter) {
    return activeCharacter;
  }

  return {
    id: selectedSavedCharacter.id,
    name: selectedSavedCharacter.name,
    classLine: selectedSavedCharacter.classLine,
    details: selectedSavedCharacter.details,
    portraitCode: getCharacterInitials(selectedSavedCharacter.name),
  };
}

function getStoredCharacterIdentity(storedCharacter: StoredCharacterFile): CharacterTab {
  return {
    id: storedCharacter.character.id,
    name: storedCharacter.character.name,
    classLine: storedCharacter.character.summary.classLine,
    details: storedCharacter.character.summary.details,
    portraitCode: getCharacterInitials(storedCharacter.character.name),
  };
}

function getCharacterInitials(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return initials || "??";
}

function OverviewPanel({
  activeCharacter,
  activeOverviewSubTabId,
}: {
  activeCharacter: CharacterTab;
  activeOverviewSubTabId: OverviewSubTabId;
}) {
  if (activeOverviewSubTabId === "skills") {
    return <OverviewSkillsPanel />;
  }

  if (activeOverviewSubTabId === "saves") {
    return <OverviewSavesPanel />;
  }

  if (activeOverviewSubTabId === "details") {
    return <OverviewDetailsPanel />;
  }

  return <OverviewStatsPanel activeCharacter={activeCharacter} />;
}

function OverviewStatsPanel({ activeCharacter }: { activeCharacter: CharacterTab }) {
  return (
    <div className="overview-grid">
      <CharacterDossier activeCharacter={activeCharacter} />
      <StatsTable />
    </div>
  );
}

function CharacterDossier({ activeCharacter }: { activeCharacter: CharacterTab }) {
  return (
    <section className="holo-dossier" aria-label="Character dossier">
      <div className="dossier-stage">
        <div className="dossier-portrait">{activeCharacter.portraitCode}</div>
        <div className="dossier-scanline" />
      </div>

      <div className="dossier-readout">
        <span>{activeCharacter.name}</span>
        <strong>{activeCharacter.classLine}</strong>
        <small>{activeCharacter.details}</small>
      </div>
    </section>
  );
}

function StatsTable() {
  return (
    <section className="kotor-stat-table" aria-label="Character statistics">
      <div className="stat-table-header">
        {overviewStatColumns.map((column) => (
          <span key={column}>{column}</span>
        ))}
      </div>
      {overviewRows.map((row, index) => {
        const previousRow = overviewRows[index - 1];
        const groupStart = Boolean(previousRow && previousRow.group !== row.group);

        return <StatTableRow groupStart={groupStart} key={row.label} row={row} />;
      })}
    </section>
  );
}

function StatTableRow({
  groupStart,
  row,
}: {
  groupStart: boolean;
  row: (typeof overviewRows)[number];
}) {
  return (
    <div className="stat-table-row" data-group-start={groupStart}>
      <span>{row.label}</span>
      {row.value ? (
        <strong className="stat-table-wide">{row.value}</strong>
      ) : (
        <>
          <strong>{row.score}</strong>
          <strong>{row.modifier}</strong>
        </>
      )}
    </div>
  );
}

function OverviewSkillsPanel() {
  return (
    <div className="overview-table-panel" aria-label="Skill overview">
      <div className="overview-table-header overview-table-row--five">
        {overviewSkillColumns.map((column) => (
          <span key={column}>{column}</span>
        ))}
      </div>
      {overviewSkillRows.map((skill) => (
        <div className="overview-table-row overview-table-row--five" key={skill.name}>
          <span>{skill.name}</span>
          <strong>{skill.ability}</strong>
          <strong>{skill.rank}</strong>
          <strong>{skill.bonus}</strong>
          <strong>{skill.total}</strong>
        </div>
      ))}
    </div>
  );
}

function OverviewSavesPanel() {
  return (
    <div className="overview-table-panel" aria-label="Saving throw overview">
      <div className="overview-table-header overview-table-row--four">
        {overviewSaveColumns.map((column) => (
          <span key={column}>{column}</span>
        ))}
      </div>
      {overviewSaveRows.map((save) => (
        <div className="overview-table-row overview-table-row--four" key={save.name}>
          <span>{save.name}</span>
          <strong>{save.ability}</strong>
          <strong>{save.bonus}</strong>
          <strong>{save.proficient ? "Trained" : "Base"}</strong>
        </div>
      ))}
    </div>
  );
}

function OverviewDetailsPanel() {
  return (
    <div className="overview-detail-grid" aria-label="Character details">
      {overviewDetailRows.map((detail) => (
        <div className="overview-detail-row" key={detail.label}>
          <span>{detail.label}</span>
          <strong>{detail.value}</strong>
        </div>
      ))}
    </div>
  );
}

function SplitPanel({
  activeViewId,
  campaignState,
  importStatus,
  isImportingCharacter,
  isExportingCharacter,
  isOpeningCharacter,
  isDeletingCharacter,
  selectedSavedCharacter,
  selectedSavedCharacterId,
  onSelectSavedCharacter,
  onImportCharacter,
  onExportCharacter,
  onOpenCharacter,
  onDeleteCharacter,
}: {
  activeViewId: SplitViewId;
  campaignState: CampaignFolderState | null;
  importStatus: {
    tone: "idle" | "success" | "error";
    message: string;
  };
  isImportingCharacter: boolean;
  isExportingCharacter: boolean;
  isOpeningCharacter: boolean;
  isDeletingCharacter: boolean;
  selectedSavedCharacter: StoredCharacterIndexEntry | null;
  selectedSavedCharacterId: string | null;
  onSelectSavedCharacter: (characterId: string) => void;
  onImportCharacter: () => Promise<void>;
  onExportCharacter: () => Promise<void>;
  onOpenCharacter: (characterId: string) => Promise<void>;
  onDeleteCharacter: () => Promise<void>;
}) {
  if (activeViewId === "importExport") {
    return (
      <ImportExportPanel
        campaignState={campaignState}
        importStatus={importStatus}
        isImportingCharacter={isImportingCharacter}
        isExportingCharacter={isExportingCharacter}
        isOpeningCharacter={isOpeningCharacter}
        isDeletingCharacter={isDeletingCharacter}
        selectedSavedCharacter={selectedSavedCharacter}
        selectedSavedCharacterId={selectedSavedCharacterId}
        onSelectSavedCharacter={onSelectSavedCharacter}
        onImportCharacter={onImportCharacter}
        onExportCharacter={onExportCharacter}
        onOpenCharacter={onOpenCharacter}
        onDeleteCharacter={onDeleteCharacter}
      />
    );
  }

  const items = splitViewItems[activeViewId];

  return (
    <div className="split-panel-grid">
      <section className="kotor-list-panel" aria-label="Placeholder item list">
        {items.map((item, index) => (
          <button className="kotor-list-row" data-active={index === 0} key={item} type="button">
            <BookOpen aria-hidden="true" size={18} />
            <span>{item}</span>
          </button>
        ))}
      </section>

      <section className="kotor-detail-panel" aria-label="Placeholder details">
        <div className="detail-title">{items[0]}</div>
        <p>{splitViewDetails[activeViewId]}</p>
      </section>
    </div>
  );
}

function ImportExportPanel({
  campaignState,
  importStatus,
  isImportingCharacter,
  isExportingCharacter,
  isOpeningCharacter,
  isDeletingCharacter,
  selectedSavedCharacter,
  selectedSavedCharacterId,
  onSelectSavedCharacter,
  onImportCharacter,
  onExportCharacter,
  onOpenCharacter,
  onDeleteCharacter,
}: {
  campaignState: CampaignFolderState | null;
  importStatus: {
    tone: "idle" | "success" | "error";
    message: string;
  };
  isImportingCharacter: boolean;
  isExportingCharacter: boolean;
  isOpeningCharacter: boolean;
  isDeletingCharacter: boolean;
  selectedSavedCharacter: StoredCharacterIndexEntry | null;
  selectedSavedCharacterId: string | null;
  onSelectSavedCharacter: (characterId: string) => void;
  onImportCharacter: () => Promise<void>;
  onExportCharacter: () => Promise<void>;
  onOpenCharacter: (characterId: string) => Promise<void>;
  onDeleteCharacter: () => Promise<void>;
}) {
  const canImport =
    Boolean(window.datapad) &&
    campaignState?.status === "ready" &&
    !isImportingCharacter &&
    !isExportingCharacter &&
    !isOpeningCharacter &&
    !isDeletingCharacter;
  const canOpen =
    Boolean(window.datapad) &&
    campaignState?.status === "ready" &&
    Boolean(selectedSavedCharacter) &&
    !isImportingCharacter &&
    !isExportingCharacter &&
    !isOpeningCharacter &&
    !isDeletingCharacter;
  const canExport =
    Boolean(window.datapad) &&
    campaignState?.status === "ready" &&
    Boolean(selectedSavedCharacter) &&
    !isImportingCharacter &&
    !isExportingCharacter &&
    !isOpeningCharacter &&
    !isDeletingCharacter;
  const canDelete =
    Boolean(window.datapad) &&
    campaignState?.status === "ready" &&
    Boolean(selectedSavedCharacter) &&
    !isImportingCharacter &&
    !isExportingCharacter &&
    !isOpeningCharacter &&
    !isDeletingCharacter;
  const savedCharacters = campaignState?.status === "ready" ? campaignState.characters : [];

  return (
    <div className="split-panel-grid transfer-console-grid">
      <section className="kotor-list-panel transfer-action-panel" aria-label="Save/load actions">
        <div className="save-load-actions">
          <button
            className="kotor-list-row"
            disabled={!canImport}
            type="button"
            onClick={() => {
              void onImportCharacter();
            }}
          >
            <FileJson aria-hidden="true" size={18} />
            <span>{isImportingCharacter ? "Loading" : "Load SW5e JSON"}</span>
          </button>

          <button
            className="kotor-list-row"
            disabled={!canOpen}
            type="button"
            onClick={() => {
              if (selectedSavedCharacter) {
                void onOpenCharacter(selectedSavedCharacter.id);
              }
            }}
          >
            <UserPlus aria-hidden="true" size={18} />
            <span>{isOpeningCharacter ? "Opening" : "Open Character"}</span>
          </button>
        </div>

        <div className="saved-character-panel">
          <div className="save-load-section-label">Saved Characters</div>

          <div className="datapad-scroll-frame saved-character-scroll-frame">
            <div
              className="datapad-scroll-region saved-character-list"
              aria-label="Saved characters"
            >
              {savedCharacters.length > 0 ? (
                savedCharacters.map((character) => (
                  <button
                    className="saved-character-row"
                    data-active={character.id === selectedSavedCharacter?.id}
                    key={character.id}
                    type="button"
                    onClick={() => onSelectSavedCharacter(character.id)}
                  >
                    <span>{character.name}</span>
                    <strong>{character.classLine}</strong>
                    <small>{character.details}</small>
                  </button>
                ))
              ) : (
                <div className="saved-character-empty">No saved characters</div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="kotor-detail-panel transfer-status-panel" aria-label="Save/load status">
        <div className="detail-title">Save/Load Console</div>
        <div className="transfer-status-readout save-load-readout" data-tone={importStatus.tone}>
          {selectedSavedCharacter ? (
            <div className="selected-save-readout">
              <span>{selectedSavedCharacter.name}</span>
              <strong>{selectedSavedCharacter.classLine}</strong>
              <small>{selectedSavedCharacter.details}</small>
            </div>
          ) : (
            <span>{importStatus.message}</span>
          )}

          <div className="save-load-selected-actions">
            <button
              className="kotor-list-row"
              disabled={!canOpen}
              type="button"
              onClick={() => {
                if (selectedSavedCharacter) {
                  void onOpenCharacter(selectedSavedCharacter.id);
                }
              }}
            >
              <UserPlus aria-hidden="true" size={18} />
              <span>{isOpeningCharacter ? "Opening" : "Open"}</span>
            </button>
            <button
              className="kotor-list-row"
              disabled={!canExport}
              type="button"
              onClick={() => {
                void onExportCharacter();
              }}
            >
              <Save aria-hidden="true" size={18} />
              <span>{isExportingCharacter ? "Saving" : "Save"}</span>
            </button>
            <button
              className="kotor-list-row"
              disabled={!canDelete}
              type="button"
              onClick={() => {
                void onDeleteCharacter();
              }}
            >
              <Trash2 aria-hidden="true" size={18} />
              <span>{isDeletingCharacter ? "Deleting" : "Delete"}</span>
            </button>
          </div>

          {selectedSavedCharacter ? null : (
            <strong>{campaignState?.message ?? "Campaign folder loading."}</strong>
          )}
        </div>
      </section>
    </div>
  );
}

function CharacterIdentity({
  activeCharacter,
  characters,
  isOpen,
  selectedCharacterId,
  onSelectCharacter,
  onToggle,
}: {
  activeCharacter: CharacterTab;
  characters: StoredCharacterIndexEntry[];
  isOpen: boolean;
  selectedCharacterId: string | null;
  onSelectCharacter: (characterId: string) => Promise<void>;
  onToggle: () => void;
}) {
  const canSwitch = characters.length > 0;

  return (
    <div className="identity-switcher">
      {isOpen && canSwitch ? (
        <div className="identity-switcher-menu" aria-label="Saved character switcher">
          <div className="datapad-scroll-frame identity-switcher-scroll-frame">
            <div className="datapad-scroll-region identity-switcher-list">
              {characters.map((character) => (
                <button
                  className="identity-switcher-row"
                  data-active={character.id === selectedCharacterId}
                  key={character.id}
                  type="button"
                  onClick={() => {
                    void onSelectCharacter(character.id);
                  }}
                >
                  <div>
                    <span>{character.name}</span>
                    <strong>{character.classLine}</strong>
                    <small>{character.details}</small>
                  </div>
                  <div className="identity-portrait identity-portrait-small">
                    {getCharacterInitials(character.name)}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <button
        className="identity-strip"
        type="button"
        aria-expanded={isOpen && canSwitch}
        aria-label="Active character"
        disabled={!canSwitch}
        onClick={onToggle}
      >
        <div>
          <span>{activeCharacter.name}</span>
          <strong>{activeCharacter.classLine}</strong>
          <small>{activeCharacter.details}</small>
        </div>
        <div className="identity-portrait">{activeCharacter.portraitCode}</div>
      </button>
    </div>
  );
}
