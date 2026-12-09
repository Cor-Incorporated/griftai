import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// 宣言（ADR-0005 の改訂 2026-12-09）と表示（ページ・メニュー・llms.txt・README）を結ぶ試験。
// 対象の説明には「内製化を進める企業の推進担当」を、決めた回数だけ出し、テスト導入（PoC）の受付先や
// 最初の文・検索の説明文には出さない。片方だけを変えると、両側の値を挙げて落ちる。

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
const count = (text: string, needle: string) => text.split(needle).length - 1;
const linesWith = (text: string, needle: string) =>
  text.split('\n').filter((line) => line.includes(needle));

const PHRASE = '内製化を進める企業の推進担当';
// メニューだけの短い形（正式な名前から「を進める企業」を落とす。ADR-0005 の「表示の都合の短縮」が決めている）。ほかの場所には出さない
const SHORT_PHRASE = '内製化の推進担当';
const MENU_LABEL = '自社開発企業の採用担当・内製化の推進担当の方へ';

// 対象を説明する場所。この語が出る回数（ちょうど）と、ADR の改訂がその場所に触れている語
const AUDIENCE_PLACES: Array<{ file: string; times: number; adr: string; why: string }> = [
  {
    file: 'src/pages/index.astro',
    times: 4,
    adr: 'トップ',
    why: '読み手の文・「使う人ごとに」の札・「誰のためか」・「誰のためか」の塊にする語の指定',
  },
  { file: 'src/pages/faq.astro', times: 1, adr: 'FAQ', why: '「誰のためのツールですか？」' },
  { file: 'src/pages/llms.txt.ts', times: 1, adr: 'llms.txt', why: '「対象」の行' },
  { file: 'README.md', times: 1, adr: 'README', why: '概要' },
  // 対象を書き写した索引とコメント。ADR の「加える場所」に、ファイルの名前で挙げている
  { file: 'docs/adr/README.md', times: 1, adr: 'docs/adr/README.md', why: 'ADR の一覧' },
  { file: 'src/config/tep.ts', times: 1, adr: 'src/config/tep.ts', why: 'TEP の読み手のコメント' },
  {
    file: 'src/pages/tep.astro',
    times: 1,
    adr: 'src/pages/tep.astro',
    why: 'TEP の読み手のコメント',
  },
];

// テスト導入（PoC）の受付先を並べる場所。受付先は広げていないので、この語は出さない
const POC_PLACES = [
  'src/pages/contact.astro',
  'src/pages/pricing.astro',
  'src/components/layout/Footer.astro',
  'src/pages/privacy.astro',
  'src/pages/terms.astro',
];

const ADR = 'docs/adr/ADR-0005-grift-cli-pivot.md';
const REVISION_HEADING = '### 改訂（2026-12-09）';
const DISPLAY_HEADING = '### 表示の都合の短縮（保守の判断・2026-12-09）';

