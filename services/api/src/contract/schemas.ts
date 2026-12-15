import { z } from 'zod';
import { ID_PREFIXES, ULID_PATTERN, type IdKind } from '../common/ids.js';
import { ADMIN_ROLES, ADMIN_STATUSES } from '../db/schema/admin.js';
import { ACTOR_TYPES, COMPANY_CATEGORIES, FOLLOWUP_STATUSES, INBOX_STATUSES, REPLY_SENDER_MATCHES, REQUEST_CHANNELS, REQUEST_EVENT_TYPES, REQUEST_STATUSES, SCAN_STATUSES, USER_COMPANY_STATUSES } from '../db/schema/enums.js';
import { OUTCOME_VALUES } from '../modules/requests/outcomes.js';

/**
 * The API contract's schemas (backend brief rule 2: schema-first). Request schemas here are the ones the
 * controllers validate with; response schemas describe what the services return and are checked against real
 * responses by the contract tests. The OpenAPI document is generated from these, so a change here is a change to
 * the contract, and CI fails until `pnpm --filter @erase/api openapi:generate` is run.
 *
 * Nothing here is personal data. Examples elsewhere use fictional companies and example.com only.
 */

/** Schemas shared across operations. Each becomes `#/components/schemas/<id>` in the OpenAPI document. */
export const registry = z.registry<{ id: string }>();

function component<T extends z.ZodType>(id: string, schema: T): T {
  registry.add(schema, { id });
  return schema;
}

// ---------- primitives ----------

/** A prefixed ULID, for example `req_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA`. */
export const idOf = (kind: IdKind) =>
  z
    .string()
    .regex(new RegExp(`^${ID_PREFIXES[kind]}_${ULID_PATTERN}$`))
    .describe(`Prefixed ULID (\`${ID_PREFIXES[kind]}_\` followed by 26 characters)`);

export const isoDateTime = z.iso.datetime().describe('UTC timestamp, ISO 8601');
export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe('Calendar date, YYYY-MM-DD');
export const draftHash = z.string().regex(/^[0-9a-f]{64}$/).describe('sha256 (hex) of the recipient, subject and body of a draft, exactly as shown');
export const idempotencyKey = z
  .string()
  .regex(/^[A-Za-z0-9._:-]{8,128}$/)
  .describe('A client-chosen key, 8 to 128 characters (letters, digits and . _ : -). Reuse the same key to retry the same send.');

export const SIGNALS = ['welcome', 'receipt', 'verify', 'transactional', 'list_unsubscribe', 'newsletter'] as const;
export const SAFETY_FINDINGS = ['aadhaar', 'pan', 'passport', 'voter_id', 'gstin', 'card', 'open_placeholder'] as const;

/** Reasons a request cannot move forward. Returned as `blockers` on a request and as the `code` of a refusal. */
export const BLOCKER_CODES = [
  'company_excluded',
  'must_keep',
  'kept',
  'no_contact',
  'contact_bounced',
  'contact_changed',
  'contact_unreviewed',
  'contact_stale',
  'use_form',
  'draft_integrity',
  'draft_unsafe',
  'send_disabled',
  'real_send_blocked',
  'send_permission_missing',
] as const;

// ---------- errors (RFC 9457 problem details) ----------

/** Every stable `code` the API can return in a problem response. */
export const PROBLEM_CODES = [
  // 400
  'validation_failed',
  'malformed_request',
  'idempotency_key_required',
  'idempotency_key_invalid',
  // 401, 403, 404
  'unauthorized',
  'forbidden',
  'deletion_pending',
  'not_found',
  // 409
  'undo_window_closed',
  'not_pending_deletion',
  'inbox_limit',
  'inbox_not_connected',
  'send_permission_missing',
  'already_sent',
  'approval_required',
  'draft_changed',
  'fictional_company',
  'invalid_transition',
  'not_a_form_request',
  'followup_not_due',
  'followup_limit_reached',
  'request_not_closable',
  'request_not_editable',
  'send_in_progress',
  'company_excluded',
  'must_keep',
  'kept',
  'no_contact',
  'contact_bounced',
  'contact_changed',
  'contact_unreviewed',
  'contact_stale',
  'use_form',
  'draft_integrity',
  'not_sent',
  // 422
  'draft_unsafe',
  'idempotency_key_reuse',
  // 429
  'rate_limited',
  'daily_cap_reached',
  // 5xx
  'internal_error',
  'send_failed',
  'send_outcome_unknown',
  'auth_not_configured',
  'encryption_not_configured',
  'send_disabled',
  'real_send_blocked',
  'not_ready',
  // admin (roadmap 3.1, 3.8)
  'ip_not_allowed',
  'second_factor_required',
  'totp_invalid',
  'totp_locked',
  'totp_already_enrolled',
  'totp_not_enrolled',
  'admin_exists',
  'cannot_change_self',
  'admin_not_configured',
  'export_too_large',
] as const;
export type ProblemCode = (typeof PROBLEM_CODES)[number];

export const Problem = component(
  'Problem',
  z
    .object({
      type: z.string().describe('`urn:erase:problem:<code>`'),
      title: z.string(),
      status: z.number().int(),
      code: z.enum(PROBLEM_CODES).describe('A stable machine-readable code. Branch on this, not on `title` or `detail`.'),
      detail: z.string().optional().describe('A sentence a person can act on. Never contains draft text, addresses or tokens.'),
      instance: z.string().optional().describe('The request path, without the query string'),
      requestId: z.string().optional().describe('The `x-request-id` of this call, for support'),
    })
    .catchall(z.unknown())
    .describe(
      'RFC 9457 problem details. Some codes add fields: `use_form` adds `formUrl` and `selfServeUrl` (see ProblemUseForm), `draft_unsafe` adds `findings` (ProblemDraftUnsafe), `validation_failed` adds `errors` (ProblemValidation).',
    ),
);

