import { Body1 } from '@fluentui/react-components';
import { ListGroup, ListRow, SectionHeader } from '../../ui';
import { useExerciseDetailContext } from './exerciseDetailContext';
import { strings } from './strings';
import { useExerciseDetailStyles } from './useExerciseDetailStyles.styles';

/** What the exercise is: equipment, muscles, type, other names and the description. */
export function ExerciseFacts() {
  const e = useExerciseDetailContext(s => s.exercise);
  const mirrored = useExerciseDetailContext(s => s.mirrored);
  const classes = useExerciseDetailStyles();
  const text = strings.detail;
  if (!e) return null;
  const rows: [string, string | undefined][] = [
    [text.kit, e.kit || undefined],
    [text.equipment, e.equipment],
    [text.muscles, e.primaryMuscles?.join(', ')],
    [text.type, e.mechanic],
    [text.aliases, e.aliases?.join(', ')],
    [text.sides, e.side ? text.sidesValue(e.side) : text.sidesTogether],
  ];
  return (
    <section aria-label={text.details} className={classes.section}>
      <ListGroup header={<SectionHeader>{text.details}</SectionHeader>}>
        {rows.map(([title, value]) => (
          <ListRow key={title} title={title} trailing={value ?? text.unknown} mirrored={mirrored} />
        ))}
      </ListGroup>
      {e.description && <Body1 className={classes.description}>{e.description}</Body1>}
    </section>
  );
}
