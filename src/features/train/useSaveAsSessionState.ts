import { zodResolver } from '@hookform/resolvers/zod';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { parseProgram, setRotation, setSession } from '../../../lib/program';
import type { WritableStore } from '../../../lib/store/fs-store';
import { supersetOf, withSuperset } from '../../../lib/superset';
import { showToast } from '../../toast';
import { saveAsSessionSchema, type SaveAsSessionValues } from './saveAsSessionSchema';
import { strings } from './strings';
import type { SplitInfo } from './useSplitInfoState';

interface Options {
  store: WritableStore;
  info: SplitInfo | null;
  date: string;
  /** The name to start from: today's session name. */
  sessionName: string;
  onClose: () => void;
  onDone: () => void;
}

/** "Save as a session": keep today's workout as a session of the split, in the rotation or as a spare. */
export function useSaveAsSessionState({ store, info, date, sessionName, onClose, onDone }: Options) {
  const others = React.useMemo(() => (info?.program?.sessions ?? []).map(s => s.name), [info]);
  const resolver = React.useMemo(() => zodResolver(saveAsSessionSchema(others)), [others]);
  const form = useForm<SaveAsSessionValues>({ resolver, defaultValues: { name: sessionName, where: 'spare' } });
  const save = React.useCallback(
    async (values: SaveAsSessionValues) => {
      const program = info?.program;
      if (!info || !program) return;
      const plan = info.logs[date]?.plan ?? [];
      const slots = plan.map(p => ({
        exercise: p.exercise,
        sets: `${p.sets.length} x ${p.sets[0]?.reps.replace(/\+$/, '') ?? '8'}`,
        rpe: '',
        // A superset of today's workout stays one in the session (#971).
        notes: withSuperset('', supersetOf(p.note)),
      }));
      const saved = values.name.trim();
      const inRotation = values.where === 'rotation';
      await store.updateProgram(info.athlete, md => {
        const withSession = setSession(md, null, {
          name: saved,
          description: '',
          extra: '',
          sections: [{ name: '', slots }],
        });
        return inRotation ? setRotation(withSession, [...parseProgram(md).rotation, saved]) : withSession;
      });
      onClose();
      onDone();
      showToast(inRotation ? strings.savedInRotation(saved) : strings.savedSpare(saved));
    },
    [store, info, date, onClose, onDone],
  );
  const submit = React.useMemo(() => form.handleSubmit(save), [form, save]);
  return { control: form.control, save: () => void submit() };
}
