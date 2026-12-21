import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  appName: 'salary-rank',
  permissions: [],
  navigationBar: {
    withBackButton: true,
    withHomeButton: true,
    withTitle: true,
    theme: 'light',
  },
  webView: {
    pullToRefreshEnabled: false,
    bounces: false,
    overScrollMode: 'never',
  },
  webBundleDir: 'dist',
});
