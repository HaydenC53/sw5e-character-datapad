export type DirtyCharacterState = Record<string, true>;

export const isCharacterDirty = (
  dirtyCharacters: DirtyCharacterState,
  characterId: string | null | undefined,
): boolean => {
  return Boolean(characterId && dirtyCharacters[characterId]);
};

export const getDirtyCharacterIds = (
  dirtyCharacters: DirtyCharacterState,
  characterIds = Object.keys(dirtyCharacters),
): string[] => {
  return characterIds.filter((characterId) => isCharacterDirty(dirtyCharacters, characterId));
};

export const hasDirtyCharacters = (
  dirtyCharacters: DirtyCharacterState,
  characterIds?: string[],
): boolean => {
  return getDirtyCharacterIds(dirtyCharacters, characterIds).length > 0;
};

export const markCharacterDirty = (
  dirtyCharacters: DirtyCharacterState,
  characterId: string,
): DirtyCharacterState => {
  return {
    ...dirtyCharacters,
    [characterId]: true,
  };
};

export const markCharacterClean = (
  dirtyCharacters: DirtyCharacterState,
  characterId: string,
): DirtyCharacterState => {
  const { [characterId]: _cleanedCharacter, ...remainingDirtyCharacters } = dirtyCharacters;

  return remainingDirtyCharacters;
};

export const clearDirtyCharacter = markCharacterClean;

export const pruneDirtyCharacters = (
  dirtyCharacters: DirtyCharacterState,
  allowedCharacterIds: Set<string>,
): DirtyCharacterState => {
  return Object.fromEntries(
    Object.entries(dirtyCharacters).filter(([characterId]) =>
      allowedCharacterIds.has(characterId),
    ),
  );
};
