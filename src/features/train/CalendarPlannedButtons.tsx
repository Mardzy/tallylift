import * as React from 'react';
import { Button } from '../../ui';
import { useCalendarContext } from './calendarContext';
import { strings } from './strings';
import { useCalendarStyles } from './useCalendarStyles.styles';

/** Change session, Change day and Remove plan for the selected planned day. */
export function CalendarPlannedButtons({ date, session }: { date: string; session: string }) {
  const c = useCalendarStyles();
  const canChange = useCalendarContext(s => s.plans.add.sessions.length > 0);
  const change = useCalendarContext(s => s.plans.change.start);
  const move = useCalendarContext(s => s.plans.move.start);
  const remove = useCalendarContext(s => s.plans.remove);
  const onChange = React.useCallback(() => change({ date, session }), [change, date, session]);
  const onMove = React.useCallback(() => move({ date, session }), [move, date, session]);
  const onRemove = React.useCallback(() => remove({ date, session }), [remove, date, session]);
  return (
    <div className={c.actions}>
      {canChange && (
        <Button appearance="primary" className={c.action} onClick={onChange}>
          {strings.upcomingSessionLabel}
        </Button>
      )}
      <Button className={c.action} onClick={onMove}>
        {strings.upcomingChangeLabel}
      </Button>
      <Button appearance="subtle" className={c.wideAction} onClick={onRemove}>
        {strings.calendarRemove}
      </Button>
    </div>
  );
}