export const ProblemUseForm = component(
  'ProblemUseForm',
  Problem.extend({
    code: z.literal('use_form'),
    formUrl: z.url().describe('The company’s web form. Copy the draft and submit it there.'),
    selfServeUrl: z.url().optional().describe('The company’s own account-deletion page, if the catalog has one'),
  }),
);

export const ProblemDraftUnsafe = component(
  'ProblemDraftUnsafe',
  Problem.extend({
    code: z.literal('draft_unsafe'),
    findings: z.array(z.enum(SAFETY_FINDINGS)).describe('Kinds of problem found, never the text itself'),
  }),
);

export const ProblemValidation = component(
  'ProblemValidation',
  Problem.extend({
    code: z.literal('validation_failed'),
    errors: z.array(z.object({ path: z.string(), message: z.string() })).describe('Where and which rule failed. Submitted values are never echoed.'),
  }),
);

// ---------- account and inboxes ----------

export const Me = component(
  'Me',
  z.object({
    id: idOf('user'),
    email: z.string().describe('The sign-in address'),
    name: z.string(),
    csrfToken: z.string().describe('Send this in the `x-csrf-token` header on every POST, PUT, PATCH and DELETE'),
  }),
);

export const Inbox = component(
  'Inbox',
  z.object({
    id: idOf('inbox'),
    email: z.string().describe('The connected Gmail address'),
    status: z.enum(INBOX_STATUSES),
    connectedAt: isoDateTime,
    lastScanAt: isoDateTime.nullable(),
    autoResyncHours: z.union([z.literal(0), z.literal(6), z.literal(12), z.literal(24)]).describe('Rescan this often, in hours; 0 is off. The default is 24.'),
    autoResyncNoticePending: z.boolean().describe('The one-time notice about automatic rescans has not been seen yet'),
  }),
);
export const AutoResyncBody = component('AutoResyncBody', z.object({ hours: z.union([z.literal(0), z.literal(6), z.literal(12), z.literal(24)]) }));
export const InboxResponse = component('InboxResponse', z.object({ inbox: Inbox }));
export const ScanLimits = component(
  'ScanLimits',
  z.object({
    maxMessages: z.number().int().describe('A scan stops after this many matching messages'),
    windowYears: z.number().int().nullable().describe('Years of mail a scan reads, counted back from the scan; null reads the whole mailbox'),
  }),
);
export const InboxList = component('InboxList', z.object({ inboxes: z.array(Inbox) }));

export const ConnectStart = component(
  'ConnectStart',
  z.object({ authorizationUrl: z.url().describe('Send the browser here. It is Google’s consent screen for Gmail read and send access.') }),
);

export const InboxDisconnected = component(
  'InboxDisconnected',
  z.object({
    status: z.literal('disconnected'),
    revokedAtGoogle: z.boolean().describe('False when Google could not be reached: the inbox is still disconnected here, so no further calls are made'),
  }),
);

export const Scan = component(
  'Scan',
  z.object({
    id: idOf('scan'),
    inboxId: idOf('inbox'),
    status: z.enum(SCAN_STATUSES),
    progressPct: z.number().int().min(0).max(100),
    foundCount: z.number().int().min(0).describe('Companies shown to the user, not counting hidden or "not mine" ones'),
    startedAt: isoDateTime.nullable(),
    finishedAt: isoDateTime.nullable(),
    errorCode: z.string().nullable().describe('For a failed scan, for example `gmail_quota`, `gmail_auth`, `inbox_disconnected`'),
  }),
);
export const ScanResponse = component('ScanResponse', z.object({ scan: Scan }));

const ExportText = z
  .object({
    approved: z.boolean().describe('True for the exact text the person approved. False for the latest draft when none was approved.'),
    to: z.string(),
    subject: z.string(),
    body: z.string(),
  })
  .nullable();

export const DataExport = component(
  'DataExport',
  z
    .object({
      format: z.literal('erase-me-data'),
      version: z.literal(1),
      generatedAt: isoDateTime,
      about: z.string().describe('What the file holds and what it does not, in plain words.'),
      companies: z.array(
        z.object({
          name: z.string(),
          domains: z.array(z.string()),
          category: z.enum(COMPANY_CATEGORIES),
          firstSeen: isoDateTime,
          lastSeen: isoDateTime,
          signals: z.array(z.string()).describe('The kinds of mail seen from this company, from headers only.'),
          status: z.enum(USER_COMPANY_STATUSES),
          keptAt: isoDateTime.nullable().describe('When the person chose to keep this company, if they did.'),
        }),
      ),
      requests: z.array(
        z.object({
          company: z.string(),
          channel: z.enum(REQUEST_CHANNELS),
          status: z.enum(REQUEST_STATUSES),
          createdAt: isoDateTime,
          sentAt: isoDateTime.nullable(),
          followupDueAt: isoDateTime.nullable(),
          outcome: z.enum(OUTCOME_VALUES).nullable().describe('What the person reported. Never inferred.'),
          text: ExportText,
          followups: z.array(z.object({ number: z.number().int().min(1), status: z.enum(FOLLOWUP_STATUSES), sentAt: isoDateTime.nullable(), text: ExportText })),
          replies: z
            .object({ count: z.number().int().min(0), automaticCount: z.number().int().min(0), firstAt: isoDateTime.nullable() })
            .describe('Counts and a time, found from message headers. Erase.me does not keep what a reply says.'),
          history: z.array(z.object({ at: isoDateTime, event: z.enum(REQUEST_EVENT_TYPES), by: z.enum(ACTOR_TYPES), outcome: z.enum(OUTCOME_VALUES).optional() })),
        }),
      ),
    })
    .describe('Download my data (F15): the companies list and request history Erase.me holds about the person. No ids, tokens, hashes or reply content.'),
);

