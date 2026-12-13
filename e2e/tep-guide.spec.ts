import { expect, test } from '@playwright/test';

test('指標のリンクから分母・限界に着き、同じページの別の項目も開ける', async ({ page }) => {
  await page.goto('/tep/#what-test');
  const groups = page.locator('#what details[id^="what-"]');
  await expect(groups).toHaveCount(8);
  const tests = page.locator('#what-test');
  await expect(tests).toBeInViewport();
  await expect(tests.getByText(/同じコミットでテスト/)).toBeVisible();
  await expect(tests.getByText(/テストやコードの質/)).toBeVisible();
  await expect(page.locator('#what-patterns')).not.toHaveAttribute('open', '');
  for (const id of ['what-patterns', 'terms', 'commands-sales', 'commands-engineers']) {
    await page.evaluate((id) => {
      location.hash = id;
    }, id);
    await expect(page.locator('#' + id)).toHaveAttribute('open', '');
  }
});

test.describe('スクリプトを使わず指標を読める', () => {
  test.use({ javaScriptEnabled: false });
  test('見出しと用語から必要な説明と手順に進める', async ({ page }) => {
    await page.goto('/tep/');
    await expect(page.locator('#what-test summary')).toContainText('テスト併修率');
    for (const id of ['what-test', 'commands-sales', 'commands-engineers']) {
      const item = page.locator('#' + id);
      await expect(item).not.toHaveAttribute('open', '');
      await item.locator('summary').press('Enter');
      await expect(item).toHaveAttribute('open', '');
    }
    await expect(page.locator('#commands-engineers')).toContainText('grift verify');
  });
});
