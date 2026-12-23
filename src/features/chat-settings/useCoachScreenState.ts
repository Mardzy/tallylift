import * as React from 'react';
import { MODELS, type ModelId, removeKey, keyEnding, setModel, setReturnTo, useCoachStore } from '../../shared/coach';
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

export function useCoachScreenState(): CoachScreenState {
  const apiKey = useCoachStore(s => s.apiKey);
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
    statusTitle: hasKey ? strings.ready : strings.notSetUp,
    statusText: hasKey
      ? strings.statusReady({ model: strings.modelName(model), ending: keyEnding(apiKey) })
      : strings.statusNotSetUp,
    model,
    chooseModel,
    confirmOpen,
    askRemove: React.useCallback(() => setConfirmOpen(true), []),
    cancelRemove: React.useCallback(() => setConfirmOpen(false), []),
    remove,
    mirrored: leftHanded,
  };
}
