import { Body1 } from '@fluentui/react-components';
import { Button, Sheet } from '../../ui';
import { strings } from './strings';
import { useTrainScreenContext } from './TrainContext';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';
import { WeekDayButton } from './WeekDayButton';

/** Pick a day: this week with a dot on each logged day. A past day opens in Results. */
export function WeekSheet() {
  const c = useTrainHomeStyles();
  const open = useTrainScreenContext(s => s.sheet === 'week');
  const onOpenChange = useTrainScreenContext(s => s.onSheetChange);
  const week = useTrainScreenContext(s => s.week);
  const mirrored = useTrainScreenContext(s => s.mirrored);
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={strings.weekTitle}
      mirrored={mirrored}
      actions={{
        primary: (
          <Button as="a" href="#/history">
            {strings.weekOlder}
          </Button>
        ),
      }}
    >
      <Body1 className={c.muted}>{strings.weekHint}</Body1>
      <div className={c.week}>
        {week.map(day => (
          <WeekDayButton key={day.date} day={day} />
        ))}
      </div>
    </Sheet>
  );
}
