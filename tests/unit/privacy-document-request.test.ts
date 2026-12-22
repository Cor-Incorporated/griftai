import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import { siteConfig } from '../../src/config';
import Privacy from '../../src/pages/privacy.astro';

// 資料請求のフォームがあるのに「入力フォームがない」と書いたままにしない。
// 通知の作り（Slack へ渡す項目・90 日の削除）を変えるときは、この文面も一緒に直す。
describe('プライバシーポリシーの資料請求の記載', () => {
  it('取得する情報・送り先・保存期間・対象外を書いている', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Privacy);
    const text = html
      .replace(/<(script|style)[\s\S]*?<\/\1>/g, '')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, '');
    expect(text).not.toContain('本サイトには入力フォームがなく');
    for (const part of [
      // 立場と目的の欄は、いまのフォームにはまだ無い。「取得する」と言い切らない。
      '取得することがある情報は次のとおりです',
      '氏名、メールアドレス、会社名、立場、資料を見る目的',
      '氏名とメールアドレスは送信しません',
      'Cloudflare（提供:Cloudflare,Inc.／米国）',
      'Slack（提供:SlackTechnologiesLimited／アイルランド）',
      'Resend（提供:PlusFiveFive,Inc.／米国）',
      '受付から90日を過ぎた後に自動で削除します',
      'この自動削除の対象外です',
      'お送りすることがあります',
      `最終更新日:${siteConfig.legal.privacyLastUpdated}`,
    ]) {
      expect(text).toContain(part);
    }
  });

  it('改定日が利用規約の適用日を動かさない', () => {
    expect(siteConfig.legal.lastUpdated).toBe('2026-11-07');
    expect(siteConfig.legal.privacyLastUpdated > siteConfig.legal.lastUpdated).toBe(true);
  });
});
