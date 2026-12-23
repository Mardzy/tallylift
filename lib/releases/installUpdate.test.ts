import { describe, expect, it, vi } from 'vitest';
import { installUpdate, InstallUpdateError } from './installUpdate';

describe('installUpdate', () => {
  it('installs, then restarts', async () => {
    const downloadAndInstall = vi.fn().mockResolvedValue(undefined);
    const relaunch = vi.fn().mockResolvedValue(undefined);
    expect(await installUpdate({ check: async () => ({ version: '0.2.0', downloadAndInstall }), relaunch })).toBe(
      'installed',
    );
    expect(downloadAndInstall).toHaveBeenCalledOnce();
    expect(relaunch).toHaveBeenCalledOnce();
  });

  it('does nothing when no newer build exists', async () => {
    const relaunch = vi.fn().mockResolvedValue(undefined);
    expect(await installUpdate({ check: async () => null, relaunch })).toBe('none');
    expect(relaunch).not.toHaveBeenCalled();
  });

  it('treats a missing manifest (release not found) as none, not a failure', async () => {
    const relaunch = vi.fn().mockResolvedValue(undefined);
    const check = async () => {
      throw new Error('Could not fetch a valid release JSON from the remote');
    };
    expect(await installUpdate({ check, relaunch })).toBe('none');
    expect(relaunch).not.toHaveBeenCalled();
  });

  it('treats a plain string rejection with the release-not-found text as none', async () => {
    const check = () => Promise.reject('Could not fetch a valid release JSON from the remote');
    expect(await installUpdate({ check, relaunch: vi.fn() })).toBe('none');
  });

  it.each(['Could not fetch the release', 'invalid JSON in response', 'signature verification failed'])(
    'does not treat "%s" as a missing manifest',
    async message => {
      const check = async () => {
        throw new Error(message);
      };
      await expect(installUpdate({ check, relaunch: vi.fn() })).rejects.toMatchObject({ code: 'failed' });
    },
  );

  it('reports offline, and does not restart', async () => {
    const relaunch = vi.fn().mockResolvedValue(undefined);
    const check = async () => {
      throw new Error('error sending request for url');
    };
    await expect(installUpdate({ check, relaunch })).rejects.toMatchObject({ code: 'offline' });
    expect(relaunch).not.toHaveBeenCalled();
  });

  it.each(['network error', 'Connection refused', 'request timed out', 'You appear to be offline'])(
    'reports "%s" as offline',
    async message => {
      const check = async () => {
        throw new Error(message);
      };
      await expect(installUpdate({ check, relaunch: vi.fn() })).rejects.toMatchObject({ code: 'offline' });
    },
  );

  it('reports a bad signature or any other failure as failed, and does not restart', async () => {
    const relaunch = vi.fn().mockResolvedValue(undefined);
    const check = async () => ({
      version: '0.2.0',
      downloadAndInstall: async () => {
        throw new Error('signature verification failed');
      },
    });
    const error = await installUpdate({ check, relaunch }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(InstallUpdateError);
    expect(error).toMatchObject({ code: 'failed' });
    expect(relaunch).not.toHaveBeenCalled();
  });

  it('says the update is installed when only the restart fails', async () => {
    const downloadAndInstall = vi.fn().mockResolvedValue(undefined);
    const relaunch = vi.fn().mockRejectedValue(new Error('no'));
    await expect(
      installUpdate({ check: async () => ({ version: '0.2.0', downloadAndInstall }), relaunch }),
    ).rejects.toMatchObject({ code: 'restart' });
    expect(downloadAndInstall).toHaveBeenCalledOnce();
  });
});
