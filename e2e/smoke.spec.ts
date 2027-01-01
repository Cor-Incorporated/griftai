import { test, expect, type Page } from '@playwright/test';
import { cliKeyNames, keyNamePattern } from '../scripts/lib/cli-key-names.mjs';
import { griftCliDeck } from '../src/config/documents';
import { griftCli } from '../src/config/site';
import { keepTogetherClass } from '../src/lib/nowrap-pins';
import { tepComparisons, tepTerms } from '../src/config/tep';
import siteChrome from '../src/config/site-chrome.json' with { type: 'json' };

test.describe('Landing page smoke tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('page loads with correct title', async ({ page }) => {
    await expect(page).toHaveTitle(/Grift/);
  });

  test('proof section shows the public repository validation figures', async ({ page }) => {
    const proof = page.locator('#proof');
    for (const value of ['117', '22', '23.8%', '7.2%']) {
      await expect(proof).toContainText(value);
    }
  });

  test('hero section is visible with content', async ({ page }) => {
    const hero = page.locator('#hero');
    await expect(hero).toBeVisible();

    // Critical: detect opacity: 0 regression (the blank page bug)
    await expect(hero).toHaveCSS('opacity', '1');

    // Hero heading text is present
    const heading = hero.locator('h1');
    await expect(heading).toBeVisible();
    await expect(heading).not.toBeEmpty();
  });

  test('the top page describes the company and the origin of Grift', async ({ page }) => {
    const proof = page.locator('#social-proof');
    await expect(proof).toContainText('内製化支援の開発ファーム');
    await expect(proof).toContainText('立場を持たないAIやデータを間に置き');
    await expect(page.locator('#about')).toContainText('事実を間に置く');
    expect(await page.content()).not.toContain('福岡のAI実装会社');
  });

  test('the first view does not wait for images and third-party scripts', async ({
    browser,
    isMobile,
    viewport,
  }) => {
    // 回線が遅いと、画像と外部スクリプト（GA4・Clarity）の読み込みが終わるまで window の load が来ない。
    // 2026-09-16〜10 月は、初回の表示処理が load を待っていたため、その間ヒーローが白いままで、
    // スマホのメニューも開かなかった。ここでは読み込みを終わらせずに、最初の画面が出ることを確かめる。
    const context = await browser.newContext({ viewport, isMobile, hasTouch: isMobile });
    const page = await context.newPage();
    await page.route(/\.(?:jpe?g|png|avif|webp|svg)(?:\?|$)/, () => {});
    await page.route(/googletagmanager\.com|clarity\.ms|cloudflareinsights\.com/, () => {});
    // 本番では Cloudflare が Web Analytics の beacon を type="module" で差し込む。module は
    // DOMContentLoaded を待たせるので、beacon を止めると domcontentloaded は来ない。応答の受信から測る
    await page.goto('/', { waitUntil: 'commit' });

    expect(await page.evaluate(() => document.readyState)).not.toBe('complete');
    await expect(page.locator('#hero')).toHaveCSS('opacity', '1', { timeout: 3000 });
    await expect(page.locator('#hero h1')).toBeVisible();

    if (isMobile) {
      await page.locator('#mobile-menu-button').click();
      await expect(page.locator('#mobile-menu')).toBeVisible({ timeout: 3000 });
    }
    expect(await page.evaluate(() => document.readyState)).not.toBe('complete');
    await context.close();
  });

  test('all major sections become visible after scroll animations', async ({ page }) => {
    const sectionIds = [
      '#problem',
      '#agitation',
      '#value',
      '#product',
      '#flow',
      '#pricing',
      '#cta',
    ];

    for (const id of sectionIds) {
      const section = page.locator(id);
      // Scroll into view to trigger IntersectionObserver
      await section.scrollIntoViewIfNeeded();
      // Wait for animation class to apply (opacity transitions to 1)
      await expect(section).toHaveCSS('opacity', '1', { timeout: 3000 });
    }
  });

  test('no section stays at opacity 0 after full page scroll', async ({ page }) => {
    // Scroll to bottom to trigger all animations
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(1000);

    // Check all section-animate elements have become visible
    const sections = page.locator('.section-animate');
    const count = await sections.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const section = sections.nth(i);
      await expect(section).toHaveCSS('opacity', '1', { timeout: 2000 });
    }
  });

  test('fade-in-section elements become visible after scroll', async ({ page }) => {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(1000);

    const fadeIns = page.locator('.fade-in-section');
    const count = await fadeIns.count();

    for (let i = 0; i < count; i++) {
      const el = fadeIns.nth(i);
      await expect(el).toHaveCSS('opacity', '1', { timeout: 2000 });
    }
  });

  test('CTA buttons exist and at least one is visible', async ({ page }) => {
    const ctaLinks = page.locator('a[href*="contact"]:visible');
    // At least one CTA link should be visible (hero CTA, mid-page, or floating)
    await expect(ctaLinks.first()).toBeVisible();
  });

  test('primary CTAs include Cor intent query params', async ({ page }) => {
    // Header nav CTA is hidden on mobile viewports, so match visible CTAs only
    const intentCtas = page.locator('a[href*="intent="]:visible');
    await expect(intentCtas.first()).toBeVisible();

    const href = await intentCtas.first().getAttribute('href');
    // 2026-10 以降、LP が送る intent は grift-team-beta（Grift のテスト導入・CLI の相談）だけ。
    expect(href).toMatch(/intent=grift-team-beta/);
    expect(href).toContain('source=');
    expect(href).toContain('utm_source=grift');
  });

  test('homepage contact CTAs use Cor AI reception', async ({ page }) => {
    const contactLinks = page.locator('a[href*="cor-jp.com/contact/"]');
    const hrefs = await contactLinks.evaluateAll((links) =>
      links
        .filter((link) => !link.closest('nav[aria-label="サイト切替"]'))
        .map((link) => link.getAttribute('href') ?? '')
    );

    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) {
      expect(href).toContain('https://cor-jp.com/contact/chat/?');
    }
  });

  test('navigation header is visible', async ({ page }) => {
    const header = page.locator('header');
    await expect(header).toBeVisible();
  });

  test('footer is visible', async ({ page }) => {
    const footer = page.locator('footer');
    await footer.scrollIntoViewIfNeeded();
    await expect(footer).toBeVisible();
  });

  test('page does not create horizontal overflow', async ({ page }) => {
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);
  });

  test('philosophy links stay within the viewport with increased text spacing', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 450 });
    await page.addStyleTag({
      content: `
        main * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
        main p { margin-bottom: 2em !important; }
      `,
    });
    const philosophyLinks = page.locator('#value').getByRole('link', { name: /Griftの思想を/ });
    await expect(philosophyLinks).toHaveCount(2);
    await philosophyLinks.last().scrollIntoViewIfNeeded();
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBe(clientWidth);
  });

  test('reduced motion still reveals animated content', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

    const hiddenAnimated = await page
      .locator('.section-animate, .fade-in-section')
      .evaluateAll(
        (elements) => elements.filter((element) => getComputedStyle(element).opacity === '0').length
      );

    expect(hiddenAnimated).toBe(0);
    await context.close();
  });
});

test.describe('First view for agency sales and in-house hiring teams (2026-10-26)', () => {
  test('the first view names the reader and offers the trial and the deck', async ({ page }) => {
    // 広告や直接アクセスで来た人は、最初の画面だけを見て残るかどうかを決める
    await page.goto('/');
    const viewportHeight = page.viewportSize()?.height ?? 0;
    const hero = page.locator('#hero');
    await expect(hero.getByText(/人材紹介会社・SESの営業や自社の採用担当/)).toBeVisible();
    await expect(hero.locator('h1')).toContainText('推薦理由が書けない');
    await expect(hero).toContainText(/候補者がGriftで.*集計し、共有する記録を選びます/);
    await expect(hero).toContainText(/テストの変更件数.*不具合.*本人の工夫を推薦文に/);
    for (const locator of [
      hero.locator('a[href*="intent=grift-team-beta"]'),
      hero.locator('a[href="/materials/"]'),
    ]) {
      await expect(locator).toBeVisible();
      const box = await locator.boundingBox();
      expect(box, 'CTA is rendered').not.toBeNull();
      expect((box?.y ?? Infinity) + (box?.height ?? 0)).toBeLessThanOrEqual(viewportHeight);
    }
  });

  test('the English introduction explains how a candidate can inform a referral', async ({
    page,
  }) => {
    await page.goto('/en/');
    const hero = page.locator('#hero');
    await expect(hero).toContainText('For staffing and in-house hiring teams');
    await expect(hero).toContainText(/Candidates run Grift.*choose what to share/);
    await expect(hero).toContainText(/test changes.*ask what bug.*their answer in your referral/);
    await expect(hero).toContainText('Recruiter interface in development');
  });

  test('the report is beside the hero and CLI commands are optional', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#hero #product-demo')).toHaveCount(0);
    const sample = page.locator('#product #product-demo');
    await expect(sample).toBeVisible();
    await expect(sample).toContainText('サンプルリポジトリの実行結果');
    await expect(sample).toContainText(griftCli.sampleNote);
    await expect(sample).toContainText('本人が名乗ったIDに同意の記録がある場合に限ります');
    await expect(sample).toContainText(/本人の変更\s*58\s*件\s*／\s*検出60件/);
    for (const value of ['サーバー側 28件', 'テスト 23件', '文書 7件', '23か月すべて']) {
      await expect(sample).toContainText(value);
    }
    await expect(page.locator('#hero pre')).toHaveCount(0);
    await expect(page.locator('#cli-detail pre')).toBeHidden();
    await expect(page.locator('#product-demo details p')).toBeHidden();
    await sample.locator('summary').click();
    await expect(sample.locator('details p')).toBeVisible();
    await expect(sample.locator('details p')).toContainText('本番の変更28件');
    await expect(sample.locator('details p')).toContainText('記録は0件');
    await expect(sample.locator('details p')).toContainText('履歴に残らない仕事');
    const guide = sample.locator('a[href="/tep/#what-test"]');
    await expect(guide).toBeVisible();
    await guide.click();
    await expect(page.locator('#what-test')).toBeInViewport();
    await expect(page.locator('#what-test')).toContainText('テスト併修率');
  });

  test('the first screen gives the offer and labels the latest PDF before download', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const hero = page.locator('#hero');
    for (const value of [
      '無償',
      '個別にご案内',
      '営業・採用向け画面は準備中',
      'テスト導入を相談する',
      '資料をダウンロード',
    ]) {
      await expect(hero.getByText(value)).toBeInViewport({ ratio: 1 });
    }
    const deck = hero.locator('a[href="/materials/"]');
    const example = hero.locator('a[href="#product-demo"]');
    await expect(example).toBeInViewport({ ratio: 1 });
    await expect(hero.locator('a').first()).toHaveAttribute('href', '#product-demo');
    expect((await example.boundingBox())!.y).toBeLessThan((await deck.boundingBox())!.y);
    await expect(deck).toHaveAccessibleDescription(griftCliDeck.note);
    await expect(hero.locator('#deck-note')).toBeVisible();
    await expect(hero.locator('#deck-note')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#pricing')).toContainText('人材紹介会社、SES企業、自社開発企業');
    await expect(page.locator('#pricing')).toContainText('2027年の提供開始を目指しています');
    await expect(page.locator('#pricing')).toContainText('価格は決まっていません');
    await expect(page.locator('#pricing')).not.toContainText('内製化を進める企業の推進担当');
    await page.setViewportSize({ width: 320, height: 800 });
    await expect(hero.locator('#deck-note')).toBeInViewport({ ratio: 1 });
    const lines = await deck.evaluate((link) => {
      const range = document.createRange();
      range.selectNodeContents(link);
      return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
    });
    expect(lines, '320pxの資料ボタンでページ数の末尾だけが次の行に残る').toBe(1);
  });

  test('the short overview preserves incoming anchors and separates the technical glossary', async ({
    page,
  }) => {
    await page.goto('/');
    const blocks = [
      'hero',
      'product-demo',
      'scenarios',
      'about',
      'compare',
      'flow',
      'pricing',
      'company-and-contact',
    ];
    const ids = await page
      .locator('main [id]')
      .evaluateAll(
        (elements, keys) => elements.map((element) => element.id).filter((id) => keys.includes(id)),
        blocks
      );
    expect(ids).toEqual(blocks);
    for (const id of [
      'value',
      'social-proof',
      'problem',
      'agitation',
      'service-message',
      'for-sales',
      'for-hiring',
      'for-engineers',
      'proof',
      'reading',
      'faq',
      'cta',
    ]) {
      await expect(page.locator(`main #${id}`)).toHaveCount(1);
    }
    await expect(page.locator('#product')).not.toContainText('手戻り率');
    await expect(page.locator('#about a[href="/tep/"]')).toBeVisible();
    await expect(page.locator('#value h3')).toHaveText('Griftの3つの約束');
    await expect(page.locator('#value > ul > li')).toHaveCount(3);
    await expect(page.locator('#faq details')).toHaveCount(3);
    await expect(page.locator('#faq details[open]')).toHaveCount(0);
    await expect(page.locator('#reading a[href="/articles/"]')).toHaveCount(1);
    for (const source of ['hero', 'mid', 'pricing-trial', 'final', 'floating']) {
      await expect(
        page.locator(`main a[href*="intent=grift-team-beta&source=grift-lp-${source}&"]`)
      ).toHaveCount(1);
    }
  });

  test('the page ends with one closing CTA', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('a[href*="source=grift-lp-final"]')).toHaveCount(1);
  });
});