export const AccountDeletion = component(
  'AccountDeletion',
  z.object({
    status: z
      .enum(['active', 'deleting', 'deleted'])
      .describe('`deleting`: asked for, and can be undone until `deleteAfter`. `deleted`: the personal data has been removed. `active`: no deletion is pending.'),
    requestedAt: isoDateTime.nullable(),
    deleteAfter: isoDateTime.nullable().describe('When the personal data is deleted if it is not undone. Until then the person can undo it.'),
    canUndo: z.boolean(),
    paused: z.boolean().describe('True while deletion is pending: reply checks, follow-ups and sending are stopped for this person.'),
    googleAccess: z
      .object({
        notRevoked: z.number().int().min(0).describe('How many inboxes Google did not confirm removing access for. A count only.'),
        message: z.string().nullable().describe('Set when `notRevoked` is above zero: tells the person to remove Erase.me in their Google account settings.'),
      })
      .describe('Erase.me asks Google to remove its access to each inbox when deletion is asked for.'),
    gmailCopies: z.string().describe('Always says that the copies of sent requests in the person’s own Gmail are not touched.'),
    notice: z.string(),
  }),
);

// ---------- companies ----------

export const CompanyItem = component(
  'CompanyItem',
  z.object({
    id: idOf('userCompany').describe('The detected-company id. Use it for keep and for creating a request.'),
    company: z.string().describe('Display name, from the catalog or cleaned from the sender domain'),
    domain: z.string(),
    firstSeen: isoDate,
    lastSeen: isoDate,
    signals: z.array(z.enum(SIGNALS)).describe('The header signals this result is based on'),
    confidence: z.enum(['high', 'low']).describe('`high` means the company likely holds data about the user; `low` means it may. Never certainty.'),
    mustKeep: z.boolean().describe('Needed to keep an account working (for example the account provider). No deletion request is offered.'),
    mayKeepRecords: z
      .boolean()
      .describe('The company may have to keep some records by law (for example lenders and brokers). A request is still offered, with a paragraph that asks which records are kept and why. Never true with `mustKeep`.'),
    category: z.enum(COMPANY_CATEGORIES),
    selfServeUrl: z.url().nullable().describe('The company’s own account-deletion page, shown before a request by email. Never set for a must-keep company.'),
    kept: z.boolean().describe('The user chose "keep": no request is offered, and a drafted or approved one is refused at approve and send until cleared'),
    activity: z
      .enum(['looks_in_use', 'looks_unused'])
      .nullable()
      .describe('A hint from message dates: a receipt or similar lately, or nothing for a long time. Null when neither. A hint, never a decision.'),
    openRequest: z.object({ id: idOf('request'), status: z.enum(REQUEST_STATUSES) }).nullable().describe('The request that is not yet closed or bounced, if any'),
    newSinceLastScan: z.boolean().describe('First found in the latest finished scan of its inbox, and that was not the first scan'),
    contact: z
      .object({
        channel: z.enum(['email', 'web_form']),
        email: z.string().nullable(),
        formUrl: z.url().nullable(),
        sourceUrl: z.url().describe('The company’s own page the contact came from'),
        foundOn: isoDate,
        reviewed: z.boolean().describe('A person has checked it. One that is not can be drafted but never approved or sent'),
        dueForCheck: z.boolean().describe('180 days or older'),
      })
      .nullable()
      .describe('The grievance contact, or null: no contact yet'),
  }),
);
export const ExcludedCompany = component(
  'ExcludedCompany',
  z.object({
    id: idOf('userCompany'),
    company: z.string(),
    domain: z.string(),
    markedAt: z.iso.datetime().describe('When the user marked it "not mine"'),
  }),
);
export const CompanyList = component(
  'CompanyList',
  z.object({ companies: z.array(CompanyItem), excluded: z.array(ExcludedCompany).describe('Companies the user marked "not mine", most recent first, so the choice can be undone') }),
);
export const ExcludedCompanyResponse = component('ExcludedCompanyResponse', z.object({ company: ExcludedCompany }));
export const CompanyResponse = component('CompanyResponse', z.object({ company: CompanyItem }));

// ---------- requests ----------

export const DraftOutcome = component(
  'DraftOutcome',
  z.object({
    userCompanyId: idOf('userCompany'),
    outcome: z
      .enum(['created', 'existing', 'use_form', 'kept', 'blocked'])
      .describe(
        '`created` and `existing`: an email request. `use_form`: the company takes requests through a web form, so the request holds a draft to copy and `formUrl` says where to paste it. `kept`: the user chose to keep this company, so no request is made. `blocked`: see `reason`.',
      ),
    requestId: idOf('request').optional(),
    reason: z.enum([...BLOCKER_CODES, 'not_found']).optional().describe('Why a request was not made, when `outcome` is `blocked`'),
    message: z.string().optional().describe('A sentence for the person: why it was blocked, kept or needs the form. Makes no promise about deletion.'),
    formUrl: z.url().optional(),
    selfServeUrl: z.url().optional().describe('The company’s own account-deletion page, when it has one'),
  }),
);
export const CreateDraftsResponse = component('CreateDraftsResponse', z.object({ results: z.array(DraftOutcome) }));

