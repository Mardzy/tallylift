import { Body1, mergeClasses, Subtitle1 } from '@fluentui/react-components';
import { parseLog } from '../../../lib/parse-log';
import { plannedExercises } from '../../../lib/session';
import { Button } from '../../ui';
import { DraftCard } from '../../shared/onboarding';
import { strings } from './strings';
import { useTrainScreenContext } from './TrainContext';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';

/**
 * The split has a session due but nothing is on today yet. Nothing is written until the tap: opening the app on a rest
 * day leaves no planned day behind, and a plan the coach wrote for today (once synced) is used instead of one made here.
 */
export function UpNext() {
  const c = useTrainHomeStyles();
  const proposal = useTrainScreenContext(s => s.proposal);
  const { busy, start } = useTrainScreenContext(s => s.actions);
  const openSession = useTrainScreenContext(s => s.openSession);
  if (!proposal) return null;
  const day = parseLog(proposal.text);
  return (
    <>
      <DraftCard />
      <Subtitle1 as="h2">{strings.upNextTitle(day.session)}</Subtitle1>
      <section className={mergeClasses(c.card, c.featured)} aria-label={strings.upNextLabel}>
        <ul className={c.plan}>
          {plannedExercises(day).map(p => (
            <li key={p.exercise}>
              <Body1>{strings.upNextSets({ exercise: p.exercise, sets: p.sets.length })}</Body1>
            </li>
          ))}
        </ul>
      </section>
      <div className={c.stack}>
        <Button appearance="primary" disabled={busy} onClick={start}>
          {strings.start(day.session)}
        </Button>
        <Button onClick={openSession}>{strings.menuDifferent}</Button>
        <Button as="a" href="#/oneoff">
          {strings.menuLogWorkout}
        </Button>
      </div>
    </>
  );
}
