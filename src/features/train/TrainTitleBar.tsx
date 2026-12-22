import { Button, TitleBar } from '../../ui';
import { CalendarIcon } from './CalendarIcon';
import { strings } from './strings';
import { TrainMenu } from './TrainMenu';
import { useTrainContext } from './TrainContext';

/** The top of Train: the session's name, a calendar for other days and, while a workout is open, the `…` menu. */
export function TrainTitleBar() {
  const workout = useTrainContext(s => s.mode === 'workout');
  const title = useTrainContext(s => s.train.title);
  const mirrored = useTrainContext(s => s.mirrored);
  const openWeek = useTrainContext(s => s.openWeek);
  const calendar = (
    <Button
      key="calendar"
      appearance="subtle"
      icon={<CalendarIcon />}
      aria-label={strings.pickDay}
      onClick={openWeek}
    />
  );
  return (
    <TitleBar
      title={workout ? title : strings.title}
      mirrored={mirrored}
      actions={workout ? [calendar, <TrainMenu key="menu" />] : [calendar]}
    />
  );
}
