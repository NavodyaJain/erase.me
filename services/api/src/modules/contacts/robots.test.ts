import { describe, expect, it } from 'vitest';
import { parseRobots } from './robots.js';
import { USER_AGENT } from './safe-fetch.js';

describe('parseRobots', () => {
  it('uses the * group when there is none for us, and allows what nothing disallows', () => {
    const r = parseRobots('User-agent: *\nDisallow: /account\n', USER_AGENT);
    expect(r.allows('/privacy')).toBe(true);
    expect(r.allows('/account/settings')).toBe(false);
  });

  it('prefers a group named for our agent', () => {
    const r = parseRobots('User-agent: *\nDisallow: /\n\nUser-agent: EraseMe-ContactFinder\nAllow: /privacy\nDisallow: /\n', USER_AGENT);
    expect(r.allows('/privacy')).toBe(true);
    expect(r.allows('/grievance')).toBe(false);
  });

  it('lets the longest rule win, and Allow win a tie', () => {
    const r = parseRobots('User-agent: *\nDisallow: /legal\nAllow: /legal/privacy\nDisallow: /p\nAllow: /p\n', USER_AGENT);
    expect(r.allows('/legal/terms')).toBe(false);
    expect(r.allows('/legal/privacy')).toBe(true);
    expect(r.allows('/privacy')).toBe(true);
  });

  it('understands * and a final $', () => {
    const r = parseRobots('User-agent: *\nDisallow: /*.php$\nDisallow: /private*/x\n', USER_AGENT);
    expect(r.allows('/index.php')).toBe(false);
    expect(r.allows('/index.php?x=1')).toBe(true);
    expect(r.allows('/private-area/x')).toBe(false);
  });

  it('treats an empty Disallow and comments as allowing everything', () => {
    const r = parseRobots('# hello\nUser-agent: * # all\nDisallow:\n', USER_AGENT);
    expect(r.allows('/anything')).toBe(true);
  });

  it('shares rules across agents named together in one group', () => {
    const r = parseRobots('User-agent: other\nUser-agent: *\nDisallow: /grievance\n', USER_AGENT);
    expect(r.allows('/grievance')).toBe(false);
  });
});
