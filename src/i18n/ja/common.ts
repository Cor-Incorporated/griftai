/** 共通の部品（ヘッダー、フッター、資料の案内、著者欄など）の文。英語は en/common.ts。 */
export const common = {
  skipLink: 'メインコンテンツへ移動',
  // ヘッダー
  homeLabel: (siteName: string): string => `${siteName} トップ`,
  mainNavLabel: 'Main navigation',
  corSite: 'Cor. のサイトへ',
  receptionLabel: 'Cor.のAI受付',
  menuOpen: 'モバイルメニューを開く',
  menuClose: 'モバイルメニューを閉じる',
  mobileNavLabel: 'モバイルナビゲーション',
  languageNavLabel: '言語の切り替え',
  // フッター
  logoAlt: (siteName: string): string => `${siteName} ロゴ`,
  footerAddress: undefined as string | undefined,
  footerTrial: 'テスト導入を相談する（Cor.のAI受付）',
  footerGithub: 'GitHubでGrift CLIを見る（エンジニアの方）',
  footerSolutions: '使い方',
  footerResources: '案内',
  footerCompany: '運営会社',
  commonLinksLabel: '共通リンク',
  sitesLabel: 'サイト切替',
  // パンくず・目次・ページ末
  breadcrumbHome: 'トップ',
  breadcrumbLabel: 'パンくずリスト',
  breadcrumbSchemaHome: 'ホーム',
  tocHeading: 'このページの内容',
  tocLabel: 'ページ内目次',
  nextStep: '次の一歩',
  // 著者欄
  authorHeading: 'この記事を書いた人',
  companyProfile: '会社概要を見る',
  // 追従する相談の帯
  floatingNote: 'Grift ・ テスト導入（PoC）の相談を受付中',
  trialCta: 'テスト導入を相談する',
  close: '閉じる',
  // 資料の案内
  deckHeading: 'まずは資料で、Griftの中身を確かめる',
  deckSample: 'まず出力の見本を見る',
  deckBullet: '・',
  deckDirect: (title: string, format: string, pages: number, size: string): string =>
    `${title}を直接ダウンロード（${format}・${pages}ページ・${size}）`,
  deckVersion: (date: string, pages: number, size: string, note: string): string =>
    `資料版: ${date}・${pages}ページ・${size}。${note}`,
  // エンブレム
  emblemAlt: '福岡を代表する企業100選 2026-2027（Made In Local 選出）',
  // トップの出力例の要約
  showcase: {
    label: 'Grift CLIの出力例の要約',
    heading: '面談の準備',
    badge: 'サンプルリポジトリの実行結果',
    viewpointLabel: '面談での確認観点',
    period: '2024年1月から2025年11月まで、23か月すべてに変更の記録があります。',
    changesBefore: '本人の変更',
    changesAfter: (total: number): string => `件 ／ 全${total}件`,
    area: (label: string, count: number): string => `${label} ${count}件`,
    limitsSummary: 'この記録だけで判断できないこと',
    limits:
      '本番の変更28件のうち、同じ変更にテストを添えた記録は0件です。テストだけを変えた変更は23件あり、機能とテストを別々に記録した可能性があります。どの修正に対応するテストかは、本人に確認します。履歴に残らない仕事も、この記録からは分かりません。',
    readMore: (label: string): string => `${label}の読み方`,
  },
  // トップの会社の紹介
  proof: {
    kicker: '開発の背景',
    heading: 'Griftをつくった理由',
    body: '経歴書を読んでも、どんな変更を重ねてきたかは見えにくいものです。内製化支援の開発ファーム、Cor.株式会社では、本人が仕事を説明する材料をgit履歴から取り出せるようにしました。',
    aboutLink: 'Cor.株式会社の考え方を読む →',
    missionLabel: 'ミッション',
    mission: '立場を持たないAIやデータを間に置き、人と組織が自分の意思で舵を切れる世界をつくる。',
    securityLabel: '情報セキュリティ',
    security:
      'Cor.株式会社は、2026年11月にISO/IEC 27001:2022（ISMS）の認証を取得しました。対象範囲は「ソフトウエアの受託開発および運用」です。認証機関はSGSジャパン（SGS）、登録番号はJP26/00000364です。有効期間は2026年11月7日から2029年11月7日までです。有効期間中の維持審査にて登録の継続が認められる限り有効です。',
    awardLabel: '福岡を代表する企業100選',
    awardBefore: '「福岡を代表する',
    awardKeep: '企業100選 2026-2027」',
    awardMiddle: '（Made In Local）に選ばれ、',
    awardLink: '特設ページ',
    awardAfter: 'で紹介されています。',
    ossLabel: 'OSSの開発・運用実績',
    ossLogoAlt: 'Engineer Cafe（エンジニアカフェ）',
    oss: '福岡市のエンジニアカフェ向けに、多言語音声AI受付「Engineer Cafe Navigator」を開発し、OSSとして公開しています（実運用中）。',
    ossLink: '事例を読む',
  },
  // トップの読み物の案内。英語の無いコラムと記事は、英語では出さない
  reading: {
    heading: 'なぜ点数にしないのか',
    article: (platform: string): string => `Griftの思想を${platform}で読む`,
    links: [
      { href: '/column/', label: '推薦・採用の困りごとから読む' },
      { href: '/articles/', label: '技術記事を読む' },
    ],
  },
  // 構造化データ
  featureDenominator: '数値ごとの「何件のうち何件か」と計測条件の併記',
  offerName: 'Grift CLI（MITライセンス）',
  keywords: 'Grift,Grift CLI,grift-cli,TEP,git履歴,エンジニア 経歴書,推薦根拠,人材紹介,SES営業,OSS',
  award: '福岡を代表する企業100選 2026-2027',
  // エラーのページ
  errorHome: 'トップへ戻る',
  errorContact: 'お問い合わせ',
  notFoundTitle: 'ページが見つかりません',
  notFoundDescription: 'お探しのページは存在しないか、移動された可能性があります。',
  notFoundMessage:
    'お探しのページは、移動または削除されたか、公開を終了した可能性があります。トップページか各メニューから、もう一度ご確認ください。',
};
