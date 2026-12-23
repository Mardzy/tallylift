// Per-day Train progress kept on the device: the exercise last opened and the exercises marked done by hand.
// Same keys as before the rebuild (#198), so nothing is lost on update.

const doneKey = (date: string) => `tallylift.done.${date}`;
const openKey = (date: string) => `tallylift.ex.${date}`;

/** A missing, unreadable or corrupt value reads as nothing, as it did before the rebuild. */
const read = (key: string): unknown => {
  // eslint-disable-next-line tallylift/state-in-state-hooks -- a bad saved value must not crash Train; this file is the storage plumbing, not a screen
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
};

/** Ids of the exercises marked done by hand on `date`. */
export const readDoneByHand = (date: string): string[] => {
  const list = read(doneKey(date));
  return Array.isArray(list) ? list.filter((id): id is string => typeof id === 'string') : [];
};
export const writeDoneByHand = (date: string, ids: string[]): void =>
  localStorage.setItem(doneKey(date), JSON.stringify(ids));

/** The exercise last opened on `date`, or null. */
export const readOpenExercise = (date: string): string | null => {
  const id = read(openKey(date));
  return typeof id === 'string' ? id : null;
};
export const writeOpenExercise = (date: string, id: string): void =>
  localStorage.setItem(openKey(date), JSON.stringify(id));

const chosenDayKey = 'tallylift.date';

/** Forgets the day Train was last opened on, so Train opens on today. Done when the split changes. */
export const clearChosenDay = (): void => localStorage.removeItem(chosenDayKey);
