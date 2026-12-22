// The composer's behaviour (#171): the draft, Send and Stop, and keeping focus in the field. The conversation itself
// (draft, send, stop, status) comes from the chat context; the model name from the AI coach settings.
import * as React from 'react';
import { useCoachStore, type ModelId } from '../../shared/coach';
import { useChatContext } from './ChatContext';
import { composerRows, isSendKey } from './composerRows';

export interface ComposerState {
  draft: string;
  rows: number;
  model: ModelId;
  /** The turn is running: the button is Stop. */
  working: boolean;
  /** Send has nothing to send: the draft is empty or only spaces. */
  sendDisabled: boolean;
  /** Callback ref for the field, so Send can put focus back in it. */
  setField: (element: HTMLTextAreaElement | null) => void;
  onChange: (_: unknown, data: { value: string }) => void;
  onCompositionStart: () => void;
  onCompositionEnd: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  /** Send the draft, or stop the turn while it is working. */
  onPress: () => void;
}

export function useComposerState(): ComposerState {
  const draft = useChatContext(c => c.draft);
  const status = useChatContext(c => c.status);
  const setDraft = useChatContext(c => c.setDraft);
  const send = useChatContext(c => c.send);
  const stop = useChatContext(c => c.stop);
  const model = useCoachStore(s => s.model);
  const [field, setField] = React.useState<HTMLTextAreaElement | null>(null);
  /** An IME is composing. Safari reports the Enter that ends a composition after `isComposing` is already false, so
   * the flag is cleared a tick after compositionend. */
  const [composing, setComposing] = React.useState(false);
  const working = status === 'working';
  const sendDisabled = draft.trim() === '';

  const submit = () => {
    if (working || sendDisabled) return;
    void send(draft);
    field?.focus();
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!isSendKey({ key: e.key, shiftKey: e.shiftKey, isComposing: composing || e.nativeEvent.isComposing })) {
      return;
    }
    // While working, Enter does nothing: the turn is not queued behind the one running.
    e.preventDefault();
    submit();
  };
  return {
    draft,
    rows: composerRows(draft),
    model,
    working,
    sendDisabled,
    setField,
    onChange: (_, data) => setDraft(data.value),
    onCompositionStart: () => {
      setComposing(true);
    },
    onCompositionEnd: () => {
      setTimeout(() => {
        setComposing(false);
      }, 0);
    },
    onKeyDown,
    onPress: working ? stop : submit,
  };
}
