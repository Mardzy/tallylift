import { Body1, Caption1, mergeClasses } from '@fluentui/react-components';
import { formatDate } from '../../../lib/dates';
import { IconTile } from '../../ui';
import { ExerciseList } from './ExerciseList';
import { RuleCards } from './RuleCards';
import { SessionGlyph } from './SessionGlyph';
import { sessionTile } from './sessionTile';
import { strings } from './strings';
import { useTrainContext } from './TrainContext';
import { useSplitRulesState } from './useSplitRulesState';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';
import { useTrainWorkoutStyles } from './useTrainWorkoutStyles.styles';

/** A past day's workout: its session and date, the exercises with their sets (editable, as today) and the rules. */
export function DayWorkout({ day }: { day: string }) {
  const c = useTrainWorkoutStyles({});
  const h = useTrainHomeStyles();
  const mirrored = useTrainContext(s => s.mirrored);
  const units = useTrainContext(s => s.units);
  const rules = useSplitRulesState(useTrainContext(s => s.store));
  const { title, rows, doneCount } = useTrainContext(s => s.train);
  return (
    <section aria-label={strings.pastWorkout} className={c.day}>
      <div className={mergeClasses(h.heading, mirrored && h.headingMirrored)}>
        <IconTile color={sessionTile(title)}>
          <SessionGlyph />
        </IconTile>
        <Body1>{strings.pastWorkoutOn({ title, date: formatDate(day) })}</Body1>
      </div>
      <div className={c.summary}>
        <Caption1>{strings.doneCount({ done: doneCount, total: rows.length })}</Caption1>
      </div>
      <ExerciseList />
      <RuleCards rules={rules} />
      <Caption1 className={c.foot}>{strings.foot(units)}</Caption1>
    </section>
  );
}
