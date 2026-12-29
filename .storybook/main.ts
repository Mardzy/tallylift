import type { StorybookConfig } from '@storybook/react-vite';

// Stories sit next to the component they document. vite.config.ts is reused as is.
const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)', '../src/**/*.mdx'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-vitest', '@storybook/addon-mcp'],
  framework: '@storybook/react-vite',
  core: { disableTelemetry: true },
};

export default config;
