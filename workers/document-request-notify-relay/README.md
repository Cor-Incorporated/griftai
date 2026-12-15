# Grift document-request Slack relay — local-only candidate (r21)

**STATUS: LOCAL-ONLY CANDIDATE — NOT PRODUCTION.** Everything in this
directory lives in a temp workspace. No remote calls, no deploy, no
credentials, no commits, and no installs are performed, and none are
permitted from here. The only executable step is `bun test`, which replaces
`globalThis.fetch` with a recording stub — zero network.

The directory keeps the r20 name; contents are the **r21 revision**: the
r20 candidate guessed the caller wire (`Authorization: Bearer` + an
invented fixture body) — its 38 fake-fetch tests passed, but they pinned
the wrong contract. r21 reconciles the relay to the **exact wire the
tracked Grift release code emits**, verified by reading that code
(read-only; §0).

## 0. Upstream reference status (tracked code, read-only)

The tracked Grift worktree exists at
`/Users/teradakousuke/Developer/.cor-wed-20261214/grift`
(branch `dot/wed-grift-20261214`, base `f605616cb9df3d6c93a52b7c944d351fa3d19d88`).
It was **read only** — no file in it was modified, no commit made, no
credential touched. The wire facts pinned from it:

| Fact | Source (tracked file) | Value |
|---|---|---|
| Secret header | `src/lib/document-request/notify.ts` | `x-document-request-notify-secret` (raw value, no `Bearer` scheme) |
| Idempotency header | `src/lib/document-request/notify.ts` | `x-grift-idempotency-key` = **exactly** the body's `receipt_id` |
| Other request headers | `src/lib/document-request/notify.ts` | `content-type: application/json`, `accept: application/json` |
| Body shape | `notify.ts` `DocumentRequestNotifyBody` | `{type:'document_request', receipt_id, document_id, locale, entry_path, contact:{name,email,company}}` |
| Fixed document id | `src/config/document-request.ts` `DOCUMENT_REQUEST_ID` | `grift-cli-overview` |
| Receipt id format | `src/lib/document-request/intake.ts` `newReceiptId` | `R-YYYYMMDD-XXXX`, 4 **lowercase** hex chars (`toString(16)`) |
| 2xx response parsing | `src/lib/document-request/notifyContract.ts` | body is "v1" **only** if `{contract:'grift-document-request-notify-v1', outcome:'accepted'\|'duplicate', idempotency_key:<receipt_id>}`; anything else is legacy `'none'` |
| Non-2xx handling | `notify.ts` | throws `notify_http_<status>` → caller marks ambiguous |

The lower-case-hex detail is enforced in the gate (regex
`^R-\d{8}-[0-9a-f]{4}$`): during r21 development an uppercase-hex fixture
(`R-20261214-C0DE`) was rejected by exactly this check — the tracked
sender can never emit it — and the test suite was red (10 failures) until
the fixture was corrected. The tests detect wire-format drift, not just
presence/absence of fields.

## 1. What this is

A Cloudflare Worker (module syntax, candidate) that relays exactly one
request — the tracked sender's wire carrying the designated fixed fixture
tuple — to a Slack incoming webhook that an admin has pinned to the
private **#case-call** channel. It is the sink side of the legacy
notification path.

## 2. Wire contract

Route: `POST /notify` (exact path, no query string). All responses are
fixed JSON with `cache-control: no-store` and `x-content-type-options:
nosniff`.

| Outcome | Status | Body (exact) | Meaning for the caller |
|---|---|---|---|
| Wrong path / query | 404 | `{"error":"not_found"}` | — |
| Wrong method | 405 | `{"error":"method_not_allowed"}` | — |
| Auth failure (missing/invalid/overlong `x-document-request-notify-secret`; secret unconfigured or low-entropy) | 401 | `{"error":"unauthorized"}` | do not retry |
| Relay webhook unconfigured/invalid | 500 | `{"error":"relay_unavailable"}` | ops issue, do not retry |
| Wire gate rejection (deterministic, local, pre-wire) | 400 | `{"error":"invalid_request"}` | payload invalid; fix before resending |
| Sink answered 2xx | 200 | `{"status":"delivered"}` | delivered |
| Everything else on the wire | 502 | `{"status":"ambiguous"}` | **mark ambiguous; do not resend** |

