import { formatDate } from '../../../lib/dates';
import type { WeekVolume } from '../../../lib/progress';
import { ListGroup, ListRow, SectionHeader } from '../../ui';
import { useProgressContext } from './progressContext';
import { strings } from './strings';

/** One week: its heading and a row for each muscle that got sets. */
export function VolumeWeek({ week }: { week: WeekVolume }) {
  const mirrored = useProgressContext(s => s.mirrored);
  return (
    <ListGroup header={<SectionHeader>{strings.weekOf({ date: formatDate(week.week) })}</SectionHeader>}>
      {week.muscles.map(m => (
        <ListRow
          key={m.muscle}
          title={strings.muscle[m.muscle]}
          trailing={strings.muscleSets({ count: m.sets })}
          mirrored={mirrored}
        />
      ))}
    </ListGroup>
  );
}
