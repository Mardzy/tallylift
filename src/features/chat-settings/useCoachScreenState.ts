import * as React from 'react';
import {
  MODELS,
  type CoachState,
  type ModelId,
  removeKey,
  keyEnding,
  setModel,
  setReturnTo,
  useCoachStore,
} from '../../shared/coach';
import { useSettings } from '../../shared/settings';
import { showToast } from '../../toast';
import { strings } from './strings';

export interface CoachScreenState {
  hasKey: boolean;
  /** "Ready" with the model and the key's ending, or the not-set-up line. */
  statusTitle: string;
  statusText: string;
  model: ModelId;
  chooseModel: (value: string) => void;
  confirmOpen: boolean;
  askRemove: () => void;
  cancelRemove: () => void;
  remove: () => void;
  mirrored: boolean;
}

/** The status card's two lines: the key is read from the device first, and a keystore that cannot be read is not "not set up". */
function statusLines(keyStatus: CoachState['keyStatus'], apiKey: string | null, model: ModelId) {
  if (apiKey !== null) {
    return {
      statusTitle: strings.ready,
      statusText: strings.statusReady({ model: strings.modelName(model), ending: keyEnding(apiKey) }),
    };
  }
  if (keyStatus === 'loading') return { statusTitle: strings.checking, statusText: '' };
  if (keyStatus === 'error') return { statusTitle: strings.keyUnavailable, statusText: strings.statusKeyUnavailable };
  return { statusTitle: strings.notSetUp, statusText: strings.statusNotSetUp };
}

export function useCoachScreenState(): CoachScreenState {
  const apiKey = useCoachStore(s => s.apiKey);
  const keyStatus = useCoachStore(s => s.keyStatus);
  const model = useCoachStore(s => s.model);
  const { leftHanded } = useSettings();
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  // Landing here means the person went up into More: a key added later returns here, not to a chat they left.
  React.useEffect(() => setReturnTo(null), []);
  const chooseModel = React.useCallback((value: string) => {
    const picked = MODELS.find(m => m === value);
    if (picked) setModel(picked);
  }, []);
  const remove = React.useCallback(() => {
    removeKey().then(
      () => showToast(strings.removedToast),
      () => showToast(strings.removeFailedToast),
    );
    setConfirmOpen(false);
  }, []);
  const hasKey = apiKey !== null;
  return {
    hasKey,
    ...statusLines(keyStatus, apiKey, model),
    model,
    chooseModel,
    confirmOpen,
    askRemove: React.useCallback(() => setConfirmOpen(true), []),
    cancelRemove: React.useCallback(() => setConfirmOpen(false), []),
    remove,
    mirrored: leftHanded,
  };
}
