import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parse } from 'yaml';

it('uses the same Node version in Pages, mise and CI', () => {
  const version = readFileSync('.node-version', 'utf8').trim();
  const tools = readFileSync('.tool-versions', 'utf8').trim().split('\n');
  const ci = parse(readFileSync('.github/workflows/ci.yml', 'utf8'));
  expect(tools).toContain(`nodejs ${version}`);
  expect(ci.env.NODE_VERSION).toBe(version);
});
