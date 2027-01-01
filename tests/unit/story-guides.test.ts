import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

function story(slug: string, locale: 'ja' | 'en' = 'ja') {
  const dir = locale === 'ja' ? 'stories' : 'stories-en';
  return readFileSync(
    new URL(`../../src/content/${dir}/story-${slug}.md`, import.meta.url),
    'utf8'
  );
}

describe('推薦・採用コラムの計測範囲と開示', () => {
  it('架空の人物を実話の匿名事例と取り違えない', () => {
    for (const slug of [
      'ai-activity',
      'inhouse-hiring-interview',
      'java-5-years',
      'recommendation-reason',
      'score-cutoff',
    ]) {
      expect(story(slug)).not.toMatch(/仮名|実名を伏せ/);
    }
  });

  it('テストの件数からは修正理由や仕事の速さを断定しない', () => {
    expect(story('ai-activity')).toContain('本番コードを変えずにテストを直した');
    expect(story('ai-activity', 'en')).toContain('changed tests without changing production code');
    for (const slug of ['recommendation-reason', 'inhouse-hiring-interview']) {
      expect(story(slug)).toContain('どの修正にどのテストが対応するかは、件数だけでは分かりません');
    }
    expect(story('ai-activity')).toContain('仕事の速さは判断できません');
  });

  it('同じコミットの件数と別のテスト変更を切り分ける', () => {
    const sample = readFileSync(
      new URL('../fixtures/grift-me-sample/me.tty.txt', import.meta.url),
      'utf8'
    );
    expect(sample).toContain('0%（0/28 件）・単独テスト 23 件');
    const ja = story('score-cutoff');
    expect(ja).toMatch(/2024年1月から2025年11月/);
    expect(ja).toMatch(/28件のうち、同じコミットでテストも変えたのは0件。[^。]*23件/);
    expect(ja).toMatch(/別の集計例[^。]*。本番コードを変えた274件のうち73件/);
    expect(ja).toContain('未観測');
    const en = story('score-cutoff', 'en');
    expect(en).toContain('January 2024 to November 2025');
    expect(en).toMatch(
      /Of 28 production code changes, zero[^.]*\. The next figure showed 23 commits/
    );
  });
  it('本人の集計期間と共有の選択を明記し、期間を自動で絞るように読ませない', () => {
    for (const [slug, total, count] of [
      ['inhouse-hiring-interview', 92, 37],
      ['recommendation-reason', 138, 58],
    ] as const) {
      const article = story(slug);
      expect(article).toContain(`コミット${total}件のうち、${count}件`);
      expect(article).toContain('集計期間が1年であることを画面で確かめ');
      expect(article).toContain('本番コードとは別にテストを変えた');
      expect(article).not.toMatch(/直近1年間|どこにも送られません|追加したかもしれません/);
    }
    expect(story('inhouse-hiring-interview')).toContain(
      '共有しなくても、不利に扱うことはありません'
    );
    expect(story('recommendation-reason')).toContain('元のGit履歴と作成時の識別ファイル');
  });
  it('家計簿アプリの表は表示手順と分母を保ち、非公開業務と分ける', () => {
    for (const language of ['ja', 'en'] as const)
      expect(story('java-5-years', language)).toMatch(/\[2\].*\[s\]/);
    expect(story('java-5-years')).toMatch(/212件のうち、71件/);
    expect(story('java-5-years')).toContain('業務のリポジトリは非公開');
  });
});
