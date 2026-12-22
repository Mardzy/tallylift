import { Caption1 } from '@fluentui/react-components';
import type { Settings } from '../../shared/settings';
import { SectionHeader, Segmented, type SegmentedOption } from '../../ui';
import { useSettingsContext } from './SettingsContext';
import { strings } from './strings';
import { useSettingsStyles } from './useSettingsStyles.styles';

const text = strings.settings;
const UNITS: SegmentedOption<Settings['units']>[] = [
  { value: 'metric', label: text.unitsOptions.metric },
  { value: 'imperial', label: text.unitsOptions.imperial },
];

/** Metric or imperial, for what the screens show. */
export function SettingsUnits() {
  const units = useSettingsContext(s => s.units);
  const setUnits = useSettingsContext(s => s.setUnits);
  const mirrored = useSettingsContext(s => s.leftHanded);
  const classes = useSettingsStyles({ mirrored });
  return (
    <section aria-label={text.unitsHeader} className={classes.section}>
      <SectionHeader>{text.unitsHeader}</SectionHeader>
      <Segmented label={text.units} options={UNITS} value={units} onChange={setUnits} />
      <Caption1 className={classes.hint}>{text.unitsHint}</Caption1>
    </section>
  );
}
