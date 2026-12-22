import { FluentProvider } from '@fluentui/react-components';
import type { Decorator, Preview } from '@storybook/react-vite';
import { useEffect } from 'react';
// Same fonts as the app (src/main.tsx), so text looks the same here, offline and in screenshot tests.
import '@fontsource/barlow/400.css';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import { SIZES } from '../e2e/visual/sizes';
import { setSettings } from '../src/shared/settings';
import { sessionTheme } from '../src/theme';

/** Storybook's viewports are the visual tests' sizes: one list, imported, never copied. */
const viewports = Object.fromEntries(
  Object.entries(SIZES).map(([name, { width, height }]) => [
    name,
    { name, styles: { width: `${width}px`, height: `${height}px` }, type: 'other' as const },
  ]),
);

/** Wraps every story like the app does: the Fluent theme, plus the theme and hand settings the app mirrors on <html>. */
const withApp: Decorator = (Story, context) => {
  const dark = context.globals['theme'] === 'dark';
  const leftHanded = context.globals['leftHanded'] === 'true';
  useEffect(() => setSettings({ theme: dark ? 'dark' : 'light', leftHanded }), [dark, leftHanded]);
  return (
    <FluentProvider theme={sessionTheme(undefined, dark)}>
      <Story />
    </FluentProvider>
  );
};

const preview: Preview = {
  // `visual`: every story is screenshotted by e2e/visual/stories.visual.ts; a story opts out with tags: ['!visual'].
  tags: ['autodocs', 'visual'],
  decorators: [withApp],
  initialGlobals: { theme: 'light', leftHanded: 'false' },
  globalTypes: {
    theme: {
      description: 'Colour theme',
      toolbar: {
        title: 'Theme',
        icon: 'circlehollow',
        dynamicTitle: true,
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
      },
    },
    leftHanded: {
      description: 'Left-handed mode',
      toolbar: {
        title: 'Hand',
        icon: 'transfer',
        dynamicTitle: true,
        items: [
          { value: 'false', title: 'Right-handed' },
          { value: 'true', title: 'Left-handed' },
        ],
      },
    },
  },
  parameters: { viewport: { options: viewports }, layout: 'padded' },
};

export default preview;
