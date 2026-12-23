import { disclaimerStrings } from '../../shared/disclaimer';
import { ListGroup, ListRow, SectionHeader } from '../../ui';
import { useSettingsContext } from './SettingsContext';
import { strings } from './strings';
import { useSettingsStyles } from './useSettingsStyles.styles';

const text = strings.settings;

/** One row that opens the full Health and safety text in About. */
export function SettingsHealth() {
  const mirrored = useSettingsContext(s => s.leftHanded);
  const classes = useSettingsStyles({ mirrored });
  return (
    <section aria-label={text.healthHeader} className={classes.section}>
      <SectionHeader>{text.healthHeader}</SectionHeader>
      <ListGroup>
        <ListRow title={disclaimerStrings.title} secondary={text.healthHint} href="#/more/about" mirrored={mirrored} />
      </ListGroup>
    </section>
  );
}
