import { NumberField, TextField } from '../../shared/forms';
import { useEditProfileContext } from './EditProfileContext';
import { strings } from './strings';

/** Height in cm, or in feet and inches when Units is imperial. */
export function HeightField() {
  const control = useEditProfileContext(s => s.control);
  const units = useEditProfileContext(s => s.units);
  const limits = useEditProfileContext(s => s.heightLimits);
  return units === 'metric' ? (
    <NumberField control={control} name="height" label={strings.edit.heightMetric} unit="cm" messageParams={limits} />
  ) : (
    <TextField
      control={control}
      name="height"
      label={strings.edit.heightImperial}
      placeholder={strings.edit.heightPlaceholder}
      messageParams={limits}
    />
  );
}
