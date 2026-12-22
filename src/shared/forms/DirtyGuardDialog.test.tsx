import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { stubNoAnimation } from '../../ui/noAnimation';
import { DirtyGuardDialog } from './DirtyGuardDialog';
import { formStrings } from './strings';

beforeAll(stubNoAnimation);
afterEach(cleanup);

const show = (prompting: boolean, mirrored = false) => {
  const guard = { prompting, stay: vi.fn(), leave: vi.fn(), navigate: vi.fn() };
  render(
    <FluentProvider theme={webLightTheme}>
      <DirtyGuardDialog guard={guard} mirrored={mirrored} />
    </FluentProvider>,
  );
  return guard;
};

describe('DirtyGuardDialog', () => {
  it('shows nothing until the person is asked', () => {
    show(false);
    expect(screen.queryByText(formStrings.discardTitle)).toBeNull();
  });

  it('keeps editing or discards', () => {
    const guard = show(true);
    fireEvent.click(screen.getByRole('button', { name: formStrings.keepEditing }));
    expect(guard.stay).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: formStrings.discard }));
    expect(guard.leave).toHaveBeenCalled();
  });

  it('keeps editing on Escape', () => {
    const guard = show(true);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(guard.stay).toHaveBeenCalled();
    expect(guard.leave).not.toHaveBeenCalled();
  });

  it('does not start on the discard button', () => {
    show(true);
    expect(document.activeElement).not.toBe(screen.getByRole('button', { name: formStrings.discard }));
  });

  it('works the same when mirrored for left-handed use (ActionRow owns the layout)', () => {
    const guard = show(true, true);
    fireEvent.click(screen.getByRole('button', { name: formStrings.discard }));
    expect(guard.leave).toHaveBeenCalled();
  });
});
