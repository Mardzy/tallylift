import { Body1, Title3 } from '@fluentui/react-components';
import { strings } from './strings';
import { useVoiceContext } from './voiceContext';

/** What TallyLift says, as text too, and the words it heard. */
export function VoiceReply() {
  const said = useVoiceContext(s => s.said);
  const heard = useVoiceContext(s => s.heard);
  const problem = useVoiceContext(s => s.problem);
  return (
    <>
      <Title3 as="p" role="status">
        {problem || said}
      </Title3>
      {heard && <Body1>{strings.heard({ text: heard })}</Body1>}
    </>
  );
}
