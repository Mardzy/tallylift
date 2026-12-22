import { describe, expect, it } from 'vitest';
import { parseProperties, signingProblems } from '../scripts/check-android-signing.ts';

const env = {
  ANDROID_KEYSTORE_PATH: '/keys/release.jks',
  ANDROID_KEYSTORE_PASSWORD: 'a',
  ANDROID_KEY_ALIAS: 'b',
  ANDROID_KEY_PASSWORD: 'c',
};

describe('android signing check', () => {
  it('passes with all four values from the environment', () => {
    expect(signingProblems(env, {})).toEqual([]);
  });

  it('passes with all four values from keystore.properties', () => {
    const properties = parseProperties('# keys\nstoreFile=/keys/r.jks\nstorePassword = a\nkeyAlias=b\nkeyPassword=c\n');
    expect(signingProblems({}, properties)).toEqual([]);
  });

  it('names every missing value', () => {
    expect(signingProblems({}, {})).toHaveLength(4);
    expect(signingProblems({ ...env, ANDROID_KEY_ALIAS: ' ' }, {})).toHaveLength(1);
  });

  it('rejects a relative store file', () => {
    expect(signingProblems({ ...env, ANDROID_KEYSTORE_PATH: 'keys/release.jks' }, {})).toEqual([
      'storeFile must be an absolute path, got "keys/release.jks"',
    ]);
  });

  it('prefers the environment over keystore.properties', () => {
    const properties = { storeFile: 'relative.jks', storePassword: 'x', keyAlias: 'y', keyPassword: 'z' };
    expect(signingProblems(env, properties)).toEqual([]);
    expect(signingProblems({ ...env, ANDROID_KEYSTORE_PATH: '' }, properties)).toHaveLength(1);
  });

  it('reads properties like Java: colon separator and escaped backslashes', () => {
    expect(parseProperties('storeFile: C:\\\\keys\\\\r.jks\nkeyAlias=a')).toEqual({
      storeFile: 'C:\\keys\\r.jks',
      keyAlias: 'a',
    });
  });
});
