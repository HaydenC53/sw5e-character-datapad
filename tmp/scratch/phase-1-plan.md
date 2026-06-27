# Phase 1 Plan: Electron Shell And UI Foundation

This scratch file expands Phase 1 from `tmp/scratch/build-phases.md` into smaller implementation chunks. The goal is to keep each patch reviewable and avoid turning the first phase into one giant UI-and-Electron blob.

## Phase 1 Goal

Create a runnable Electron desktop shell and a reusable KOTOR-inspired datapad UI foundation using placeholder UI data only. Do not implement real character storage, SW5e import mapping, app-native export, or campaign file persistence yet unless a chunk explicitly calls for a minimal stub.

## Guiding Decisions

- App name: `SW5e Character Datapad`.
- Target runtime: Electron desktop app.
- Target screen: desktop/laptop only.
- Window model: single-window app.
- UI theme: dark only.
- Look and feel: inspired by Knights of the Old Republic II datapad/interface styling.
- First visual structure:
  - datapad-style outer frame
  - top character context tabs
  - left-side active-character view switcher
  - main content panel
  - optional sub-tabs inside content panels
- Top tabs switch active character context.
- Left navigation switches the active view for the selected character.
- Placeholder UI data is allowed during Phase 1, but should not become product sample data.
- CSS should use reusable tokens/primitives instead of one-off styling for every component.
- Do not add screenshot/visual automation in Phase 1 unless later requested.

## Chunk 1: Project Skeleton

Purpose: make the project structurally ready for Electron + Vite + React + TypeScript.

Planned files:

- `electron.vite.config.ts`
- `tsconfig.json`
- `index.html`
- `src/main/index.ts`
- `src/preload/index.ts`
- `src/renderer/main.tsx`
- `src/renderer/App.tsx`
- `src/renderer/vite-env.d.ts`

Planned behavior:

- `npm run dev` should start Electron through `electron-vite` once dependencies are installed.
- Main process creates one BrowserWindow.
- Preload exists, even if it only exposes a tiny placeholder API at first.
- Renderer mounts a minimal React app.
- App displays a very basic shell or setup placeholder.

Out of scope:

- Real campaign folder storage.
- Real character import/export.
- Full datapad styling.
- Full placeholder workspace.

Outstanding decisions before implementation:

- Include real native folder picker IPC in Chunk 1.
- Initial BrowserWindow size: `1920x1080`.\n- Window should be resizable in Phase 1.\n- DevTools should not open automatically during development.

## Chunk 2: Reusable Style Foundation

Purpose: establish the CSS architecture before building many UI surfaces.

Planned files:

- `src/renderer/styles/tokens.css`
- `src/renderer/styles/base.css`
- `src/renderer/styles/layout.css`
- `src/renderer/styles/components.css`
- `src/renderer/styles/index.css`

Planned primitives/tokens:

- color tokens
- spacing tokens
- typography tokens
- panel borders and shadows
- datapad frame styles
- button styles
- tab styles
- left-nav styles
- content panel styles
- field-row styles
- stat-block styles
- badge/status styles
- modal/setup styles

Out of scope:

- Pixel-perfect KOTOR reproduction.
- Asset-heavy texture work unless we intentionally add it later.

Outstanding decisions before implementation:

- Choose approximate Phase 1 color palette.
- Decide whether to use CSS-only texture/noise effects or defer textures entirely.

## Chunk 3: Datapad Layout Shell

Purpose: build the visible Phase 1 app frame using reusable layout primitives.

Planned behavior:

- Datapad-styled app surface fills the Electron window.
- Top row shows placeholder character tabs.
- Left rail shows view buttons.
- Main content panel switches based on selected view.
- Selected left-nav item is visually highlighted.
- Selected character tab is visually highlighted.
- Layout remains stable at desktop/laptop sizes.

Initial left-nav views:

- `Overview`
- `Combat`
- `Inventory`
- `Powers`
- `Features`
- `Import/Export`

Out of scope:

- Real persistence of opened tabs.
- Dynamic tab overflow implementation unless trivial.
- Unsaved-change prompts.

Outstanding decisions before implementation:

- Decide whether placeholder tabs should show class icons immediately or text-only until icon assets exist.
- Decide whether the left nav should be collapsible in Phase 1 or fixed-width only.

## Chunk 4: Placeholder Workspace Data

Purpose: add enough fake UI data to make the shell useful for visual review.

Planned files:

- `src/renderer/data/placeholder.ts`

Planned placeholder data:

- 3-4 character tab entries.
- Character names and class labels.
- Overview stats.
- Skills/saves/details rows.
- Combat action examples.
- Inventory rows.
- Power rows.
- Feature rows.

Rules:

- Placeholder data is UI-only.
- Do not treat placeholder characters as fixtures or app product content.
- Keep the data small and obviously replaceable.

Outstanding decisions before implementation:

- Decide placeholder character names/classes.
- Decide whether placeholder content can use real SW5e class names.

## Chunk 5: Overview Panel With Sub-Tabs

Purpose: prove the nested view pattern shown in the updated mockup.

Overview sub-tabs:

- `Stats`
- `Skills`
- `Saves`
- `Details`

Planned behavior:

- Overview left-nav view shows sub-tabs inside the main panel.
- `Stats` shows identity, class/level, ability scores, HP, temp HP, AC/speed/proficiency-style summary fields.
- `Skills`, `Saves`, and `Details` show compact table/list layouts.

Out of scope:

- Real derived stat calculation.
- Real edit/save behavior.

Outstanding decisions before implementation:

- Confirm whether HP/temp HP controls should look editable in placeholder UI or display-only until real state exists.

## Chunk 6: Setup And Empty States

Purpose: add the first-launch and no-character UX shell without real storage implementation.

Planned behavior:

- Datapad-styled setup screen for campaign folder selection.
- Button for selecting/creating a campaign folder may call a placeholder API or real IPC depending on earlier decision.
- Empty state when no characters are open.
- Saved-character browser entry point can exist as a disabled or placeholder action.

Out of scope:

- Real campaign folder persistence.
- Real saved-character indexing.

Outstanding decisions before implementation:

- Decide whether setup screen appears by default in Phase 1 demo, or whether it is available as a state we can toggle later.

## Suggested Patch Order

1. Chunk 1: Project Skeleton.
2. Chunk 2: Reusable Style Foundation.
3. Chunk 3: Datapad Layout Shell.
4. Chunk 4: Placeholder Workspace Data.
5. Chunk 5: Overview Panel With Sub-Tabs.
6. Chunk 6: Setup And Empty States.

## Questions To Resolve Before Chunk 1

1. Resolved: include real native folder picker IPC immediately.
2. Resolved: initial BrowserWindow size should be `1920x1080`.\n3. Resolved: window should be resizable in Phase 1.\n4. Resolved: DevTools should not open automatically during development.


