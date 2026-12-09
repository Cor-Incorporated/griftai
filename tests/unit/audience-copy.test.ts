import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// 宣言（ADR-0005 の改訂 2026-12-09）と表示（ページ・メニュー・llms.txt・README）を結ぶ試験。
// 対象の説明には「内製化を進める企業の推進担当」を出し、テスト導入（PoC）の受付先には出さない。
// 片方だけを変えると、両側の値を挙げて落ちる。

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
const count = (text: string, needle: string) => text.split(needle).length - 1;

const PHRASE = '内製化を進める企業の推進担当';

// 対象を説明する場所と、この語が出る回数の下限
const AUDIENCE_PLACES: Array<{ file: string; min: number; needle?: string; why: string }> = [
  {
    file: 'src/pages/index.astro',
    min: 3,
    why: '読み手の文・「使う人ごとに」の札・「誰のためか」',
  },
  { file: 'src/pages/faq.astro', min: 1, why: '「誰のためのツールですか？」' },
  { file: 'src/pages/llms.txt.ts', min: 1, why: '「対象」の行' },
  {
    file: 'src/config/navigation.ts',
    min: 1,
    needle: '内製化の推進担当',
    why: 'メニューの名前（短い形）',
  },
  { file: 'README.md', min: 1, why: '概要' },
  { file: 'docs/adr/ADR-0005-grift-cli-pivot.md', min: 1, why: '改訂（2026-12-09）' },
];

// テスト導入（PoC）の受付先を並べる場所。受付先は広げていないので、この語は出さない
const POC_PLACES = [
  'src/pages/contact.astro',
  'src/pages/pricing.astro',
  'src/components/layout/Footer.astro',
  'src/pages/privacy.astro',
  'src/pages/terms.astro',
];

describe('対象の説明（内製化を進める企業の推進担当）', () => {
  for (const { file, min, needle = PHRASE, why } of AUDIENCE_PLACES) {
    it(`${file} に「${needle}」が ${min} か所以上ある（${why}）`, () => {
      const found = count(read(file), needle);
      expect(found, `${file}: 期待 ${min} 以上、実際 ${found}（${why}）`).toBeGreaterThanOrEqual(
        min
      );
    });
  }

  it('AGENTS.md と CLAUDE.md が、ADR-0005 の改訂（2026-12-09）を指している', () => {
    for (const file of ['AGENTS.md', 'CLAUDE.md']) {
      expect(read(file), file).toContain('ADR-0005 revision 2026-12-09');
    }
  });

  it('ADR-0005 の改訂が、加えない場所（PoC の受付先・最初の文・検索の説明文）を書いている', () => {
    const adr = read('docs/adr/ADR-0005-grift-cli-pivot.md');
    const section = adr.slice(adr.indexOf('### 改訂（2026-12-09）'));
    for (const text of ['テスト導入（PoC）の受付先', 'トップの最初の文', '検索の説明文']) {
      expect(section, `ADR-0005 の改訂（2026-12-09）に「${text}」が無い`).toContain(text);
    }
  });

  for (const file of POC_PLACES) {
    it(`${file} には「${PHRASE}」を出さない（テスト導入（PoC）の受付先は広げていない）`, () => {
      let text = '';
      try {
        text = read(file);
      } catch {
        return;
      }
      expect(
        count(text, PHRASE),
        `${file}: テスト導入（PoC）の受付先に「${PHRASE}」が入っている`
      ).toBe(0);
    });
  }

  it('トップの最初の文（hero）と検索の説明文（site.ts の description）には出さない', () => {
    const index = read('src/pages/index.astro');
    const hero = index.slice(index.indexOf('id="hero"'), index.indexOf('id="hero"') + 3000);
    expect(count(hero, PHRASE), 'hero に入っている').toBe(0);
    expect(count(read('src/config/site.ts'), PHRASE), 'site.ts の description に入っている').toBe(
      0
    );
  });
});
