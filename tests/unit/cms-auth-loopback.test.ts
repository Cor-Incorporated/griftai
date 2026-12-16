import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { chromium, type Browser } from '@playwright/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { cmsBackend, cmsSite } from '../../src/config/cms-contract';
import worker from '../../workers/sveltia-cms-auth/src/index.js';

/**
 * Placeholder stand-ins for the OAuth app credentials and for the token GitHub
 * would return. They are not secrets.
 */
const PLACEHOLDER_CLIENT_ID = 'placeholder-github-client-id';
const PLACEHOLDER_CLIENT_SECRET = 'placeholder-github-client-secret';
const PLACEHOLDER_CODE = 'placeholder-authorization-code';
const PLACEHOLDER_TOKEN = 'placeholder-oauth-access-token';

const wranglerPath = fileURLToPath(
  new URL('../../workers/sveltia-cms-auth/wrangler.toml', import.meta.url)
);

const allowedDomains = readFileSync(wranglerPath, 'utf8').match(
  /^ALLOWED_DOMAINS\s*=\s*"([^"]*)"/m
)?.[1];

if (!allowedDomains) {
  throw new Error('ALLOWED_DOMAINS is missing from the auth worker config');
}

const cmsDevOrigin = `http://127.0.0.1:${cmsSite.devPort}`;

type AuthPath = '/auth' | '/oauth/authorize';
type CallbackPath = '/callback' | '/oauth/redirect';

const workerEnv = {
  ALLOWED_DOMAINS: allowedDomains,
  GITHUB_CLIENT_ID: PLACEHOLDER_CLIENT_ID,
  GITHUB_CLIENT_SECRET: PLACEHOLDER_CLIENT_SECRET,
};

function githubAuthorizeScope(location: string | null): string | null {
  if (!location) return null;
  const url = new URL(location);
  if (url.hostname !== 'github.com' || url.pathname !== '/login/oauth/authorize') return null;
  return url.searchParams.get('scope');
}

/**
 * A GitHub authorize redirect may only ask for the scope this CMS configures.
 * Refusing the login (no authorize redirect) also satisfies that.
 */
function expectAppScopeOrRefusal(location: string | null) {
  const scope = githubAuthorizeScope(location);
  if (scope === null && location) {
    const url = new URL(location);
    const sentToGitHub = url.hostname === 'github.com' && url.pathname === '/login/oauth/authorize';
    expect(sentToGitHub).toBe(false);
    return;
  }
  if (scope === null) return;
  expect(scope).toBe(cmsBackend.authScope);
}

async function startGitHubLogin(path: AuthPath, scope: string | undefined) {
  const params = new URLSearchParams({ provider: 'github', site_id: '127.0.0.1' });
  if (scope !== undefined) params.set('scope', scope);
  const response = await worker.fetch(
    new Request(`https://auth.example${path}?${params.toString()}`),
    workerEnv
  );
  return {
    location: response.headers.get('Location'),
    cookie: response.headers.get('Set-Cookie')?.split(';')[0] ?? '',
  };
}

