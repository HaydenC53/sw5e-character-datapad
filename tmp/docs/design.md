# SW5e Local Character Manager — Engineering Handoff Document

## 1. Project Summary

Build a local-first digital character manager for **Star Wars 5e / SW5e**. The app is intended to replace pencil-and-paper character sheets for players at the table. It should allow players to create, manage, level up, import, export, and play their characters without needing a cloud backend, VTT integration, or live connection to external tools.

The app is specifically for SW5e and does not need to support D&D 5e, Pathfinder, Starfinder, or any other system.

Primary goals:

* Players can maintain their character digitally.
* Players can track HP, temp HP, conditions, Force/Tech points, item uses, feature uses, inventory, credits, and notes.
* Players can export their character data to a file and send it to the GM through an external app.
* The GM can import that exported file if needed.
* The app assists with level-up decisions.
* The app remains usable even when rules automation is incomplete by supporting manual overrides.

Non-goals:

* No cloud sync.
* No account system.
* No multiplayer.
* No VTT integration required.
* No sending data directly to Foundry, Roll20, Discord, email, etc.
* No requirement to import an image/photo of a character sheet.
* No full D&D Beyond clone for version 1.
* No reliance on a live external SW5e API at runtime.

---

## 2. Product Philosophy

The app should be **manual-first, rules-assisted, and override-friendly**.

The core principle is:

> The app helps players manage SW5e characters, but the player and GM remain the authority.

Do not build the app as a rigid rules jail. SW5e tables often use homebrew, GM-granted boons, custom background benefits, unusual gear, and ad hoc rulings. Therefore, every important derived value should be inspectable and overrideable.

Examples:

* The app calculates AC, but the player/GM can override it.
* The app calculates power save DC, but the player/GM can override it.
* The app suggests level-up options, but the player/GM can manually add a feature.
* The app validates requirements, but warnings should not always block progress.

Preferred validation style:

* Hard errors only for broken data structures.
* Soft warnings for questionable rules choices.
* Manual override path for GM-approved exceptions.

---

## 3. Recommended Tech Stack

Use a local-first web app / PWA architecture.

Recommended stack:

* **Vite**
* **React**
* **TypeScript**
* **Zod** for schema validation
* **Dexie** for IndexedDB storage
* **Zustand** for state management
* **Vitest** for unit tests
* **Playwright** for browser/integration tests
* Optional later: **Tauri** or **Electron** wrapper

The app should work entirely offline after initial load.

Do not require a server for normal use.

---

## 4. Project Structure

Use a monorepo-style structure even if there is only one app initially.

```text
sw5e-beyond/
  apps/
    web/
      src/
        app/
        components/
        features/
        pages/
        stores/
        styles/
        main.tsx
  packages/
    schema/
      src/
        character.schema.ts
        content.schema.ts
        export.schema.ts
        migrations/
    rules/
      src/
        derive/
        level-up/
        rest/
        validation/
    content/
      src/
        content-pack.schema.ts
        sample-content-pack.json
    dice/
      src/
        dice.ts
        parser.ts
    importers/
      src/
        json/
        pdf/
        sw5e-site/
        foundry/
  tests/
    fixtures/
      level-3-sentinel.json
      level-3-operative.json
      malformed-character.json
  README.md
  package.json
  tsconfig.json
```

Keep the rules engine independent from React. It should be testable without the browser.

---

## 5. Core User Stories

### 5.1 Character Creation

As a player, I want to create a character so that I can manage them digitally.

Minimum fields:

* Character name
* Player name
* Species
* Background
* Class levels
* Archetype/subclass
* Ability scores
* Max HP
* Current HP
* Temp HP
* Armor class
* Speed
* Proficiencies
* Languages
* Equipment
* Credits
* Force powers
* Tech powers
* Features
* Notes/backstory

### 5.2 Character Runtime Management

As a player, I want to update my character during play.

The app must support:

