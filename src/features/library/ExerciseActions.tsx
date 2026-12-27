import { Body1, MessageBar, MessageBarBody } from '@fluentui/react-components';
import { ActionRow, Button } from '../../ui';
import { useExerciseDetailContext } from './exerciseDetailContext';
import { strings } from './strings';
import { useExerciseDetailStyles } from './useExerciseDetailStyles.styles';

/** Archive or Restore, and Delete (only for a custom exercise that no log or split lists). */
export function ExerciseActions() {
  const archived = useExerciseDetailContext(s => s.exercise?.archived === true);
  const rule = useExerciseDetailContext(s => s.rule);
  const used = useExerciseDetailContext(s => s.used);
  const failure = useExerciseDetailContext(s => s.failure);
  const mirrored = useExerciseDetailContext(s => s.mirrored);
  const askArchive = useExerciseDetailContext(s => s.askArchive);
  const restore = useExerciseDetailContext(s => s.restore);
  const askDelete = useExerciseDetailContext(s => s.askDelete);
  const classes = useExerciseDetailStyles();
  const text = strings.detail;
  const note = { builtin: text.ruleBuiltin, used: text.ruleUsed(used), split: text.ruleSplit, free: text.ruleFree }[
    rule
  ];
  return (
    <section aria-label={text.archive} className={classes.section}>
      {archived && (
        <MessageBar intent="info">
          <MessageBarBody>{text.archivedNote}</MessageBarBody>
        </MessageBar>
      )}
      {failure !== null && (
        <MessageBar intent="error">
          <MessageBarBody>{failure}</MessageBarBody>
        </MessageBar>
      )}
      <ActionRow
        mirrored={mirrored}
        secondary={
          <Button disabled={rule !== 'free'} onClick={askDelete}>
            {text.delete}
          </Button>
        }
        primary={<Button onClick={archived ? restore : askArchive}>{archived ? text.restore : text.archive}</Button>}
      />
      <Body1 className={classes.note}>{note}</Body1>
    </section>
  );
}
