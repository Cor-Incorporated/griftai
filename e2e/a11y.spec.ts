import { readdirSync } from 'node:fs';
import { test, expect, type APIRequestContext } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] as const;

async function publishedPaths(request: APIRequestContext): Promise<string[]> {
  const sitemap = await (await request.get('/sitemap-0.xml')).text();
  return [...sitemap.matchAll(/<loc>https?:\/\/[^/<]+(\/[^<]*)<\/loc>/g)]
    .map((match) => match[1])
    .sort();
}

async function preparePageForAxe(
  page: import('@playwright/test').Page,
  path: string
): Promise<void> {
  await page.goto(path);
  if (path === '/') {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);
  }
  if (path === '/tep/') {
    await page.locator('details#terms').evaluate((details) => {
      (details as HTMLDetailsElement).open = true;
    });
  }
}

test.describe('Accessibility — WCAG 2 AA', () => {
  test('homepage has no critical a11y violations', async ({ page }) => {
    await page.goto('/');
    // Scroll full page to trigger all lazy content
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);

    const results = await new AxeBuilder({ page }).withTags([...AXE_TAGS]).analyze();

    const critical = results.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );

    expect(critical).toEqual([]);
  });

  test('pricing page has no critical a11y violations', async ({ page }) => {
    await page.goto('/pricing/');

    const results = await new AxeBuilder({ page }).withTags([...AXE_TAGS]).analyze();

    const critical = results.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );

    expect(critical).toEqual([]);
  });

  test('TEP page has no critical a11y violations', async ({ page }) => {
    await page.goto('/tep/');
    // 折りたたみの用語の対応表も開いて検査する
    await page.locator('details#terms').evaluate((details) => {
      (details as HTMLDetailsElement).open = true;
    });

    const results = await new AxeBuilder({ page }).withTags([...AXE_TAGS]).analyze();

    const critical = results.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );

    expect(critical).toEqual([]);
  });

  test('faq page has no critical a11y violations', async ({ page }) => {
    await page.goto('/faq/');

    const results = await new AxeBuilder({ page }).withTags([...AXE_TAGS]).analyze();

    const critical = results.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );

    expect(critical).toEqual([]);
  });
});

test.describe('Text resize', () => {
  const stories = readdirSync(new URL('../src/content/stories/', import.meta.url))
    .filter((file) => file.endsWith('.md'))
    .flatMap((file) => [
      {
        path: `/column/${file.slice(0, -3)}/`,
        label: 'この話を書いた人',
        role: 'heading' as const,
      },
      {
        path: `/en/column/${file.slice(0, -3)}/`,
        label: 'About the author',
        role: 'heading' as const,
      },
    ]);

  // 文字のみの拡大とは別に、rem 指定の余白や顔写真も拡大した状態を検査する。
  for (const { path } of stories) {
    test(`${path} at 320px with 200% root font size`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 740 });
      await page.goto(path);
      await page.addStyleTag({
        content: '* { transition: none !important } html { font-size: 200% !important }',
      });
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('html')).toHaveCSS('font-size', '32px');
      // ページ全体が収まっても、コードの囲みだけが横スクロールになることがある。
      const codeOverflow = await page
        .locator('article pre')
        .evaluateAll((blocks) =>
          blocks.map((block) => block.scrollWidth - block.clientWidth).filter((px) => px > 1)
        );
      expect.soft(codeOverflow, `${path}: コード欄のはみ出し幅`).toEqual([]);

      const author = page.getByTestId('article-author');
      await expect(author.getByRole('link', { name: 'LinkedIn' })).toBeVisible();
      const clippedLinks = await author.evaluate((box) => {
        const { left, right } = box.getBoundingClientRect();
        return [...box.querySelectorAll('a')]
          .filter((link) => {
            const rect = link.getBoundingClientRect();
            return rect.left < left || rect.right > right;
          })
          .map((link) => link.textContent?.trim());
      });
      expect.soft(clippedLinks, `${path}: 著者欄からはみ出したリンク`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        320
      );
    });
  }

  for (const { path, label, role = 'heading' } of [
    { path: '/', label: /経歴書だけでは分からない/ },
    { path: '/tep/', label: '使い方' },
    { path: '/pricing/', label: 'テスト導入を相談する', role: 'link' as const },
    { path: '/contact/', label: /電話.*で相談する/, role: 'link' as const },
    { path: '/en/column/', label: 'Using Git history in hiring and referrals' },
    { path: '/column/', label: '事前調査を相談する', role: 'link' as const },
    { path: '/market-price-ai-develop/', label: '事前調査を相談する', role: 'link' as const },
    { path: '/faq/', label: /推薦や採用の業務で使えるか/ },
    ...stories,
  ]) {
    test(`${path} fits narrow screens at 200% text size`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 740 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      await page.evaluate(async () => {
        await document.fonts.ready;
        const textElements = [...document.querySelectorAll<HTMLElement>('main *')].filter(
          (element) =>
            [...element.childNodes].some(
              (child) => child.nodeType === Node.TEXT_NODE && child.textContent?.trim()
            )
        );
        const sizes = textElements.map((element) => {
          const style = getComputedStyle(element);
          return [parseFloat(style.fontSize), parseFloat(style.lineHeight)];
        });
        for (const [index, element] of textElements.entries()) {
          const [size, lineHeight] = sizes[index];
          element.style.setProperty('font-size', `${size * 2}px`, 'important');
          if (Number.isFinite(lineHeight)) {
            element.style.setProperty('line-height', `${lineHeight * 2}px`, 'important');
          }
        }
      });

      const target = page.getByRole(role, { name: label }).first();
      if (role === 'link') {
        await target.focus();
        await expect(target).toBeFocused();
      } else {
        await target.scrollIntoViewIfNeeded();
      }
      const dimensions = await target.evaluate((element) => ({
        width: document.documentElement.scrollWidth,
        right: element.getBoundingClientRect().right,
        viewport: innerWidth,
      }));
      expect(dimensions.width).toBeLessThanOrEqual(dimensions.viewport);
      expect(dimensions.right).toBeLessThanOrEqual(dimensions.viewport);
    });
  }
});

