import * as React from 'react';
import { Button, Sheet } from '../../ui';
import { useCalendarContext } from './calendarContext';
import { ChangeDayForm } from './ChangeDayForm';
import { ChangeSessionForm } from './ChangeSessionForm';
import { strings } from './strings';

/** Change session or Change day for the selected plan. */
export function CalendarPlanSheet() {
  const move = useCalendarContext(s => s.plans.move);
  const change = useCalendarContext(s => s.plans.change);
  const mirrored = useCalendarContext(s => s.mirrored);
  const form = move.plan ? 'day' : change.plan ? 'session' : null;
  const cancel = form === 'session' ? change.cancel : move.cancel;
  const busy = form === 'session' ? change.busy : move.busy;
  const onOpenChange = React.useCallback(
    (open: boolean) => {
      if (!open) cancel();
    },
    [cancel],
  );
  return (
    <Sheet
      open={form !== null}
      onOpenChange={onOpenChange}
      title={form === 'session' ? strings.sessionTitle : strings.moveTitle}
      mirrored={mirrored}
      actions={{
        primary: (
          <Button appearance="primary" disabled={busy} onClick={form === 'session' ? change.save : move.save}>
            {form === 'session' ? strings.sessionSave : strings.moveSave}
          </Button>
        ),
        secondary: <Button onClick={cancel}>{strings.cancel}</Button>,
      }}
    >
      {form === 'session' ? <ChangeSessionForm change={change} /> : <ChangeDayForm move={move} />}
    </Sheet>
  );
}
