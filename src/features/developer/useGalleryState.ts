import * as React from 'react';

export type GalleryTheme = 'light' | 'dark' | 'system';
export type GalleryConfirm = 'none' | 'plain' | 'danger';

/** What the gallery remembers while you look: its detail pane, the sheet and dialogs, and the sample controls' values. */
export function useGalleryState() {
  const [showDetail, setShowDetail] = React.useState(false);
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [confirm, setConfirm] = React.useState<GalleryConfirm>('none');
  const [theme, setTheme] = React.useState<GalleryTheme>('light');
  const [weight, setWeight] = React.useState(60);
  const openSheet = React.useCallback(() => setSheetOpen(true), []);
  const closeSheet = React.useCallback(() => setSheetOpen(false), []);
  const openPlain = React.useCallback(() => setConfirm('plain'), []);
  const openDanger = React.useCallback(() => setConfirm('danger'), []);
  const closeConfirm = React.useCallback(() => setConfirm('none'), []);
  return {
    showDetail,
    setShowDetail,
    sheetOpen,
    setSheetOpen,
    openSheet,
    closeSheet,
    confirm,
    openPlain,
    openDanger,
    closeConfirm,
    theme,
    setTheme,
    weight,
    setWeight,
  };
}

export type GalleryState = ReturnType<typeof useGalleryState>;
