import type { APIRoute } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { isPublicCmsEntry } from '@/lib/cms-content';
import {
  columnArticles,
  company,
  contentAsOf,
  griftArticles,
  griftCli,
  siteConfig,
  tepCliText,
  tepComparisonSummary,
  tepComparisons,
  tepFacts,
  tepLabel,
  tepObservationGroups,
  tepTerms,
  validationText,
} from '@/config';
import { getLocalizedUrl } from '@/i18n';
import { siteContent } from '@/i18n/content';

/**
 * llms.txt — AI クローラ・LLM 向けサイト要約（https://llmstxt.org/ 準拠）
 *
 * AI 検索・回答エンジンがサイト構造と提供価値を短時間で把握できるよう、
 * 主要ページ・製品情報・連絡先を Markdown 形式で提供する。
 */
export const GET: APIRoute = async () => {
  const articles = (await getCollection('articles'))
    .filter((entry: CollectionEntry<'articles'>) => isPublicCmsEntry(entry))
    .sort(
      (a: CollectionEntry<'articles'>, b: CollectionEntry<'articles'>) =>
        b.data.pubDate.valueOf() - a.data.pubDate.valueOf()
    );
  const news = (await getCollection('news'))
    .filter((entry: CollectionEntry<'news'>) => isPublicCmsEntry(entry))
    .sort(
      (a: CollectionEntry<'news'>, b: CollectionEntry<'news'>) =>
        b.data.publishedAt.valueOf() - a.data.publishedAt.valueOf()
    );
  const stories: CollectionEntry<'stories'>[] = (await getCollection('stories')).sort(
    (a: CollectionEntry<'stories'>, b: CollectionEntry<'stories'>) => a.data.order - b.data.order
  );
  // 観測と用語の対応は config/tep.ts から作る（/tep/ とトップの「観測すること」と同じ言葉）。
  const observations = tepObservationGroups
    .flatMap((group) => group.observations)
    .map((item) => tepLabel(item))
    .join('、');
  const en = siteContent('en');
  const enUrl = (path: string): string => `${siteConfig.url}${getLocalizedUrl(path, 'en')}`;
  const body = `# Grift

> ${siteConfig.description}

Cor.株式会社は、Git履歴から確かめられる事実（検査値）を取り出すGrift CLIを公開しています。
計測方法の名前はTEP（Technical Evidence Pipeline）です。定義と限界は ${siteConfig.url}/tep/ にまとめています。
${griftCli.measurement}
${griftCli.verification}
1つにまとめた点数（合成スコア）・順位・合否・等級は出しません。テスト併修率を示すときは、必ず「何件のうち何件か」（分子と分母）を添えるのがTEPの決まりです。数値だけで合否を決める使い方は、利用規範で禁じています。

情報は${contentAsOf}時点のもの。

## 要点

- 由来: Cor.株式会社のバリュー「事実を間に置く」から生まれた自社プロダクト
- 対象: 人材紹介会社・SESの営業（推薦の理由を根拠とともに伝える）、自社開発企業の採用担当（候補者本人が共有した記録から、どんな仕事をしてきたかを確かめる）、内製化を進める企業の推進担当（内製化で社内エンジニアを採用する際にも活用できる）、エンジニア本人（経歴書に検算できる事実を添える）
- 提供状況: CLIは公開中（PyPI「${griftCli.packageName}」、v${griftCli.version}は${griftCli.releasedOn}公開、${griftCli.license}ライセンス、Python ${griftCli.pythonRequires}）。${griftCli.releaseNote}営業・採用向けの読み解き画面は準備中です。
- 料金: CLIは無償です。人材紹介会社・SES企業・自社開発企業からテスト導入（PoC）の相談を受け付けています。対象と件数に応じて費用を個別にご案内します。企業向けの正式版は2027年の提供開始を目指しています。価格は未定です。
- データの扱い: ${griftCli.dataHandling}どの記録を共有するかは本人が決めます。
- 共有する前の配慮: ${griftCli.anonymize}${griftCli.disclosure}${griftCli.contributeDryRun}
- 検算: grift verify は、一致（VERIFIED）・不一致（MISMATCH）・検証不能（CANNOT_VERIFY）のいずれかを返します。
- 主な観測: ${observations}。関わり方は本人の同意が記録されているときだけ出す。21日内fix更新と再編集（磨き直し）は傾向の記録で合否に使わない。コードの新しさは指定したときだけ出し、いまのコードの行が書かれてからの新しさを表す指数で、${tepFacts.survivalTauDays}日後に残った行の割合ではない。割合は「何件のうち何件か」と併せて示す。職種や能力の判定には使わない。行動特性は条件に合うときに根拠・統計確度・判定条件・確認観点を付けて示す。CLIの出力での名前は下の「用語の対応」
- レポートの文と確認観点: grift me は作業領域やテストの件数を要約し、条件に合う行動特性があるときは確認観点も示す。grift actor は変更のペースやテストの付け方を件数と期間を添えて説明し、この記録では見えないことを書き、面談で確認したいことを確認観点として続ける。grift project は案件のリポジトリの進め方を同じ決まりで書き、人ごとの数字と関わり方は出さない。grift align は要求と記録の並びに、面談で確認したいことを確認観点として添える。文と確認観点は公開した決定表で数字から選び、AIは使わない。検算に使うデータ（JSON）には入れないので、grift verify で確かめられるのは文の元になった数字のほう。人についての文と確認観点は、本人が名乗ったIDに同意の記録があるときだけ出し、それ以外は出していない理由を1文で書く。複数の人をまとめて出す一覧には文を出さない
- 案件側の宣言との並び: 案件で求める作業の区分・テストの種類・変更のペースなどを案件側が項目ごとに書き出し（grift project）、grift align が候補者の記録と項目ごとに並べる。並びは${tepComparisonSummary}で、総合点・順位・合否・推薦は計算しない。本人が名乗ったIDに同意の記録があるときだけ、面談で確認したいことを確認観点として添える。grift align --team は要求を満たす人数だけを出し、${tepFacts.minTeamSize}人未満のチームでは集計しない
${validationText.llms}
- 利用規範（norms・7条）: 不在を負に読まない／単独で足切りしない／申告を負に読まない／同意なき第三者プロファイリング禁止／監視への転用は非準拠／選択性の明示／重み付け・換算の禁止
- 経緯: 2026年2月に受託開発向けのWeb見積アプリとして着手 → 8月に計測部分をCLIに切り出し → 9月に旧Webアプリを停止し、紹介会社・SESの営業支援へ方針転換。旧プラン（Team Beta / Paid Trial / Estimate Audit）は2026年10月に取り下げ

## 主要ページ

- [トップ](${siteConfig.url}/): 出力の見本・利用する場面・3つの約束・推薦までの流れ・検証と限界・料金と提供状況
- [TEPとは](${siteConfig.url}/tep/): TEPを作った理由・TEPが見るもの・数え方の決まり・しないこと・自己申告の診断との違い・案件側とエンジニア側の使い方・用語の対応表
- [料金と提供状況](${siteConfig.url}/pricing/): CLIは無償、テスト導入は個別案内、企業向けの正式版は2027年の提供開始を目指す
- [FAQ](${siteConfig.url}/faq/): 計測のしかた・データと同意・料金と始め方
- [コラム一覧](${siteConfig.url}/column/): 推薦・採用の困りごとを描いた話と、受託開発の見積・要件定義・上流工程とAIに関する解説記事
- [記事](${siteConfig.url}/articles/): Griftについての記事。下書きは出していない
- [お知らせ](${siteConfig.url}/news/): GriftとCor.株式会社からのお知らせ。下書きは出していない
- [お問い合わせ](${siteConfig.url}/contact/): Cor.株式会社のAI受付・電話窓口
- [導入検討資料](${siteConfig.url}/materials/): 導入検討企業向けのPDFの請求フォームと、資料の内容
- [プライバシーポリシー](${siteConfig.url}/privacy/)
- [利用規約](${siteConfig.url}/terms/)

## English

${en.description}

- Measurement: ${en.griftCli.measurement.trim()}
- Verification: ${en.griftCli.verification.trim()}
- Data handling: ${en.griftCli.dataHandling.trim()}
- Version: ${en.griftCli.releaseNote.trim()}
- Getting started: ${griftCli.installCommand}, then ${griftCli.firstRunCommand}. ${en.griftCli.menu}For the full report, run ${griftCli.fullCommand}.
- Exports: ${griftCli.outputCommand} for an 11-column table, ${griftCli.csvCommand} for a 24-column CSV.
- Optional contributions: ${en.griftCli.contributeDryRun.trim()}
- [Home](${enUrl('/')}): sample output, uses by role, what is available now, validation, pricing
- [What is TEP?](${enUrl('/tep/')}): what is counted, what the numbers cannot tell you, rules for counting, glossary
- [Pricing and availability](${enUrl('/pricing/')}): the CLI is free; test deployments (PoC) are quoted individually; the full version is planned for 2027
- [FAQ](${enUrl('/faq/')}): how it measures, data and consent, pricing and getting started
- [Referral and hiring stories](${enUrl('/column/')}): examples for engineers, recruiters and sales teams
- [Contact](${enUrl('/contact/')}): Cor.Inc.'s AI reception and phone
- [Product guide](${enUrl('/materials/')}): request form and contents of the PDF for companies considering Grift
- [Privacy Policy](${enUrl('/privacy/')}) and [Terms of Use](${enUrl('/terms/')}): English translations; the Japanese versions are authoritative

## 記事

${articles.map((article: CollectionEntry<'articles'>) => `- [${article.data.title}](${siteConfig.url}/articles/${article.id}/): ${article.data.description}`).join('\n')}

## お知らせ

${news.map((entry: CollectionEntry<'news'>) => `- [${entry.data.title}](${siteConfig.url}/news/${entry.id}/): ${entry.data.description}`).join('\n')}

## 推薦・採用の現場で起きる困りごと

よくある場面をもとにした物語。登場する会社・人物・数値は架空。

${stories.map((story) => `- [${story.data.title}](${siteConfig.url}/column/${story.id}/): ${story.data.who}「${story.data.problem}」`).join('\n')}

## 用語の対応（サイトの言葉とCLIの言葉）

サイトの用語と、やさしい言い方と、CLI の出力・文書（metrics-guide）での名前の対応。${siteConfig.url}/tep/ の対応表と同じ。
テスト併修率は metrics-guide では「テスト同期変更率」とも書く。

| サイトの用語 | やさしい言い方 | CLI |
|---|---|---|
${tepTerms.map((term) => `| ${term.site} | ${term.plain} | ${tepCliText(term)} |`).join('\n')}

並びの${tepComparisons.length}通り（grift align の comparison）: ${tepComparisons.map((item) => `${item.site}（${item.cli}）`).join('、')}

## 一次情報

- 導入: ${griftCli.installCommand} でインストールし、リポジトリの中で ${griftCli.firstRunCommand} を実行します。uv で1回だけ試すときは ${griftCli.tryCommand} です。複数のリポジトリは ${griftCli.multiRepoCommand} でまとめて確認します。
- 操作: ${griftCli.menu}最初から全文を読むには ${griftCli.fullCommand} を実行します。
- 保存: ${griftCli.outputCommand} で11列の比較表、${griftCli.csvCommand} で24列のCSVを保存します。
- [Windowsでの導入](${siteConfig.url}/faq/#windows): PowerShellの手順と、pip や PATH で困った場合の対処
- grift me の実行結果（トップの #product-demo）: ${griftCli.sampleNote}
- GitHub: ${griftCli.github}
- PyPI（v${griftCli.version}）: ${griftCli.releaseUrl}
- PyPI: ${griftCli.pypi}
- 利用規範（norms）: ${griftCli.norms}
- 指標の読み方（metrics-guide）: ${griftCli.metricsGuide}
${griftArticles.map((article) => `- Griftの思想（${article.platform}・代表 ${article.author}）: ${article.url}`).join('\n')}

## 運営会社

- ${company.lead}
- 所在地: 〒810-0001 福岡県福岡市中央区天神2丁目3-10 天神パインクレスト719号
- 電話: 050-1792-9351（AI受付の電話窓口）
- コーポレートサイト: https://cor-jp.com
- 会社概要: https://cor-jp.com/company/
- ミッション: 立場を持たないAIやデータを間に置き、人と組織が自分の意思で舵を切れる世界をつくる。
- バリュー: 事実を間に置く／守るべきものを、誠実に守る
- 情報セキュリティ: Cor.株式会社は、2026年11月にISO/IEC 27001:2022（ISMS）の認証を取得しました。対象範囲は「ソフトウエアの受託開発および運用」です。認証機関はSGSジャパン（SGS）、登録番号はJP26/00000364です。有効期間は2026年11月7日から2029年11月7日までです。有効期間中の維持審査にて登録の継続が認められる限り有効です。
- 福岡を代表する企業100選 2026-2027 に選出
- 相談窓口: ${siteConfig.url}/contact/ 経由のAI受付

## 受託開発の見積・要件定義（運営会社Cor.の解説記事）

Cor.株式会社の受託開発の解説で、Griftの機能の説明ではない。

${columnArticles.map(({ title, href }) => `- [${title}](${siteConfig.url}${href})`).join('\n')}
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
