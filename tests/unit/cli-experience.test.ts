import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { griftCli } from '../../src/config/site';
import { validationFacts } from '../../src/config/tep';
import { siteContent } from '../../src/i18n/content';
import { faqCopy, pricingCopy } from '../../src/i18n/copy';

const sample = (file: string) =>
  readFileSync(new URL(`../fixtures/grift-me-sample/${file}.txt`, import.meta.url), 'utf8');

describe('架空の my-app で採取した Grift CLI の出力', () => {
  it('対話端末と全文の内訳・定義版・テストの母数が一致する', () => {
    const tty = sample('me.tty');
    for (const text of [tty, sample('me.md'), sample('grift-projects.md')]) {
      expect(text).toContain(`tep-v${griftCli.version}-${griftCli.releasedOn}`);
    }
    for (const text of [tty, sample('me.md')]) {
      expect(text).toContain(
        '検出 60 commit → 本人実変更 58 件（除外: merge 1 件 / ファイル変更なし等 1 件）'
      );
      expect(text).toContain('同一コミット併修 0%（0/28 件）・単独テスト 23 件');
      expect(text).toContain(
        `${validationFacts.repoCount}件中計測対象${validationFacts.testCochangeCount}件`
      );
    }
    expect([...tty.matchAll(/^ {2}\[(\d)\] /gm)].map(([, n]) => n)).toEqual(['1', '2', '3', '4']);
  });

  it('全文中の抜粋と、保存する比較表・CSVの列数を区別する', () => {
    const columns = (file: string) =>
      sample(file)
        .split('\n')
        .find((line) => line.startsWith('| '))
        ?.split('|')
        .slice(1, -1);
    expect(columns('me.md')).toHaveLength(7);
    expect(columns('grift-projects.md')).toHaveLength(11);
    expect(sample('grift-projects.csv').split('\n')[0]?.split(',')).toHaveLength(24);
  });
});

describe.each(['ja', 'en'] as const)('CLI の案内 (%s)', (locale) => {
  const cli = siteContent(locale).griftCli;
  const { faqSections } = faqCopy(locale);
  const answers = faqSections.flatMap((s) => s.faqs.map((f) => f.answer)).join('\n');
  it('PowerShellの設定と再起動、版の確認を順に説明する', () => {
    const windows = faqSections.find((s) => s.id === 'windows')?.faqs;
    expect(windows).toHaveLength(4);
    const setup = windows?.[0];
    expect(setup?.steps).toHaveLength(4);
    expect(setup?.steps?.flatMap((step) => step.commands ?? [])).toEqual([
      cli.windowsUvCommand,
      cli.installCommand,
      cli.updateShellCommand,
      cli.versionCommand,
      cli.firstRunCommand,
    ]);
    expect(setup?.answer.match(/×/g)).toHaveLength(2);
    expect(windows?.[1]?.answer).toContain('pip');
    expect(windows?.[2]?.answer).toContain(cli.updateShellCommand);
    expect(windows?.[3]?.answer).toContain(cli.tryCommand);
    expect(answers).not.toMatch(/\$env:Path|pipx install|grift-cli==/i);
  });
  it('保存、提供前の確認、検算と開示範囲の案内がある', () => {
    for (const expected of [
      cli.releaseNote,
      cli.menu,
      'grift output --save',
      'grift output --format csv --save',
      cli.fullCommand,
      cli.dryRunCommand,
      cli.verifyCommand,
      '--identity',
      '--anonymize',
      '--disclosure-level',
      'grift-projects.csv',
      'grift-projects.md',
      '0.291',
    ]) {
      expect(answers).toContain(expected);
    }
    expect(answers).not.toMatch(/手戻り率|確かめる問い/);
  });
  it('公開中のCLIとテスト導入と準備中の画面を分ける', () => {
    const { offerings, upcoming } = pricingCopy(locale);
    const all = [...offerings, upcoming];
    expect(new Set(all.map((x) => x.status)).size).toBe(3);
    expect(offerings[0]?.status).toContain(cli.version);
    expect(upcoming.target).toContain('2027');
    expect(upcoming).not.toHaveProperty('href');
  });
});
