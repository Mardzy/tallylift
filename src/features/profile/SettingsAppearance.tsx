import { Caption1, Switch } from '@fluentui/react-components';
import { SectionHeader, Segmented, type SegmentedOption } from '../../ui';
import type { Settings } from '../../shared/settings';
import { useSettingsContext } from './SettingsContext';
import { strings } from './strings';
import { useSettingsStyles } from './useSettingsStyles.styles';

const text = strings.settings;
const THEMES: SegmentedOption<Settings['theme']>[] = [
  { value: 'system', label: text.themeOptions.system },
  { value: 'light', label: text.themeOptions.light },
  { value: 'dark', label: text.themeOptions.dark },
];

/** Theme, and left-handed mode. */
export function SettingsAppearance() {
  const theme = useSettingsContext(s => s.theme);
  const leftHanded = useSettingsContext(s => s.leftHanded);
  const setTheme = useSettingsContext(s => s.setTheme);
  const setLeftHanded = useSettingsContext(s => s.setLeftHanded);
  const classes = useSettingsStyles({ mirrored: leftHanded });
  return (
    <section aria-label={text.appearanceHeader} className={classes.section}>
      <SectionHeader>{text.appearanceHeader}</SectionHeader>
      <Segmented label={text.theme} options={THEMES} value={theme} onChange={setTheme} />
      <Switch
        checked={leftHanded}
        label={text.leftHanded}
        labelPosition="before"
        className={classes.switch}
        onChange={setLeftHanded}
      />
      <Caption1 className={classes.hint}>{text.leftHandedHint}</Caption1>
    </section>
  );
}
