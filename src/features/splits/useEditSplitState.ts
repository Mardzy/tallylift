import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { useForm, type Control } from 'react-hook-form';
import { setRotation, setSplitInfo } from '../../../lib/program';
import type { WritableStore } from '../../../lib/store/fs-store';
import { useDirtyGuard, type DirtyGuard } from '../../shared/forms';
import { useSettingsStore } from '../../shared/settings';
import { showToast } from '../../toast';
import { editSplitSchema, type EditSplitValues } from './editSplitSchema';
import { useSplitsQuery } from './useSplitsState';
import { applySessionOrder, moved, sameList } from './splitsModel';
import { strings } from './strings';

export interface EditSplitOptions {
  store: WritableStore;
  /** Call after a write, so the screens that read by revision read again. */
  onChanged: () => void;
}

export const PARENT = '#/splits';

export interface EditSplitState {
  status: 'loading' | 'ready' | 'failed';
  loadError: string | null;
  control: Control<EditSplitValues>;
  submit: (event?: React.BaseSyntheticEvent) => void;
  guard: DirtyGuard;
  saving: boolean;
  failure: string | null;
  rotation: string[];
  setRotation: (rotation: string[]) => void;
  /** The names of the split's sessions, as they stand in the order being edited. */
  order: string[];
  moveSession: (index: number, by: -1 | 1) => void;
  mirrored: boolean;
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Edit split: the name and description form, the rotation and the order of the sessions, saved together. */
export function useEditSplitState({ store, onChanged }: EditSplitOptions): EditSplitState {
  const client = useQueryClient();
  const query = useSplitsQuery(store);
  const mirrored = useSettingsStore(s => s.leftHanded);
  const data = query.data;
  const form = useForm<EditSplitValues>({
    resolver: zodResolver(editSplitSchema),
    defaultValues: { name: '', description: '' },
  });
  const savedRotation = React.useMemo(() => data?.program.rotation ?? [], [data]);
  const savedOrder = React.useMemo(() => data?.program.sessions.map(s => s.name) ?? [], [data]);
  // What was changed on this screen, or null while the saved list stands: nothing is copied from the data.
  const [rotationEdit, setRotationEdit] = React.useState<string[] | null>(null);
  const [orderEdit, setOrderEdit] = React.useState<string[] | null>(null);
  const rotation = rotationEdit ?? savedRotation;
  const order = orderEdit ?? savedOrder;
  const dirty = form.formState.isDirty || !sameList(rotation, savedRotation) || !sameList(order, savedOrder);
  // The saved split fills the form, and fills it again when it is read afresh while nothing is changed.
  React.useEffect(() => {
    if (data && !dirty) form.reset({ name: data.program.title, description: data.program.description });
  }, [data, dirty, form]);
  const guard = useDirtyGuard(dirty);
  const [saving, setSaving] = React.useState(false);
  const [failure, setFailure] = React.useState<string | null>(null);

  const save = React.useCallback(
    async (values: EditSplitValues) => {
      if (!data) return;
      setSaving(true);
      setFailure(null);
      try {
        await store.updateProgram(data.athlete, md =>
          applySessionOrder(setRotation(setSplitInfo(md, values.name.trim(), values.description), rotation), order),
        );
        onChanged();
        await client.invalidateQueries({ queryKey: ['data'] });
        showToast(strings.edit.saved);
        guard.navigate(PARENT);
      } catch (error) {
        setFailure(strings.notSaved({ message: message(error) }));
      } finally {
        setSaving(false);
      }
    },
    [data, store, rotation, order, onChanged, client, guard],
  );
  const submit = React.useMemo(() => form.handleSubmit(save), [form, save]);
  const moveSession = React.useCallback((index: number, by: -1 | 1) => setOrderEdit(moved(order, index, by)), [order]);

  return {
    status: query.isError ? 'failed' : data ? 'ready' : 'loading',
    loadError: query.error ? strings.loadFailed({ message: query.error.message }) : null,
    control: form.control,
    submit: event => void submit(event),
    guard,
    saving,
    failure,
    rotation,
    setRotation: setRotationEdit,
    order,
    moveSession,
    mirrored,
  };
}
