import { Body1, Subtitle2 } from '@fluentui/react-components';
import { Button } from '../../ui';
import { strings } from './strings';
import { useTrainContext } from './TrainContext';
import { useProfileCardState } from './useProfileCardState';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';

/** After the first set, an optional offer to fill in the profile. Never blocks anything. */
export function ProfileCard() {
  const c = useTrainHomeStyles();
  const store = useTrainContext(s => s.store);
  const revision = useTrainContext(s => s.revision);
  const { show, dismiss } = useProfileCardState(store, revision);
  if (!show) return null;
  return (
    <section className={c.card} aria-label={strings.aboutYou}>
      <Subtitle2 as="h2" className={c.title}>
        {strings.aboutYouTitle}
      </Subtitle2>
      <Body1>{strings.aboutYouText}</Body1>
      <div className={c.actions}>
        <Button as="a" href="#/profile/edit" appearance="primary">
          {strings.addDetails}
        </Button>
        <Button as="a" href="#/profile/weight/new">
          {strings.addBodyweight}
        </Button>
        <Button onClick={dismiss}>{strings.notNow}</Button>
      </div>
    </section>
  );
}
