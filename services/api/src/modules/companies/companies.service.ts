import { AppError, Problems } from '../../common/errors.js';
import type { AuditRepository } from '../audit/audit.repository.js';
import type { ActivityConfig } from '../gmail/activity.js';
import { ExcludeList, parseExcludeList } from '../gmail/detection-rules.js';
import { toDetectionViews, toExcludedViews, type DetectionView, type ExcludedView } from '../gmail/detections.js';
import type { GmailRepository } from '../gmail/gmail.repository.js';
import { registrableDomain } from '../gmail/signals.js';
import type { RequestsRepository, RequestsTx } from '../requests/requests.repository.js';
import { assertTransition, PRE_SEND_STATUSES } from '../requests/state-machine.js';
import type { CompaniesRepository } from './companies.repository.js';

/** One detected company as the API shows it. Company-level facts only: no subjects, addresses or message text. */
export interface CompanyItem extends DetectionView {
  /** The company's open request, if the user has one that is not closed or bounced. */
  openRequest: { id: string; status: string } | null;
}

export interface CompaniesServiceDeps {
  repo: CompaniesRepository;
  gmailRepo: Pick<GmailRepository, 'listDetections' | 'listOwnAddresses'>;
  audit: AuditRepository;
  /** "Not mine" changes the company and its open requests in one transaction. */
  requestsRepo: Pick<RequestsRepository, 'transaction'>;
  /** SCAN_EXCLUDE: domains or addresses left out of results. */
  excludeEntries: string[];
  /** ACTIVITY_RECENT_DAYS and ACTIVITY_OLD_DAYS. */
  activity: ActivityConfig;
  now?: () => Date;
}

export class CompaniesService {
  constructor(private readonly deps: CompaniesServiceDeps) {}

  /** The user's stored detections and what is hidden from them (delivery services, own and employer domains). */
  private async detections(userId: string) {
    const [rows, own] = await Promise.all([this.deps.gmailRepo.listDetections(userId), this.deps.gmailRepo.listOwnAddresses(userId)]);
    return { rows, exclude: new ExcludeList(parseExcludeList(this.deps.excludeEntries.join(' ')), own, registrableDomain) };
  }

  /** The user's detected companies as shown to them. Those marked "not mine" are in `listExcluded` only. */
  async list(userId: string): Promise<CompanyItem[]> {
    const [{ rows, exclude }, open] = await Promise.all([this.detections(userId), this.deps.repo.openRequests(userId)]);
    const now = this.deps.now?.() ?? new Date();
    return toDetectionViews(rows, exclude, { now, config: this.deps.activity }).map((v) => ({ ...v, openRequest: open.get(v.id) ?? null }));
  }

  /** The companies the user marked "not mine", so the choice can be undone. */
  async listExcluded(userId: string): Promise<ExcludedView[]> {
    const { rows, exclude } = await this.detections(userId);
    return toExcludedViews(rows, exclude);
  }

  /**
   * "Not mine" (F2-AC3). In one transaction: the company leaves the user's list, "keep" is cleared, a draft not sent yet is
   * closed and an unsent follow-up draft is cancelled. A request already sent stays, its replies are still checked, and no
   * follow-up is offered for it. Refused for a must-keep company, and while a message is being sent. Idempotent.
   */
  async setNotMine(userId: string, userCompanyId: string, httpRequestId: string): Promise<ExcludedView> {
    const uc = await this.deps.repo.findUserCompany(userId, userCompanyId);
    if (!uc) throw Problems.notFound();
    const { rows, exclude } = await this.detections(userId);
    // Looked at as if active: a company hidden from the user's lists is not theirs to change.
    const asActive = rows.filter((r) => r.id === userCompanyId).map((r) => ({ ...r, status: 'active' as const }));
    if (toDetectionViews(asActive, exclude).length === 0) throw Problems.notFound();
    if (uc.status !== 'not_mine' && (uc.mustKeep || uc.riskLevel === 'must_keep')) {
      throw new AppError(409, 'must_keep', 'Needed for your account', 'This company is needed to keep your account working, so it cannot be marked as not yours.');
    }

    const changed = await this.deps.requestsRepo.transaction(async (tx) => {
      const locked = await tx.lockUserCompany(userId, userCompanyId, 'update');
      if (!locked) throw Problems.notFound();
      if (locked.status === 'not_mine') return null;
      const stopped = await this.stopUnsent(tx, userId, userCompanyId);
      await tx.markNotMine(userId, userCompanyId);
      return stopped;
    });
    if (changed) {
      const record = (action: string, targetType: string, targetId: string) =>
        this.deps.audit.record({ actorType: 'user', actorId: userId, action, targetType, targetId, requestId: httpRequestId });
      await record('company.not_mine_set', 'user_company', userCompanyId);
      for (const id of changed.closed) await record('request.closed_not_mine', 'request', id);
      for (const id of changed.cancelled) await record('request.followup_cancelled_not_mine', 'request', id);
    }
    const view = (await this.listExcluded(userId)).find((c) => c.id === userCompanyId);
    if (!view) throw Problems.notFound();
    return view;
  }