test.describe('Key pages load correctly', () => {
  const pages = [
    { path: '/', titlePattern: /Grift/ },
    { path: '/tep/', titlePattern: /TEP/ },
    { path: '/pricing/', titlePattern: /料金|Grift/ },
    { path: '/faq/', titlePattern: /質問|FAQ|Grift/ },
    { path: '/contact/', titlePattern: /相談|お問い合わせ|Grift/ },
  ];

  for (const { path, titlePattern } of pages) {
    test(`${path} loads with correct title`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page).toHaveTitle(titlePattern);
    });
  }

  test('contact page provides AI reception and phone CTAs', async ({ page }) => {
    await page.goto('/contact/');

    const aiReception = page.getByRole('link', { name: 'Cor.株式会社のAI受付へ' });
    await expect(aiReception).toHaveAttribute(
      'href',
      /https:\/\/cor-jp\.com\/contact\/chat\/\?intent=grift-team-beta/
    );

    const phone = page.getByRole('link', { name: '電話（050-1792-9351）で相談する' });
    await expect(phone).toHaveAttribute('href', 'tel:05017929351');
  });
});

// 範囲の中の段落で、行頭に来た句点・読点・閉じ括弧・閉じかぎ括弧を集める（日本語の行頭禁則）。
async function lineStartPunctuation(page: Page, selector: string): Promise<string[]> {
  return page.locator(selector).evaluate((root) => {
    const bad = '。、，．）」』】';
    const found: string[] = [];
    for (const paragraph of root.querySelectorAll('p, li, dd')) {
      const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
      let previousTop: number | null = null;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent ?? '';
        for (let index = 0; index < text.length; index += 1) {
          if (!text[index].trim()) continue;
          const range = document.createRange();
          range.setStart(node, index);
          range.setEnd(node, index + 1);
          const box = range.getClientRects()[0];
          if (!box || box.width < 0.5) continue;
          const startsLine = previousTop !== null && box.top > previousTop + box.height * 0.5;
          if (startsLine && bad.includes(text[index]))
            found.push(text.slice(Math.max(0, index - 8), index + 4));
          previousTop = box.top;
        }
      }
    }
    return found;
  });
}

test.describe('Grift CLI positioning (2026-10)', () => {
  test('home shows the CLI usage example and links to the public repository', async ({ page }) => {
    await page.goto('/');
    await page.locator('#cli-detail summary').click();
    const demo = page.locator('#cli-output');
    await expect(demo).toBeVisible();
    await expect(demo).toContainText(griftCli.installCommand);
    await expect(demo).toContainText(griftCli.firstRunCommand);
    await expect(page.locator('#pricing')).toContainText(`v${griftCli.version}`);
    await expect(demo).toContainText('grift verify');

    const github = page.locator('#hero a[href="https://github.com/Cor-Incorporated/grift-cli"]');
    await expect(github.first()).toBeVisible();
  });

  test('home labels the stable release and fictional output example', async ({ page }) => {
    await page.goto('/');
    const pricing = page.locator('#pricing');
    await expect(pricing).toContainText(griftCli.releaseNote);
    await expect(pricing).not.toContainText('alpha');
    await expect(page.locator('#product-demo')).toContainText(griftCli.sampleNote);
  });

  for (const path of ['/', '/en/']) {
    test(`home pairs test counts and explores all four CLI options at ${path}`, async ({
      page,
    }) => {
      await page.goto(path);
      const sample = page.locator('#product-demo');
      await expect(sample.locator('dd')).toHaveText([/0\s*\/\s*28/, /23/]);
      const [first, second] = await sample
        .locator('dd')
        .evaluateAll((cells) => cells.map((cell) => Math.round(cell.getBoundingClientRect().top)));
      expect(first).toBe(second);
      await expect(sample.locator('h2')).toContainText(/[?？]/);
      const prefix = path === '/' ? '' : '/en';
      await expect(page.locator(`#problem a[href^="${prefix}/column/story-"]`)).toHaveCount(5);
      await page.locator('#cli-detail summary').click();
      const demo = page.locator('#cli-output');
      await expect(demo.locator(`a[href="${prefix}/faq/#windows"]`)).toBeVisible();
      for (const key of [
        'installCommand',
        'firstRunCommand',
        'tryCommand',
        'multiRepoCommand',
        'verifyCommand',
      ] as const) {
        await expect(demo).toContainText(griftCli[key]);
      }
      await expect(demo.locator('input[type="radio"]')).toHaveCount(4);
      await expect(demo.getByTestId('fact-sheets')).toBeVisible();
      await expect(demo.getByTestId('output-viewpoints')).toBeVisible();
      await demo.locator('input[value="2"]').check();
      await expect(demo.getByTestId('fact-sheets')).toBeHidden();
      const table = demo.getByTestId('project-comparison');
      await expect(table).toBeVisible();
      await expect(table.locator('dt')).toHaveCount(11);
      await expect(table.locator('dd')).toHaveCount(11);
      await expect(table).toContainText('58 / 81');
      await expect(demo.getByText(griftCli.outputCommand, { exact: true })).toBeVisible();
      await expect(demo.getByText(griftCli.csvCommand, { exact: true })).toBeVisible();
      await demo.locator('input[value="3"]').check();
      await expect(table).toBeHidden();
      await expect(demo.getByText(griftCli.dryRunCommand, { exact: true })).toBeVisible();
      await expect(demo.getByTestId('privacy-checks').locator('li')).toHaveCount(5);
      await demo.locator('input[value="4"]').check();
      await expect(demo.getByTestId('privacy-checks')).toBeHidden();
      await expect(demo.getByText(griftCli.fullCommand, { exact: true })).toBeVisible();
      await expect(demo.locator('#cli-results h4:visible')).toHaveCount(4);
      await expect(demo.locator('#cli-results dl[aria-label]:visible dt')).toHaveCount(7);
    });
  }

  // 2026-12-09: 幅 375 で「出力の例」の表が横に切れて読めなかった。
  // 幅ごとに、9 項目がどの並びで出るか（縦に積む・左右に並べる）と、割れてはいけない塊を確かめる。
  // 項目名と値の組（source の順）。組が崩れる変更を見つける。
  // 2026-12-22: v1.0.2a1 の表は 9 列で、広い画面でも 1 行に並べると切れるため、表の並びはやめた。
  // 2026-12-27: v1.1.1 の「対象プロジェクト一覧」の 7 列に変えた（実物は tests/fixtures/grift-me-sample/me.md.txt）。
  const OUTPUT_EXAMPLE_ROWS = [
    ['リポジトリ', 'my-app'],
    ['言語', 'py'],
    ['実変更(期間)', '58 (24-01..25-11)'],
    ['主要領域(2区分)', 'サーバー処理(48%), 文書(12%)'],
    ['テスト併修(+単独)', '0%(+23)'],
    ['粒度中央値 / 既存改修', '18行・2file / 改修84%'],
    ['履歴構造', 'linear'],
  ] as const;

  // 並びは、画面の幅でなく、置かれた箱の幅（rem）で切り替わる。文字を 200% にしても切れない。
  for (const { width, scale, mode } of [
    { width: 320, scale: 100, mode: 'stack' },
    { width: 375, scale: 100, mode: 'stack' },
    { width: 768, scale: 100, mode: 'side' },
    { width: 1200, scale: 100, mode: 'side' },
    { width: 1260, scale: 100, mode: 'side' },
    { width: 1280, scale: 100, mode: 'side' },
    { width: 1440, scale: 100, mode: 'side' },
    { width: 1280, scale: 200, mode: 'side' },
    { width: 1440, scale: 200, mode: 'side' },
  ] as const) {
    test(`home output example is readable at ${width}px with ${scale}% text`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      if (scale !== 100) {
        // 後から走る処理に上書きされないよう、!important の style で入れる
        await page.addStyleTag({ content: `html { font-size: ${scale}% !important; }` });
      }
      await page.evaluate(async () => {
        await document.fonts.ready;
      });

      await page.locator('#cli-detail summary').click();
      await page.locator('#cli-output input[value="4"]').check();
      const demo = page.locator('#cli-output');
      const list = demo.locator('dl[aria-label="grift me の実行結果の表"]');
      await expect(list).toBeVisible();
      await expect(list.locator('dt')).toHaveCount(OUTPUT_EXAMPLE_ROWS.length);
      await expect(list.locator('dd')).toHaveCount(OUTPUT_EXAMPLE_ROWS.length);
      await expect(page.locator('#cli-output [role="region"][tabindex="0"]')).toHaveCount(0);

      const tokenSelector = `span.${keepTogetherClass.split(' ').join('.')}`;
      const result = await demo.evaluate(
        (root, [viewport, tokens, percent, rows]) => {
          const problems: string[] = [];
          const rect = (element: Element) => element.getBoundingClientRect();
          const text = (element: Element) =>
            (element.textContent ?? '').replace(/\s+/g, ' ').trim();
          const figure = root.querySelector('figure') ?? root;
          const dl = root.querySelector('dl[aria-label]') as HTMLElement;
          const dts = [...dl.querySelectorAll('dt')];
          const dds = [...dl.querySelectorAll('dd')];

          // 箱の幅（rem）で、縦に積むか、左右に並べるかが決まる
          const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
          const boxWidth = (dl.parentElement as HTMLElement).getBoundingClientRect().width;
          const layout = boxWidth >= 32 * rem ? 'side' : 'stack';

          if (percent === 100 && document.documentElement.scrollWidth > viewport + 1)
            problems.push('横スクロールが出る');
          if (figure.scrollWidth > figure.clientWidth + 1) problems.push('枠の中で切れる');
          const frame = rect(figure);
          for (const element of [...dts, ...dds]) {
            const box = rect(element);
            const name = text(element).slice(0, 16);
            if (box.left < frame.left - 0.5 || box.right > frame.right + 0.5)
              problems.push(`${name}: 枠の外`);
            if (element.scrollWidth > element.clientWidth + 1)
              problems.push(`${name}: 中身が切れる`);
          }

          // 項目名と値の組が、source の順のまま、同じ行・同じ列で対になる
          rows.forEach(([label, value], index) => {
            if (text(dts[index]) !== label)
              problems.push(`項目名 ${index + 1} が違う: ${text(dts[index])}`);
            if (text(dds[index]) !== value)
              problems.push(`値 ${index + 1} が違う: ${text(dds[index])}`);
          });
          dts.forEach((dt, index) => {
            const dd = dds[index];
            const name = text(dt).slice(0, 16);
            if (layout === 'stack' && rect(dd).top < rect(dt).bottom - 1)
              problems.push(`${name}: 狭い箱では項目名の下に値を置く`);
            if (layout === 'side' && rect(dd).left < rect(dt).right)
              problems.push(`${name}: 中くらいの箱では項目名の右に値を置く`);
            if (layout === 'side' && rect(dd).top >= rect(dt).bottom)
              problems.push(`${name}: 中くらいの箱では値は項目名と同じ行`);
          });
          // 割れてはいけない塊（コマンドの引数・版・日付・数字と単位）が、行をまたいでいないこと。
          // 個数も見る（class を外した塊が黙って対象から落ちないように）。文字 200% では、箱より広い塊は中で割れてよい
          const spans = [...root.querySelectorAll(tokens)];
          if (percent === 100) {
            if (spans.length < 20)
              problems.push(`割れない塊が少ない: ${spans.length} 個（最低 20）`);
            for (const span of spans) {
              const lineHeight = parseFloat(getComputedStyle(span).lineHeight);
              if (Number.isFinite(lineHeight) && rect(span).height > lineHeight * 1.5)
                problems.push(`${span.textContent?.slice(0, 24)}: 行をまたぐ`);
            }
          }
          return { problems, layout };
        },
        [width, tokenSelector, scale, OUTPUT_EXAMPLE_ROWS] as const
      );
      expect(result.problems).toEqual([]);
      expect(result.layout).toBe(mode);

      // 行頭に、句点・読点・閉じ括弧・閉じかぎ括弧が来ない（割れない塊の直後で、禁則が外れていないこと）
      if (scale === 100) expect(await lineStartPunctuation(page, '#cli-output')).toEqual([]);
    });
  }

  // 2026-12-09: 幅 320px で、運営会社の札の「OSSの開発・運用実績」が、ロゴの横の細い列（1 行 8 字ほど）に押し込まれていた。
  for (const width of [320, 375]) {
    test(`home company OSS card keeps its text column readable at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const item = page.locator('#social-proof li').filter({ hasText: 'OSSの開発・運用実績' });
      const emWidth = await item
        .locator('p')
        .nth(1)
        .evaluate(
          (element) =>
            element.getBoundingClientRect().width / parseFloat(getComputedStyle(element).fontSize)
        );
      expect(emWidth).toBeGreaterThanOrEqual(12);
      // 480px 未満は、ロゴの下に文字を置く（旧の横並びのまま閾値だけ満たす変更を見つける）
      const logo = await item.locator('img').boundingBox();
      const body = await item.locator('p').nth(1).boundingBox();
      expect(body?.y ?? 0).toBeGreaterThanOrEqual((logo?.y ?? 0) + (logo?.height ?? 0) - 1);
    });
  }

  // 2026-12-09: 幅 320px で、運営会社の札の ISMS の日付が「2026年11月 / 7日から…」のように行の途中で割れていた。
  for (const width of [320, 375]) {
    test(`home company dates stay whole at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const tokenSelector = `span.${keepTogetherClass.split(' ').join('.')}`;
      const item = page.locator('#social-proof li').filter({ hasText: 'ISO/IEC' });
      for (const date of ['2026年11月7日', '2029年11月7日']) {
        const token = item.locator(tokenSelector).filter({ hasText: date });
        await expect(token).toHaveCount(1);
        await expect(token).toBeVisible();
      }
      const fukuoka = page.locator('#social-proof li').filter({ hasText: 'Made In Local' });
      const select = fukuoka.locator(tokenSelector).filter({ hasText: '企業100選 2026-2027' });
      await expect(select).toHaveCount(1);
      await expect(select).toBeVisible();
      const tokens = page.locator(`#social-proof ${tokenSelector}`);
      const split = await tokens.evaluateAll((spans) =>
        spans
          .filter((span) => {
            const lineHeight = parseFloat(getComputedStyle(span).lineHeight);
            return span.getBoundingClientRect().height > lineHeight * 1.5;
          })
          .map((span) => span.textContent)
      );
      expect(split).toEqual([]);
      expect(await lineStartPunctuation(page, '#social-proof')).toEqual([]);
    });
  }

  test('home publishes the CLI version in its software structured data', async ({ page }) => {
    await page.goto('/');
    const blocks = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((nodes) => nodes.map((node) => JSON.parse(node.textContent ?? '{}')));
    const software = blocks.find((block) => block['@type'] === 'SoftwareApplication');
    expect(software?.softwareVersion).toBe(griftCli.version);
  });

  test('home no longer offers the withdrawn plans or contract-dev CTA', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Team Beta')).toHaveCount(0);
    await expect(page.getByText('Estimate Audit')).toHaveCount(0);
    await expect(page.getByText('プライベートベータ')).toHaveCount(0);
    await expect(page.locator('a[href*="intent=grift-paid-trial"]')).toHaveCount(0);
    await expect(page.locator('a[href*="intent=estimate-audit"]')).toHaveCount(0);
    await expect(page.locator('a[href*="intent=contract-dev"]')).toHaveCount(0);
    await expect(page.locator('a[href="/team-beta/"], a[href="/estimate-audit/"]')).toHaveCount(0);
  });

  test('the trial CTA announces a consultation', async ({ page }) => {
    for (const path of ['/', '/tep/', '/pricing/', '/faq/', '/contact/']) {
      await page.goto(path);
      await expect(page.getByText(/試行/)).toHaveCount(0);
    }
    await page.goto('/');
    const heroCta = page.locator('#hero a[href*="intent=grift-team-beta"]');
    await expect(heroCta).toHaveText('テスト導入を相談する');
  });

  test('home links to the articles on Grift philosophy', async ({ page }) => {
    await page.goto('/');
    for (const url of [
      'https://qiita.com/terisuke/items/c6bb68b3af0db3d43bb1',
      'https://note.com/cor_instrument/n/nd58ba0955317',
    ]) {
      await expect(page.locator(`#value a[href="${url}"]`)).toBeVisible();
      await expect(page.locator(`footer a[href="${url}"]`)).toHaveCount(1);
    }
  });

  test('the reading section leads to the articles and columns before pricing', async ({ page }) => {
    await page.goto('/');
    const reading = page.locator('#reading');
    await expect(reading.locator('a[href^="https://qiita.com/"]')).toHaveCount(1);
    await expect(reading.locator('a[href^="https://note.com/"]')).toHaveCount(1);
    await expect(reading.locator('a[href="/column/"]')).toHaveCount(1);
    const readingTop = (await reading.boundingBox())?.y ?? Infinity;
    const pricingTop = (await page.locator('#pricing').boundingBox())?.y ?? -Infinity;
    expect(readingTop).toBeLessThan(pricingTop);
  });

  test('header links to the columns', async ({ page, isMobile }) => {
    await page.goto('/');
    if (isMobile) {
      await page.locator('#mobile-menu-button').click();
      await expect(page.locator('#mobile-menu a[href="/column/"]')).toBeVisible();
    } else {
      await expect(page.locator('#site-header a[href="/column/"]')).toBeVisible();
    }
  });

  test('tablet width uses the menu button instead of squeezing the header links', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 820, height: 1000 });
    await page.goto('/');
    await expect(page.locator('#mobile-menu-button')).toBeVisible();
    await expect(page.locator('#site-header a[href="/column/"]')).toBeHidden();
  });
});

