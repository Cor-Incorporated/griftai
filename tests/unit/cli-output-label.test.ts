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
// 1.0.2a1 でなくなった、推量の文・問いの文・前の見出し。サイトのどこにも残さない。
const OLD_FORMS = [
  // 1.0.2a2 で、本番の変更を分母にする数え方にそろった。前の版の値と文
  '23/58 件（40%）',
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

  it('表の項目名は、実物の表の見出しと、並びまで同じ', () => {
    const header = output.split('\n').find((line) => line.startsWith('| プロジェクト |')) ?? '';
    const block = index.slice(
      index.indexOf('const outputExample: OutputRow[] = ['),
      index.indexOf('const factSheets = [')
    );
    const labels = [...block.matchAll(/^\s*(?:\{ )?label: '([^']+)'/gm)].map((match) => match[1]);
    expect(labels).toEqual(
      header
        .split('|')
        .map((cell) => cell.trim())
        .filter(Boolean)
    );
  });

  it('表の値は、実物の表の値と同じ', () => {
    const row = output.split('\n').find((line) => line.startsWith('| my-app |')) ?? '';
    const cells = row.split('|').map((cell) => cell.trim());
    // 担った領域と本人変更の件数は areas から作るので、ここでは写した値だけを見る（組み立てた値は e2e が見る）
    for (const value of [
      'my-app',
      'py',
      '2024-01〜2025-11',
      '0%（0/28 件）',
      '23 件',
      '18.0 行（IQR 12.0） / 2.0 件',
      '履歴が一直線',
    ]) {
      expect(cells, `実物の表に「${value}」がない`).toContain(value);
      expect(index, `home.ts に「${value}」がない`).toContain(`'${value}'`);
    }
  });

  it('観測の見本は、見出しと 4 項目が実物の行と一致する', () => {
    const block = index.slice(
      index.indexOf('const factSheets = ['),
      index.indexOf('export const home')
    );
    const viewpoint = index.match(/const viewpoint = '([^']+)'/)?.[1];
    const titles = [...block.matchAll(/title:\s*'([^']+)'/g)].map((match) => match[1]);
    expect(titles).toHaveLength(2);
    for (const title of titles) expect(output).toContain(`- ${title}\n`);
    const values = (label: string) =>
      [...block.matchAll(new RegExp(`'${label}',\\s*(?:'([^']+)'|viewpoint)`, 'g'))].map(
        (match) => match[1] ?? viewpoint
      );
    for (const basis of values('根拠')) expect(output).toContain(`  - 根拠: ${basis}\n`);
    const strengths = values('統計確度');
    const conditions = values('判定条件');
    expect(strengths).toHaveLength(2);
    strengths.forEach((strength, i) =>
      expect(output).toContain(`  - 統計確度: ${strength} / 判定条件: ${conditions[i]}\n`)
    );
    const viewpoints = values('確認観点');
    expect(viewpoints).toHaveLength(2);
    for (const item of viewpoints) expect(output).toContain(`  - 確認観点: ${item}\n`);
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
