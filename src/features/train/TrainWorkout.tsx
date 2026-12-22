import { Body1, Caption1 } from '@fluentui/react-components';
import { TitleBar } from '../../ui';
import { DraftCard, FirstHint, ProfileCard } from '../../Onboarding';
import { RotationCard } from '../../TodayPlan';
import { ExerciseList } from './ExerciseList';
import { RuleCards } from './RuleCards';
import { strings } from './strings';
import { TrainMenu } from './TrainMenu';
import { useTrainContext } from './TrainContext';
import { useTrainWorkoutStyles } from './useTrainWorkoutStyles.styles';

/** Today's workout: the title, the cards that belong to a new or running split, the exercises and the rules. */
export function TrainWorkout({ className }: { className?: string }) {
  const c = useTrainWorkoutStyles({ className });
  const mirrored = useTrainContext(s => s.mirrored);
  const units = useTrainContext(s => s.units);
  const { store, revision, onChanged, split } = useTrainContext(s => s);
  const { title, longDate, date, rows, doneCount, setCount } = useTrainContext(s => s.train);
  return (
    <main>
      <TitleBar title={title} mirrored={mirrored} actions={[<TrainMenu key="menu" />]} />
      <div className={c.root}>
        <Body1>{longDate}</Body1>
        <FirstHint />
        <DraftCard />
        {split && date && (
          <RotationCard store={store} info={split} date={date} sessionName={title} onChanged={onChanged} />
        )}
        <ProfileCard store={store} revision={revision} />
        <div className={c.summary}>
          <Caption1>{strings.warmup}</Caption1>
          <Caption1>{strings.doneCount({ done: doneCount, total: rows.length })}</Caption1>
        </div>
        <ExerciseList />
        <RuleCards setCount={setCount} />
        <Caption1 className={c.foot}>{strings.foot(units)}</Caption1>
      </div>
    </main>
  );
}
