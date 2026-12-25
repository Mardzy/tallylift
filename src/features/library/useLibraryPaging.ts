import * as React from 'react';

/** How many exercises the list draws at first, and each time Show more is pressed (the catalog has 900). */
export const PAGE = 100;

/**
 * The first `limit` of `items`; `reset` starts again at the first page, `showMore` adds one. The `keep` item, when it
 * is in `items`, is always drawn (its page is drawn too), so the open exercise is never hidden behind Show more (#763).
 */
export function useLibraryPaging<T>(items: readonly T[], keep?: (item: T) => boolean) {
  const [limit, setLimit] = React.useState(PAGE);
  const visible = React.useMemo(() => {
    const at = keep ? items.findIndex(keep) : -1;
    const pages = Math.max(limit, at < 0 ? 0 : Math.ceil((at + 1) / PAGE) * PAGE);
    return items.slice(0, pages);
  }, [items, limit, keep]);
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
