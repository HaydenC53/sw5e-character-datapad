# SW5e Character Datapad Build Phases

This document reorganizes the discovery notes from `tmp/scratch/creation-needs.md` into implementation phases. It is intentionally practical: each phase should leave the app in a more usable state without overcommitting to complete SW5e rules automation too early.

## Product Target

- App name: `SW5e Character Datapad`.
- Target platform: desktop/laptop.
- Runtime: Electron desktop app.
- UI inspiration: Knights of the Old Republic II datapad/interface feel.
- Theme: dark only.
- Primary workflow: import character JSON from the SW5e online character tool, manage characters locally during/after play, and export app-native `.sw5echar.json` files.
- Storage model: user-selected campaign folder with human-readable JSON files.
- UX posture: manual-first, rules-assisted, override-friendly.

## Phase 1: Electron Shell And UI Foundation

Goal: create the desktop app shell and the reusable visual/component foundation before implementing deeper character behavior.

Includes:

- Electron + Vite + React + TypeScript scaffold.
- Single-window app.
- npm package setup.
- Dark-only global theme.
- Reusable CSS tokens and primitives:
  - datapad frame
  - content panel
  - top character tab
  - left navigation button
  - sub-tab control
  - modal
  - toolbar/action button
  - field row
  - stat block
  - status badge
- Basic KOTOR-inspired datapad layout:
  - large outer datapad frame
  - top character context tabs
  - left-side view switcher
  - main content panel
  - optional sub-tabs inside main panel
- Placeholder icon strategy for class tabs, left nav, save/delete/import/export, etc.
- Initial empty states:
  - no campaign folder selected
  - no characters imported
  - no active character tab
- Datapad-styled first-start setup screen for selecting/creating the campaign folder.
- Placeholder UI data is acceptable to prove the layout, as long as it is not treated as product sample character data.

Notes:

- Avoid one-off CSS classes where reusable primitives or variants make more sense.
- The first visual pass should make the app feel like a coherent datapad, even if final art/icons/textures come later.
- Prioritize getting the Phase 1 shell visually usable before touching deeper schema/import code unless a strong reason to pivot appears.

## Phase 2: Campaign Folder And File Storage

Goal: make the Electron app able to manage a local campaign folder and save/read app-native character files.

Includes:

- First-launch campaign folder setup with native Windows folder picker.
- Prompt to locate/create/select a folder if the configured folder is missing.
- One active campaign folder for version 1.
- Campaign folder structure:
  - `characters/`
  - `imports/`
  - `trash/`
  - `settings.json`
- Human-readable character filename convention:
  - `{Character_Name}.{shortId}.sw5echar.json`
  - example: `Sav.9565c140.sw5echar.json`
- Filename sanitization:
  - preserve readable casing
  - replace spaces/symbols with underscores
  - avoid spaces and dashes
- Internal trash behavior:
  - deleted character files move to `trash/`
  - trashed files get timestamped filenames
  - trashed characters are excluded from normal indexing
  - version 1 restore is manual/emergency only
- File repository/service layer so storage details do not leak through UI components.

## Phase 3: Character Model, Import, Save, Export

Goal: import raw SW5e online JSON, normalize it into the app's own character shape, and save/export that app-native shape.

Includes:

- Zod schemas for app-native character files.
- App-owned character ID plus source/origin SW5e ID.
- Import support for:
  - raw SW5e online-tool JSON
  - app-native `.sw5echar.json`
- Use `tmp/sample/sav.json` as the initial real fixture during implementation.
- Archive latest raw SW5e import per source character under `imports/`.
- Raw import filename can follow:
  - `Sav.9565c140.2026_06_26_1208.sw5e-source.json`
- Normalize imported fields into the app model.
- Retain enough source metadata to compare/re-import later.
- Save active character explicitly.
- Export per-character app-native `.sw5echar.json`.
- Leave room for future export formats.

Notes:

- First iteration app-native exports should contain the normalized app character shape only.
- Do not create extra sample characters unless needed for tests or development.

## Phase 4: Workspace And Character Management

Goal: make imported/saved characters usable in the main tabbed workspace.

Includes:

- Saved-character browser modal.
- Browser lists characters already saved/imported into the app.
- Saved-character browser columns:
  - character name
  - player name
  - class/level
  - species
  - last modified
  - import/export revision
- Open saved characters into browser-like top tabs.
- Persist opened character tabs across app close/reopen.
- Remember last active character; remember active view if easy.
- Dynamic tab overflow based on window size.
- Character tab displays character name and class icon/placeholder.
- Top tabs switch character context.
- Left nav switches active view for the active character.
- Main panel shows selected view for selected character.
- Unsaved changes:
  - dirty state belongs to the active character
  - switching top character tabs or left-nav views prompts if dirty
  - prompt options: `Save`, `Discard`, `Cancel`
- Close/exit behavior:
  - prompt for unsaved changes
  - if multiple characters are dirty, show a summary and allow discard or cancel
  - saving remains individual and intentional
- Delete behavior:
  - confirmation offers `Export`, `Delete`, and `Cancel`
  - delete moves character to trash

## Phase 5: Core Character Views

Goal: render and edit the first useful set of character views from normalized imported data.

Left-nav views for milestone one:

- `Overview`
- `Combat`
- `Inventory`
- `Powers`
- `Features`
- `Import/Export`

Overview:

- KOTOR-like player screen.
- Sub-tabs can include:
  - `Stats`
  - `Skills`
  - `Saves`
  - `Details`
- HP and temporary HP appear under `Stats`.
- Show core identity, class/level, species, background, ability scores, modifiers, skills, saves, and derived basics.

Combat:

- One-stop combat workspace.
- Include HP/temp HP here too if useful.
- Conceptually categorized, not necessarily literal tabs.
- Include available actions, attacks, support actions, resources, usable combat items, and conditions.
- First derivation target: actions from equipment and powers.
- Manual quick actions can include name, roll/effect text, and notes.
- Display formulas such as attack, save/check, and damage text, but no dice rolling in version 1.

Inventory:

- Show imported equipment and credits.
- Allow editable quantities/uses where appropriate.
- Equipment definitions are read-only at first.

Powers:

- Show Force/Tech powers from import.
- Allow runtime/resource tracking where relevant.

Features:

- Show imported/custom features and feats.

Import/Export:

- Import raw SW5e JSON.
- Import app-native `.sw5echar.json`.
- Export active character.
- Re-import matching source character with user-friendly change summary.

## Phase 6: Re-Import And Comparison

Goal: support the GM workflow of ingesting updated player exports after a session.

Includes:

- Detect matching source character ID.
- Compare previous source payload, current app record, and new source payload.
- Show user-friendly changed-field summary.
- Let user choose:
  - update
  - import as copy
  - cancel
- If importing an older/different revision, ask each time with details.
- Do not preserve historical import snapshots beyond the latest archived raw source JSON.

## Phase 7: Polish, Logging, And Hardening

Goal: improve reliability and finish the first version experience.

Includes:

- Friendly front-end errors for invalid imports.
- Technical errors written to a log file in Electron app data, not the campaign folder.
- Better empty states.
- Better KOTOR/datapad visual treatment.
- Replace placeholder icons/assets as available.
- Manual test pass with `tmp/sample/sav.json`.
- Minimum focused tests where helpful for schemas/rules/storage.
- Visual/screenshot automation is not required initially; manual visual review is enough for the first pass.

## Later Milestones

- Level-up assistant.
- Deeper action derivation.
- Dice rolling.
- Full rest automation.
- More campaign management.
- User-level management using SW5e `userId`.
- Multiple export formats.
- Trash restore UI.
- More complete content packs.
