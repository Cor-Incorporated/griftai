import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('DocumentRequestForm（通知失敗時も PDF）', () => {
  it('stored・delivered=false なら notification pending でも beginPdfFetch する', () => {
    const source = readFileSync(
      resolve(__dirname, '../../src/components/common/DocumentRequestForm.astro'),
      'utf8'
    );
    expect(source).toMatch(/stored && data\.delivered === false/);
    expect(source).toMatch(/data\.notification === 'pending'/);
    const block = source.split('if (stored && data.delivered === false)')[1]?.slice(0, 500) ?? '';
    expect(block).toMatch(/beginPdfFetch\(\)/);
    expect(block.indexOf('beginPdfFetch')).toBeLessThan(
      block.indexOf("notification === 'pending'")
    );
  });
});
