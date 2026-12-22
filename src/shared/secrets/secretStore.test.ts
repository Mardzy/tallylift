import { describe, expect, it } from 'vitest';
import { SECRET_KEYS, SecretStoreError, toSecret } from './secretStore';

describe('secretStore', () => {
  it('turns blank and missing values into no secret', () => {
    expect(toSecret(null)).toBeNull();
    expect(toSecret(undefined)).toBeNull();
    expect(toSecret('')).toBeNull();
    expect(toSecret('ghp_one')).toBe('ghp_one');
  });

  it('names each stored account once, under the tallylift prefix', () => {
    const accounts = Object.values(SECRET_KEYS);
    expect(new Set(accounts).size).toBe(accounts.length);
    accounts.forEach(account => expect(account).toMatch(/^tallylift\./));
  });

  it('describes a failure by operation and key only', () => {
    const error = new SecretStoreError('get', 'anthropicKey');
    expect(error.message).toBe('Could not get the secret "anthropicKey"');
    expect(error.name).toBe('SecretStoreError');
    expect(error.cause).toBeUndefined();
  });
});
