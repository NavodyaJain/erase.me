'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { copy } from '@/copy/en';
import { isPaused, useDeletion } from '@/lib/deletion';
import { Brand } from './Brand';
import { NavIcon } from './NavIcon';
import { SideInboxes } from './SideInboxes';

const NAV = [
  { href: '/overview', label: copy.nav.overview, icon: 'home' },
  { href: '/requests', label: copy.nav.requests, icon: 'send' },
  { href: '/connect', label: copy.nav.inboxes, icon: 'mail' },
  { href: '/your-data', label: copy.nav.yourData, icon: 'lock' },
] as const;

/**
 * The signed-in frame: a bottom tab bar on a phone, a side bar with the brand from 1024px. Only the screens that exist are
 * listed, and while deletion is pending only "Your data". There is no app bar: signing out is on "Your data" (ADR 0016),
 * one tap away from anywhere. Phone safe-area insets are respected for the installed (standalone) app.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const deletion = useDeletion();
  const paused = isPaused(deletion.data);
  const items = paused ? NAV.filter((item) => item.href === '/your-data') : NAV;

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        {copy.nav.skip}
      </a>
      <nav className="app-nav" aria-label={copy.nav.main}>
        <Link href={paused ? '/your-data' : '/overview'} className="app-brand" aria-label={copy.brand.name}>
          <Brand />
        </Link>
        <ul>
          {items.map((item) => {
            const current = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={current ? 'page' : undefined} className="app-nav-link">
                  <NavIcon name={item.icon} />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        {/* Not while deletion is pending: the list is not readable then, and there is nothing to add. */}
        {!deletion.isPending && !paused ? <SideInboxes /> : null}
      </nav>
      <main id="main" className="app-main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
