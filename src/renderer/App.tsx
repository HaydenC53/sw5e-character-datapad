import { useEffect, useState } from "react";
import { BookOpen, FolderOpen } from "lucide-react";
import type { CampaignFolderState } from "../shared/storage";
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

export function App() {
  const [campaignState, setCampaignState] = useState<CampaignFolderState | null>(null);
  const [activeCharacterId, setActiveCharacterId] = useState(characterTabs[0].id);
  const [activeViewId, setActiveViewId] = useState<ViewId>("overview");
  const [activeOverviewSubTabId, setActiveOverviewSubTabId] =
    useState<OverviewSubTabId>("stats");

  const activeCharacter = getActiveCharacter(activeCharacterId);
  const activeView = getActiveView(activeViewId);
  const campaignStatus = campaignState?.message ?? "Loading campaign folder...";
  const campaignFolder = campaignState?.folderPath;
  const savedCharacterSummary =
    campaignState?.status === "ready"
      ? getSavedCharacterSummary(campaignState.characters.length)
      : null;
  const campaignSecondaryStatus = [campaignFolder, savedCharacterSummary]
    .filter((value): value is string => Boolean(value))
    .join(" | ");

  useEffect(() => {
    let isCurrent = true;

    const loadCampaignState = async (): Promise<void> => {
      if (!window.datapad) {
        setCampaignState(DESKTOP_BRIDGE_UNAVAILABLE_STATE);
        return;
      }

      try {
        const loadedCampaignState = await window.datapad.getCampaignState();

        if (isCurrent) {
          setCampaignState(loadedCampaignState);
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

  const handleSelectFolder = async (): Promise<void> => {
    if (!window.datapad) {
      setCampaignState(DESKTOP_BRIDGE_UNAVAILABLE_STATE);
      return;
    }

    const selectedFolder = await window.datapad.selectCampaignFolder();
    setCampaignState(selectedFolder);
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
                    onClick={() => setActiveViewId(view.id)}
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
                onClick={() => setActiveOverviewSubTabId(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <section className="screen-content" aria-label={`${activeView.label} panel`}>
            {isSplitViewId(activeViewId) ? (
              <SplitPanel activeViewId={activeViewId} />
            ) : (
              <OverviewPanel
                activeCharacter={activeCharacter}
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

            <CharacterIdentity activeCharacter={activeCharacter} />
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

function SplitPanel({ activeViewId }: { activeViewId: SplitViewId }) {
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

function CharacterIdentity({ activeCharacter }: { activeCharacter: CharacterTab }) {
  return (
    <div className="identity-strip" aria-label="Active character">
      <div>
        <span>{activeCharacter.name}</span>
        <strong>{activeCharacter.classLine}</strong>
        <small>{activeCharacter.details}</small>
      </div>
      <div className="identity-portrait">{activeCharacter.portraitCode}</div>
    </div>
  );
}
