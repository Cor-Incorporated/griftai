# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Japanese-first Astro landing site for **Grift** (`griftai.org`). Built on the Virex template, stripped down to a focused marketing site for Cor.inc's Grift: an OSS CLI (`grift-cli`, MIT) that extracts verifiable facts from engineers' git history (no LLM, no scores), plus a trial (PoC) for recruiting/SES agencies and in-house hiring teams at companies that build their own software (ADR-0005 revision 2026-10-26). Grift is also described for the people who promote in-house development (内製化) at companies, because it helps when they hire in-house engineers (ADR-0005 revision 2026-12-09); the PoC audience is unchanged. Positioning since 2026-10: ADR-0005 (the former AI-estimation web app and Team Beta plans were withdrawn). Content and copy target the Japanese market.

## Commands

```bash
npm run dev          # Start dev server
npm run build        # Production build (outputs to dist/)
npm run preview      # Preview production build locally
npm run check        # Lint + format check + astro check + check:cta + check:metrics + check:terms (CI gate)
npm run lint         # ESLint only
npm run lint:fix     # ESLint with auto-fix
npm run format       # Prettier write
npm run format:check # Prettier check only
npm run check:cta    # No hard-coded Cor contact URLs outside the CTA builder (scripts/check-cta-hardcode.mjs)
npm run check:metrics # No unvalidated marketing metrics in public copy (scripts/check-forbidden-metrics.mjs)
npm run check:terms  # Plain words for non-engineers (scripts/check-plain-terms.mjs, see Key Conventions)
npm run test:unit    # Vitest
npm run test:e2e     # Playwright smoke test (e2e/smoke.spec.ts); run after a build
npm run test:e2e:a11y # Playwright accessibility test (e2e/a11y.spec.ts)
npm run test:e2e:production # smoke + a11y against the live https://griftai.org/ (E2E_BASE_URL; no local preview; 3 local-build analytics tests skip)
npm run test         # test:unit + build + test:e2e
```

CI runs `npm run check`, `npm run test:unit`, `npm run build` and the Playwright smoke test on every PR and on pushes to `main`, `feat/**`, `fix/**` and `chore/**` (see CI/CD). They must pass.

## Architecture

**Stack**: Astro 7 (SSG) + Tailwind CSS v4 (via `@tailwindcss/vite`) + TypeScript (strict) + MDX

