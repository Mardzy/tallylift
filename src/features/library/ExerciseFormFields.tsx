import { DropdownField, SwitchField, TextField } from '../../shared/forms';
import { useExerciseFormContext } from './exerciseFormContext';
import { strings } from './strings';
import { TextAreaField } from './TextAreaField';
import { equipmentOptions, muscleOptions, typeOptions } from './useExerciseFormState';

/** The exercise's fields, in the order of the old form. */
export function ExerciseFormFields() {
  const control = useExerciseFormContext(s => s.control);
  const text = strings.form;
  return (
    <>
      <TextField control={control} name="name" label={text.name} required autoComplete="off" />
      <DropdownField control={control} name="equipment" label={text.equipment} options={equipmentOptions} />
      <DropdownField control={control} name="muscle" label={text.muscle} options={muscleOptions} />
      <DropdownField control={control} name="mechanic" label={text.type} options={typeOptions} />
      <TextField control={control} name="kit" label={text.kit} placeholder={text.kitHint} autoComplete="off" />
      <SwitchField control={control} name="sideSeparately" label={text.sides} />
      <TextField
        control={control}
        name="aliases"
        label={text.aliases}
        placeholder={text.aliasesHint}
        autoComplete="off"
      />
      <TextAreaField control={control} name="description" label={text.description} hint={text.descriptionHint} />
      <TextAreaField control={control} name="cues" label={text.cues} hint={text.cuesHint} />
      <TextAreaField control={control} name="links" label={text.links} hint={text.linksHint} />
    </>
  );
}
