import { Button, EmptyState } from '../../ui';
import { DraftCard } from '../../shared/onboarding';
import { strings } from './strings';
import { useTrainScreenContext } from './TrainContext';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';

/** Nothing to follow: no split yet, or the split is paused or ended. */
export function NoSplit() {
  const c = useTrainHomeStyles();
  const program = useTrainScreenContext(s => s.split?.program ?? null);
  const { busy, resume } = useTrainScreenContext(s => s.actions);
  const paused = !!program && program.status !== 'active' && program.sessions.length > 0;
  const name = program?.title || strings.yourSplit;
  return (
    <>
      <DraftCard />
      {paused ? (
        <EmptyState
          title={strings.noSplitTitle}
          text={strings.noSplitStatus({ title: name, status: program.status })}
          action={
            <Button appearance="primary" disabled={busy} onClick={resume}>
              {strings.resume(name)}
            </Button>
          }
        />
      ) : (
        <EmptyState
          title={strings.nothingPlanned}
          text={strings.nothingPlannedText}
          action={
            <Button as="a" href="#/build" appearance="primary">
              {strings.buildSplit}
            </Button>
          }
        />
      )}
      <div className={c.stack}>
        {paused && (
          <Button as="a" href="#/splits">
            {strings.startNewSplit}
          </Button>
        )}
        <Button as="a" href="#/oneoff">
          {strings.menuLogWorkout}
        </Button>
      </div>
    </>
  );
}