* Adjust current HP
* Adjust temp HP
* Track death saves
* Track conditions
* Track Force points
* Track Tech points
* Track class/resource uses
* Track item charges/ammo/uses
* Add/remove inventory items
* Equip/unequip gear
* Add custom notes
* Roll attacks/checks/saves if dice support is implemented

### 5.3 Import/Export

As a player, I want to export my character to a file so that I can send it to the GM.

As a GM, I want to import a player’s character file to inspect or recover their current state.

Export requirements:

* Export as plain JSON initially.
* File extension can be `.sw5echar.json`.
* Include schema version.
* Include app version.
* Include character UUID.
* Include revision number.
* Include exported timestamp.
* Include content pack version.
* Include character base data and runtime data.

Import requirements:

* Validate with Zod.
* Show clear error messages for invalid files.
* Support migrations from older schema versions.
* Warn if importing an older revision over a newer local character.
* Allow import as new copy.

### 5.4 Level-Up Assistance

As a player, I want the app to assist me during level up.

The app should guide the user through a level-up workflow rather than requiring them to manually know every change.

The level-up assistant should:

* Detect current level.
* Let the user choose which class to level.
* Calculate new proficiency bonus if changed.
* Calculate HP increase options.
* Show class features gained at the new level.
* Show archetype features gained at the new level.
* Show new choices required at the new level.
* Show optional choices, such as new powers known, feats, fighting styles, disciplines, invocations, maneuvers, or similar depending on SW5e content data.
* Validate basic prerequisites.
* Show a final review before applying.
* Record a level-up event in the character history.
* Allow GM/manual override.

Important: level-up assistance does not need to be perfect for version 1, but the architecture must support it.

---

## 6. Data Model Principles

Separate these concepts:

1. **Content data**
2. **Character source data**
3. **Runtime state**
4. **Derived stats**
5. **History/events**
6. **Manual overrides**

Do not store calculated values as source-of-truth unless necessary. Store inputs and derive outputs.

Example:

* Store ability score `dex = 16`.
* Derive Dexterity modifier `+3`.
* Store armor items and equipped state.
* Derive AC.
* Allow AC override if needed.

---

## 7. Character Export Schema — Conceptual Shape

```ts
export interface CharacterExportFile {
  fileType: "sw5e-character";
  appId: "sw5e-local-character-manager";
  appVersion: string;
  schemaVersion: number;
  exportedAt: string;
  contentPackVersion?: string;
  character: CharacterDocument;
}
```

```ts
export interface CharacterDocument {
  id: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
  identity: CharacterIdentity;
  build: CharacterBuild;
  runtime: CharacterRuntimeState;
  inventory: InventoryState;
  notes: CharacterNotes;
  overrides: CharacterOverrides;
  history: CharacterHistoryEvent[];
}
```

---

## 8. Character Identity

```ts
export interface CharacterIdentity {
  characterName: string;
  playerName: string;
  pronouns?: string;
  portraitUrl?: string;
  faction?: string;
  alignment?: string;
  backstorySummary?: string;
}
```

Faction should be free text. Do not force alignment/faction enums.

---

## 9. Character Build

```ts
export interface CharacterBuild {
  speciesId?: string;
  backgroundId?: string;
  classes: CharacterClassLevel[];
  abilityScores: AbilityScores;
  proficiencies: ProficiencyEntry[];
  languages: string[];
  features: CharacterFeature[];
  powers: CharacterPower[];
  customTraits: CustomTrait[];
}
```

```ts
export interface CharacterClassLevel {
  classId: string;
  level: number;
  archetypeId?: string;
}
```

```ts
export interface AbilityScores {
  str: number;
  dex: number;
  con: number;
  int: number;
  wis: number;
  cha: number;
}
```

---

## 10. Runtime State

