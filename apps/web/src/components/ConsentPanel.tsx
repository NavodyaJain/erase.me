import { Card } from '@erase/ui';
import { copy } from '@/copy/en';

/**
 * What is read, kept and never done, shown before Google's consent screen (F1-AC2). It states both permissions
 * plainly: headers are read, and send is asked for now but used only after the person approves a request.
 */
export function ConsentPanel({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  const c = copy.consent;
  return (
    <Card title={c.title} headingLevel={headingLevel} aria-label={c.title}>
      <div className="consent-lines">
        {[c.read, c.keep, c.later, c.never].map((item) => (
          <p key={item.heading} className="consent-line">
            <strong>{item.heading}.</strong> <span>{item.body}</span>
          </p>
        ))}
      </div>
      <p className="muted" style={{ marginTop: 'var(--space-3)' }}>
        {c.disconnect}
      </p>
    </Card>
  );
}
