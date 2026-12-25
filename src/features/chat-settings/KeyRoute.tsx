import * as React from 'react';
import { useCoachStore } from '../../shared/coach';
import { replaceRoute } from '../../shared/forms';
import { CoachPage } from './CoachPage';
import { KeyScreen } from './KeyScreen';
import { strings } from './strings';

/** The key form's page. The first time, About comes first: with no key and About unread, go there instead. */
export function KeyRoute({ back }: { back: string | null }) {
  const first = useCoachStore(s => s.keyStatus === 'ready' && s.apiKey === null && !s.aboutSeen);
  const loading = useCoachStore(s => s.keyStatus === 'loading');
  const replacing = useCoachStore(s => s.apiKey !== null);
  React.useEffect(() => {
    if (first) replaceRoute('#/more/coach/about');
  }, [first]);
  if (first || loading) return null;
  return (
    <CoachPage title={replacing ? strings.replaceKeyTitle : strings.addKeyTitle} back={back}>
      <KeyScreen />
    </CoachPage>
  );
}
