import { useEventCallback } from '@fluentui/react-components';
import * as React from 'react';
import { parseProgram, setRotation, setSession, validateSession } from '../../../lib/program';
import type { WritableStore } from '../../../lib/store/fs-store';
import { showToast } from '../../toast';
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
  const [name, setName] = React.useState(sessionName);
  const [inRotation, setInRotation] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const onNameChange = useEventCallback((_: unknown, data: { value: string }) => setName(data.value));
  const onWhereChange = useEventCallback((_: unknown, data: { value: string }) =>
    setInRotation(data.value === 'rotation'),
  );
  const save = useEventCallback(async () => {
    const program = info?.program;
    if (!info || !program) return;
    const e = validateSession(
      name,
      program.sessions.map(s => s.name),
    );
    setError(e);
    if (e) return;
    const plan = info.logs[date]?.plan ?? [];
    const slots = plan.map(p => ({
      exercise: p.exercise,
      sets: `${p.sets.length} x ${p.sets[0]?.reps.replace(/\+$/, '') ?? '8'}`,
      rpe: '',
      notes: '',
    }));
    const saved = name.trim();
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
  });
  return { name, inRotation, error, save: () => void save(), onNameChange, onWhereChange };
}
