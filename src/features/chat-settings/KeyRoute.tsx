import * as React from 'react';
import { useCoachStore } from '../../shared/coach';
import { CoachPage } from './CoachPage';
import { KeyScreen } from './KeyScreen';
import { strings } from './strings';

/** The key form's page. The first time, About comes first: with no key and About unread, go there instead. */
export function KeyRoute() {
  const first = useCoachStore(s => s.apiKey === null && !s.aboutSeen);
  const replacing = useCoachStore(s => s.apiKey !== null);
  React.useEffect(() => {
    if (first) location.replace('#/more/coach/about');
  }, [first]);
  if (first) return null;
  return (
    <CoachPage
      title={replacing ? strings.replaceKeyTitle : strings.addKeyTitle}
      backHref="#/more/coach"
      backLabel={strings.backToCoach}
    >
      <KeyScreen />
    </CoachPage>
  );
}
