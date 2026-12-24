import { Field, Input, MessageBar, MessageBarBody } from '@fluentui/react-components';
import { todayIso } from '../../../lib/dates';
import { useAddActivityContext } from './AddActivityContext';
import { strings } from './strings';
import { useAddActivityStyles } from './useAddActivityStyles.styles';

const text = strings.addActivity;

/** The day the activity is for (today or a day ahead), and a note when it will move a planned session along. */
export function ActivityDayField() {
  const date = useAddActivityContext(s => s.date);
  const bad = useAddActivityContext(s => s.problems.includes('date'));
  const planned = useAddActivityContext(s => s.planned);
  const plannedOn = useAddActivityContext(s => s.plannedOn);
  const onDate = useAddActivityContext(s => s.onDate);
  const classes = useAddActivityStyles({});
  return (
    <>
      <Field
        label={text.dateLabel}
        validationState={bad ? 'error' : 'none'}
        validationMessage={bad ? text.problemDate : null}
      >
        <Input type="date" min={todayIso()} value={date} onChange={onDate} className={classes.input} />
      </Field>
      {planned && plannedOn && (
        <MessageBar intent="info">
          <MessageBarBody>{text.willMove({ session: planned, date: plannedOn })}</MessageBarBody>
        </MessageBar>
      )}
    </>
  );
}
