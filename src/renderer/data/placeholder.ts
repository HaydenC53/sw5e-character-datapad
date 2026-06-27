import type { LucideIcon } from "lucide-react";
import { Crosshair, FileJson, Package, Sparkles, Star, User } from "lucide-react";

export type CharacterTab = {
  id: string;
  name: string;
  classLine: string;
  details: string;
  portraitCode: string;
};

export type ViewId = "overview" | "combat" | "inventory" | "powers" | "features" | "importExport";

export type SplitViewId = Exclude<ViewId, "overview">;

export type OverviewSubTabId = "stats" | "skills" | "saves" | "details";

export type NavView = {
  id: ViewId;
  label: string;
  screenTitle: string;
  icon: LucideIcon;
};

export type StatRow = {
  label: string;
  score?: string;
  modifier?: string;
  value?: string;
  group: "ability" | "derived";
};

export type SkillRow = {
  name: string;
  ability: string;
  rank: string;
  bonus: string;
  total: string;
};

export type SaveRow = {
  name: string;
  ability: string;
  bonus: string;
  proficient: boolean;
};

export type DetailRow = {
  label: string;
  value: string;
};

// Phase 1 UI-only data. Do not treat these entries as product fixtures.
export const characterTabs: CharacterTab[] = [
  {
    id: "sav",
    name: "Sav",
    classLine: "Sentinel 3",
    details: "Human / Mercenary",
    portraitCode: "SV",
  },
  {
    id: "vera",
    name: "Vera Koss",
    classLine: "Scholar 2",
    details: "Mirialan / Archaeologist",
    portraitCode: "VK",
  },
  {
    id: "orrin",
    name: "Orrin Vane",
    classLine: "Scout 4",
    details: "Twi'lek / Outlaw",
    portraitCode: "OV",
  },
];

export const navViews: NavView[] = [
  { id: "overview", label: "Overview", screenTitle: "Character", icon: User },
  { id: "combat", label: "Combat", screenTitle: "Combat", icon: Crosshair },
  { id: "inventory", label: "Inventory", screenTitle: "Inventory", icon: Package },
  { id: "powers", label: "Powers", screenTitle: "Powers", icon: Sparkles },
  { id: "features", label: "Features", screenTitle: "Features", icon: Star },
  { id: "importExport", label: "Import", screenTitle: "Import / Export", icon: FileJson },
];

export const overviewRows: StatRow[] = [
  { label: "Strength", score: "12", modifier: "+1", group: "ability" },
  { label: "Dexterity", score: "17", modifier: "+3", group: "ability" },
  { label: "Constitution", score: "14", modifier: "+2", group: "ability" },
  { label: "Intelligence", score: "10", modifier: "+0", group: "ability" },
  { label: "Wisdom", score: "13", modifier: "+1", group: "ability" },
  { label: "Charisma", score: "15", modifier: "+2", group: "ability" },
  { label: "Hit Points", value: "24 / 24", group: "derived" },
  { label: "Temporary HP", value: "0", group: "derived" },
  { label: "Armor Class", value: "15", group: "derived" },
  { label: "Speed", value: "30 ft", group: "derived" },
  { label: "Force Points", value: "5 / 5", group: "derived" },
  { label: "Tech Points", value: "0 / 0", group: "derived" },
];

export const overviewStatColumns = ["Ability", "Score", "Modifier"];

export const overviewSkillRows: SkillRow[] = [
  { name: "Acrobatics", ability: "Dex", rank: "2", bonus: "+3", total: "+5" },
  { name: "Athletics", ability: "Str", rank: "0", bonus: "+1", total: "+1" },
  { name: "Deception", ability: "Cha", rank: "2", bonus: "+2", total: "+4" },
  { name: "Insight", ability: "Wis", rank: "1", bonus: "+1", total: "+2" },
  { name: "Perception", ability: "Wis", rank: "2", bonus: "+1", total: "+3" },
  { name: "Piloting", ability: "Dex", rank: "2", bonus: "+3", total: "+5" },
  { name: "Technology", ability: "Int", rank: "1", bonus: "+0", total: "+1" },
];

export const overviewSkillColumns = ["Skill", "Ability", "Rank", "Bonus", "Total"];

export const overviewSaveRows: SaveRow[] = [
  { name: "Strength", ability: "Str", bonus: "+1", proficient: false },
  { name: "Dexterity", ability: "Dex", bonus: "+5", proficient: true },
  { name: "Constitution", ability: "Con", bonus: "+2", proficient: false },
  { name: "Intelligence", ability: "Int", bonus: "+0", proficient: false },
  { name: "Wisdom", ability: "Wis", bonus: "+3", proficient: true },
  { name: "Charisma", ability: "Cha", bonus: "+2", proficient: false },
];

export const overviewSaveColumns = ["Save", "Ability", "Bonus", "Training"];

export const overviewDetailRows: DetailRow[] = [
  { label: "Species", value: "Human" },
  { label: "Background", value: "Mercenary" },
  { label: "Faction", value: "Independent" },
  { label: "Languages", value: "Basic, Huttese" },
  { label: "Proficiencies", value: "Light armor, martial blasters, simple vibroweapons" },
  { label: "Notes", value: "Placeholder dossier entry reserved for imported SW5e character metadata." },
];

export const splitViewItems: Record<SplitViewId, string[]> = {
  combat: ["Lightsaber Strike", "Saber Reflect", "Dash", "Disengage", "Guarded Step"],
  inventory: ["Enhanced Vibroblade", "Combat Suit", "Medpac", "Datapad", "Credit Chit"],
  powers: ["Saber Ward", "Force Disarm", "Mind Trick", "Battle Precognition", "Burst"],
  features: ["Fighting Style", "Sentinel Calling", "Target-Practice Survivor", "Forcecasting"],
  importExport: ["Import SW5e JSON", "Export .sw5echar.json", "Source Archive", "Revision Log"],
};

export const splitViewDetails: Record<SplitViewId, string> = {
  combat:
    "Attack profile loaded. Reactions, defenses, tracked resources, and active conditions are standing by for table operations.",
  inventory:
    "Equipment manifest indexed. Credits, equipped gear, charges, and carried supplies are ready for inspection.",
  powers:
    "Power suite linked. Force techniques, tech programs, point reserves, and save calculations are grouped for review.",
  features:
    "Trait register compiled. Class features, species traits, feats, boons, and custom exceptions are flagged by source.",
  importExport:
    "Transfer console online. Source payloads, app-native archives, revision metadata, and export channels are listed.",
};

export const subTabs: Array<{ id: OverviewSubTabId; label: string }> = [
  { id: "stats", label: "Stats" },
  { id: "skills", label: "Skills" },
  { id: "saves", label: "Saves" },
  { id: "details", label: "Details" },
];
