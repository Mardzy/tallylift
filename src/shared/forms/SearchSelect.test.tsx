import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SearchSelect } from './SearchSelect';

afterEach(cleanup);
const options = Array.from({ length: 80 }, (_, i) => ({
  value: `id${i}`,
  label: i === 70 ? 'Zottman Curl' : `Exercise ${i}`,
}));

describe('SearchSelect', () => {
  it('lists the first matches, narrows as you type and reports the chosen value', async () => {
    const onSelect = vi.fn();
    render(
      <FluentProvider theme={webLightTheme}>
        <SearchSelect options={options} value="" onSelect={onSelect} placeholder="Search" />
      </FluentProvider>,
    );
    const box = screen.getByPlaceholderText('Search');
    fireEvent.click(box);
    expect((await screen.findAllByRole('option')).length).toBeLessThanOrEqual(51);
    expect(screen.queryByRole('option', { name: 'Zottman Curl' })).toBeNull();
    fireEvent.change(box, { target: { value: 'zott' } });
    fireEvent.click(await screen.findByRole('option', { name: 'Zottman Curl' }));
    expect(onSelect).toHaveBeenCalledWith('id70');
  });
});
