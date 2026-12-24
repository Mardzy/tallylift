import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import * as React from 'react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { PlanSession } from '../../../lib/templates';
import type { Units } from '../../../lib/units';
import { stubNoAnimation } from '../../ui/noAnimation';
import { SessionEditor } from './SessionEditor';

beforeAll(stubNoAnimation);
afterEach(cleanup);

const start: PlanSession = {
  name: 'Push',
  description: '',
  slots: [
    { exercise: 'Bench Press', sets: 3, reps: [5, 8], kg: 60 },
    { exercise: 'Dips', sets: 3, reps: [8, 12], kg: 0 },
  ],
};

/** The caller's side: it holds the session and saves each change. */
function Host({
  initial = start,
  mirrored = false,
  weightUnits,
}: {
  initial?: PlanSession;
  mirrored?: boolean;
  weightUnits?: Units;
}) {
  const [session, setSession] = React.useState(initial);
  return (
    <FluentProvider theme={webLightTheme}>
      <SessionEditor
        session={session}
        onChange={setSession}
        exerciseOptions={['Fly', 'Squat']}
        mirrored={mirrored}
        {...(weightUnits && { weightUnits })}
      />
    </FluentProvider>
  );
}

const order = () => screen.getAllByRole('button', { name: /^Move .* up$/ }).map(b => b.getAttribute('aria-label'));

describe('SessionEditor', () => {
  it('names every move and remove button after its exercise', () => {
    render(<Host />);
    expect(screen.getByRole('button', { name: 'Move Dips up' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Move Bench Press down' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove Dips' })).toBeTruthy();
  });

  it('keeps the first up and the last down buttons off', () => {
    render(<Host />);
    expect((screen.getByRole('button', { name: 'Move Bench Press up' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Move Dips down' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('moves an exercise up', () => {
    render(<Host />);
    fireEvent.click(screen.getByRole('button', { name: 'Move Dips up' }));
    expect(order()).toEqual(['Move Dips up', 'Move Bench Press up']);
  });

  it('asks before removing, and Cancel keeps the exercise', () => {
    render(<Host />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Dips' }));
    const dialog = screen.getByRole('dialog', { name: 'Remove Dips?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('button', { name: 'Remove Dips' })).toBeTruthy();
  });

  it('removes after Remove is pressed', () => {
    render(<Host />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Dips' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
    expect(screen.queryByRole('button', { name: 'Remove Dips' })).toBeNull();
  });

  it('puts focus on the add field after a confirmed Remove, as the pressed button is gone', async () => {
    render(<Host />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Dips' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Add an exercise' })));
  });

  it('adds the exercise chosen from the list', async () => {
    render(<Host />);
    const box = screen.getByRole('combobox', { name: 'Add an exercise' });
    fireEvent.click(box);
    fireEvent.change(box, { target: { value: 'Fly' } });
    fireEvent.click(await screen.findByRole('option', { name: 'Fly' }));
    expect(screen.getByRole('button', { name: 'Remove Fly' })).toBeTruthy();
  });

  it('raises sets with the stepper', () => {
    render(<Host />);
    const dips = screen.getByRole('group', { name: 'Dips' });
    fireEvent.click(within(dips).getByRole('button', { name: 'More sets of Dips' }));
    expect(within(dips).getByRole('spinbutton', { name: 'Sets' })).toHaveProperty('value', '4');
  });

  it('tells off reps that are not 8 or 8-12', () => {
    render(<Host />);
    const bench = screen.getByRole('group', { name: 'Bench Press' });
    fireEvent.change(within(bench).getByRole('textbox', { name: 'Reps' }), { target: { value: 'lots' } });
    expect(within(bench).getByText('Reps like 8 or 8-12')).toBeTruthy();
  });

  it('keeps a bad reps entry with its own row when the row moves', () => {
    render(<Host />);
    const bench = screen.getByRole('group', { name: 'Bench Press' });
    fireEvent.change(within(bench).getByRole('textbox', { name: 'Reps' }), { target: { value: 'lots' } });
    fireEvent.click(screen.getByRole('button', { name: 'Move Bench Press down' }));
    const moved = screen.getByRole('group', { name: 'Bench Press' });
    expect(within(moved).getByRole('textbox', { name: 'Reps' })).toHaveProperty('value', 'lots');
    expect(within(moved).getByText('Reps like 8 or 8-12')).toBeTruthy();
    expect(within(screen.getByRole('group', { name: 'Dips' })).queryByText('Reps like 8 or 8-12')).toBeNull();
  });

  it('keeps focus on the moved row, so repeated moves work', () => {
    render(<Host />);
    const down = screen.getByRole('button', { name: 'Move Bench Press down' });
    down.focus();
    fireEvent.click(down);
    // The same button is still there, on its new row, and still holds focus: the last row has no Down.
    expect(order()).toEqual(['Move Dips up', 'Move Bench Press up']);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Move Bench Press up' }));
  });

  it('keeps the pressed button focused when it stays enabled', () => {
    render(
      <Host initial={{ ...start, slots: [...start.slots, { exercise: 'Fly', sets: 3, reps: [8, 12], kg: 5 }] }} />,
    );
    const down = screen.getByRole('button', { name: 'Move Bench Press down' });
    down.focus();
    fireEvent.click(down);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Move Bench Press down' }));
  });

  it('mirrors the row when left-handed', () => {
    render(<Host mirrored />);
    const group = screen.getByRole('group', { name: 'Dips' });
    expect(getComputedStyle(group.firstElementChild!).flexDirection).toBe('row-reverse');
    expect(getComputedStyle(group.children[1]!).flexDirection).toBe('row-reverse');
  });

  it('shows the plan problems as text', () => {
    render(<Host initial={{ ...start, name: '', slots: [] }} />);
    expect(screen.getByText('Every session needs a name')).toBeTruthy();
    expect(screen.getByText('A session has no exercises yet')).toBeTruthy();
  });

  it('shows no starting weight unless asked', () => {
    render(<Host />);
    expect(screen.queryByText(/Starts at about/)).toBeNull();
    expect(screen.queryByText('Bodyweight')).toBeNull();
  });

  it('shows each starting weight in the chosen units, and Bodyweight for none', () => {
    render(<Host weightUnits="metric" />);
    expect(within(screen.getByRole('group', { name: 'Bench Press' })).getByText('Starts at about 60 kg')).toBeTruthy();
    expect(within(screen.getByRole('group', { name: 'Dips' })).getByText('Bodyweight')).toBeTruthy();
    cleanup();
    render(<Host weightUnits="imperial" />);
    expect(screen.getByText('Starts at about 132.3 lb')).toBeTruthy();
  });
});
