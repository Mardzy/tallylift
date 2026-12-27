import { Button, FluentProvider, webLightTheme } from '@fluentui/react-components';
import { render, screen, cleanup } from '@testing-library/react';
import { describe, expect, it, afterEach, vi } from 'vitest';
import { TitleBar, type TitleBarProps } from './TitleBar';
import { TitleBarBackStep } from './backStepContext';
import { TitleBarGlobalAction } from './titleBarContext';

afterEach(cleanup);

const bar = (props: TitleBarProps) =>
  render(
    <FluentProvider theme={webLightTheme}>
      <TitleBar {...props} />
    </FluentProvider>,
  );

describe('TitleBar', () => {
  it('has one h1, the title', () => {
    bar({ title: 'Train' });
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Train' })).toBeTruthy();
  });

  it('has no Back link without a parent', () => {
    bar({ title: 'Train' });
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('shows Back as a link named by its label', () => {
    bar({ title: 'Splits', backHref: '#/more', backLabel: 'Back to More' });
    expect(screen.getByRole('link', { name: 'Back to More' }).getAttribute('data-href')).toBe('#/more');
  });

  it('shows up to two actions', () => {
    bar({ title: 'Splits', actions: [<Button key="a">Add</Button>, <Button key="b">Sort</Button>] });
    expect(screen.getByRole('button', { name: 'Add' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sort' })).toBeTruthy();
  });

  it('puts the app-wide action after its own, and only beside the page h1', () => {
    const both = (level: 'h1' | 'h2') =>
      render(
        <TitleBarGlobalAction action={<Button>Coach</Button>}>
          <TitleBar title={level} level={level} actions={[<Button key="a">Add</Button>]} />
        </TitleBarGlobalAction>,
      );
    both('h1');
    expect(screen.getAllByRole('button').map(b => b.textContent)).toEqual(['Add', 'Coach']);
    cleanup();
    both('h2');
    expect(screen.queryByRole('button', { name: 'Coach' })).toBeNull();
  });

  it('compact and mirrored change the look but keep the h1', () => {
    const plain = bar({ title: 'A' }).container.querySelector('h1')!.getAttribute('class');
    const compact = bar({ title: 'A', compact: true, mirrored: true }).container.querySelector('h1');
    expect(compact!.getAttribute('class')).not.toBe(plain);
  });

  it('is an h2 when told another bar holds the h1', () => {
    const { container } = bar({ title: 'A', level: 'h2' });
    expect(container.querySelector('h1')).toBeNull();
    expect(container.querySelector('h2')?.textContent).toBe('A');
  });

  it('leaves Back to the app when it can step back, and follows the link otherwise (#937)', () => {
    for (const [stepped, hash] of [
      [true, '#/about'],
      [false, '#/more'],
    ] as const) {
      location.hash = '#/about';
      const step = vi.fn(() => stepped);
      render(
        <TitleBarBackStep step={step}>
          <TitleBar title="About" backHref="#/more" backLabel="Back" />
        </TitleBarBackStep>,
      );
      screen.getByRole('link', { name: 'Back' }).click();
      expect(step).toHaveBeenCalledWith('#/more');
      expect(location.hash).toBe(hash);
      cleanup();
    }
  });
});