export const RequestListItem = component(
  'RequestListItem',
  z.object({
    id: idOf('request'),
    status: z.enum(REQUEST_STATUSES),
    company: z.object({ name: z.string(), mustKeep: z.boolean() }),
    contactFound: z.boolean().describe('The company has a grievance contact on file'),
    possibleReply: z.boolean().describe('Web form only: a message from the company domain waits for the person to confirm it'),
    reminderDue: z.boolean().describe('Web form only: 30 days since submitting with no confirmed reply'),
    channel: z.enum(REQUEST_CHANNELS).describe('`email`: sent from the person’s Gmail. `web_form`: the person pasted it into the company’s web form.'),
    outcome: z.enum(OUTCOME_VALUES).nullable().describe('What the person reported (never inferred). `no_answer_yet` while waiting. Null before the request is sent.'),
    createdAt: isoDateTime,
    updatedAt: isoDateTime,
    sentAt: isoDateTime.nullable(),
    dueAt: isoDateTime.nullable(),
    replies: z
      .object({
        count: z.number().int().min(0).describe('Replies from a person found on the sent thread'),
        automaticCount: z.number().int().min(0).describe('Automatic replies. They do not change the status or stop the follow-up clock.'),
      })
      .describe('Counts from message headers only.'),
    followup: z
      .object({
        state: z.enum(['none', 'not_due', 'due', 'drafted', 'approved', 'sent', 'submitted']).describe('The same as `followup.state` on the request view.'),
        canCreate: z.boolean().describe('True when "Follow up?" can be offered'),
      })
      .describe('Where the follow-up stands, so a list does not need a call per request.'),
  }),
);
export const RequestList = component('RequestList', z.object({ requests: z.array(RequestListItem) }));

export const RequestView = component(
  'RequestView',
  z.object({
    request: z.object({
      id: idOf('request'),
      status: z.enum(REQUEST_STATUSES),
      channel: z.enum(REQUEST_CHANNELS),
      createdAt: isoDateTime,
      updatedAt: isoDateTime,
      sentAt: isoDateTime.nullable(),
      dueAt: isoDateTime.nullable(),
    }),
    company: z.object({
      id: idOf('company'),
      name: z.string(),
      mustKeep: z.boolean(),
      mayKeepRecords: z.boolean().describe('The draft carries the "may have to keep records" paragraph'),
      kept: z.boolean(),
      selfServeUrl: z.url().nullable(),
    }),
    contact: z
      .object({ channel: z.enum(['email', 'web_form']), formUrl: z.url().nullable(), sourceUrl: z.url().nullable(), foundOn: isoDate.nullable(), reviewed: z.boolean(), dueForCheck: z.boolean() })
      .describe('How the company takes requests. For `web_form` the draft is for copy and paste and cannot be sent by email.'),
    useForm: z.boolean(),
    draft: z.object({
      version: z.number().int().min(1),
      to: z.string().describe('The verified grievance address, or the form URL for a web-form company. Fixed: it cannot be edited.'),
      subject: z.string(),
      body: z.string(),
      hash: draftHash,
      createdBy: z.enum(['template', 'ai', 'user']),
      createdAt: isoDateTime,
    }),
    approved: z.boolean().describe('True when the user has approved exactly this version of the draft'),
    events: z.array(
      z.object({
        type: z.enum(REQUEST_EVENT_TYPES),
        actor: z.enum(['user', 'system', 'admin']),
        at: isoDateTime,
        payload: z.record(z.string(), z.unknown()).describe('Codes and counts only: never draft text or addresses'),
      }),
    ),
    canSend: z.boolean(),
    sendMode: z
      .enum(['real', 'test', 'unavailable'])
      .describe('What a send of this request would be for this account: `real` (an email from the person’s own Gmail), `test` (a labelled test send, nothing leaves the machine) or `unavailable`. Real needs the account on the owner’s allowlist (ADR 0020).'),
    blockers: z
      .array(
        z.object({
          code: z.enum(BLOCKER_CODES),
          message: z.string(),
          findings: z.array(z.enum(SAFETY_FINDINGS)).optional(),
          formUrl: z.url().optional(),
        }),
      )
      .describe('Everything stopping this draft from being approved or sent right now'),
    replies: z
      .object({
        count: z.number().int().min(0).describe('Replies from a person that were found on the sent thread'),
        automaticCount: z.number().int().min(0).describe('Automatic replies (out of office and similar). They do not change the status or stop the follow-up clock.'),
        firstAt: isoDateTime.nullable(),
        lastAt: isoDateTime.nullable(),
        senderMatch: z.enum(REPLY_SENDER_MATCHES).nullable().describe('Whether the first reply from a person came from the company’s own domain. Null until there is one.'),
      })
      .describe('Found from message headers only. Erase.me never reads or stores what a reply says; open it in Gmail.'),
    outcome: z
      .object({
        value: z.enum(OUTCOME_VALUES),
        setByUser: z.boolean().describe('True when the person reported it. Always shown as "Reported by you", never as a verified fact.'),
        at: isoDateTime.nullable(),
      })
      .nullable()
      .describe('What the person reports the company answered. Never inferred from a reply. `no_answer_yet` while waiting. Null before the request is sent, and after it bounced.'),
    possibleReply: z.object({ receivedAt: isoDateTime, senderDomain: z.string().nullable() }).nullable().describe('Web form only: a message from the company domain waiting for the person to confirm, from headers'),
    reminderDue: z.boolean().describe('Web form only: 30 days since submitting with no confirmed reply'),
    canSetOutcome: z.boolean().describe('True once the request is sent'),
    canMarkSubmitted: z.boolean().describe('True for a web-form request whose draft is ready: the person can say they pasted it into the form'),
    followup: z
      .object({
        state: z
          .enum(['none', 'not_due', 'due', 'drafted', 'approved', 'sent', 'submitted'])
          .describe('`none`: no follow-up applies (not sent, a reply arrived, an outcome was reported, or follow-ups are off). `not_due`: waiting. `due`: "Follow up?" can be offered. Then `drafted`, `approved`, and `sent` (email) or `submitted` (web form, copied by the person).'),
        dueAt: isoDateTime.nullable().describe('When a follow-up becomes due. Null when none can be.'),
        remaining: z.number().int().min(0).describe('How many more follow-ups this request may have'),
        sequence: z.number().int().min(1).nullable(),
        sentAt: isoDateTime.nullable().describe('When it was sent, or when the person said they pasted it into the form'),
        draft: z
          .object({ version: z.number().int().min(1), to: z.string(), subject: z.string(), body: z.string(), hash: draftHash, createdBy: z.enum(['template', 'ai', 'user']), createdAt: isoDateTime })
          .nullable()
          .describe('The follow-up the person reviews and approves. The recipient is fixed: the same place as the first message.'),
        approved: z.boolean().describe('True when the person approved exactly this version of the follow-up'),
        canCreate: z.boolean().describe('True when "Follow up?" can be offered'),
        canSend: z.boolean().describe('True for an approved email follow-up that nothing blocks'),
        canMarkSubmitted: z.boolean().describe('True for a web-form follow-up that is ready: copy it into the form, then say so. Nothing is sent.'),
        blockers: z
          .array(z.object({ code: z.enum(BLOCKER_CODES), message: z.string(), findings: z.array(z.enum(SAFETY_FINDINGS)).optional(), formUrl: z.url().optional() }))
          .describe('Everything stopping this follow-up right now'),
      })
      .describe('The follow-up to a request that has had no reply by the follow-up day. One per request. An automatic reply does not stop the clock; a reply from a person or a reported outcome ends the wait.'),
  }),
);

