import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import * as React from 'react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { stubNoAnimation } from '../../ui/noAnimation';
import { RotationEditor } from './RotationEditor';

beforeAll(stubNoAnimation);
afterEach(cleanup);

/** The caller's side: it holds the rotation and saves each change. */
function Host({ initial = ['Push', 'Pull', 'Push'], mirrored = false }: { initial?: string[]; mirrored?: boolean }) {
  const [rotation, setRotation] = React.useState(initial);
  return (
    <FluentProvider theme={webLightTheme}>
      <RotationEditor
        rotation={rotation}
        onChange={setRotation}
        sessionNames={['Push', 'Pull', 'Legs']}
        mirrored={mirrored}
      />
    </FluentProvider>
  );
}

const titles = () => screen.getAllByRole('listitem').map(li => li.textContent?.replace(/Position \d+/, ''));

describe('RotationEditor', () => {
  it('names every button after its session and position, so repeats are told apart', () => {
    render(<Host />);
    expect(screen.getByRole('button', { name: 'Move Push, position 1, down' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Move Push, position 3, up' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove Pull, position 2, from the rotation' })).toBeTruthy();
  });

  it('keeps the first up and the last down buttons off', () => {
    render(<Host />);
    expect((screen.getByRole('button', { name: 'Move Push, position 1, up' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect((screen.getByRole('button', { name: 'Move Push, position 3, down' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it('moves an entry up', () => {
    render(<Host />);
    fireEvent.click(screen.getByRole('button', { name: 'Move Pull, position 2, up' }));
    expect(titles()).toEqual(['Pull', 'Push', 'Push']);
  });

  it('keeps focus on the moved entry, on the other button when it reaches an end', () => {
    render(<Host />);
    const up = screen.getByRole('button', { name: 'Move Pull, position 2, up' });
    up.focus();
    fireEvent.click(up);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Move Pull, position 1, down' }));
  });

  it('asks before removing, and Cancel keeps the entry', () => {
    render(<Host />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Pull, position 2, from the rotation' }));
    const dialog = screen.getByRole('dialog', { name: 'Remove Pull from the rotation?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(titles()).toEqual(['Push', 'Pull', 'Push']);
  });

  it('removes after Remove is pressed', () => {
    render(<Host />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Pull, position 2, from the rotation' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
    expect(titles()).toEqual(['Push', 'Push']);
  });

  it('puts focus on the add field after a confirmed Remove', async () => {
    render(<Host />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Pull, position 2, from the rotation' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Add a session to the rotation' })),
    );
  });

  it('marks the entry that names no session of the plan', () => {
    render(<Host initial={['Push', 'Arms']} />);
    expect(screen.getByText('Position 2, not a session of this plan')).toBeTruthy();
    expect(screen.getByText('Position 1')).toBeTruthy();
  });

  it('adds the session chosen from the plan', () => {
    render(<Host />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Add a session to the rotation' }), {
      target: { value: 'Legs' },
    });
    expect(titles()).toEqual(['Push', 'Pull', 'Push', 'Legs']);
  });

  it('says so when the rotation is empty or names a missing session', () => {
    render(<Host initial={[]} />);
    expect(screen.getByText('The rotation is empty: add at least one session to it')).toBeTruthy();
    cleanup();
    render(<Host initial={['Arms']} />);
    expect(screen.getByText('The rotation names a session that does not exist')).toBeTruthy();
  });
});