test.describe('Grift stories (fictional) and card links', () => {
  const storyPaths = [
    '/column/story-recommendation-reason/',
    '/column/story-inhouse-hiring-interview/',
    '/column/story-java-5-years/',
    '/column/story-ai-activity/',
    '/column/story-score-cutoff/',
  ];

  test('each problem card on the top page links to its story', async ({ page }) => {
    await page.goto('/');
    const hrefs = await page
      .locator('#problem a')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
    expect(hrefs).toEqual(storyPaths);
  });

  test('story pages say they are fiction and link back to the columns', async ({ page }) => {
    for (const path of storyPaths) {
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.getByText('登場する会社・人物・数値は架空です。')).toBeVisible();
      await expect(page.locator('article a[href="/column/"]').first()).toBeVisible();
    }
  });

  test('the column index lists the stories', async ({ page }) => {
    await page.goto('/column/');
    for (const path of storyPaths) {
      await expect(page.locator(`#story-heading ~ ul a[href="${path}"]`)).toHaveCount(1);
    }
  });

  test('the sitemap includes the stories', async ({ request }) => {
    const sitemap = await (await request.get('/sitemap-0.xml')).text();
    for (const path of storyPaths) {
      expect(sitemap).toContain(`${path}</loc>`);
    }
  });

  test('pricing and company cards respond to a click anywhere on the card', async ({ page }) => {
    // カードの説明文のあたり（中央）を押しても、リンクに当たることを確かめる。
    const cards = [
      { path: '/', selector: '#pricing article' },
      { path: '/pricing/', selector: 'article:has(a[href*="intent=grift-team-beta"])' },
      { path: '/', selector: '#social-proof li:has(a[href*="madeinlocal.jp"])' },
      { path: '/', selector: '#social-proof li:has(a[href*="engineer-cafe-navigator"])' },
    ];
    for (const { path, selector } of cards) {
      await page.goto(path);
      const card = page.locator(selector).first();
      await card.scrollIntoViewIfNeeded();
      const hitsLink = await card.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        const hit = document.elementFromPoint(
          rect.left + rect.width / 2,
          rect.top + rect.height / 2
        );
        return Boolean(hit?.closest('a[href]'));
      });
      expect(hitsLink, `${path} ${selector}`).toBe(true);
    }
  });
});

test.describe('Article author, key points and the downloadable deck (2026-10)', () => {
  const columnPaths = ['/ai-estimate-automation/', '/requirement-definition-ai/'];
  const deckHref = '/downloads/grift-cli-overview.pdf';

  test('the deck PDF is not a static asset anymore (Pages redirects it)', async ({ request }) => {
    // 資料の PDF は公開の場所に置かず、前の URL は _redirects（302）で資料請求のページへ転送する。
    // astro preview は _redirects を処理しないため、ここでは「静的ファイルが無いこと」だけを確かめ、
    // 転送ルール自体は tests/unit/redirects.test.ts が検査する。
    const response = await request.get(deckHref);
    expect(response.status()).toBe(404);
  });

  test('the top page offers the deck from the hero and the final CTA', async ({ page }) => {
    await page.goto('/');
    // ヒーローの資料ボタンは資料請求のページへ案内する。トップの最後のフォームも残す
    const deckEntry = page.locator('#hero a[href="/materials/"]');
    await expect(deckEntry).toBeVisible();
    const target = page.locator('#cta #document-request');
    await expect(target).toHaveCount(1);
    await expect(page.locator('#document-request')).toHaveCount(1);
    await expect(target.locator('form[action="/api/contact/document-request"]')).toHaveCount(1);
    // フォームを通さずに PDF を開くリンクは置かない
    await expect(page.locator('a[href*=".pdf"]')).toHaveCount(0);
  });

  test('pricing, faq, contact and the TEP page end with the deck download', async ({ page }) => {
    for (const path of ['/pricing/', '/faq/', '/contact/', '/tep/']) {
      await page.goto(path);
      await expect(
        page.locator('[data-testid="document-download"] form[data-document-request]')
      ).toHaveCount(1);
      await expect(page.locator('a[href*=".pdf"]')).toHaveCount(0);
    }
  });

  test('columns show key points, the author and that they are not Grift features', async ({
    page,
  }) => {
    for (const path of columnPaths) {
      await page.goto(path);
      await expect(page.getByTestId('key-points')).toContainText('この記事でわかること');
      const author = page.getByTestId('article-author');
      await expect(author).toContainText('寺田 康佑');
      await expect(author).toContainText('Cor.株式会社');
      await expect(author.locator('a[href="https://note.com/cor_instrument"]')).toHaveCount(1);
      await expect(page.getByTestId('development-column-note')).toContainText(
        'Griftの機能ではありません'
      );
      // 受託開発の解説記事では Grift の資料を配らない（ADR-0008）
      await expect(page.getByTestId('document-download')).toHaveCount(0);
      await expect(page.locator('#document-request')).toHaveCount(0);
    }
  });

  test('stories show the author and the deck', async ({ page }) => {
    await page.goto('/column/story-java-5-years/');
    await expect(page.getByTestId('article-author')).toContainText('寺田 康佑');
    await expect(
      page.locator('[data-testid="document-download"] form[data-document-request]')
    ).toHaveCount(1);
  });

  test('the article author is the founder Person shared with cor-jp.com', async ({ page }) => {
    await page.goto('/column/story-java-5-years/');
    const blocks = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((nodes) => nodes.map((node) => JSON.parse(node.textContent ?? '{}')));
    const article = blocks.find((block) => block['@type'] === 'Article');
    expect(article?.author?.['@id']).toBe('https://cor-jp.com/#person-kousuke-terada');
    expect(article?.publisher).toEqual({ '@id': 'https://griftai.org/#organization' });
    const person = blocks.find((block) => block['@type'] === 'Person');
    expect(person?.sameAs).toContain('https://note.com/cor_instrument');
  });
});

test.describe('TEP page and plain words (2026-10)', () => {
  // 本文に出さない CLI のキー名。ソースの検査（scripts/check-plain-terms.mjs）と同じ規則で、config/tep.ts の値から作る
  const keyNames = cliKeyNames(
    [...tepTerms, ...tepComparisons].flatMap((item) => [
      item.cli,
      ...('cliNote' in item && item.cliNote ? [item.cliNote] : []),
    ])
  );

  test('the TEP page follows the reader-first outline in order', async ({ page }) => {
    const response = await page.goto('/tep/');
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveText('git履歴から、確かめられる事実を取り出す方法');
    // アウトライン（目次と同じ読み順の項目）は見出しに紐づく section。
    // 資料請求フォームの section#document-request は見出しを持たないアンカーなので数えない
    const ids = await page
      .locator('main section[id][aria-labelledby]')
      .evaluateAll((sections) => sections.map((section) => section.id));
    expect(ids).toEqual(['why', 'what', 'how', 'not', 'compare', 'use', 'next']);
    // サンプルであることを先に書く
    await expect(page.locator('#use figure figcaption')).toContainText(
      'サンプルデータで照合すると'
    );
  });

  test('the TEP page keeps the document-request form anchor outside the outline', async ({
    page,
  }) => {
    await page.goto('/tep/');
    // 資料請求フォーム（#188）は /tep のアウトライン項目ではなく、DocumentDownload の中の
    // フォームへのアンカーとして置かれる。ページで一意で、フォームの受け先が付随する
    const requestForm = page.locator('[data-testid="document-download"] > #document-request');
    await expect(requestForm).toHaveCount(1);
    await expect(requestForm.locator('form[action="/api/contact/document-request"]')).toHaveCount(
      1
    );
  });

  test('the glossary is folded and shows CLI names in the layout for each width', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/tep/');
    const terms = page.locator('details#terms');
    await expect(terms).not.toHaveAttribute('open', /.*/);
    await terms.locator('summary').click();
    // スマホでは表の代わりに積んだ一覧を見せる。見えている方に CLI の名前とサイトの用語がある
    const shown = isMobile ? terms.locator('dl') : terms.locator('table');
    await expect(shown).toBeVisible();
    await expect(shown).toContainText('surface_profile');
    await expect(shown).toContainText('テスト併修率');
  });

  test('a link to /tep/#terms opens the glossary', async ({ page }) => {
    await page.goto('/tep/#terms');
    await expect(page.locator('details#terms')).toHaveAttribute('open', '');
  });

  test('the TEP page names the founder as the Article author', async ({ page }) => {
    await page.goto('/tep/');
    const blocks = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((nodes) => nodes.map((node) => JSON.parse(node.textContent ?? '{}')));
    const article = blocks.find((block) => block['@type'] === 'Article');
    expect(article?.author?.['@id']).toBe('https://cor-jp.com/#person-kousuke-terada');
    await expect(page.getByTestId('article-author')).toContainText('寺田 康佑');
  });

  test('the top page and the FAQ link to the TEP page', async ({ page, isMobile }) => {
    await page.goto('/');
    await expect(page.locator('#about a[href="/tep/"]')).toHaveCount(1);
    await expect(page.locator('#product a[href="/tep/#what-test"]')).toHaveCount(1);
    if (isMobile) {
      await page.locator('#mobile-menu-button').click();
      await expect(page.locator('#mobile-menu a[href="/tep/"]')).toBeVisible();
    } else {
      await expect(page.locator('#site-header a[href="/tep/"]')).toBeVisible();
    }
    await page.goto('/faq/');
    await expect(page.locator('#about-grift a[href="/tep/"]')).toHaveCount(1);
  });

  test('the top page lists observations in plain words', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#product')).toContainText(
      'テストも一緒に変えた割合（テスト併修率）'
    );
  });

  test('published pages other than /tep/ show no CLI key names', async ({ page, request }) => {
    expect(keyNames.length).toBeGreaterThan(0);
    const sitemap = await (await request.get('/sitemap-0.xml')).text();
    const paths = [...sitemap.matchAll(/<loc>https?:\/\/[^/<]+(\/[^<]*)<\/loc>/g)]
      .map((match) => match[1])
      .filter((path) => path !== '/tep/' && path !== '/en/tep/');
    expect(paths).toContain('/');
    expect(paths).toContain('/faq/');
    for (const path of paths) {
      await page.goto(path);
      // body の文字には、ページ本文と body の中の構造化データ（トップの SoftwareApplication など）が入る
      const text = (await page.locator('body').textContent()) ?? '';
      for (const name of keyNames) {
        expect(text, `${path} shows ${name}`).not.toMatch(keyNamePattern(name));
      }
    }
  });

  test('articles and news show published entries and hide drafts', async ({ page }) => {
    await page.goto('/articles/');
    await expect(page.getByRole('heading', { level: 1, name: '記事' })).toBeVisible();
    await expect(
      page.getByRole('link', { name: /gitの履歴から確かめられる事実を取り出す/ })
    ).toBeVisible();
    await expect(page.getByText('下書きの記事です')).toHaveCount(0);
    await expect(page.getByText('この下書きは公開ページに出ません。')).toHaveCount(0);

    const draftArticle = await page.goto('/articles/draft-article/');
    expect(draftArticle?.status()).toBe(404);

    await page.goto('/news/');
    await expect(page.getByRole('heading', { level: 1, name: 'お知らせ' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Grift CLIを公開しています/ })).toBeVisible();
    await expect(page.getByText('下書きのお知らせです')).toHaveCount(0);

    const draftNews = await page.goto('/news/draft-news/');
    expect(draftNews?.status()).toBe(404);

    await page.goto('/articles/git-history-facts/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'gitの履歴から確かめられる事実を取り出す'
    );
    await expect(page.getByTestId('article-author')).toContainText('寺田 康佑');
  });

  test('llms.txt and the sitemap list the TEP page', async ({ request }) => {
    const llms = await (await request.get('/llms.txt')).text();
    expect(llms).toContain('/tep/');
    expect(llms).toContain('| テスト併修率 | テストも一緒に変えた割合 | test co-change |');
    const sitemap = await (await request.get('/sitemap-0.xml')).text();
    expect(sitemap).toContain('/tep/</loc>');
  });
});

