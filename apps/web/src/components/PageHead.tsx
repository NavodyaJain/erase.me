import type { ReactNode } from 'react';

/**
 * The top of a screen: its title, a line under it and the main actions. On a phone it is plain text at the top of the page;
 * from 1024px it is the full-width title bar of the desktop boards, with the actions on the right.
 */
export function PageHead({ title, sub, actions, before, children }: { title: string; sub?: ReactNode; actions?: ReactNode; before?: ReactNode; children?: ReactNode }) {
  return (
    <div className="page-head">
      <div className="page-head-text">
        {before}
        <h1>{title}</h1>
        {sub ? <p className="page-sub">{sub}</p> : null}
        {children}
      </div>
      {actions ? <div className="page-head-actions">{actions}</div> : null}
    </div>
  );
}
