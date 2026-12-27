import { Body1 } from '@fluentui/react-components';
import { formatDate } from '../../../lib/dates';
import { ListGroup, ListRow, SectionHeader } from '../../ui';
import { CalendarDayActions } from './CalendarDayActions';
import { useCalendarContext } from './calendarContext';
import { weekdayOf } from './monthDays';
import { strings } from './strings';
import { useKeepDayFocus } from './useKeepDayFocus';
import { useCalendarStyles } from './useCalendarStyles.styles';

/** The selected day: its session, done or planned, and its activities. */
export function CalendarDayPanel() {
  const c = useCalendarStyles();
  const day = useCalendarContext(s => s.detail);
  const mirrored = useCalendarContext(s => s.mirrored);
  const title = strings.calendarDayTitle({
    weekday: strings.weekdayName(weekdayOf(day.date)),
    date: formatDate(day.date),
  });
  const loading = useCalendarContext(s => s.loading);
  const panel = useKeepDayFocus({ ...day, loading });
  const link = day.href ? { href: day.href } : {};
  const activityLink = day.activityHref ? { href: day.activityHref } : {};
  return (
    <section ref={panel} className={c.panel} aria-label={title}>
      <SectionHeader>{title}</SectionHeader>
      {day.session || day.activities.length ? (
        <ListGroup>
          {day.session && (
            <ListRow
              title={day.session}
              secondary={day.exercises.join(strings.calendarJoin)}
              trailing={strings.calendarState[day.state]}
              mirrored={mirrored}
              {...link}
            />
          )}
          {day.activities.map((a, i) => (
            <ListRow
              key={`${i}-${a.name}`}
              title={a.name}
              secondary={strings.calendarFigures({ minutes: a.minutes, calories: a.calories })}
              mirrored={mirrored}
              {...activityLink}
            />
          ))}
        </ListGroup>
      ) : (
        <Body1 className={c.muted}>{strings.calendarEmpty}</Body1>
      )}
      <CalendarDayActions />
    </section>
  );
}
