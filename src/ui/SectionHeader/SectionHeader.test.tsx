import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { render, screen, cleanup } from '@testing-library/react';
import { describe, expect, it, afterEach } from 'vitest';
import { SectionHeader } from './SectionHeader';

afterEach(cleanup);

const wrap = (ui: React.ReactElement) => render(<FluentProvider theme={webLightTheme}>{ui}</FluentProvider>);

describe('SectionHeader', () => {
  it('is a level 2 heading by default', () => {
    wrap(<SectionHeader>Training</SectionHeader>);
    expect(screen.getByRole('heading', { name: 'Training', level: 2 })).toBeTruthy();
  });

  it('takes its level from the prop', () => {
    wrap(<SectionHeader level={4}>Details</SectionHeader>);
    expect(screen.getByRole('heading', { name: 'Details', level: 4 })).toBeTruthy();
  });
});
