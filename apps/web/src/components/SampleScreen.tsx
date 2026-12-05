'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type MouseEvent } from 'react';
import { copy } from '@/copy/en';
import { SAMPLE } from '@/sample/data';
import { renderBoard } from '@/sample/render';
import { TEMPLATES } from '@/sample/templates';

export type SampleName = keyof typeof TEMPLATES;

/** The label every piece of sample data carries. */
export function SampleLabel() {
  return <span className="sample-label">{copy.sample.label}</span>;
}

/** What an unbuilt action says. Nothing is called: no request leaves the browser. */
export function useInert() {
  const [said, setSaid] = useState(false);
  useEffect(() => {
    if (!said) return;
    const timer = setTimeout(() => setSaid(false), 4000);
    return () => clearTimeout(timer);
  }, [said]);
  const toast = (
    <p role="status" className={said ? 'sample-toast' : 'sr-status'}>
      {said ? copy.sample.nothingSent : ''}
    </p>
  );
  return { say: () => setSaid(true), toast };
}

/** A screen of a feature that is not built, drawn from its board with sample data, for a phone and for a wide screen. */
export function SampleScreen({ name }: { name: SampleName }) {
  const router = useRouter();
  const inert = useInert();
  // Filled in the browser: the templates are read with the browser's own parser.
  const [html, setHtml] = useState<{ phone: string; desktop: string } | null>(null);
  useEffect(() => {
    setHtml({ phone: renderBoard(TEMPLATES[name].phone, SAMPLE[name].phone), desktop: renderBoard(TEMPLATES[name].desktop, SAMPLE[name].desktop) });
  }, [name]);

  function onClick(event: MouseEvent) {
    const target = event.target as Element;
    if (target.closest('[data-inert]')) {
      inert.say();
      return;
    }
    const link = target.closest('a');
    const href = link?.getAttribute('href');
    if (href?.startsWith('/') && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      router.push(href);
    }
  }

  return (
    <div className="sample-screen" onClick={onClick}>
      <SampleLabel />
      {html ? (
        <>
          <div className="only-phone board-content" dangerouslySetInnerHTML={{ __html: html.phone }} />
          <div className="only-desktop board-content" dangerouslySetInnerHTML={{ __html: html.desktop }} />
        </>
      ) : null}
      {inert.toast}
    </div>
  );
}
