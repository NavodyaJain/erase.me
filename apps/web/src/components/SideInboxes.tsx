'use client';

import { buttonClass, VisuallyHidden } from '@erase/ui';
import Link from 'next/link';
import { copy } from '@/copy/en';
import { useInboxes } from '@/lib/hooks';

/**
 * The inbox list at the foot of the desktop side bar. "Add another Gmail" leads to the Connect screen, where what is read
 * is shown before Google's page (F1-AC2). It is a convenience: if the list cannot be read, nothing is shown here and the
 * screens themselves report the problem.
 */
export function SideInboxes() {
  const inboxes = useInboxes();
  if (!inboxes.data) return null;
  const live = inboxes.data.filter((i) => i.status !== 'disconnected');
  return (
    <div className="side-inboxes" role="group" aria-label={copy.nav.inboxList}>
      <div className="side-inboxes-title" aria-hidden="true">
        {copy.nav.inboxes}
      </div>
      {live.length ? (
        <ul>
          {live.map((i) => (
            <li key={i.id} data-status={i.status}>
              <span title={i.email}>{i.email}</span> <VisuallyHidden>{copy.labels.inboxStatus[i.status]}</VisuallyHidden>
            </li>
          ))}
        </ul>
      ) : null}
      <Link href="/connect" className={buttonClass('secondary', true)}>
        {live.length ? copy.nav.addInbox : copy.nav.addFirstInbox}
      </Link>
    </div>
  );
}