test.describe('Analytics: tags only on the production host, events for CTAs and the deck', () => {
  const tagHosts = /googletagmanager\.com|google-analytics\.com|clarity\.ms/;
  // GA4 と Clarity の ID はコードに無く、ビルドの環境変数（PUBLIC_GA4_ID / PUBLIC_CLARITY_ID）にある。
  // このテストを動かす側にも、ビルドしたときと同じ値を渡す（CI は e2e-smoke ジョブがダミーの ID で作り直して渡す。
  // 手元: PUBLIC_GA4_ID=G-… PUBLIC_CLARITY_ID=… npm run build してから同じ値で npm run test:e2e）。
  // ID が無いビルドでは「ID あり」の検査を飛ばし、「ID なし」の検査（本番のホストでも何も出ない）を動かす。
  const ga4Id = process.env.PUBLIC_GA4_ID ?? '';
  const clarityId = process.env.PUBLIC_CLARITY_ID ?? '';
  const hasIds = ga4Id !== '' && clarityId !== '';

  // ホスト名とビルドの ID を見る 3 件は手元のビルドが前提。E2E_BASE_URL で公開中のサイトを照合するときは動かさない
  const skipUnlessLocalBuild = (baseURL: string | undefined) =>
    test.skip(
      !/^http:\/\/(?:127\.0\.0\.1|localhost)[:/]/.test(baseURL ?? ''),
      '手元のビルド（127.0.0.1 / localhost）を開くときだけ動かす'
    );

  // 手元のビルドを https://griftai.org/ として返す（ホスト名が本番のときの振る舞いを確かめるため）
  async function serveLocalBuildAsProductionHost(
    page: import('@playwright/test').Page,
    baseURL: string | undefined
  ): Promise<string[]> {
    const tagRequests: string[] = [];
    await page.route(tagHosts, async (route) => {
      tagRequests.push(route.request().url());
      await route.fulfill({ status: 200, contentType: 'text/javascript', body: '' });
    });
    await page.route('https://griftai.org/**', async (route) => {
      const local = route
        .request()
        .url()
        .replace('https://griftai.org/', baseURL ?? '/');
      await route.fulfill({ response: await route.fetch({ url: local }) });
    });
    return tagRequests;
  }

  test('localhost loads neither GA4 nor Clarity', async ({ page, baseURL }) => {
    skipUnlessLocalBuild(baseURL);
    // 手元の開発・CI の e2e・プレビューで開いたページを、本番のプロパティに送らない
    const tagRequests: string[] = [];
    page.on('request', (request) => {
      if (tagHosts.test(request.url())) tagRequests.push(request.url());
    });
    await page.goto('/');
    await page.waitForLoadState('load');
    expect(tagRequests).toEqual([]);
    expect(await page.evaluate(() => Array.isArray(window.dataLayer))).toBe(true);
  });

  test('IDs configured: the production host loads GA4 and Clarity with those IDs', async ({
    page,
    baseURL,
  }) => {
    skipUnlessLocalBuild(baseURL);
    if (process.env.REQUIRE_ANALYTICS_IDS === '1') {
      // CI で ID を渡すはずの実行。渡っていないときに skip すると、検査が動かないまま緑になる
      expect(
        { ga4Id, clarityId },
        'REQUIRE_ANALYTICS_IDS=1 なのに PUBLIC_GA4_ID / PUBLIC_CLARITY_ID がテストに渡っていない'
      ).toEqual({ ga4Id: expect.stringMatching(/^G-/), clarityId: expect.stringMatching(/./) });
    } else {
      test.skip(
        !hasIds,
        'PUBLIC_GA4_ID と PUBLIC_CLARITY_ID の両方を付けてビルドしたときだけ動かす（片方だけのときは「ID なし」も動かない）'
      );
    }
    const tagRequests = await serveLocalBuildAsProductionHost(page, baseURL);
    await page.goto('https://griftai.org/');
    await expect
      .poll(() => tagRequests.some((url) => url.includes(`gtag/js?id=${ga4Id}`)))
      .toBe(true);
    await expect
      .poll(() => tagRequests.some((url) => url.includes(`clarity.ms/tag/${clarityId}`)))
      .toBe(true);
    // タグを読み込むだけでは page_view は送られない。gtag('config', ID) が呼ばれていること
    const dataLayerEntries = await page.evaluate(() =>
      (window.dataLayer as unknown[]).map((entry) => Array.from(entry as ArrayLike<unknown>))
    );
    expect(dataLayerEntries).toContainEqual(['config', ga4Id]);
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  });

  test('IDs not configured: even the production host loads neither GA4 nor Clarity', async ({
    page,
    baseURL,
  }) => {
    skipUnlessLocalBuild(baseURL);
    test.skip(
      ga4Id !== '' || clarityId !== '',
      'ID を付けずにビルドしたときだけ動かす（片方だけのときは「ID あり」も動かない）'
    );
    const tagRequests = await serveLocalBuildAsProductionHost(page, baseURL);
    await page.goto('https://griftai.org/');
    await page.waitForLoadState('load');
    // 空の ID でタグを組み立てていない（gtag/js?id= や clarity.ms/tag/ の URL を作らない）。
    // タグは head の inline script が同期に読み込むので、load の時点でリクエストは出ている
    expect(tagRequests).toEqual([]);
    // ID が無くても、イベントの列（dataLayer）は用意する
    expect(await page.evaluate(() => Array.isArray(window.dataLayer))).toBe(true);
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  });

  test('clicks on the hero CTA are pushed as events, and the deck button is not a download', async ({
    page,
  }) => {
    await page.goto('/');
    // 外部の問い合わせ画面を開かず、ダウンロードもしない（記録だけを確かめる）
    await page.evaluate(() => {
      document.addEventListener('click', (event) => event.preventDefault());
    });
    await page.locator('#hero a[href*="intent=grift-team-beta"]').click();
    // ヒーローの資料ボタンは資料請求のページへの案内なので、取得には数えない
    await page.locator('#hero a[href="/materials/"]').click();

    const events = await page.evaluate(() =>
      (window.dataLayer as unknown[])
        .map((entry) => Array.from(entry as ArrayLike<unknown>))
        .filter((args) => args[0] === 'event')
    );
    expect(events).toContainEqual([
      'event',
      'cta_click',
      expect.objectContaining({
        cta_source: 'grift-lp-hero',
        cta_intent: 'grift-team-beta',
        cta_method: 'chat',
      }),
    ]);
    expect(events.map((event) => event[1])).not.toContain('document_download');
  });
});

// ==========================================================================
// 読み物の列と行の替わり方（配置と改行の決まり R1〜R3）。手本は /tep/。
// ==========================================================================

const READING_COLUMN_MAX_PX = 768; // 48rem = 全角 40 字ぶん（18px のとき 720px 以下）
const COLUMN_TOLERANCE_PX = 2;

// font の違う環境（CI の Linux など）では、同じ字数でも英数字や等幅の字の幅が広い。
// 字数で決めると、実際には箱に収まらない文を「1 行のはず」と誤って数える。
// この関数を page.evaluate で仕込み、読み物と LP の試験で使い回す。
type LineBreakProbe = {
  lineCount: (element: Element) => number;
  unwrappedWidth: (element: Element) => number;
  contentWidth: (element: Element) => number;
  sentenceFailures: () => string[];
  judgedCount: () => number;
};

declare global {
  interface Window {
    __lineBreakProbe?: LineBreakProbe;
  }
}

function installLineBreakProbe(): void {
  // 行の数は、要素の高さを行の高さで割って数える。inline の code は、同じ行でも
  // 上下の padding で Range の top が 9px ずれる事があり、top を 8px でまとめる数え方だと
  // 1 行を 2 行と誤る。手で入れた <br> は折り返しではないので、その数だけ引く。
  const lineCount = (element: Element): number => {
    const manualBreaks = element.querySelectorAll('br').length;
    const style = window.getComputedStyle(element);
    const lineHeight = Number.parseFloat(style.lineHeight);
    const height = element.getBoundingClientRect().height;
    if (Number.isFinite(lineHeight) && lineHeight > 0 && height > 0) {
      return Math.max(1, Math.round(height / lineHeight) - manualBreaks);
    }
    const range = document.createRange();
    range.selectNodeContents(element);
    const rects = Array.from(range.getClientRects()).filter(
      (rect) => rect.width > 0 && rect.height > 0
    );
    const tops: number[] = [];
    for (const rect of rects) {
      if (!tops.some((top) => Math.abs(top - rect.top) <= 8)) tops.push(rect.top);
    }
    range.detach();
    return Math.max(1, tops.length - manualBreaks);
  };

  // 折り返さない時の幅。複製を不可視・nowrap で親に置いて測り、終わったら必ず消す
  // （元の要素の見た目は変えない）。手で入れた <br> は、折り返さない時の幅を測るため
  // 空白に置き換える（<br> を残すと、複製の幅が長い方の行だけになる）。
  const unwrappedWidth = (element: Element): number => {
    const clone = element.cloneNode(true) as HTMLElement;
    for (const br of Array.from(clone.querySelectorAll('br'))) br.replaceWith(' ');
    clone.style.position = 'absolute';
    clone.style.visibility = 'hidden';
    clone.style.whiteSpace = 'nowrap';
    clone.style.maxWidth = 'none';
    clone.style.width = 'auto';
    clone.style.display = 'inline-block';
    element.parentElement?.appendChild(clone);
    const width = clone.getBoundingClientRect().width;
    clone.remove();
    return width;
  };

  // 文を置く箱（親）の中身の幅。文字が流れるのは padding と border の内側だけなので、
  // 親の矩形から左右の padding と border を引く。clientWidth は整数に丸めて返すので使わない
  // （丸めた値と、折り返さない時の幅の小数が、境界でどちらにも転ぶ）。
  const contentWidth = (element: Element): number => {
    const parent = element.parentElement;
    if (!parent) return document.documentElement.clientWidth;
    const style = window.getComputedStyle(parent);
    const paddingLeft = Number.parseFloat(style.paddingLeft) || 0;
    const paddingRight = Number.parseFloat(style.paddingRight) || 0;
    const borderLeft = Number.parseFloat(style.borderLeftWidth) || 0;
    const borderRight = Number.parseFloat(style.borderRightWidth) || 0;
    return (
      parent.getBoundingClientRect().width - paddingLeft - paddingRight - borderLeft - borderRight
    );
  };

  // 折り返さない時の幅が箱より 1px 以上小さい文だけを「1 行のはず」とし、2 行以上なら落とす。
  // 箱との差が 1px 未満の文は、丸めでどちらにも転ぶので判定から外す（箱より広い文も、
  // 折り返して当然なので同じく外す）。判定した文が 0 個の route は、測り方が空振りしているので落とす。
  const sentenceFailures = (): string[] => {
    const failures: string[] = [];
    let judged = 0;
    const sentences = Array.from(document.querySelectorAll('.lb-sentence'));
    if (sentences.length === 0) failures.push('.lb-sentence が 1 つも無い');
    for (const sentence of sentences) {
      const text = (sentence.textContent ?? '').replace(/\s+/g, '');
      if (text.length === 0) continue;
      const box = contentWidth(sentence);
      const nowrapWidth = unwrappedWidth(sentence);
      if (nowrapWidth > box - 1) continue;
      judged += 1;
      const lines = lineCount(sentence);
      if (lines !== 1) {
        const chars = Array.from(text).length;
        failures.push(
          `文が 1 行に収まらない（幅 ${nowrapWidth.toFixed(1)}px / 箱 ${box.toFixed(1)}px、${chars} 字）: ${text.slice(0, 40)}`
        );
      }
    }
    if (judged === 0)
      failures.push('「1 行のはず」と判定した文が 0 個（幅の測り方が空振りしている）');
    return failures;
  };

  // route ごとに「1 行のはず」と判定した文の数（報告用。合否は sentenceFailures が見る）。
  const judgedCount = (): number => {
    let judged = 0;
    for (const sentence of Array.from(document.querySelectorAll('.lb-sentence'))) {
      const text = (sentence.textContent ?? '').replace(/\s+/g, '');
      if (text.length === 0) continue;
      if (unwrappedWidth(sentence) > contentWidth(sentence) - 1) continue;
      judged += 1;
    }
    return judged;
  };

  window.__lineBreakProbe = {
    lineCount,
    unwrappedWidth,
    contentWidth,
    sentenceFailures,
    judgedCount,
  };
}

