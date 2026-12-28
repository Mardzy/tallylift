import { Body1 } from '@fluentui/react-components';
import { Button, Sheet } from '../../ui';
import { ExercisePickField } from './ExercisePickField';
import { strings } from './strings';
import { useTrainScreenContext } from './TrainContext';

/** Swap or add an exercise on the day, without leaving the workout. */
export function ExercisePickSheet() {
  const { open, swapping, valid, busy, onOpenChange, close, save } = useTrainScreenContext(s => s.exercisePick);
  const mirrored = useTrainScreenContext(s => s.mirrored);
  const words = strings.exercisePick;
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={swapping ? words.swapTitle(swapping.name) : words.add}
      mirrored={mirrored}
      actions={{
        primary: (
          <Button appearance="primary" disabled={!valid || busy} onClick={save}>
            {swapping ? words.swapSave : words.addSave}
          </Button>
        ),
        secondary: <Button onClick={close}>{words.cancel}</Button>,
      }}
    >
      <Body1>{words.intro}</Body1>
      <ExercisePickField />
    </Sheet>
  );
}
