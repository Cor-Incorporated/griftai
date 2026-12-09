import { describe, expect, it } from 'vitest';
import { labelParts } from '../../src/lib/label-parts';

describe('labelParts', () => {
  it('「・」の区切りで分け、区切りの「・」は前の塊に付ける', () => {
    expect(labelParts('自社開発企業の採用担当・内製化を進める企業の推進担当の方へ')).toEqual([
      '自社開発企業の採用担当・',
      '内製化を進める企業の推進担当の方へ',
    ]);
    expect(labelParts('人材紹介会社・SESの営業の方へ')).toEqual([
      '人材紹介会社・',
      'SESの営業の方へ',
    ]);
  });

  it('「・」が無い名前は 1 つの塊のまま', () => {
    expect(labelParts('エンジニアの方へ')).toEqual(['エンジニアの方へ']);
  });

  it('連続する「・」と末尾の「・」でも、文字を落とさない', () => {
    for (const label of ['あ・・い', 'あ・', '・あ', '']) {
      expect(labelParts(label).join('')).toBe(label);
    }
  });
});