```ts
export interface CharacterRuntimeState {
  currentHp: number;
  temporaryHp: number;
  hitDice: Record<string, HitDiceState>;
  deathSaves: DeathSaveState;
  forcePoints?: ResourceState;
  techPoints?: ResourceState;
  featureUses: Record<string, ResourceState>;
  itemUses: Record<string, ResourceState>;
  conditions: ActiveCondition[];
  concentration?: ConcentrationState;
}
```

```ts
export interface ResourceState {
  current: number;
  max: number;
  resetOn?: "shortRest" | "longRest" | "manual" | "never";
}
```

```ts
export interface DeathSaveState {
  successes: number;
  failures: number;
}
```

---

## 11. Inventory State

```ts
export interface InventoryState {
  credits: number;
  items: CharacterItem[];
}
```

```ts
export interface CharacterItem {
  id: string;
  contentItemId?: string;
  name: string;
  type: "weapon" | "armor" | "shield" | "gear" | "tool" | "consumable" | "custom";
  quantity: number;
  equipped: boolean;
  weight?: number;
  description?: string;
  uses?: ResourceState;
  weaponData?: WeaponData;
  armorData?: ArmorData;
  customProperties?: Record<string, unknown>;
}
```

---

## 12. Powers

Support both Force and Tech powers.

```ts
export interface CharacterPower {
  id: string;
  contentPowerId?: string;
  name: string;
  powerType: "force" | "tech" | "custom";
  level: number | "at-will";
  castingTime?: string;
  range?: string;
  duration?: string;
  concentration?: boolean;
  description?: string;
  prepared?: boolean;
  favorite?: boolean;
  source?: string;
}
```

The system should allow manually added custom powers.

---

## 13. Features

```ts
export interface CharacterFeature {
  id: string;
  contentFeatureId?: string;
  name: string;
  sourceType: "species" | "background" | "class" | "archetype" | "feat" | "item" | "boon" | "custom";
  sourceId?: string;
  description?: string;
  uses?: ResourceState;
  actionType?: "action" | "bonusAction" | "reaction" | "passive" | "special";
  resetOn?: "shortRest" | "longRest" | "manual" | "never";
}
```

This is where GM-granted backstory benefits can live.

Example:

```json
{
  "name": "Target-Practice Survivor",
  "sourceType": "boon",
  "description": "You learn Saber Reflect. It does not count against your total force powers known."
}
```

---

## 14. Derived Stats

Create a pure rules package that derives effective stats.

Derived outputs should include:

```ts
export interface DerivedCharacterStats {
  totalLevel: number;
  proficiencyBonus: number;
  abilityModifiers: AbilityModifiers;
  savingThrows: Record<AbilityKey, DerivedBonus>;
  skills: Record<string, DerivedBonus>;
  armorClass: DerivedValue<number>;
  initiative: DerivedValue<number>;
  speed: DerivedValue<number>;
  maxHp: DerivedValue<number>;
  passiveScores: Record<string, DerivedValue<number>>;
  force: PowercastingStats | null;
  tech: PowercastingStats | null;
  attacks: DerivedAttack[];
}
```

```ts
export interface DerivedValue<T> {
  calculated: T;
  override?: T;
  effective: T;
  explanation: string[];
}
```

Every derived stat should be explainable.

Example AC explanation:

```text
Base AC: 10
Dexterity modifier: +3
Equipped armor: +2
Manual override: none
Effective AC: 15
```

---

## 15. Manual Overrides

Manual overrides are essential.

```ts
export interface CharacterOverrides {
  armorClass?: OverrideValue<number>;
  maxHp?: OverrideValue<number>;
  speed?: OverrideValue<number>;
  proficiencyBonus?: OverrideValue<number>;
  forceSaveDc?: OverrideValue<number>;
  techSaveDc?: OverrideValue<number>;
  skillBonuses?: Record<string, OverrideValue<number>>;
  savingThrowBonuses?: Record<string, OverrideValue<number>>;
}
```

```ts
export interface OverrideValue<T> {
  value: T;
  reason: string;
  updatedAt: string;
}
```

The UI should show when something is overridden.