  /** Undo of "not mine": the company returns to the list. Closed drafts stay closed. Idempotent. */
  async undoNotMine(userId: string, userCompanyId: string, httpRequestId: string): Promise<CompanyItem> {
    if (!(await this.deps.repo.findUserCompany(userId, userCompanyId))) throw Problems.notFound();
    if (await this.deps.repo.restoreNotMine(userId, userCompanyId)) {
      await this.deps.audit.record({ actorType: 'user', actorId: userId, action: 'company.not_mine_cleared', targetType: 'user_company', targetId: userCompanyId, requestId: httpRequestId });
    }
    const company = (await this.list(userId)).find((c) => c.id === userCompanyId);
    if (!company) throw Problems.notFound(); // hidden from the user's list
    return company;
  }

  /** Closes drafts that were never sent and cancels unsent follow-ups. Anything being sent stops the whole change. */
  private async stopUnsent(tx: RequestsTx, userId: string, userCompanyId: string): Promise<{ closed: string[]; cancelled: string[] }> {
    const sending = () =>
      new AppError(409, 'send_in_progress', 'A message is being sent', 'A request to this company is being sent, or its result is unknown. Check the Sent folder in Gmail before marking it as not yours.');
    const closed: string[] = [];
    const cancelled: string[] = [];
    for (const req of await tx.lockOpenRequests(userId, userCompanyId)) {
      if (PRE_SEND_STATUSES.includes(req.status)) {
        if (await tx.activeSendClaim(req.id)) throw sending();
        assertTransition(req.status, 'closed');
        const latest = await tx.latestDraft(req.id);
        await tx.insertEvent({ requestId: req.id, type: 'closed', actorType: 'user', actorId: userId, ...(latest ? { draftHash: latest.draftHash } : {}), payload: { from: req.status, reason: 'not_mine' } });
        await tx.setStatus(req.id, 'closed');
        closed.push(req.id);
        continue;
      }
      for (const f of await tx.followups(req.id)) {
        if (f.status !== 'drafted' && f.status !== 'approved') continue;
        if (await tx.activeFollowupClaim(f.id)) throw sending();
        await tx.setFollowup(f.id, { status: 'cancelled', approvedHash: null });
        cancelled.push(req.id);
      }
    }
    return { closed, cancelled };
  }

  /**
   * "Keep this" (and undo). A kept company is never offered for a request: creating one answers outcome `kept`, and a
   * request already in progress is refused at approve and send until the user clears it. A request already sent is
   * unaffected. Scoped to the signed-in user; another user's company looks missing.
   */
  async setKeep(userId: string, userCompanyId: string, kept: boolean, httpRequestId: string): Promise<CompanyItem> {
    const uc = await this.deps.repo.findUserCompany(userId, userCompanyId);
    if (!uc) throw Problems.notFound();
    if (uc.status === 'not_mine') {
      throw new AppError(409, 'company_excluded', 'Company excluded', 'You marked this company as not yours, so there is nothing to keep.');
    }
    if (uc.mustKeep || uc.riskLevel === 'must_keep') {
      throw new AppError(409, 'must_keep', 'Already kept', 'This company is needed to keep your account working, so it is already kept: no deletion request is offered for it.');
    }
    const before = (await this.list(userId)).find((c) => c.id === userCompanyId);
    if (!before) throw Problems.notFound(); // hidden from the user's list, so not theirs to change

    const changed = kept ? uc.keptAt === null : uc.keptAt !== null;
    await this.deps.repo.setKept(userId, userCompanyId, kept);
    if (changed) {
      await this.deps.audit.record({
        actorType: 'user',
        actorId: userId,
        action: kept ? 'company.keep_set' : 'company.keep_cleared',
        targetType: 'user_company',
        targetId: userCompanyId,
        requestId: httpRequestId,
      });
    }
    return { ...before, kept };
  }
}