The old r20 ingress (`Authorization: Bearer` + `{fixture, receiptId,
requesterEmail, requesterName, requesterCompany}` body) is **rejected**:
Bearer-style requests get the generic 401 (the header is never read), and
the old body shape gets the generic 400. Both are pinned by tests.

### 2.1 2xx-only sink semantics — no durable idempotency, no false v1 claim

- Delivered **iff** the Slack webhook answers 2xx. Non-2xx, redirects, and
  network errors are all "uncertain wire".
- The relay makes **exactly one attempt** and never retries or resends
  itself.
- **There is no durable idempotency in this candidate** — no dedup store, no
  Durable Object, no key memory. **Never describe this as v1 durable
  idempotency.** A resend after an uncertain wire could duplicate a
  notification, so the contract is: the caller marks the attempt
  **ambiguous** and **does not resend**. `502 {"status":"ambiguous"}`
  exists precisely so "failed, safe to retry" is never a state this relay
  reports.
- **No false v1 response:** the tracked sender classifies a 2xx body as the
  v1 notify contract (`grift-document-request-notify-v1`) only when it
  carries `outcome` + `idempotency_key`. This relay deliberately answers
  `{"status":"delivered"}`, which the sender's `parseNotifySinkResponse`
  classifies as legacy contract `'none'` — the only honest claim, since
  this relay cannot back `accepted`/`duplicate` semantics with a dedup
  store. A test pins that no relay response ever contains the v1 marker,
  `outcome`, or `idempotency_key` fields.

### 2.2 Secret header auth (`x-document-request-notify-secret`)

- The shared secret exists only in env `GRIFT_SLACK_RELAY_SECRET`
  (admin-provisioned, same value as the Grift side's notify secret; never
  in files, logs, or responses). The header name matches the tracked
  sender exactly; the sender trims the value before sending, and the
  relay compares the raw header value.
- The configured secret must be high-entropy: 32–512 chars, printable
  ASCII, ≥ 3 of {lowercase, uppercase, digit, other}. If unconfigured or
  weak, the relay **fails closed** — every request gets the same generic
  401.
- The presented secret is checked on every request via a fixed-work
  comparison: the loop length depends only on the configured secret, and
  a missing header burns the same loop, so response timing does not
  distinguish missing / wrong. (Header lookup is not constant-time; only
  the comparison is.)
- Every auth failure returns the byte-identical generic 401 — no oracle
  distinguishing failure modes, no `www-authenticate` advertisement.

### 2.3 The exact fixed fixture tuple (the only accepted payload)

The gate accepts exactly one request: the tracked sender wire carrying
this tuple (every value pinned, nothing else):

```json
{
  "type": "document_request",
  "receipt_id": "R-20261214-c0de",
  "document_id": "grift-cli-overview",
  "locale": "ja",
  "entry_path": "/contact/",
  "contact": {
    "name": "Fixture Requester",
    "email": "requester-notify-fixture@example.test",
    "company": "Fixture Company LLC"
  }
}
```

Gate rules (all must hold; a single generic 400 otherwise, before any wire
traffic):

- headers: `x-document-request-notify-secret` must authenticate (§2.2),
  and `x-grift-idempotency-key` must **equal the body's `receipt_id`**
  (receipt header equality — exactly what the tracked sender emits);
- `type` must be `document_request`;
- `receipt_id` must equal the fixed `R-20261214-c0de` **and** match the
  tracked format `^R-\d{8}-[0-9a-f]{4}$`;
