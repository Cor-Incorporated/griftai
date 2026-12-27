import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { griftCli } from '../../src/config/site';

const storiesDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../src/content/stories'
);

// v1.1.1 から正式版。版を指定しないインストールで掲載中の版が入るので、どこにも ==版 や pipx を書かない。
describe('install commands in the stories', () => {
  it('use the same unpinned uv command as the site', () => {
    const mismatched: string[] = [];
    for (const file of readdirSync(storiesDir).filter((name) => name.endsWith('.md'))) {
      const body = readFileSync(path.join(storiesDir, file), 'utf8');
      for (const line of body.split('\n')) {
        if (/install\s+grift-cli/.test(line) && line.trim() !== griftCli.installCommand) {
          mismatched.push(`${file}: ${line.trim()}`);
        }
      }
    }
    expect(
      mismatched,
      `Expected every install line to be "${griftCli.installCommand}", found: ${mismatched.join(' | ')}`
    ).toEqual([]);
  });
});

describe('Grift CLI release information', () => {
  const { version, installCommand, tryCommand, releaseNote, stage } = griftCli;

  it('shows a stable version', () => {
    expect(version, `Expected a stable version, found ${version}`).toMatch(/^\d+\.\d+\.\d+$/);
    expect(stage, `Expected stage "stable", found "${stage}"`).toBe('stable');
  });

  it('does not pin the install command, so PyPI gives the displayed stable version', () => {
    for (const command of [installCommand, tryCommand]) {
      expect(command, `Expected no version pin, found "${command}"`).not.toContain('==');
    }
  });

  it('names the displayed version in the release note', () => {
    expect(
      releaseNote,
      `Expected ${version} in the release note, found "${releaseNote}"`
    ).toContain(version);
  });
});
