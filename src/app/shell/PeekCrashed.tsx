import * as React from 'react';

/** What stands in for a peek that threw while rendering: nothing, and the peek closes so the screen below carries on. */
export function PeekCrashed({ onClose }: { onClose: () => void }) {
  React.useEffect(onClose, [onClose]);
  return null;
}
