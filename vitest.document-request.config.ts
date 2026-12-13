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
      'tests/unit/document-request-f-fetch-contract.test.ts',
      'tests/unit/document-download-contract.test.ts',
      'tests/unit/document-request-copy.test.ts',
      'tests/unit/documents-pdf.test.ts',
    ],
  },
});