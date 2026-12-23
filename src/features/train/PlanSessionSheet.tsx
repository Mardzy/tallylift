import { Field, Input, MessageBar, MessageBarBody, Radio, RadioGroup } from '@fluentui/react-components';
import * as React from 'react';
import { todayIso } from '../../../lib/dates';
import { Button, Sheet } from '../../ui';
import { strings } from './strings';
import { useTrainScreenContext } from './TrainContext';
import { usePlanSessionState } from './usePlanSessionState';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';

/** Plan a session: pick a day from today on and a session of the split; it is written as a planned day. */
export function PlanSessionSheet() {
  const c = useTrainHomeStyles();
  const open = useTrainScreenContext(s => s.sheet === 'plan');
  const { store, split, units, closeSheet, onSheetChange, reset, mirrored } = useTrainScreenContext(s => s);
  const form = usePlanSessionState({ open, store, info: split, units, onClose: closeSheet, onDone: reset });
  const { changeDate, changeSession } = form;
  const onDate = React.useCallback((_: unknown, data: { value: string }) => changeDate(data.value), [changeDate]);
  const onSession = React.useCallback(
    (_: unknown, data: { value: string }) => changeSession(data.value),
    [changeSession],
  );
  const dateError = form.error === 'dateMissing' || form.error === 'past' || form.error === 'taken';
  return (
    <Sheet
      open={open}
      onOpenChange={onSheetChange}
      title={strings.planTitle}
      mirrored={mirrored}
      actions={{
        primary: (
          <Button appearance="primary" disabled={form.busy} onClick={form.save}>
            {strings.planSave}
          </Button>
        ),
        secondary: <Button onClick={closeSheet}>{strings.cancel}</Button>,
      }}
    >
      <div className={c.stack}>
        <p className={c.text}>{strings.planText}</p>
        <Field
          label={strings.planDate}
          validationState={dateError ? 'error' : 'none'}
          validationMessage={dateError && form.error ? strings.planErrors[form.error] : null}
        >
          <Input className={c.planControl} type="date" min={todayIso()} value={form.date} onChange={onDate} />
        </Field>
        <RadioGroup aria-label={strings.planSession} value={form.session} onChange={onSession}>
          {form.sessions.map(name => (
            <Radio key={name} className={c.planControl} value={name} label={name} />
          ))}
        </RadioGroup>
        {form.error && !dateError && (
          <MessageBar intent="error">
            <MessageBarBody role="alert">{strings.planErrors[form.error]}</MessageBarBody>
          </MessageBar>
        )}
      </div>
    </Sheet>
  );
}
