import { Body1, Field, Input, MessageBar, MessageBarBody, Select } from '@fluentui/react-components';
import * as React from 'react';
import { SearchSelect } from '../../shared/forms';
import { ActionRow, Button } from '../../ui';
import { useLogWorkoutContext } from './LogWorkoutContext';
import { PlannedRow } from './PlannedRow';
import { strings } from './strings';
import { useLogWorkoutStyles } from './useLogWorkoutStyles.styles';

const text = strings.logWorkout;

/** The copy picker, the name, the exercises, a problem or a started day, and Cancel and Start logging. */
export function LogWorkoutForm() {
  const sessions = useLogWorkoutContext(s => s.sessions);
  const options = useLogWorkoutContext(s => s.options);
  const items = React.useMemo(() => options.map(o => ({ value: o.id, label: o.name })), [options]);
  const startedToday = useLogWorkoutContext(s => s.startedToday);
  const name = useLogWorkoutContext(s => s.name);
  const count = useLogWorkoutContext(s => s.rows.length);
  const error = useLogWorkoutContext(s => s.error);
  const busy = useLogWorkoutContext(s => s.busy);
  const mirrored = useLogWorkoutContext(s => s.mirrored);
  const back = useLogWorkoutContext(s => s.back);
  const onName = useLogWorkoutContext(s => s.onName);
  const onCopy = useLogWorkoutContext(s => s.onCopy);
  const onAdd = useLogWorkoutContext(s => s.onAdd);
  const onStart = useLogWorkoutContext(s => s.onStart);
  const classes = useLogWorkoutStyles({});
  return (
    <div className={classes.root}>
      <Body1>{text.intro}</Body1>
      {startedToday && (
        <MessageBar intent="warning">
          <MessageBarBody role="alert">{text.started}</MessageBarBody>
        </MessageBar>
      )}
      {sessions.length > 0 && (
        <Field label={text.copyLabel}>
          <Select aria-label={text.copyAria} value="" onChange={onCopy}>
            <option value="">{text.blank}</option>
            {sessions.map(s => (
              <option key={s.name} value={s.name}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <Field label={text.nameLabel}>
        <Input aria-label={text.nameAria} value={name} onChange={onName} />
      </Field>
      {Array.from({ length: count }, (_, i) => (
        <PlannedRow key={i} index={i} />
      ))}
      <Field label={text.add}>
        <SearchSelect options={items} value="" onSelect={onAdd} placeholder={text.addPlaceholder} />
      </Field>
      {error && (
        <MessageBar intent="error">
          <MessageBarBody role="alert">{error}</MessageBarBody>
        </MessageBar>
      )}
      <ActionRow
        mirrored={mirrored}
        secondary={
          <Button as="a" href={back}>
            {text.cancel}
          </Button>
        }
        primary={
          <Button appearance="primary" disabled={startedToday || busy} onClick={onStart}>
            {busy ? text.starting : text.start}
          </Button>
        }
      />
    </div>
  );
}
