import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'kriptolab',
    compatibilityDate: '2026-12-07',
    workersDev: true,
    observability: {
      enabled: true,
      logs: {
        enabled: true,
      },
      traces: {
        enabled: true,
      },
    },
    assets: {
      htmlHandling: 'auto-trailing-slash',
      notFoundHandling: 'single-page-application',
    },
  },
});
