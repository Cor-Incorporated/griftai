import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  test: {
    environment: 'node',
    include: [
      'tests/unit/document-request-intake.test.ts',
      'tests/unit/document-request-notify.test.ts',
      'tests/unit/document-request-cron-smoke.test.ts',
      'tests/unit/document-request-persistence.test.ts',
      'tests/unit/document-request-form-pdf.test.ts',
      'tests/unit/document-request-delivery-semantics.test.ts',
      'tests/unit/document-request-notify-e2e.mock.test.ts',
      'tests/unit/document-request-pdf-delivery-config.test.ts',
      'tests/unit/document-request-idempotent-window.test.ts',
      'tests/unit/document-request-intake-without-notify.test.ts',
      'tests/unit/document-request-f-fetch-contract.test.ts',
      'tests/unit/document-download-contract.test.ts',
      'tests/unit/document-request-copy.test.ts',
      'tests/unit/document-request-internal-schedule-lane.test.ts',
      'tests/unit/documents-pdf.test.ts',
    ],
  },
});
