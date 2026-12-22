import { FluentProvider, tokens, webLightTheme } from '@fluentui/react-components';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TokenTable } from './TokenTable';

afterEach(cleanup);

const wrap = (ui: React.ReactElement) => render(<FluentProvider theme={webLightTheme}>{ui}</FluentProvider>);

const headings = { role: 'Role', token: 'Token', value: 'Value' };

describe('TokenTable', () => {
  it('names each token from its value, or from the name it is given', () => {
    wrap(
      <TokenTable
        label="Test"
        headings={headings}
        rows={[
          { role: 'Page', value: tokens.colorNeutralBackground2 },
          { role: 'Tap target', value: '48px', name: 'tapTarget' },
        ]}
      />,
    );
    expect(screen.getByRole('table', { name: 'Test' })).toBeTruthy();
    expect(screen.getByText('colorNeutralBackground2')).toBeTruthy();
    expect(screen.getByText('tapTarget')).toBeTruthy();
    expect(screen.getByText('Page')).toBeTruthy();
  });

  it('draws a swatch only when asked', () => {
    const rows = [{ role: 'Page', value: tokens.colorNeutralBackground2 }];
    const { container, rerender } = wrap(<TokenTable label="Test" headings={headings} rows={rows} swatch />);
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
    rerender(
      <FluentProvider theme={webLightTheme}>
        <TokenTable label="Test" headings={headings} rows={rows} />
      </FluentProvider>,
    );
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(0);
  });
});
