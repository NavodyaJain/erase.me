import type { z } from 'zod';
import { ID_PREFIXES, type IdKind } from '../common/ids.js';
import { hashDraft } from '../modules/requests/draft-hash.js';
import { renderDraft } from '../modules/requests/draft-template.js';
import { renderFollowup } from '../modules/requests/followup-template.js';
import { METHODOLOGY_VERSIONS, describeMethodology } from '../modules/registry/methodology.js';
import {
  AccountDeletion,
  DataExport,
  ApproveBody,
  CallbackQuery,
  CompanyList,
  AutoResyncBody,
  InboxResponse,
  ScanLimits,
  PossibleReplyBody,
  ExcludedCompanyResponse,
  CompanyParams,
  CompanyResponse,
  ConnectStart,
  CreateDraftsBody,
  CreateDraftsResponse,
  EditDraftBody,
  FollowupSendResponse,
  InboxDisconnected,
  InboxList,
  InboxParams,
  Me,
  OutcomeBody,
  RequestList,
  RequestParams,
  RequestView,
  ScanResponse,
  SendHeaders,
  SendResponse,
  SubmittedBody,
  AddAdminBody,
  AdminList,
  AdminMe,
  AdminParams,
  AdminResponse,
  AdminSignedIn,
  AuditPage,
  AuditExportParams,
  AuditQueryParams,
  MetricsQueryParams,
  MetricsReport,
  RegistryMethodology,
  RegistryCompany,
  RegistryCompanyParams,
  RegistryLeaderboard,
  LeaderboardQuery,
  TotpEnrollment,
  TotpVerifyBody,
  UpdateAdminBody,
  AdminContactDemand,
  AdminFoundContacts,
  AdminOperations,
  AdminOverview,
  AdminRequestPage,
  AdminRequestsParams,
  AdminRevealBody,
  AdminUserDetail,
  AdminUserLookup,
  AdminUserLookupParams,
  AdminUserParams,
  type ProblemCode,
} from './schemas.js';

/**
 * Every `/v1` operation, in one place: the OpenAPI document is generated from this table, and a test fails if a
 * Fastify route is missing here or listed here but not served. All example values are fictional: a made-up company,
 * example.com addresses, and no real person, token or message.
 */

export interface ProblemDoc {
  code: ProblemCode;
  title: string;
  detail: string;
  /** Extra fields this code carries (for example `formUrl`). */
  extra?: Record<string, unknown>;
}

export interface ResponseDoc {
  description: string;
  schema?: z.ZodType;
  example?: unknown;
  /** A browser redirect: documents the `Location` and `Set-Cookie` headers. */
  redirect?: boolean;
  /** A file download as `text/csv`: its example text. Documents the `Content-Disposition` header. */
  csv?: string;
  /** A file download as `application/pdf`. Documents the `Content-Disposition` header. */
  pdf?: boolean;
  problems?: ProblemDoc[];
}

export interface OperationDoc {
  operationId: string;
  method: 'get' | 'put' | 'post' | 'patch' | 'delete';
  /** Fastify style: `/v1/requests/:id/send`. */
  path: string;
  tag: 'Auth' | 'Account' | 'Inboxes' | 'Companies' | 'Requests' | 'Registry' | 'Admin';
  summary: string;
  description?: string;
  /** Needs the session cookie. State-changing calls also need the CSRF header. */
  auth: boolean;
  /** Works while the person's deletion is pending. Every other signed-in route answers 403 `deletion_pending` then. */
  allowsPendingDeletion?: boolean;
  /**
   * Admin routes (roadmap 3.1, 3.8) use the admin cookie, never the user one, and every one of them is behind the IP
   * allowlist. `public`: no session (Google start and callback). `pending`: works before the second factor.
   * `active`: needs the second factor. `owner`: needs the second factor and the owner role.
   */
  admin?: 'public' | 'pending' | 'active' | 'owner';
  /** With `admin: 'active'`: the roles that may use it. Other roles get 403 `forbidden`. */
  roles?: Array<'owner' | 'operator' | 'support'>;
  /** The auth start and callback routes are rate limited per client. */
  rateLimited?: boolean;
  params?: z.ZodObject;
  query?: z.ZodObject;
  headers?: z.ZodObject;
  body?: z.ZodType;
  bodyExample?: unknown;
  responses: Record<number, ResponseDoc>;
}

// ---------- fictional example data ----------

const ULID = '01J8Z3K9M2Q7R6T5V4W3X2Y1Z';
export const exId = (kind: IdKind, n = 'A'): string => `${ID_PREFIXES[kind]}_${ULID}${n}`;
const T0 = '2026-11-20T09:30:00.000Z';

const dataExportExample = {
  format: 'erase-me-data',
  version: 1,
  generatedAt: '2026-11-30T10:00:00.000Z',
  about:
    'The companies Erase.me found for you and the requests you made through it, as Erase.me holds them. It does not include the mail in your Gmail: Erase.me never keeps email bodies, and copies of the requests you sent stay in your own Gmail.',
  companies: [
    { name: 'Example Shop', domains: ['shop.example'], category: 'ecommerce', firstSeen: '2025-03-02T08:00:00.000Z', lastSeen: '2026-11-18T08:00:00.000Z', signals: ['welcome', 'receipt'], status: 'requested', keptAt: null },
  ],
  requests: [
    {
      company: 'Example Shop',
      channel: 'email',
      status: 'replied_deleted',
      createdAt: T0,
      sentAt: T0,
      followupDueAt: '2026-12-20T09:30:00.000Z',
      outcome: 'confirmed_erased',
      text: { approved: true, to: 'privacy@example.com', subject: 'Request to erase my personal data', body: 'Dear Grievance Officer, ...' },
      followups: [],
      replies: { count: 1, automaticCount: 0, firstAt: '2026-11-25T11:00:00.000Z' },
      history: [
        { at: T0, event: 'drafted', by: 'system' },
        { at: T0, event: 'approved', by: 'user' },
        { at: T0, event: 'sent', by: 'user' },
        { at: '2026-11-25T11:00:00.000Z', event: 'reply_received', by: 'system' },
        { at: '2026-11-26T09:00:00.000Z', event: 'outcome_set', by: 'user', outcome: 'confirmed_erased' },
      ],
    },
  ],
};

const deletionExample = {
  status: 'deleting',
  requestedAt: T0,
  deleteAfter: '2026-11-27T09:30:00.000Z',
  canUndo: true,
  paused: true,
  googleAccess: { notRevoked: 0, message: null },
  gmailCopies: 'Copies of the requests you sent stay in your own Gmail. Erase.me does not delete them.',
  notice: 'Your data will be removed after the undo period. Reply checks, follow-ups and sending are paused until then.',
};
const T1 = '2026-11-22T10:00:00.000Z';
const DUE = '2026-12-22T10:00:00.000Z';
const FORM = 'https://example.com/privacy/request';
const SELF_SERVE = 'https://example.com/account/delete';

const draftText = renderDraft({ userName: 'Asha Rao', userEmail: 'asha@example.com', companyName: 'Sample Shop', signals: ['welcome', 'receipt'] });
const DRAFT_HASH = hashDraft({ to: 'grievance@example.com', subject: draftText.subject, body: draftText.body });
const OTHER_HASH = 'cd'.repeat(32);

const companyContactExample = { channel: 'email', email: 'privacy@example.com', formUrl: null, sourceUrl: 'https://example.com/privacy', foundOn: '2026-11-01', reviewed: true, dueForCheck: false };

const inboxExample = { id: exId('inbox'), email: 'asha.mail@example.com', status: 'connected', connectedAt: T0, lastScanAt: T1, autoResyncHours: 24, autoResyncNoticePending: false };

const companyExample = {
  newSinceLastScan: false,
  contact: companyContactExample,
  id: exId('userCompany'),
  company: 'Sample Shop',
  domain: 'sampleshop.example',
  firstSeen: '2025-01-11',
  lastSeen: '2026-11-18',
  signals: ['receipt', 'welcome'],
  confidence: 'high',
  mustKeep: false,
  mayKeepRecords: false,
  category: 'ecommerce',
  selfServeUrl: SELF_SERVE,
  kept: false,
  activity: 'looks_in_use',
  openRequest: null,
};

const requestViewExample = {
  request: { id: exId('request'), status: 'drafted', channel: 'email', createdAt: T1, updatedAt: T1, sentAt: null, dueAt: null },
  company: { id: exId('company'), name: 'Sample Shop', mustKeep: false, mayKeepRecords: false, kept: false, selfServeUrl: SELF_SERVE },
  contact: { channel: 'email', formUrl: null, sourceUrl: 'https://example.com/privacy', foundOn: '2026-01-01', reviewed: true, dueForCheck: false },
  useForm: false,
  draft: {
    version: 1,
    to: 'grievance@example.com',
    subject: draftText.subject,
    body: draftText.body,
    hash: DRAFT_HASH,
    createdBy: 'template',
    createdAt: T1,
  },
  approved: false,
  events: [{ type: 'drafted', actor: 'system', at: T1, payload: { version: 1, createdBy: 'template' } }],
  canSend: false,
  sendMode: 'test',
  blockers: [
    {
      code: 'draft_unsafe',
      message: 'The text still has an [OPEN] placeholder. Replace it with the wording you want to send, or remove the line.',
      findings: ['open_placeholder'],
    },
  ],
  replies: { count: 0, automaticCount: 0, firstAt: null, lastAt: null, senderMatch: null },
  outcome: null,
  canSetOutcome: false,
  possibleReply: null,
  reminderDue: false,
  canMarkSubmitted: false,
  followup: { state: 'none', dueAt: null, remaining: 1, sequence: null, sentAt: null, draft: null, approved: false, canCreate: false, canSend: false, canMarkSubmitted: false, blockers: [] },
};