---

## 16. Content Pack Model

The app should support local static content packs.

Content pack categories:

* Species
* Backgrounds
* Classes
* Archetypes
* Class features
* Feats
* Equipment
* Weapons
* Armor
* Force powers
* Tech powers
* Conditions

Content pack format should be versioned JSON.

```ts
export interface ContentPack {
  fileType: "sw5e-content-pack";
  contentPackId: string;
  name: string;
  version: string;
  schemaVersion: number;
  createdAt?: string;
  sources?: string[];
  species: SpeciesDefinition[];
  backgrounds: BackgroundDefinition[];
  classes: ClassDefinition[];
  archetypes: ArchetypeDefinition[];
  features: FeatureDefinition[];
  powers: PowerDefinition[];
  equipment: EquipmentDefinition[];
  conditions: ConditionDefinition[];
}
```

For version 1, ship a minimal sample content pack and allow manual content entry. Do not block MVP on complete SW5e data ingestion.

---

## 17. Level-Up Assistance Architecture

The level-up assistant should be rule-data driven.

### 17.1 Class Definition

```ts
export interface ClassDefinition {
  id: string;
  name: string;
  hitDie: number;
  primaryAbilityHints?: AbilityKey[];
  savingThrowProficiencies?: AbilityKey[];
  skillChoices?: ChoiceDefinition;
  levels: Record<number, ClassLevelDefinition>;
  archetypeLevel?: number;
  powercasting?: PowercastingProgression;
}
```

```ts
export interface ClassLevelDefinition {
  level: number;
  proficiencyBonus?: number;
  featuresGranted: string[];
  choices: ChoiceDefinition[];
  resourceProgression?: ResourceProgressionEntry[];
}
```

### 17.2 Choice Definition

Use generic choice definitions so the same system handles powers, features, proficiencies, feats, etc.

```ts
export interface ChoiceDefinition {
  id: string;
  label: string;
  choiceType:
    | "feature"
    | "power"
    | "proficiency"
    | "language"
    | "feat"
    | "abilityScoreIncrease"
    | "archetype"
    | "custom";
  choose: number;
  from: ChoiceSource;
  prerequisites?: Prerequisite[];
  optional?: boolean;
}
```

```ts
export interface ChoiceSource {
  type: "ids" | "tag" | "query" | "manual";
  ids?: string[];
  tag?: string;
}
```

### 17.3 Level-Up Session

The assistant should create a pending level-up session before modifying the character.

```ts
export interface LevelUpSession {
  id: string;
  characterId: string;
  fromLevel: number;
  toLevel: number;
  classId: string;
  startedAt: string;
  steps: LevelUpStep[];
  selectedChanges: ProposedCharacterChange[];
  warnings: ValidationWarning[];
}
```

The player reviews changes before committing.

### 17.4 Proposed Character Change

```ts
export type ProposedCharacterChange =
  | { type: "increaseClassLevel"; classId: string; from: number; to: number }
  | { type: "increaseMaxHp"; amount: number; method: "fixed" | "rolled" | "manual" }
  | { type: "grantFeature"; featureId: string }
  | { type: "addPower"; powerId: string }
  | { type: "addProficiency"; proficiency: ProficiencyEntry }
  | { type: "addLanguage"; language: string }
  | { type: "abilityScoreIncrease"; increases: Partial<AbilityScores> }
  | { type: "addFeat"; featId: string }
  | { type: "chooseArchetype"; archetypeId: string }
  | { type: "manualNote"; note: string };
```

### 17.5 Level-Up Workflow

User flow:

1. Open character.
2. Click “Level Up.”
3. Choose class to level.
4. App shows current level and target level.
5. App shows HP options:

   * fixed average
   * manual entry
   * optional roll
6. App shows automatically granted features.
7. App asks for required choices.
8. App validates choices.
9. App shows summary.
10. User clicks “Apply Level Up.”
11. App writes changes to character.
12. App adds a history event.

