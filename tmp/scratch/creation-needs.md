# What I Need To Know To Help Create SW5e Beyond

This scratch document translates `tmp/docs/design.md` into the decisions, inputs, and unknowns I would want clarified while helping build the app. The design doc is already strong enough to start implementation; these notes are about making the build faster, reducing rework, and deciding where to be strict versus flexible.

## 1. Product Direction

### Must know before or during scaffold

- What should the first usable version be called in the UI?
  - The package placeholder is `sw5e-beyond`.
  - Working names include `SW5e Local Sheet`, `Holosheet`, `Datapad5e`, `Republic Datapad`, `Holocron Sheet`, and `SW5e Character Datapad`.
- Is the first release mainly for one player managing their own characters, or should it already feel GM-friendly for inspecting imported characters?
- Should the app prioritize desktop/tablet at the table, mobile phone use, or both from day one?
- Should the initial design feel more like a practical character sheet, a Star Wars datapad, or a neutral utility app with light SW5e flavor?
- Are there any branding or legal constraints around the words `SW5e`, `Star Wars`, or public distribution?

### Safe default

Start with a practical sheet-first UI with restrained Star Wars datapad styling. Optimize for desktop and tablet first, while keeping mobile responsive.

## 2. MVP Scope

### Must know to keep the first build focused

- Should the first implemented milestone match the suggested first Codex task exactly?
  - Scaffold
  - Character schema
  - Local storage
  - Character list
  - Create/edit identity
  - Ability score editor
  - Basic derived stats
  - HP/temp HP tracking
  - JSON import/export
  - Level 3 Sentinel fixture
- Should combat, inventory, features, powers, and rest helpers be included immediately, or staged after the base character manager works?
- Is dice rolling explicitly out of MVP, or should a small parser be included early because it affects UI patterns?
- Should Playwright be wired in during the scaffold even if only one smoke test exists?

### Safe default

Build the first milestone exactly as the first suggested Codex task describes, with Vitest coverage for rules and one browser smoke test. Defer dice rolling until the sheet can create, edit, persist, export, and import a character.

## 3. SW5e Rules And Content

### Must know for accurate sample content

- Which SW5e rules/content version should the sample data follow?
- Can we include SW5e class, species, feature, equipment, and power names directly in local sample content?
- Do you already have a preferred source for sample Sentinel progression, features, and powers?
- For the level 3 Sentinel fixture, what exact character should it represent?
  - Species
  - Background
  - Archetype
  - Ability scores
  - HP
  - Armor/equipment
  - Force/Tech powers
  - Features
  - Proficiencies
- Should the app ship with only invented/minimal sample data at first to avoid content licensing concerns?
- Should content packs preserve original source references, page links, or source names?

### Safe default

Use a minimal sample content pack with enough hand-authored placeholder data to exercise the architecture. Keep manual entry prominent and avoid pretending the app has complete SW5e coverage.

## 4. Character Data Model

### Must know before schemas stabilize

- Are character documents intended to be stable long-term once users start exporting files?
- Should all unknown/custom imported fields be preserved, and if so where?
- Should notes be one free-text field, multiple typed notes, or both?
- Should character history record every edit, only major events, or only level-up/rest/import events?
- Should runtime state and build state be editable in the same form, or visually separated?
- Should there be a strict distinction between content-backed features and custom/manual features in the UI?
- Should character portraits be local file blobs, external URLs, or postponed?

### Safe default

Create a canonical character schema early, keep it conservative, and preserve extensibility through `customProperties`, custom features, custom powers, notes, and overrides. Record major events first, not every keystroke.

## 5. Manual Overrides

### Must know for UX

- Which derived values need visible override controls in the first version?
  - Armor class
  - Max HP
  - Speed
  - Proficiency bonus
  - Force save DC
  - Tech save DC
  - Skill bonuses
  - Saving throw bonuses
- Should an override require a reason, or merely allow one?
- Should overrides show an explanation breakdown inline, in a popover, or in an expandable details panel?
- Should warnings require an explicit "GM approved" acknowledgement before proceeding?

### Safe default

Require a short reason for overrides and show overridden values with a clear badge plus an expandable explanation. Make most validation warnings non-blocking.

## 6. Import And Export

### Must know for file behavior

- Should exports be pretty-printed JSON for human inspection, compact JSON, or both?
- Should the export filename be generated from character name, revision, and date?
- What should happen when importing a file with the same character ID?
  - Replace local copy
  - Import as new copy
  - Ask every time
- Should import support drag-and-drop in the first UI?
- Should older schema imports be supported immediately, or should the migration framework exist with only version 1 for now?
- Do we need a "backup all characters" export in MVP, or only single-character export?

