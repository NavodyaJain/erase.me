import { describe, expect, it } from 'vitest';
import { decodeEntities, extractContacts, pageText } from './extract.js';

const URL0 = 'https://acme.example/privacy';

describe('pageText', () => {
  it('drops scripts, styles and comments and decodes entities', () => {
    expect(pageText('<p>A&amp;B</p><script>var x="grievance@acme.example"</script><!-- dpo@acme.example --><style>.a{}</style><b>C&#x41;</b>')).toBe('A&B CA');
    expect(decodeEntities('&lt;&nbsp;&#65;&unknown;')).toBe('< A&unknown;');
  });
});

describe('extractContacts', () => {
  it('takes an address written near a grievance or data protection word, with the passage as snippet', () => {
    const html = '<h2>Grievance Officer</h2><p>Name: A. Kumar. Email: <b>support.india@acme.example</b>.</p><p>Write to sales@acme.example for offers.</p>';
    const found = extractContacts(html, URL0, 'acme.example');
    expect(found).toEqual([{ channel: 'email', value: 'support.india@acme.example', snippet: expect.stringContaining('Grievance Officer') }]);
  });

  it('takes a role address anywhere, and a mailto link near the right words', () => {
    const html = '<footer>Contact privacy@acme.example</footer><p>Our Data Protection Officer: <a href="mailto:Kumar@Acme.example?subject=Hi">email us</a></p>';
    const values = extractContacts(html, URL0, 'acme.example').map((c) => c.value);
    expect(values).toEqual(['privacy@acme.example', 'kumar@acme.example']);
  });

  it('ignores addresses in scripts, image names and plain marketing addresses', () => {
    const html = '<script>"grievance@acme.example"</script><img src="logo@2x.png"><p>hello@acme.example</p>';
    expect(extractContacts(html, URL0, 'acme.example')).toEqual([]);
  });

  it('takes a grievance form on the company domain only, over https', () => {
    const html = [
      '<a href="/grievance-form#top">Raise a grievance</a>',
      '<a href="https://forms.other.example/x">Data request form</a>',
      '<a href="http://acme.example/erase">Delete my data</a>',
      '<a href="https://help.acme.example/rights">Privacy request</a>',
      '<a href="/careers">Careers</a>',
    ].join(' ');
    expect(extractContacts(html, URL0, 'acme.example').map((c) => [c.channel, c.value])).toEqual([
      ['web_form', 'https://acme.example/grievance-form'],
      ['web_form', 'https://help.acme.example/rights'],
    ]);
  });

  it('keeps snippets short and finds at most 10 per page', () => {
    const many = Array.from({ length: 15 }, (_, i) => `<p>grievance${i}@acme.example</p>`).join('');
    const found = extractContacts(`<p>${'word '.repeat(400)}</p>${many}`, URL0, 'acme.example');
    expect(found).toHaveLength(10);
    for (const f of found) expect(f.snippet.length).toBeLessThanOrEqual(500);
  });
});
