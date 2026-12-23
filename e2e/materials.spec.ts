import { expect, test, type Page } from '@playwright/test';

// 資料請求のページ（/materials/ と /en/materials/）。日英で同じ動きになることを確かめる。
const pages = [
  { home: '/', path: '/materials/', locale: 'ja' },
  { home: '/en/', path: '/en/materials/', locale: 'en' },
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

for (const { home, path, locale } of pages) {
  test(`${path}: トップから移って請求すると、請求と取得を 1 回ずつ数える`, async ({ page }) => {
    const bodies: Record<string, unknown>[] = [];
    const filename = `grift-product-guide-${locale}.pdf`;
    const downloadUrl = `/api/contact/document?t=v1.GRT-TEST-1.grift-product-guide-${locale}.1.sig`;
    await page.route('**/api/contact/document-request', async (route) => {
      bodies.push(route.request().postDataJSON());
      await route.fulfill({
        json: {
          ok: true,
          status: 'stored',
          receiptId: 'GRT-TEST-1',
          delivered: false,
          duplicate: bodies.length > 1,
          downloadUrl,
        },
      });
    });
    await page.route('**/api/contact/document?t=*', (route) =>
      route.fulfill({
        contentType: 'application/pdf',
        body: '%PDF-1.4',
        headers: { 'content-disposition': `attachment; filename="${filename}"` },
      })
    );
    await page.goto(home);
    // トップにも同じフォームがある。ClientRouter で移った先でも、送信の処理が付いていること
    await page.locator(`#hero a[href="${path}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    const again = page.locator('a[data-document-download]');
    await expect(again).toBeHidden();
    await fill(page);
    const [automatic] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('[data-document-request] button[type="submit"]').click(),
    ]);
    expect(automatic.suggestedFilename()).toBe(filename);
    const result = page.locator('#grift-document-request-result');
    await expect(result).toContainText('GRT-TEST-1');
    expect(bodies[0]).toMatchObject({ locale, pagePath: path });
    expect(bodies[0]?.formToken).toMatch(/^[0-9a-f]{32}$/);

    const sent = await events(page);
    expect(sent.filter((e) => e[1] === 'generate_lead')).toEqual([
      ['event', 'generate_lead', { lead_source: 'document', document_slug: 'grift-cli-overview' }],
    ]);
    expect((await names(page)).filter((name) => name === 'document_download')).toHaveLength(1);
    expect(JSON.stringify(sent)).not.toMatch(
      /GRT-TEST-1|api\/contact\/document|test@example\.com|テスト/
    );

    // 自動で始まらなかったときのリンクからも、同じ資料を受け取れる
    const [manual] = await Promise.all([page.waitForEvent('download'), again.click()]);
    expect(manual.suggestedFilename()).toBe(filename);

    // 同じ受付の送り直しは、請求として数えない
    await page.locator('[data-document-request] button[type="submit"]').click();
    await expect.poll(() => bodies.length).toBe(2);
    await expect(page.locator('[data-document-request] button[type="submit"]')).toBeEnabled();
    expect((await names(page)).filter((name) => name === 'generate_lead')).toHaveLength(1);
  });

  test(`${path}: 資料を渡せないときは、受付番号とそのことを伝える`, async ({ page }) => {
    await page.route('**/api/contact/document-request', (route) =>
      route.fulfill({
        json: {
          ok: true,
          status: 'stored',
          receiptId: 'GRT-TEST-1',
          delivered: false,
          duplicate: false,
          downloadUrl: null,
        },
      })
    );
    await page.goto(path);
    await expect(page.locator('main a[href*=".pdf"]')).toHaveCount(0);
    await fill(page);
    await page.locator('[data-document-request] button[type="submit"]').click();
    const result = page.locator('#grift-document-request-result');
    await expect(result).toContainText('GRT-TEST-1');
    await expect(result).toHaveAttribute('role', 'alert');
    await expect(page.locator('a[data-document-download]')).toBeHidden();
    expect(await names(page)).not.toContain('document_download');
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

// 自動返信のメールは、ボットの確認を通った請求にだけ送る。Cloudflare の script は代わりのものを返す
test.describe('ボットの確認', () => {
  const widget = (behaviour: string): string => `window.turnstile = {
    render(element, options) { this.options = options; window.__action = options.action; window.__count = 0; ${behaviour}; return 'w'; },
    reset() { const { options } = this; ${behaviour}; },
  };`;
  const passes = 'setTimeout(() => options.callback("token-" + (++window.__count)), 20)';
  const cases = [
    {
      name: '通ったときは、送るたびに新しいトークンを付ける',
      script: widget(passes),
      tokens: ['token-1', 'token-2'],
    },
    {
      name: '押す確認が出たままでも、待たせずに送る',
      script: widget('options["before-interactive-callback"]()'),
      tokens: [undefined, undefined],
    },
    { name: '読み込めないときも送る', script: null, tokens: [undefined, undefined] },
  ];
  for (const { name, script, tokens } of cases) {
    test(name, async ({ page }) => {
      const bodies: Record<string, unknown>[] = [];
      let scripts = 0;
      await page.route('https://challenges.cloudflare.com/**', (route) => {
        scripts += 1;
        return script === null
          ? route.abort()
          : route.fulfill({ contentType: 'text/javascript', body: script });
      });
      await page.route('**/api/contact/document-request', (route) => {
        const body = route.request().postDataJSON() as Record<string, unknown>;
        bodies.push(body);
        return route.fulfill({
          json: {
            ok: true,
            status: 'stored',
            receiptId: 'GRT-TEST-1',
            delivered: false,
            duplicate: false,
            downloadUrl: '/api/contact/document?t=v1.x',
            mail: Boolean(body.turnstileToken),
          },
        });
      });
      await page.route('**/api/contact/document?t=*', (route) =>
        route.fulfill({
          contentType: 'application/pdf',
          body: '%PDF-1.4',
          headers: { 'content-disposition': 'attachment; filename="test.pdf"' },
        })
      );
      await page.goto('/en/materials/');
      const form = page.locator('[data-document-request]');
      await form.evaluate((node: HTMLFormElement) => {
        node.dataset.turnstileHost = window.location.hostname;
      });
      expect(scripts).toBe(0);
      await fill(page);
      const button = form.locator('button[type="submit"]');
      for (let count = 0; count < 2; count++) {
        await Promise.all([page.waitForEvent('download'), button.click()]);
        await expect(button).toBeEnabled();
      }
      expect(bodies.map((body) => body.turnstileToken)).toEqual(tokens);
      const notice = 'We will also email you a link that works for 7 days.';
      const result = page.locator('#grift-document-request-result');
      if (tokens[0]) {
        await expect(result).toContainText(notice);
        expect(
          await page.evaluate(() => (window as unknown as { __action: string }).__action)
        ).toBe('document-request');
      } else {
        await expect(result).not.toContainText(notice);
      }
      expect(scripts).toBe(1);
    });
  }
});
