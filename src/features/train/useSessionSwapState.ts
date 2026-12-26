import { nextUp, planText } from '../../../lib/active';
import { pullPlanForward } from '../../../lib/commands/early-plan';
import { formatDate, todayIso } from '../../../lib/dates';
import type { WritableStore } from '../../../lib/store/fs-store';
import { showToast } from '../../toast';
import { strings } from './strings';
import type { SplitInfo } from './useSplitInfoState';

export interface SwapOption {
  name: string;
  /** The rotation's next session. */
  next: boolean;
}

interface Options {
  store: WritableStore;
  info: SplitInfo | null;
  /** The day that would become the chosen session. */
  date: string;
  onClose: () => void;
  onDone: () => void;
}

/** "Do a different session": the split's sessions, whether sets are already logged on `date`, and the swap itself. */
export function useSessionSwapState({ store, info, date, onClose, onDone }: Options) {
  const program = info?.program ?? null;
  const started = info?.logs[date]?.actual.some(a => a.sets.length) ?? false;
  const next = program && info ? nextUp(program, info.logs) : null;
  const sessions: SwapOption[] = (program?.sessions ?? []).map(s => ({ name: s.name, next: s.name === next?.name }));
  const choose = async (name: string) => {
    const session = program?.sessions.find(s => s.name === name);
    if (!session || !info) return;
    // Training early (#878): the session of the nearest plan ahead brings that plan to today.
    const from = date === todayIso() ? await pullPlanForward(store, info.athlete, name, date) : null;
    if (!from && !(await store.replaceDay(info.athlete, date, planText(session, info.logs, date))))
      return showToast(strings.swapFailed);
    onClose();
    onDone();
    showToast(from ? strings.movedEarly({ session: name, date: formatDate(from) }) : strings.swapped(name));
  };
  return { started, sessions, choose };
}