export const FollowupSendResponse = component(
  'FollowupSendResponse',
  z.object({
    followup: z.object({ sequence: z.number().int().min(1), status: z.literal('sent'), sentAt: isoDateTime }),
    delivery: z.enum(['fake', 'real']).describe('`fake` in development and test: nothing left the machine'),
    notice: z.string().optional().describe('Present when nothing really left the machine'),
  }),
);

export const SendResponse = component(
  'SendResponse',
  z.object({
    request: z.object({ id: idOf('request'), status: z.literal('sent'), sentAt: isoDateTime, dueAt: isoDateTime }),
    delivery: z.enum(['fake', 'real']).describe('`fake` in development and test: nothing left the machine'),
    notice: z.string().optional().describe('Present when nothing really left the machine'),
  }),
);

// ---------- request bodies, parameters and headers (the controllers validate with these) ----------

export const CreateDraftsBody = z.object({ userCompanyIds: z.array(idOf('userCompany')).min(1).max(10) }).strict();
export const EditDraftBody = z
  .object({
    baseHash: draftHash.describe('The hash of the version being edited. If it is no longer the latest the edit is refused (409 `draft_changed`).'),
    subject: z.string().min(1).max(200).regex(/^[^\r\n]+$/, 'must be one line'),
    body: z.string().min(1).max(20_000),
  })
  .strict();
export const ApproveBody = z.object({ draftHash: draftHash.describe('The hash of the version the user was shown') }).strict();
export const OutcomeBody = z
  .object({ outcome: z.enum(OUTCOME_VALUES).describe('What the company answered, as the person reports it. `no_answer_yet` takes it back.') })
  .strict();
export const PossibleReplyBody = component('PossibleReplyBody', z.object({ isReply: z.boolean() }));
export const SubmittedBody = z
  .object({ draftHash: draftHash.describe('The hash of the version the person copied into the form. If it is no longer the latest the call is refused (409 `draft_changed`).') })
  .strict();

export const RequestParams = z.object({ id: idOf('request') });
export const InboxParams = z.object({ id: idOf('inbox') });
export const CompanyParams = z.object({ id: idOf('userCompany') });
export const SendHeaders = z.object({ 'idempotency-key': idempotencyKey });
export const CallbackQuery = z.object({
  code: z.string().max(2048).optional(),
  state: z.string().max(256).optional(),
  error: z.string().max(256).optional(),
});

// ---------- admin (roadmap 3.1, 3.8) ----------

export const AdminRoleEnum = z.enum(ADMIN_ROLES).describe('`owner`: everything. `operator`: requests, companies, users masked. `support`: tickets and masked user lookup.');

export const AdminMe = component(
  'AdminMe',
  z.object({
    id: idOf('adminUser'),
    email: z.string().describe('The staff member’s own sign-in address'),
    name: z.string().nullable(),
    role: AdminRoleEnum,
    stage: z.enum(['pending_2fa', 'active']).describe('`pending_2fa` until the code from the authenticator app is accepted. Only the second-factor routes work then.'),
    secondFactor: z.enum(['set_up', 'not_set_up']).describe('`not_set_up`: call the enrol route first'),
    expiresAt: isoDateTime.describe('The session ends then, whatever happens. It is never extended.'),
    csrfToken: z.string().describe('Send this in the `x-csrf-token` header on every admin POST, PATCH and DELETE'),
  }),
);

