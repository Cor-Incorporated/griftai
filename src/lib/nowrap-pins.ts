/**
 * 狭い幅で、途中のハイフンや単位の前で割れると別の物に読める塊を、割らない塊（nowrap）にする。
 * 先に HTML を escape してから包むので、`set:html` で出しても、文の中の文字が HTML として働くことはない。
 */
const escapeHtml = (text: string): string =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/**
 * 割らない塊に付ける class。行に収まるときは 1 つの塊のまま次の行へ送り、画面より広いとき（文字を 200% にした 320px など）だけ
 * 中で割る。`whitespace-nowrap` だと画面より広い塊が横にはみ出る。
 */
export const keepTogetherClass = 'inline-block max-w-full wrap-anywhere';

/**
 * 塊の直前の開き括弧と、直後の句点・読点・閉じ括弧を、塊に含める。含めないと、塊（inline-block）と句読点の間で折り返せてしまい、
 * 行が「。」や「）」で始まる（日本語の行頭禁則が外れる）。
 */
const wrapNowrap = (text: string, core: RegExp): string =>
  escapeHtml(text).replace(
    new RegExp(`([（「『【(]?(?:${core.source})[。、，．）」』】),.;:]*)`, 'g'),
    `<span class="${keepTogetherClass}">$1</span>`
  );

/**
 * パッケージ名==版（例: grift-cli==1.0.0a1）と、最初のコマンド（grift me）。
 * `grift-` と `cli==1.0.0a1` に割れると入れ方が別の物に読め、`grift` と `me` が行を分けると別の語に見える。
 */
const PIN = /[A-Za-z][\w.-]*==[\w.]+|(?<![\w.-])grift (?:me|verify)(?![\w-])/;

/**
 * 日付と期間（例: 2024-11-13〜2025-11-12・2026年11月7日）と、数字に単位が付いた塊（例: 58 件・23 か月）。
 * 日付が途中のハイフンで割れる、数字と単位が別の行に離れる、のを避ける。
 */
const FACT_TOKEN =
  /\d{4}-\d{2}(?:-\d{2})?(?:〜\d{4}-\d{2}(?:-\d{2})?)?|\d{4}年\d{1,2}月(?:\d{1,2}日)?|\d{1,2}月\d{1,2}日|(?<!\d)(?<!\d[,.])\d+(?:,\d{3})*(?:\.\d+)? ?(?:件|か月|年|回|日|分(?:の\d+)?|%)/;

export const nowrapPins = (text: string): string => wrapNowrap(text, PIN);

export const nowrapFacts = (text: string): string => wrapNowrap(text, FACT_TOKEN);

/** 決めた語（例: 呼び方が 1 つに決まっている対象の名前）を、行をまたがない塊にする。 */
export const keepPhrases = (text: string, phrases: readonly string[]): string =>
  wrapNowrap(text, new RegExp(phrases.join('|')));
