import { describe, expect, it } from 'vitest';
import { keepPhrases, keepTogetherClass, nowrapFacts, nowrapPins } from '../../src/lib/nowrap-pins';

const wrap = (text: string): string => `<span class="${keepTogetherClass}">${text}</span>`;

describe('nowrapPins', () => {
  it('パッケージ名==版を、途中で割れない塊にする', () => {
    expect(nowrapPins('uv tool install grift-cli==1.0.0a1 でインストールします')).toBe(
      `uv tool install ${wrap('grift-cli==1.0.0a1')} でインストールします`
    );
  });

  it('最初のコマンドを、語の間で割れない塊にする', () => {
    expect(nowrapPins('grift me で試せます')).toBe(`${wrap('grift me')} で試せます`);
    expect(nowrapPins('grift verify で検算します')).toBe(`${wrap('grift verify')} で検算します`);
  });

  it('HTML として働く文字は先に escape する', () => {
    const out = nowrapPins('<img src=x onerror=alert(1)> & "grift-cli==1.0.0a1"');
    expect(out).not.toContain('<img');
    expect(out).toContain('&lt;img src=x onerror=alert(1)&gt; &amp; &quot;');
    expect(out).toContain(wrap('grift-cli==1.0.0a1'));
  });

  it('直後の句点・閉じ括弧を塊に含める（行頭禁則）', () => {
    expect(nowrapPins('入れ方は grift me。次に（grift verify）をします')).toBe(
      `入れ方は ${wrap('grift me。')}次に${wrap('（grift verify）')}をします`
    );
  });

  it('半角の括弧・読点も、塊の外に残さない', () => {
    expect(nowrapPins('入れ方(grift me)と、grift-cli==1.0.0a1.')).toBe(
      `入れ方${wrap('(grift me)')}と、${wrap('grift-cli==1.0.0a1.')}`
    );
  });

  it('ピリオドの後ろの grift me は、別の語の一部として包まない', () => {
    expect(nowrapPins('not.grift me')).toBe('not.grift me');
  });

  it('別の語の一部は包まない', () => {
    expect(nowrapPins('grift verify-local と not-grift me')).toBe(
      'grift verify-local と not-grift me'
    );
  });

  it('対象が無い文は escape だけして返す', () => {
    expect(nowrapPins('版を付けずに入れると入ります')).toBe('版を付けずに入れると入ります');
  });
});

describe('nowrapFacts', () => {
  it('日付と期間を、途中のハイフンで割れない塊にする', () => {
    expect(nowrapFacts('（2024-11-13〜2025-11-12）に')).toBe(
      `${wrap('（2024-11-13〜2025-11-12）')}に`
    );
    expect(nowrapFacts('2024-01〜2025-11 の')).toBe(`${wrap('2024-01〜2025-11')} の`);
  });

  it('年月日を、「7日」だけが次の行に離れない塊にする', () => {
    expect(nowrapFacts('2026年11月にISO。有効期間は2026年11月7日から11月7日まで')).toBe(
      `${wrap('2026年11月')}にISO。有効期間は${wrap('2026年11月7日')}から${wrap('11月7日')}まで`
    );
  });

  it.each([
    '1,000 件',
    '3分の1',
    '58 件',
    '23 か月',
    '12か月',
    '53%',
    '1 年',
    '20回',
    '30日',
    '3分',
  ])('数字と単位「%s」を同じ行に置く', (token) => {
    expect(nowrapFacts(`前 ${token} 後`)).toBe(`前 ${wrap(token)} 後`);
  });

  it('直後の句点・読点・閉じ括弧と、直前の開き括弧を塊に含める（行頭禁則）', () => {
    expect(nowrapFacts('変更 58 件。根拠は（2024-01 の 23 か月）、')).toBe(
      `変更 ${wrap('58 件。')}根拠は${wrap('（2024-01')} の ${wrap('23 か月）、')}`
    );
  });

  it('半角の読点・括弧と、数字の前の半角の読点', () => {
    expect(nowrapFacts('変更,58 件,次(1,000 件),')).toBe(
      `変更,${wrap('58 件,')}次${wrap('(1,000 件),')}`
    );
  });

  it('HTML として働く文字は先に escape する', () => {
    const out = nowrapFacts('<script>alert(1)</script> 58 件');
    expect(out).not.toContain('<script>');
    expect(out).toContain('&lt;script&gt;');
    expect(out).toContain(wrap('58 件'));
  });
});

describe('keepPhrases', () => {
  it('決めた語を、直後の読点・括弧とあわせて、割れない塊にする', () => {
    expect(
      keepPhrases('採用担当、内製化を進める企業の推進担当（社内）、本人', [
        '内製化を進める企業の推進担当',
      ])
    ).toBe(`採用担当、${wrap('内製化を進める企業の推進担当')}（社内）、本人`);
    expect(
      keepPhrases('内製化を進める企業の推進担当、本人', ['内製化を進める企業の推進担当'])
    ).toBe(`${wrap('内製化を進める企業の推進担当、')}本人`);
  });

  it('語が無い文は escape だけして返し、HTML として働く文字は先に escape する', () => {
    expect(keepPhrases('<b>本人</b>', ['内製化を進める企業の推進担当'])).toBe(
      '&lt;b&gt;本人&lt;/b&gt;'
    );
  });
});