### Safe default

Export pretty JSON as `.sw5echar.json`, ask before replacing a same-ID character, always offer "import as copy", and create the migration framework even if only schema version 1 exists.

## 7. Local Storage And Offline Behavior

### Must know for persistence

- Should data autosave on every edit, save only when the user clicks a button, or both?
- Should the app warn before closing with unsaved changes?
- Should settings and content packs be exportable/backed up?
- Should there be a visible local data management screen?
- Is IndexedDB enough, or is a Tauri/Electron wrapper likely soon enough to affect storage choices?

### Safe default

Use IndexedDB via Dexie, autosave character edits with clear updated timestamps, and keep explicit export/backup actions visible.

## 8. UI And Workflow

### Must know for layout

- Should the first screen be a character list, the last opened character, or a split list/sheet view?
- Should tabs match the design doc exactly, or should MVP start with fewer tabs?
- Should editing happen inline on the sheet or in modal/drawer forms?
- Should character creation be a guided wizard or a simple editable sheet with required fields?
- Should the app support multiple open characters, or one active character at a time?
- Are keyboard shortcuts desired for table play?

### Safe default

Start with a sidebar character list and a single active character sheet. Use tabs, but keep MVP tabs limited to Overview, Combat, Inventory, Features, Powers, and Import/Export. Prefer inline editing for common table actions like HP and resources.

## 9. Level-Up Assistant

### Must know before the second milestone

- Which class should be supported first?
  - The handoff suggests Sentinel.
- Which level transition should the browser test cover?
  - Example: level 3 to level 4.
- What choices should the sample class progression require?
  - Powers known
  - Features
  - Feat or ability score increase
  - Archetype selection
- Should the level-up assistant mutate the character only after final review?
- Should failed prerequisites block level-up or only warn?
- Should a level-up session be saved if the user leaves midway?

### Safe default

Support one Sentinel level-up path using sample content, save a pending session, present all changes for review, then write a history event only when applied.

## 10. Rest Automation

### Must know for table behavior

- Should short rest and long rest summaries be required confirmations, or optional via settings?
- Should temp HP clear on short rest, long rest, both, or only by setting?
- Should conditions ever clear automatically?
- Should hit dice spending include dice rolling in MVP, or manual numeric HP recovery only?

### Safe default

Manual-first rest helpers: show before/after summaries, restore resources by `resetOn`, clear death saves on long rest, clear temp HP on long rest by default, and leave conditions unchanged unless selected.

## 11. Testing Expectations

### Must know to define done

- Is the priority fast iteration with focused unit tests, or high confidence with broader browser coverage from the start?
- Should CI be set up now, or just local test scripts?
- Are fixture files part of the public contract and reviewed like schemas?
- Should import/export compatibility tests snapshot exact JSON output?

### Safe default

Add Vitest for pure rules, schema validation, import/export, and rest logic. Add Playwright smoke coverage for create/edit/export/import once the UI exists.

## 12. Development Environment

### Must know before installing/scaffolding

- Is Node already available, and which package manager should be used?
  - npm
  - pnpm
  - yarn
- Should this be a workspace monorepo from the start?
- Are dependency versions flexible, or should we pin exact versions?
- Should generated lockfiles be committed?
- Should the project target browser-only PWA first, or leave immediate room for Tauri/Electron?

### Safe default

Use npm unless the repo already indicates another package manager. Set up workspaces for `apps/*` and `packages/*`, commit the lockfile, and keep the app browser/PWA-first.

## 13. Biggest Risks

- Trying to encode the entire SW5e ruleset before the manual sheet is useful.
- Letting imported third-party data shapes become the app's internal character model.
- Underbuilding overrides and custom entries, which are central to the product philosophy.
- Overbuilding level-up automation before content pack shape is proven.
- Making the UI attractive but too slow for table play.
- Forgetting that export/import is part of the trust model for a local-only app.

## 14. Recommended First Conversation

If we were about to start building, I would first ask these:

1. Should I implement the exact first Codex task from the handoff as milestone one?
2. Which package manager should I use?
3. What should the app be called in the UI for now?
4. Can the sample content use real SW5e names/rules snippets, or should it use minimal placeholder content?
5. Do you want the first UI optimized mainly for desktop/tablet play?
6. Should edits autosave immediately?
7. Should the first level-up path be Sentinel level 3 to 4?

## 15. My Suggested Starting Defaults

