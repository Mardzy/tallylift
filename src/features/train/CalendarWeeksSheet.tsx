import { Body1 } from '@fluentui/react-components';
import { formatDate } from '../../../lib/dates';
import { Button, Sheet } from '../../ui';
import { useCalendarContext } from './calendarContext';
import { CalendarWeekdays } from './CalendarWeekdays';
import { CalendarWeeksChoices } from './CalendarWeeksChoices';
import { CalendarWeeksPreview } from './CalendarWeeksPreview';
import { strings } from './strings';
import { useCalendarStyles } from './useCalendarStyles.styles';

/** Plan several weeks: training days, how long and the first session, with what it would add (#877). */
export function CalendarWeeksSheet() {
  const c = useCalendarStyles();
  const start = useCalendarContext(s => s.plans.weeks.start);
  const shown = useCalendarContext(s => s.plans.weeks.shown);
  const count = useCalendarContext(s => s.plans.weeks.plans.length);
  const busy = useCalendarContext(s => s.plans.weeks.busy);
  const save = useCalendarContext(s => s.plans.weeks.save);
  const close = useCalendarContext(s => s.plans.weeks.close);
  const mirrored = useCalendarContext(s => s.mirrored);
  return (
    <Sheet
      open={shown}
      onOpenChange={close}
      title={strings.weeksTitle}
      mirrored={mirrored}
      actions={{
        primary: (
          <Button appearance="primary" disabled={busy || !count} onClick={save}>
            {strings.weeksSave(count)}
          </Button>
        ),
        secondary: (
          <Button disabled={busy} onClick={close}>
            {strings.cancel}
          </Button>
        ),
      }}
    >
      <div className={c.form}>
        <Body1 className={c.text}>{strings.weeksText(start ? formatDate(start) : '')}</Body1>
        <CalendarWeekdays />
        <CalendarWeeksChoices />
        <CalendarWeeksPreview />
      </div>
    </Sheet>
  );
}
