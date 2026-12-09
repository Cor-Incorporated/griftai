import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// 宣言（サイトの説明）と実体（CLI が実際に出す文）を結ぶ試験。
// トップの「出力の例」は、CLI が出す文をそのまま写している。写しの行の「確かめる問い:」と、
// それを説明する 2 か所の「面談で確かめる問い」は、CLI の出力の見出しと同じ語である。
// サイトだけが先に変えると、ページが実際の出力と食い違い、すぐ上の説明とも食い違う。
// 変えるときは、CLI の出力が変わった版に合わせて、3 か所を同じ変更で直す。
// この試験は、3 か所の語がそろっていることを見る。片方だけを変えると、両側の値を挙げて落ちる。

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
const count = (text: string, needle: string) => text.split(needle).length - 1;

const CLI_LABEL = '確かめる問い';
const SAMPLE_LINE = `${CLI_LABEL}: 手入れを続ける中で、優先して直したのはどんなことでしたか。`;
const DESCRIPTION = `面談で${CLI_LABEL}`;

describe('CLI の出力の見出し「確かめる問い」', () => {
  const index = read('src/pages/index.astro');
  const tep = read('src/config/tep.ts');

  it('出力の例の写しの行は、CLI の出力と同じ「見出し: 文」の形で 1 回だけ出る', () => {
    expect(
      count(index, SAMPLE_LINE),
      `Expected 1 copy of "${SAMPLE_LINE}" in index.astro, found ${count(index, SAMPLE_LINE)}`
    ).toBe(1);
  });

  it('出力の例のすぐ上の説明と、傾向の説明は、同じ語で「面談で確かめる問い」と書く', () => {
    expect(
      count(index, DESCRIPTION),
      `Expected 1 "${DESCRIPTION}" in index.astro, found ${count(index, DESCRIPTION)}`
    ).toBe(1);
    expect(
      count(tep, DESCRIPTION),
      `Expected 1 "${DESCRIPTION}" in tep.ts, found ${count(tep, DESCRIPTION)}`
    ).toBe(1);
  });

  it('サイトのほかの場所に、この語が増えていない（3 か所のまま）', () => {
    const files = [
      'src/pages/index.astro',
      'src/config/tep.ts',
      'src/pages/faq.astro',
      'src/pages/tep.astro',
      'src/pages/llms.txt.ts',
    ];
    const total = files.reduce((sum, file) => sum + count(read(file), CLI_LABEL), 0);
    expect(
      total,
      `Expected 3 uses of "${CLI_LABEL}" across ${files.join(', ')}, found ${total}`
    ).toBe(3);
  });
});