interface ColumnBox {
  name: string;
  left: number;
  right: number;
  width: number;
}

test.describe('/tep/ reading column and line breaks', () => {
  test('reading column boxes share one centered column on wide screens', async ({ page }) => {
    for (const width of [1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/tep/');
      const result = await page.evaluate(() => {
        const contentBox = (element: Element): ColumnBox => {
          const style = window.getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          const paddingLeft = Number.parseFloat(style.paddingLeft) || 0;
          const paddingRight = Number.parseFloat(style.paddingRight) || 0;
          return {
            name: `${element.tagName.toLowerCase()}.${Array.from(element.classList)
              .filter((className) => className.startsWith('max-w-'))
              .join('.')}`,
            left: rect.left + paddingLeft,
            right: rect.right - paddingRight,
            width: rect.width - paddingLeft - paddingRight,
          };
        };
        const seen = new Set<Element>();
        const boxes: ColumnBox[] = [];
        for (const element of Array.from(document.querySelectorAll('main .mx-auto'))) {
          if (seen.has(element)) continue;
          seen.add(element);
          const style = window.getComputedStyle(element);
          if (style.display === 'none' || style.visibility === 'hidden') continue;
          const box = contentBox(element);
          if (box.width > 0) boxes.push(box);
        }
        return { boxes, center: document.documentElement.clientWidth / 2 };
      });
      const labels = result.boxes.map((box) => box.name).join(', ');
      expect(
        result.boxes.length,
        `main の中に .mx-auto の箱がある (width=${width})`
      ).toBeGreaterThan(0);
      const first = result.boxes[0];
      const misaligned = result.boxes.filter(
        (box) =>
          Math.abs(box.left - first.left) > COLUMN_TOLERANCE_PX ||
          Math.abs(box.right - first.right) > COLUMN_TOLERANCE_PX
      );
      expect(
        misaligned.map((box) => box.name),
        `箱の左右の端がそろわない (width=${width}, boxes=${labels}): ${misaligned
          .map((box) => `${box.name} left=${box.left.toFixed(1)} right=${box.right.toFixed(1)}`)
          .join('; ')}`
      ).toEqual([]);
      const offCenter = result.boxes.filter(
        (box) => Math.abs(box.left + box.width / 2 - result.center) > COLUMN_TOLERANCE_PX
      );
      expect(
        offCenter.map((box) => box.name),
        `箱が画面の中央にない (width=${width}, center=${result.center}): ${offCenter
          .map((box) => `${box.name} center=${(box.left + box.width / 2).toFixed(1)}`)
          .join('; ')}`
      ).toEqual([]);
      const tooWide = result.boxes.filter((box) => box.width > READING_COLUMN_MAX_PX + 0.5);
      expect(
        tooWide.map((box) => box.name),
        `箱が ${READING_COLUMN_MAX_PX}px を超える (width=${width}): ${tooWide
          .map((box) => `${box.name} width=${box.width.toFixed(1)}`)
          .join('; ')}`
      ).toEqual([]);
    }
  });

  test('headings and sentences break at meaning boundaries on wide screens', async ({ page }) => {
    for (const width of [1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/tep/');
      await page.evaluate(installLineBreakProbe);
      const issues = await page.evaluate(() => {
        const failures: string[] = [];
        const probe = window.__lineBreakProbe;
        if (!probe) return ['折り返しを測る関数が仕込まれていない'];

        const heading = document.querySelector('main h1');
        if (!heading) failures.push('h1 が無い');

        const h1Clauses = Array.from(document.querySelectorAll('main h1 .lb-clause'));
        if (h1Clauses.length < 2) {
          failures.push(
            `h1 の塊が ${h1Clauses.length} 個（2 個以上のはず）: ${heading?.textContent?.trim() ?? ''}`
          );
        }
        for (const clause of h1Clauses) {
          const box = probe.contentWidth(clause);
          if (probe.unwrappedWidth(clause) > box + 1) continue;
          const lines = probe.lineCount(clause);
          if (lines !== 1) {
            failures.push(`h1 の塊が ${lines} 行に割れている: ${clause.textContent ?? ''}`);
          }
        }

        failures.push(...probe.sentenceFailures());

        for (const paragraph of Array.from(document.querySelectorAll('main p')).filter((p) =>
          p.querySelector('.lb-sentence')
        )) {
          const style = window.getComputedStyle(paragraph);
          const fontSize = Number.parseFloat(style.fontSize) || 16;
          const box = paragraph.clientWidth;
          if (box > fontSize * 40 + 1) {
            failures.push(
              `本文の箱が全角 40 字を超える（${box.toFixed(1)}px / ${fontSize}px の ${(box / fontSize).toFixed(1)} 字）: ${(paragraph.textContent ?? '').slice(0, 30)}`
            );
          }
        }

        const inTables = document.querySelectorAll(
          'main table .lb-sentence, main table .lb-clause'
        );
        if (inTables.length > 0) failures.push(`表の中に印がある（${inTables.length} 個）`);
        const inCode = document.querySelectorAll('main pre .lb-sentence, main pre .lb-clause');
        if (inCode.length > 0) failures.push(`code の中に印がある（${inCode.length} 個）`);

        return failures;
      });
      expect(issues, `行の替わり方が決まりどおりでない (width=${width})`).toEqual([]);
    }
  });

  test('reading column has no horizontal overflow on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/tep/');
    const issues = await page.evaluate(() => {
      const failures: string[] = [];
      const root = document.documentElement;
      const scrollWidth = Math.max(root.scrollWidth, document.body?.scrollWidth ?? 0);
      if (scrollWidth > root.clientWidth + 2) {
        failures.push(
          `横 scroll が出る（scrollWidth=${scrollWidth} > clientWidth=${root.clientWidth}）`
        );
      }
      const clauses = Array.from(document.querySelectorAll('.lb-clause'));
      if (clauses.length === 0) failures.push('.lb-clause が 1 つも無い');
      for (const clause of clauses) {
        const box = clause.parentElement?.getBoundingClientRect();
        const rect = clause.getBoundingClientRect();
        if (!box) continue;
        // 狭い画面で塊は inline になり、行の終わりの全角の閉じ括弧は親の箱の外へ数 px だけ
        // はみ出してよい（日本語の行末のぶら下げ。横 scroll が出ない事は上の別の検査で見る）。
        if (rect.left < box.left - 1 || rect.right > box.right + 4) {
          failures.push(
            `塊が箱からはみ出す（左 ${(rect.left - box.left).toFixed(1)}px、右 ${(rect.right - box.right).toFixed(1)}px）: ${(clause.textContent ?? '').slice(0, 30)}`
          );
        }
      }
      // 狭い画面（幅 390）では、文の中の塊は通常の折り方に戻り、題の塊は inline-block のまま
      // （docs/design/layout-rules.md の R1 と「確かめ」の 5）。
      const displayOf = (element: Element): string => window.getComputedStyle(element).display;
      const bodyClauses = Array.from(document.querySelectorAll('.lb-sentence .lb-clause'));
      if (bodyClauses.length === 0)
        failures.push('文の中の塊（.lb-sentence .lb-clause）が 1 つも無い');
      for (const clause of bodyClauses) {
        if (displayOf(clause) !== 'inline') {
          failures.push(
            `文の中の塊の display が ${displayOf(clause)}（inline のはず）: ${(clause.textContent ?? '').slice(0, 30)}`
          );
          break;
        }
      }
      const headingClauses = Array.from(document.querySelectorAll('.lb-heading .lb-clause'));
      if (headingClauses.length === 0)
        failures.push('題の塊（.lb-heading .lb-clause）が 1 つも無い');
      for (const clause of headingClauses) {
        if (displayOf(clause) !== 'inline-block') {
          failures.push(
            `題の塊の display が ${displayOf(clause)}（inline-block のはず）: ${(clause.textContent ?? '').slice(0, 30)}`
          );
          break;
        }
      }
      return failures;
    });
    expect(issues, '幅 390 で読み物の列がはみ出る').toEqual([]);
  });

  test('line-break marks keep their computed styles on wide screens', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/tep/');
    const issues = await page.evaluate(() => {
      const failures: string[] = [];
      const displayOf = (element: Element | null): string =>
        element ? window.getComputedStyle(element).display : '(要素が無い)';

      const sentence = document.querySelector('.lb-sentence');
      if (!sentence) failures.push('.lb-sentence が 1 つも無い');
      else if (displayOf(sentence) !== 'block') {
        failures.push(`.lb-sentence の display が ${displayOf(sentence)}（block のはず）`);
      }

      const clause = document.querySelector('.lb-clause');
      if (!clause) failures.push('.lb-clause が 1 つも無い');
      else if (displayOf(clause) !== 'inline-block') {
        failures.push(`.lb-clause の display が ${displayOf(clause)}（inline-block のはず）`);
      }

      const headings = Array.from(document.querySelectorAll('.lb-heading'));
      if (headings.length === 0) failures.push('.lb-heading が 1 つも無い');
      for (const heading of headings) {
        const style = window.getComputedStyle(heading);
        const textWrap =
          style.getPropertyValue('text-wrap') || style.getPropertyValue('text-wrap-mode');
        if (textWrap.trim() === 'balance') {
          failures.push(
            `.lb-heading の text-wrap が balance: ${(heading.textContent ?? '').slice(0, 30)}`
          );
        }
      }

      return failures;
    });
    expect(issues, '行の替えの印の CSS が広い画面で効いていない').toEqual([]);
  });
});

// ==========================================================================
// 配置と改行の決まりを、読み物と LP の残りの page に広げた時の確かめ。
// 測り方は /tep/ の describe と同じ（箱の端・中央・幅、題と文の塊、幅 390）。
// ==========================================================================

const READING_ROUTES = [
  '/terms/',
  '/privacy/',
  '/faq/',
  '/column/',
  '/column/story-ai-activity/',
  '/column/story-java-5-years/',
  '/column/story-recommendation-reason/',
  '/articles/',
  '/articles/git-history-facts/',
  '/news/',
  '/news/cli-published/',
];

const LP_ROUTES = ['/', '/pricing/'];

