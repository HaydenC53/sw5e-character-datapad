import { useState } from "react";
import {
  BookOpen,
  Crosshair,
  FileJson,
  FolderOpen,
  Package,
  Sparkles,
  Star,
  User,
  type LucideIcon,
} from "lucide-react";

type CharacterTab = {
  id: string;
  name: string;
  meta: string;
  marker: string;
};

type ViewId = "overview" | "combat" | "inventory" | "powers" | "features" | "importExport";

type NavView = {
  id: ViewId;
  label: string;
  icon: LucideIcon;
};

const characterTabs: CharacterTab[] = [
  { id: "sav", name: "Sav", meta: "Sentinel 3", marker: "S3" },
  { id: "vera", name: "Vera Koss", meta: "Scholar 2", marker: "K2" },
  { id: "orrin", name: "Orrin Vane", meta: "Scout 4", marker: "V4" },
];

const navViews: NavView[] = [
  { id: "overview", label: "Overview", icon: User },
  { id: "combat", label: "Combat", icon: Crosshair },
  { id: "inventory", label: "Inventory", icon: Package },
  { id: "powers", label: "Powers", icon: Sparkles },
  { id: "features", label: "Features", icon: Star },
  { id: "importExport", label: "Import/Export", icon: FileJson },
];

const viewSummaries: Record<ViewId, string> = {
  overview: "Core identity, ability scores, quick resources, and current status.",
  combat: "HP, defenses, attacks, conditions, and table-facing combat actions.",
  inventory: "Equipment, credits, carried gear, charges, and equipped items.",
  powers: "Force and tech powers, points, save DCs, and concentration state.",
  features: "Class features, species traits, feats, boons, and custom notes.",
  importExport: "Raw SW5e imports, app-native exports, and source metadata.",
};

const overviewStats = [
  ["STR", "+1"],
  ["DEX", "+3"],
  ["CON", "+2"],
  ["INT", "+0"],
  ["WIS", "+1"],
  ["CHA", "+2"],
];

const viewReadouts: Record<ViewId, string[]> = {
  overview: ["AC 15", "HP 24 / 24", "Speed 30", "Prof +2"],
  combat: ["Temp HP 0", "Condition Clear", "Initiative +3", "Actions 5"],
  inventory: ["Credits 450", "Equipped 4", "Consumables 3", "Cargo Light"],
  powers: ["Force 5 / 5", "Tech 0 / 0", "Known 7", "Save DC 13"],
  features: ["Class 6", "Species 2", "Feats 1", "Boons 1"],
  importExport: ["Schema v1", "Revision 12", "Source Linked", "Export Ready"],
};

export function App() {
  const [campaignFolder, setCampaignFolder] = useState<string | null>(null);
  const [status, setStatus] = useState("No campaign folder selected");
  const [activeCharacterId, setActiveCharacterId] = useState(characterTabs[0].id);
  const [activeViewId, setActiveViewId] = useState<ViewId>("overview");

  const activeCharacter =
    characterTabs.find((character) => character.id === activeCharacterId) ?? characterTabs[0];
  const activeView = navViews.find((view) => view.id === activeViewId) ?? navViews[0];

  const handleSelectFolder = async (): Promise<void> => {
    if (!window.datapad) {
      setStatus("Desktop bridge is unavailable");
      return;
    }

    const selectedFolder = await window.datapad.selectCampaignFolder();

    if (!selectedFolder) {
      setStatus("Folder selection cancelled");
      return;
    }

    setCampaignFolder(selectedFolder);
    setStatus("Campaign folder ready");
  };

  return (
    <main className="app-shell" data-datapad-theme="kotor2">
      <section className="datapad-frame" aria-labelledby="app-title">
        <header className="datapad-header">
          <div>
            <p className="eyebrow">Local tactical character console</p>
            <h1 id="app-title">SW5e Character Datapad</h1>
          </div>
          <div className="datapad-toolbar" aria-label="Campaign actions">
            <button className="toolbar-action" type="button" onClick={handleSelectFolder}>
              <FolderOpen aria-hidden="true" size={17} />
              <span>Campaign Folder</span>
            </button>
            <span className="status-badge">{status}</span>
          </div>
        </header>

        <nav className="character-tabs" aria-label="Open characters">
          {characterTabs.map((character) => {
            const isActive = character.id === activeCharacterId;

            return (
              <button
                className="character-tab"
                data-active={isActive}
                key={character.id}
                type="button"
                onClick={() => setActiveCharacterId(character.id)}
              >
                <span className="tab-marker" aria-hidden="true">
                  {character.marker}
                </span>
                <span>
                  <strong>{character.name}</strong>
                  <small>{character.meta}</small>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="workspace-grid">
          <aside className="left-rail" aria-label="Character views">
            {navViews.map((view) => {
              const Icon = view.icon;
              const isActive = view.id === activeViewId;

              return (
                <button
                  className="left-nav-button"
                  data-active={isActive}
                  key={view.id}
                  type="button"
                  onClick={() => setActiveViewId(view.id)}
                >
                  <Icon aria-hidden="true" size={20} />
                  <span>{view.label}</span>
                </button>
              );
            })}
          </aside>

          <section className="content-panel" aria-labelledby="active-view-title">
            <div className="content-panel-header">
              <div>
                <p className="eyebrow">{activeCharacter.name}</p>
                <h2 id="active-view-title">{activeView.label}</h2>
              </div>
              <span className="status-badge">{activeCharacter.meta}</span>
            </div>

            <p className="panel-summary">{viewSummaries[activeViewId]}</p>

            <div className="readout-grid" aria-label={`${activeView.label} readouts`}>
              {viewReadouts[activeViewId].map((readout) => (
                <div className="readout-block" key={readout}>
                  <span>{readout}</span>
                </div>
              ))}
            </div>

            {activeViewId === "overview" ? (
              <div className="stat-strip" aria-label="Ability modifiers">
                {overviewStats.map(([label, value]) => (
                  <div className="stat-block" key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <div className="workspace-placeholder">
                <BookOpen aria-hidden="true" size={22} />
                <span>{activeView.label} workspace surface</span>
              </div>
            )}

            {campaignFolder ? (
              <div className="folder-readout">
                <span>Selected folder</span>
                <strong>{campaignFolder}</strong>
              </div>
            ) : null}
          </section>
        </div>
      </section>
    </main>
  );
}
