import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useKeepDayFocus, type DayShown } from './useKeepDayFocus';

function Panel(day: DayShown) {
  const ref = useKeepDayFocus(day);
  return (
    <section ref={ref}>
      <button key={day.state} type="button">
        {day.state}
      </button>
    </section>
  );
}

const empty = { date: '2026-12-20', state: 'empty', session: null };

describe('useKeepDayFocus', () => {
  afterEach(cleanup);

  it('does not take focus when the logs arrive', () => {
    const view = render(<Panel {...empty} loading />);
    view.rerender(<Panel {...empty} state="done" session="Push A" />);
    expect(document.activeElement).toBe(document.body);
  });

  it('does not take focus when the screen opens or another day is picked', () => {
    const view = render(<Panel {...empty} />);
    view.rerender(<Panel {...empty} date="2026-12-21" />);
    expect(document.activeElement).toBe(document.body);
  });

  it("focuses the day's first button when the pressed one goes away (#927)", () => {
    const view = render(<Panel {...empty} />);
    view.getByRole('button').focus();
    view.rerender(<Panel {...empty} state="planned" session="Push A" />);
    expect(document.activeElement).toBe(view.getByRole('button', { name: 'planned' }));
  });
});
