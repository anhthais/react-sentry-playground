import { defineConfig } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';
import { sentryWebpackPlugin } from '@sentry/webpack-plugin';

export default defineConfig({
  plugins: [pluginReact()],
  source: {
    entry: { index: './src/main.tsx' },
  },
  resolve: {
    alias: { '@': './src' },
  },
  html: {
    title: 'Sentry Learning — React 19',
    meta: {
      viewport: 'width=device-width, initial-scale=1, maximum-scale=1',
      description: 'Production-grade Sentry integration demo built with React 19, Rsbuild, Shadcn UI, and Zustand.',
    },
  },
  output: {
    sourceMap: {
      js: process.env['NODE_ENV'] === 'production' ? 'hidden-source-map' : 'cheap-module-source-map',
      css: false,
    },
  },

  // It automatically:
  //   1. Creates a Sentry release tied to process.env.SENTRY_RELEASE
  //   2. Uploads all generated .map files to Sentry
  //   3. Deletes .map files from the dist folder after upload (security)
  // Only active when SENTRY_AUTH_TOKEN is set (i.e., CI / production builds).
  tools: {
    rspack: (config, { isProd }) => {
      if (isProd && process.env['SENTRY_AUTH_TOKEN']) {
        config.plugins ??= [];
        config.plugins.push(
          sentryWebpackPlugin({
            org: process.env['SENTRY_ORG'],
            project: process.env['SENTRY_PROJECT'],
            authToken: process.env['SENTRY_AUTH_TOKEN'],
            release: {
              name: process.env['npm_package_version'],
              setCommits: { auto: true },
            },
            sourcemaps: {
              filesToDeleteAfterUpload: ['./dist/**/*.map'],
            },
            silent: true,
          }),
        );
      }
      return config;
    },
  },
});
