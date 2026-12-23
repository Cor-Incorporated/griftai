import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('DocumentRequestForm（受付後はこの場で PDF）', () => {
  it('stored・delivered=false を受けて、まず beginPdfFetch する', () => {
    const source = readFileSync(
      resolve(__dirname, '../../src/components/common/DocumentRequestForm.astro'),
      'utf8'
    );
    expect(source).toMatch(/stored && data\.delivered === false/);
    const block = source.split('if (stored && data.delivered === false)')[1]?.slice(0, 1000) ?? '';
    expect(block).toMatch(/beginPdfFetch\(url\)/);
    // PDF の取得が先。受付IDの表示はそのあと
    expect(block.indexOf('beginPdfFetch')).toBeLessThan(block.indexOf('data.duplicate'));
  });

  it('通知を待つ表示はこのリリースに存在しない', () => {
    const source = readFileSync(
      resolve(__dirname, '../../src/components/common/DocumentRequestForm.astro'),
      'utf8'
    );
    expect(source).not.toMatch(/msgNotifyPending|notification === 'pending'/);
  });
});
