import { Button, TitleBar } from '../../ui';
import { CalendarIcon } from './CalendarIcon';
import { strings } from './strings';
import { TrainMenu } from './TrainMenu';
import { useTrainScreenContext } from './TrainContext';

/** The top of Train: the session's name, a calendar for other days and, while a workout is open, the `…` menu. */
export function TrainTitleBar() {
  const workout = useTrainScreenContext(s => s.mode === 'workout');
  const title = useTrainScreenContext(s => s.train.title);
  const mirrored = useTrainScreenContext(s => s.mirrored);
  const compact = useTrainScreenContext(s => s.compact);
  const openWeek = useTrainScreenContext(s => s.openWeek);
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
      compact={compact}
      actions={workout ? [calendar, <TrainMenu key="menu" />] : [calendar]}
    />
  );
}
