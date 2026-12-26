import { Body1, Field, Radio, RadioGroup } from '@fluentui/react-components';
import * as React from 'react';
import { formatDate } from '../../../lib/dates';
import { strings } from './strings';
import type { useChangeSessionState } from './useChangeSessionState';
import { useCalendarStyles } from './useCalendarStyles.styles';

/** The session to put on one planned day. The sheet around it holds the buttons. */
export function ChangeSessionForm({ change }: { change: ReturnType<typeof useChangeSessionState> }) {
  const c = useCalendarStyles();
  const { plan, choose } = change;
  const onPick = React.useCallback((_: unknown, data: { value: string }) => choose(data.value), [choose]);
  if (!plan) return null;
  return (
    <div className={c.form}>
      <Body1 className={c.text}>{strings.sessionText({ date: formatDate(plan.date) })}</Body1>
      <Field
        label={strings.sessionPick}
        validationState={change.error ? 'error' : 'none'}
        validationMessage={
          change.error ? (change.error === 'same' ? strings.sessionSame : strings.sessionErrors[change.error]) : null
        }
      >
        <RadioGroup value={change.session} onChange={onPick}>
          {change.sessions.map(name => (
            <Radio key={name} className={c.control} value={name} label={name} />
          ))}
        </RadioGroup>
      </Field>
    </div>
  );
}
