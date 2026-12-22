import { Body1 } from '@fluentui/react-components';
import { SectionHeader } from '../../ui';
import { CopyItem } from './CopyItem';
import { strings } from './strings';
import { useSyncContext } from './SyncContext';
import { useSyncStyles } from './useSyncStyles.styles';

/** This device's versions that GitHub's replaced, with Put back and Delete. */
export function CopySection() {
  const copies = useSyncContext(s => s.copies);
  const classes = useSyncStyles({});
  if (copies.length === 0) return null;
  return (
    <section aria-label={strings.copies.heading} className={classes.root}>
      <SectionHeader>{strings.copies.heading}</SectionHeader>
      <Body1>{strings.copies.help}</Body1>
      {copies.map(row => (
        <CopyItem key={row.file} row={row} />
      ))}
    </section>
  );
}
