import { randomBytes } from 'node:crypto';
import { isRealSendEnabled, realSendAllowlist, type Env } from '../../config/env.js';

/** One message to hand to a sender. Never logged. */
export interface OutgoingMessage {
  inboxId: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  requestId: string;
  /**
   * Set for a follow-up, so it lands in the same Gmail conversation as the first message: Gmail's thread id, and the
   * Message-ID of the message it follows (without the angle brackets).
   */
  threadId?: string;
  inReplyTo?: string;
}

export interface SentMessage {
  threadId: string;
  /** Gmail's id of the sent message. */
  messageId: string;
  /** The Message-ID header of the sent message, when it could be read. Replies are recognised by it. */
  rfcMessageId?: string;
  delivery: 'fake' | 'real';
}

/** The sender definitely did not send the message (for example Gmail refused it). Safe to try again. */
export class SenderRejectedError extends Error {
  constructor() {
    super('sender rejected the message');
    this.name = 'SenderRejectedError';
  }
}

/** Gmail may or may not have sent the message (a timeout, a server error, an unreadable answer). Never retried automatically. */
export class SenderOutcomeUnknownError extends Error {
  constructor() {
    super('send outcome unknown');
    this.name = 'SenderOutcomeUnknownError';
  }
}

export interface RequestSender {
  readonly mode: 'fake' | 'real';
  send(message: OutgoingMessage): Promise<SentMessage>;
}

/**
 * Stands in for Gmail in development and tests: nothing leaves the process. It keeps no message text unless a
 * test asks for it with `keepMessages`.
 */
export class FakeGmailSender implements RequestSender {
  readonly mode = 'fake' as const;
  calls = 0;
  readonly messages: OutgoingMessage[] = [];
  /** Tests use this to delay, or to throw SenderRejectedError or SenderOutcomeUnknownError. */
  beforeSend: ((m: OutgoingMessage) => Promise<void>) | undefined;

  constructor(private readonly keepMessages = false) {}

  async send(message: OutgoingMessage): Promise<SentMessage> {
    this.calls += 1;
    await this.beforeSend?.(message);
    if (this.keepMessages) this.messages.push(message);
    const id = randomBytes(6).toString('hex');
    return { threadId: message.threadId ?? `fake-thread-${id}`, messageId: `fake-message-${id}`, rfcMessageId: `fake-rfc-${id}@fake.invalid`, delivery: 'fake' };
  }
}

export type SenderChoice =
  | { kind: 'ready'; sender: RequestSender }
  | { kind: 'unavailable'; code: 'send_disabled' | 'real_send_blocked'; detail: string };

/**
 * Which sender a process uses. The rule, in order:
 * 1. ALLOW_REAL_SEND=true (and not a test run): real sending, but only once the statute citation is verified.
 *    Until then sending is refused outright, not quietly switched to the fake sender.
 * 2. Otherwise in development and test: the fake sender, clearly labelled in every response and event.
 * 3. Otherwise (staging, production with the flag off): sending is disabled.
 */
export function selectSender(env: Env, opts: { citationVerified: boolean; real: () => RequestSender }): SenderChoice {
  if (env.ALLOW_REAL_SEND && env.NODE_ENV !== 'test') {
    if (!isRealSendEnabled(env)) {
      return { kind: 'unavailable', code: 'send_disabled', detail: 'Real sending is switched off.' };
    }
    if (!opts.citationVerified) {
      return {
        kind: 'unavailable',
        code: 'real_send_blocked',
        detail: 'Real sending stays off until the statute citation in the draft template has been verified.',
      };
    }
    return { kind: 'ready', sender: opts.real() };
  }
  if (env.NODE_ENV === 'development' || env.NODE_ENV === 'test') return { kind: 'ready', sender: new FakeGmailSender() };
  return { kind: 'unavailable', code: 'send_disabled', detail: 'Sending is not switched on in this environment.' };
}

/** Shown when Gmail did not grant the send permission for an inbox. */
export const SEND_PERMISSION_MESSAGE = 'Gmail has not allowed Erase.me to send from this inbox. Reconnect Gmail on the Inboxes page and allow sending.';

/**
 * Who may send for real (roadmap 1.11, ADR 0020). `selectSender` says whether this process can send for real at all;
 * this says whether this account may, on top of that. A real send needs every one of:
 * ALLOW_REAL_SEND on (selectSender), the account email on REAL_SEND_ALLOWLIST, the statute citation verified and the
 * follow-up wording signed off. The contact being verified and the exact draft hash being approved are checked per
 * request (request-guards and the send path). Anything else is not a real send.
 */
export interface RealSendPolicy {
  /** True when this account email is on the allowlist. Case does not matter. */
  allows(accountEmail: string): boolean;
  citationVerified: boolean;
  followupWordingSignedOff: boolean;
  /**
   * Development and test: an account that may not send for real gets the fake sender, so every send is a labelled test
   * send. Elsewhere (staging, production) it is refused, so nobody believes a message went out.
   */
  fallbackToFake: boolean;
}

export function realSendPolicy(env: Env, gates: { citationVerified: boolean; followupWordingSignedOff: boolean }): RealSendPolicy {
  const allowed = new Set(realSendAllowlist(env));
  return {
    allows: (email) => allowed.has(email.trim().toLowerCase()),
    ...gates,
    fallbackToFake: env.NODE_ENV === 'development' || env.NODE_ENV === 'test',
  };
}

/** Why this account cannot send for real, or null when it can. The text carries no address. */
export function realSendRefusal(policy: RealSendPolicy, accountEmail: string): string | null {
  if (!policy.allows(accountEmail)) return 'Real sending is limited to the owner’s account. This account sends test sends only.';
  if (!policy.citationVerified) return 'Real sending stays off until the statute citation in the draft template has been verified.';
  if (!policy.followupWordingSignedOff) return 'Real sending stays off until the follow-up wording has been signed off.';
  return null;
}

/** The sender this account gets: the process's real sender only when `realSendRefusal` allows it, else the fake one (or none). */
export function senderForAccount(choice: SenderChoice, policy: RealSendPolicy, accountEmail: string): SenderChoice {
  if (choice.kind !== 'ready' || choice.sender.mode !== 'real') return choice;
  const refusal = realSendRefusal(policy, accountEmail);
  if (refusal === null) return choice;
  if (policy.fallbackToFake) return { kind: 'ready', sender: new FakeGmailSender() };
  return { kind: 'unavailable', code: 'real_send_blocked', detail: refusal };
}
