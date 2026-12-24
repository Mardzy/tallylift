import * as React from 'react';

/** How many exercises the list draws at first, and each time Show more is pressed (the catalog has 900). */
export const PAGE = 100;

/** The first `limit` of `items`; `reset` starts again at the first page, `showMore` adds one. */
export function useLibraryPaging<T>(items: readonly T[]) {
  const [limit, setLimit] = React.useState(PAGE);
  const visible = React.useMemo(() => items.slice(0, limit), [items, limit]);
  const reset = React.useCallback(() => setLimit(PAGE), []);
  const showMore = React.useCallback(() => setLimit(n => n + PAGE), []);
  return { visible, reset, showMore };
}

/** Whether the Filter sheet is open, and the ways to change that. */
export function useFilterSheet() {
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const openSheet = React.useCallback(() => setSheetOpen(true), []);
  const closeSheet = React.useCallback(() => setSheetOpen(false), []);
  return { sheetOpen, openSheet, closeSheet, onSheetChange: setSheetOpen };
}
