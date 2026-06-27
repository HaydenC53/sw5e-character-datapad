import { useState } from "react";

export function App() {
  const [campaignFolder, setCampaignFolder] = useState<string | null>(null);
  const [status, setStatus] = useState("No campaign folder selected");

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
    <main className="app-shell">
      <section className="datapad-frame" aria-labelledby="app-title">
        <header className="datapad-header">
          <div>
            <p className="eyebrow">Local tactical character console</p>
            <h1 id="app-title">SW5e Character Datapad</h1>
          </div>
          <span className="status-badge">{status}</span>
        </header>

        <section className="setup-panel">
          <div>
            <p className="eyebrow">First start</p>
            <h2>Select a campaign folder</h2>
            <p>
              This shell is ready for Phase 1 UI work. Character storage and
              import behavior will land in later chunks.
            </p>
          </div>

          <button className="primary-action" type="button" onClick={handleSelectFolder}>
            Select Folder
          </button>

          {campaignFolder ? (
            <div className="folder-readout">
              <span>Selected folder</span>
              <strong>{campaignFolder}</strong>
            </div>
          ) : null}
        </section>
      </section>
    </main>
  );
}
