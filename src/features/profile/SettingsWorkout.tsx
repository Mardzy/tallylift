import { Caption1, Switch } from '@fluentui/react-components';
import { SectionHeader } from '../../ui';
import { useSettingsContext } from './SettingsContext';
import { strings } from './strings';
import { useSettingsStyles } from './useSettingsStyles.styles';

const text = strings.settings;

/** What Train offers during a workout: warm-up tracking (#971). */
export function SettingsWorkout() {
  const warmups = useSettingsContext(s => s.warmups);
  const setWarmups = useSettingsContext(s => s.setWarmups);
  const classes = useSettingsStyles({ mirrored: useSettingsContext(s => s.leftHanded) });
  return (
    <section aria-label={text.workoutHeader} className={classes.section}>
      <SectionHeader>{text.workoutHeader}</SectionHeader>
      <Switch
        checked={warmups}
        label={text.warmups}
        labelPosition="before"
        className={classes.switch}
        onChange={setWarmups}
      />
      <Caption1 className={classes.hint}>{text.warmupsHint}</Caption1>
    </section>
  );
}
