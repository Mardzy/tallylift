import { Body1, Field, Input } from '@fluentui/react-components';
import * as React from 'react';
import { formatDate, todayIso } from '../../../lib/dates';
import { strings } from './strings';
import type { useMovePlanState } from './useMovePlanState';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';

/** The new day for one upcoming plan. The sheet around it holds the Move and Back buttons. */
export function UpcomingMoveForm({ move }: { move: ReturnType<typeof useMovePlanState> }) {
  const c = useTrainHomeStyles();
  const { plan, changeDate } = move;
  const onDate = React.useCallback((_: unknown, data: { value: string }) => changeDate(data.value), [changeDate]);
  if (!plan) return null;
  return (
    <div className={c.stack}>
      <Body1 className={c.text}>{strings.moveText({ session: plan.session, date: formatDate(plan.date) })}</Body1>
      <Field
        label={strings.moveDate}
        validationState={move.error ? 'error' : 'none'}
        validationMessage={move.error ? strings.moveErrors[move.error] : null}
      >
        <Input className={c.planControl} type="date" min={todayIso()} value={move.date} onChange={onDate} />
      </Field>
    </div>
  );
}
