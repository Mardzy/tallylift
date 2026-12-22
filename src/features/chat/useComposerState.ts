// The composer's behaviour (#171): the draft, Send and Stop, and keeping focus in the field. The conversation itself
// (draft, send, stop, status) comes from the chat context; the model name from the AI coach settings.
import * as React from 'react';
import { useCoachStore, type ModelId } from '../../shared/coach';
import { useChatContext } from './ChatContext';
import { isSendKey, measuredRows } from './composerRows';

export interface ComposerState {
  draft: string;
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
  const composerRef = useChatContext(c => c.composerRef);
  const model = useCoachStore(s => s.model);
  const [field, setFieldState] = React.useState<HTMLTextAreaElement | null>(null);
  // The text box is also where the chips, Try again and the confirm card send focus (`focusComposer`).
  const setField = React.useCallback(
    (element: HTMLTextAreaElement | null) => {
      composerRef.current = element;
      setFieldState(element);
    },
    [composerRef],
  );
  /** An IME is composing. Safari reports the Enter that ends a composition after `isComposing` is already false, so
   * the flag is cleared a tick after compositionend. */
  const [composing, setComposing] = React.useState(false);
  // Size the field from its content, so wrapped and dictated text grows it too: measure one row's worth of content
  // with rows=1, then give it the rows the content needs (up to five).
  React.useLayoutEffect(() => {
    if (!field) return;
    field.setAttribute('rows', '1');
    const style = getComputedStyle(field);
    const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    const next = measuredRows({
      contentHeight: field.scrollHeight - (Number.isNaN(padding) ? 0 : padding),
      lineHeight: parseFloat(style.lineHeight),
      draft,
    });
    field.setAttribute('rows', String(next));
  }, [field, draft]);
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
  const onPress = () => {
    if (!working) return submit();
    stop();
    // The Stop button turns into a disabled Send: keep the person's place by going back to the field.
    field?.focus();
  };
  return {
    draft,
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
    onPress,
  };
}