test.describe('reading column rollout (terms, privacy, faq, column, articles, news)', () => {
  test('reading routes share one centered column on wide screens', async ({ page }) => {
    for (const route of READING_ROUTES) {
      for (const width of [1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(route);
        const result = await page.evaluate(() => {
          const contentBox = (element: Element): ColumnBox => {
            const style = window.getComputedStyle(element);
            const rect = element.getBoundingClientRect();
            const paddingLeft = Number.parseFloat(style.paddingLeft) || 0;
            const paddingRight = Number.parseFloat(style.paddingRight) || 0;
            return {
              name: `${element.tagName.toLowerCase()}.${Array.from(element.classList)
                .filter((className) => className.startsWith('max-w-'))
                .join('.')}`,
              left: rect.left + paddingLeft,
              right: rect.right - paddingRight,
              width: rect.width - paddingLeft - paddingRight,
            };
          };
          const seen = new Set<Element>();
          const boxes: ColumnBox[] = [];
          for (const element of Array.from(document.querySelectorAll('main .mx-auto'))) {
            if (seen.has(element)) continue;
            seen.add(element);
            const style = window.getComputedStyle(element);
            if (style.display === 'none' || style.visibility === 'hidden') continue;
            const box = contentBox(element);
            if (box.width > 0) boxes.push(box);
          }
          return { boxes, center: document.documentElement.clientWidth / 2 };
        });
        expect(
          result.boxes.length,
          `${route}: main の中に .mx-auto の箱がある (width=${width})`
        ).toBeGreaterThan(0);
        const first = result.boxes[0];
        const misaligned = result.boxes.filter(
          (box) =>
            Math.abs(box.left - first.left) > COLUMN_TOLERANCE_PX ||
            Math.abs(box.right - first.right) > COLUMN_TOLERANCE_PX
        );
        expect(
          misaligned.map((box) => box.name),
          `${route}: 箱の左右の端がそろわない (width=${width}): ${misaligned
            .map((box) => `${box.name} left=${box.left.toFixed(1)} right=${box.right.toFixed(1)}`)
            .join('; ')}`
        ).toEqual([]);
        const offCenter = result.boxes.filter(
          (box) => Math.abs(box.left + box.width / 2 - result.center) > COLUMN_TOLERANCE_PX
        );
        expect(
          offCenter.map((box) => box.name),
          `${route}: 箱が画面の中央にない (width=${width}): ${offCenter
            .map((box) => `${box.name} center=${(box.left + box.width / 2).toFixed(1)}`)
            .join('; ')}`
        ).toEqual([]);
        const tooWide = result.boxes.filter((box) => box.width > READING_COLUMN_MAX_PX + 0.5);
        expect(
          tooWide.map((box) => box.name),
          `${route}: 箱が ${READING_COLUMN_MAX_PX}px を超える (width=${width}): ${tooWide
            .map((box) => `${box.name} width=${box.width.toFixed(1)}`)
            .join('; ')}`
        ).toEqual([]);
      }
    }
  });

  // 幅 1440 と 1920 で、折り返さない時の幅が箱に収まる文が 1 行かを見る。
  // 判定した文が 0 個の route は、測り方が空振りしているので落とす。
  test('reading routes keep sentences on one line where they fit (line breaks)', async ({
    page,
  }) => {
    for (const width of [1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of READING_ROUTES) {
        await page.goto(route);
        await page.evaluate(installLineBreakProbe);
        const issues = await page.evaluate(() => {
          const probe = window.__lineBreakProbe;
          if (!probe) return ['折り返しを測る関数が仕込まれていない'];
          return probe.sentenceFailures();
        });
        expect(issues, `${route}: 1 行に収まるはずの文 (width=${width})`).toEqual([]);
      }
    }
  });

  test('reading routes mark sentences and keep boxes within 40em', async ({ page }) => {
    for (const route of READING_ROUTES) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route);
      const result = await page.evaluate(() => {
        const failures: string[] = [];
        const sentenceCount = document.querySelectorAll('main .lb-sentence').length;
        if (sentenceCount === 0) failures.push('main に .lb-sentence が 1 つも無い');
        // 表・code・summary・dt の中に印を付けない
        const markedInExcluded = document.querySelectorAll(
          'main table .lb-sentence, main pre .lb-sentence, main code .lb-sentence, main summary .lb-sentence, main dt .lb-sentence'
        );
        if (markedInExcluded.length > 0)
          failures.push(
            `表・code・summary・dt の中に .lb-sentence が ${markedInExcluded.length} 個ある`
          );
        // 文の箱は 40em まで
        for (const sentence of Array.from(document.querySelectorAll('main .lb-sentence'))) {
          const width = sentence.getBoundingClientRect().width;
          // 全角 40 字（18px のとき 720px。docs/design/layout-rules.md の R2）まで
          if (width > 721)
            failures.push(`文の箱が 40 字を超える: ${width.toFixed(0)}px（上限 720px）`);
        }
        return failures;
      });
      expect(result, `${route}: 印と箱の幅`).toEqual([]);
    }
  });

  test('reading routes do not overflow at 390px', async ({ page }) => {
    for (const route of READING_ROUTES) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(route);
      const issues = await page.evaluate(() => {
        const failures: string[] = [];
        const clientWidth = document.documentElement.clientWidth;
        if (document.documentElement.scrollWidth > clientWidth + 1)
          failures.push(
            `横の scroll が出る: scrollWidth=${document.documentElement.scrollWidth} clientWidth=${clientWidth}`
          );
        for (const clause of Array.from(document.querySelectorAll('main .lb-clause'))) {
          const box = clause.getBoundingClientRect();
          if (box.width > 0 && (box.left < -1 || box.right > clientWidth + 1))
            failures.push(`塊が画面からはみ出る: ${clause.textContent?.slice(0, 20) ?? ''}`);
        }
        return failures;
      });
      expect(issues, `${route}: 幅 390`).toEqual([]);
    }
  });

  test('story breadcrumb links have 44px touch targets at narrow width', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto('/column/story-recommendation-reason/');

    const breadcrumb = page.getByRole('navigation', { name: 'パンくずリスト' });
    for (const [name, href] of [
      ['トップ', '/'],
      ['コラム一覧', '/column/'],
    ]) {
      const link = breadcrumb.getByRole('link', { name, exact: true });
      await expect(link).toHaveAttribute('href', href);
      const box = await link.boundingBox();
      expect(box?.width ?? 0, name).toBeGreaterThanOrEqual(44);
      expect(box?.height ?? 0, name).toBeGreaterThanOrEqual(44);
    }
  });

  // 印の CSS が効いていることを、計算値で見る。.lb-sentence を display: inline にすると落ちる
  test('reading routes keep the computed styles of line-break marks', async ({ page }) => {
    const failures: string[] = [];
    for (const route of [...READING_ROUTES, ...LP_ROUTES]) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route);
      const issues = await page.evaluate(() => {
        const failures: string[] = [];
        const displayOf = (element: Element | null): string =>
          element ? window.getComputedStyle(element).display : '(要素が無い)';

        const sentence = document.querySelector('main .lb-sentence');
        if (!sentence) failures.push('.lb-sentence が 1 つも無い');
        else if (displayOf(sentence) !== 'block') {
          failures.push(`.lb-sentence の display が ${displayOf(sentence)}（block のはず）`);
        }

        const clause = document.querySelector('main .lb-clause');
        if (!clause) failures.push('.lb-clause が 1 つも無い');
        else if (displayOf(clause) !== 'inline-block') {
          failures.push(`.lb-clause の display が ${displayOf(clause)}（inline-block のはず）`);
        }

        const headings = Array.from(document.querySelectorAll('main .lb-heading'));
        if (headings.length === 0) failures.push('.lb-heading が 1 つも無い');
        for (const heading of headings) {
          const style = window.getComputedStyle(heading);
          const textWrap =
            style.getPropertyValue('text-wrap') || style.getPropertyValue('text-wrap-mode');
          if (textWrap.trim() === 'balance') {
            failures.push(
              `.lb-heading の text-wrap が balance: ${(heading.textContent ?? '').slice(0, 30)}`
            );
          }
        }
        return failures;
      });
      failures.push(...issues.map((issue) => `${route}: ${issue}`));
    }
    expect(failures, '印の CSS の計算値が決まりどおりでない').toEqual([]);
  });

  // 全部の .lb-sentence で、開きの括弧と閉じの括弧の数が同じ。揃わない文は page と文の頭 30 字を出す
  test('reading routes keep bracket pairs balanced inside sentences', async ({ page }) => {
    const pairs = [
      ['（', '）'],
      ['「', '」'],
      ['『', '』'],
      ['(', ')'],
    ];
    const failures: string[] = [];
    for (const route of [...READING_ROUTES, ...LP_ROUTES]) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route);
      const issues = await page.evaluate((bracketPairs: string[][]) => {
        const failures: string[] = [];
        for (const sentence of Array.from(document.querySelectorAll('main .lb-sentence'))) {
          const text = sentence.textContent ?? '';
          for (const [open, close] of bracketPairs) {
            const opens = text.split(open).length - 1;
            const closes = text.split(close).length - 1;
            if (opens !== closes) {
              failures.push(
                `括弧 ${open}${close} が ${opens} 個 / ${closes} 個: ${text.slice(0, 30)}`
              );
            }
          }
        }
        return failures;
      }, pairs);
      failures.push(...issues.map((issue) => `${route}: ${issue}`));
    }
    expect(failures, '括弧の対が揃わない文がある').toEqual([]);
  });
});

test.describe('LP headings and sentence marks (top, pricing)', () => {
  test('LP headings with a comma split at the comma and keep one line per clause', async ({
    page,
  }) => {
    for (const route of LP_ROUTES) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route);
      await page.evaluate(installLineBreakProbe);
      const keepTogether = `.${keepTogetherClass.split(' ').join('.')}`;
      const issues = await page.evaluate((keepSelector) => {
        const failures: string[] = [];
        const probe = window.__lineBreakProbe;
        if (!probe) return ['折り返しを測る関数が仕込まれていない'];
        if (document.querySelectorAll('main .lb-sentence').length === 0)
          failures.push('main に .lb-sentence が無い');
        // 読点を含む題（手で改行を入れた hero・資料の案内の共有部品は除く）
        for (const heading of Array.from(document.querySelectorAll('main h1, main h2, main h3'))) {
          const text = heading.textContent ?? '';
          if (!text.includes('、')) continue;
          if (heading.querySelector('span.block')) continue; // 手動改行の題はそのまま
          if (heading.querySelector(`.whitespace-nowrap, ${keepSelector}`)) continue; // 折り返し防止を手で入れた題もそのまま
          if (heading.closest('[data-testid="document-download"]')) continue; // 共有部品（納品されたコラムでも使うため触らない）
          const clauses = Array.from(heading.querySelectorAll('.lb-clause'));
          // 「まずは、」のような 5 字以下の出だしは、次の塊と続けるのが決まり（R1）
          const lead = text.split('、')[0] ?? '';
          const minClauses = [...lead].length <= 5 ? 1 : 2;
          if (clauses.length < minClauses)
            failures.push(
              `読点を含む題に塊が無い（${clauses.length} 個, 最低 ${minClauses}）: ${text.trim().slice(0, 24)}`
            );
          for (const clause of clauses) {
            // 折り返さない時の幅が箱を超える塊は、塊の中で折り返して当然なので 1 行断言の外
            const box = probe.contentWidth(clause);
            if (probe.unwrappedWidth(clause) > box + 1) continue;
            const lines = probe.lineCount(clause);
            if (lines !== 1)
              failures.push(
                `題の塊が ${lines} 行: ${clause.textContent?.trim().slice(0, 24) ?? ''}`
              );
          }
        }
        return failures;
      }, keepTogether);
      expect(issues, `${route}: 題の塊`).toEqual([]);
    }
  });

  // 幅 1440 と 1920 で、折り返さない時の幅が箱に収まる文が 1 行かを見る。
  // 判定した文が 0 個の route は、測り方が空振りしているので落とす。
  test('LP sentences stay on one line where they fit (line breaks)', async ({ page }) => {
    for (const width of [1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of LP_ROUTES) {
        await page.goto(route);
        await page.evaluate(installLineBreakProbe);
        const issues = await page.evaluate(() => {
          const probe = window.__lineBreakProbe;
          if (!probe) return ['折り返しを測る関数が仕込まれていない'];
          return probe.sentenceFailures();
        });
        expect(issues, `${route}: 1 行に収まるはずの文 (width=${width})`).toEqual([]);
      }
    }
  });

  test('LP description paragraphs stay within 40em', async ({ page }) => {
    for (const route of LP_ROUTES) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route);
      const issues = await page.evaluate(() => {
        const failures: string[] = [];
        for (const sentence of Array.from(document.querySelectorAll('main .lb-sentence'))) {
          // 全角 40 字（18px のとき 720px）まで
          const width = sentence.getBoundingClientRect().width;
          if (width > 721) failures.push(`文の箱が 40 字を超える: ${width.toFixed(0)}px`);
        }
        return failures;
      });
      expect(issues, `${route}: 説明の箱`).toEqual([]);
    }
  });
});

// 読み物と LP の試験が回る page の全部で、page の中の link（href="#…"）の飛び先の id が
// 同じ page に在るかを見る。# だけの link は飛び先を持たないので除く。
const INTERNAL_LINK_ROUTES = ['/tep/', ...READING_ROUTES, ...LP_ROUTES];

test('page-internal links point to an id on the same page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const failures: string[] = [];

  for (const route of INTERNAL_LINK_ROUTES) {
    await page.goto(route);
    const missing = await page.evaluate(() => {
      const missing: string[] = [];
      for (const link of Array.from(document.querySelectorAll('main a[href^="#"]'))) {
        const href = link.getAttribute('href') ?? '';
        if (href === '#') continue;
        const id = decodeURIComponent(href.slice(1));
        if (!id) continue;
        if (document.getElementById(id)) continue;
        missing.push(href);
      }
      return Array.from(new Set(missing));
    });
    failures.push(...missing.map((href) => `${route}: 飛び先の id が無い ${href}`));
  }

  expect(failures, 'page 内の link の飛び先が無い').toEqual([]);
});

// Markdown の記事の本文の箱（main .prose）の中の p に、文の印（.lb-sentence）が在るかを見る。
// 題や lead の LbText の印で緑にならないよう、本文の container（main .prose）に絞る。
// plugin を astro.config.mjs の rehypePlugins から外すと、本文の印だけが消えるので落ちる。
const MARKDOWN_BODY_ROUTES = [
  { route: '/articles/git-history-facts/', label: 'articles' },
  { route: '/news/cli-published/', label: 'news' },
  { route: '/column/story-ai-activity/', label: 'stories' },
];

test('markdown body paragraphs carry line-break marks', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const failures: string[] = [];

  for (const { route, label } of MARKDOWN_BODY_ROUTES) {
    await page.goto(route);
    const result = await page.evaluate(() => {
      const prose = document.querySelector('main .prose');
      if (!prose) return { paragraphs: 0, marked: 0 };
      const paragraphs = Array.from(prose.querySelectorAll('p'));
      const marked = paragraphs.filter((paragraph) =>
        paragraph.querySelector('.lb-sentence')
      ).length;
      return { paragraphs: paragraphs.length, marked };
    });
    if (result.paragraphs === 0) {
      failures.push(`${label} ${route}: 本文の箱（main .prose）の中に p が無い`);
    } else if (result.marked === 0) {
      failures.push(
        `${label} ${route}: 本文の p ${result.paragraphs} 個のどれにも .lb-sentence が無い`
      );
    }
  }

  expect(failures, 'markdown の本文に文の印が無い').toEqual([]);
});