// 節の本文: 見出しから、次の見出し（### か ##）の前まで
const sectionOf = (heading: string) => {
  const adr = read(ADR);
  expect(count(adr, heading), `ADR-0005 に「${heading}」がちょうど 1 つ無い`).toBe(1);
  const rest = adr.slice(adr.indexOf(heading) + heading.length);
  const next = rest.search(/\n#{2,3} /);
  return next === -1 ? rest : rest.slice(0, next);
};

// 代表の判断で改めた節（対象の説明に加える・加えない場所）
const adrSection = () => sectionOf(REVISION_HEADING);
// 書き手（保守）が表示の都合で決めた節。代表の判断の節の外に置く
const displaySection = () => sectionOf(DISPLAY_HEADING);

describe('対象の説明（内製化を進める企業の推進担当）', () => {
  for (const { file, times, why } of AUDIENCE_PLACES) {
    it(`${file} に「${PHRASE}」がちょうど ${times} か所ある（${why}）`, () => {
      const found = count(read(file), PHRASE);
      expect(found, `${file}: 期待 ${times}、実際 ${found}（${why}）`).toBe(times);
    });
  }

  it('ADR-0005 の改訂（2026-12-09）が、語を出す場所のすべてに触れている', () => {
    const section = adrSection();
    expect(section, 'ADR-0005 に改訂（2026-12-09）が無い').toContain(PHRASE);
    for (const { adr, file } of AUDIENCE_PLACES) {
      expect(section, `ADR-0005 の改訂に「${adr}」が無い（${file} に語がある）`).toContain(adr);
    }
  });

  it('ADR-0005 の改訂が、加えない場所（PoC の受付先・最初の文・検索の説明文）を書いている', () => {
    const section = adrSection();
    for (const text of ['テスト導入（PoC）の受付先', 'トップの最初の文', '検索の説明文']) {
      expect(section, `ADR-0005 の改訂（2026-12-09）に「${text}」が無い`).toContain(text);
    }
  });

  it('ADR-0005 の改訂が、「加える場所」と「加えない場所」を 1 つずつの箇条で、向きを違えずに書いている', () => {
    const lines = adrSection()
      .split('\n')
      .filter((line) => line.startsWith('- '));
    const add = lines.filter((line) => line.startsWith('- 加える場所は'));
    const notAdd = lines.filter((line) => line.startsWith('- 加えない場所は'));
    expect(add, '「- 加える場所は」の箇条がちょうど 1 つ無い').toHaveLength(1);
    expect(notAdd, '「- 加えない場所は」の箇条がちょうど 1 つ無い').toHaveLength(1);
    for (const { adr } of AUDIENCE_PLACES) {
      expect(add[0], `「加える場所」に「${adr}」が無い`).toContain(adr);
      // 「トップの最初の文」は加えない場所の名前なので、「トップ」だけは両方に出てよい
      if (adr !== 'トップ')
        expect(notAdd[0], `「加えない場所」に「${adr}」がある`).not.toContain(adr);
    }
    for (const text of ['テスト導入（PoC）の受付先', 'トップの最初の文', '検索の説明文']) {
      expect(notAdd[0], `「加えない場所」に「${text}」が無い`).toContain(text);
      expect(add[0], `「加える場所」に「${text}」がある`).not.toContain(text);
    }
  });

  it('ADR-0005 の改訂に、社内の進み具合（確認待ち・判断待ち）を書かない（公開の repository）', () => {
    const section = adrSection();
    for (const text of ['弁護士', '判断待ち', '確認待ち']) {
      expect(section, `ADR-0005 の改訂に「${text}」がある`).not.toContain(text);
    }
  });

  it('AGENTS.md と CLAUDE.md が、ADR-0005 の改訂（2026-12-09）を指している', () => {
    for (const file of ['AGENTS.md', 'CLAUDE.md']) {
      expect(read(file), file).toContain('ADR-0005 revision 2026-12-09');
    }
  });

  for (const file of POC_PLACES) {
    it(`${file} には「${PHRASE}」も短い形も出さない（テスト導入（PoC）の受付先は広げていない）`, () => {
      const text = read(file);
      expect(count(text, PHRASE), `${file}: 受付先に「${PHRASE}」が入っている`).toBe(0);
      expect(count(text, SHORT_PHRASE), `${file}: 受付先に「${SHORT_PHRASE}」が入っている`).toBe(0);
    });
  }

  it('メニューの名前だけが短い形で、navigation.ts と ADR-0005 の「表示の都合の短縮」が同じ', () => {
    const nav = read('src/config/navigation.ts');
    expect(count(nav, `label: '${MENU_LABEL}'`), 'navigation.ts のメニューの名前').toBe(1);
    expect(count(nav, PHRASE), 'メニューに正式な名前が入っている').toBe(0);
    const display = displaySection();
    expect(display, `「表示の都合の短縮」に、短い形「${MENU_LABEL}」が無い`).toContain(MENU_LABEL);
    for (const text of [
      '「を進める企業」を落とすだけ',
      '意味と対象は変えない',
      '対象の説明には使わない',
    ]) {
      expect(display, `「表示の都合の短縮」に「${text}」が無い`).toContain(text);
    }
    for (const { file } of AUDIENCE_PLACES) {
      expect(count(read(file), SHORT_PHRASE), `${file} に短い形がある`).toBe(0);
    }
  });

  it('メニューの短い形の決めは、代表の判断で改めた節の外にある（書き手の決めが代表の判断に読めない）', () => {
    const revision = adrSection();
    expect(revision, '代表の判断の節に短い形がある').not.toContain(MENU_LABEL);
    expect(revision, '代表の判断の節に短い形の語がある').not.toContain(SHORT_PHRASE);
    const display = displaySection();
    expect(display, '書き手の決めの節に「代表の判断で改めた」がある').not.toContain(
      '代表の判断で改めた'
    );
    expect(DISPLAY_HEADING, '見出しに「保守の判断」が無い').toContain('保守の判断');
    expect(
      read(ADR).indexOf(DISPLAY_HEADING),
      '「表示の都合の短縮」が、改訂の節の後ろに置かれていない'
    ).toBeGreaterThan(read(ADR).indexOf(REVISION_HEADING));
  });

  it('料金の行・カードの「次の一歩」・検索の説明文・最初の文には、語を出さない', () => {
    const llms = read('src/pages/llms.txt.ts');
    for (const line of linesWith(llms, PHRASE)) {
      expect(line.startsWith('- 対象:'), `llms.txt の「対象」以外の行に語がある: ${line}`).toBe(
        true
      );
    }
    const index = read('src/pages/index.astro');
    for (const marker of ['description=', 'next:']) {
      for (const line of linesWith(index, marker)) {
        expect(line, `index.astro の ${marker} の行に語がある`).not.toContain(PHRASE);
      }
    }
    const hero = index.slice(index.indexOf('id="hero"'), index.indexOf('id="hero"') + 3000);
    expect(count(hero, PHRASE), 'hero に入っている').toBe(0);
    expect(count(read('src/config/site.ts'), PHRASE), 'site.ts の description に入っている').toBe(
      0
    );
  });
});
