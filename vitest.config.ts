/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    exclude: ['tests/release/**', 'node_modules', 'dist', '.astro'],
  },
});
