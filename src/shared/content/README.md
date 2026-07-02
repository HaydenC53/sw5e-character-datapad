# SW5e Content Catalog

This directory contains app-level SW5e reference content.

The `generated/` directory is the baked content catalog shipped with the app. These JSON files are generated from the SW5e API before release work so the datapad can resolve rules content offline during table use.

Do not hand-edit files under `generated/`. Refresh them with:

```powershell
npm run sync:content
```

Check the generated catalog without calling the network with:

```powershell
npm run check:content
```

`generated/manifest.json` records the source API base URL, schema version, generated timestamp, endpoint list, per-endpoint counts, and source text normalization report.

Each top-level generated entity includes an app-owned `datapadId`, such as `class:sentinel`. Character files and import code should use `datapadId` for stable catalog references instead of relying only on display names.

When import code resolves an incoming name against the catalog, it should store a compact `Sw5eContentReference` containing `entityType`, `datapadId`, and the readable catalog `name`. If resolution fails, preserve the imported source name separately and leave the catalog reference empty.

App code should prefer the shared lookup helpers in `content-index.ts` over reading raw generated JSON directly. The raw endpoint files are intentionally preserved as first-pass source data so later import and UI code can decide how much normalization it needs.