test('skip link is visible above the sticky header and moves focus to the content', async ({
  page,
}) => {
  await page.goto('/tep/');
  const skip = page.getByRole('link', { name: 'メインコンテンツへ移動' });
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await skip.click({ trial: true });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await page.keyboard.press('Tab');
  const breadcrumb = page.getByRole('link', { name: 'トップ', exact: true }).first();
  await expect(breadcrumb).toBeFocused();
  await breadcrumb.click({ trial: true });
});

test('open mobile navigation keeps page links out of the tab order', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/');
  const opener = page.getByRole('button', { name: 'モバイルメニューを開く' });
  await opener.focus();
  await page.keyboard.press('Enter');
  const menu = page.getByRole('dialog', { name: 'モバイルナビゲーション' });
  await expect(menu.getByRole('button', { name: 'モバイルメニューを閉じる' })).toBeFocused();
  const menuItems = await menu.getByRole('link').count();
  for (let index = 0; index <= menuItems + 1; index++) {
    await page.keyboard.press('Tab');
    expect(
      await page.evaluate(() => {
        const active = document.activeElement;
        return active === document.body || active?.closest('dialog[open]') !== null;
      })
    ).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(opener).toBeFocused();
  await expect(opener).toHaveAttribute('aria-expanded', 'false');
});

