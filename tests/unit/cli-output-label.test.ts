import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// サイトの中の 4 か所で、CLI の見出しと同じ語・同じ書き方がそろっていることを見る試験。CLI の実物の出力は読まない。
// トップの「出力の例」は、CLI が出す文をそのまま写している。写しの 2 か所（「根拠は、…」の段落と、
// 「確認したいこと:」の行）と、それを説明する 2 か所の「面談で確認したいこと」は、CLI の出力の見出しと同じ語である。
// レポートの節を呼ぶ文も、CLI の節の題「面談で確認したいこと」と同じ語で書く。
// サイトだけが先に変えると、ページが実際の出力と食い違い、すぐ上の説明とも食い違う。
// 変えるときは、CLI の出力が変わった版に合わせて、4 か所を同じ変更で直す。
// この試験は、4 か所の語がそろっていることを見る。片方だけを変えると、両側の値を挙げて落ちる。
// CLI の側だけで見出しが変わっても、この試験は落ちない。CLI の出力との一致は、CLI の版を上げるときに人が確かめる。

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
const count = (text: string, needle: string) => text.split(needle).length - 1;

const CLI_LABEL = '確認したいこと';
const SAMPLE_LINE = `${CLI_LABEL}: 手入れを続ける中で、優先して直したのはどんなことでしたか。`;
// 見出しを説明する 2 か所の文。
const DESCRIPTION_ABOVE_SAMPLE = `使った数字・確からしさ・目安と、面談で${CLI_LABEL}を添えます。`;
const DESCRIPTION_OF_TENDENCY = `使った数字・確からしさ・目安と、面談で${CLI_LABEL}が付き、`;
// CLI の出力の節の題（「## 面談で確認したいこと」）を、文の中で呼ぶ言い方。
const SECTION_TITLE = `面談で${CLI_LABEL}`;
// 写しの段落は、「語: 値」ではなく、文で書く。
const SAMPLE_SENTENCE_PARTS = ['（根拠は、', '確からしさは、', '目安は、'];
const SAMPLE_SENTENCE_END = 'ときです。）';
// 写しの段落の真ん中の文。CLI が前から出している文で、見出しの直しでは変えない。
const SAMPLE_MIDDLE_SENTENCE =
  '根拠になった変更は 2024-01-05〜2025-11-06、そのうち直近 1 年（2024-11-13〜2025-11-12）に 31 件（53%）。';
// 前の見出しと、前の節の題。サイトのどこにも残さない（半角と全角のコロンの両方）。
const OLD_FORMS = [
  '確かめる問い',
  '面談で確かめたいこと',
  '（根拠: ',
  '（根拠：',
  '確からしさ: ',
  '確からしさ：',
  '目安: ',
  '目安：',
];

// サイトの文を持つ file の全部（src の下の、ページ・部品・設定・読み物）。file の並びを手で書かない。
const files = (readdirSync(path.join(root, 'src'), { recursive: true }) as string[])
  .filter((file) => /\.(astro|ts|tsx|md|mdx|json)$/.test(file))
  .map((file) => path.join('src', file));

describe('サイトの中の「確認したいこと」の 4 か所', () => {
  const index = read('src/pages/index.astro');
  const tep = read('src/config/tep.ts');

  it('出力の例の写しの行は、「見出し: 文」の形で 1 回だけ出る', () => {
    expect(
      count(index, SAMPLE_LINE),
      `Expected 1 copy of "${SAMPLE_LINE}" in index.astro, found ${count(index, SAMPLE_LINE)}`
    ).toBe(1);
  });

  it('出力の例の写しの段落は、「根拠は、…確からしさは、…目安は、…ときです。」と文で書く', () => {
    expect(
      count(index, SAMPLE_MIDDLE_SENTENCE),
      `Expected 1 "${SAMPLE_MIDDLE_SENTENCE}" in index.astro, found ${count(index, SAMPLE_MIDDLE_SENTENCE)}`
    ).toBe(1);
    for (const part of [...SAMPLE_SENTENCE_PARTS, SAMPLE_SENTENCE_END]) {
      expect(
        count(index, part),
        `Expected 1 "${part}" in index.astro, found ${count(index, part)}`
      ).toBe(1);
    }
  });

  it('出力の例のすぐ上の説明と、傾向の説明は、同じ語で「面談で確認したいこと」と書く', () => {
    expect(
      count(index, DESCRIPTION_ABOVE_SAMPLE),
      `Expected 1 "${DESCRIPTION_ABOVE_SAMPLE}" in index.astro, found ${count(index, DESCRIPTION_ABOVE_SAMPLE)}`
    ).toBe(1);
    expect(
      count(tep, DESCRIPTION_OF_TENDENCY),
      `Expected 1 "${DESCRIPTION_OF_TENDENCY}" in tep.ts, found ${count(tep, DESCRIPTION_OF_TENDENCY)}`
    ).toBe(1);
  });

  it('レポートの節を呼ぶ文は、CLI の節の題と同じ語（「面談で確認したいこと」）で書く', () => {
    for (const file of ['src/pages/index.astro', 'src/config/tep.ts', 'src/pages/llms.txt.ts']) {
      expect(
        count(read(file), SECTION_TITLE),
        `Expected "${SECTION_TITLE}" in ${file}, found ${count(read(file), SECTION_TITLE)}`
      ).toBeGreaterThan(0);
    }
  });

  it('前の見出し（「確かめる問い」と「語: 値」の 3 つ）と、前の節の題が、サイトのどこにも残っていない', () => {
    for (const file of files) {
      const text = read(file);
      for (const old of OLD_FORMS) {
        expect(
          count(text, old),
          `Expected 0 of "${old}" in ${file}, found ${count(text, old)}`
        ).toBe(0);
      }
    }
  });
});
