import { Body1 } from '@fluentui/react-components';
import { SectionHeader } from '../../ui';
import { ConflictItem } from './ConflictItem';
import { strings } from './strings';
import { useSyncContext } from './SyncContext';
import { useSyncStyles } from './useSyncStyles.styles';

/** The files held back, with how to choose. */
export function ConflictSection() {
  const conflicts = useSyncContext(s => s.conflicts);
  const classes = useSyncStyles({});
  if (conflicts.length === 0) return null;
  return (
    <section aria-label={strings.conflicts.heading} className={classes.root}>
      <SectionHeader>{strings.conflicts.heading}</SectionHeader>
      <Body1>{strings.conflicts.help}</Body1>
      {conflicts.map(row => (
        <ConflictItem key={row.path} row={row} />
      ))}
    </section>
  );
}
