import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { useForm, type Control } from 'react-hook-form';
import { formatDateInput } from '../../../lib/dates';
import { parseProfile, setProfile } from '../../../lib/profile';
import type { WritableStore } from '../../../lib/store/fs-store';
import { heightUnit } from '../../../lib/units';
import { useDirtyGuard, type DirtyGuard } from '../../shared/forms';
import { useSettings } from '../../shared/settings';
import { showToast } from '../../toast';
import { strings } from './strings';
import { profileKey, useProfileQuery } from './useProfileState';
import {
  measurementFrom,
  noMeasurements,
  valuesFromMeasurement,
  type MeasurementFormValues,
} from './measurementFormValues';
import { measurementRange, measurementSchema } from './measurementSchema';

export interface MeasurementFormOptions {
  store: WritableStore;
  /** The ISO date of the entry to edit, or null to add one. */
  date: string | null;
}

export interface MeasurementFormState {
  /** `missing` is an edit of a date with no entry. */
  status: 'loading' | 'ready' | 'failed' | 'missing';
  loadError: string | null;
  editing: boolean;
  control: Control<MeasurementFormValues>;
  submit: (event?: React.BaseSyntheticEvent) => void;
  guard: DirtyGuard;
  saving: boolean;
  /** The save that did not work, as a sentence. */
  failure: string | null;
  /** The unit the fields are typed in, from the Units setting. */
  unit: string;
  limits: { min: number; max: number; unit: string };
  /** The date picked on the device (yyyy-mm-dd), as yyyy-mm-dd, into the date field. */
  pickDate: (iso: string) => void;
  mirrored: boolean;
}

/** Add or edit one day's measurements: the form over profile.md, the save, and the question before losing changes. */
export function useMeasurementFormState({ store, date }: MeasurementFormOptions): MeasurementFormState {
  const client = useQueryClient();
  const { units, leftHanded } = useSettings();
  const query = useProfileQuery(store);
  const entries = query.data?.profile.measurements;
  const old = date === null ? undefined : entries?.find(m => m.date === date);
  const initial = React.useMemo(() => (entries ? valuesFromMeasurement(old, units) : undefined), [entries, old, units]);
  const taken = React.useMemo(() => (entries ?? []).map(m => m.date).filter(d => d !== date), [entries, date]);
  const resolver = React.useMemo(() => zodResolver(measurementSchema(units, taken)), [units, taken]);
  const form = useForm<MeasurementFormValues>({ resolver, defaultValues: valuesFromMeasurement(undefined, units) });
  const dirty = form.formState.isDirty;
  // The saved entry fills the form, and fills it again when the file is read afresh while nothing is typed.
  React.useEffect(() => {
    if (initial && !dirty) form.reset(initial);
  }, [initial, dirty, form]);
  const guard = useDirtyGuard(dirty);
  const [failure, setFailure] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const athlete = query.data?.athlete;
  const editing = date !== null;

  const save = React.useCallback(
    async (values: MeasurementFormValues) => {
      if (athlete === undefined) return;
      setFailure(null);
      if (noMeasurements(values)) return setFailure(strings.measurementForm.none);
      setSaving(true);
      try {
        await store.updateProfile(athlete, md => {
          const cur = parseProfile(md);
          const stored = cur.measurements.find(m => m.date === date);
          const entry = measurementFrom(values, units, stored);
          return setProfile(md, { ...cur, measurements: [...cur.measurements.filter(m => m.date !== date), entry] });
        });
        await client.invalidateQueries({ queryKey: profileKey });
        showToast(editing ? strings.measurementForm.saved : strings.measurementForm.added);
        guard.navigate('#/profile');
      } catch (error) {
        setFailure(
          strings.measurementForm.notSaved({ message: error instanceof Error ? error.message : String(error) }),
        );
      } finally {
        setSaving(false);
      }
    },
    [athlete, units, store, client, guard, date, editing],
  );
  const submit = React.useMemo(() => form.handleSubmit(save), [form, save]);

  const pickDate = React.useCallback(
    (iso: string) => form.setValue('date', formatDateInput(iso), { shouldDirty: true, shouldValidate: true }),
    [form],
  );

  // A failed re-read keeps the form, and what is typed in it, on what was read before.
  const status: MeasurementFormState['status'] = !query.data
    ? query.isError
      ? 'failed'
      : 'loading'
    : editing && !old && !dirty
      ? 'missing'
      : 'ready';
  return {
    status,
    loadError: query.error ? strings.loadFailed({ message: query.error.message }) : null,
    editing,
    control: form.control,
    submit: event => void submit(event),
    guard,
    saving,
    failure,
    unit: heightUnit(units),
    limits: measurementRange(units),
    pickDate,
    mirrored: leftHanded,
  };
}
