/** English text for form errors. Schemas carry the keys; `formMessage` looks the text up. */
export interface FormMessageParams {
  min?: number;
  max?: number;
  unit?: string;
  /** The limits as people read them, such as 2'11" and 8'2". Replace `min`, `max` and `unit` in the text. */
  minText?: string;
  maxText?: string;
}

type Message = string | ((params: FormMessageParams) => string);

const range = ({ min, max, unit, minText, maxText }: FormMessageParams) =>
  minText !== undefined && maxText !== undefined
    ? `${minText} to ${maxText}`
    : `${min} to ${max}${unit ? ` ${unit}` : ''}`;

export const formMessages = {
  'form.required': 'Required',
  'form.number.invalid': 'Enter a number',
  'form.number.decimals': 'Use at most one decimal place',
  'form.weight.decimals': 'Weight can have at most one decimal place',
  'form.weight.tooLow': p => `Weight is too low. Enter ${range(p)}`,
  'form.weight.tooHigh': p => `Weight is too high. Enter ${range(p)}`,
  'form.height.tooLow': p => `Height is too low. Enter ${range(p)}`,
  'form.height.tooHigh': p => `Height is too high. Enter ${range(p)}`,
  'form.height.imperialFormat': `Enter feet and inches, like 5'8"`,
  'form.date.invalid': 'Enter a real date as yyyy-mm-dd',
  'form.date.future': "The date can't be in the future",
  'form.date.tooOld': "The date can't be before 1900",
  'form.date.duplicate': 'There is already an entry for that date. Edit it instead.',
  'form.birthDate.tooOld': 'Date of birth is too far back',
  'form.birthDate.tooYoung': 'You must be at least 10',
  'form.goals.tooLong': 'Each goal must be under 200 characters',
  'form.measurement.tooLow': p => `Measurement is too low. Enter ${range(p)}`,
  'form.measurement.tooHigh': p => `Measurement is too high. Enter ${range(p)}`,
  'form.exercise.nameRequired': 'Name is required',
  'form.exercise.nameTooLong': 'Name is too long (60 characters at most)',
  'form.exercise.nameChars': "Name can't contain : or |",
  'form.exercise.nameTaken': 'An exercise with this name already exists',
  'form.exercise.kitTooLong': 'Equipment line is too long',
  'form.exercise.aliasChars': "Aliases can't contain |",
  'form.exercise.aliasTaken': 'Another exercise already uses one of these',
  'form.session.nameRequired': 'Name is required',
  'form.session.nameTooLong': 'Name is too long (50 characters at most)',
  'form.session.nameChars': "Name can't contain | or #",
  'form.session.nameTaken': 'A session with this name already exists',
  'form.slot.exerciseRequired': 'Choose an exercise',
  'form.slot.setsRequired': 'Sets x reps is required, e.g. 3 x 6–10',
  'form.slot.tooLong': 'Text is too long',
  'form.split.nameRequired': 'Name is required',
  'form.repo.invalid': 'Enter the repository as owner/name, for example "me/training".',
  'form.token.required': 'Paste a GitHub token.',
  'form.split.nameChars': "Name can't contain | or line breaks",
} as const satisfies Record<string, Message>;

export type FormMessageKey = keyof typeof formMessages;

export const formStrings = {
  unknownError: 'Check this field',
  discardTitle: 'Discard your changes?',
  discardText: 'You changed this form and have not saved it. Leaving now loses the changes.',
  keepEditing: 'Keep editing',
  discard: 'Discard changes',
  searchMore: 'More match: keep typing to narrow the list',
} as const;
