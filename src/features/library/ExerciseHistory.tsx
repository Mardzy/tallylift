import { Body1, Caption1 } from '@fluentui/react-components';
import { formatDate } from '../../../lib/dates';
import { ListGroup, ListRow, SectionHeader } from '../../ui';
import { useExerciseDetailContext } from './exerciseDetailContext';
import { strings } from './strings';
import { useExerciseDetailStyles } from './useExerciseDetailStyles.styles';

/** The best set and the last few logged days. */
export function ExerciseHistory() {
  const history = useExerciseDetailContext(s => s.history);
  const mirrored = useExerciseDetailContext(s => s.mirrored);
  const classes = useExerciseDetailStyles();
  const text = strings.detail;
  return (
    <section aria-label={text.history} className={classes.section}>
      <SectionHeader>{text.history}</SectionHeader>
      {history.best === null ? (
        <Body1 className={classes.note}>{text.notLogged}</Body1>
      ) : (
        <>
          <ListGroup>
            <ListRow
              title={text.bestSet}
              secondary={text.bestOn(formatDate(history.best.date))}
              trailing={history.best.set}
              mirrored={mirrored}
            />
          </ListGroup>
          <SectionHeader level={3}>{text.recent}</SectionHeader>
          <ListGroup>
            {history.recent.map(day => (
              <ListRow
                key={day.date}
                title={formatDate(day.date)}
                secondary={
                  day.notes
                    ? text.recentNoted({ top: day.top, note: day.notes.exercise, sets: day.notes.sets })
                    : text.recentTop(day.top)
                }
                trailing={<Caption1>{day.sets}</Caption1>}
                mirrored={mirrored}
              />
            ))}
          </ListGroup>
        </>
      )}
    </section>
  );
}
