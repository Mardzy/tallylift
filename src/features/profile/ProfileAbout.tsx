import { ListGroup, ListRow, SectionHeader } from '../../ui';
import { strings } from './strings';
import { useProfileContext } from './ProfileContext';

/** Date of birth, age, height and goals. */
export function ProfileAbout() {
  const view = useProfileContext(s => s.view)!;
  const mirrored = useProfileContext(s => s.mirrored);
  const text = strings.about;
  return (
    <section aria-label={text.region}>
      <ListGroup header={<SectionHeader>{text.header}</SectionHeader>}>
        <ListRow title={text.birthDate} trailing={view.birthDate ?? text.notSet} mirrored={mirrored} />
        <ListRow title={text.age} trailing={view.age ?? text.notSet} mirrored={mirrored} />
        <ListRow title={text.height} trailing={view.height ?? text.notSet} mirrored={mirrored} />
      </ListGroup>
      <ListGroup header={<SectionHeader level={3}>{text.goals}</SectionHeader>}>
        {view.goals.length === 0 && <ListRow title={text.noGoals} mirrored={mirrored} />}
        {view.goals.map(goal => (
          <ListRow key={goal} title={goal} mirrored={mirrored} />
        ))}
      </ListGroup>
    </section>
  );
}
