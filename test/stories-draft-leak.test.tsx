import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { composeStories } from '@storybook/react-vite';
import { afterEach, describe, expect, it } from 'vitest';
import * as FirstRun from '../src/features/first-run/FirstRun.stories';
import * as Splits from '../src/features/splits/Splits.stories';

const builder = composeStories(FirstRun);
const splits = composeStories(Splits);

describe('screen stories do not leak the builder draft', () => {
  afterEach(cleanup);

  it('shows no "Continue setting up" banner on Splits after a builder story', async () => {
    render(<builder.BuilderCheck />);
    cleanup();
    render(<splits.SplitList />);
    await screen.findByRole('link', { name: /^Pull A/ }, { timeout: 4000 });
    expect(screen.queryByText(/Continue setting up/)).toBeNull();
  });
});
