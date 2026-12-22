import { formMessages, formStrings, type FormMessageKey, type FormMessageParams } from './strings';

const isKey = (key: string): key is FormMessageKey => Object.hasOwn(formMessages, key);

/** The text for a message key a schema carries (`'form.weight.tooHigh'`). An unknown key gives a generic line, never the key. */
export function formMessage(key: string | undefined, params: FormMessageParams = {}): string | undefined {
  if (key === undefined || key === '') return undefined;
  if (!isKey(key)) return formStrings.unknownError;
  const message: string | ((p: FormMessageParams) => string) = formMessages[key];
  return typeof message === 'function' ? message(params) : message;
}
