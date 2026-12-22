import * as React from 'react';

/**
 * The Remove question of a list editor: which entry is being asked about, remembered with its name, so that if the
 * list changes underneath (the caller shrinks it while the dialog is open) nothing wrong is removed. `remove` does
 * the removal. Each confirmed removal bumps `addFocus`: the pressed button is gone, so the add field takes focus.
 */
export function useRemoveAsk(names: readonly string[], remove: (index: number) => void) {
  const [asked, setAsked] = React.useState<{ index: number; name: string } | null>(null);
  const [addFocus, setAddFocus] = React.useState(0);
  const ask = React.useCallback((index: number) => setAsked({ index, name: names[index] ?? '' }), [names]);
  const cancel = React.useCallback(() => setAsked(null), []);
  const confirm = React.useCallback(() => {
    if (asked && names[asked.index] === asked.name) {
      remove(asked.index);
      setAddFocus(n => n + 1);
    }
    setAsked(null);
  }, [asked, names, remove]);
  return { removing: asked?.index ?? null, removingName: asked?.name ?? '', addFocus, ask, cancel, confirm };
}
