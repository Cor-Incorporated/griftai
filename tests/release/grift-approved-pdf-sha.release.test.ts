import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/** 顧客向け原本（2026-12-27 の版・約 15MB・Canva DAHdlFbOzLs）。リポには含めない。 */
export const APPROVED_GRIFT_CUSTOMER_PDF_SHA256 =
  '287cdb152dd62637a497f6bcf81e912d7518d3356c4d4c909ae56e299720d9fc';

export const APPROVED_NAMED_ORIGINAL_FILENAME = 'grift-cli-overview-approved.pdf';

const defaultFixturePath = fileURLToPath(
  new URL(`../fixtures/approved/${APPROVED_NAMED_ORIGINAL_FILENAME}`, import.meta.url)
);

export function approvedOriginalPath(): string {
  const fromEnv = process.env.GRIFT_APPROVED_CUSTOMER_PDF_PATH?.trim();
  return fromEnv || defaultFixturePath;
}

function sha256HexOfFile(path: string): string {
  const out = execFileSync('shasum', ['-a', '256', path], { encoding: 'utf8' });
  return out.trim().split(/\s+/)[0] ?? '';
}

describe('release: 承認原本 PDF SHA（named original）', () => {
  it('fixture が無い場合は失敗し、release 前に配置を要求する', () => {
    const pdfPath = approvedOriginalPath();
    expect(
      existsSync(pdfPath),
      `承認原本が見つかりません: ${pdfPath}（${APPROVED_NAMED_ORIGINAL_FILENAME} を置くか GRIFT_APPROVED_CUSTOMER_PDF_PATH を設定）`
    ).toBe(true);
    const hash = sha256HexOfFile(pdfPath);
    expect(hash).toBe(APPROVED_GRIFT_CUSTOMER_PDF_SHA256);
  });
});
