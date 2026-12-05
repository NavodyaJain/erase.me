'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { copy } from '@/copy/en';
import { isPaused, useDeletion } from '@/lib/deletion';
import { useRequests } from '@/lib/hooks';
import { summarise } from '@/lib/tracking';
import { useWide } from '@/lib/wide';
import { Brand } from './Brand';
import { NavIcon, type NavIconName } from './NavIcon';
import { SideInboxes } from './SideInboxes';

interface Item {
  href: string;
  label: string;
  /** The word under the icon on a phone, where the board's differs from the side bar's. */
  short?: string;
  icon: NavIconName;
  /** Shown beside the label in the side bar. Only real numbers are shown. */
  counted?: boolean;
}

/** The frame of the product boards (Home, Money, Exposure, Requests, Aliases, and the Registry on a wide screen). */
const PRODUCT: Item[] = [
  { href: '/overview', label: copy.nav.overview, short: copy.nav.home, icon: 'home' },
  { href: '/money', label: copy.nav.money, icon: 'money' },
  { href: '/exposure', label: copy.nav.exposure, icon: 'shield' },
  { href: '/requests', label: copy.nav.requests, icon: 'send', counted: true },
  { href: '/aliases', label: copy.nav.aliases, icon: 'at' },
  { href: '/registry', label: copy.nav.registry, icon: 'trophy' },
];

/** The frame of the account boards (request pages, "Your data", "Not mine", contacts). */
const ACCOUNT: Item[] = [
  { href: '/overview', label: copy.nav.overview, icon: 'home' },
  { href: '/requests', label: copy.nav.requests, icon: 'send' },
  { href: '/connect', label: copy.nav.inboxes, icon: 'mail' },
  { href: '/your-data', label: copy.nav.yourData, icon: 'lock' },
];

const isAccountPage = (path: string): boolean =>
  path === '/your-data' || path.startsWith('/contacts/') || path.startsWith('/overview/company/') || path === '/overview/not-mine' || (path.startsWith('/requests/') && path !== '/requests/review');

function RequestCount() {
  const requests = useRequests();
  return requests.data ? <span className="nav-count">{summarise(requests.data).sent}</span> : null;
}

/**
 * The signed-in frame, as each screen's board draws it: a bottom tab bar on a phone and a side bar from 1024px. While
 * deletion is pending only "Your data" is listed. There is no app bar: signing out is on "Your data" (ADR 0016).
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const deletion = useDeletion();
  const paused = isPaused(deletion.data);
  const wide = useWide();
  const account = isAccountPage(pathname) || paused;
  // The Connect board has no tab bar, but without one a phone could not reach "Your data": it keeps the account tabs.
  const phone = account || pathname === '/connect' ? ACCOUNT : PRODUCT.filter((i) => i.href !== '/registry');
  const side = account ? ACCOUNT : PRODUCT;
  const only = (items: Item[]) => (paused ? items.filter((i) => i.href === '/your-data') : items);
  const current = (href: string): boolean => {
    if (wide && pathname === '/connect' && side === PRODUCT) return href === '/overview'; // as on the desktop Connect board
    return pathname === href || pathname.startsWith(`${href}/`);
  };
  const list = (items: Item[], where: 'phone' | 'side') => (
    <ul className={`nav-${where}`}>
      {only(items).map((item) => (
        <li key={item.href}>
          <Link href={item.href} aria-current={current(item.href) ? 'page' : undefined} className="app-nav-link">
            <NavIcon name={item.icon} />
            <span className="nav-label">{where === 'phone' ? (item.short ?? item.label) : item.label}</span>
            {where === 'side' && item.counted ? <RequestCount /> : null}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="app-shell" data-path={pathname}>
      <a className="skip-link" href="#main">
        {copy.nav.skip}
      </a>
      <nav className="app-nav" aria-label={copy.nav.main} data-bare={pathname === '/requests/review' ? 'true' : undefined}>
        <Link href={paused ? '/your-data' : '/overview'} className="app-brand" aria-label={copy.brand.name}>
          <Brand />
        </Link>
        {wide ? list(side, 'side') : list(phone, 'phone')}
        {/* Not while deletion is pending: the list is not readable then, and there is nothing to add. */}
        {wide && !deletion.isPending && !paused ? (
          <div className="side-foot">
            {pathname === '/requests' ? (
              <Link href="/registry" className="side-link">
                {copy.nav.howCompaniesRespond}
              </Link>
            ) : (
              <SideInboxes />
            )}
            {account ? null : (
              <Link href="/your-data" className="side-link side-link-quiet">
                {copy.nav.yourData}
              </Link>
            )}
          </div>
        ) : null}
      </nav>
      <main id="main" className="app-main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
