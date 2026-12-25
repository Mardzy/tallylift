import * as React from 'react';
import { checkApiKey, mapError } from '../../../lib/agent/client';
import { requestOpenCoach, saveKey, setReturnTo, useCoachStore } from '../../shared/coach';
import { SecretStoreError } from '../../shared/secrets';
import { useSettings } from '../../shared/settings';
import { showToast } from '../../toast';
import { strings } from './strings';

export type KeyStatus =
  'idle' | 'checking' | 'wrong_format' | 'bad_key' | 'offline' | 'other' | 'save_failed' | 'no_secret_service';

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
  wrong_format: strings.wrongKeyFormat,
  bad_key: strings.badKey,
  offline: strings.offline,
  other: strings.otherError,
  save_failed: strings.saveFailed,
  no_secret_service: strings.noSecretService,
};

/** Every Anthropic API key starts with this; anything else is never sent. */
const KEY_PREFIX = 'sk-ant-';

/** One cheap call checks the key; only a key Anthropic accepted is saved. */
export function useKeyScreenState(): KeyScreenState {
  // Live, so a reload straight onto this screen says Replace once the key has been read.
  const replacing = useCoachStore(s => s.apiKey !== null);
  const { leftHanded } = useSettings();
  const [value, setValue] = React.useState('');
  const [status, setStatus] = React.useState<KeyStatus>('idle');
  const change = React.useCallback((next: string) => {
    setValue(next);
    setStatus('idle');
  }, []);
  const key = value.trim();
  const abortRef = React.useRef<AbortController | null>(null);
  // Leaving the screen (Cancel, back) abandons a check still in flight: it must not save the key or navigate.
  React.useEffect(() => () => abortRef.current?.abort(), []);
  const submit = React.useCallback(() => {
    if (!key || status === 'checking') return;
    if (!key.startsWith(KEY_PREFIX)) {
      setStatus('wrong_format');
      return;
    }
    const wasReplacing = replacing;
    setStatus('checking');
    // Only the latest check may save: a resubmit abandons the one before it.
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    checkApiKey({ apiKey: key }, controller.signal).then(
      () => {
        if (controller.signal.aborted) return;
        abortRef.current = null;
        saveKey(key).then(
          () => {
            const { returnTo, reopenChat } = useCoachStore.getState();
            setReturnTo(null);
            showToast(wasReplacing ? strings.replacedToast : strings.savedToast);
            location.hash = returnTo ?? '#/more/coach';
            if (reopenChat) requestOpenCoach(null);
          },
          (e: unknown) =>
            setStatus(e instanceof SecretStoreError && e.unavailable ? 'no_secret_service' : 'save_failed'),
        );
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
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