export const TotpEnrollment = component(
  'TotpEnrollment',
  z.object({
    secret: z.string().regex(/^[A-Z2-7]+$/).describe('Base32. Shown once, for typing into the app by hand'),
    otpauthUri: z.string().startsWith('otpauth://totp/').describe('Show this as a QR code'),
  }),
);

export const TotpVerifyBody = z.object({ code: z.string().regex(/^\d{6}$/).describe('The six digits the authenticator app shows now') }).strict();

export const AdminSignedIn = component('AdminSignedIn', z.object({ stage: z.literal('active'), expiresAt: isoDateTime }));

export const AdminView = component(
  'AdminView',
  z.object({
    id: idOf('adminUser'),
    email: z.string(),
    name: z.string().nullable().describe('From Google at the first sign-in; null before it'),
    role: AdminRoleEnum,
    status: z.enum(ADMIN_STATUSES),
    secondFactor: z.enum(['set_up', 'not_set_up']),
    lastSignInAt: isoDateTime.nullable(),
    createdAt: isoDateTime,
  }),
);
export const AdminList = component('AdminList', z.object({ admins: z.array(AdminView) }));
export const AdminResponse = component('AdminResponse', z.object({ admin: AdminView }));

export const AddAdminBody = z
  .object({ email: z.email().max(254).transform((v) => v.toLowerCase()).describe('Their Google account address'), role: AdminRoleEnum })
  .strict();
export const UpdateAdminBody = z
  .object({
    role: AdminRoleEnum.optional(),
    status: z.enum(ADMIN_STATUSES).optional().describe('`disabled` ends their sessions at once and stops them signing in'),
    resetSecondFactor: z.literal(true).optional().describe('Clears their authenticator (a lost phone) and ends their sessions. They set it up again at the next sign-in.'),
  })
  .strict()
  .refine((b) => b.role !== undefined || b.status !== undefined || b.resetSecondFactor !== undefined, { message: 'Nothing to change' });
export const AdminParams = z.object({ id: idOf('adminUser') });

export const AuditEntry = component(
  'AuditEntry',
  z.object({
    id: idOf('audit'),
    at: isoDateTime,
    actorType: z.enum(['user', 'system', 'admin']),
    actorId: z.string().nullable(),
    role: z.string().nullable().describe('The admin’s role at the time. Admin entries only'),
    action: z.string().describe('For example `admin.sign_in`, `request.sent`, `admin.audit.viewed`'),
    targetType: z.string().nullable(),
    targetId: z.string().nullable(),
    reason: z.string().nullable(),
    ip: z.string().nullable().describe('The admin’s address. Admin entries only; never a user’s'),
    requestId: z.string().nullable(),
  }),
);
export const AuditPage = component(
  'AuditPage',
  z.object({
    entries: z.array(AuditEntry),
    nextBefore: idOf('audit').nullable().describe('Pass as `before` for the next, older page. Null on the last page'),
  }),
);
const METRICS_DAY_MS = 24 * 60 * 60 * 1000;
export const MetricsQueryParams = z
  .object({
    from: isoDate.optional().describe('First day to count (UTC). Defaults to 29 days before `to`, so the report covers 30 days'),
    to: isoDate.optional().describe('Last day to count (UTC). Defaults to today'),
  })
  .strict()
  .refine((q) => !q.from || !q.to || q.from <= q.to, { message: '`from` must be on or before `to`', path: ['from'] })
  .refine((q) => !q.from || !q.to || (Date.parse(q.to) - Date.parse(q.from)) / METRICS_DAY_MS < 366, { message: 'A report covers at most 366 days', path: ['from'] });

const share = z.number().min(0).max(1).nullable().describe('Between 0 and 1. Null when there is nothing to count yet');
export const MetricsReport = component(
  'MetricsReport',
  z
    .object({
      from: isoDate,
      to: isoDate.describe('Inclusive'),
      generatedAt: isoDateTime,
      activation: z
        .object({ signedUp: z.number().int(), connectedGmail: z.number().int(), share })
        .describe('People who signed up in the range, and how many of them have connected a Gmail. Target 60% or more'),
      timeToFirstRequest: z
        .object({ people: z.number().int(), medianMinutes: z.number().nullable() })
        .describe('People whose first request was sent in the range: the median time from their first inbox connection to that send. Target 15 minutes or less'),
      requestsPerUser: z
        .object({ requestsSent: z.number().int(), people: z.number().int(), average: z.number().nullable() })
        .describe('Requests sent in the range, per person who sent at least one. Target 3 or more'),
      replyRate: z
        .object({ requests: z.number().int(), replied: z.number().int(), share })
        .describe('Requests sent in the range whose 30 days are over (bounced ones left out), and how many had a reply from a person, not an automatic one, within 30 days. Tracked, no target'),
      reportedErasureRate: z
        .object({ reported: z.number().int(), confirmedErased: z.number().int(), share })
        .describe('Requests sent in the range with an outcome the person reported, and how many of those say the company confirmed erasure. Tracked, no target'),
      approvalBeforeSend: z
        .object({ requestsSent: z.number().int(), approvedFirst: z.number().int(), share })
        .describe('Requests sent in the range with the person’s approval of that exact text recorded before the send. Must be 100%'),
      draftEditRate: z
        .object({ requestsSent: z.number().int(), edited: z.number().int(), share })
        .describe('Requests sent in the range that the person edited before sending. Tracked'),
      sentByFakeSender: z.number().int().describe('Requests counted above that went through the fake sender (development or test), not Gmail'),
    })
    .describe('The success measures of PRD section 10. Counts only: no person, company, address or text.'),
);

