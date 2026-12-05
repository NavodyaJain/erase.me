import { copy } from '@/copy/en';
import { formatDay } from '@/lib/format';

/** The company's own page a contact came from, and when it was found (PRD F6). */
export function ContactSource({ sourceUrl, foundOn, reviewed, dueForCheck }: { sourceUrl: string | null; foundOn: string | null; reviewed: boolean; dueForCheck: boolean }) {
  const c = copy.contact;
  if (!sourceUrl || !foundOn) return null;
  return (
    <div>
      <div className="contact-source">
        <a className="ui-link" href={sourceUrl} target="_blank" rel="noopener noreferrer">
          {c.sourcePage}
        </a>
        <span className="muted">{c.foundOn(formatDay(`${foundOn}T00:00:00Z`))}</span>
      </div>
      {!reviewed ? <p className="muted">{c.unreviewedNote}</p> : dueForCheck ? <p className="muted">{c.dueForCheck}</p> : null}
    </div>
  );
}
