import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { useForm, useWatch, type Control } from 'react-hook-form';
import { formatDateInput } from '../../../lib/dates';
import { parseProfile, setProfile } from '../../../lib/profile';
import type { WritableStore } from '../../../lib/store/fs-store';
import { useDirtyGuard, type DirtyGuard } from '../../shared/forms';
import { useSettings } from '../../shared/settings';
import { showToast } from '../../toast';
import { ageFromText, profileFieldsFrom, valuesFromProfile, type ProfileFormValues } from './profileForm';
import { heightRange, profileSchema } from './profileSchema';
import { strings } from './strings';
import { profileKey, useProfileQuery } from './useProfileState';

export interface EditProfileOptions {
  store: WritableStore;
}

export interface EditProfileState {
  status: 'loading' | 'ready' | 'failed';
  loadError: string | null;
  control: Control<ProfileFormValues>;
  submit: (event?: React.BaseSyntheticEvent) => void;
  guard: DirtyGuard;
  saving: boolean;
  /** The save that did not work, as a sentence. */
  failure: string | null;
  units: 'metric' | 'imperial';
  /** The age under the date of birth: from the typed date, or the one on file when the field is empty. */
  ageNote: string | null;
  heightLimits: { min: number; max: number; unit: string };
  /** The date picked on the device, as yyyy-mm-dd, into the date of birth field. */
  pickBirthDate: (iso: string) => void;
  mirrored: boolean;
}

/** Edit profile: the form over profile.md, the save, and the question before losing changes. */
export function useEditProfileState({ store }: EditProfileOptions): EditProfileState {
  const client = useQueryClient();
  const { units, leftHanded } = useSettings();
  const query = useProfileQuery(store);
  const initial = React.useMemo(
    () => (query.data ? valuesFromProfile(query.data.profile, units) : undefined),
    [query.data, units],
  );
  const resolver = React.useMemo(() => zodResolver(profileSchema(units)), [units]);
  const form = useForm<ProfileFormValues>({
    resolver,
    defaultValues: { birthDate: '', height: '', goals: '' },
  });
  const dirty = form.formState.isDirty;
  // The saved profile fills the form, and fills it again whenever it is read afresh (a sync, the window regaining
  // focus) while nothing is typed. Typed text is never replaced, so a save can't change the form under its own leave.
  React.useEffect(() => {
    if (initial && !dirty) form.reset(initial);
  }, [initial, dirty, form]);
  const guard = useDirtyGuard(dirty);
  const [failure, setFailure] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const athlete = query.data?.athlete;

  const save = React.useCallback(
    async (values: ProfileFormValues) => {
      if (athlete === undefined) return;
      setSaving(true);
      setFailure(null);
      try {
        await store.updateProfile(athlete, md => {
          const cur = parseProfile(md);
          return setProfile(md, { ...cur, ...profileFieldsFrom(values, units, cur) });
        });
        await client.invalidateQueries({ queryKey: profileKey });
        showToast(strings.edit.saved);
        guard.navigate('#/profile');
      } catch (error) {
        setFailure(strings.edit.notSaved({ message: error instanceof Error ? error.message : String(error) }));
      } finally {
        setSaving(false);
      }
    },
    [athlete, units, store, client, guard],
  );
  const submit = React.useMemo(() => form.handleSubmit(save), [form, save]);

  const typed = useWatch({ control: form.control, name: 'birthDate' });
  const age = ageFromText(typed);
  const onFile = query.data?.profile.age ?? null;
  const ageNote =
    age !== null
      ? strings.edit.age({ age })
      : !typed.trim() && onFile !== null
        ? strings.edit.ageOnFile({ age: onFile })
        : null;

  const pickBirthDate = React.useCallback(
    (iso: string) => form.setValue('birthDate', formatDateInput(iso), { shouldDirty: true, shouldValidate: true }),
    [form],
  );

  return {
    // A failed re-read keeps the form, and what is typed in it, on what was read before.
    status: query.data ? 'ready' : query.isError ? 'failed' : 'loading',
    loadError: query.error ? strings.loadFailed({ message: query.error.message }) : null,
    control: form.control,
    submit: event => void submit(event),
    guard,
    saving,
    failure,
    units,
    ageNote,
    heightLimits: heightRange(units),
    pickBirthDate,
    mirrored: leftHanded,
  };
}
