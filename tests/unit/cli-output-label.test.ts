import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { griftCli } from '../../src/config/site';

// トップの「出力の例」が、grift me の実物の出力と同じ値・同じ言葉であることを見る試験。
// 実物は、架空のリポジトリ（tests/fixtures/grift-me-sample/build_repo.py）で掲載中の版を実行した me.md.txt。
// 版を上げたら、build_repo.py の説明のとおりに作り直してから、サイトと試験を同じ変更で直す。

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
const count = (text: string, needle: string) => text.split(needle).length - 1;

const index = read('src/i18n/ja/home.ts');
const output = read('tests/fixtures/grift-me-sample/me.md.txt');

// レポートの節を呼ぶ言い方。CLI の節の題「確認観点」を添える。
const SECTION_TITLE = '面談で確認したいことを';
// 1.0.2a1 でなくなった、推量の文・問いの文・前の見出しと、1.1.1 でなくなった表の値。サイトのどこにも残さない。
const OLD_FORMS = [
  // 1.0.2a2 で、本番の変更を分母にする数え方にそろった。前の版の値と文
  '23/58 件（40%）',
  '18.0 行（IQR 12.0）',
  '統計確度: ',
  'テストのファイルも一緒に変えた変更が',
  '傾向が見られます',
  'ように見えます',
  '確かめる問い',
  '問いの形で',
  '面談で確かめたいこと',
  '（根拠: ',
  '（根拠：',
  '確からしさ',
  '目安: ',
  '目安：',
];

// サイトの文を持つ file の全部（src の下の、ページ・部品・設定・読み物）。file の並びを手で書かない。
const files = (readdirSync(path.join(root, 'src'), { recursive: true }) as string[])
  .filter((file) => /\.(astro|ts|tsx|md|mdx|json)$/.test(file))
  .map((file) => path.join('src', file));

