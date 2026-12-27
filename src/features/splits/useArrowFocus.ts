import * as React from 'react';

type By = -1 | 1;

/**
 * Keeps focus on the session that was just moved (#928): on the arrow that was pressed, or on the other one when the
 * session reached the top or bottom and that arrow went disabled.
 */
export function useArrowFocus(index: number, move: (index: number, by: By) => void) {
  const upRef = React.useRef<HTMLButtonElement>(null);
  const downRef = React.useRef<HTMLButtonElement>(null);
  const pressed = React.useRef<By | null>(null);
  React.useLayoutEffect(() => {
    const by = pressed.current;
    pressed.current = null;
    if (by === null) return;
    const [same, other] = by < 0 ? [upRef.current, downRef.current] : [downRef.current, upRef.current];
    (same?.disabled ? other : same)?.focus();
  }, [index]);
  const press = React.useCallback(
    (by: By) => {
      pressed.current = by;
      move(index, by);
    },
    [move, index],
  );
  const up = React.useCallback(() => press(-1), [press]);
  const down = React.useCallback(() => press(1), [press]);
  return { upRef, downRef, up, down };
}