**Published pages** (everything else is template scaffolding, not live):
- Marketing: `/` `/tep` `/pricing` `/faq` `/contact` `/materials` (`/team-beta` and `/estimate-audit` were removed; `public/_redirects` sends them to `/` with 301). `/tep` explains TEP (the method behind Grift) for non-engineer readers
- Articles and news (Sveltia CMS, ADR-0007): `/articles` `/articles/<slug>` `/news` `/news/<slug>` from `src/content/articles` and `src/content/news`. Drafts (`isDraft: true`) are not published. The admin UI is `cms/` on a separate origin and is not deployed yet (`docs/cms.md`)
- Legal: `/privacy` `/terms`
- English (ADR-0009): `/en/` versions of `/` `/tep` `/pricing` `/faq` `/contact` `/materials` `/column` `/privacy` `/terms` and the 404 page. The list is `LOCALIZED_PATHS` in `src/i18n/index.ts`. Grift stories have English versions under `/en/column/` from `src/content/stories-en/*.md`. SEO columns, articles and news are Japanese only
- Grift stories (fictional): `/column/<id>/` from `src/content/stories/*.md` (linked from the top page's 課題 cards; each story page shows 「登場する会社・人物・数値は架空です。」 once before the body; titles, labels, cards and links never say 架空 or 物語, they name the situation)
- SEO columns (keyword pages delivered by an external SEO vendor): `/column` + 10 keyword pages (`ai-estimate-automation`, `ai-tool-requirement-definition`, `automation-ai-develop-estimate`, `automation-tool-requirement`, `basis-estimate-automation`, `cost-ai-develop-estimate`, `create-estimate-automation`, `market-price-ai-develop`, `requirement-definition-ai`, `tool-upstream-process-ai`)
- Machine-readable: `/robots.txt` `/llms.txt` `/sitemap-index.xml`
- Error pages: `403` `404` `500`

**Key directories**:
- `src/config/` — Centralized site config (site metadata, navigation, features, contact, content strings). Import from `@/config`. Article and news CMS fields: `cms-contract.ts` (source) and `cms-schema.ts` (Zod).
- `cms/` — Sveltia CMS admin (separate Vite build, not served from griftai.org). `workers/sveltia-cms-auth/` — GitHub OAuth broker. See `docs/cms.md` and ADR-0007.
- `src/lib/types.ts` — Shared TypeScript types for all config and data structures.
- `src/layouts/` — `MarketingLayout` is the primary layout for public pages.
- `src/components/sections/marketing/` — Landing page sections (Hero, CTA, Features, HowItWorks, etc.).
- `src/content/` — Astro Content Collections, schema in `src/content.config.ts`. Published pages read `stories`, `storiesEn`, `articles` and `news`. `blog`, `docs`, `changelog` and `testimonials` are Virex leftovers (issue #32).
- `docs/adr/` — Decisions (index: `docs/adr/README.md`). ADR-0005 and ADR-0006 hold the current positioning and first view; ADR-0001 and ADR-0003 (Team Beta) are superseded.
- `planning/blueprint-docs/` and `docs/lp-storytelling-research.md` — Historical (2026-03): written for the withdrawn AI-estimation web app and Grift Beta, including plan prices. Do not take copy, prices or features from them. `docs/01`–`09` describe the Virex template.

**Path aliases** (tsconfig.json):
- `@/*` → `src/*`
- `@components/*`, `@sections/*`, `@ui/*`, `@forms/*`, `@layout/*`, `@dashboard/*`, `@dashboard-ui/*`

**Config pattern**: Individual config files (`site.ts`, `navigation.ts`, `features.ts`, `content.ts`, `contact.ts`) are merged into a single `siteConfig` object in `src/config/index.ts`.

## CI/CD

GitHub Actions (`.github/workflows/ci.yml`), on every PR and on pushes to `main`, `feat/**`, `fix/**` and `chore/**`:
- **quality** job: `npm run check` + `npm run test:unit` + `npm run build`
- **cor-voice sync**: the `quality` job also clones `Cor-Incorporated/corsweb2024` (`develop`) and fails when `.claude/skills/cor-voice/` differs, printing the differing files and diff (corsweb2024 is the source of truth)
- **e2e-smoke** job: Playwright smoke test against the built site (`npm run test:e2e`)
- **a11y** job: Playwright accessibility test, non-blocking (`continue-on-error`)
- **deploy_gate** + **deploy** jobs: Cloudflare Pages via Wrangler, only on a `main` push after quality and e2e-smoke pass, and only when the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets are set. They are not set, so the deploy job is skipped (checked 2026-10-27, run 40422259042)
- Production and PR previews are actually deployed by the Cloudflare Pages Git integration (project `griftai`; the "Cloudflare Pages" check on each commit and PR), not by this workflow
- Node 24 (see `.node-version`), project name: `griftai`

Open PRs against `develop`. `main` is production and changes only through a release PR from `develop` to `main` (title `release: YYYY-MM-DD develop → main`) that a human merges after CI passes; merging to `main` deploys production (decided 2026-10-30, see PR #102). CI runs on pull requests, on pushes to `main`, `feat/**`, `fix/**` and `chore/**`, and on `workflow_dispatch`, so a push to `develop` itself does not start a run; the release PR does.

## Key Conventions

- Public copy is Japanese (root) and English (`/en/`). The page bodies are shared (`src/components/pages/`) and the text lives in `src/i18n/ja/` and `src/i18n/en/` (plus `src/config/` for Japanese facts): change both languages in the same PR. English follows the terms and numbers of the English product guide, not a literal translation. `/privacy` and `/terms` are separate files per language; the Japanese text is authoritative. CTA links point to `https://cor-jp.com/contact/chat`.
- Japanese text and the CEO's voice: when you write or edit Japanese text (pages, components, config strings, stories, llms.txt, PR descriptions, commit messages), always proofread it with the yomiyasu skill (`.claude/skills/yomiyasu/`, nanaism/yomiyasu v2.1.3, MIT; scripts and body vendored unchanged, Cor.-specific sections appended at the end of SKILL.md) and use the cor-voice skill (`.claude/skills/cor-voice/`) to pick the register and keep the CEO's (寺田康佑) way of writing. Not needed for reports after code changes. Keep `.claude/skills/cor-voice/` identical to the copy in Cor-Incorporated/corsweb2024. Codex, OpenCode, Pi and dsh read the same rule in `AGENTS.md`. Cursor reads `.cursor/rules/japanese-copy.mdc` for pages, components, layouts, config strings, stories and llms.txt. For the delivered SEO column pages, keep the keyword phrases in titles and headings.
- The 10 delivered SEO columns are commentary on Cor.'s contract development, not Grift features (ADR-0008): they show `DevelopmentColumnNote` under the author, end with `DevelopmentContact` instead of `DocumentDownload`, and are linked only from `/column/`, each other, the sitemap and llms.txt. Do not delete or redirect them before the keyword contract ends (around May–June 2027).
- Japanese stories (`/column/<id>/`) and articles include `ArticleAuthor` (the author 寺田康佑 and a short company profile; facts in `src/config/author.ts`, mirrored from cor-jp.com) and `DocumentDownload` (the request form for the Grift product guide, described in `src/config/documents.ts`; the PDF lives in a private R2 bucket and is handed over with a time-limited link after the form, never as a public file: `docs/document-request-form-release.md`). English stories link to `/en/materials/` through `StoryNextStep`. The delivered SEO columns start with `KeyPoints` (the card summary from `src/config/columns.ts`). The Article JSON-LD author is the founder Person with the same `@id` as on cor-jp.com.
- Wording: call the agency trial 「テスト導入（PoC）」 and its CTA 「テスト導入を相談する」, in the header too (English: "Ask about a test deployment"); do not use 「試行」 (ADR-0005, revised 2026-12-27).
- Links to the articles on Grift's philosophy (Qiita / note) live in `griftArticles` in `src/config/site.ts`.
- Pricing: Grift CLI is free (MIT); the agency trial is "個別案内". Do not publish plan prices until the official price is decided (ADR-0005).
- Sitemap is filtered to an allowlist of published pages (configured in `astro.config.mjs`).
- Grift CLI facts (version, release date, license, links) come from `griftCli` in `src/config/site.ts`; keep them in sync with PyPI / Cor-Incorporated/grift-cli.
- The site shows the stable Grift CLI v1.1.2 (released 2026-12-29), which PyPI installs without a version pin. Take the install and run commands (`installCommand`, `firstRunCommand`, `tryCommand`, `fullCommand`, `multiRepoCommand`, `outputCommand`, `csvCommand`, `dryRunCommand`, `verifyCommand`, and the Windows commands) and the release note (`releaseNote`) from `griftCli` in `src/config/site.ts`; do not write `==<version>` or pipx install lines in copy or stories (`tests/unit/cli-release.test.ts`). The top page's output example uses the full output, interactive summary and project exports in `tests/fixtures/grift-me-sample/`. Rebuild them with the steps in `build_repo.py` whenever the version changes (`tests/unit/cli-output-label.test.ts` compares them).
- Plain words for non-engineers: what Grift CLI counts, the numbers fixed by the CLI (`tepFacts`), and the glossary (plain wording ↔ site term ↔ CLI name) live in `src/config/tep.ts`, read by `/tep`, the top page's ProductShowcase, the FAQ, llms.txt and the structured data. CLI key names (snake_case keys and versioned output names such as `report-v2`; the rule is in `scripts/lib/cli-key-names.mjs`) go only in the `cli` / `cliNote` values of that file. English metric names and commands may still appear as the original term in parentheses. `npm run check:terms` (`scripts/check-plain-terms.mjs`) checks the source (pages, components, layouts, config including the rest of `tep.ts`, stories), and the e2e smoke test checks every page in the sitemap except `/tep/`.
  公開リポジトリでの検証の数は `validationFacts`（`src/config/tep.ts`）が出典で、トップ・FAQ・llms.txt が読む。
- Icons use `astro-icon` with `@iconify-json/lucide` and `@iconify-json/simple-icons`.
- ESLint flat config (`eslint.config.mjs`): recommended + astro plugin + typescript-eslint + prettier.

## Japanese outbound text in any harness (generated)

Codex, OpenCode, Pi, dsh and Grok read this section from AGENTS.md, Claude Code from CLAUDE.md, and Cursor the same text from `.cursor/rules/cor-voice.mdc`.

<!-- BEGIN cor-voice harness entry (generated from .claude/skills/cor-voice-gate/references/harness-entry.md by .claude/skills/cor-voice-gate/scripts/render_harness_entries.py; edit the source and run --write) -->
日本語の対外文（記事、ニュース、SNS、顧客・候補者・取引先へのメールと返信、提案、社内の手順書と説明、PR の説明）を書くとき・直すときの手順です。規則の本文は次の 3 つのスキルにあり、ここには写しません。

1. 書く前に `.claude/skills/cor-voice/SKILL.md` の 1〜6 章（6A を含む）を読みます。推敲の規則と検査は `.claude/skills/yomiyasu/SKILL.md`、公開・送信の前のゲートは `.claude/skills/cor-voice-gate/SKILL.md` です。
2. cor-voice の 2 章で場面（会社として、代表の名前で、技術の記事、メールと返信）を選び、yomiyasu の文書の種類（記事は article、メールは mail、手順書は manual、LP と告知は promo）を決めます。
3. 依頼と資料にない事実は足しません。数字、日付、期間、社名と顧客名、価格、実績、人の発言、依頼に無い frontmatter の項目がこれに当たります。足りない値は本文で作らず、本文の外に「確かめたい点」として書きます。ISMS など現在の事実は、`.claude/skills/cor-voice/references/facts.json` の記録にある範囲だけを書きます。
4. 下書きをファイルに保存し、次の手順で検査します。どのハーネスでも、人が端末で打っても同じ手順です。
   - `python3 -I .claude/skills/cor-voice-gate/scripts/voice_gate.py init --run-dir .yomiyasu/gate/<名前> --draft <下書き> --scene <company|founder|tech|mail|founder-x> --doc-type <種類> --gate <fast|full> --material <依頼> --material <資料>`（依頼と資料は別のファイルにします。founder-x は代表個人の X だけ。直す前の原文があれば `--source <原文>` も付けます。Fast と Full の分け方は cor-voice-gate の「Fast / Full」にあります）
   - `.yomiyasu/gate/<名前>/review.md` の表に、項目ごとの判定（pass、fail、n/a）と根拠を書きます。項目の中身は cor-voice-gate の同じ番号の節です。表の上の「読んだ下書きの sha256」は、読んだ版の値（`shasum -a 256 <下書き>`）にします。
   - `python3 -I .claude/skills/cor-voice-gate/scripts/voice_gate.py check --run-dir .yomiyasu/gate/<名前>` を実行します。中で `cor_voice_lint.py check`、`yomiyasu_check.py run --fact-gaps` と `verify` が動き、結果は同じフォルダの `result.md` と `result.json` に残ります。終了コードが 0 でなければ、`result.md` の理由を直して、もう一度実行します。
5. 公開、送信、投稿、push はしません。返すのは、仕上げた本文、確かめたい点、記録のフォルダのパスです。本文はファイルにも残し、最後の返答に本文とそのパスを書きます。作業の報告や検査の記録を本文に混ぜません。
<!-- END cor-voice harness entry -->
