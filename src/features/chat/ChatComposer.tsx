import { Caption1, Tag, Textarea } from '@fluentui/react-components';
import { Button } from '../../ui';
import type { DictationApi } from '../../shared/dictation';
import { useSettings } from '../../shared/settings';
import { MicIcon } from './MicIcon';
import { PlusIcon } from './PlusIcon';
import { SendIcon } from './SendIcon';
import { StopIcon } from './StopIcon';
import { strings } from './strings';
import { useChatComposerStyles } from './useChatComposerStyles.styles';
import { useComposerState } from './useComposerState';

/**
 * The box at the bottom of the AI coach, as in the Claude app: the text field on top, and under it the plus (not yet in
 * use), the model, the mic and Send (Stop while the turn runs). What dictation has to say shows between the two.
 */
export function ChatComposer({ className, dictationApi }: { className?: string; dictationApi?: DictationApi }) {
  const { leftHanded } = useSettings();
  const { setField, ...state } = useComposerState(dictationApi);
  const classes = useChatComposerStyles({ mirrored: leftHanded, className });
  return (
    <div className={classes.root}>
      <div className={classes.box}>
        <Textarea
          ref={setField}
          className={classes.field}
          textarea={{ className: classes.text }}
          aria-label={strings.composerLabel}
          placeholder={strings.composerPlaceholder}
          resize="none"
          readOnly={state.dictation.listening}
          value={state.draft}
          onChange={state.onChange}
          onCompositionStart={state.onCompositionStart}
          onCompositionEnd={state.onCompositionEnd}
          onKeyDown={state.onKeyDown}
        />
        <Caption1 className={classes.status} role="status">
          {state.status}
        </Caption1>
        <div className={classes.row}>
          {/* A placeholder: what it adds is decided as the composer grows. */}
          <Button
            appearance="subtle"
            className={classes.round}
            aria-label={strings.addToMessage}
            disabled
            icon={<PlusIcon />}
          />
          <div className={classes.model}>
            <Tag shape="circular">{strings.modelName(state.model)}</Tag>
          </div>
          {state.dictation.available && (
            <Button
              appearance={state.dictation.listening ? 'outline' : 'subtle'}
              className={classes.round}
              aria-label={state.dictation.listening ? strings.stopDictating : strings.dictate}
              disabled={state.working}
              icon={<MicIcon />}
              onClick={state.onMic}
            />
          )}
          <Button
            appearance="primary"
            className={classes.round}
            aria-label={state.working ? strings.stop : strings.send}
            disabled={!state.working && state.sendDisabled}
            icon={state.working ? <StopIcon /> : <SendIcon />}
            onClick={state.onPress}
          />
        </div>
      </div>
    </div>
  );
}
