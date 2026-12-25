import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Button } from '../Button';
import { ActionRow } from './ActionRow';

afterEach(cleanup);

const wrap = (ui: React.ReactElement) => render(<FluentProvider theme={webLightTheme}>{ui}</FluentProvider>);

describe('ActionRow', () => {
  it('shows the secondary buttons, then the primary', () => {
    wrap(<ActionRow secondary={<Button>Cancel</Button>} primary={<Button appearance="primary">Save</Button>} />);
    const names = screen.getAllByRole('button').map(b => b.textContent);
    expect(names).toEqual(['Cancel', 'Save']);
  });

  it('with secondaryAfter reads the primary, then the secondary', () => {
    wrap(<ActionRow secondaryAfter primary={<Button>Pause</Button>} secondary={<Button>End</Button>} />);
    expect(screen.getAllByRole('button').map(b => b.textContent)).toEqual(['Pause', 'End']);
  });

  it('works with a primary alone', () => {
    wrap(<ActionRow primary={<Button>Done</Button>} />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('mirrored and sticky change the look and keep the caller className', () => {
    const rowOf = () => screen.getByRole('button').parentElement!.className;
    wrap(<ActionRow primary={<Button>A</Button>} />);
    const plain = rowOf();
    cleanup();
    wrap(<ActionRow primary={<Button>A</Button>} mirrored sticky className="extra" />);
    const other = rowOf();
    expect(other).not.toBe(plain);
    expect(other).toContain('extra');
  });

  it('keeps the primary first in reading order when mirrored, whatever the row draws', () => {
    wrap(<ActionRow secondaryAfter mirrored primary={<Button>Pause</Button>} secondary={<Button>End</Button>} />);
    expect(screen.getAllByRole('button').map(b => b.textContent)).toEqual(['Pause', 'End']);
    const plain = screen.getAllByRole('button')[0]!.parentElement!.className;
    cleanup();
    wrap(<ActionRow secondaryAfter primary={<Button>Pause</Button>} secondary={<Button>End</Button>} />);
    expect(screen.getAllByRole('button')[0]!.parentElement!.className).not.toBe(plain);
  });
});
