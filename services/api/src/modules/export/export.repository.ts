import { and, asc, eq, inArray } from 'drizzle-orm';
import type { Db } from '../../db/client.js';
import { companies, requestDrafts, requestEvents, requestFollowups, requestReplies, requests, userCompanies } from '../../db/schema/index.js';
import type { RequestStatus } from '../requests/state-machine.js';

/**
 * Reads for "Download my data" (F15, ROADMAP 2.9). Every query is scoped to one user id, and selects only the columns the
 * file needs: never tokens, Gmail ids, thread ids, hashes or reply content.
 */
export interface ExportCompanyRow {
  name: string;
  domains: string[];
  category: string;
  firstSeen: Date;
  lastSeen: Date;
  signalTypes: string[];
  status: 'active' | 'not_mine' | 'requested';
  keptAt: Date | null;
}

export interface ExportRequestRow {
  id: string;
  companyName: string;
  channel: 'email' | 'web_form';
  status: RequestStatus;
  createdAt: Date;
  sentAt: Date | null;
  dueAt: Date | null;
  firstReplyAt: Date | null;
}

export interface ExportDraftRow {
  requestId: string;
  followupId: string | null;
  version: number;
  toEmail: string;
  subject: string;
  body: string;
  draftHash: string;
}

export interface ExportEventRow {
  requestId: string;
  type: string;
  actorType: string;
  draftHash: string | null;
  payload: Record<string, unknown>;
  createdAt: Date;
}

export interface ExportFollowupRow {
  id: string;
  requestId: string;
  sequence: number;
  status: string;
  approvedHash: string | null;
  sentAt: Date | null;
}

export interface ExportReplyRow {
  requestId: string;
  automatic: boolean;
}

export function createExportRepository(db: Db) {
  return {
    async companies(userId: string): Promise<ExportCompanyRow[]> {
      return db
        .select({
          name: companies.name,
          domains: companies.domains,
          category: companies.category,
          firstSeen: userCompanies.firstSeen,
          lastSeen: userCompanies.lastSeen,
          signalTypes: userCompanies.signalTypes,
          status: userCompanies.status,
          keptAt: userCompanies.keptAt,
        })
        .from(userCompanies)
        .innerJoin(companies, eq(companies.id, userCompanies.companyId))
        .where(eq(userCompanies.userId, userId))
        .orderBy(asc(companies.name), asc(userCompanies.firstSeen));
    },

    async requests(userId: string): Promise<ExportRequestRow[]> {
      return db
        .select({
          id: requests.id,
          companyName: companies.name,
          channel: requests.channel,
          status: requests.status,
          createdAt: requests.createdAt,
          sentAt: requests.sentAt,
          dueAt: requests.dueAt,
          firstReplyAt: requests.firstReplyAt,
        })
        .from(requests)
        .innerJoin(userCompanies, and(eq(userCompanies.id, requests.userCompanyId), eq(userCompanies.userId, requests.userId)))
        .innerJoin(companies, eq(companies.id, userCompanies.companyId))
        .where(eq(requests.userId, userId))
        .orderBy(asc(requests.createdAt), asc(requests.id));
    },

    async drafts(requestIds: string[]): Promise<ExportDraftRow[]> {
      if (requestIds.length === 0) return [];
      return db
        .select({
          requestId: requestDrafts.requestId,
          followupId: requestDrafts.followupId,
          version: requestDrafts.version,
          toEmail: requestDrafts.toEmail,
          subject: requestDrafts.subject,
          body: requestDrafts.body,
          draftHash: requestDrafts.draftHash,
        })
        .from(requestDrafts)
        .where(inArray(requestDrafts.requestId, requestIds))
        .orderBy(asc(requestDrafts.requestId), asc(requestDrafts.version));
    },

    async events(requestIds: string[]): Promise<ExportEventRow[]> {
      if (requestIds.length === 0) return [];
      return db
        .select({
          requestId: requestEvents.requestId,
          type: requestEvents.type,
          actorType: requestEvents.actorType,
          draftHash: requestEvents.draftHash,
          payload: requestEvents.payload,
          createdAt: requestEvents.createdAt,
        })
        .from(requestEvents)
        .where(inArray(requestEvents.requestId, requestIds))
        .orderBy(asc(requestEvents.createdAt), asc(requestEvents.id)) as Promise<ExportEventRow[]>;
    },

    async followups(requestIds: string[]): Promise<ExportFollowupRow[]> {
      if (requestIds.length === 0) return [];
      return db
        .select({
          id: requestFollowups.id,
          requestId: requestFollowups.requestId,
          sequence: requestFollowups.sequence,
          status: requestFollowups.status,
          approvedHash: requestFollowups.approvedHash,
          sentAt: requestFollowups.sentAt,
        })
        .from(requestFollowups)
        .where(inArray(requestFollowups.requestId, requestIds))
        .orderBy(asc(requestFollowups.requestId), asc(requestFollowups.sequence));
    },

    /** Only whether each reply was automatic: nothing from the message itself. */
    async replies(requestIds: string[]): Promise<ExportReplyRow[]> {
      if (requestIds.length === 0) return [];
      return db
        .select({ requestId: requestReplies.requestId, automatic: requestReplies.automatic })
        .from(requestReplies)
        .where(inArray(requestReplies.requestId, requestIds));
    },
  };
}

export type ExportRepository = ReturnType<typeof createExportRepository>;