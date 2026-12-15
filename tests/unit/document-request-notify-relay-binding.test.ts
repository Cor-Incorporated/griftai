import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost as onContactPost } from '../../functions/api/contact/document-request';
import { onRequestPost as onCronPost } from '../../functions/api/cron/document-request-notify-retry';
import {
  acceptDocumentRequest,
  documentRequestNotifyFromEnv,
} from '../../src/lib/document-request/intake';
import {
  DOCUMENT_REQUEST_NOTIFY_RELAY_URL,
  type DocumentRequestNotifyEnv,
} from '../../src/lib/document-request/notifyEnv';
import {
  postDocumentRequestNotification,
  buildDocumentRequestNotifyBody,
} from '../../src/lib/document-request/notify';
import { createMemoryD1Binding } from '../helpers/documentRequestSqlite';
import { createFakeDocumentRequestNotify } from '../helpers/fakeDocumentRequestNotify';
import { createFakeDocumentRequestNotifyRelay } from '../helpers/fakeDocumentRequestNotifyRelay';

const CRON_SECRET = 'vitest-relay-binding-cron-fixture';
const TOKEN = 'f'.repeat(32);

const base = {
  name: 'Relay',
  email: 'relay-binding@example.test',
  consent: true,
  locale: 'ja',
  formToken: TOKEN,
  pagePath: '/contact/',
  documentId: 'grift-cli-overview',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('document-request notify relay binding', () => {
  it('binding+secret は固定 internal URL 経由で relay.fetch のみ（global fetch 禁止）', async () => {
    const fake = createFakeDocumentRequestNotifyRelay();
    vi.stubGlobal('fetch', () => {
      throw new Error('public_fetch_forbidden');
    });

    const env: DocumentRequestNotifyEnv = {
      DOCUMENT_REQUEST_NOTIFY_RELAY: fake.binding,
      DOCUMENT_REQUEST_NOTIFY_SECRET: fake.secret,
    };
    const config = documentRequestNotifyFromEnv(env);
    expect(config?.url).toBe(DOCUMENT_REQUEST_NOTIFY_RELAY_URL);

    const body = buildDocumentRequestNotifyBody('R-20261214-abcd', {
      name: base.name,
      email: base.email,
      company: '',
      locale: 'ja',
      entryPath: '/contact/',
    });
    await postDocumentRequestNotification(body, config!);

    expect(fake.posts).toHaveLength(1);
    expect(fake.publicFetchCalls).toBe(0);
  });

  it('binding と NOTIFY_URL の併用は mismatch で null（通知なし）', () => {
    const fake = createFakeDocumentRequestNotifyRelay();
    expect(
      documentRequestNotifyFromEnv({
        DOCUMENT_REQUEST_NOTIFY_RELAY: fake.binding,
        DOCUMENT_REQUEST_NOTIFY_SECRET: fake.secret,
        DOCUMENT_REQUEST_NOTIFY_URL: 'https://public-relay.example/notify',
      })
    ).toBeNull();
  });

  it('binding のみ（secret なし）は fail-closed で null', () => {
    const fake = createFakeDocumentRequestNotifyRelay();
    expect(
      documentRequestNotifyFromEnv({
        DOCUMENT_REQUEST_NOTIFY_RELAY: fake.binding,
      })
    ).toBeNull();
  });

  it('未設定（binding も URL もなし）は null', () => {
    expect(documentRequestNotifyFromEnv({})).toBeNull();
  });

  it('binding なしは従来どおり URL モード', () => {
    const urlFake = createFakeDocumentRequestNotify();
    const config = documentRequestNotifyFromEnv({
      DOCUMENT_REQUEST_NOTIFY_URL: urlFake.config.url,
      DOCUMENT_REQUEST_NOTIFY_SECRET: urlFake.config.secret,
    });
    expect(config?.url).toBe(urlFake.config.url);
    expect(config?.fetchImpl).toBeUndefined();
  });

  it('form と cron が同じ env 解決結果になる', () => {
    const fake = createFakeDocumentRequestNotifyRelay();
    const shared: DocumentRequestNotifyEnv = {
      DOCUMENT_REQUEST_NOTIFY_RELAY: fake.binding,
      DOCUMENT_REQUEST_NOTIFY_SECRET: fake.secret,
    };
    const fromForm = documentRequestNotifyFromEnv(shared);
    const fromCron = documentRequestNotifyFromEnv(shared);
    expect(fromForm).not.toBeNull();
    expect(fromCron?.url).toBe(fromForm?.url);
    expect(fromCron?.secret).toBe(fromForm?.secret);
    expect(typeof fromCron?.fetchImpl).toBe('function');
    expect(typeof fromForm?.fetchImpl).toBe('function');
  });

  it('Pages form: binding 経路で POST 1 回（公開 fetch なし）', async () => {
    const { binding, db } = createMemoryD1Binding();
    const fake = createFakeDocumentRequestNotifyRelay();
    vi.stubGlobal('fetch', () => {
      throw new Error('public_fetch_forbidden');
    });

    const env = {
      DOCUMENT_REQUEST_DB: binding,
      DOCUMENT_REQUEST_NOTIFY_RELAY: fake.binding,
      DOCUMENT_REQUEST_NOTIFY_SECRET: fake.secret,
    };

    const res = await onContactPost({
      request: new Request('https://griftai.test/api/contact/document-request', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(base),
      }),
      env,
    });
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json).toMatchObject({ ok: true, notification: 'queued' });
    expect(fake.posts).toHaveLength(1);
    expect(await db.getNotificationStatus(json.receiptId)).toBe('queued');
  });

  it('Pages cron: binding 経路で pending を 1 件再送（公開 fetch なし）', async () => {
    const { binding, db } = createMemoryD1Binding();
    await acceptDocumentRequest(base, { db, notify: null });

    const fake = createFakeDocumentRequestNotifyRelay();
    vi.stubGlobal('fetch', () => {
      throw new Error('public_fetch_forbidden');
    });

    const env = {
      DOCUMENT_REQUEST_DB: binding,
      DOCUMENT_REQUEST_CRON_SECRET: CRON_SECRET,
      DOCUMENT_REQUEST_NOTIFY_RELAY: fake.binding,
      DOCUMENT_REQUEST_NOTIFY_SECRET: fake.secret,
    };

    const res = await onCronPost({
      request: new Request('https://griftai.test/api/cron/document-request-notify-retry', {
        method: 'POST',
        headers: { authorization: `Bearer ${CRON_SECRET}` },
      }),
      env,
    });
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json).toMatchObject({ ok: true, queued: 1 });
    expect(fake.posts).toHaveLength(1);
  });

  it('mismatch env では intake も通知しない', async () => {
    const { db } = createMemoryD1Binding();
    const fake = createFakeDocumentRequestNotifyRelay();
    const notify = documentRequestNotifyFromEnv({
      DOCUMENT_REQUEST_NOTIFY_RELAY: fake.binding,
      DOCUMENT_REQUEST_NOTIFY_SECRET: fake.secret,
      DOCUMENT_REQUEST_NOTIFY_URL: 'https://leak.example/notify',
    });
    expect(notify).toBeNull();

    const res = await acceptDocumentRequest(base, { db, notify });
    expect(res.ok && res.notification).toBe('pending');
    expect(fake.posts).toHaveLength(0);
  });
});
