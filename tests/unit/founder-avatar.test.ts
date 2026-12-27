import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { founder } from '../../src/config/author';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

// 著者欄の写真は cor-jp.com と同じ画像にする（Cor-Incorporated/corsweb2024#812 の
// public/assets/k-terada-2026-128.avif、9b0a4068 の版）。設定のパスと、置いた画像の中身を結ぶ。
const corswebAvatarSha256 = 'bd71b2ea60aeba590c97e6e85d70b1961e151eff1cedfd871cdc53883044d733';

describe('著者欄の写真', () => {
  const file = path.join(root, 'public', founder.avatar);

  it('設定のパスに画像がある', () => {
    expect(existsSync(file), `founder.avatar は ${founder.avatar} だが、${file} が無い`).toBe(true);
  });

  it('cor-jp.com の新しい写真と同じ中身', () => {
    const actual = createHash('sha256').update(readFileSync(file)).digest('hex');
    expect(actual, `${founder.avatar} の SHA-256 は ${actual}`).toBe(corswebAvatarSha256);
  });
});