describe('サイトの出力例と grift me の実物の出力', () => {
  it('実物は、掲載中の版で出したもの', () => {
    expect(output).toContain(`定義版: tep-v${griftCli.version}-`);
  });

  // 見本は home.ts の定数の並び。定数を 1 か所だけ直すと、実物の行と合わずに落ちる。
  const block = index.slice(
    index.indexOf('const areas = ['),
    index.indexOf('export const home = {')
  );
  const literal = (name: string) => block.match(new RegExp(`const ${name} =\\s*'([^']+)'`))?.[1];
  const rowsOf = (name: string) => {
    const start = block.indexOf(`const ${name}: OutputRow[] = [`);
    const body = block.slice(start, block.indexOf('\n];', start));
    return [...body.matchAll(/label: '([^']+)',\s*value:\s*'([^']+)'/g)].map(([, l, v]) => [l, v]);
  };
  const lines = output.split('\n');

  it('集計内訳と、4 つの節の見出しは、実物の行と同じ', () => {
    expect(lines).toContain(literal('outputFunnel'));
    for (const name of [
      'outputSummaryHeading',
      'outputTraitsHeading',
      'outputTableHeading',
      'outputViewpointsHeading',
    ]) {
      expect(lines, `実物に「## ${literal(name)}」がない`).toContain(`## ${literal(name)}`);
    }
  });

  it('要約の 4 行は、実物の行と同じ（公開検証データの参考値は字下げした行）', () => {
    const summary = rowsOf('outputSummary');
    expect(summary).toHaveLength(4);
    for (const [label, value] of summary) {
      const line = `${label}: ${value}`;
      expect(
        lines.some((l) => l === `- ${line}` || l === `  - ${line}`),
        `実物に「${line}」がない`
      ).toBe(true);
    }
  });

  it('表の項目名と値は、実物の表の見出しと値と、並びまで同じ', () => {
    const cells = (prefix: string) =>
      (lines.find((line) => line.startsWith(prefix)) ?? '')
        .split('|')
        .map((cell) => cell.trim())
        .filter(Boolean);
    const table = rowsOf('outputExample');
    expect(table.map(([label]) => label)).toEqual(cells('| リポジトリ |'));
    expect(table.map(([, value]) => value)).toEqual(cells('| my-app |'));
  });

  it('grift output の比較表は11列で、grift me の7列と区別する', () => {
    const markdown = read('tests/fixtures/grift-me-sample/grift-projects.md.txt');
    const [labels, , values] = markdown
      .split('\n')
      .filter((line) => line.startsWith('|'))
      .map((line) =>
        line
          .slice(1, -1)
          .split('|')
          .map((cell) => cell.trim())
      );
    expect(labels).toHaveLength(11);
    expect(rowsOf('comparison')).toEqual(labels.map((label, i) => [label, values[i]]));
    expect(rowsOf('outputExample')).toHaveLength(7);
    expect(rowsOf('outputExample').flat()).not.toContain('本人変更 / 全体');
  });

  it('集計内訳と要点は対話モードの実行結果にも載っている', () => {
    const terminal = read('tests/fixtures/grift-me-sample/me.tty.txt');
    expect(terminal).toContain(literal('outputFunnel'));
    for (const [label, value] of rowsOf('outputSummary')) {
      expect(terminal).toContain(`${label}: ${value}`);
    }
    for (const option of ['[1]', '[2]', '[3]', '[4]']) expect(terminal).toContain(option);
  });

  it('行動特性は、印・根拠・確度・直近1年・基準が実物の 2 行と一致し、数も同じ', () => {
    const sheets = block.slice(
      block.indexOf('const factSheets = ['),
      block.indexOf('const outputTableHeading')
    );
    const titles = [...sheets.matchAll(/title:\s*'([^']+)'/g)].map((match) => match[1]);
    expect(titles).toEqual(
      lines.filter((line) => /^- \[(複合|単一|横断)観測\] /.test(line)).map((line) => line.slice(2))
    );
    const entries = sheets.split(/title:\s*'/).slice(1);
    entries.forEach((entry, i) => {
      const rows = [...entry.matchAll(/\['(根拠|確度|直近1年|基準)',\s*'([^']+)'\]/g)].map(
        ([, label, value]) => `${label}: ${value}`
      );
      const evidence = lines[lines.indexOf(`- ${titles[i]}`) + 1];
      expect(`  ${rows.join(' | ')}`).toBe(evidence);
    });
  });

  it('確認観点は、実物の 4 節の項目と同じで、並びも同じ', () => {
    const start = lines.indexOf(`## ${literal('outputViewpointsHeading')}`);
    const expected: string[] = [];
    for (const line of lines.slice(start + 1)) {
      if (!line.startsWith('- ')) break;
      expected.push(line.slice(2));
    }
    const list = block.slice(block.indexOf('const outputViewpoints = ['));
    const items = [...list.slice(0, list.indexOf('];')).matchAll(/^\s*'([^']+)',$/gm)].map(
      (match) => match[1]
    );
    expect([literal('viewpoint'), ...items]).toEqual(expected);
  });

  it('レポートの確認観点を呼ぶ所は、「面談で確認したいことを」と「確認観点」を並べて書く', () => {
    for (const [file, prefix, suffix] of [
      ['src/config/tep.ts', '見えないことを書き、', '「確認観点」として'],
      ['src/config/tep.ts', 'grift align は要求と記録の並びに、', '確認観点として'],
      ['src/config/tep.ts', '同意の記録があるときだけ、', '確認観点として'],
      ['src/pages/llms.txt.ts', '見えないことを書き、', '確認観点として'],
      ['src/pages/llms.txt.ts', 'grift align は要求と記録の並びに、', '確認観点として'],
      ['src/pages/llms.txt.ts', '同意の記録があるときだけ、', '確認観点として'],
    ] as const) {
      const expected = `${prefix}${SECTION_TITLE}${suffix}`;
      const found = count(read(file), expected);
      expect(found, `Expected 1 "${expected}" in ${file}, found ${found}`).toBe(1);
    }
  });

  it('推量の文・問いの文と、前の見出しが、サイトのどこにも残っていない', () => {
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
