import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createChatClient, type ChatRequest } from '../../../lib/agent/client';
import { createToolRegistry } from '../../../lib/agent/tools/registry';
import { createAgentWrites } from '../../../lib/agent/tools/write';
import { createCommandRunner } from '../../../lib/commands';
import { memoryFs } from '../../../lib/store/memory-fs';
import { addSpend, toCoachState, useCoachStore } from '../../shared/coach';
import { buildLoop } from './buildLoop';

vi.mock('../../../lib/agent/client', async importOriginal => ({
  ...(await importOriginal<typeof import('../../../lib/agent/client')>()),
  createChatClient: vi.fn(),
}));
const noop = (): void => undefined;
const create = vi.mocked(createChatClient);

const fs = memoryFs({});
const runner = createCommandRunner(fs, {});
const env = {
  writes: createAgentWrites(runner, fs),
  store: runner.store,
  context: () => ({ athlete: 'sam', units: 'metric' as const, today: '2026-12-12' }),
};
const latest = { current: { env, registry: createToolRegistry([]) } };

beforeEach(() => {
  localStorage.clear();
  useCoachStore.setState({ ...toCoachState(null), keyStatus: 'ready', returnTo: null });
  create.mockReset();
});

describe('buildLoop without a client', () => {
  it('uses the key and model saved when the message is sent, not when the loop was built', async () => {
    const requests: ChatRequest[] = [];
    create.mockReturnValue({
      send: request => {
        requests.push(request);
        return Promise.reject(new Error('stop'));
      },
    });
    const loop = buildLoop(latest, noop);
    useCoachStore.setState({
      ...toCoachState({ apiKey: 'sk-ant-x', model: 'claude-haiku-5-5' }),
      keyStatus: 'ready',
      returnTo: null,
    });
    await loop.send('hi');
    expect(create).toHaveBeenCalledWith({ apiKey: 'sk-ant-x', onSpend: addSpend });
    expect(requests[0]?.model).toBe('claude-haiku-5-5');
  });

  it('fails with no_key while there is no key', async () => {
    create.mockImplementation(({ apiKey }) => ({
      send: () => Promise.reject(new Error(apiKey ? 'x' : 'no key')),
    }));
    expect(await buildLoop(latest, noop).send('hi')).toMatchObject({ status: 'error' });
    expect(create).toHaveBeenCalledWith({ apiKey: null, onSpend: addSpend });
  });
});
