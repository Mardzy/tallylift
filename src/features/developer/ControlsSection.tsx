import { Segmented, Stepper } from '../../ui';
import { GallerySection } from './GallerySection';
import { StepGlyph } from './StepGlyph';
import { strings } from './strings';
import type { GalleryState } from './useGalleryState';
import { useGalleryStyles } from './useGalleryStyles.styles';

const options = [
  { value: 'light', label: strings.segmentedLight },
  { value: 'dark', label: strings.segmentedDark },
  { value: 'system', label: strings.segmentedSystem },
] as const;

/** A segmented choice and a stepper, each controlled by the gallery's state. */
export function ControlsSection({ state }: { state: GalleryState }) {
  const classes = useGalleryStyles();
  return (
    <GallerySection title={strings.gallerySections.controls}>
      <div className={classes.stack}>
        <Segmented label={strings.segmentedLabel} options={options} value={state.theme} onChange={state.setTheme} />
        <Stepper
          label={strings.stepperLabel}
          value={state.weight}
          onChange={state.setWeight}
          step={2.5}
          decreaseLabel={strings.stepperLess}
          increaseLabel={strings.stepperMore}
          decreaseIcon={<StepGlyph kind="minus" />}
          increaseIcon={<StepGlyph kind="plus" />}
        />
      </div>
    </GallerySection>
  );
}
