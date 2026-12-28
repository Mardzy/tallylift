// The add/edit exercise form's state (#212): the exercise being edited, validation, the save and the leave guard.
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { useForm, type Control } from 'react-hook-form';
import { EQUIPMENT, MECHANICS, MUSCLES, takenNames, validateExercise } from '../../../lib/exercise-edit';
import type { WritableStore } from '../../../lib/store/fs-store';
import type { ExerciseDisplay } from '../../../lib/types';
import { useDirtyGuard, type DirtyGuard } from '../../shared/forms';
import { useSettings } from '../../shared/settings';
import { showToast } from '../../toast';
import { exerciseFormFrom, exerciseToSave, startValues, type ExerciseFormValues } from './exerciseForm';
import { exerciseSchema } from './exerciseSchema';
import { strings } from './strings';
import { routeSegment } from '../../shared/route-segment/routeSegment';

export interface ExerciseFormOptions {
  store: WritableStore;
  /** The exercise's id, or null for a new one. */
  id: string | null;
  /** Where Back goes, or null when the shell shows none. */
  back: string | null;
}

export interface ExerciseFormState {
  status: 'loading' | 'ready' | 'missing' | 'failed';
  loadError: string | null;
  control: Control<ExerciseFormValues>;
  submit: (event?: React.BaseSyntheticEvent) => void;
  guard: DirtyGuard;
  saving: boolean;
  /** The save that did not work, as a sentence. */
  failure: string | null;
  adding: boolean;
  /** Where Back goes, from the route. */
  back: string | null;
  /** Where Cancel goes: the exercise, or the list for a new one. */
  parent: string;
  mirrored: boolean;
}

const option = (value: string) => ({ value, label: value });
export const equipmentOptions = EQUIPMENT.map(option);
export const muscleOptions = MUSCLES.map(option);
export const typeOptions = MECHANICS.map(option);

const detailHref = (id: string) => `#/exercises/${routeSegment(id)}`;
const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

export function useExerciseFormState({ store, id, back }: ExerciseFormOptions): ExerciseFormState {
  const client = useQueryClient();
  const { leftHanded } = useSettings();
  // Starts with `data`, so a write to the exercises refetches it.
  const query = useQuery<{ names: Record<string, ExerciseDisplay>; table: Map<string, string> }, Error>({
    queryKey: ['data', 'library-form'],
    queryFn: async () => {
      const [list, aliases] = await Promise.all([store.readExerciseNames(), store.readExerciseAliases()]);
      return { names: list, table: aliases };
    },
  });
  const names = query.data?.names;
  const table = query.data?.table;
  const existing = id && names ? names[id] : undefined;
  const taken = React.useMemo(() => (names ? takenNames(names, id, table) : new Set<string>()), [names, id, table]);
  const resolver = React.useMemo(() => zodResolver(exerciseSchema(taken, existing?.aliases)), [taken, existing]);
  const form = useForm<ExerciseFormValues>({ resolver, defaultValues: startValues(undefined) });
  const dirty = form.formState.isDirty;
  // The saved exercise fills the form, and fills it again when it is read afresh while nothing is typed.
  React.useEffect(() => {
    if (names && !dirty && (id === null || existing)) form.reset(startValues(existing));
  }, [names, existing, id, dirty, form]);
  const guard = useDirtyGuard(dirty);
  const [failure, setFailure] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const save = React.useCallback(
    async (values: ExerciseFormValues) => {
      // The schema holds the same rules; this turns the form into the exercise to write.
      const { value } = validateExercise(exerciseFormFrom(values), taken, existing?.aliases);
      if (!value) return;
      setSaving(true);
      setFailure(null);
      try {
        const key = id ?? value.name;
        await store.saveExercise(key, exerciseToSave(existing, value));
        await client.invalidateQueries({ queryKey: ['data'] });
        showToast(id ? strings.form.saved(value.name) : strings.form.added(value.name));
        guard.navigate(detailHref(key));
      } catch (error) {
        setFailure(strings.form.notSaved(message(error)));
      } finally {
        setSaving(false);
      }
    },
    [id, existing, taken, store, client, guard],
  );
  const submit = React.useMemo(() => form.handleSubmit(save), [form, save]);

  return {
    // A failed re-read keeps the form, and what is typed in it, on what was read before.
    status: !names ? (query.isError ? 'failed' : 'loading') : id && !existing ? 'missing' : 'ready',
    loadError: query.error ? strings.error(query.error.message) : null,
    control: form.control,
    submit: event => void submit(event),
    guard,
    saving,
    failure,
    adding: id === null,
    back,
    parent: id ? detailHref(id) : '#/exercises',
    mirrored: leftHanded,
  };
}