### 17.6 Level-Up History Event

```ts
export interface LevelUpHistoryEvent {
  id: string;
  type: "levelUp";
  timestamp: string;
  fromLevel: number;
  toLevel: number;
  classId: string;
  changes: ProposedCharacterChange[];
  notes?: string;
}
```

### 17.7 Level-Up Validation

Validate:

* Character does not exceed allowed total level unless overridden.
* Chosen class exists.
* Chosen archetype exists.
* Required choices are made.
* Powers chosen are from allowed power list if content data supports it.
* Duplicate features are warned.
* Prerequisites are warned.
* Ability score increases do not exceed expected number unless overridden.
* Multiclass support can be limited in v1 but should not be architecturally impossible.

Validation should produce warnings, not necessarily hard blocks.

```ts
export interface ValidationWarning {
  severity: "info" | "warning" | "error";
  code: string;
  message: string;
  canOverride: boolean;
}
```

---

## 18. Rest Automation

Implement short rest and long rest helpers.

### Short Rest

Should support:

* Spending hit dice manually
* Restoring resources marked `resetOn: "shortRest"`
* Clearing temporary HP only if table chooses that behavior through setting
* Keeping conditions unless manually cleared

### Long Rest

Should support:

* Restore HP to max
* Clear temp HP
* Restore Force points
* Restore Tech points
* Restore long-rest resources
* Clear death saves
* Optionally clear selected conditions

Always show a rest summary before/after.

Example:

```text
Long Rest Summary:
HP: 7 → 24
Force Points: 2 → 8
Feature Uses Reset: Target-Practice Survivor, Battle Readiness
Conditions unchanged: Frightened
```

---

## 19. Dice Rolling

Dice rolling is useful but not required for the first working MVP.

If implemented:

* Support standard dice notation: `1d20+5`, `2d6+3`, etc.
* Keep roll history locally.
* Allow clicking saves, skills, attacks, damage, and custom formulas.
* Do not require network.
* Do not try to be cryptographically fair. This is a local helper.

Recommended package: implement a small parser or use a lightweight dice parser dependency.

---

## 20. UI Structure

Main layout:

* Character selector/sidebar
* Main character sheet view
* Tabs

Suggested tabs:

1. **Overview**
2. **Combat**
3. **Skills**
4. **Attacks**
5. **Powers**
6. **Features**
7. **Inventory**
8. **Level Up**
9. **Notes**
10. **Import/Export**

### Overview Tab

Show:

* Name
* Species
* Background
* Class/level
* Archetype
* Ability scores
* Core derived stats
* Quick resources

### Combat Tab

Show:

* HP controls
* Temp HP
* AC
* Initiative
* Speed
* Conditions
* Death saves
* Hit dice
* Short rest / long rest buttons
* Current resources

### Skills Tab

Show:

* Saving throws
* Skills
* Proficiency/expertise indicators
* Passive scores
* Click-to-roll if dice implemented

### Attacks Tab

Show:

* Weapons
* Attack bonus
* Damage
* Ammo/charges
* Action type
* Notes
* Custom attacks

### Powers Tab

Show:

* Force powers
* Tech powers
* Force/Tech points
* Power save DC
* Power attack modifier
* Concentration indicator
* Prepared/favorite toggles if supported

### Features Tab

Show:

* Class features
* Species traits
* Background features
* Feats
* Boons
* Custom features
* Uses/resources

### Inventory Tab

Show:

* Credits
* Equipment list
* Quantity
* Equipped state
* Charges/uses
* Weight if enabled
* Add custom item

### Level Up Tab

Show:

* Current level
* Level-up button
* Pending level-up sessions
* Level history
* Manual feature/power grant tools

### Import/Export Tab

Show:

* Export character
* Import character
* Import as new copy
* Schema version
* Revision
* Last modified
* Content pack version

---

## 21. Local Storage

Use IndexedDB via Dexie.

Suggested tables:

