import { Body1 } from '@fluentui/react-components';
import { Button } from '../../../ui';
import { strings } from './strings';
import { useVoiceStyles } from './useVoiceStyles.styles';
import { useVoiceContext } from './voiceContext';

/** The button to speak, and yes and no while a set waits for an answer. */
export function VoiceControls() {
  const classes = useVoiceStyles();
  const available = useVoiceContext(s => s.available);
  const listening = useVoiceContext(s => s.listening);
  const asking = useVoiceContext(s => s.asking);
  const press = useVoiceContext(s => s.press);
  const yes = useVoiceContext(s => s.yes);
  const no = useVoiceContext(s => s.no);
  if (!available) return <Body1>{strings.unavailable}</Body1>;
  return (
    <div className={classes.controls}>
      {asking && (
        <>
          <Button onClick={yes}>{strings.confirm}</Button>
          <Button onClick={no}>{strings.cancel}</Button>
        </>
      )}
      <Button appearance="primary" className={classes.mic} aria-pressed={listening} onClick={press}>
        {listening ? strings.micStop : strings.mic}
      </Button>
    </div>
  );
}
