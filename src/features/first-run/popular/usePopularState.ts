import * as React from 'react';
import { TEMPLATES, type ExampleId } from '../../../../lib/templates';
import { exampleDraft, loadDraft, saveDraft } from '../../../shared/onboarding';
import { useSettingsStore } from '../../../shared/settings';

/** Where picking an example goes: the builder, at its edit step. */
const BUILDER = '#/build';

/** The guide to popular splits: which example is waiting for "Replace your unfinished split?", and what picking one does. */
export function usePopularState(parent: string | null = null) {
  const mirrored = useSettingsStore(s => s.leftHanded);
  const [replacing, setReplacing] = React.useState<ExampleId | null>(null);
  const copy = React.useCallback((id: ExampleId) => {
    saveDraft(exampleDraft(id));
    location.hash = BUILDER;
  }, []);
  const select = React.useCallback((id: ExampleId) => (loadDraft()?.plan ? setReplacing(id) : copy(id)), [copy]);
  const cancel = React.useCallback(() => setReplacing(null), []);
  const confirm = React.useCallback(() => {
    if (replacing) copy(replacing);
    setReplacing(null);
  }, [replacing, copy]);
  return { mirrored, parent, templates: TEMPLATES, replacing: replacing !== null, select, cancel, confirm };
}

export type PopularState = ReturnType<typeof usePopularState>;