test.describe('共通の header と下の帯', () => {
  test('1280px: header は 64px で、戻る link と CTA が 1 段に並ぶ', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    const header = page.locator('#site-header');
    await expect(header).toHaveCSS('position', 'sticky');
    const headerBox = await header.boundingBox();
    expect(headerBox).not.toBeNull();
    expect(Math.round(headerBox!.height)).toBe(64);

    const back = header.getByRole('link', { name: 'Cor. のサイトへ' });
    await expect(back).toBeVisible();
    expect(await back.getAttribute('href')).toBe(
      siteChrome.sites.find((site) => site.id === 'cor')?.href
    );
    const backBox = await back.boundingBox();
    expect(backBox).not.toBeNull();
    expect(backBox!.height).toBeGreaterThanOrEqual(44);

    await expect(header.getByRole('link', { name: 'テスト導入を相談する' })).toBeVisible();
  });

  test('390px: header は 56px で、menu の先頭に戻る link が在る', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const header = page.locator('#site-header');
    const headerBox = await header.boundingBox();
    expect(headerBox).not.toBeNull();
    expect(Math.round(headerBox!.height)).toBe(56);

    const menuButton = page.locator('#mobile-menu-button');
    await expect(menuButton).toBeVisible();
    const buttonBox = await menuButton.boundingBox();
    expect(buttonBox).not.toBeNull();
    expect(Math.round(buttonBox!.width)).toBe(44);
    expect(Math.round(buttonBox!.height)).toBe(44);

    await menuButton.click();
    const panel = page.locator('#mobile-menu-panel');
    await expect(panel).toBeVisible();

    const panelBox = await panel.boundingBox();
    expect(panelBox).not.toBeNull();
    expect(panelBox!.y).toBeGreaterThanOrEqual(headerBox!.y + headerBox!.height - 1);

    const firstLink = panel.locator('a').first();
    expect(await firstLink.getAttribute('href')).toBe(
      siteChrome.sites.find((site) => site.id === 'cor')?.href
    );
    const firstBox = await firstLink.boundingBox();
    expect(firstBox).not.toBeNull();
    expect(firstBox!.height).toBeGreaterThanOrEqual(44);
  });

  test('下の帯: 共通リンクとサイト切替が 3 本ずつで、利用規約を置かない', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    const common = page.locator('footer nav[aria-label="共通リンク"]');
    const sites = page.locator('footer nav[aria-label="サイト切替"]');
    await expect(common.locator('a')).toHaveCount(3);
    await expect(sites.locator('a')).toHaveCount(3);

    const current = sites.locator('a[aria-current="page"]');
    await expect(current).toHaveCount(1);
    await expect(current).toHaveText('Grift');

    const links = page.locator(
      'footer nav[aria-label="共通リンク"] a, footer nav[aria-label="サイト切替"] a'
    );
    const rels = await links.evaluateAll((items) =>
      items.map((item) => item.getAttribute('rel') ?? '')
    );
    for (const rel of rels) {
      expect(rel).toContain('noopener');
    }

    await expect(links.filter({ hasText: '利用規約' })).toHaveCount(0);

    // 旧い下の行（© … と legalLinks の行）が戻ると、© の行が 2 つになる。
    const copyrightMarks = await page.evaluate(
      () => (document.body.innerText.match(/©/g) ?? []).length
    );
    expect(copyrightMarks).toBe(1);
    await expect(
      page.locator('footer').getByRole('link', { name: 'プライバシーポリシー', exact: true })
    ).toHaveCount(0);
  });

  test('URL の持ち主は site-chrome.json だけ', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    const back = page.locator('#site-header').getByRole('link', { name: 'Cor. のサイトへ' });
    expect(await back.getAttribute('href')).toBe(
      siteChrome.sites.find((site) => site.id === 'cor')?.href
    );

    const commonHrefs = await page
      .locator('footer nav[aria-label="共通リンク"] a')
      .evaluateAll((items) => items.map((item) => item.getAttribute('href')));
    expect(commonHrefs).toEqual(siteChrome.commonLinks.map((link) => link.href.ja));

    const siteHrefs = await page
      .locator('footer nav[aria-label="サイト切替"] a')
      .evaluateAll((items) => items.map((item) => item.getAttribute('href')));
    expect(siteHrefs).toEqual(siteChrome.sites.map((site) => site.href));
  });

  test('1280px、390px、320px で横に 1px もはみ出さない', async ({ page }) => {
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      const widths = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(widths.scrollWidth, `${width}px`).toBeLessThanOrEqual(widths.clientWidth);
      const audienceCards = await page
        .locator('#scenarios article')
        .evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect().right));
      expect(audienceCards).toHaveLength(3);
      for (const right of audienceCards) {
        expect(right, `読者別カード・画面幅 ${width}px`).toBeLessThanOrEqual(widths.clientWidth);
      }
    }
  });

  test('320px で実績の本文とリンクがカードに収まる', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/');
    const item = page.getByRole('listitem').filter({ hasText: 'OSSの開発・運用実績' });
    await item.scrollIntoViewIfNeeded();
    const overflow = await item.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return Array.from(element.querySelectorAll('p, a')).flatMap((text) => {
        const contents = document.createRange();
        contents.selectNodeContents(text);
        return Array.from(contents.getClientRects()).filter(
          (rect) => rect.left < bounds.left || rect.right > bounds.right
        );
      }).length;
    });
    expect(overflow).toBe(0);
  });
});

test.describe('トップのクリック領域', () => {
  for (const [width, height] of [
    [320, 700],
    [390, 844],
    [1280, 800],
  ]) {
    test(`日本語 ${width}px で相談ボタンと実績カードをそれぞれ押せる`, async ({
      page,
      context,
    }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await context.route('https://cor-jp.com/**', (route) =>
        route.fulfill({ contentType: 'text/html', body: '<title>遷移先を確認</title>' })
      );
      await page.goto('/');

      const hero = page.locator('#hero');
      const consult = hero.getByRole('link', { name: 'テスト導入を相談する' });
      const [reception] = await Promise.all([
        page.waitForEvent('popup'),
        consult.click({ timeout: 1800 }),
      ]);
      await expect(reception).toHaveURL(
        /\/contact\/chat\/?\?intent=grift-team-beta&source=grift-lp-hero/
      );
      await reception.close();

      const deck = hero.getByRole('link', { name: /資料をダウンロード/ });
      // 押すと資料請求のページへ移り、スクロールせずに最初の入力欄が見える
      await deck.click();
      await expect(page).toHaveURL(/\/materials\/$/);
      await expect(page.locator('#grift-document-request-name')).toBeInViewport({ ratio: 1 });
      await page.goBack();
      await expect(page.locator('#hero')).toBeVisible();

      const proof = page.locator('#social-proof');
      const caseCard = proof.getByRole('listitem').filter({
        has: page.getByRole('link', { name: '事例を読む' }),
      });
      const [casePage] = await Promise.all([
        page.waitForEvent('popup', { timeout: 5000 }),
        caseCard.click({ position: { x: 8, y: 8 } }),
      ]);
      await expect(casePage).toHaveURL(/\/works\/engineer-cafe-navigator\/$/);
      await casePage.close();
      await expect(proof.getByRole('link', { name: '特設ページ' })).toBeVisible();
    });
  }
});

// 料金ページを 320px・文字200%にしたとき、カードの中で欠けていた4行と、
// 固定ヘッダーの下に隠れていた相談リンク。14行は、そのページで押すリンクの行き先。
const PRICING_LINES_AT_200 = [
  `${griftCli.installCommand} でインストールし、${griftCli.firstRunCommand} で試せます`,
  '候補者の同意と共有の手順を含めて設計します',
  '費用は範囲が決まってから個別にお見積りします',
  'テスト導入を相談する',
] as const;

const GITHUB_CLI = 'https://github.com/Cor-Incorporated/grift-cli';

const PRICING_TAP_TARGETS: Array<{
  name: string | RegExp;
  exact?: boolean;
  nth?: number;
  href: string | RegExp;
  menu?: boolean;
}> = [
  { name: 'トップ', exact: true, href: '/' },
  { name: 'Grift CLI', exact: true, href: GITHUB_CLI },
  { name: 'GitHubでGrift CLIを見る', exact: true, nth: 0, href: GITHUB_CLI },
  { name: 'テスト導入（PoC）', exact: true, href: /source=grift-pricing/ },
  { name: 'テスト導入を相談する', exact: true, nth: 0, href: /source=grift-pricing/ },
  { name: 'テスト導入を相談する', exact: true, nth: 1, href: /source=grift-pricing/ },
  { name: 'GitHubでGrift CLIを見る', exact: true, nth: 1, href: GITHUB_CLI },
  { name: 'よくある質問を見る', exact: true, href: '/faq/' },
  {
    name: 'テスト導入を相談する（Cor.のAI受付）',
    href: /source=grift-nav-footer(&|$)/,
  },
  { name: 'GitHubでGrift CLIを見る（エンジニアの方）', href: GITHUB_CLI },
  { name: '紹介会社・SESの営業の方へ', href: '/#for-sales' },
  { name: 'テスト導入を相談する', menu: true, href: /source=grift-nav-header/ },
  { name: '料金', exact: true, menu: true, href: '/pricing' },
  { name: 'Cor. のサイトへ', menu: true, href: 'https://cor-jp.com/' },
];

test('pricing page keeps four lines and fourteen tap targets at 320px and 200% text', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/pricing/');
  await page.evaluate(async () => {
    await document.fonts.ready;
    const textElements = [...document.querySelectorAll<HTMLElement>('body *')].filter((element) =>
      [...element.childNodes].some(
        (child) => child.nodeType === Node.TEXT_NODE && child.textContent?.trim()
      )
    );
    for (const element of textElements) {
      const style = getComputedStyle(element);
      const size = Number.parseFloat(style.fontSize);
      const lineHeight = Number.parseFloat(style.lineHeight);
      element.style.setProperty('font-size', `${size * 2}px`, 'important');
      if (Number.isFinite(lineHeight)) {
        element.style.setProperty('line-height', `${lineHeight * 2}px`, 'important');
      }
    }
  });

  const clipped = await page.evaluate(
    (lines) => {
      const failures: string[] = [];
      for (const line of lines) {
        const element = [...document.querySelectorAll('main *')].find(
          (node) =>
            node.childNodes.length > 0 &&
            (node.textContent ?? '').replace(/\s+/g, ' ').trim() === line
        );
        if (!element) {
          failures.push(`行が無い: ${line}`);
          continue;
        }
        const range = document.createRange();
        range.selectNodeContents(element);
        const rects = [...range.getClientRects()].filter(
          (rect) => rect.width > 1 && rect.height > 1
        );
        const box = (element.closest('li, a') ?? element).getBoundingClientRect();
        for (const rect of rects) {
          if (rect.right > innerWidth + 0.5 || rect.left < -0.5) {
            failures.push(`画面の外: ${line}`);
          }
          if (rect.right > box.right + 1 || rect.left < box.left - 1) {
            failures.push(`箱の外: ${line}`);
          }
        }
      }
      return failures;
    },
    [...PRICING_LINES_AT_200]
  );
  expect(clipped).toEqual([]);

  const openMenu = async () => {
    const opener = page.locator('#mobile-menu-button');
    await opener.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#mobile-menu-panel')).toBeVisible();
  };

  expect(PRICING_TAP_TARGETS).toHaveLength(14);
  for (const target of PRICING_TAP_TARGETS) {
    if (target.menu) await openMenu();
    const scope = target.menu ? page.locator('#mobile-menu-panel') : page.locator('main, footer');
    const link = scope
      .getByRole('link', { name: target.name, exact: target.exact })
      .nth(target.nth ?? 0);
    await link.focus();
    const href = await link.getAttribute('href');
    expect(href, String(target.name)).toMatch(
      target.href instanceof RegExp
        ? target.href
        : new RegExp(`^${target.href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`)
    );
    const covered = await link.evaluate((element) => {
      const header = document.getElementById('site-header');
      if (!header) return true;
      const linkBox = element.getBoundingClientRect();
      const headerBox = header.getBoundingClientRect();
      const x = Math.min(innerWidth - 4, Math.max(4, linkBox.left + 12));
      const y = Math.min(linkBox.bottom - 4, Math.max(linkBox.top + 4, headerBox.bottom + 2));
      const hit = document.elementFromPoint(x, y);
      const hitsLink = hit === element || element.contains(hit);
      return linkBox.top < headerBox.bottom - 1 || !hitsLink;
    });
    expect(covered, String(target.name)).toBe(false);
    await link.click({ trial: true });
    if (target.menu) await page.keyboard.press('Escape');
  }
});

// 320px・文字200%で、ページ全体の文字が、固定の 320 より右（または左）へ出ない事を、3 頁で測る。
// 箱ではなく文字の矩形（text node の Range）で測る。文字が箱の外へ出る形では、箱の位置を見ても 0 件に見えるため。
// 文字を 2 倍にすると、モバイルの表示領域が 320 から広がる事があるので、判定は innerWidth ではなく固定の 320 と比べる。
const TEXT_FIT_PAGES = ['/', '/pricing/', '/faq/'] as const;

for (const path of TEXT_FIT_PAGES) {
  test(`${path} keeps every text run inside 320px at 200% text`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    const outside = await page.evaluate(async () => {
      await document.fonts.ready;
      // 閉じた質問の答えも測る。
      document.querySelectorAll('details').forEach((details) => {
        details.open = true;
      });
      // 文字を持つ要素の計算値を先に集め、そのあとで 2 倍にする（親の 2 倍を子が継いで 4 倍にならないように）。
      const textElements = [...document.querySelectorAll<HTMLElement>('body *')].filter((element) =>
        [...element.childNodes].some(
          (child) => child.nodeType === Node.TEXT_NODE && child.textContent?.trim()
        )
      );
      const sizes = textElements.map((element) => {
        const style = getComputedStyle(element);
        return [Number.parseFloat(style.fontSize), Number.parseFloat(style.lineHeight)];
      });
      textElements.forEach((element, index) => {
        const [size, lineHeight] = sizes[index];
        element.style.setProperty('font-size', `${size * 2}px`, 'important');
        if (Number.isFinite(lineHeight)) {
          element.style.setProperty('line-height', `${lineHeight * 2}px`, 'important');
        }
      });
      const failures: string[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent?.replace(/\s+/g, ' ').trim() ?? '';
        const parent = node.parentElement;
        if (!text || !parent) continue;
        // 読み上げ専用の文字・比較表の専用の横 scroll の中・隠してある物（閉じたメニューなど）は測らない。
        // 固定の header や下の帯のように、いつも見えている物は測る。
        if (
          parent.closest(
            '.sr-only, [role="region"][tabindex="0"], [hidden], [inert], [aria-hidden="true"]'
          )
        )
          continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) {
          if (rect.width < 1 || rect.height < 1) continue;
          if (rect.right > 320.5 || rect.left < -0.5) {
            failures.push(
              `${text.slice(0, 24)} (left ${Math.round(rect.left)}, right ${Math.round(rect.right)})`
            );
            break;
          }
        }
      }
      return failures;
    });
    expect(outside).toEqual([]);
  });
}

