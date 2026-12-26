import { Body1, Field, Input } from '@fluentui/react-components';
import * as React from 'react';
import { formatDate, todayIso } from '../../../lib/dates';
import { strings } from './strings';
import type { useMovePlanState } from './useMovePlanState';
import { useCalendarStyles } from './useCalendarStyles.styles';

/** The new day for one plan. The sheet around it holds the buttons. */
export function ChangeDayForm({ move }: { move: ReturnType<typeof useMovePlanState> }) {
  const c = useCalendarStyles();
  const { plan, changeDate } = move;
  const onDate = React.useCallback((_: unknown, data: { value: string }) => changeDate(data.value), [changeDate]);
  if (!plan) return null;
  return (
    <div className={c.form}>
      <Body1 className={c.text}>{strings.moveText({ session: plan.session, date: formatDate(plan.date) })}</Body1>
      <Field
        label={strings.moveDate}
        validationState={move.error ? 'error' : 'none'}
        validationMessage={move.error ? strings.moveErrors[move.error] : null}
      >
        <Input className={c.control} type="date" min={todayIso()} value={move.date} onChange={onDate} />
      </Field>
    </div>
  );
}
