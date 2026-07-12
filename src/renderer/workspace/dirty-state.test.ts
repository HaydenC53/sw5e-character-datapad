import { describe, expect, it } from "vitest";
import {
  clearDirtyCharacter,
  getDirtyCharacterIds,
  hasDirtyCharacters,
  isCharacterDirty,
  markCharacterClean,
  markCharacterDirty,
  pruneDirtyCharacters,
  type DirtyCharacterState,
} from "./dirty-state";

describe("dirty character state", () => {
  it("treats missing entries as clean", () => {
    const dirtyCharacters: DirtyCharacterState = {};

    expect(isCharacterDirty(dirtyCharacters, "sav")).toBe(false);
    expect(isCharacterDirty(dirtyCharacters, null)).toBe(false);
    expect(hasDirtyCharacters(dirtyCharacters)).toBe(false);
  });

  it("marks and clears dirty characters", () => {
    const dirtyCharacters = markCharacterDirty({}, "sav");

    expect(isCharacterDirty(dirtyCharacters, "sav")).toBe(true);
    expect(markCharacterClean(dirtyCharacters, "sav")).toEqual({});
    expect(clearDirtyCharacter(dirtyCharacters, "sav")).toEqual({});
  });

  it("reports dirty characters for a scoped transition", () => {
    const dirtyCharacters = markCharacterDirty(
      markCharacterDirty({}, "sav"),
      "sentinel",
    );

    expect(getDirtyCharacterIds(dirtyCharacters, ["sentinel", "clean"])).toEqual([
      "sentinel",
    ]);
    expect(hasDirtyCharacters(dirtyCharacters, ["clean"])).toBe(false);
    expect(hasDirtyCharacters(dirtyCharacters, ["sav"])).toBe(true);
  });

  it("prunes dirty state to allowed characters", () => {
    const dirtyCharacters = markCharacterDirty(
      markCharacterDirty({}, "sav"),
      "deleted",
    );

    expect(pruneDirtyCharacters(dirtyCharacters, new Set(["sav"]))).toEqual({
      sav: true,
    });
  });
});
