import { Body1, Field, Input, MessageBar, MessageBarBody, Textarea } from '@fluentui/react-components';
import { CancelLink } from '../../shared/forms';
import { ActionRow, Button } from '../../ui';
import { ActivityDayField } from './ActivityDayField';
import { ActivityChips } from './ActivityChips';
import { MINUTES_MAX, NAME_MAX, NOTE_MAX } from './activity';
import { useAddActivityContext } from './AddActivityContext';
import { strings } from './strings';
import { useAddActivityStyles } from './useAddActivityStyles.styles';

const text = strings.addActivity;

/** Name, minutes, calories, the day and a note, a problem if there is one, and Cancel and Save. */
export function AddActivityForm() {
  const form = useAddActivityContext(s => s.form);
  const problems = useAddActivityContext(s => s.problems);
  const error = useAddActivityContext(s => s.error);
  const busy = useAddActivityContext(s => s.busy);
  const mirrored = useAddActivityContext(s => s.mirrored);
  const back = useAddActivityContext(s => s.back);
  const onName = useAddActivityContext(s => s.onName);
  const onMinutes = useAddActivityContext(s => s.onMinutes);
  const onCalories = useAddActivityContext(s => s.onCalories);
  const onNote = useAddActivityContext(s => s.onNote);
  const onSave = useAddActivityContext(s => s.onSave);
  const classes = useAddActivityStyles({});
  const bad = (p: (typeof problems)[number]) => problems.includes(p);
  const nameProblem = bad('name')
    ? text.problemName
    : bad('nameLong')
      ? text.problemNameLong(NAME_MAX)
      : bad('nameRead')
        ? text.problemNameRead
        : null;
  return (
    <div className={classes.root}>
      <Body1>{text.intro}</Body1>
      <ActivityChips />
      <Field label={text.nameLabel} validationState={nameProblem ? 'error' : 'none'} validationMessage={nameProblem}>
        <Input value={form.name} onChange={onName} maxLength={NAME_MAX} autoComplete="off" className={classes.input} />
      </Field>
      <Field
        label={text.minutesLabel}
        validationState={bad('minutes') ? 'error' : 'none'}
        validationMessage={bad('minutes') ? text.problemMinutes(MINUTES_MAX) : null}
      >
        <Input
          value={form.minutes}
          onChange={onMinutes}
          inputMode="numeric"
          maxLength={String(MINUTES_MAX).length}
          autoComplete="off"
          className={classes.input}
        />
      </Field>
      <Field
        label={text.caloriesLabel}
        validationState={bad('calories') ? 'error' : 'none'}
        validationMessage={bad('calories') ? text.problemCalories : null}
      >
        <Input
          value={form.calories}
          onChange={onCalories}
          inputMode="numeric"
          autoComplete="off"
          className={classes.input}
        />
      </Field>
      <ActivityDayField />
      <Field
        label={text.noteLabel}
        validationState={bad('note') ? 'error' : 'none'}
        validationMessage={bad('note') ? text.problemNote(NOTE_MAX) : null}
      >
        <Textarea value={form.note} onChange={onNote} maxLength={NOTE_MAX} resize="vertical" />
      </Field>
      {error && (
        <MessageBar intent="error">
          <MessageBarBody role="alert">{error}</MessageBarBody>
        </MessageBar>
      )}
      <ActionRow
        mirrored={mirrored}
        secondary={<CancelLink href={back}>{text.cancel}</CancelLink>}
        primary={
          <Button appearance="primary" disabled={busy} onClick={onSave}>
            {busy ? text.saving : text.save}
          </Button>
        }
      />
    </div>
  );
}