export const AuditQueryParams = z
  .object({
    limit: z.coerce.number().int().min(1).max(200).default(50),
    before: idOf('audit').optional(),
    actorType: z.enum(['user', 'system', 'admin']).optional(),
    actorId: z.string().max(64).optional(),
    action: z.string().max(100).optional(),
    targetType: z.string().max(64).optional(),
    targetId: z.string().max(64).optional(),
  })
  .strict();

/** The longest range one export may cover, in days. */
export const AUDIT_EXPORT_MAX_DAYS = 366;
const DAY_MS = 24 * 60 * 60 * 1000;
export const AuditExportParams = z
  .object({
    from: isoDate.optional().describe('First day to include (UTC). Defaults to 29 days before `to`, so the export covers 30 days'),
    to: isoDate.optional().describe('Last day to include (UTC). Defaults to today'),
    actorType: z.enum(['user', 'system', 'admin']).optional(),
    actorId: z.string().max(64).optional(),
    action: z.string().max(100).optional(),
    targetType: z.string().max(64).optional(),
    targetId: z.string().max(64).optional(),
  })
  .strict()
  .refine((q) => !q.from || !q.to || q.from <= q.to, { message: '`from` must be on or before `to`', path: ['from'] })
  .refine((q) => !q.from || !q.to || (Date.parse(q.to) - Date.parse(q.from)) / DAY_MS < AUDIT_EXPORT_MAX_DAYS, {
    message: `An export covers at most ${AUDIT_EXPORT_MAX_DAYS} days`,
    path: ['from'],
  });

// ---------- admin: users, requests, overview, operations, contacts (ROADMAP 3.2, 3.5, 3A.1, 3A.2) ----------

const maskedEmail = z.string().describe('Masked, like `n***@g***.com`, unless `masked` is false');
const countsBy = z.record(z.string(), z.number().int().min(0));

export const AdminUserLookupParams = z
  .object({ email: z.email().max(254).describe('The exact sign-in or inbox address. It is not written to the audit log.') })
  .strict();
export const AdminUserParams = z.object({ id: idOf('user') });
export const AdminRevealBody = z
  .object({ reason: z.string().trim().min(10).max(500).describe('Why the addresses are needed, for example a support ticket. Kept in the audit log.') })
  .strict();

export const AdminUserLookup = component(
  'AdminUserLookup',
  z.object({
    users: z.array(z.object({ id: idOf('user'), email: maskedEmail, status: z.enum(['active', 'suspended', 'deleting']), createdAt: isoDateTime })).describe('At most 10'),
  }),
);
export const AdminUserDetail = component(
  'AdminUserDetail',
  z.object({
    id: idOf('user'),
    email: maskedEmail,
    masked: z.boolean().describe('False only while this staff member holds a reveal for this person'),
    revealedUntil: isoDateTime.nullable().describe('When the reveal ends; null while masked'),
    status: z.enum(['active', 'suspended', 'deleting']),
    createdAt: isoDateTime,
    deletionDueAt: isoDateTime.nullable(),
    inboxes: z.array(z.object({ id: idOf('inbox'), email: maskedEmail, status: z.enum(INBOX_STATUSES), connectedAt: isoDateTime, lastScanAt: isoDateTime.nullable() })),
    companies: countsBy.describe('Detected companies by status'),
    requests: countsBy.describe('Requests by status'),
  }),
);

export const AdminRequestsParams = z
  .object({
    status: z.enum(REQUEST_STATUSES).optional(),
    before: isoDateTime.optional().describe('`nextBefore` from the previous page'),
    limit: z.coerce.number().int().min(1).max(200).default(50),
  })
  .strict();
export const AdminRequestPage = component(
  'AdminRequestPage',
  z.object({
    requests: z.array(
      z.object({
        id: idOf('request'),
        userId: idOf('user'),
        company: z.string(),
        channel: z.enum(REQUEST_CHANNELS),
        status: z.enum(REQUEST_STATUSES),
        createdAt: isoDateTime,
        sentAt: isoDateTime.nullable(),
        dueAt: isoDateTime.nullable(),
        followupsSent: z.number().int().min(0),
      }),
    ),
    nextBefore: isoDateTime.nullable().describe('Pass as `before` for the next, older page. Null on the last page'),
  }),
);

export const AdminOverview = component(
  'AdminOverview',
  z.object({
    generatedAt: isoDateTime,
    people: z.object({ total: z.number().int(), active: z.number().int(), deleting: z.number().int(), withInbox: z.number().int().describe('With at least one connected inbox') }),
    requests: countsBy.describe('Requests by status'),
    attention: z
      .object({
        pastDueNoReply: z.number().int().describe('Sent, past the due date, no reply'),
        replyNeedsOutcome: z.number().int().describe('A reply came; the person has not said what it was'),
        approvedNotSent: z.number().int().describe('Approved more than a day ago and not sent'),
        bounced: z.number().int(),
        inboxErrors: z.number().int(),
        failedScans: z.number().int().describe('In the last 7 days'),
        contactsToReview: z.number().int().describe('Found contacts waiting for review'),
      })
      .describe('The needs-attention queue, as counts'),
  }),
);

