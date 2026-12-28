import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { useForm, type Control } from 'react-hook-form';
import { setSession, type ProgramSession } from '../../../../lib/program';
import type { WritableStore } from '../../../../lib/store/fs-store';
import { useDirtyGuard } from '../../../shared/forms';
import { useSettingsStore } from '../../../shared/settings';
import { showToast } from '../../../toast';
import type { EditSplitValues } from '../editSplitSchema';
import { sessionStrings as strings } from '../strings';
import { useSplitsQuery } from '../useSplitsState';
import { sessionSchema } from './sessionSchema';
import { routeSegment } from '../../../shared/route-segment/routeSegment';

export interface SessionFormOptions {
  store: WritableStore;
  /** The session being edited, or null to add one. */
  name: string | null;
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));
const href = (name: string) => `#/splits/${routeSegment(name)}`;

/** Add session and Edit session: the name and description form over program.md, and the question before losing changes. */
export function useSessionFormState({ store, name }: SessionFormOptions) {
  const client = useQueryClient();
  const query = useSplitsQuery(store);
  const mirrored = useSettingsStore(s => s.leftHanded);
  const data = query.data;
  const existing = data && name !== null ? data.program.sessions.find(s => s.name === name) : undefined;
  const others = React.useMemo(
    () => (data?.program.sessions ?? []).map(s => s.name).filter(n => n !== name),
    [data, name],
  );
  const resolver = React.useMemo(() => zodResolver(sessionSchema(others)), [others]);
  const form = useForm<EditSplitValues>({ resolver, defaultValues: { name: '', description: '' } });
  const dirty = form.formState.isDirty;
  React.useEffect(() => {
    if (data && !dirty) form.reset({ name: existing?.name ?? '', description: existing?.description ?? '' });
  }, [data, existing, dirty, form]);
  const guard = useDirtyGuard(dirty);
  const [saving, setSaving] = React.useState(false);
  const [failure, setFailure] = React.useState<string | null>(null);

  const save = React.useCallback(
    async (values: EditSplitValues) => {
      if (!data) return;
      setSaving(true);
      setFailure(null);
      const next = {
        ...(existing ?? { sections: [], extra: '' }),
        name: values.name.trim(),
        description: values.description.trim(),
      } as ProgramSession;
      try {
        // Days first: if it fails part way, the split still has the old name and saving again finishes the job.
        if (existing) await store.renameSessionInLogs(data.athlete, existing.name, next.name);
        await store.updateProgram(data.athlete, md => setSession(md, existing?.name ?? null, next));
        await client.invalidateQueries({ queryKey: ['data'] });
        showToast((existing ? strings.form.saved : strings.form.added)({ name: next.name }));
        guard.navigate(href(next.name));
      } catch (error) {
        setFailure(strings.notSaved({ message: message(error) }));
      } finally {
        setSaving(false);
      }
    },
    [data, existing, store, client, guard],
  );
  const submit = React.useMemo(() => form.handleSubmit(save), [form, save]);
  const missing = data !== undefined && name !== null && !existing;
  return {
    // A failed re-read keeps the form, and what is typed in it, on what was read before.
    status: !data
      ? query.isError
        ? ('failed' as const)
        : ('loading' as const)
        : missing
          ? ('missing' as const)
          : ('ready' as const),
    loadError: query.error ? strings.loadFailed({ message: query.error.message }) : null,
    control: form.control as Control<EditSplitValues>,
    submit: (event?: React.BaseSyntheticEvent) => void submit(event),
    guard,
    saving,
    failure,
    mirrored,
    adding: name === null,
    /** Where Back and Cancel go: the session being edited, or Splits. */
    parent: name === null ? '#/splits' : href(name),
  };
}

export type SessionFormState = ReturnType<typeof useSessionFormState>;
