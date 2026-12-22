import { Body1 } from '@fluentui/react-components';
import { ListGroup, ListRow, SectionHeader } from '../../ui';
import { useExerciseDetailContext } from './exerciseDetailContext';
import { strings } from './strings';
import { useExerciseDetailStyles } from './useExerciseDetailStyles.styles';

/** The form cues, one row each. */
export function ExerciseCues() {
  const cues = useExerciseDetailContext(s => s.exercise?.cues ?? []);
  const mirrored = useExerciseDetailContext(s => s.mirrored);
  const classes = useExerciseDetailStyles();
  const text = strings.detail;
  return (
    <section aria-label={text.cues} className={classes.section}>
      <SectionHeader>{text.cues}</SectionHeader>
      {cues.length === 0 ? (
        <Body1 className={classes.note}>{text.noCues}</Body1>
      ) : (
        <ListGroup>
          {cues.map((cue, i) => (
            <ListRow key={`${i}-${cue}`} title={cue} mirrored={mirrored} />
          ))}
        </ListGroup>
      )}
    </section>
  );
}
