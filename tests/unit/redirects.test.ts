import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { griftCliDeck } from '../../src/config/documents';

// Cloudflare Pages の _redirects は astro preview では効かないため、ルールそのものを検査する。
const redirectsPath = fileURLToPath(new URL('../../public/_redirects', import.meta.url));

function parseRules(text: string) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const [from, to, status] = line.split(/\s+/);
      return { from, to, status };
    });
}

describe('public/_redirects', () => {
  const rules = parseRules(readFileSync(redirectsPath, 'utf-8'));

  it.each(['/team-beta', '/team-beta/', '/estimate-audit', '/estimate-audit/'])(
    'permanently redirects the withdrawn page %s to the top page',
    (from) => {
      expect(rules).toContainEqual({ from, to: '/', status: '301' });
    }
  );

  it('temporarily redirects the deck PDF to the approved public PDF on cor-jp.com', () => {
    // 2026-12-14 承認の PDF。公開は cor-jp.com 側（Firebase Hosting・cor-grift-host）のデプロイが
    // 人間ゲートで、この転送は 302（一時）のままにする。
    expect(rules).toContainEqual({
      from: griftCliDeck.href,
      to: 'https://cor-jp.com/assets/grift-cli-overview.pdf',
      status: '302',
    });
  });
});