```ts
db.version(1).stores({
  characters: "id, updatedAt, identity.characterName",
  contentPacks: "contentPackId, version",
  settings: "key",
  rollHistory: "id, characterId, timestamp"
});
```

Store the full character document as JSON.

Add schema migrations over time.

---

## 22. Settings

Support local app settings:

```ts
export interface AppSettings {
  activeContentPackId?: string;
  useEncumbrance: boolean;
  clearTempHpOnLongRest: boolean;
  confirmBeforeRest: boolean;
  theme: "system" | "light" | "dark";
  diceRollingEnabled: boolean;
}
```

---

## 23. Migrations

Every exported character has a schema version.

Implement migrations:

```ts
type Migration = {
  from: number;
  to: number;
  migrate: (input: unknown) => unknown;
};
```

Import flow:

1. Read JSON.
2. Check `fileType`.
3. Check `schemaVersion`.
4. Run migrations until current version.
5. Validate with Zod.
6. Import.

Never silently discard data. Unknown custom fields can be preserved under `customProperties`.

---

## 24. Error Handling

Import errors should be user-readable.

Good error:

```text
Import failed: This file is missing character.identity.characterName.
```

Bad error:

```text
ZodError: invalid_type at path identity.characterName
```

Developer details can be hidden in an expandable section.

---

## 25. Testing Strategy

### Unit Tests

Test:

* Ability modifier calculation
* Proficiency bonus calculation
* Saving throw derivation
* Skill derivation
* AC derivation
* HP/resource logic
* Short rest
* Long rest
* Level-up proposed changes
* Import validation
* Migrations

### Fixture Characters

Create fixtures:

* Level 3 Sentinel
* Level 3 non-Force martial character
* Level 3 tech-focused character
* Character with custom boon
* Character with manual overrides
* Malformed character export
* Older schema export

### Browser Tests

Use Playwright to test:

* Create character
* Edit HP
* Add inventory item
* Export file
* Import file
* Run level-up workflow
* Apply long rest

---

## 26. MVP Scope

The MVP should include:

* Local character creation
* Local character persistence
* Character list
* Overview tab
* Combat tab
* Inventory tab
* Features tab
* Powers tab
* Import/export JSON
* Manual overrides
* Basic derived stats
* Basic rest automation
* Level-up assistant architecture
* At least one working level-up flow using sample content data

MVP does not need:

* Full SW5e content database
* PDF import
* SW5e website import
* Foundry import
* Full multiclass automation
* Perfect prerequisite validation
* Cloud sync
* User accounts
* VTT integration

---

## 27. Level-Up MVP Scope

For the first level-up assistant implementation, support:

* Single-class characters
* Choosing a class to level
* Increasing class level by 1
* HP increase by manual entry or fixed value
* Automatically granting features listed in sample content data
* Required choice prompts from sample content data
* Adding powers known from sample content data
* Review screen
* Apply changes
* History event

Use sample content data first. Do not block on a complete SW5e content pack.

---

## 28. Future Enhancements

Potential future work:

* Full SW5e content pack ingestion
* PDF form-field import
* SW5e online creator import adapter
* Foundry actor JSON import/export adapter
* Printable character sheet
* Character portrait support
* Better dice roller
* Roll history
* Campaign/party view for GM
* Encounter resource tracker
* Custom homebrew content editor
* Optional Tauri desktop build
* Optional mobile-friendly PWA install
* Optional encrypted local backup

---

## 29. Coding Standards

Use TypeScript strictly.

Recommended rules:

* No implicit `any`.
* Prefer pure functions for rules calculations.
* Validate imported data with Zod.
* Keep React components presentation-focused.
* Keep game logic outside React components.
* Add tests for every rules function.
* Avoid giant monolithic character sheet components.
* Prefer small feature modules.

---

## 30. Initial Implementation Plan

### Phase 1 — Scaffold

