import { expect, test } from '@playwright/test';
import { getAlternates, LOCALIZED_PATHS } from '../src/i18n';

// ADR-0009: 日本語はルート、英語は /en/。build した HTML を開いて確かめる。
const JAPANESE = /[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/;

for (const path of LOCALIZED_PATHS) {
  const { ja, en } = getAlternates(path)!;

  test(`${ja} と ${en} は、互いを hreflang で指し、切り替えで同じページに移る`, async ({
    page,
  }) => {
    for (const [locale, own] of [
      ['ja', ja],
      ['en', en],
    ] as const) {
      await page.goto(own);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `https://griftai.org${own}`
      );
      const alternates = await page
        .locator('link[rel="alternate"][hreflang]')
        .evaluateAll((links) =>
          links.map((link) => [
            link.getAttribute('hreflang'),
            new URL((link as HTMLLinkElement).href).pathname,
          ])
        );
      expect(alternates).toEqual([
        ['ja', ja],
        ['en', en],
        ['x-default', ja],
      ]);
    }
    await page.locator('[data-language-switch] a:visible').click();
    await expect(page).toHaveURL(new RegExp(`127\\.0\\.0\\.1:\\d+${ja}$`));
    await page.locator('[data-language-switch] a:visible').click();
    await expect(page).toHaveURL(new RegExp(`${en}$`));
  });

  test(`${en} に日本語が残っていない`, async ({ page }) => {
    await page.goto(en);
    const left = await page.evaluate((source) => {
      const japanese = new RegExp(source);
      const found: string[] = [];
      const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_ALL);
      for (let node: Node | null = walker.currentNode; node; node = walker.nextNode()) {
        const parent = node instanceof Element ? node : node.parentElement;
        // 言語の切り替えの「日本語」と、代表の別名を持つ構造化データは除く
        if (!parent || parent.closest('[data-language-switch], script, style')) continue;
        if (node instanceof Element) {
          for (const { name, value } of node.attributes) {
            if (japanese.test(value)) found.push(`${name}="${value}"`);
          }
        } else if (node.nodeType === Node.TEXT_NODE && japanese.test(node.textContent ?? '')) {
          found.push(node.textContent ?? '');
        }
      }
      return found;
    }, JAPANESE.source);
    expect(left).toEqual([]);
  });
}

test('英語の無いページは hreflang を出さず、切り替えは英語のトップへ移す', async ({ page }) => {
  await page.goto('/column/');
  await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
  await expect(page.locator('#english-notice')).toHaveCount(0);
  await expect(page.locator('[data-language-switch] a:visible')).toHaveAttribute('href', '/en/');
});

// 言語を切り替えて来た人にも送信の処理が付くこと（ClientRouter は同じ中身の script を実行し直さない）
for (const entry of ['直接開いて', '日本語から切り替えて'] as const) {
  test(`英語の資料請求フォーム: ${entry}送ると、英語のポリシーで英語の請求になる`, async ({
    page,
  }) => {
    let body: Record<string, unknown> = {};
    await page.route('**/api/contact/document-request', async (route) => {
      body = route.request().postDataJSON();
      await route.fulfill({
        status: 202,
        json: {
          ok: true,
          status: 'stored',
          delivered: false,
          receiptId: 'TEST-1',
          downloadUrl: '/api/contact/document?t=test',
        },
      });
    });
    await page.route('**/api/contact/document?t=*', (route) => route.fulfill({ status: 204 }));
    if (entry === '直接開いて') {
      await page.goto('/en/contact/');
    } else {
      await page.goto('/contact/');
      await page.locator('[data-language-switch] a:visible').click();
      await expect(page).toHaveURL(/\/en\/contact\/$/);
    }
    const form = page.locator('[data-document-request]');
    await expect(form.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
      'href',
      '/en/privacy/'
    );
    await form.getByLabel('Name (required)').fill('Test');
    await form.getByLabel('Email (required)').fill('test@example.com');
    await form.getByRole('checkbox').check();
    await form.getByRole('button').click();
    await expect(page.locator('#grift-document-request-result')).toContainText(
      'Received. Reference: TEST-1'
    );
    expect(body).toMatchObject({ locale: 'en', pagePath: '/en/contact/' });
  });
}

test('英語の 404 は /en/404.html にある', async ({ request }) => {
  const html = await (await request.get('/en/404.html')).text();
  expect(html).toContain('<html lang="en">');
  expect(html).toContain('Page not found');
  expect(html).toContain('noindex');
});

test.describe('英語のブラウザ', () => {
  test.use({ locale: 'en-US' });

  test('日本語のページに英語への案内が 1 行出て、閉じると次からは出ない', async ({ page }) => {
    await page.goto('/faq/');
    const notice = page.locator('#english-notice');
    await expect(notice.getByRole('link', { name: 'View this page in English' })).toHaveAttribute(
      'href',
      '/en/faq/'
    );
    await notice.getByRole('button', { name: 'Close' }).click();
    await expect(notice).toBeHidden();
    await page.goto('/tep/');
    await expect(page.locator('#english-notice')).toBeHidden();
  });
});

test('日本語のブラウザには、英語への案内を出さない', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#english-notice')).toBeHidden();
});