test.describe('Focused links beside the fixed home CTA', () => {
  for (const { width, names } of [
    { width: 320, names: ['対象と費用を見る', '事例を読む', 'FAQをすべて見る'] },
    { width: 1280, names: ['GitHubで使い方を読む'] },
  ]) {
    test(`${width}px: the floating CTA leaves focused links visible`, async ({ page }) => {
      await page.setViewportSize({ width, height: 850 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      const floatingCta = page.locator('#floating-cta');

      for (const name of names) {
        const link = page.getByRole('link', { name, exact: true });
        for (let step = 0; step < 85; step++) {
          await page.keyboard.press('Tab');
          if (await link.evaluate((element) => element === document.activeElement)) break;
        }
        await expect(link).toBeFocused();
        // FAQ は直後の相談欄が画面に入ると追従ボタンを閉じる。
        if (name === 'FAQをすべて見る') {
          await expect(page.locator('#cta')).toBeInViewport();
          await expect(floatingCta).toHaveAttribute('aria-hidden', 'true');
          await expect(link).toBeInViewport();
          continue;
        }
        await expect(floatingCta).toHaveAttribute('aria-hidden', 'false');
        await expect
          .poll(() =>
            link.evaluate((element) => {
              const bar = document.getElementById('floating-cta');
              if (!bar) throw new Error('Floating CTA is missing');
              return element.getBoundingClientRect().bottom - bar.getBoundingClientRect().top;
            })
          )
          .toBeLessThanOrEqual(0);
      }
    });
  }
});

test('the floating CTA can be tabbed to and dismissed without losing focus', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 850 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const floatingCta = page.locator('#floating-cta');
  const contact = floatingCta.getByRole('link', { name: 'テスト導入を相談する' });
  const close = floatingCta.getByRole('button', { name: '閉じる' });
  const previousFocus = page.locator('#cli-detail > summary');
  await expect(previousFocus).toHaveAccessibleName('Grift CLIを試す手順と実行結果を見る');

  for (let step = 0; step < 85; step++) {
    await page.keyboard.press('Tab');
    if (await previousFocus.evaluate((element) => element === document.activeElement)) break;
  }
  await expect(previousFocus).toBeFocused();
  // IntersectionObserver が Tab 順を戻し、表示の切り替えが終わってから次へ移る。
  await expect(floatingCta).toHaveAttribute('aria-hidden', 'false');
  await expect(contact).toBeInViewport();
  await page.keyboard.press('Tab');
  await expect(contact).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(floatingCta).toHaveAttribute('aria-hidden', 'true');
  await expect(previousFocus).toBeFocused();
});

test.describe('All sitemap routes at 390px (WCAG 2.2 AA)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('every published route passes axe', async ({ page, request }) => {
    // 1 回の試験でサイトマップ全体を順に解析するため、通常の単一画面より長く待つ。
    test.slow();
    const paths = await publishedPaths(request);
    expect(paths.length).toBeGreaterThanOrEqual(27);
    for (const path of paths) {
      await preparePageForAxe(page, path);
      const results = await new AxeBuilder({ page }).withTags([...AXE_TAGS]).analyze();
      const blocking = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious'
      );
      expect(blocking, path).toEqual([]);
    }
  });

  test('every published route has exactly one h1 and no horizontal overflow', async ({
    page,
    request,
  }) => {
    const paths = await publishedPaths(request);
    for (const path of paths) {
      await page.goto(path);
      await expect(page.locator('h1'), path).toHaveCount(1);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
      );
      expect(overflow, `${path}: 横スクロール`).toBe(false);
    }
  });

  test('footer links meet 44px touch targets', async ({ page, request }) => {
    const paths = await publishedPaths(request);
    for (const path of paths) {
      await page.goto(path);
      const failures = await page.evaluate(() => {
        const links = [...document.querySelectorAll('footer a')];
        return links.flatMap((link) => {
          const style = getComputedStyle(link);
          if (style.display === 'none' || link.getAttribute('aria-hidden') === 'true') return [];
          const rect = link.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return [];
          if (rect.height < 44) {
            const label = (link.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
            return [`${label} (h=${Math.round(rect.height)})`];
          }
          return [];
        });
      });
      expect(failures, path).toEqual([]);
    }
  });

  test('header mobile menu and primary controls meet 44px touch targets', async ({ page }) => {
    await page.goto('/');
    const menuButton = page.getByRole('button', { name: 'モバイルメニューを開く' });
    const box = await menuButton.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
  });
});

test('white page and outlined document CTA remain distinct without section tints', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  for (const selector of ['body', '#product', 'footer']) {
    await expect(page.locator(selector)).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  }
  const trial = page.locator('#hero .cta-primary');
  const documentCta = page.locator('#hero a[href="/materials/"]');
  await expect(documentCta).toBeVisible();
  await expect(documentCta).toHaveCSS(
    'border-top-color',
    await trial.evaluate((el) => getComputedStyle(el).backgroundColor)
  );
  expect((await documentCta.boundingBox())?.width).toBe((await trial.boundingBox())?.width);
});

test('the title on a column image has an opaque background', async ({ page }) => {
  await page.goto('/ai-estimate-automation/');
  const title = page.locator('.c-head-mv h2');
  await expect(title).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(title).toHaveCSS('background-color', /^rgb\(\d+, \d+, \d+\)$/);
});

for (const width of [375, 1280]) {
  test(`${width}px: reverse Tab brings the output link below the sticky header`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height: 812 });
    await page.goto('/');
    const target = page.locator('#hero a[href="#product-demo"]');
    await page.locator('#hero .cta-primary').focus();
    // A visible scroll position can still hide the preceding link behind the sticky header.
    await target.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top));
    await page.keyboard.press('Shift+Tab');
    await expect(target).toBeFocused();
    await expect(target).toBeInViewport({ ratio: 1 });
    await expect
      .poll(() =>
        target.evaluate(
          (el) =>
            el.getBoundingClientRect().top -
            document.querySelector('header')!.getBoundingClientRect().bottom
        )
      )
      .toBeGreaterThanOrEqual(0);
  });
}