export const AdminOperations = component(
  'AdminOperations',
  z.object({
    generatedAt: isoDateTime,
    scans: countsBy.describe('Scans of the last 7 days by status'),
    inboxes: countsBy.describe('Inboxes by status'),
    jobs: z.array(z.object({ task: z.string(), lastRunAt: isoDateTime, dryRun: z.boolean(), counts: countsBy })).describe('The last run of each recorded task'),
    registryRefreshedAt: isoDateTime.nullable(),
    contacts: z.object({
      demandRefreshedAt: isoDateTime.nullable(),
      domainsQueued: z.number().int(),
      discoveryEnabled: z.boolean(),
      lastDiscoveryAt: isoDateTime.nullable(),
      awaitingReview: z.number().int(),
    }),
  }),
);

export const AdminContactDemand = component(
  'AdminContactDemand',
  z.object({
    refreshedAt: isoDateTime.nullable(),
    domains: z.array(z.object({ domain: z.string(), holders: z.number().int().min(5) })).describe('Companies with no verified contact that 5 or more people have, most wanted first'),
    fewerThanFive: z.number().int().min(0).describe('How many more domains are queued with fewer than 5 people each. They are not named and their counts are not shown'),
  }),
);
export const AdminFoundContacts = component(
  'AdminFoundContacts',
  z.object({
    contacts: z.array(
      z.object({
        id: idOf('companyContact'),
        company: z.object({ id: idOf('company'), name: z.string(), domain: z.string().nullable() }),
        channel: z.enum(['email', 'web_form']),
        value: z.string().describe('The address, or the form’s https URL, as the page gave it'),
        sourceUrl: z.url(),
        snippet: z.string().describe('The passage of the page it was found in'),
        status: z.literal('auto_found'),
        foundBy: z.string(),
        foundAt: isoDateTime,
      }),
    ),
  }),
);

// ---------- registry (ROADMAP 10.1) ----------

export const RegistryMethodology = component(
  'RegistryMethodology',
  z
    .object({
      version: z.number().int().min(1),
      effectiveFrom: isoDate,
      title: z.string(),
      disclaimer: z.string().describe('Shown on every registry view'),
      thresholds: z.object({
        minRequests: z.number().int().describe('Counted requests a company needs before any rate is shown'),
        minDistinctUsers: z.number().int().describe('Different people those requests must come from'),
        windowMonths: z.number().int().describe('The rolling window, by the day a request was sent'),
        replyWindowDays: z.number().int().describe('Days a company has to reply before a request counts as "no reply detected"'),
      }),
      evidence: z.string().describe('When a reported answer counts (ADR 0011)'),
      labels: z
        .object({
          reported_erased: z.string(),
          reported_refused: z.string(),
          reported_info_requested: z.string(),
          reported_legal_reason: z.string(),
          replied_no_answer: z.string(),
          no_reply: z.string(),
        })
        .describe('The public label for each kind of counted request'),
      definitions: z.array(z.string()),
      exclusions: z.array(z.string()).describe('Requests counted in no rate. Their counts are shown with the numbers'),
      limitations: z.array(z.string()),
      history: z.array(z.object({ version: z.number().int(), effectiveFrom: isoDate, change: z.string() })).describe('Every version so far, oldest first'),
    })
    .describe('How the public registry counts requests (PRD F9b). Requests sent through Erase.me only; never a compliance rating.'),
);

// ---------- registry numbers (ROADMAP 10.2) ----------

export const LeaderboardQuery = z
  .object({ sort: z.enum(['best', 'slowest', 'never']).default('best').describe('`best`: the largest share with a reply, then the fastest. `slowest`: the longest median time to a reply. `never`: the largest share with no reply detected') })
  .strict();
export const RegistryCompanyParams = z.object({ slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(100) });

const percent = z.number().int().min(0).max(100).describe('Whole percent of `basedOn`');
const RegistryRecordShown = z.object({
  slug: z.string(),
  name: z.string(),
  enoughRequests: z.literal(true),
  basedOn: z.number().int().describe('Counted requests behind every number here'),
  from: isoDate.describe('First day requests were sent on'),
  to: isoDate.describe('Last day, inclusive'),
  repliesInDays: z.number().int().nullable().describe('Median days from sending to the first reply from the company’s domain. Null when none replied'),
  shares: z
    .object({
      reportedErased: percent,
      reportedRefused: percent,
      reportedInfoRequested: percent,
      reportedLegalReason: percent,
      repliedNoAnswer: percent,
      noReply: percent,
    })
    .describe('Answers are reported by users and count only with a reply from the company’s domain (ADR 0011). Labels are in the methodology'),
});
const RegistryRecordHidden = z.object({
  slug: z.string(),
  name: z.string(),
  enoughRequests: z.literal(false).describe('Not enough requests yet: below the methodology’s thresholds, so no number at all'),
});

export const RegistryCompany = component(
  'RegistryCompany',
  z
    .union([RegistryRecordShown.extend({ methodologyVersion: z.number().int() }), RegistryRecordHidden.extend({ methodologyVersion: z.number().int() })])
    .describe('One company’s record. Requests sent through Erase.me only; not a legal finding or a compliance rating.'),
);

export const RegistryLeaderboard = component(
  'RegistryLeaderboard',
  z
    .object({
      methodologyVersion: z.number().int(),
      sort: z.enum(['best', 'slowest', 'never']),
      refreshedAt: isoDateTime.nullable().describe('When the numbers were last recomputed. Null before the first run'),
      companies: z.array(RegistryRecordShown).describe('Only companies that meet the methodology’s thresholds'),
      excluded: z
        .object({ webForm: z.number().int(), bounced: z.number().int() })
        .describe('Requests counted in no rate, across the registry: sent through a web form, or to an address that bounced'),
    })
    .describe('How companies respond to deletion requests sent through Erase.me. Counts only, never a person or a request.'),
);
