import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/** 承認済み原本（判断表）と同一バイトであること。ファイル本文はテストが読まず shasum のみ。 */
const APPROVED_GRIFT_CUSTOMER_PDF_SHA256 =
  'd819832e7aa161a50ded62c70097f576a0ad71ffd610d70238018593ab24a027';

const defaultFixturePath = fileURLToPath(
  new URL('../../tests/fixtures/approved/grift-cli-overview.pdf', import.meta.url),
);

function approvedPdfPath(): string | null {
  const fromEnv = process.env.GRIFT_APPROVED_CUSTOMER_PDF_PATH?.trim();
  const candidate = fromEnv || defaultFixturePath;
  return existsSync(candidate) ? candidate : null;
}

function sha256HexOfFile(path: string): string {
  const out = execFileSync('shasum', ['-a', '256', path], { encoding: 'utf8' });
  return out.trim().split(/\s+/)[0] ?? '';
}

describe('配布 PDF の SHA-256（承認原本・ローカル named original）', () => {
  it.runIf(approvedPdfPath() !== null)('named original の SHA が判断表と一致する', () => {
    const pdfPath = approvedPdfPath()!;
    const hash = sha256HexOfFile(pdfPath);
    expect(hash).toBe(APPROVED_GRIFT_CUSTOMER_PDF_SHA256);
  });
});