// 2026-12-09: 対象の説明に「内製化を進める企業の推進担当」を足した（ADR-0005 の改訂）。
// 狭い幅で、札の名前と読み手の文が、語の途中で折れず、箱の外に出ないことを確かめる。
test.describe('Audience: the people who promote in-house development', () => {
  const PHRASE = '内製化を進める企業の推進担当';
  const MENU_LABEL = '自社開発企業の採用担当・内製化の推進担当の方へ';
  const SHORT_PHRASE = '内製化の推進担当';

  for (const { width, scale } of [
    { width: 320, scale: 100 },
    { width: 375, scale: 100 },
    { width: 768, scale: 100 },
    { width: 1440, scale: 100 },
    { width: 320, scale: 200 },
  ]) {
    test(`the hiring card and the audience sentence keep the phrase whole at ${width}px with ${scale}% text`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      if (scale !== 100)
        await page.addStyleTag({ content: `html { font-size: ${scale}% !important; }` });
      const card = page.locator('#for-hiring');
      await expect(card).toContainText(PHRASE);
      // 札まで画面を送り、現れる（フェードインが終わる）のを待ってから、札の名前と 2 つの塊が、祖先もあわせた
      // 不透明度で見えていることを確かめる（片方だけの opacity-0 や、隠れた祖先も拾う）
      await card.scrollIntoViewIfNeeded();
      await expect
        .poll(
          () =>
            page.evaluate(() => {
              const pill = document.querySelector('#for-hiring > span') as HTMLElement;
              const effective = (element: Element) => {
                let opacity = 1;
                for (let node: Element | null = element; node; node = node.parentElement) {
                  const computed = getComputedStyle(node);
                  if (computed.display === 'none' || computed.visibility !== 'visible') return 0;
                  opacity *= Number(computed.opacity);
                }
                return opacity;
              };
              return Math.min(
                ...[pill, ...pill.querySelectorAll(':scope > span')].map((node) => effective(node))
              );
            }),
          { message: '札の名前（外側・2 つの塊）が、透けている・隠れている', timeout: 5000 }
        )
        .toBeGreaterThan(0.99);
      // 札の名前（ピル）は、見えていて、2 つの塊に分かれている
      const parts = card.locator(':scope > span > span');
      await expect(parts).toHaveCount(2);
      for (const part of await parts.all()) await expect(part).toBeVisible();

      const result = await page.evaluate((percent) => {
        const problems: string[] = [];
        const lineOf = (element: Element) => parseFloat(getComputedStyle(element).lineHeight);
        const article = document.querySelector('#for-hiring') as HTMLElement;
        const pill = article.querySelector(':scope > span') as HTMLElement;
        const box = article.getBoundingClientRect();
        const pillBox = pill.getBoundingClientRect();
        if (pillBox.left < box.left - 0.5 || pillBox.right > box.right + 0.5)
          problems.push('札の名前が札の外に出る');
        // 札の名前は 1 つの箱のまま（外側の inline-block が外れて、行ごとに分かれていない）
        if (getComputedStyle(pill).display === 'inline' || pill.getClientRects().length !== 1)
          problems.push('札の名前の箱が、行ごとに分かれている');
        // 文字 100% では、どちらの塊も 1 行に収まる（文字 200% では、箱より広い塊は中で折れてよい）
        const parts = [...pill.querySelectorAll(':scope > span')];
        if (percent === 100) {
          for (const part of parts) {
            if (part.getBoundingClientRect().height > lineOf(part) * 1.5)
              problems.push(`札の名前の塊が折れる: ${part.textContent}`);
          }
        }
        // 読み手の文の中で、この語が 1 つの塊のまま行をまたがない（文字 100%）
        const phraseSpan = [...document.querySelectorAll('p span')].find((span) =>
          (span.textContent ?? '').startsWith('内製化を進める企業の推進担当の方、')
        );
        if (!phraseSpan) problems.push('読み手の文に、この語の塊が無い');
        else if (
          percent === 100 &&
          phraseSpan.getBoundingClientRect().height > lineOf(phraseSpan) * 1.5
        )
          problems.push('読み手の文で、この語が折れる');
        if (percent === 100 && document.documentElement.scrollWidth > innerWidth + 1)
          problems.push('横スクロールが出る');
        return problems;
      }, scale);
      expect(result).toEqual([]);
    });
  }

  test('the menu names the audience (the short form) and points at the hiring card', async ({
    page,
  }) => {
    await page.goto('/');
    const link = page.locator('footer a[href="/#for-hiring"]');
    await expect(link).toHaveCount(1);
    expect(((await link.textContent()) ?? '').replace(/\s+/g, '')).toBe(MENU_LABEL);
    // リンクの名前（読み上げ・検索に使う名前）が、見える文字と同じ（塊に分けても、空白が入らない）
    await expect(
      page.locator('footer').getByRole('link', { name: MENU_LABEL, exact: true })
    ).toHaveCount(1);
  });

  test('the menu name does not break inside the new phrase at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto('/');
    const link = page.locator('footer a[href="/#for-hiring"]');
    // 「内製化の推進担当」が、行をまたがない（1 つの塊の中で折れない）。列が狭いので、「の方へ」は次の行に送られてよい
    const rects = await link.evaluate((element) => {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent ?? '';
        const at = text.indexOf('内製化の推進担当');
        if (at < 0) continue;
        const range = document.createRange();
        range.setStart(node, at);
        range.setEnd(node, at + '内製化の推進担当'.length);
        return range.getClientRects().length;
      }
      return -1;
    });
    expect(rects, '「内製化の推進担当」が行をまたぐ（または見つからない）').toBe(1);
  });

  test('the home page shows the phrase in exactly the four audience places and not in the descriptions', async ({
    page,
  }) => {
    await page.goto('/');
    const main = page.locator('main');
    // 描画された本文で、ちょうど 4 か所: 読み手の文・使う人ごとの札へのリンク・札の名前・「誰のためか」
    expect((await main.innerText()).split(PHRASE).length - 1, '本文の語の数').toBe(4);
    const sentence = main.locator('aside p', { hasText: 'Griftを使うのは' });
    await expect(sentence).toHaveCount(1);
    await expect(sentence).toContainText(PHRASE);
    await expect(main.locator('a[href="#for-hiring"]', { hasText: PHRASE })).toHaveCount(1);
    await expect(main.locator('#for-hiring > span', { hasText: PHRASE })).toHaveCount(1);
    await expect(main.locator('dl dd', { hasText: PHRASE })).toHaveCount(1);
    // 検索の説明文・共有の説明文には出さない（変数や定数を経由しても、描画された値で見る）
    for (const selector of ['meta[name="description"]', 'meta[property="og:description"]']) {
      const content = (await page.locator(selector).getAttribute('content')) ?? '';
      expect(content.length, `${selector} が空`).toBeGreaterThan(0);
      expect(content, selector).not.toContain(PHRASE);
      expect(content, selector).not.toContain(SHORT_PHRASE);
    }
  });

  test('the FAQ shows the phrase once, in the answer about who the tool is for', async ({
    page,
  }) => {
    await page.goto('/faq/');
    // 答えは閉じた項目の中にあるので、textContent で数える
    const total = await page.locator('main').evaluate((element, phrase) => {
      return (element.textContent ?? '').split(phrase).length - 1;
    }, PHRASE);
    expect(total, 'FAQ の語の数').toBe(1);
    const item = page.locator('main details', { hasText: '誰のためのツールですか？' });
    await expect(item).toHaveCount(1);
    expect(await item.evaluate((element) => element.textContent ?? '')).toContain(PHRASE);
  });

  test('the trial (PoC) recipients in the page body do not include the promoters', async ({
    page,
  }) => {
    // メニュー（フッター）には、全ページで札と同じ名前が出る。受付先を書く本文（main）には出さない
    for (const route of ['/contact/', '/pricing/']) {
      await page.goto(route);
      expect(await page.locator('main').innerText(), route).not.toContain(PHRASE);
    }
  });
});

// 2026-12-09: 「3つの約束」の下の、思想の記事への link の帯。並びを画面の幅（px）で横にすると、
// 文字を 200% にした人（幅 1024〜1280px）では、右の列が頁から出た。置かれた箱の幅（rem）で切り替える。
test.describe('Value band: the links to the philosophy articles stay inside the page', () => {
  for (const { width, scale, direction } of [
    { width: 1280, scale: 100, direction: 'row' },
    { width: 1024, scale: 100, direction: 'row' },
    { width: 1280, scale: 200, direction: 'column' },
    { width: 1024, scale: 200, direction: 'column' },
  ]) {
    test(`at ${width}px with ${scale}% text the band is a ${direction} and nothing sticks out`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      if (scale !== 100)
        await page.addStyleTag({ content: `html { font-size: ${scale}% !important; }` });
      const band = page.locator('#value .fade-in-section', { hasText: 'なぜ点数にしないのか' });
      await expect(band).toHaveCount(1);
      await band.scrollIntoViewIfNeeded();
      const result = await band.evaluate((element) => {
        const problems: string[] = [];
        const box = element.getBoundingClientRect();
        const links = [...element.querySelectorAll('a')];
        for (const link of links) {
          const rect = link.getBoundingClientRect();
          if (rect.left < box.left - 0.5 || rect.right > box.right + 0.5)
            problems.push(`link が帯の外に出る: ${link.textContent?.trim()}`);
          if (rect.right > innerWidth + 0.5)
            problems.push(`link が画面の右に出る: ${link.textContent?.trim()}`);
        }
        if (document.documentElement.scrollWidth > innerWidth + 1) {
          // どの要素が画面の右に出たかを、右端の位置と一緒に挙げる（CI でだけ出るときの手がかり）
          const wide = [...document.body.querySelectorAll('*')]
            .map((node) => ({ node, rect: node.getBoundingClientRect() }))
            .filter(({ rect }) => rect.width > 0 && rect.right > innerWidth + 1)
            .sort((a, b) => b.rect.right - a.rect.right)
            .slice(0, 3)
            .map(({ node, rect }) => {
              const name = `${node.tagName.toLowerCase()}${node.id ? `#${node.id}` : ''}`;
              const text = (node.textContent ?? '').trim().slice(0, 20);
              return `${name}「${text}」right=${Math.round(rect.right)}`;
            });
          problems.push(
            `横スクロールが出る（scrollWidth=${document.documentElement.scrollWidth}、innerWidth=${innerWidth}）: ${wide.join(' / ')}`
          );
        }
        return {
          direction: getComputedStyle(element).flexDirection,
          links: links.length,
          problems,
        };
      });
      expect(result.links, 'link の数').toBeGreaterThan(0);
      expect(result.direction, '帯の並び').toBe(direction);
      expect(result.problems).toEqual([]);
    });
  }
});

// フォームのあるページから、サイト内のリンクで別のフォームのページへ移って送っても、請求が届くこと。
// ClientRouter は同じ中身の inline script を移った先で実行しないため、送信の処理が付かず、請求が保存されなかった。
test.describe('資料請求: サイト内を移動してから送る', () => {
  const routes = [
    { from: '/', to: '/tep/' },
    { from: '/', to: '/pricing/' },
    { from: '/faq/', to: '/contact/' },
  ];

  for (const { from, to } of routes) {
    test(`${from} から ${to} へ移って、資料請求を送れる`, async ({ page }) => {
      const bodies: Record<string, unknown>[] = [];
      await page.route('**/api/contact/document-request', async (route) => {
        expect(route.request().headers()['content-type']).toContain('application/json');
        bodies.push(route.request().postDataJSON());
        await route.fulfill({
          json: {
            ok: true,
            status: 'stored',
            receiptId: 'GRT-TEST-1',
            delivered: false,
            duplicate: false,
            downloadUrl: '/api/contact/document?t=test',
          },
        });
      });
      await page.route('**/api/contact/document?t=*', (route) => route.fulfill({ status: 204 }));

      await page.goto(from);
      // 再読み込みでなく ClientRouter の遷移であることを、window に残した印で確かめる
      await page.evaluate(() => Object.assign(window, { sameDocument: true }));
      const path = to.replace(/\/$/, '');
      await page.locator(`footer a[href="${path}"], footer a[href="${to}"]`).first().click();
      await expect(page).toHaveURL(new RegExp(`${path}/?$`));
      await expect(page.locator('input[name="formToken"]')).toHaveValue(/^[0-9a-f]{32}$/);
      expect(await page.evaluate(() => 'sameDocument' in window)).toBe(true);

      await page.locator('#grift-document-request-name').fill('テスト');
      await page.locator('#grift-document-request-email').fill('test@example.com');
      await page.locator('#grift-document-request-consent').check();
      await page.locator('[data-document-request] button[type="submit"]').click();
      await expect(page.locator('#grift-document-request-result')).toContainText('GRT-TEST-1');
      expect(bodies).toHaveLength(1);
      expect(bodies[0]?.pagePath).toBe(to);
    });
  }
});
