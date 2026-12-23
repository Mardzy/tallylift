import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useRevealOpened } from './useRevealOpened';

describe('useRevealOpened', () => {
  const setup = () => {
    const scrollIntoView = vi.fn();
    const el = { scrollIntoView } as unknown as HTMLLIElement;
    const hook = renderHook(({ id }) => useRevealOpened<HTMLLIElement>(id), { initialProps: { id: 'a' } });
    hook.result.current.current = el;
    return { hook, scrollIntoView };
  };

  it('does not scroll when Train opens', () => {
    const { scrollIntoView } = setup();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('scrolls the card into view when another exercise is opened, once', () => {
    const { hook, scrollIntoView } = setup();
    hook.rerender({ id: 'b' });
    hook.rerender({ id: 'b' });
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
  });
});
