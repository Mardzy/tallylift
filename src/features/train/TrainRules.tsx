import { Caption1 } from '@fluentui/react-components';
import { RuleCards } from './RuleCards';
import { strings } from './strings';
import { useTrainContext } from './TrainContext';
import { useSplitRulesState } from './useSplitRulesState';
import { useTrainWorkoutStyles } from './useTrainWorkoutStyles.styles';

/** The rule cards and the footnote that close the workout. */
export function TrainRules() {
  const c = useTrainWorkoutStyles({});
  const units = useTrainContext(s => s.units);
  const rules = useSplitRulesState(useTrainContext(s => s.store));
  return (
    <>
      <RuleCards rules={rules} />
      <Caption1 className={c.foot}>{strings.foot(units)}</Caption1>
    </>
  );
}
