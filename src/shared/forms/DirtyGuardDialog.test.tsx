import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { stubNoAnimation } from '../../ui/noAnimation';
import { DirtyGuardDialog } from './DirtyGuardDialog';
import { formStrings } from './strings';

beforeAll(stubNoAnimation);
afterEach(cleanup);

const show = (prompting: boolean) => {
  const guard = { prompting, stay: vi.fn(), leave: vi.fn() };
  render(
    <FluentProvider theme={webLightTheme}>
      <DirtyGuardDialog guard={guard} />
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
});
