import { Body1 } from '@fluentui/react-components';
import { useSettingsStore } from '../../../shared/settings';
import { SkeletonRows, TitleBar } from '../../../ui';
import { strings } from './strings';
import { useVoiceStyles } from './useVoiceStyles.styles';
import { VoiceControls } from './VoiceControls';
import { VoiceReply } from './VoiceReply';
import { useVoiceContext } from './voiceContext';

/** The set that is due, what was heard, and one large button to speak. */
export function VoiceScreen({ back }: { back: string }) {
  const classes = useVoiceStyles();
  const mirrored = useSettingsStore(s => s.leftHanded);
  const loading = useVoiceContext(s => s.loading);
  return (
    <main>
      <TitleBar title={strings.title} mirrored={mirrored} backHref={back} backLabel={strings.back} />
      {loading ? (
        <SkeletonRows count={3} label={strings.loading} />
      ) : (
        <div className={classes.root}>
          <VoiceReply />
          <Body1>{strings.lead}</Body1>
          <VoiceControls />
        </div>
      )}
    </main>
  );
}
