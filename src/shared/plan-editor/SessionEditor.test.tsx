import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import * as React from 'react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { PlanSession } from '../../../lib/templates';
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
function Host({ initial = start }: { initial?: PlanSession }) {
  const [session, setSession] = React.useState(initial);
  return (
    <FluentProvider theme={webLightTheme}>
      <SessionEditor session={session} onChange={setSession} exerciseOptions={['Fly', 'Squat']} />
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

  it('adds the exercise chosen from the list', () => {
    render(<Host />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Add an exercise' }), { target: { value: 'Fly' } });
    expect(screen.getByRole('button', { name: 'Remove Fly' })).toBeTruthy();
  });

  it('raises sets with the stepper', () => {
    render(<Host />);
    fireEvent.click(screen.getAllByRole('button', { name: 'More sets of Dips' })[0]!);
    expect(screen.getAllByRole('spinbutton', { name: 'Sets' })[1]).toHaveProperty('value', '4');
  });

  it('tells off reps that are not 8 or 8-12', () => {
    render(<Host />);
    fireEvent.change(screen.getAllByRole('textbox', { name: 'Reps' })[0]!, { target: { value: 'lots' } });
    expect(screen.getByText('Reps like 8 or 8-12')).toBeTruthy();
  });

  it('shows the plan problems as text', () => {
    render(<Host initial={{ ...start, name: '', slots: [] }} />);
    expect(screen.getByText('Every session needs a name')).toBeTruthy();
    expect(screen.getByText('A session has no exercises yet')).toBeTruthy();
  });
});
