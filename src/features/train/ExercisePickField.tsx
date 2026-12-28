import { Caption1, Field } from '@fluentui/react-components';
import * as React from 'react';
import { SearchSelect } from '../../shared/forms';
import { SkeletonRows } from '../../ui';
import { strings } from './strings';
import { useTrainScreenContext } from './TrainContext';

/** The exercise to put on the day: search by typing part of the name. */
export function ExercisePickField() {
  const { options, loading, failed, value, onSelect } = useTrainScreenContext(s => s.exercisePick);
  const items = React.useMemo(() => options.map(o => ({ value: o.id, label: o.name })), [options]);
  if (loading) return <SkeletonRows count={1} label={strings.quickAdd.loading} />;
  return (
    <Field label={strings.exercisePick.exercise}>
      {items.length === 0 ? (
        <Caption1>{failed ? strings.exercisePick.failed : strings.exercisePick.none}</Caption1>
      ) : (
        <SearchSelect options={items} value={value} onSelect={onSelect} />
      )}
    </Field>
  );
}
