import { activityHint, DEFAULT_ACTIVITY, type ActivityConfig, type ActivityHint } from './activity.js';
import { confidenceFor, isDeliveryDomain, MAILBOX_PROVIDERS, type Confidence, type ExcludeList } from './detection-rules.js';
import type { DetectedCompany } from './gmail.repository.js';
import { contactInfo, type ContactInfo } from '../requests/request-guards.js';

/** What a person sees for one detected company. Company-level only. Wording stays hedged: "likely" or "possible". */
export interface DetectionView {
  /** The detected-company id (`ucm_...`). */
  id: string;
  company: string;
  domain: string;
  firstSeen: string;
  lastSeen: string;
  /** The signals this result is based on. */
  signals: string[];
  confidence: Confidence;
  /** Needed to keep an account working (for example the account provider). No deletion request is offered. */
  mustKeep: boolean;
  /**
   * May have to keep records by law (lenders, brokers; ADR 0007). A request is allowed; it asks what is kept, why and
   * for how long, and nothing promises deletion. Never set together with mustKeep.
   */
  mayKeepRecords: boolean;
  category: string;
  /** The company's own account-deletion page, shown before a request by email. Never set for a must-keep company. */
  selfServeUrl: string | null;
  /** The user chose "keep": no request is offered for this company. */
  kept: boolean;
  /**
   * A hint from message dates: "looks in use" (a receipt or similar lately) or "looks unused" (nothing for a long time).
   * Null when neither. A hint, not a decision.
   */
  activity: ActivityHint | null;
  /** First found in the latest finished scan, and not the first scan of its inbox. */
  newSinceLastScan: boolean;
  /** The grievance contact and where it came from, or null: no contact yet. */
  contact: ContactInfo | null;
}

const day = (d: Date): string => d.toISOString().slice(0, 10);

/** A company the user marked "not mine": only what the list with undo needs. */
export interface ExcludedView {
  id: string;
  company: string;
  domain: string;
  markedAt: string;
}

/** Sending services, mailbox providers and excluded domains are never shown, whatever their status. */
const isShown = (r: DetectedCompany, exclude: ExcludeList): boolean =>
  !isDeliveryDomain(r.domain) && !MAILBOX_PROVIDERS.has(r.domain) && !exclude.matchesDomain(r.domain);

/** The "not mine" list, most recently marked first. */
export function toExcludedViews(rows: DetectedCompany[], exclude: ExcludeList): ExcludedView[] {
  return rows
    .filter((r) => r.status === 'not_mine' && isShown(r, exclude))
    .map((r) => ({ id: r.id, company: r.company, domain: r.domain, markedAt: (r.updatedAt ?? r.lastSeen).toISOString() }))
    .sort((a, b) => b.markedAt.localeCompare(a.markedAt) || a.company.localeCompare(b.company));
}

/**
 * Turns stored detections into what is shown. Rows from earlier scans are re-checked here, so a sending service
 * recorded before the delivery-domain rule, or a domain added to the exclude list later, drops out without a
 * rescan. Companies marked "not mine" are excluded everywhere (F2-AC3).
 */
export function toDetectionViews(
  rows: DetectedCompany[],
  exclude: ExcludeList,
  activity: { now: Date; config: ActivityConfig } = { now: new Date(), config: DEFAULT_ACTIVITY },
): DetectionView[] {
  return rows
    .filter((r) => r.status !== 'not_mine' && isShown(r, exclude))
    .map((r) => ({
      id: r.id,
      company: r.company,
      domain: r.domain,
      firstSeen: day(r.firstSeen),
      lastSeen: day(r.lastSeen),
      signals: [...r.signals].sort(),
      confidence: confidenceFor(r.signals),
      mustKeep: r.mustKeep,
      mayKeepRecords: !r.mustKeep && r.mayKeepRecords === true,
      category: r.category,
      selfServeUrl: r.mustKeep ? null : r.selfServeUrl,
      kept: r.keptAt !== null,
      activity: activityHint(r, activity.now, activity.config),
      newSinceLastScan: r.newSinceLastScan === true,
      contact: contactInfo(
        {
          mustKeep: r.mustKeep,
          grievanceStatus: r.grievanceStatus ?? 'unknown',
          grievanceChannel: r.grievanceChannel === 'web_form' ? 'web_form' : 'email',
          grievanceEmail: r.grievanceEmail ?? null,
          grievanceFormUrl: r.grievanceFormUrl ?? null,
          grievanceSource: r.grievanceSource ?? null,
          grievanceVerifiedOn: r.grievanceVerifiedOn ?? null,
          grievanceFoundOn: r.grievanceFoundOn ?? null,
        },
        activity.now,
      ),
    }))
    .sort(
      (a, b) =>
        Number(b.confidence === 'high') - Number(a.confidence === 'high') ||
        b.lastSeen.localeCompare(a.lastSeen) ||
        a.company.localeCompare(b.company),
    );
}