- `document_id` must equal `grift-cli-overview` — the **actual document id
  from the tracked code** (`DOCUMENT_REQUEST_ID` in
  `src/config/document-request.ts`); any other document is rejected
  pre-wire;
- `locale` / `entry_path` must equal the fixed values (`/contact/` is a
  real tracked entry path);
- `contact` must be the exact fixed triple; the email is a designated
  `.test`-TLD address (RFC 6761 reserved — cannot be a real mailbox);
- exact field sets at both levels — no extra keys anywhere, so the request
  can never smuggle a webhook override, channel, or flags;
- `content-type: application/json`, body non-empty, ≤ 8 KiB, parseable
  JSON.

Name, email, and company are accepted for tuple equality and then **never
posted, logged, or echoed**. Advisory headers (e.g. `accept`) are mirrored
by the sender but not gated — proxies may legitimately alter them.

### 2.4 What gets posted to Slack

Exactly one payload, structurally fixed:

```json
{"text":"GRIFT-TEST document-request notify relay receipt=<sanitized-receipt-id>"}
```

The fixed test label plus the sanitized receipt id — nothing else. The
receipt id is re-sanitized at emit (charset strip, 64-char cap) as defense
in depth. No email, name, company, locale, entry path, or caller-controlled
text ever reaches Slack. The relay never sets a `channel`; the channel
(#case-call) is a property of the admin-pinned webhook. The sink request
carries only `content-type: application/json` — the secret and idempotency
headers are never forwarded to Slack.

### 2.5 Slack webhook pinning (env only)

`GRIFT_SLACK_WEBHOOK_URL` is admin-provisioned and pinned to the private
**#case-call** channel. It is validated strictly before any request is
sent:

- `https:` only; hostname exactly `hooks.slack.com`; default port only;
  no userinfo; no query; no fragment;
- pathname must be `/services/…` restricted to `[A-Za-z0-9/_-]` (no dots —
  no traversal);
- the post uses `redirect: "manual"` — redirects are **never followed**;
  any 3xx is non-2xx → ambiguous;
- the request body can never override the webhook (strict schema);
- the sink request carries only `content-type: application/json`.

### 2.6 Strict response sizes bounded before allocation

- Inbound request body: the declared `content-length` is checked **before
  any buffering**, and the body stream itself is capped at 8 KiB while
  reading — allocation stays bounded even when the declared length lies
  or is absent (chunked / no header). The cap is enforced mid-stream; the
  reader is cancelled and the request rejected without buffering the rest.
- Sink (Slack) response: **never read at all** — the body stream is
  cancelled immediately; only the status code is inspected.
- The relay's own responses are compile-time constant strings — nothing
  caller-sized is ever emitted.

### 2.7 Never log, never leak

- No `console.*` anywhere in `src/` — pinned by a test that spies on all
  console levels across success, ambiguous, auth-failure, gate-failure,
  oversized-body, and config-failure paths.
- All response bodies are compile-time constants: no raw errors, no stack
  traces, no request data, no URLs, no tokens.

## 3. No-real-sends policy

The only execution permitted (and performed) in this directory is
`bun test`, which replaces `globalThis.fetch` with a recording stub. **Do
not curl the worker, the webhook, or anything else from here — no real
sends, not even via curl.** The secret and webhook strings in the tests
are syntactically fake fixtures that never leave the test process.

## 4. How to run

```
bun test
```

No installs: no dependencies, no `node_modules`, no lockfile, no network.
(Bun ≥ 1.x runs TypeScript directly.)

## 5. Production approval boundary (explicit) — ingress is limited to scope

This candidate is **not** production and must not be deployed, wired, or
copied into production as-is. The architecture requires that relay ingress
stay **limited to exactly the scoped surface**:

- one route (`POST /notify`, no query), one method;
- one auth header (`x-document-request-notify-secret`, fail-closed
  entropy gate, generic 401);
- one integrity header (`x-grift-idempotency-key` = body `receipt_id`);
- one exact fixed fixture tuple (incl. the actual tracked
  `DOCUMENT_REQUEST_ID` and the designated `.test` contact);
- one pinned sink (host/path/HTTPS/no-redirect, env-only webhook);
- fixed constant responses, zero logging, zero v1-contract claims.

**Widening any of these** — a second route, real requester tuples, any
other document id, a richer Slack surface, a v1 idempotency answer — is a
separately reviewed change with PII minimization re-assessed, never an
incremental edit here. Promotion requires, in order:

1. **Human/admin code review** of this directory (code + tests + this
   README) by the Grift owners.
2. **Secret provisioning** through the approved secret flow only:
   `GRIFT_SLACK_RELAY_SECRET` generated with approved tooling (≥ 32 random
   chars, mixed classes — never hand-typed, never placed in files) and
   provisioned as the Grift side's notify secret; `GRIFT_SLACK_WEBHOOK_URL`
   created by the Slack admin.
3. **Slack-side pinning verification** by the admin: one incoming webhook
   scoped to the private **#case-call** channel, delivered out-of-band;
   the admin confirms channel membership and that test posts land only
   there.
4. **No new Slack permissions, no app installation, no OAuth scopes, no
   additional webhooks or channels without review.** The incoming webhook
   into the pinned private channel is the only sanctioned Slack surface in
   this design; anything richer (Slack app, `chat.postMessage`, bot/user
   tokens) is out of scope until separately reviewed and approved.
5. **Idempotency decision**: durable idempotency (dedup store, Durable
   Objects, real v1-contract answers) is a v1+ design that must be
   proposed and reviewed on its own. Until then, ambiguous is terminal:
   the caller marks it and does not resend.
6. **Ops expectations set**: ownership of ambiguous-rate alerting, a
   timeout policy decision (this candidate does not set an explicit fetch
   timeout), and a runbook entry documenting the caller-side "mark
   ambiguous, never resend" rule.
7. **Deploy** happens from the real Grift repository through its normal
   CI/review pipeline — never from this temp directory. `wrangler.jsonc`
   here is a candidate artifact only.

## 6. Verification ledger

Verified against the tracked code (§0) this round: header names, header
equality, body field set, `DOCUMENT_REQUEST_ID`, receipt id format, 2xx
response-classification semantics. Still unverified / open:

- whether the caller (notify path) already enforces "mark ambiguous, no
  resend" end-to-end in production wiring — the relay must not be the only
  enforcement point;
- sink retry/timeout expectations in the ops runbook (this relay: one
  attempt, no explicit timeout);
- secret rotation policy for `GRIFT_SLACK_RELAY_SECRET`;
- the ops URL that will point the sender at this relay (route name is
  this relay's choice: `/notify`).

## 7. File map

| Path | Role |
|---|---|
| `src/relay.ts` | Worker entry; request order and fixed response mapping |
| `src/auth.ts` | `x-document-request-notify-secret` gate, fixed-work compare, fail-closed |
| `src/fixture.ts` | Exact sender-wire gate: fixed tuple, receipt header equality, size-bounded body read |
| `src/message.ts` | Fixed test label + sanitized receipt id payload |
| `src/webhook.ts` | Strict `hooks.slack.com` validation; single no-redirect 2xx-only post; sink body never read |
| `src/http.ts` | Fixed generic responses (constant bodies; no v1-contract fields) |
| `src/env.ts` | Env contract (two admin-provisioned values) |
| `test/relay.test.ts` | Fake-fetch tests: mock contract (exact sender wire), old-wire rejection, auth, gate, pinning, sink, no-log |
| `wrangler.jsonc` | Candidate config — not deployable from here |
| `.dev.vars.example` | Placeholders only; documents env names |
| `package.json` | No dependencies; `bun test` only |
