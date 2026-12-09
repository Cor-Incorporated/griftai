import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { griftCli } from '../../src/config/site';

const storiesDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../src/content/stories'
);

describe('install commands in the stories', () => {
  it('pin the displayed version, like the install command on the site', () => {
    const unpinned: string[] = [];
    for (const file of readdirSync(storiesDir).filter((name) => name.endsWith('.md'))) {
      const body = readFileSync(path.join(storiesDir, file), 'utf8');
      for (const line of body.split('\n')) {
        if (/install\s+grift-cli/.test(line) && !line.includes(`grift-cli==${griftCli.version}`)) {
          unpinned.push(`${file}: ${line.trim()}`);
        }
      }
    }
    expect(
      unpinned,
      `Expected every install line to pin grift-cli==${griftCli.version}, found: ${unpinned.join(' | ')}`
    ).toEqual([]);
  });
});

describe('Grift CLI release information', () => {
  const { version, stableVersion, installCommand, alphaNote, stage } = griftCli;

  it('pins the install command when the displayed version is a pre-release', () => {
    if (/[a-z]/i.test(version)) {
      expect(installCommand, `Expected a pin of ==${version}, found "${installCommand}"`).toContain(
        `==${version}`
      );
    }
  });

  it('names the displayed and stable versions in the alpha note', () => {
    for (const releaseVersion of [version, stableVersion]) {
      expect(
        alphaNote,
        `Expected ${releaseVersion} in the alpha note, found "${alphaNote}"`
      ).toContain(releaseVersion);
    }
  });

  it('keeps the stable version distinct from the displayed version', () => {
    expect(
      stableVersion,
      `Expected a stable version different from ${version}, found ${stableVersion}`
    ).not.toBe(version);
  });

  it('records the alpha stage', () => {
    expect(stage, `Expected stage "alpha", found "${stage}"`).toBe('alpha');
  });
});
