import { expect, test, type Page } from '@playwright/test';

// 資料請求のページ（/materials/ と /en/materials/）。日英で同じ動きになることを確かめる。
const pages = [
  { home: '/', path: '/materials/', locale: 'ja', deck: '/downloads/grift-cli-overview.pdf' },
  {
    home: '/en/',
    path: '/en/materials/',
    locale: 'en',
    deck: '/downloads/grift-product-guide-en.pdf',
  },
];

const events = (page: Page): Promise<unknown[][]> =>
  page.evaluate(() =>
    (window.dataLayer as unknown[])
      .map((entry) => Array.from(entry as ArrayLike<unknown>))
      .filter((args) => args[0] === 'event')
  );

const names = async (page: Page): Promise<unknown[]> => (await events(page)).map((e) => e[1]);

const fill = async (page: Page): Promise<void> => {
  await page.locator('#grift-document-request-name').fill('テスト');
  await page.locator('#grift-document-request-email').fill('test@example.com');
  await page.locator('#grift-document-request-consent').check();
};

for (const { home, path, locale, deck } of pages) {
  test(`${path}: トップから移って請求すると、請求と取得を 1 回ずつ数える`, async ({ page }) => {
    const bodies: Record<string, unknown>[] = [];
    await page.route('**/api/contact/document-request', async (route) => {
      bodies.push(route.request().postDataJSON());
      await route.fulfill({
        json: {
          ok: true,
          status: 'stored',
          receiptId: 'GRT-TEST-1',
          delivered: false,
          duplicate: bodies.length > 1,
        },
      });
    });
    await page.route(`**${deck}`, (route) =>
      route.fulfill({ contentType: 'application/pdf', body: '%PDF-1.4' })
    );
    await page.goto(home);
    // トップにも同じフォームがある。ClientRouter で移った先でも、送信の処理が付いていること
    await page.locator(`#hero a[href="${path}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await fill(page);
    await page.locator('[data-document-request] button[type="submit"]').click();
    const result = page.locator('#grift-document-request-result');
    await expect(result).toContainText('GRT-TEST-1');
    expect(bodies[0]).toMatchObject({ locale, pagePath: path });
    expect(bodies[0]?.formToken).toMatch(/^[0-9a-f]{32}$/);

    const sent = await events(page);
    expect(sent.filter((e) => e[1] === 'generate_lead')).toEqual([
      ['event', 'generate_lead', { lead_source: 'document', document_slug: 'grift-cli-overview' }],
    ]);
    expect(await names(page)).toContain('document_download');
    expect(await names(page)).not.toContain('deck_download');
    expect(JSON.stringify(sent)).not.toMatch(/GRT-TEST-1|test@example\.com|テスト/);

    // 同じ受付の送り直しは、請求として数えない
    await page.locator('[data-document-request] button[type="submit"]').click();
    await expect.poll(() => bodies.length).toBe(2);
    await expect(page.locator('[data-document-request] button[type="submit"]')).toBeEnabled();
    expect((await names(page)).filter((name) => name === 'generate_lead')).toHaveLength(1);
  });

  test(`${path}: 直接のダウンロードは deck_download だけになる`, async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => document.addEventListener('click', (e) => e.preventDefault()));
    await page.locator(`a[data-legacy-document-pdf][href="${deck}"]`).click();
    expect(await names(page)).toEqual(['deck_download']);
  });

  test(`${path}: 受付で断られた欄が、読み上げにも伝わる`, async ({ page }) => {
    await page.route('**/api/contact/document-request', (route) =>
      route.fulfill({ status: 400, json: { ok: false, error: 'email' } })
    );
    await page.goto(path);
    await fill(page);
    await page.locator('[data-document-request] button[type="submit"]').click();
    const email = page.locator('#grift-document-request-email');
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await expect(email).toHaveAccessibleDescription(/.+/);
    await expect(page.locator('#grift-document-request-name')).not.toHaveAttribute('aria-invalid');
    expect(await names(page)).not.toContain('generate_lead');
  });

  test(`${path}: 幅 320px で横にはみ出さない`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
