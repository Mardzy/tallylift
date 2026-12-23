import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { installFakeGitHub } from '../.storybook/scene/fakeGitHub';
import { GitHubScene } from '../.storybook/scene/withGitHub';
import { getConfig } from '../src/data/github-sync';
import { sampleFiles } from '../src/data/sample';

const realFetch = window.fetch;

afterEach(async () => {
  cleanup();
  await new Promise(done => setTimeout(done, 20)); // the scene's undo waits for in-flight requests, then a tick
});

describe('GitHubScene', () => {
  it.each(['synced', 'waiting', 'offline', 'conflict', 'copies'] as const)(
    'shows its children once the %s scene is ready, and leaves nothing behind',
    async scene => {
      render(
        <GitHubScene scene={scene}>
          <p>app</p>
        </GitHubScene>,
      );
      expect(screen.queryByText('app')).toBeNull(); // not until the device is connected and synced
      expect(await screen.findByText('app', {}, { timeout: 5000 })).toBeTruthy();
      expect(getConfig()).not.toBeNull();
      expect(window.fetch).not.toBe(realFetch); // the fake is in front
      cleanup();
      await new Promise(done => setTimeout(done, 50));
      expect(getConfig()).toBeNull();
      expect(window.fetch).toBe(realFetch);
    },
  );
});

describe('installFakeGitHub', () => {
  it('puts the original fetch back when overlapping installs are undone in either order', () => {
    const first = installFakeGitHub(sampleFiles);
    const second = installFakeGitHub(sampleFiles);
    first.undo();
    expect(window.fetch).not.toBe(realFetch); // the newer fake is still on top
    second.undo();
    expect(window.fetch).toBe(realFetch);
    const third = installFakeGitHub(sampleFiles);
    const fourth = installFakeGitHub(sampleFiles);
    fourth.undo();
    third.undo();
    third.undo(); // undoing twice changes nothing
    expect(window.fetch).toBe(realFetch);
  });

  it('puts fetch back on its own window when the undo runs after the environment is torn down', () => {
    const target = window;
    const fake = installFakeGitHub(sampleFiles);
    Reflect.deleteProperty(globalThis, 'window'); // what a story's deferred undo meets once the test file is done
    try {
      expect(() => fake.undo()).not.toThrow();
    } finally {
      Object.defineProperty(globalThis, 'window', { value: target, configurable: true, writable: true });
    }
    expect(target.fetch).toBe(realFetch);
  });
});
