import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { render, screen, cleanup } from '@testing-library/react';
import { describe, expect, it, afterEach } from 'vitest';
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
  it('with an href is a link named by its title, with a chevron', () => {
    const { container } = row({ title: 'Splits', secondary: 'Your rotation', href: '#/splits' });
    const link = screen.getByRole('link', { name: 'Splits' });
    expect(link.getAttribute('href')).toBe('#/splits');
    expect(link.getAttribute('aria-describedby')).not.toBeNull();
    expect(container.querySelector('svg')).not.toBeNull();
  });

  it('marks the open row with aria-current', () => {
    row({ title: 'Dec. 8', href: '#/history/2026-12-08', current: true });
    expect(screen.getByRole('link', { name: 'Dec. 8' }).getAttribute('aria-current')).toBe('page');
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
});
