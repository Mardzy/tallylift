import { EntrySection } from './EntrySection';
import { useProfileContext } from './ProfileContext';
import { strings } from './strings';

const weightHref = (date: string) => `#/profile/weight/${date}`;
const measurementsHref = (date: string) => `#/profile/measurements/${date}`;

/** The bodyweight and measurements sections. */
export function ProfileEntries() {
  const view = useProfileContext(s => s.view)!;
  const { weight, measurements } = strings;
  return (
    <>
      <EntrySection
        kind="weight"
        rows={view.weights}
        region={weight.region}
        header={weight.header}
        add={weight.add}
        addHref="#/profile/weight/new"
        emptyTitle={weight.emptyTitle}
        editHref={weightHref}
        editLabel={weight.edit}
        deleteLabel={weight.delete}
      />
      <EntrySection
        kind="measurement"
        rows={view.measurements}
        region={measurements.region}
        header={measurements.header}
        add={measurements.add}
        addHref="#/profile/measurements/new"
        emptyTitle={measurements.emptyTitle}
        emptyText={measurements.emptyText}
        editHref={measurementsHref}
        editLabel={measurements.edit}
        deleteLabel={measurements.delete}
      />
    </>
  );
}