* Create Vite React TypeScript app.
* Add Zod, Dexie, Zustand, Vitest, Playwright.
* Create package structure.
* Create base schemas.
* Create sample character fixture.
* Create local storage wrapper.

### Phase 2 — Character CRUD

* Character list.
* Create character.
* Edit identity.
* Edit ability scores.
* Save to IndexedDB.
* Delete character.
* Duplicate character.

### Phase 3 — Derived Stats

* Ability modifiers.
* Proficiency bonus.
* Saving throws.
* Skills.
* AC with override.
* Initiative.
* Speed.
* Max HP with override.

### Phase 4 — Runtime Tracking

* HP controls.
* Temp HP controls.
* Force/Tech point controls.
* Conditions.
* Feature uses.
* Item uses.
* Death saves.
* Short/long rest helpers.

### Phase 5 — Inventory/Powers/Features

* Add/edit/delete item.
* Equip item.
* Add/edit/delete feature.
* Add/edit/delete power.
* Resource tracking for item/feature uses.

### Phase 6 — Import/Export

* Export `.sw5echar.json`.
* Import `.sw5echar.json`.
* Validate import.
* Handle duplicate IDs.
* Handle older revisions.
* Add schema migration framework.

### Phase 7 — Level-Up Assistant

* Create sample content pack with at least one class.
* Implement level-up session.
* Implement proposed changes.
* Implement choice prompts.
* Implement review screen.
* Apply level-up.
* Record history event.

### Phase 8 — Polish

* Better layout.
* Responsive design.
* Error messages.
* Empty states.
* Backup/export reminders.
* Tests.
* README.

---

## 31. Acceptance Criteria

The app is successful when:

1. A player can create a level 3 SW5e character manually.
2. A player can track HP, temp HP, resources, conditions, inventory, features, and powers.
3. A player can export the character to JSON.
4. The GM can import that JSON.
5. The app calculates common derived stats.
6. Manual overrides are possible and visible.
7. The app can guide at least one sample character through a level-up.
8. The level-up flow records what changed.
9. The app works offline.
10. No backend server is required.

---

## 32. Important Design Warnings

Do not start by trying to encode all SW5e rules.

The riskiest parts are:

* Complete class progression
* Multiclassing
* Archetype choices
* Power prerequisites
* Feats
* Homebrew exceptions
* Full content ingestion
* PDF parsing

Build the app so incomplete automation is still useful.

Manual-first is the correct strategy.

The most important architectural decision is to make the app’s canonical character schema stable and keep all imports/exporters as adapters.

Do not make a third-party website’s JSON shape the internal character model.

---

## 33. Suggested First Codex Task

Build the project scaffold and the first usable local character manager.

Prompt for Codex:

```text
Create a Vite + React + TypeScript app for a local-first SW5e character manager. Use Zod for schemas, Dexie for IndexedDB, Zustand for state, Vitest for unit tests, and Playwright for browser tests. Implement the initial project structure described in the handoff document. Add a character schema, local storage wrapper, character list, create/edit character identity form, ability score editor, basic derived stat calculations, HP/temp HP tracking, and JSON export/import. Include sample fixture data for a level 3 Sentinel. Keep rules calculations in a separate package/module from React components.
```

After that task succeeds, the next Codex task should be the level-up assistant.

Second prompt for Codex:

```text
Add the first version of the SW5e level-up assistant. Implement a content pack schema with a minimal sample Sentinel class progression. Add a LevelUpSession model, proposed character changes, a level-up wizard UI, HP increase selection, automatic feature grants from sample class data, required choice prompts, a final review step, and an apply-level-up action that writes a history event. Add unit tests for level-up proposed changes and browser tests for completing a level-up.
```

---

## 34. Final Product Name Placeholder

Working names:

* SW5e Local Sheet
* Holosheet
* Datapad5e
* Republic Datapad
* Holocron Sheet
* SW5e Character Datapad

Use a placeholder package/app name for now:

```text
sw5e-beyond
```
