import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// サイトの「確認したいこと」の表記が、CLI の見出しと同じ語であることを見る試験。CLI の実物の出力は読まない。
// 見るのは、出力の例の行と段落（CLI が出す文をそのまま写している）、見出しを説明する 2 か所、
// レポートの節を呼ぶ 8 か所（CLI の節の題「面談で確認したいこと」と同じ語で書く）。
// サイトだけが先に変えると、ページが実際の出力と食い違う。変えるときは、CLI の出力が変わった版に合わせる。サイトと試験は、同じ変更で直す。
// サイトの文と試験の期待の文は、片方だけ変えると落ちる。落ちるときは、期待と実際の両方を挙げる。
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
// 写しの段落の真ん中の文。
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

describe('サイトの出力例と「確認したいこと」の表記', () => {
  const index = read('src/pages/index.astro');
  const tep = read('src/config/tep.ts');

  it('出力の例の写しの行は、「見出し: 文」の形で 1 回だけ出る', () => {
    expect(
      count(index, SAMPLE_LINE),
      `Expected 1 copy of "${SAMPLE_LINE}" in index.astro, found ${count(index, SAMPLE_LINE)}`
    ).toBe(1);
  });

  it('出力の例の写しの段落は、文の順番まで一致する', () => {
    const expected = [
      '間を空けずに、定期的に手入れを続けてきたように見えます。',
      '（根拠は、2024-01〜2025-11 の 23 か月のうち 23 か月（100%）で変更があり、変更は 58 件です。',
      SAMPLE_MIDDLE_SENTENCE,
      '確からしさは、弱いです。',
      '目安は、変更が 20 件以上、最初と最後が 12 か月以上離れ、その間の月の 50% 以上で変更しているときです。）',
    ].join('');
    const matches = [...index.matchAll(/'(間を空けずに[^']*)'/g)];

    expect(matches, 'Expected 1 sample paragraph in src/pages/index.astro').toHaveLength(1);
    expect(matches[0]?.[1], 'src/pages/index.astro').toBe(expected);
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

  it('レポートの節を呼ぶ 8 か所は、それぞれ「面談で確認したいこと」と書く', () => {
    const locations = [
      ['src/config/tep.ts', '見えないことを書き、'],
      ['src/config/tep.ts', 'grift align は要求と記録の並びに、'],
      ['src/config/tep.ts', '同意の記録があるときだけ、'],
      ['src/pages/llms.txt.ts', '見えないことを書き、'],
      ['src/pages/llms.txt.ts', 'grift align は要求と記録の並びに、'],
      ['src/pages/llms.txt.ts', '同意の記録があるときだけ、'],
      ['src/pages/tep.astro', '見られる傾向と、'],
      ['src/pages/index.astro', 'レポートに、'],
    ] as const;

    for (const [file, prefix] of locations) {
      const expected = `${prefix}${SECTION_TITLE}`;
      const found = count(read(file), expected);
      expect(found, `Expected 1 "${expected}" in ${file}, found ${found}`).toBe(1);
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
