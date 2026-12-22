import { Body1, Caption1, mergeClasses } from '@fluentui/react-components';
import { IconTile } from '../../ui';
import { DraftCard } from '../../shared/onboarding';
import { ExerciseList } from './ExerciseList';
import { FirstHint } from './FirstHint';
import { ProfileCard } from './ProfileCard';
import { RotationCard } from './RotationCard';
import { RuleCards } from './RuleCards';
import { SessionGlyph } from './SessionGlyph';
import { sessionTile } from './sessionTile';
import { strings } from './strings';
import { useTrainContext } from './TrainContext';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';
import { useTrainWorkoutStyles } from './useTrainWorkoutStyles.styles';

/** Today's workout: the session's tile and date, the cards that belong to a new or running split, the exercises and the rules. */
export function TrainWorkout({ className }: { className?: string }) {
  const c = useTrainWorkoutStyles({ className });
  const h = useTrainHomeStyles();
  const mirrored = useTrainContext(s => s.mirrored);
  const units = useTrainContext(s => s.units);
  const { title, longDate, rows, doneCount, setCount } = useTrainContext(s => s.train);
  return (
    <>
      <div className={mergeClasses(h.heading, mirrored && h.headingMirrored)}>
        <IconTile color={sessionTile(title)}>
          <SessionGlyph />
        </IconTile>
        <Body1>{longDate}</Body1>
      </div>
      <FirstHint />
      <DraftCard />
      <RotationCard />
      <ProfileCard />
      <div className={c.summary}>
        <Caption1>{strings.warmup}</Caption1>
        <Caption1>{strings.doneCount({ done: doneCount, total: rows.length })}</Caption1>
      </div>
      <ExerciseList />
      <RuleCards setCount={setCount} />
      <Caption1 className={c.foot}>{strings.foot(units)}</Caption1>
    </>
  );
}
