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
  const shown = move.plan ? 'day' : change.plan ? 'session' : null;
  // While it closes, the sheet keeps the title and buttons it had. Adjusting state while rendering, not in an effect.
  const [form, setForm] = React.useState<'day' | 'session'>('day');
  if (shown && shown !== form) setForm(shown);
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
      open={shown !== null}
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
