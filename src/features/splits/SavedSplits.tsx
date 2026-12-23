import { SectionHeader } from '../../ui';
import { SavedSplitCard } from './SavedSplitCard';
import { strings } from './strings';
import { useSplitsContext } from './SplitsContext';
import { useSplitsStyles } from './useSplitsStyles.styles';

/** The splits kept aside: each can be used, duplicated or deleted. */
export function SavedSplits() {
  const saved = useSplitsContext(s => s.saved);
  const classes = useSplitsStyles({});
  if (!saved.length) return null;
  return (
    <section aria-label={strings.savedHeading} className={classes.group}>
      <SectionHeader>{strings.savedHeading}</SectionHeader>
      {saved.map(item => (
        <SavedSplitCard key={item.file} item={item} />
      ))}
    </section>
  );
}
