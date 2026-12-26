import { describe, expect, it } from 'vitest';
import { dictationErrorCode } from './dictationCodes';

describe('dictationErrorCode', () => {
  it('keeps a known code, from a string or an Error', () => {
    expect(dictationErrorCode('ERR_NO_SPEECH')).toBe('ERR_NO_SPEECH');
    expect(dictationErrorCode(new Error('ERR_NETWORK'))).toBe('ERR_NETWORK');
  });
  it('passes the cancel code through', () => {
    expect(dictationErrorCode('ERR_CANCELLED')).toBe('ERR_CANCELLED');
  });
  it('turns anything else into the unknown code, never raw text', () => {
    expect(dictationErrorCode('boom with a sentence')).toBe('ERR_UNKNOWN');
    expect(dictationErrorCode(undefined)).toBe('ERR_UNKNOWN');
  });
});
