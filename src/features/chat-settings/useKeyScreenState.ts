import * as React from 'react';
import { checkApiKey, mapError } from '../../../lib/agent/client';
import { saveKey, setReturnTo, useCoachStore } from '../../shared/coach';
import { useSettings } from '../../shared/settings';
import { showToast } from '../../toast';
import { strings } from './strings';

export type KeyStatus = 'idle' | 'checking' | 'bad_key' | 'offline' | 'other';

export interface KeyScreenState {
  /** A key is already saved, so this is Replace and a good check says "Key replaced". */
  replacing: boolean;
  value: string;
  change: (value: string) => void;
  status: KeyStatus;
  /** The sentence under the field for a failed check, or null. */
  error: string | null;
  canSubmit: boolean;
  submit: () => void;
  mirrored: boolean;
}

const ERRORS: Partial<Record<KeyStatus, string>> = {
  bad_key: strings.badKey,
  offline: strings.offline,
  other: strings.otherError,
};

/** One cheap call checks the key; only a key Anthropic accepted is saved. */
export function useKeyScreenState(): KeyScreenState {
  const [replacing] = React.useState(() => useCoachStore.getState().apiKey !== null);
  const { leftHanded } = useSettings();
  const [value, setValue] = React.useState('');
  const [status, setStatus] = React.useState<KeyStatus>('idle');
  const change = React.useCallback((next: string) => {
    setValue(next);
    setStatus('idle');
  }, []);
  const key = value.trim();
  const submit = React.useCallback(() => {
    if (!key || status === 'checking') return;
    setStatus('checking');
    checkApiKey({ apiKey: key }).then(
      () => {
        saveKey(key);
        const { returnTo } = useCoachStore.getState();
        setReturnTo(null);
        showToast(replacing ? strings.replacedToast : strings.savedToast);
        location.hash = returnTo ?? '#/more/coach';
      },
      (error: unknown) => {
        const { code } = mapError(error);
        setStatus(code === 'bad_key' ? 'bad_key' : code === 'offline' ? 'offline' : 'other');
      },
    );
  }, [key, status, replacing]);
  return {
    replacing,
    value,
    change,
    status,
    error: ERRORS[status] ?? null,
    canSubmit: key !== '' && status !== 'checking',
    submit,
    mirrored: leftHanded,
  };
}
