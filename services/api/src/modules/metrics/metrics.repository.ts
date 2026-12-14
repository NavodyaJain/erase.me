import { sql } from 'drizzle-orm';
import type { Db } from '../../db/client.js';

/** Counts only: every query returns numbers, never an id, a name, an address or any text a person wrote. */
export interface MetricsCounts {
  signedUp: number;
  connected: number;
  firstSendUsers: number;
  medianMinutesToFirstSend: number | null;
  sent: number;
  sendingUsers: number;
  sentByFakeSender: number;
  replyWindowClosed: number;
  replied: number;
  reported: number;
  confirmedErased: number;
  approvedFirst: number;
  edited: number;
}

const DAYS_TO_REPLY = 30;

const num = (v: unknown): number => Number(v ?? 0);

export function createMetricsRepository(db: Db) {
  return {
    /** The measures of PRD section 10 for people who signed up, or requests sent, in [from, to). */
    async counts(from: Date, to: Date, now: Date): Promise<MetricsCounts> {
      const signups = await db.execute<{ signed_up: string; connected: string }>(sql`
        SELECT count(*) AS signed_up,
               count(*) FILTER (WHERE EXISTS (SELECT 1 FROM inboxes i WHERE i.user_id = u.id)) AS connected
          FROM users u
         WHERE u.created_at >= ${from} AND u.created_at < ${to}`);

      // Each person's first inbox and first request sent, ever; counted when the first request falls in the range.
      const first = await db.execute<{ users: string; median: string | null }>(sql`
        WITH first_send AS (SELECT user_id, min(sent_at) AS at FROM requests WHERE sent_at IS NOT NULL GROUP BY user_id),
             first_connect AS (SELECT user_id, min(connected_at) AS at FROM inboxes GROUP BY user_id)
        SELECT count(*) AS users,
               percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM s.at - c.at) / 60) AS median
          FROM first_send s JOIN first_connect c USING (user_id)
         WHERE s.at >= ${from} AND s.at < ${to} AND s.at >= c.at`);

      const window = sql`make_interval(days => ${DAYS_TO_REPLY})`;
      const sent = await db.execute<Record<keyof Omit<MetricsCounts, 'signedUp' | 'connected' | 'firstSendUsers' | 'medianMinutesToFirstSend'>, string>>(sql`
        WITH s AS (
          SELECT r.id, r.user_id, r.status, r.sent_at,
                 (SELECT e FROM request_events e
                   WHERE e.request_id = r.id
                     AND (e.type = 'sent' OR (e.type = 'submitted' AND NOT e.payload ? 'followup'))
                   ORDER BY e.created_at, e.id LIMIT 1) AS send_event
            FROM requests r
           WHERE r.sent_at >= ${from} AND r.sent_at < ${to}
        ),
        o AS (
          SELECT DISTINCT ON (e.request_id) e.request_id, e.payload ->> 'outcome' AS outcome
            FROM request_events e JOIN s ON s.id = e.request_id
           WHERE e.type IN ('outcome_set', 'reply_label') AND e.payload ? 'outcome'
           ORDER BY e.request_id, e.created_at DESC, e.id DESC
        )
        SELECT count(*) AS "sent",
               count(DISTINCT s.user_id) AS "sendingUsers",
               count(*) FILTER (WHERE (s.send_event).type = 'sent' AND coalesce((s.send_event).payload ->> 'delivery', '') <> 'real') AS "sentByFakeSender",
               count(*) FILTER (WHERE s.status <> 'bounced' AND s.sent_at + ${window} <= ${now}) AS "replyWindowClosed",
               count(*) FILTER (WHERE s.status <> 'bounced' AND s.sent_at + ${window} <= ${now} AND EXISTS (
                 SELECT 1 FROM request_replies rr
                  WHERE rr.request_id = s.id AND NOT rr.automatic AND rr.received_at <= s.sent_at + ${window})) AS "replied",
               count(o.outcome) FILTER (WHERE o.outcome <> 'no_answer_yet') AS "reported",
               count(o.outcome) FILTER (WHERE o.outcome = 'confirmed_erased') AS "confirmedErased",
               count(*) FILTER (WHERE EXISTS (
                 SELECT 1 FROM request_events a
                  WHERE a.request_id = s.id AND a.type = 'approved' AND a.actor_type = 'user'
                    AND a.draft_hash = (s.send_event).draft_hash AND a.created_at <= (s.send_event).created_at)) AS "approvedFirst",
               count(*) FILTER (WHERE EXISTS (
                 SELECT 1 FROM request_events d
                  WHERE d.request_id = s.id AND d.type = 'edited' AND d.actor_type = 'user'
                    AND NOT d.payload ? 'followup' AND d.created_at <= (s.send_event).created_at)) AS "edited"
          FROM s LEFT JOIN o ON o.request_id = s.id`);

      const a = signups.rows[0];
      const f = first.rows[0];
      const r = sent.rows[0];
      return {
        signedUp: num(a?.signed_up),
        connected: num(a?.connected),
        firstSendUsers: num(f?.users),
        medianMinutesToFirstSend: f?.median === null || f?.median === undefined ? null : Number(f.median),
        sent: num(r?.sent),
        sendingUsers: num(r?.sendingUsers),
        sentByFakeSender: num(r?.sentByFakeSender),
        replyWindowClosed: num(r?.replyWindowClosed),
        replied: num(r?.replied),
        reported: num(r?.reported),
        confirmedErased: num(r?.confirmedErased),
        approvedFirst: num(r?.approvedFirst),
        edited: num(r?.edited),
      };
    },
  };
}
export type MetricsRepository = ReturnType<typeof createMetricsRepository>;
