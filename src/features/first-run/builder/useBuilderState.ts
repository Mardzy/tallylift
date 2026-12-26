import * as React from 'react';
import { clearDraft, freshDraft, loadDraft, saveDraft, stepNumber, type Draft } from '../../../shared/onboarding';
import type { WritableStore } from '../../../../lib/store/fs-store';
import type { ExerciseNames } from '../../../../lib/types';
import { followFromOverlay, leaveOverlay, useBackToClose } from '../../../ui/useBackToClose';
import { useSettingsStore } from '../../../shared/settings';
import { canGoNext, choose, invalidNames, move, renameAt, repeatedNames, resizeNames } from './builderSteps';
import { useEditStepState } from './useEditStepState';
import { useFinishState } from './useFinishState';

/** Where Save and exit and a discarded draft go. */
const HOME = '#/today';

/** What the split builder needs from its screen. */
export interface BuilderOptions {
  store: WritableStore;
  library: ExerciseNames;
  /** The hash the title bar's Back goes up to, or null when the route has none. */
  parent?: string | null;
}

/** What the split builder remembers: the draft (saved on every change) and whether Discard is asking. */
export function useBuilderState({ store, library, parent = null }: BuilderOptions) {
  const [draft, setDraft] = React.useState<Draft>(() => loadDraft() ?? freshDraft());
  const [discarding, setDiscarding] = React.useState(false);
  const mirrored = useSettingsStore(s => s.leftHanded);
  const edit = useEditStepState(draft, setDraft, library);
  const finish = useFinishState({ store, library, plan: draft.plan });
  React.useEffect(() => {
    saveDraft(draft);
  }, [draft]);
  // Each step starts at its top, not where Next was tapped.
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [draft.step]);
  const pick = React.useCallback((value: string) => setDraft(d => choose(d, value as NonNullable<Draft['from']>)), []);
  const next = React.useCallback(() => setDraft(d => move(d, 1)), []);
  const back = React.useCallback(() => setDraft(d => move(d, -1)), []);
  // Android's Back goes one step back, like the Back button, until the first step; there it leaves as usual.
  useBackToClose(draft.step !== 'start', back, draft.step);
  const setSessionCount = React.useCallback(
    (count: number) => setDraft(d => ({ ...d, customNames: resizeNames(d.customNames, count) })),
    [],
  );
  const renameSession = React.useCallback(
    (index: number, name: string) => setDraft(d => ({ ...d, customNames: renameAt(d.customNames, index, name) })),
    [],
  );
  // Save and exit is a link; it goes through the same way out as the rest, so no layer is left behind.
  const exit = React.useCallback((e: React.MouseEvent) => followFromOverlay(e, () => void (location.hash = HOME)), []);
  const askDiscard = React.useCallback(() => setDiscarding(true), []);
  const cancelDiscard = React.useCallback(() => setDiscarding(false), []);
  const discard = React.useCallback(() => {
    clearDraft();
    leaveOverlay(() => void (location.hash = HOME));
  }, []);
  return {
    draft,
    progress: stepNumber(draft),
    canNext: canGoNext(draft),
    repeatedNames: repeatedNames(draft.customNames),
    invalidNames: invalidNames(draft.customNames),
    mirrored,
    edit,
    finish,
    discarding,
    home: HOME,
    exit,
    parent,
    pick,
    next,
    back,
    setSessionCount,
    renameSession,
    askDiscard,
    cancelDiscard,
    discard,
  };
}

export type BuilderState = ReturnType<typeof useBuilderState>;
