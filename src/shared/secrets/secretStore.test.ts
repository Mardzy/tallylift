import { describe, expect, it } from 'vitest';
import { SECRET_KEYS, SecretStoreError, isStoreUnavailable, toSecret } from './secretStore';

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

describe('isStoreUnavailable', () => {
  // The first two were taken from the released Linux build; the last is dbus-broker's wording, not run here.
  it.each([
    'plugin initialization failed: dbus secret service init failed: Platform failure: DBus error: Failed to connect to socket',
    'keyring error: Platform failure: DBus error: The name org.freedesktop.secrets was not provided by any .service files',
    'keyring error: Platform failure: DBus error: The name is not activatable',
  ])('is true when Linux has no secret service: %s', message => {
    expect(isStoreUnavailable(message)).toBe(true);
  });

  it('is false for any other failure', () => {
    expect(isStoreUnavailable(new Error('keyring error: Platform failure: DBus error: prompt dismissed'))).toBe(false);
  });
});