- App name: `SW5e Character Datapad`.
- Package/app id: `sw5e-beyond`.
- Stack: Vite, React, TypeScript, Zod, Dexie, Zustand, Vitest, Playwright.
- Storage: IndexedDB with JSON export/import.
- Architecture: monorepo with independent schema/rules packages.
- MVP tabs: Overview, Combat, Inventory, Features, Powers, Import/Export.
- Rules posture: manual-first, warnings over blockers, visible overrides.
- Sample data: minimal Sentinel-oriented content pack and one level 3 fixture.
- Tests: rules unit tests first, then browser smoke tests for core flows.

## 16. Decision Log

This section will be updated as questions are answered.

### Confirmed Decisions

- App/UI name: `SW5e Character Datapad`.
- The overall project will be renamed to match `SW5e Character Datapad`.
- First version serves both players and the GM equally.
- GM workflow is important: the GM should be able to ingest player-exported character data on demand, such as at the end of each session.
- The GM should be able to switch between multiple characters easily.
- The UI should use a tabular/multi-character workflow for swapping between character records.
- Primary platform target: desktop/laptop only for the first version.
- Visual inspiration: `Knights of the Old Republic II` interface look and feel.
- First milestone should follow the handoff's first Codex task.
- Package manager: `npm`.
- Sample/content data can use real SW5e content.
- Importing a character with a matching ID should ask each time, with details about what is different.
- Importing an older revision over a newer local character should ask each time, with details about what is different.
- The app should use one interface rather than separate `Player Mode` and `GM Mode`.
- A regular player should not be prevented from managing multiple character sheets.
- The app accepts some risk of player-side number fudging in favor of flexibility and local ownership.
- The app does not need to preserve historical import snapshots in version 1.
- Character edits should use explicit save rather than universal autosave.
- Navigation with unsaved changes may prompt the user to save before leaving the current screen.
- Multi-character switching should use browser-like tabs.
- Character tabs should show the character name and ideally an icon indicating class.
- Version 1 should support deleting characters.
- Deletion can be softened with an option/reminder to export the character to a save file before deletion.
- Character tabs should represent persistently stored character records, supporting a `pick up where you left off` workflow.
- Electron should be considered as a possible wrapper if the persistent desktop-app experience becomes important enough.
- Unsaved changes should be obvious to the user, but the exact visual treatment is not fixed yet.
- Saves should be individual, not global, to reduce accidental saves.
- Export/import should live in the Import/Export tab rather than being exposed everywhere.
- Delete confirmation should include a one-click `export first` action.
- KOTOR 2 inspiration should focus especially on the overall palette and making the background feel like a datapad.
- Initial user mockup exists at `tmp/docs/design-idea.png`.
- Mockup layout direction: large datapad frame, top browser-like character tabs, left-side section navigation, large active content panel, and arrow-style controls for overflow/collapse/navigation.
- Electron should be part of the plan because the app is intended to be relied on for managing campaign characters locally.
- Desktop persistence should be treated as a first-class requirement, not merely a browser convenience.
- Storage should be abstracted behind a repository/service layer so persistence details do not leak through the UI.
- Browser/PWA may still be useful during development, but the product target is a local desktop app.
- Remembering the last active character is desirable if easy.
- Remembering both the last active character and active view is nice to have, but last character alone is acceptable.
- Top character tabs should probably represent currently opened character contexts, not necessarily every saved character at once.
- The app should likely include an additional `all saved characters` screen or button where users can browse stored characters and open them into the tabbed work area.
- Top bar is the character context switcher.
- Left navigation is the active character's view switcher.
- The main content panel shows the selected view for the active character.
- Example: if `Char 1` is active and `Inventory` is selected, the panel shows Char 1 inventory; switching to `Char 2` keeps the inventory view but changes context to Char 2 inventory.
- Switching views or character contexts should prompt for unsaved changes.
- The exact `Level Up` view is still open to design and may or may not be needed as a dedicated first-version view.
- Visual assets, textures, and stronger art direction are allowed if they make the datapad interface feel stronger.
- Opened character tabs should persist across app close/reopen.
- Character-tab overflow should be dynamic based on available window width rather than a fixed tab count.
- The `all saved characters` browser can be a modal for version 1.
- Saved-character browser should show character name, player name, class/level, species, last modified, and import/export revision.
- Unsaved-change prompts should offer `Save`, `Discard`, and `Cancel`.
- Any character change should dirty the active character; switching either left-nav views or top character contexts should prompt if there are unsaved changes.
- Milestone one left-nav views: `Stat Sheet`, `Combat`, `Inventory`, `Powers`, `Features`, and `Import/Export`.
- Level-up functionality is still required later, likely milestone two, but should not block the first basic character manager.
- CSS should be structured for reuse and extension instead of one-off classes for every new component.
- Establish reusable UI primitives/tokens early, such as datapad panels, buttons, tabs, field groups, status badges, and layout regions.
- Avoid shortcut styling that would make later KOTOR/datapad visual refinement painful.
- Theme: dark only. Do not include light theme or system theme support in version 1.
- Styling approach should be chosen for long-term UI maintainability and visual quality. Plain CSS with variables/primitives is acceptable; frameworks are only desirable if they provide a clear design or implementation edge.
- Version 1 can include simple placeholder icons for class tabs, left navigation, save/delete/import/export, etc.
- User will source better icon assets later.
- Do not create the level 3 Sentinel fixture yet.
- The user intends to create/export a real character from the online SW5e character creation tool, then use that to test import and UI behavior.
- First workflow priority is loading/editing/importing characters from the online SW5e tool, not creating full characters manually from scratch.
- Blank character creation can be deferred unless online-tool import proves insufficient.
- `Overview` is the preferred name for the first left-nav view.
- Overview should behave similarly to KOTOR's player screen: core stats, modifiers, and related character summary data.
- Skills can live inside Overview as a sub-tab or sub-view rather than as a separate left-nav item initially.
- Updated mockup adds sub-tabs inside the active main panel, such as `Stats` and `Skills`, with the selected left-nav item visually highlighted.
- HP and temporary HP should live on the Overview page under the `Stats` sub-tab for now.
- The SW5e online character tool can export JSON, Foundry VTT, and Roll20 formats.
- Version 1 should only support importing the online tool's JSON export.
- A real sample online-tool JSON export exists at `tmp/sample/sav.json`.
- Current sample character: `Sav`, a level 3 Consular.
- The sample export includes top-level fields such as `name`, `id`, `userId`, `builderVersion`, `species`, `classes`, `baseAbilityScores`, `background`, `characteristics`, `equipment`, `currentStats`, `tweaks`, custom arrays, `settings`, `notes`, `createdAt`, `changedAt`, and `localId`.
- The online-tool export's `id` field may be unique to the character and should be investigated for matching/re-import.
- Store the original imported online-tool payload alongside the normalized character document for debugging and comparison.
- After import, plan to edit runtime fields first while keeping the architecture open for broader editing later.
- Non-runtime/imported build fields can be technically editable in the data model but locked/read-only in the first UI where appropriate.
- Re-importing from the online tool should consider the source `id` and may support smarter update/replace behavior once uniqueness is confirmed.
- Initial Overview sub-tabs can be `Stats`, `Skills`, `Saves`, and `Details`.
- Combat should remain a left-nav view.
- Combat should be a one-stop combat workspace, including HP/temp HP, available actions, attacks, support actions, resources, usable items such as medpacs/stims/grenades, and conditions.
- HP/temp HP can appear in both Overview Stats and Combat if useful, with Combat as the table-use command center.
- Node has been installed by the user, though the current shell/session may need a restart before it appears on PATH.
- Internal character records should keep both an app-owned character ID and source/origin ID from the SW5e online tool.
- Re-import comparison should consider all fields that are changeable in any form.
- Add or consider a `lastSaved` / `lastModified` style field to support comparison and user clarity.
- Milestone-one editable fields should include current HP, temporary HP, credits, equipment quantities/uses, notes, conditions, Force/Tech/resource values, death saves, and most imported character/build fields as needed.
- Equipment definitions should remain read-only at first.
- Read-only fields should simply omit edit controls rather than making lock icons prominent.
- Combat does not need literal sub-tabs, but its content should be conceptually categorized.
- Future goal: derive attacks/actions from imported equipment and powers where possible.
- First draft can allow manually adding attacks/actions while derivation matures.
- Imported source JSON may be stored separately from the app's working character data, potentially in an app data directory if/when the app has a desktop wrapper.
- For the browser/PWA version, imported source JSON can still be retained inside IndexedDB alongside the normalized working record.
- Updating/re-importing should show fields that changed in a confirmation modal so the user can decide how to proceed.
- Our app should export its own `.sw5echar.json` format for now; more export formats can come later.
- Manual combat action creation should be kept simpler than a large detailed form if possible.
- Usable combat items should be inferred from categories or tags where possible.
- Dice rolling can be added later.
- Relevant areas should still display what should be rolled, such as attack formulas, save/check bonuses, and damage/effect formulas.
- First iteration `.sw5echar.json` exports should contain the app's own normalized character shape only.
- Export architecture should leave room for multiple export formats later.
- Confirmed re-import flow: user imports JSON, app detects matching source character ID, app compares old source payload/current app record/new source payload, app shows changed fields, user chooses update/import as copy/cancel.
- Re-import change summaries should be user-friendly rather than raw path diffs where possible.
- Combat actions should eventually derive from equipment, powers, and marked usable items.
- First derivation target: equipment and powers.
- Manual combat actions can start as lightweight quick actions with name, roll/effect text, and notes.
- Roll formulas should be displayed as plain text for now, sequestered in a section that can later be replaced or augmented with roll buttons.
- Manual per-character export is enough for version 1.
- Do not include `Export All Characters` in milestone one.
- A `save on exit` prompt is desirable for unsaved data.
- Milestone one should be adjusted around imported online-tool characters rather than hand-created sample characters: scaffold app, import SW5e online JSON, normalize into app shape, persist characters, support tabbed character workspace, implement Overview/Combat/Inventory/Powers/Features/Import-Export views, edit/save runtime fields, and export app `.sw5echar.json`.
- Do not create extra sample characters unless they become absolutely necessary for tests or development.
- `tmp/sample/sav.json` can be the primary fixture when importer work begins.
- Importer mapping details can remain slightly vague in this planning document and be explored more deeply during implementation.
- Electron storage should start with individual JSON files for saved characters.
- A database/store can be reconsidered later if management becomes more complex, such as user-level management keyed from SW5e `userId`.
- Do not expose an `Open Data Folder` action in the regular UI for now.
- Saved character files should be human-readable.
- If filename collisions become a problem, pivot later to stronger internal-ID naming.
- For save/navigation/exit conflicts, default answer is `Save / Discard / Cancel`.
- If multiple character tabs are dirty on app close, prompt with a summary that allows discard or cancel; saving should remain individual, so users can return and save each intentionally.
- App should be single-window only.
- Do not rely on Electron application menus for core actions.
- All user-facing actions should live inside the datapad UI.
- The user should define/select a campaign folder for app data.
- Internal saved character filename convention: `{characterName}.{shortId}.sw5echar.json`, for example `Sav.9565c140.sw5echar.json`.
- Avoid spaces and dashes in saved filenames.
- If a character is renamed, the saved filename should be renamed too.
- Per-character export can use the same shape as internal saved character files.
- The importer should support both raw SW5e online JSON files and app-native `.sw5echar.json` files.
- Delete confirmation should offer `Export`, `Delete`, and `Cancel`.
- Implement an internal trash/recycle folder for deleted characters.
- The saved-character browser should list characters already imported/saved into the app, not arbitrary raw source files.
- On first launch, require selecting or creating a campaign folder if one is not already configured.
- Version 1 should support one active campaign folder only.
- More fleshed-out campaign management can come in a later iteration.
- Campaign folder may contain subfolders/files such as `characters/`, `trash/`, `imports/`, and `settings.json`.
- Raw imported SW5e JSON files should be archived in the campaign folder, likely under `imports/`, for traceability.
- Deleted character files should move to `trash/` with timestamped filenames.
- Trashed characters should be excluded from normal saved-character indexing.
- Version 1 trash is mainly for emergency manual recovery, not a full UI restore workflow.
- Filename sanitization should preserve readable casing and replace spaces/symbols with underscores, such as `Darth_Sav.9565c140.sw5echar.json`.
- `imports/` should retain only the latest raw SW5e import per source character for now.
- Archived raw import filename convention can be like `Sav.9565c140.2026_06_26_1208.sw5e-source.json`.
- First-launch campaign folder setup can use a native Windows folder picker.
- If the configured campaign folder is missing on startup, prompt the user to browse for it or create/select a new folder.
- Invalid imports should show friendly front-end errors.
- More technical import/runtime details can be written to a log file rather than exposed directly in the main UI.
- Manual testing with `tmp/sample/sav.json` is enough initially for importer behavior.
- Unit tests for importer mapping are not required in the first pass.
- This scratch doc should eventually be reorganized into a more formal build plan with indexed/categorized implementation phases.
- Create a second scratch document, `tmp/scratch/build-phases.md`, to organize confirmed decisions into implementation phases.
- Phase 1 should not be storage-only; it should establish the Electron shell plus foundational reusable UI components first.
- Current build phases are accepted as a good starting plan.
- Placeholder UI data is acceptable in Phase 1 to prove the layout.
- First-start campaign folder setup should be datapad-styled.
- Technical logs should live in Electron app data, since they are intended for development/support rather than regular user browsing.
- Playwright screenshot/visual checks are overkill for the initial UI shell.
- Prioritize making the Phase 1 shell visually usable before schema/import work unless a good reason to pivot emerges.

### Pending Questions

- Major discovery questions are complete for the initial build plan. Remaining details can be handled during implementation.