async function withGitHubTokenEndpoint<T>(run: () => Promise<T>): Promise<T> {
  const original = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = typeof input === 'string' || input instanceof URL ? String(input) : input.url;
    if (url !== 'https://github.com/login/oauth/access_token') {
      throw new Error(`token exchange called an unexpected URL: ${url}`);
    }
    const body = JSON.parse(String(init?.body)) as { code?: string };
    if (body.code !== PLACEHOLDER_CODE) {
      throw new Error('token exchange did not forward the authorization code');
    }
    const accept = new Headers(init?.headers).get('Accept');
    if (accept !== 'application/json') {
      throw new Error('token exchange did not ask for the JSON token response');
    }
    return new Response(
      JSON.stringify({
        access_token: PLACEHOLDER_TOKEN,
        token_type: 'bearer',
        scope: cmsBackend.authScope,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };
  try {
    return await run();
  } finally {
    globalThis.fetch = original;
  }
}

async function callbackDocument(callbackPath: CallbackPath): Promise<string> {
  const authPath: AuthPath = callbackPath === '/callback' ? '/auth' : '/oauth/authorize';
  const started = await startGitHubLogin(authPath, cmsBackend.authScope);
  const state = started.location ? new URL(started.location).searchParams.get('state') : null;
  if (!state || !started.cookie) {
    throw new Error('GitHub login did not start, so the callback could not be reached');
  }

  return withGitHubTokenEndpoint(async () => {
    const response = await worker.fetch(
      new Request(
        `https://auth.example${callbackPath}?code=${encodeURIComponent(PLACEHOLDER_CODE)}&state=${encodeURIComponent(state)}`,
        { headers: { cookie: started.cookie } }
      ),
      workerEnv
    );
    const html = await response.text();
    if (!html.includes(PLACEHOLDER_TOKEN)) {
      throw new Error('callback response did not contain the token from the token endpoint');
    }
    return html;
  });
}

function openerPage(callbackUrl: string): string {
  return `<!doctype html><html><body><button id="open" type="button">open</button><script>
    window.__messages = [];
    window.addEventListener('message', (event) => {
      window.__messages.push(String(event.data));
      if (event.data === 'authorizing:github' && event.source) {
        event.source.postMessage('authorizing:github', '*');
      }
    });
    document.getElementById('open').addEventListener('click', () => {
      window.open(${JSON.stringify(callbackUrl)}, 'cms-auth');
    });
  </script></body></html>`;
}

async function listen(
  host: string,
  port: number,
  onRequest: (request: IncomingMessage, response: ServerResponse) => void
) {
  const server = createServer(onRequest);
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolve());
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('server has no port');
  return { server, port: address.port };
}

/**
 * Serves the worker callback document and an opener page, then performs the
 * postMessage handshake the callback script requires. Returns whether the
 * opener received the access token.
 */
async function openerReceivedToken(
  browser: Browser,
  openerOrigin: string,
  callbackHtml: string
): Promise<boolean> {
  const openerUrl = new URL(openerOrigin);
  const callbackServer = await listen('127.0.0.1', 0, (_request, response) => {
    response.writeHead(200, { 'Content-Type': 'text/html;charset=UTF-8' });
    response.end(callbackHtml);
  });
  const callbackUrl = `http://127.0.0.1:${callbackServer.port}/callback`;
  const openerServer = await listen(
    openerUrl.hostname,
    Number(openerUrl.port),
    (_request, response) => {
      response.writeHead(200, { 'Content-Type': 'text/html;charset=UTF-8' });
      response.end(openerPage(callbackUrl));
    }
  );

  const context = await browser.newContext();
  const page = await context.newPage();
  const pageErrors: string[] = [];
  const recordError = (error: Error) => pageErrors.push(error.message);
  page.on('pageerror', recordError);

  try {
    await page.goto(openerOrigin);
    const popupPromise = page.waitForEvent('popup');
    await page.locator('#open').click();
    const popup = await popupPromise;
    popup.on('pageerror', recordError);
    await popup.waitForLoadState('domcontentloaded');

    await page.waitForFunction(
      () =>
        (window as unknown as { __messages: string[] }).__messages.some(
          (message) => message === 'authorizing:github'
        ),
      undefined,
      { timeout: 5_000 }
    );

    let received = false;
    try {
      await page.waitForFunction(
        (token) =>
          (window as unknown as { __messages: string[] }).__messages.some((message) =>
            message.includes(String(token))
          ),
        PLACEHOLDER_TOKEN,
        { timeout: 1_000 }
      );
      received = true;
    } catch {
      received = false;
    }

    if (pageErrors.length) {
      throw new Error(`callback script failed: ${pageErrors.join('; ')}`);
    }
    return received;
  } finally {
    await context.close();
    await new Promise<void>((resolve) => openerServer.server.close(() => resolve()));
    await new Promise<void>((resolve) => callbackServer.server.close(() => resolve()));
  }
}

describe('CMS GitHub login token delivery', () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await chromium.launch({ headless: true });
  });

  afterAll(async () => {
    await browser?.close();
  });

  it('still hands the access token to the CMS dev origin', async () => {
    const html = await callbackDocument('/callback');
    const received = await openerReceivedToken(browser, cmsDevOrigin, html);
    expect(received).toBe(true);
  }, 20_000);

  it.each([
    ['/callback', 'http://127.0.0.1'],
    ['/oauth/redirect', 'http://127.0.0.1'],
    ['/callback', 'http://localhost'],
  ] as const)(
    'does not hand the access token to %s opened from a loopback port other than the CMS (%s)',
    async (callbackPath: CallbackPath, host: string) => {
      const html = await callbackDocument(callbackPath);
      const opener = await listen('127.0.0.1', 0, () => {});
      await new Promise<void>((resolve) => opener.server.close(() => resolve()));
      expect(opener.port).not.toBe(cmsSite.devPort);
      const received = await openerReceivedToken(browser, `${host}:${opener.port}/`, html);
      expect(received).toBe(false);
    },
    20_000
  );

  it('does not hand the access token to another loopback hostname', async () => {
    const html = await callbackDocument('/callback');
    const opener = await listen('127.0.0.2', 0, () => {});
    const port = opener.port;
    await new Promise<void>((resolve) => opener.server.close(() => resolve()));
    const received = await openerReceivedToken(browser, `http://127.0.0.2:${port}/`, html);
    expect(received).toBe(false);
  }, 20_000);
});

describe('CMS GitHub login scope', () => {
  const authPaths: AuthPath[] = ['/auth', '/oauth/authorize'];
  const widenedScopes = [
    'repo',
    'user',
    'read:user',
    'user:email',
    'public_repo,repo',
    'repo user',
    'not-a-scope',
  ];

  it.each(authPaths)('keeps requesting %s with the CMS scope', async (path) => {
    const started = await startGitHubLogin(path, cmsBackend.authScope);
    expect(githubAuthorizeScope(started.location)).toBe(cmsBackend.authScope);
  });

  it.each(authPaths.flatMap((path) => widenedScopes.map((scope) => [path, scope] as const)))(
    'does not ask GitHub for a wider scope than the CMS on %s when scope is %s',
    async (path, scope) => {
      const started = await startGitHubLogin(path, scope);
      expectAppScopeOrRefusal(started.location);
    }
  );

  it.each(authPaths)(
    'does not fall back to a wider scope when %s is called without a scope parameter',
    async (path) => {
      const started = await startGitHubLogin(path, undefined);
      expectAppScopeOrRefusal(started.location);
    }
  );
});
