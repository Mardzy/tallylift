import { Field, Input, Select } from '@fluentui/react-components';
import * as React from 'react';
import { Button, Stepper } from '../../ui';
import { MAX_SETS, MIN_SETS } from './logWorkout';
import { useLogWorkoutContext } from './LogWorkoutContext';
import { MinusIcon } from './MinusIcon';
import { PlusIcon } from './PlusIcon';
import { strings } from './strings';
import { useLogWorkoutStyles } from './useLogWorkoutStyles.styles';

const text = strings.logWorkout;

/** One exercise of the workout: which exercise, how many sets of how many reps, and Up, Down and Remove. */
export function PlannedRow({ index }: { index: number }) {
  const n = index + 1;
  const row = useLogWorkoutContext(s => s.rows[index]);
  const options = useLogWorkoutContext(s => s.options);
  const last = useLogWorkoutContext(s => index === s.rows.length - 1);
  const mirrored = useLogWorkoutContext(s => s.mirrored);
  const patchRow = useLogWorkoutContext(s => s.patchRow);
  const move = useLogWorkoutContext(s => s.move);
  const remove = useLogWorkoutContext(s => s.remove);
  const classes = useLogWorkoutStyles({ mirrored });
  const onExercise = React.useCallback(
    (_: unknown, d: { value: string }) => patchRow(index, { exercise: d.value }),
    [patchRow, index],
  );
  const onSets = React.useCallback((sets: number) => patchRow(index, { sets }), [patchRow, index]);
  const onReps = React.useCallback(
    (_: unknown, d: { value: string }) => patchRow(index, { reps: d.value }),
    [patchRow, index],
  );
  const onUp = React.useCallback(() => move(index, -1), [move, index]);
  const onDown = React.useCallback(() => move(index, 1), [move, index]);
  const onRemove = React.useCallback(() => remove(index), [remove, index]);
  if (!row) return null;
  return (
    <div role="group" aria-label={text.exercise(n)} className={classes.row}>
      <Field label={text.exerciseName}>
        <Select value={row.exercise} onChange={onExercise}>
          {options.map(o => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </Select>
      </Field>
      <Stepper
        label={text.sets}
        value={row.sets}
        onChange={onSets}
        min={MIN_SETS}
        max={MAX_SETS}
        decreaseLabel={text.setsLess(n)}
        increaseLabel={text.setsMore(n)}
        decreaseIcon={<MinusIcon />}
        increaseIcon={<PlusIcon />}
        mirrored={mirrored}
      />
      <Field label={text.reps}>
        <Input value={row.reps} onChange={onReps} />
      </Field>
      <div className={classes.buttons}>
        <Button className={classes.button} aria-label={text.moveUp(n)} disabled={index === 0} onClick={onUp}>
          {text.up}
        </Button>
        <Button className={classes.button} aria-label={text.moveDown(n)} disabled={last} onClick={onDown}>
          {text.down}
        </Button>
        <Button className={classes.button} aria-label={text.removeRow(n)} onClick={onRemove}>
          {text.remove}
        </Button>
      </div>
    </div>
  );
}
