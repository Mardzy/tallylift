import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, expect, it, afterEach, vi } from 'vitest';
import { IconTile } from '../IconTile';
import { ListRow, type ListRowProps } from './ListRow';

afterEach(cleanup);

const row = (props: ListRowProps) =>
  render(
    <FluentProvider theme={webLightTheme}>
      <ul>
        <ListRow {...props} />
      </ul>
    </FluentProvider>,
  );

describe('ListRow', () => {
  it('names a row by its title, secondary text and trailing value, so the name holds all the visible text', () => {
    row({ title: 'Weight unit', secondary: 'Used everywhere', trailing: 'kg', href: '#/x' });
    expect(screen.getByRole('link', { name: /Weight unit.*Used everywhere.*kg/ })).toBeTruthy();
  });

  it('with an href is a link named by its title and secondary text, with a chevron', () => {
    const { container } = row({ title: 'Splits', secondary: 'Your rotation', href: '#/splits' });
    const link = screen.getByRole('link', { name: /Splits.*Your rotation/ });
    expect(link.getAttribute('href')).toBe('#/splits');
    expect(container.querySelector('svg')).not.toBeNull();
  });

  it('marks the open row with aria-current', () => {
    row({ title: 'Splits', href: '#/splits', current: true });
    expect(screen.getByRole('link', { name: 'Splits' }).getAttribute('aria-current')).toBe('page');
  });

  it('without an href is plain content with no link and no chevron', () => {
    const { container } = row({ title: 'Version', trailing: '1.2.0' });
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText('Version')).toBeTruthy();
    expect(screen.getByText('1.2.0')).toBeTruthy();
    expect(container.querySelector('svg')).toBeNull();
  });

  it('shows its secondary text and trailing value', () => {
    row({ title: 'Weight', secondary: 'Last week', trailing: '82 kg', href: '#/profile' });
    expect(screen.getByText('Last week')).toBeTruthy();
    expect(screen.getByText('82 kg')).toBeTruthy();
  });

  it('shows its tile before the title', () => {
    const { container } = row({
      title: 'Push A',
      tile: <IconTile color="blue">x</IconTile>,
    });
    const li = container.querySelector('li')!;
    expect(li.querySelector('[aria-hidden="true"]')).not.toBeNull();
    expect(li.textContent).toBe('xPush A');
  });

  it('mirrors with a class of its own', () => {
    const normal = row({ title: 'A' }).container.querySelector('li > div')!.getAttribute('class');
    const mirrored = row({ title: 'A', mirrored: true }).container.querySelector('li > div')!.getAttribute('class');
    expect(mirrored).not.toBe(normal);
  });

  it('with an onClick is a button named by its title and secondary text, with a chevron, that does its thing when pressed', () => {
    const onClick = vi.fn();
    const { container } = row({ title: 'Build my split', secondary: 'Set up your own', onClick });
    const button = screen.getByRole('button', { name: /Build my split.*Set up your own/ });
    expect(container.querySelector('svg')).not.toBeNull();
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('with onClick and disabled is a disabled button, still read out with its text, and no chevron', () => {
    const onClick = vi.fn();
    const { container } = row({ title: 'Import', secondary: 'Coming soon.', onClick, disabled: true });
    const button = screen.getByRole('button', { name: /Import.*Coming soon\./ });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('Coming soon.')).toBeTruthy();
    expect(container.querySelector('svg')).toBeNull();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});
