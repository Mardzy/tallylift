// Proves the DOM test setup works: React Testing Library renders Fluent components and runs hooks in happy-dom.
// Hook and component tests live next to their code in src/ (see test/README.md).
import { Button, FluentProvider, webLightTheme } from '@fluentui/react-components';
import { act, render, renderHook, screen } from '@testing-library/react';
import * as React from 'react';
import { describe, expect, it } from 'vitest';

describe('DOM test setup', () => {
  it('renders a Fluent component', () => {
    render(
      <FluentProvider theme={webLightTheme}>
        <Button>Save</Button>
      </FluentProvider>,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy();
  });

  it('runs a hook', () => {
    const { result } = renderHook(() => React.useReducer((n: number) => n + 1, 0));
    act(() => result.current[1]());
    expect(result.current[0]).toBe(1);
  });
});