const excludedExample = { id: exId('userCompany'), company: 'Sample Shop', domain: 'shop.example', markedAt: T1 };

/** A request that was sent and is waiting for an answer. */
const sentViewExample = {
  ...requestViewExample,
  request: { ...requestViewExample.request, status: 'sent', sentAt: T1, dueAt: T1 },
  approved: true,
  blockers: [],
  events: [
    ...requestViewExample.events,
    { type: 'approved', actor: 'user', at: T1, payload: { version: 1 } },
    { type: 'sent', actor: 'user', at: T1, payload: { version: 1, delivery: 'fake' } },
  ],
  outcome: { value: 'no_answer_yet', setByUser: false, at: null },
  canSetOutcome: true,
};

/** A request with no reply by the follow-up day, with its follow-up drafted. */
const followupText = renderFollowup({ userName: 'Asha Rao', userEmail: 'asha.rao@example.com', companyName: 'Sample Shop', signals: ['welcome', 'receipt'], sentAt: new Date(T1) });
const followupDraftExample = { version: 1, to: 'grievance@example.com', subject: followupText.subject, body: followupText.body, hash: OTHER_HASH, createdBy: 'template', createdAt: T1 };
const followupViewExample = {
  ...sentViewExample,
  request: { ...sentViewExample.request, status: 'no_reply' },
  followup: {
    state: 'drafted',
    dueAt: T1,
    remaining: 0,
    sequence: 1,
    sentAt: null,
    draft: followupDraftExample,
    approved: false,
    canCreate: false,
    canSend: false,
    canMarkSubmitted: false,
    blockers: [{ code: 'draft_unsafe', message: 'The text still has an [OPEN] placeholder. Replace it with the wording you want to send, or remove the line.', findings: ['open_placeholder'] }],
  },
};

// ---------- problem examples used by several operations ----------

const prob = (code: ProblemCode, title: string, detail: string, extra?: Record<string, unknown>): ProblemDoc => ({ code, title, detail, ...(extra ? { extra } : {}) });

const NOT_FOUND = prob('not_found', 'Not found', 'No such resource for this user. Another user’s resource looks the same.');

const MUST_KEEP = prob('must_keep', 'No deletion request is offered for this company', 'Sample Account Provider is needed to keep your account working, so Erase.me does not offer a deletion request for it. If you stop using it, you can close the account with the company directly.');
const KEPT = prob('kept', 'You chose to keep this company', 'You chose to keep Sample Shop, so Erase.me makes no request for it. Undo "keep" to continue.');
const NO_CONTACT = prob('no_contact', 'No verified contact for this company', 'We do not have a verified grievance contact for Sample Bank yet, so this request is blocked. We have noted it so the contact can be found. Nothing is sent without one.');
const USE_FORM = prob('use_form', 'Use the company’s web form', 'Sample Forms Co takes requests through a web form, so Erase.me cannot send this by email. Copy the draft into the form. It is shown here for that.', { formUrl: FORM, selfServeUrl: SELF_SERVE });
const DRAFT_UNSAFE = prob('draft_unsafe', 'The draft cannot be used yet', 'The text looks like it contains a PAN-like number. Erase.me does not put ID numbers in requests. Remove it and try again.', { findings: ['pan'] });
const DRAFT_CHANGED = prob('draft_changed', 'The draft changed', 'The text you approved is not the latest version. Review it again.');

/** Why a follow-up cannot be made or sent for this company: the first request's rules, run again. */
const FOLLOWUP_GUARDS = [
  MUST_KEEP,
  KEPT,
  NO_CONTACT,
  prob('company_excluded', 'Company excluded', 'You marked this company as not yours, so no request can be made for it.'),
  prob('contact_bounced', 'No verified contact for this company', 'The contact we have for this company did not accept earlier mail, so this request is blocked until it is checked.'),
  prob('contact_changed', 'The request cannot move forward', 'The grievance contact for Sample Shop changed since the first message was sent. A follow-up would not reach the same place.'),
  prob('draft_integrity', 'The request cannot move forward', 'This draft does not match its saved fingerprint. Close this follow-up and start again.'),
];
const NO_FOLLOWUP_NEEDED = prob('invalid_transition', 'No follow-up is needed', 'A reply has arrived on this request, so no follow-up is sent. Open it in Gmail to read it, then report what it says.');
const ALREADY_SENT_FOLLOWUP = prob('already_sent', 'Already sent', 'This follow-up was already sent.');

const ADMIN_USER_EX = {
  id: exId('user'),
  email: 'n***@e***.com',
  masked: true,
  revealedUntil: null,
  status: 'active',
  createdAt: T0,
  deletionDueAt: null,
  inboxes: [{ id: exId('inbox'), email: 'n***@e***.com', status: 'connected', connectedAt: T0, lastScanAt: T0 }],
  companies: { active: 18, requested: 3 },
  requests: { drafted: 1, sent: 2 },
};
const ADMIN_EXAMPLE = { id: exId('adminUser'), email: 'owner@example.com', name: 'Sample Owner', role: 'owner', status: 'active', secondFactor: 'set_up', lastSignInAt: T1, createdAt: T0 };

// ---------- operations ----------

