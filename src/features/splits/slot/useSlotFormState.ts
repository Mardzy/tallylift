import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { useForm, type Control } from 'react-hook-form';
import { setSession, type Slot } from '../../../../lib/program';
import { supersetOf, withSuperset } from '../../../../lib/superset';
import type { WritableStore } from '../../../../lib/store/fs-store';
import { useDirtyGuard } from '../../../shared/forms';
import { useSettingsStore } from '../../../shared/settings';
import { showToast } from '../../../toast';
import {
  exerciseCount,
  flatSlots,
  parseSlotAddress,
  slotAtAddress,
  supersetWithNext,
  withSlotSaved,
  withSupersetWithNext,
} from '../splitsModel';
import { slotStrings as strings } from '../strings';
import { useSplitsQuery } from '../useSplitsState';
import { slotSchema, type SlotValues } from './slotSchema';
import { routeSegment } from '../../../shared/route-segment/routeSegment';

export interface SlotFormOptions {
  store: WritableStore;
  /** The session's name, from the address. */
  session: string;
  /** `new-<section>` or `<section>-<index>`, from the address. */
  slot: string;
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));
const href = (name: string) => `#/splits/${routeSegment(name)}`;
const empty: SlotValues = { exercise: '', sets: '', rpe: '', notes: '', superset: false };

/** The slot as typed, with the superset tag its note already had put back. */
const typedSlot = (values: SlotValues, letter: string | null): Slot => ({
  exercise: values.exercise,
  sets: values.sets.trim(),
  rpe: values.rpe.trim(),
  notes: letter ? withSuperset(values.notes, letter) : values.notes,
});

/** Add exercise and Edit exercise: one slot of a session, written back to program.md. */
export function useSlotFormState({ store, session: sessionName, slot: address }: SlotFormOptions) {
  const client = useQueryClient();
  const query = useSplitsQuery(store);
  const mirrored = useSettingsStore(s => s.leftHanded);
  const data = query.data;
  const session = data?.program.sessions.find(s => s.name === sessionName);
  const at = parseSlotAddress(address);
  const existing = session && at ? slotAtAddress(session, at) : undefined;
  const adding = at?.ki === null;
  // Its place in the session as one list, and whether another exercise follows it there.
  const place = session ? flatSlots(session).findIndex(x => x.si === at?.si && x.ki === at.ki) : -1;
  const hasNext = place >= 0 && place + 1 < exerciseCount(session!);
  const linked = session ? supersetWithNext(session, place) : false;
  // The superset tag is kept out of the Notes field, so retyping or clearing the note never drops it (#971).
  const letter = supersetOf(existing?.notes);
  const options = React.useMemo(
    () =>
      Object.entries(data?.names ?? {})
        .filter(([id, e]) => !e.archived || id === existing?.exercise)
        .map(([id, e]) => ({ value: id, label: e.name }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [data, existing],
  );
  const resolver = React.useMemo(() => zodResolver(slotSchema), []);
  const form = useForm<SlotValues>({ resolver, defaultValues: empty });
  const dirty = form.formState.isDirty;
  React.useEffect(() => {
    if (!data || dirty || existing === undefined) return;
    const filled = existing && { ...existing, notes: withSuperset(existing.notes, null), superset: linked };
    form.reset(filled ?? { ...empty, exercise: options[0]?.value ?? '' });
  }, [data, existing, linked, options, dirty, form]);
  const guard = useDirtyGuard(dirty);
  const [saving, setSaving] = React.useState(false);
  const [failure, setFailure] = React.useState<string | null>(null);

  const save = React.useCallback(
    async (values: SlotValues) => {
      if (!data || !session || !at) return;
      setSaving(true);
      setFailure(null);
      const slot = typedSlot(values, letter);
      try {
        const saved = withSlotSaved(session, at, slot);
        const next =
          hasNext && values.superset !== linked ? withSupersetWithNext(saved, place, values.superset) : saved;
        await store.updateProgram(data.athlete, md => setSession(md, session.name, next));
        await client.invalidateQueries({ queryKey: ['data'] });
        showToast(adding ? strings.added : strings.saved);
        guard.navigate(href(session.name));
      } catch (error) {
        setFailure(strings.notSaved({ message: message(error) }));
      } finally {
        setSaving(false);
      }
    },
    [data, session, at, adding, hasNext, linked, letter, place, store, client, guard],
  );
  const submit = React.useMemo(() => form.handleSubmit(save), [form, save]);
  return {
    // A failed re-read keeps the form, and what is typed in it, on what was read before.
    status: !data
      ? query.isError
        ? ('failed' as const)
        : ('loading' as const)
      : existing === undefined
        ? ('missing' as const)
        : ('ready' as const),
    loadError: query.error ? strings.loadFailed({ message: query.error.message }) : null,
    control: form.control as Control<SlotValues>,
    submit: (event?: React.BaseSyntheticEvent) => void submit(event),
    options,
    guard,
    saving,
    failure,
    mirrored,
    adding,
    hasNext,
    /** Where Back and Cancel go: the session. */
    parent: href(sessionName),
  };
}

export type SlotFormState = ReturnType<typeof useSlotFormState>;
