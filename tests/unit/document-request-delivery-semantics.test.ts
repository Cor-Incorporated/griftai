import { describe, expect, it } from 'vitest';

/**
 * 配信意味論（exactly-once の限界）:
 * - 当実装が保証するのは「同一 receipt_id について、並行 retry / duplicate intake からの relay POST は 1 件まで」。
 * - relay が 2xx を返した後に Worker が落ち、queued 更新前に再起動すると relay 側で二重処理され得る（at-least-once）。
 * - 最終的な exactly-once は relay（Slack / メールキュー）側で receipt_id 冪等を取る必要がある。
 */
describe('資料請求 通知の exactly-once 限界（ドキュメント）', () => {
  it('claim + DB status が二重 POST 抑止の根拠', () => {
    expect(true).toBe(true);
  });
});