export const operations: OperationDoc[] = [
  // ----- auth -----
  {
    operationId: 'startSignIn',
    method: 'get',
    path: '/v1/auth/google/start',
    tag: 'Auth',
    summary: 'Start Google sign-in',
    description:
      'Redirects the browser to Google (scopes `openid email profile`, PKCE, a one-time state). Sets a short-lived `erase_oauth_state` cookie that the callback checks. Sign-in only identifies the user: connecting an inbox is a separate consent.',
    auth: false,
    rateLimited: true,
    responses: {
      302: { description: 'Redirect to Google', redirect: true },
      503: { description: 'Google sign-in is not configured', problems: [prob('auth_not_configured', 'Google sign-in is not configured', 'Sign-in is switched off in this environment.')] },
    },
  },
  {
    operationId: 'finishGoogleAuth',
    method: 'get',
    path: '/v1/auth/google/callback',
    tag: 'Auth',
    summary: 'Google redirects back here',
    description:
      'The one callback registered with Google, for both sign-in and inbox connect (told apart by server-side state). Always answers with a redirect to the web app: on success to the app, on failure to `/?auth_error=<reason>` (reasons: `access_denied`, `invalid_state`, `exchange_failed`, `scopes_missing`, `no_refresh_token`, `inbox_limit`, `account_unavailable`) and, after connecting an inbox, `/?inbox=connected`. A successful sign-in sets the `erase_session` cookie.',
    auth: false,
    rateLimited: true,
    query: CallbackQuery,
    responses: {
      302: { description: 'Redirect to the web app', redirect: true },
      503: { description: 'Token encryption is not configured (inbox connect only)', problems: [prob('encryption_not_configured', 'Token encryption is not configured', 'Inboxes cannot be connected in this environment.')] },
    },
  },
  {
    operationId: 'logout',
    method: 'post',
    path: '/v1/auth/logout',
    tag: 'Auth',
    summary: 'Sign out',
    description: 'Revokes the session on the server and clears the cookie.',
    auth: true,
    responses: { 204: { description: 'Signed out' } },
  },
  // ----- account -----
  {
    operationId: 'getMe',
    method: 'get',
    path: '/v1/me',
    tag: 'Account',
    summary: 'The signed-in user, and the CSRF token',
    description: 'Call this after sign-in and keep `csrfToken`: every state-changing call must send it in `x-csrf-token`.',
    auth: true,
    responses: { 200: { description: 'The user', schema: Me, example: { id: exId('user'), email: 'asha@example.com', name: 'Asha Rao', csrfToken: 'example-csrf-token-not-a-real-token' } } },
  },
  {
    operationId: 'deleteMe',
    method: 'delete',
    path: '/v1/me',
    tag: 'Account',
    summary: 'Ask to delete the account',
    description:
      'Starts the undo period (7 days by default). Gmail access is asked to be revoked for every inbox now, and reply checks, follow-ups and sending stop for this person. After the undo period the personal data is deleted and only a tombstone with no personal data stays. `POST /v1/me/deletion/undo` cancels it; `POST /v1/me/deletion/now` skips the wait. The copies of sent requests in the person’s own Gmail are not touched. Asking again keeps the first end date.',
    auth: true,
    allowsPendingDeletion: true,
    responses: { 202: { description: 'Deletion asked for', schema: AccountDeletion, example: deletionExample } },
  },
  {
    operationId: 'getDeletion',
    method: 'get',
    path: '/v1/me/deletion',
    tag: 'Account',
    summary: 'Where deletion stands',
    description: 'For the “Your data” screen. While deletion is pending it says when the data is deleted, that sending and checking are paused, and whether the person must remove Google access themselves.',
    auth: true,
    allowsPendingDeletion: true,
    responses: { 200: { description: 'The state of deletion', schema: AccountDeletion, example: deletionExample } },
  },
  {
    operationId: 'undoDeletion',
    method: 'post',
    path: '/v1/me/deletion/undo',
    tag: 'Account',
    summary: 'Undo the deletion',
    description:
      'Only inside the undo period. Everything the person had is still there. Their Gmail inboxes were disconnected when deletion was asked for, so they connect them again to scan or follow up.',
    auth: true,
    allowsPendingDeletion: true,
    responses: {
      200: { description: 'Deletion cancelled', schema: AccountDeletion, example: { ...deletionExample, status: 'active', requestedAt: null, deleteAfter: null, canUndo: false, paused: false } },
      409: {
        description: 'Nothing to undo, or the undo period is over',
        problems: [
          prob('not_pending_deletion', 'No deletion is pending', 'There is nothing to undo.'),
          prob('undo_window_closed', 'The undo period is over', 'The data is being or has been deleted, so it can no longer be undone.'),
        ],
      },
    },
  },
  {
    operationId: 'deleteNow',
    method: 'post',
    path: '/v1/me/deletion/now',
    tag: 'Account',
    summary: 'Delete now',
    description:
      'Skips the undo period. Works whether or not deletion was asked for before. The personal data is deleted at once (a very large account may take a few runs, then `status` is `deleting` with `canUndo` false). Every session ends and the session cookie is cleared. The copies of sent requests in the person’s own Gmail are not touched.',
    auth: true,
    allowsPendingDeletion: true,
    responses: { 200: { description: 'Deleted, or being deleted', schema: AccountDeletion, example: { ...deletionExample, status: 'deleted', canUndo: false, deleteAfter: T0 } } },
  },
  {
    operationId: 'exportMyData',
    method: 'get',
    path: '/v1/me/export',
    tag: 'Account',
    summary: 'Download my data',
    description:
      'The companies list and the request history Erase.me holds about the signed-in person, as one JSON file (`Content-Disposition: attachment`). Built on demand from their own rows and never stored. It has no ids, tokens, hashes or reply content: a reply is only counted. Works while deletion is pending, since “Your data” is the one place that still works then. Limited per person.',
    auth: true,
    allowsPendingDeletion: true,
    rateLimited: true,
    responses: { 200: { description: 'The file', schema: DataExport, example: dataExportExample } },
  },
  // ----- inboxes and scans -----
  {
    operationId: 'listInboxes',
    method: 'get',
    path: '/v1/inboxes',
    tag: 'Inboxes',
    summary: 'The user’s inboxes',
    auth: true,
    responses: {
      200: {
        description: 'Inboxes, oldest first',
        schema: InboxList,
        example: { inboxes: [{ id: exId('inbox'), email: 'asha.mail@example.com', status: 'connected', connectedAt: T0, lastScanAt: T1, autoResyncHours: 24, autoResyncNoticePending: false }] },
      },
    },
  },
  {
    operationId: 'setInboxAutoResync',
    method: 'put',
    path: '/v1/inboxes/:id/auto-resync',
    tag: 'Inboxes',
    summary: 'How often an inbox is rescanned',
    description:
      'Every 6, 12 or 24 hours, or 0 for off. The default is 24. A rescan reads message headers only, like the first scan; companies marked not mine stay out, kept ones stay kept, and sent requests are untouched. Stops when the inbox is disconnected or its grant is revoked, and when the account is deleted. Idempotent.',
    auth: true,
    params: InboxParams,
    body: AutoResyncBody,
    bodyExample: { hours: 12 },
    responses: {
      200: { description: 'The inbox', schema: InboxResponse, example: { inbox: { ...inboxExample, autoResyncHours: 12 } } },
      404: { description: 'No such inbox for this user', problems: [NOT_FOUND] },
    },
  },
  {
    operationId: 'dismissAutoResyncNotice',
    method: 'post',
    path: '/v1/inboxes/:id/auto-resync-notice',
    tag: 'Inboxes',
    summary: 'The person has seen the notice about automatic rescans',
    auth: true,
    params: InboxParams,
    responses: {
      200: { description: 'The inbox', schema: InboxResponse, example: { inbox: inboxExample } },
      404: { description: 'No such inbox for this user', problems: [NOT_FOUND] },
    },
  },
  {
    operationId: 'getScanLimits',
    method: 'get',
    path: '/v1/scan-limits',
    tag: 'Inboxes',
    summary: 'What a scan reads at most',
    description: 'Shown beside "Scan again". A scan stops after `maxMessages` matching messages; `windowYears` limits how far back it reads (null: the whole mailbox).',
    auth: true,
    responses: { 200: { description: 'The limits', schema: ScanLimits, example: { maxMessages: 50000, windowYears: null } } },
  },
  {
    operationId: 'startInboxConnect',
    method: 'post',
    path: '/v1/inboxes/connect/start',
    tag: 'Inboxes',
    summary: 'Start connecting an inbox',
    description:
      'Show the "what we read, what we keep, what we never do" panel first, then call this and send the browser to `authorizationUrl`. Asks Google for Gmail read-only (header metadata for the scan) and send (used only after the user approves a request). Sets the `erase_oauth_state` cookie. Up to 5 inboxes per user.',
    auth: true,
    responses: {
      200: { description: 'Where to send the browser', schema: ConnectStart, example: { authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth?client_id=example&state=example' } },
      409: { description: 'Inbox limit reached', problems: [prob('inbox_limit', 'Inbox limit reached', 'You can connect up to 5 inboxes.')] },
    },
  },
  {
    operationId: 'disconnectInbox',
    method: 'delete',
    path: '/v1/inboxes/:id',
    tag: 'Inboxes',
    summary: 'Disconnect an inbox',
    description: 'Revokes the Google token, drops the stored token, stops scans and starts the 30-day retention clock.',
    auth: true,
    params: InboxParams,
    responses: { 200: { description: 'Disconnected', schema: InboxDisconnected, example: { status: 'disconnected', revokedAtGoogle: true } }, 404: { description: 'No such inbox', problems: [NOT_FOUND] } },
  },
  {
    operationId: 'startScan',
    method: 'post',
    path: '/v1/inboxes/:id/scan',
    tag: 'Inboxes',
    summary: 'Scan an inbox for companies',
    description:
      'Reads message headers only (never bodies) in the background. Idempotent: while a scan is active, the same call returns it (200) instead of starting another (202). Poll `GET /v1/inboxes/{id}/scan` for progress.',
    auth: true,
    params: InboxParams,
    responses: {
      200: { description: 'A scan is already running', schema: ScanResponse, example: { scan: { id: exId('scan'), inboxId: exId('inbox'), status: 'running', progressPct: 40, foundCount: 12, startedAt: T1, finishedAt: null, errorCode: null } } },
      202: { description: 'Scan started', schema: ScanResponse, example: { scan: { id: exId('scan'), inboxId: exId('inbox'), status: 'queued', progressPct: 0, foundCount: 0, startedAt: null, finishedAt: null, errorCode: null } } },
      404: { description: 'No such inbox', problems: [NOT_FOUND] },
      409: { description: 'The inbox is not connected', problems: [prob('inbox_not_connected', 'Inbox is not connected', 'Reconnect this inbox to scan it.')] },
    },
  },
  {
    operationId: 'getScan',
    method: 'get',
    path: '/v1/inboxes/:id/scan',
    tag: 'Inboxes',
    summary: 'The latest scan of an inbox',
    auth: true,
    params: InboxParams,
    responses: {
      200: { description: 'The latest scan', schema: ScanResponse, example: { scan: { id: exId('scan'), inboxId: exId('inbox'), status: 'done', progressPct: 100, foundCount: 28, startedAt: T0, finishedAt: T1, errorCode: null } } },
      404: { description: 'No such inbox, or no scan yet', problems: [NOT_FOUND] },
    },
  },
  // ----- companies -----
  {
    operationId: 'listCompanies',
    method: 'get',
    path: '/v1/companies',
    tag: 'Companies',
    summary: 'Companies that may hold the user’s data',
    description:
      'The user’s detected companies, as shown to them: sending services, mailbox providers, the user’s own and employer domains, and companies marked "not mine" are left out of `companies` and listed in `excluded`. Every result is a hint from header metadata (company, dates and signal names), never a statement of fact. No pagination yet.',
    auth: true,
    responses: { 200: { description: 'Detected companies, likely ones first', schema: CompanyList, example: { companies: [companyExample], excluded: [excludedExample] } } },
  },
  {
    operationId: 'keepCompany',
    method: 'put',
    path: '/v1/companies/:id/keep',
    tag: 'Companies',
    summary: 'Keep this company',
    description:
      'Marks a company as one the user wants to keep. No request is offered for it: creating one answers outcome `kept`, and a drafted or approved request is refused at approve and send (409 `kept`) until this is cleared. Editing and closing still work, and a request already sent is unaffected. Idempotent.',
    auth: true,
    params: CompanyParams,
    responses: {
      200: { description: 'Kept', schema: CompanyResponse, example: { company: { ...companyExample, kept: true } } },
      404: { description: 'No such company for this user', problems: [NOT_FOUND] },
      409: {
        description: 'Keeping makes no sense for this company',
        problems: [
          prob('must_keep', 'Already kept', 'This company is needed to keep your account working, so it is already kept: no deletion request is offered for it.'),
          prob('company_excluded', 'Company excluded', 'You marked this company as not yours, so there is nothing to keep.'),
        ],
      },
    },
  },
  {
    operationId: 'unkeepCompany',
    method: 'delete',
    path: '/v1/companies/:id/keep',
    tag: 'Companies',
    summary: 'Undo "keep this"',
    description: 'Clears the flag, so requests can be made for the company again and a refused request can go on. Idempotent.',
    auth: true,
    params: CompanyParams,
    responses: {
      200: { description: 'No longer kept', schema: CompanyResponse, example: { company: companyExample } },
      404: { description: 'No such company for this user', problems: [NOT_FOUND] },
      409: {
        description: 'Not applicable to this company',
        problems: [
          prob('must_keep', 'Already kept', 'This company is needed to keep your account working, so it is already kept: no deletion request is offered for it.'),
          prob('company_excluded', 'Company excluded', 'You marked this company as not yours, so there is nothing to keep.'),
        ],
      },
    },
  },
  {
    operationId: 'markCompanyNotMine',
    method: 'put',
    path: '/v1/companies/:id/not-mine',
    tag: 'Companies',
    summary: 'Mark a company as not mine',
    description:
      'The company leaves the user’s list and is listed in `excluded`. In the same step "keep" is cleared, a draft not sent yet is closed and an unsent follow-up draft is cancelled. A request already sent stays: its replies are still checked and no follow-up is offered. A later scan does not bring the company back. Idempotent. The choice may be forgotten when a disconnected inbox is purged.',
    auth: true,
    params: CompanyParams,
    responses: {
      200: { description: 'Marked as not mine', schema: ExcludedCompanyResponse, example: { company: excludedExample } },
      404: { description: 'No such company for this user', problems: [NOT_FOUND] },
      409: {
        description: 'It cannot be marked now',
        problems: [
          prob('must_keep', 'Needed for your account', 'This company is needed to keep your account working, so it cannot be marked as not yours.'),
          prob('send_in_progress', 'A message is being sent', 'A request to this company is being sent, or its result is unknown. Check the Sent folder in Gmail before marking it as not yours.'),
        ],
      },
    },
  },
  {
    operationId: 'undoCompanyNotMine',
    method: 'delete',
    path: '/v1/companies/:id/not-mine',
    tag: 'Companies',
    summary: 'Undo "not mine"',
    description: 'The company returns to the user’s list. Drafts closed when it was marked stay closed, and a new one can be made. Idempotent.',
    auth: true,
    params: CompanyParams,
    responses: {
      200: { description: 'Back in the list', schema: CompanyResponse, example: { company: companyExample } },
      404: { description: 'No such company for this user', problems: [NOT_FOUND] },
    },
  },
  // ----- requests -----
  {
    operationId: 'createRequestDrafts',
    method: 'post',
    path: '/v1/requests/drafts',
    tag: 'Requests',
    summary: 'Draft requests for companies',
    description:
      'Makes a draft request for each company, from a fixed template. Always 200: each company has its own outcome. `created` and `existing` are email requests; `use_form` is a web-form company (the draft is for copy and paste, with `formUrl`); `kept` means the user chose to keep it; `blocked` has a `reason` (`must_keep`, `no_contact`, `company_excluded`, `not_found`...). Nothing is sent and no deletion is promised: a draft is a polite request.',
    auth: true,
    body: CreateDraftsBody,
    bodyExample: { userCompanyIds: [exId('userCompany'), exId('userCompany', 'B'), exId('userCompany', 'C')] },
    responses: {
      200: {
        description: 'One outcome per company',
        schema: CreateDraftsResponse,
        example: {
          results: [
            { userCompanyId: exId('userCompany'), outcome: 'created', requestId: exId('request'), selfServeUrl: SELF_SERVE },
            { userCompanyId: exId('userCompany', 'B'), outcome: 'use_form', requestId: exId('request', 'B'), formUrl: FORM, message: USE_FORM.detail },
            { userCompanyId: exId('userCompany', 'C'), outcome: 'kept', message: KEPT.detail },
            { userCompanyId: exId('userCompany', 'D'), outcome: 'blocked', reason: 'must_keep', message: MUST_KEEP.detail },
            { userCompanyId: exId('userCompany', 'E'), outcome: 'blocked', reason: 'no_contact', message: NO_CONTACT.detail },
          ],
        },
      },
    },
  },
  {
    operationId: 'listRequests',
    method: 'get',
    path: '/v1/requests',
    tag: 'Requests',
    summary: 'The user’s requests',
    auth: true,
    responses: {
      200: {
        description: 'Requests, most recently changed first',
        schema: RequestList,
        example: { requests: [{ id: exId('request'), status: 'drafted', company: { name: 'Sample Shop', mustKeep: false }, contactFound: true, channel: 'email', outcome: null, createdAt: T1, updatedAt: T1, sentAt: null, dueAt: null, replies: { count: 0, automaticCount: 0 }, followup: { state: 'none', canCreate: false }, possibleReply: false, reminderDue: false }] },
      },
    },
  },
  {
    operationId: 'getRequest',
    method: 'get',
    path: '/v1/requests/:id',
    tag: 'Requests',
    summary: 'A request with its current draft',
    description: 'Includes the draft the user would approve, the event history, whether it can be sent, and everything blocking it.',
    auth: true,
    params: RequestParams,
    responses: { 200: { description: 'The request', schema: RequestView, example: requestViewExample }, 404: { description: 'No such request for this user', problems: [NOT_FOUND] } },
  },
  {
    operationId: 'getRequestProofPack',
    method: 'get',
    path: '/v1/requests/:id/proof-pack',
    tag: 'Requests',
    summary: 'The proof pack: a PDF record of a sent request',
    description:
      'A PDF for the person’s own records (PRD F7-AC3): who it went to and when, the exact text they approved, follow-ups, reply counts and labels, the outcome they reported, the timeline, and the fingerprint of every draft version. Only approved and sent texts appear in full; other versions appear by fingerprint only. No reply text is included, because none is kept. Downloading is recorded (`request.proof_pack_downloaded`).',
    auth: true,
    params: RequestParams,
    responses: {
      200: { description: 'The PDF', pdf: true },
      404: { description: 'No such request for this user', problems: [NOT_FOUND] },
      409: { description: 'Not sent yet', problems: [prob('not_sent', 'Not sent yet', 'A proof pack is made once the request has been sent or submitted.')] },
    },
  },
  {
    operationId: 'editRequestDraft',
    method: 'patch',
    path: '/v1/requests/:id/draft',
    tag: 'Requests',
    summary: 'Edit the draft',
    description:
      'Creates a new draft version with a new hash and puts an approved request back to `drafted`: the earlier approval no longer counts. The recipient cannot be edited. Text containing an ID-like number is refused and not stored. Refused while a send is running or after it was sent.',
    auth: true,
    params: RequestParams,
    body: EditDraftBody,
    bodyExample: { baseHash: DRAFT_HASH, subject: draftText.subject, body: 'I would like to ask Sample Shop to erase the personal data it holds about me.' },
    responses: {
      200: { description: 'The request with its new draft version', schema: RequestView, example: { ...requestViewExample, draft: { ...requestViewExample.draft, version: 2, hash: OTHER_HASH, createdBy: 'user' } } },
      404: { description: 'No such request for this user', problems: [NOT_FOUND] },
      409: {
        description: 'The draft cannot be edited now',
        problems: [
          DRAFT_CHANGED,
          prob('request_not_editable', 'This request can no longer be edited', 'A request that is sent cannot be edited.'),
          prob('send_in_progress', 'This request is being sent', 'It cannot be edited while it is being sent or after it was sent.'),
        ],
      },
      422: { description: 'The text looks like it contains an ID number', problems: [DRAFT_UNSAFE] },
    },
  },
  {
    operationId: 'approveRequest',
    method: 'post',
    path: '/v1/requests/:id/approve',
    tag: 'Requests',
    summary: 'Approve the draft',
    description:
      'Records the user’s approval of exactly the draft version they were shown (`draftHash`). The guards run again: a must-keep or kept company, a missing contact, a web-form company, an ID-like number or an unresolved [OPEN] placeholder all refuse it.',
    auth: true,
    params: RequestParams,
    body: ApproveBody,
    bodyExample: { draftHash: DRAFT_HASH },
    responses: {
      200: { description: 'Approved (or already approved)', schema: RequestView, example: { ...requestViewExample, request: { ...requestViewExample.request, status: 'approved' }, approved: true, canSend: true, blockers: [] } },
      404: { description: 'No such request for this user', problems: [NOT_FOUND] },
      409: { description: 'Not approvable now', problems: [DRAFT_CHANGED, MUST_KEEP, KEPT, NO_CONTACT, USE_FORM, prob('invalid_transition', 'This request cannot move to that state', 'A request that is closed cannot become approved.')] },
      422: { description: 'The draft cannot be used yet', problems: [DRAFT_UNSAFE] },
    },
  },
  {
    operationId: 'answerPossibleReply',
    method: 'post',
    path: '/v1/requests/:id/possible-reply',
    tag: 'Requests',
    summary: 'Say whether a message is a reply to a web-form request',
    description:
      'A web form leaves no mail thread, so a message from the company domain received after submitting is only possible. `isReply: true` moves the request to reply received, as the person’s own word. `false` sets it aside. Message headers only.',
    auth: true,
    params: RequestParams,
    body: PossibleReplyBody,
    bodyExample: { isReply: true },
    responses: {
      200: { description: 'The request', schema: RequestView, example: requestViewExample },
      404: { description: 'No such request for this user', problems: [NOT_FOUND] },
      409: { description: 'Nothing is waiting to be answered', problems: [prob('invalid_transition', 'There is no possible reply to answer', 'Reload the request: it may already be answered.')] },
    },
  },
  {
    operationId: 'closeRequest',
    method: 'post',
    path: '/v1/requests/:id/close',
    tag: 'Requests',
    summary: 'Close a request before it is sent',
    description: 'Discards a drafted or approved request and frees the company for a new one.',
    auth: true,
    params: RequestParams,
    responses: {
      200: { description: 'Closed', schema: RequestView, example: { ...requestViewExample, request: { ...requestViewExample.request, status: 'closed' } } },
      404: { description: 'No such request for this user', problems: [NOT_FOUND] },
      409: { description: 'Cannot be closed now', problems: [prob('request_not_closable', 'This request cannot be closed here', 'A request that is sent cannot be closed before sending.'), prob('send_in_progress', 'This request is being sent', 'It cannot be closed while it is being sent.')] },
    },
  },
  {
    operationId: 'setRequestOutcome',
    method: 'put',
    path: '/v1/requests/:id/outcome',
    tag: 'Requests',
    summary: 'Report what the company answered',
    description:
      'The person reports the outcome: `confirmed_erased`, `refused`, `needs_more_info`, or `no_answer_yet` to take a report back. Erase.me never infers it, not from a reply it found and not from who sent it, and it always shows as "Reported by you", never as a verified fact. It can be set whether or not a reply was detected (the answer may have come by phone or through the form), and changed later. `no_answer_yet` returns the request to `sent`, or to `no_reply` once the follow-up day has passed. Saying the same thing again changes nothing. Only a sent request has an outcome: a draft, a closed or a bounced request answers 409 `invalid_transition`.',
    auth: true,
    params: RequestParams,
    body: OutcomeBody,
    bodyExample: { outcome: 'refused' },
    responses: {
      200: {
        description: 'The request with the reported outcome',
        schema: RequestView,
        example: {
          ...sentViewExample,
          request: { ...sentViewExample.request, status: 'replied_refused' },
          events: [...sentViewExample.events, { type: 'outcome_set', actor: 'user', at: T1, payload: { from: 'sent', to: 'replied_refused', outcome: 'refused' } }],
          outcome: { value: 'refused', setByUser: true, at: T1 },
        },
      },
      404: { description: 'No such request for this user', problems: [NOT_FOUND] },
      409: {
        description: 'There is no outcome to report for this request yet',
        problems: [prob('invalid_transition', 'There is no outcome to report yet', 'This request has not been sent yet, so there is nothing to report. Send it, or mark it as submitted if it uses a web form.')],
      },
    },
  },
  {
    operationId: 'markRequestSubmitted',
    method: 'post',
    path: '/v1/requests/:id/submitted',
    tag: 'Requests',
    summary: 'Say the draft was pasted into the company’s web form',
    description:
      'For a company that takes requests through a web form. Nothing is sent from here: the person copied the draft into the form and says so. It is recorded like a send: the person approves the exact draft they copied (`draftHash`), the guards run again (a must-keep or kept company, a verified form contact, ID-like numbers and the unresolved [OPEN] line), and the request becomes `sent` with channel `web_form`, which starts the clock for a reply. There is no Gmail thread to follow, so reply checks do not apply and the person reports the outcome. Saying it again changes nothing. An email company answers 409 `not_a_form_request`.',
    auth: true,
    params: RequestParams,
    body: SubmittedBody,
    bodyExample: { draftHash: DRAFT_HASH },
    responses: {
      200: {
        description: 'The request, now sent (or already marked)',
        schema: RequestView,
        example: {
          ...sentViewExample,
          request: { ...sentViewExample.request, channel: 'web_form' },
          contact: { channel: 'web_form', formUrl: FORM, sourceUrl: 'https://example.com/privacy', foundOn: '2026-01-01', reviewed: true, dueForCheck: false },
          useForm: true,
          draft: { ...sentViewExample.draft, to: FORM },
          events: [...sentViewExample.events.slice(0, 2), { type: 'submitted', actor: 'user', at: T1, payload: { version: 1 } }],
        },
      },
      404: { description: 'No such request for this user', problems: [NOT_FOUND] },
      409: {
        description: 'Cannot be marked as submitted',
        problems: [
          prob('not_a_form_request', 'This company does not use a web form', 'Sample Shop takes requests by email. Review the draft, approve it and send it instead.'),
          DRAFT_CHANGED,
          MUST_KEEP,
          KEPT,
          NO_CONTACT,
          prob('company_excluded', 'Company excluded', 'You marked this company as not yours, so no request can be made for it.'),
          prob('contact_bounced', 'No verified contact for this company', 'The contact we have for this company did not accept earlier mail, so this request is blocked until it is checked.'),
          prob('contact_changed', 'The request cannot move forward', 'The contact for this company changed since this draft was made. Close this request and create a new one.'),
          prob('draft_integrity', 'The request cannot move forward', 'This draft does not match its saved fingerprint. Create a new request.'),
          prob('already_sent', 'Already sent', 'This request was already sent by email.'),
          prob('invalid_transition', 'This request cannot move to that state', 'A request that is closed cannot become approved.'),
        ],
      },
      422: { description: 'The draft cannot be used yet', problems: [DRAFT_UNSAFE] },
    },
  },
  {
    operationId: 'createFollowup',
    method: 'post',
    path: '/v1/requests/:id/followup',
    tag: 'Requests',
    summary: 'Prepare the follow-up to a request with no reply',
    description:
      'Offered once `FOLLOWUP_AFTER_DAYS` (30 by default) have passed since the message was sent, and no reply from a person has arrived. An automatic reply (out of office and similar) does not stop the clock; a reply from a person or an outcome the person reported ends the wait. One follow-up per request (`FOLLOWUP_MAX`). Makes the draft from a fixed, polite template that asks for a reply and claims no deadline was missed; the statute paragraph stays behind the same verified-citation gate as the first message. The request moves from `sent` to `no_reply`. Asking again returns the draft that exists. The guards of the first request run again: a must-keep or kept company, a verified contact that has not changed. Nothing is sent. For a web-form request the follow-up is copy-only.',
    auth: true,
    params: RequestParams,
    responses: {
      200: { description: 'The request, with its follow-up draft', schema: RequestView, example: followupViewExample },
      404: { description: 'No such request for this user', problems: [NOT_FOUND] },
      409: {
        description: 'No follow-up can be prepared now',
        problems: [
          prob('followup_not_due', 'Too early for a follow-up', 'A follow-up is offered 30 days after the last message, on 2026-12-22. Replies can be slow.'),
          prob('followup_limit_reached', 'No more follow-ups for this request', 'A request has at most 1 follow-up, and it has had them.'),
          NO_FOLLOWUP_NEEDED,
          ...FOLLOWUP_GUARDS,
        ],
      },
    },
  },
  {
    operationId: 'editFollowupDraft',
    method: 'patch',
    path: '/v1/requests/:id/followup/draft',
    tag: 'Requests',
    summary: 'Edit the follow-up draft',
    description:
      'Creates a new version of the follow-up draft with a new hash and puts an approved follow-up back to `drafted`: the earlier approval no longer counts. The recipient cannot be edited. Text containing an ID-like number is refused and not stored. If the draft changed since the person saw it (`baseHash` is not the latest) the edit is refused with `draft_changed` and not retried.',
    auth: true,
    params: RequestParams,
    body: EditDraftBody,
    bodyExample: { baseHash: OTHER_HASH, subject: followupText.subject, body: 'I am following up on my email. I would be grateful for a short reply.' },
    responses: {
      200: { description: 'The request with its new follow-up draft version', schema: RequestView, example: followupViewExample },
      404: { description: 'No follow-up for this request for this user', problems: [NOT_FOUND] },
      409: {
        description: 'The follow-up cannot be edited now',
        problems: [
          DRAFT_CHANGED,
          prob('request_not_editable', 'This follow-up can no longer be edited', 'It was already sent.'),
          prob('send_in_progress', 'This follow-up is being sent', 'It cannot be edited while it is being sent.'),
          NO_FOLLOWUP_NEEDED,
        ],
      },
      422: { description: 'The text looks like it contains an ID number', problems: [DRAFT_UNSAFE] },
    },
  },
  {
    operationId: 'approveFollowup',
    method: 'post',
    path: '/v1/requests/:id/followup/approve',
    tag: 'Requests',
    summary: 'Approve the follow-up draft',
    description:
      'Records the person’s approval of exactly the follow-up version they were shown (`draftHash`). A changed draft answers 409 `draft_changed`, and the call is never retried by itself. The guards run again, including the unresolved [OPEN] line. A web-form follow-up is not approved here: it answers 409 `use_form`; copy it and use `/followup/submitted`.',
    auth: true,
    params: RequestParams,
    body: ApproveBody,
    bodyExample: { draftHash: OTHER_HASH },
    responses: {
      200: { description: 'Approved (or already approved)', schema: RequestView, example: { ...followupViewExample, followup: { ...followupViewExample.followup, state: 'approved', approved: true, blockers: [] } } },
      404: { description: 'No follow-up for this request for this user', problems: [NOT_FOUND] },
      409: { description: 'Not approvable now', problems: [DRAFT_CHANGED, USE_FORM, ALREADY_SENT_FOLLOWUP, NO_FOLLOWUP_NEEDED, ...FOLLOWUP_GUARDS] },
      422: { description: 'The draft cannot be used yet', problems: [DRAFT_UNSAFE] },
    },
  },
  {
    operationId: 'markFollowupSubmitted',
    method: 'post',
    path: '/v1/requests/:id/followup/submitted',
    tag: 'Requests',
    summary: 'Say the follow-up was pasted into the company’s web form',
    description:
      'For a web-form request only. Nothing is sent from here: the person copied the follow-up into the form and says so, naming the exact draft they copied (`draftHash`). It is recorded like an approval and a send: the guards run again and the follow-up becomes `submitted`. Saying it again changes nothing. An email request answers 409 `not_a_form_request`.',
    auth: true,
    params: RequestParams,
    body: SubmittedBody,
    bodyExample: { draftHash: OTHER_HASH },
    responses: {
      200: { description: 'The request, with its follow-up marked as submitted (or already marked)', schema: RequestView, example: { ...followupViewExample, followup: { ...followupViewExample.followup, state: 'submitted', sentAt: T1, blockers: [] } } },
      404: { description: 'No follow-up for this request for this user', problems: [NOT_FOUND] },
      409: {
        description: 'Cannot be marked as submitted',
        problems: [
          prob('not_a_form_request', 'This company does not use a web form', 'Sample Shop takes requests by email. Review the follow-up, approve it and send it instead.'),
          DRAFT_CHANGED,
          ALREADY_SENT_FOLLOWUP,
          NO_FOLLOWUP_NEEDED,
          ...FOLLOWUP_GUARDS,
        ],
      },
      422: { description: 'The draft cannot be used yet', problems: [DRAFT_UNSAFE] },
    },
  },
  {
    operationId: 'sendFollowup',
    method: 'post',
    path: '/v1/requests/:id/followup/send',
    tag: 'Requests',
    summary: 'Send an approved follow-up, in the same Gmail conversation',
    description:
      'Needs an `Idempotency-Key`: a repeat with the same key returns the first answer and never sends twice. Needs the person’s approval of the exact current follow-up draft (also enforced in the database), the first request’s guards, and the same real-send gates as the first message. Real sending also stays off until the follow-up wording has been signed off. In development and test the fake sender answers `delivery: "fake"` and nothing leaves the machine. A reply or a reported outcome since the draft was made stops it. An unknown outcome (a timeout) leaves the follow-up unsent and is not retried automatically.',
    auth: true,
    params: RequestParams,
    headers: SendHeaders,
    responses: {
      200: { description: 'Sent (or the stored answer for a repeated key)', schema: FollowupSendResponse, example: { followup: { sequence: 1, status: 'sent', sentAt: T1 }, delivery: 'fake', notice: 'No email was sent. This is a development send to the fake sender.' } },
      404: { description: 'No follow-up for this request for this user', problems: [NOT_FOUND] },
      409: {
        description: 'Not sendable now',
        problems: [
          prob('approval_required', 'Approval needed', 'Review the follow-up and approve it before sending. Nothing is sent without your approval.'),
          USE_FORM,
          ALREADY_SENT_FOLLOWUP,
          prob('send_in_progress', 'This follow-up is being sent', 'A send with this key is already running or its result is unknown. Check the Sent folder in Gmail.'),
          prob('inbox_not_connected', 'Inbox not connected', 'The inbox this company was found in is not connected. Reconnect it to send.'),
          prob('send_permission_missing', 'Gmail sending is not allowed', 'Gmail has not allowed Erase.me to send from this inbox. Reconnect Gmail on the Inboxes page and allow sending.'),
          prob('fictional_company', 'Sample company', 'This is a sample company. It cannot be sent for real.'),
          NO_FOLLOWUP_NEEDED,
          ...FOLLOWUP_GUARDS,
        ],
      },
      422: { description: 'Unsafe draft, or a reused key', problems: [DRAFT_UNSAFE, prob('idempotency_key_reuse', 'Idempotency key already used', 'This key was used for a different request. Use a new key.')] },
      429: { description: 'Daily limit reached', problems: [prob('daily_cap_reached', 'Daily limit reached', 'You have reached the daily limit for sent requests. Try again tomorrow.')] },
      502: {
        description: 'The message was not sent, or the outcome is unknown',
        problems: [
          prob('send_failed', 'The message was not sent', 'Gmail did not accept the message, so nothing was sent. You can try again.'),
          prob('send_outcome_unknown', 'We could not confirm the message was sent', 'Check the Sent folder in Gmail before doing anything else. Erase.me has not marked this follow-up as sent and will not retry it on its own.'),
        ],
      },
      503: {
        description: 'Sending is not available',
        problems: [
          prob('real_send_blocked', 'Sending is not available', 'Real sending stays off until the statute citation in the draft template has been verified, the follow-up wording has been signed off, and the account is on the owner’s allowlist (outside development and test).'),
          prob('send_disabled', 'Sending is not available', 'Sending is not switched on in this environment.'),
        ],
      },
    },
  },
  {
    operationId: 'sendRequest',
    method: 'post',
    path: '/v1/requests/:id/send',
    tag: 'Requests',
    summary: 'Send an approved request from the user’s Gmail',
    description:
      'Needs an `Idempotency-Key` header: a repeat with the same key returns the first answer and never sends twice. Needs a user approval of the exact current draft (also enforced in the database), a verified contact, a company that is neither must-keep nor kept, and text without ID-like numbers or an [OPEN] placeholder. In development and test the sender is fake and the response says so (`delivery: "fake"`, with a `notice`); real sending stays off until it is explicitly enabled. If Gmail does not confirm, the request is left unsent and the user is told to check the Sent folder: it is never retried automatically (`send_outcome_unknown`).',
    auth: true,
    params: RequestParams,
    headers: SendHeaders,
    responses: {
      200: { description: 'Sent (or the stored answer for a repeated key)', schema: SendResponse, example: { request: { id: exId('request'), status: 'sent', sentAt: T1, dueAt: DUE }, delivery: 'fake', notice: 'No email was sent. This is a development send to the fake sender.' } },
      404: { description: 'No such request for this user', problems: [NOT_FOUND] },
      409: {
        description: 'Not sendable now',
        problems: [
          prob('approval_required', 'Approval needed', 'Review the draft and approve it before sending. Nothing is sent without your approval.'),
          USE_FORM,
          MUST_KEEP,
          KEPT,
          NO_CONTACT,
          prob('already_sent', 'Already sent', 'This request was already sent.'),
          prob('send_in_progress', 'This request is being sent', 'A send with this key is already running or its result is unknown. Check the Sent folder in Gmail.'),
          prob('inbox_not_connected', 'Inbox not connected', 'The inbox this company was found in is not connected. Reconnect it to send.'),
          prob('send_permission_missing', 'Gmail sending is not allowed', 'Gmail has not allowed Erase.me to send from this inbox. Reconnect Gmail on the Inboxes page and allow sending.'),
        ],
      },
      422: { description: 'Unsafe draft, or a reused key', problems: [DRAFT_UNSAFE, prob('idempotency_key_reuse', 'Idempotency key already used', 'This key was used for a different request. Use a new key.')] },
      429: { description: 'Daily limit reached', problems: [prob('daily_cap_reached', 'Daily limit reached', 'You have reached the daily limit for sent requests. Try again tomorrow.')] },
      502: {
        description: 'The message was not sent, or the outcome is unknown',
        problems: [
          prob('send_failed', 'The message was not sent', 'Gmail did not accept the message, so nothing was sent. You can try again.'),
          prob('send_outcome_unknown', 'We could not confirm the message was sent', 'Check the Sent folder in Gmail before doing anything else. Erase.me has not marked this request as sent and will not retry it on its own.'),
        ],
      },
      503: {
        description: 'Sending is not available',
        problems: [
          prob('real_send_blocked', 'Sending is not available', 'Real sending stays off until the statute citation in the draft template has been verified, the follow-up wording has been signed off, and the account is on the owner’s allowlist (outside development and test).'),
          prob('send_disabled', 'Sending is not available', 'Sending is not switched on in this environment.'),
        ],
      },
    },
  },
  // ----- registry -----
  {
    operationId: 'getRegistryMethodology',
    method: 'get',
    path: '/v1/registry/methodology',
    tag: 'Registry',
    summary: 'How the public registry counts requests',
    description:
      'The methodology in effect today (PRD F9b rule 8): thresholds, the evidence rule, labels, exclusions and limitations, with its version and the history of versions. Public, no session, cached for 5 minutes. No company or request data.',
    auth: false,
    responses: {
      200: { description: 'The methodology', schema: RegistryMethodology, example: describeMethodology(METHODOLOGY_VERSIONS[0]!) },
    },
  },
  {
    operationId: 'getRegistryLeaderboard',
    method: 'get',
    path: '/v1/registry/leaderboard',
    tag: 'Registry',
    summary: 'Companies that meet the thresholds, with their numbers',
    description:
      'Read from the numbers the hourly refresh recomputes from request events. A company appears only with the methodology’s minimum counted requests from its minimum of different people (F9-AC1); every number comes with its sample size and dates (F9b-AC2). Answers are reported by users and count only with a reply from the company’s domain. Public, no session, cached for 5 minutes. Never per-request data (F9-AC2).',
    auth: false,
    query: LeaderboardQuery,
    responses: {
      200: {
        description: 'The leaderboard',
        schema: RegistryLeaderboard,
        example: {
          methodologyVersion: 1,
          sort: 'best',
          refreshedAt: T0,
          companies: [
            {
              slug: 'sample-shop',
              name: 'Sample Shop',
              enoughRequests: true,
              basedOn: 23,
              from: '2025-11-21',
              to: '2026-11-20',
              repliesInDays: 6,
              shares: { reportedErased: 35, reportedRefused: 9, reportedInfoRequested: 13, reportedLegalReason: 4, repliedNoAnswer: 22, noReply: 17 },
            },
          ],
          excluded: { webForm: 4, bounced: 1 },
        },
      },
    },
  },
  {
    operationId: 'getRegistryCompany',
    method: 'get',
    path: '/v1/registry/companies/:slug',
    tag: 'Registry',
    summary: 'One company’s record',
    description:
      'The same numbers as the leaderboard for one company. Below the thresholds it answers `enoughRequests: false` and no number at all, not even a count. Public, no session, cached for 5 minutes.',
    auth: false,
    params: RegistryCompanyParams,
    responses: {
      200: {
        description: 'The record',
        schema: RegistryCompany,
        example: { slug: 'sample-shop', name: 'Sample Shop', enoughRequests: false, methodologyVersion: 1 },
      },
      404: { description: 'No such company', problems: [prob('not_found', 'Not found', 'The registry has no company with this name.')] },
    },
  },
  // ----- admin (roadmap 3.1, 3.8) -----
  {
    operationId: 'startAdminSignIn',
    method: 'get',
    path: '/v1/admin/auth/google/start',
    tag: 'Admin',
    summary: 'Start admin sign-in with Google',
    description:
      'The admin app’s own sign-in, with its own redirect URI and cookies. Only addresses an owner added can finish it, and Google only identifies the person: the session it starts needs the code from an authenticator app before anything else works.',
    auth: false,
    admin: 'public',
    rateLimited: true,
    responses: {
      302: { description: 'Redirect to Google', redirect: true },
      503: { description: 'Admin sign-in is not configured', problems: [prob('admin_not_configured', 'Admin sign-in is not configured', 'Admin sign-in is switched off in this environment.')] },
    },
  },
  {
    operationId: 'finishAdminGoogleAuth',
    method: 'get',
    path: '/v1/admin/auth/google/callback',
    tag: 'Admin',
    summary: 'Google redirects back here after admin sign-in',
    description:
      'Always redirects to the admin app’s `/sign-in`: `?step=enroll` (set up the authenticator app) or `?step=verify` (enter its code) after Google, or `?auth_error=<reason>` (`access_denied`, `invalid_state`, `exchange_failed`, `not_allowed`). Sets the admin cookie for a 10-minute second-factor step.',
    auth: false,
    admin: 'public',
    rateLimited: true,
    query: CallbackQuery,
    responses: {
      302: { description: 'Redirect to the admin app', redirect: true },
      503: { description: 'Admin sign-in is not configured', problems: [prob('admin_not_configured', 'Admin sign-in is not configured', 'Admin sign-in is switched off in this environment.')] },
    },
  },
  {
    operationId: 'enrollAdminTotp',
    method: 'post',
    path: '/v1/admin/auth/totp/enroll',
    tag: 'Admin',
    summary: 'Set up the authenticator app',
    description: 'A new secret for the authenticator app. Works until a code from it has been accepted once; calling it again replaces the unconfirmed secret.',
    auth: false,
    admin: 'pending',
    responses: {
      200: { description: 'The secret, once', schema: TotpEnrollment, example: { secret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP', otpauthUri: 'otpauth://totp/Erase.me%20admin%3Aowner%40example.com?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Erase.me+admin&algorithm=SHA1&digits=6&period=30' } },
      409: { description: 'Already set up, or the session already passed the second factor', problems: [prob('totp_already_enrolled', 'Authenticator already set up', 'Enter the code from the authenticator app you set up before.'), prob('invalid_transition', 'Already signed in', 'This session has already passed the second factor.')] },
      503: { description: 'Token encryption is not configured', problems: [prob('encryption_not_configured', 'Token encryption is not configured', 'The second factor cannot be stored in this environment.')] },
    },
  },
  {
    operationId: 'verifyAdminTotp',
    method: 'post',
    path: '/v1/admin/auth/totp/verify',
    tag: 'Admin',
    summary: 'Enter the code from the authenticator app',
    description:
      'A right code finishes sign-in: the session becomes active for 8 hours (never extended) under a new cookie. A code works once. The fifth wrong code ends the session.',
    auth: false,
    admin: 'pending',
    rateLimited: true,
    body: TotpVerifyBody,
    bodyExample: { code: '123456' },
    responses: {
      200: { description: 'Signed in', schema: AdminSignedIn, example: { stage: 'active', expiresAt: '2026-11-20T17:30:00.000Z' } },
      401: { description: 'Not signed in, or too many wrong codes', problems: [prob('unauthorized', 'Sign in required', 'Sign in with Google first.'), prob('totp_locked', 'Too many wrong codes', 'Sign in with Google again to get a new try.')] },
      409: { description: 'Not set up yet, or already signed in', problems: [prob('totp_not_enrolled', 'Authenticator not set up', 'Set up your authenticator app first.'), prob('invalid_transition', 'Already signed in', 'This session has already passed the second factor.')] },
      422: { description: 'Wrong code', problems: [prob('totp_invalid', 'That code did not work', 'Check the code in your authenticator app and try again.')] },
      503: { description: 'Token encryption is not configured', problems: [prob('encryption_not_configured', 'Token encryption is not configured', 'The second factor cannot be stored in this environment.')] },
    },
  },
  {
    operationId: 'adminLogout',
    method: 'post',
    path: '/v1/admin/auth/logout',
    tag: 'Admin',
    summary: 'Sign out of admin',
    description: 'Ends the admin session on the server and clears the admin cookie. Works before the second factor too.',
    auth: false,
    admin: 'pending',
    responses: { 204: { description: 'Signed out' } },
  },
  {
    operationId: 'getAdminMe',
    method: 'get',
    path: '/v1/admin/me',
    tag: 'Admin',
    summary: 'The signed-in staff member, and the admin CSRF token',
    description: 'Works before the second factor, so the admin app knows which step to show.',
    auth: false,
    admin: 'pending',
    responses: {
      200: {
        description: 'The staff member',
        schema: AdminMe,
        example: { id: exId('adminUser'), email: 'owner@example.com', name: 'Sample Owner', role: 'owner', stage: 'active', secondFactor: 'set_up', expiresAt: '2026-11-20T17:30:00.000Z', csrfToken: 'example-admin-csrf-not-a-real-token' },
      },
    },
  },
  {
    operationId: 'listAuditLog',
    method: 'get',
    path: '/v1/admin/audit',
    tag: 'Admin',
    summary: 'The audit log, newest first (owner)',
    description: 'Looking at the log is itself recorded (`admin.audit.viewed`) before the entries are returned. Page with `before`.',
    auth: false,
    admin: 'owner',
    query: AuditQueryParams,
    responses: {
      200: {
        description: 'A page of entries',
        schema: AuditPage,
        example: {
          entries: [{ id: exId('audit'), at: T0, actorType: 'admin', actorId: exId('adminUser'), role: 'owner', action: 'admin.audit.viewed', targetType: null, targetId: null, reason: null, ip: '203.0.113.7', requestId: '00000000-0000-4000-8000-000000000000' }],
          nextBefore: null,
        },
      },
    },
  },
  {
    operationId: 'exportAuditLog',
    method: 'get',
    path: '/v1/admin/audit/export',
    tag: 'Admin',
    summary: 'Download the audit log as CSV (owner)',
    description:
      'The entries for a range of days, oldest first, as one CSV file with a header row. The range is in UTC days, 30 days up to today unless `from` and `to` say otherwise, and at most 366 days. Filters are the same as the list. The export is itself recorded (`admin.audit.exported`, with the range) before any entry is read. A cell a spreadsheet would read as a formula starts with an apostrophe.',
    auth: false,
    admin: 'owner',
    query: AuditExportParams,
    responses: {
      200: {
        description: 'The CSV file, as an attachment named `erase-me-audit-<from>-to-<to>.csv`',
        csv: `id,at,actorType,actorId,role,action,targetType,targetId,reason,ip,requestId\r\n${exId('audit')},${T0},admin,${exId('adminUser')},owner,admin.audit.exported,,,2026-11-15 to 2026-12-14,203.0.113.7,00000000-0000-4000-8000-000000000000\r\n`,
      },
      422: {
        description: 'More entries than one export holds',
        problems: [{ code: 'export_too_large', title: 'Too many entries for one export', detail: 'One export holds at most 50,000 entries. Choose fewer days or add a filter.' }],
      },
    },
  },
  {
    operationId: 'getMetrics',
    method: 'get',
    path: '/v1/admin/metrics',
    tag: 'Admin',
    summary: 'The success measures for a range of days (owner)',
    description:
      'The seven measures of PRD section 10, counted from request records: numbers only, never a person, company, address or text. UTC days, 30 days up to today unless `from` and `to` say otherwise, at most 366. Looking is itself recorded (`admin.metrics.viewed`, with the range). The same report is printed by `pnpm --filter @erase/api metrics`.',
    auth: false,
    admin: 'owner',
    query: MetricsQueryParams,
    responses: {
      200: {
        description: 'The measures',
        schema: MetricsReport,
        example: {
          from: '2026-11-15',
          to: '2026-12-14',
          generatedAt: T0,
          activation: { signedUp: 12, connectedGmail: 9, share: 0.75 },
          timeToFirstRequest: { people: 7, medianMinutes: 11.5 },
          requestsPerUser: { requestsSent: 25, people: 7, average: 3.57 },
          replyRate: { requests: 10, replied: 4, share: 0.4 },
          reportedErasureRate: { reported: 5, confirmedErased: 2, share: 0.4 },
          approvalBeforeSend: { requestsSent: 25, approvedFirst: 25, share: 1 },
          draftEditRate: { requestsSent: 25, edited: 6, share: 0.24 },
          sentByFakeSender: 0,
        },
      },
    },
  },
  {
    operationId: 'lookUpUser',
    method: 'get',
    path: '/v1/admin/users',
    tag: 'Admin',
    summary: 'Look a person up by exact address (owner, operator, support)',
    description:
      'Matches the sign-in address or any connected inbox address exactly, case ignored. Addresses come back masked. Each person found is recorded (`admin.users.looked_up`) before anything is returned; the address searched for is not recorded.',
    auth: false,
    admin: 'active',
    roles: ['owner', 'operator', 'support'],
    query: AdminUserLookupParams,
    responses: { 200: { description: 'Who matched, masked', schema: AdminUserLookup, example: { users: [{ id: exId('user'), email: 'n***@e***.com', status: 'active', createdAt: T0 }] } } },
  },
  {
    operationId: 'getAdminUser',
    method: 'get',
    path: '/v1/admin/users/:id',
    tag: 'Admin',
    summary: 'One person, masked unless revealed (owner, operator, support)',
    description:
      'Status, inboxes and counts of companies and requests by status. Never email content, which is not stored. Addresses are masked unless you hold a reveal for this person. Recorded (`admin.user.viewed`, or `admin.user.viewed_revealed`) before anything is returned.',
    auth: false,
    admin: 'active',
    roles: ['owner', 'operator', 'support'],
    params: AdminUserParams,
    responses: {
      200: { description: 'The person', schema: AdminUserDetail, example: ADMIN_USER_EX },
      404: { description: 'No such person', problems: [NOT_FOUND] },
    },
  },
  {
    operationId: 'revealAdminUser',
    method: 'post',
    path: '/v1/admin/users/:id/reveal',
    tag: 'Admin',
    summary: 'Show a person’s addresses for 10 minutes (owner)',
    description:
      'Needs a reason, which is recorded with the reveal (`admin.user.revealed`) before the addresses are returned. The reveal is yours alone and ends after 10 minutes; a new one is a new record.',
    auth: false,
    admin: 'owner',
    params: AdminUserParams,
    body: AdminRevealBody,
    bodyExample: { reason: 'Support ticket about a missing inbox' },
    responses: {
      200: { description: 'The person, unmasked until `revealedUntil`', schema: AdminUserDetail, example: { ...ADMIN_USER_EX, email: 'sample.person@example.com', masked: false, revealedUntil: '2026-11-20T09:40:00.000Z', inboxes: [{ ...ADMIN_USER_EX.inboxes[0], email: 'sample.person@example.com' }] } },
      404: { description: 'No such person', problems: [NOT_FOUND] },
    },
  },
  {
    operationId: 'listAdminRequests',
    method: 'get',
    path: '/v1/admin/requests',
    tag: 'Admin',
    summary: 'Requests, newest first (owner, operator)',
    description: 'Status, company, channel and dates. No address, text or reply. Read-only: admin never sends, approves or changes a request. Recorded (`admin.requests.viewed`). Page with `before`.',
    auth: false,
    admin: 'active',
    roles: ['owner', 'operator'],
    query: AdminRequestsParams,
    responses: {
      200: {
        description: 'A page of requests',
        schema: AdminRequestPage,
        example: { requests: [{ id: exId('request'), userId: exId('user'), company: 'Sample Shop', channel: 'email', status: 'sent', createdAt: T0, sentAt: T0, dueAt: '2026-12-20T09:30:00.000Z', followupsSent: 0 }], nextBefore: null },
      },
    },
  },
  {
    operationId: 'getAdminOverview',
    method: 'get',
    path: '/v1/admin/overview',
    tag: 'Admin',
    summary: 'People, requests by status and the needs-attention queue (owner, operator)',
    description: 'Counts only. Recorded (`admin.overview.viewed`).',
    auth: false,
    admin: 'active',
    roles: ['owner', 'operator'],
    responses: {
      200: {
        description: 'The overview',
        schema: AdminOverview,
        example: {
          generatedAt: T0,
          people: { total: 12, active: 11, deleting: 1, withInbox: 9 },
          requests: { drafted: 4, sent: 6, replied_deleted: 2 },
          attention: { pastDueNoReply: 1, replyNeedsOutcome: 2, approvedNotSent: 0, bounced: 1, inboxErrors: 0, failedScans: 0, contactsToReview: 3 },
        },
      },
    },
  },
  {
    operationId: 'getAdminOperations',
    method: 'get',
    path: '/v1/admin/operations',
    tag: 'Admin',
    summary: 'Scans, inboxes and background jobs (owner, operator)',
    description: 'Counts and times only. Recorded (`admin.operations.viewed`).',
    auth: false,
    admin: 'active',
    roles: ['owner', 'operator'],
    responses: {
      200: {
        description: 'Operations',
        schema: AdminOperations,
        example: {
          generatedAt: T0,
          scans: { done: 8, failed: 1 },
          inboxes: { connected: 9, disconnected: 2 },
          jobs: [{ task: 'purge_sessions', lastRunAt: T0, dryRun: false, counts: { deleted: 3 } }],
          registryRefreshedAt: T0,
          contacts: { demandRefreshedAt: T0, domainsQueued: 14, discoveryEnabled: false, lastDiscoveryAt: null, awaitingReview: 3 },
        },
      },
    },
  },
  {
    operationId: 'getContactDemand',
    method: 'get',
    path: '/v1/admin/contacts/demand',
    tag: 'Admin',
    summary: 'The most wanted companies with no verified contact (owner, operator)',
    description:
      'Domains and counts only, never a person (ADR 0013). A domain held by fewer than 5 people is not named and its count is not shown; only how many such domains there are. Refreshed daily. Recorded (`admin.contacts.demand_viewed`).',
    auth: false,
    admin: 'active',
    roles: ['owner', 'operator'],
    responses: { 200: { description: 'The demand queue', schema: AdminContactDemand, example: { refreshedAt: T0, domains: [{ domain: 'example.com', holders: 7 }], fewerThanFive: 12 } } },
  },
  {
    operationId: 'listFoundContacts',
    method: 'get',
    path: '/v1/admin/contacts/found',
    tag: 'Admin',
    summary: 'Contacts discovery found, waiting for review (owner, operator)',
    description:
      'Each with the page it came from and the passage it was in. A found contact is never used for sending until a review verifies it. No count of people is shown. Recorded (`admin.contacts.review_viewed`).',
    auth: false,
    admin: 'active',
    roles: ['owner', 'operator'],
    responses: {
      200: {
        description: 'Found contacts, newest first',
        schema: AdminFoundContacts,
        example: {
          contacts: [
            {
              id: exId('companyContact'),
              company: { id: exId('company'), name: 'Sample Shop', domain: 'example.com' },
              channel: 'email',
              value: 'grievance@example.com',
              sourceUrl: 'https://example.com/privacy-policy',
              snippet: 'Grievance Officer: write to grievance@example.com within 30 days.',
              status: 'auto_found',
              foundBy: 'discovery',
              foundAt: T0,
            },
          ],
        },
      },
    },
  },
  {
    operationId: 'listAdmins',
    method: 'get',
    path: '/v1/admin/admins',
    tag: 'Admin',
    summary: 'Everyone who may use the admin app (owner)',
    auth: false,
    admin: 'owner',
    responses: { 200: { description: 'The staff list', schema: AdminList, example: { admins: [ADMIN_EXAMPLE] } } },
  },
  {
    operationId: 'addAdmin',
    method: 'post',
    path: '/v1/admin/admins',
    tag: 'Admin',
    summary: 'Add a staff member (owner)',
    description: 'They sign in with the Google account at this address. The first sign-in ties that Google account to them, and they set up an authenticator app then.',
    auth: false,
    admin: 'owner',
    body: AddAdminBody,
    bodyExample: { email: 'operator@example.com', role: 'operator' },
    responses: {
      201: { description: 'Added', schema: AdminResponse, example: { admin: { ...ADMIN_EXAMPLE, email: 'operator@example.com', name: null, role: 'operator', secondFactor: 'not_set_up', lastSignInAt: null } } },
      409: { description: 'Already on the list', problems: [prob('admin_exists', 'Already an admin', 'This address is already on the admin list.')] },
    },
  },
  {
    operationId: 'updateAdmin',
    method: 'patch',
    path: '/v1/admin/admins/:id',
    tag: 'Admin',
    summary: 'Change a staff member’s role or access (owner)',
    description: 'Change the role, disable or enable, or clear the authenticator (a lost phone). Disabling and clearing end their sessions at once. Nobody can change their own access here.',
    auth: false,
    admin: 'owner',
    params: AdminParams,
    body: UpdateAdminBody,
    bodyExample: { role: 'support' },
    responses: {
      200: { description: 'Changed', schema: AdminResponse, example: { admin: { ...ADMIN_EXAMPLE, role: 'support' } } },
      404: { description: 'No such staff member', problems: [NOT_FOUND] },
      409: { description: 'Your own access', problems: [prob('cannot_change_self', 'You cannot change your own access', 'Ask another owner to make this change.')] },
    },
  },
];

