import type { CompanyItem } from '@erase/contracts';
import { Card } from '@erase/ui';
import { copy } from '@/copy/en';
import { formatMonth } from '@/lib/format';

export const sentReceipts = (list: CompanyItem[]): CompanyItem[] => list.filter((c) => c.signals.includes('receipt'));

/** Real companies that sent a receipt or invoice. Headers carry no amount, and none is shown. */
export function PaidPlans({ companies }: { companies: CompanyItem[] }) {
  const p = copy.overview.paid;
  const paid = sentReceipts(companies);
  return (
    <Card title={p.title}>
      <p className="muted list-note">{p.note}</p>
      {paid.length === 0 ? (
        <p className="muted">{p.empty}</p>
      ) : (
        <ul className="paid-list">
          {paid.map((c) => (
            <li key={c.id}>
              <span className="letter" aria-hidden="true">
                {c.company.charAt(0).toUpperCase()}
              </span>
              <span>
                <span className="next-title">{c.company}</span>
                <span className="next-sub">
                  {p.status} · {p.lastSeen(formatMonth(c.lastSeen))}
                </span>
              </span>
              <span className="paid-amount">
                {p.amount}
                <br />
                {copy.overview.cards.notAvailable}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
