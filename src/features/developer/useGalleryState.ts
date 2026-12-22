import * as React from 'react';
import type { PlanSession } from '../../../lib/templates';

export type GalleryTheme = 'light' | 'dark' | 'system';
export type GalleryConfirm = 'none' | 'plain' | 'danger';

/** A made-up session for the plan editor section. */
const SAMPLE_SESSION: PlanSession = {
  name: 'Push',
  description: '',
  slots: [
    { exercise: 'Bench Press', sets: 3, reps: [5, 8], kg: 60 },
    { exercise: 'Overhead Press', sets: 3, reps: [8, 12], kg: 30 },
    { exercise: 'Triceps Pushdown', sets: 4, reps: [10, 15], kg: 25 },
  ],
};

const SAMPLE_ROTATION = ['Push', 'Pull', 'Legs', 'Push'];

/** What the gallery remembers while you look: its detail pane, the sheet and dialogs, and the sample controls' values. */
export function useGalleryState() {
  const [showDetail, setShowDetail] = React.useState(false);
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [confirm, setConfirm] = React.useState<GalleryConfirm>('none');
  const [theme, setTheme] = React.useState<GalleryTheme>('light');
  const [weight, setWeight] = React.useState(60);
  const [session, setSession] = React.useState(SAMPLE_SESSION);
  const [rotation, setRotation] = React.useState(SAMPLE_ROTATION);
  const [mirroredRotation, setMirroredRotation] = React.useState(SAMPLE_ROTATION);
  const [mirroredSession, setMirroredSession] = React.useState(SAMPLE_SESSION);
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
    session,
    setSession,
    rotation,
    setRotation,
    mirroredRotation,
    setMirroredRotation,
    mirroredSession,
    setMirroredSession,
  };
}

export type GalleryState = ReturnType<typeof useGalleryState>;
