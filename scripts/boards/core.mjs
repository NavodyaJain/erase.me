// Reads the design boards (docs/design/source/*.dc.html), so shipped screens can be made from the boards themselves
// instead of being copied by hand. A board is a template (sc-for, sc-if, {{path}}) and a small class that gives its values.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const require = createRequire(`${ROOT}apps/web/package.json`);
export const { Window } = require('happy-dom');

/**
 * Wording the boards use that the product must not: unhedged claims (PRD 4.4), and addresses that are not on example.com
 * (the repository holds fictional data only). Applied to every board before anything is made from it.
 */
export const REWORDS = [
  [/\b(\d[\d,]*) companies hold your data/g, '$1 companies likely hold your data'],
  [/Company scoreboard, built from real requests sent through Erase\.me\./g, 'Company scoreboard. Sample figures, as reported by users.'],
  [/>honored</g, '>reported erased<'],
  [/>Honored</g, '>Reported erased<'],
  [/Honored means the company confirmed deletion in writing\./g, 'Reported erased means a user recorded that the company confirmed it.'],
  [/Who honors deletion/g, 'How companies respond'],
  [/TicketLy shared your email/g, 'TicketLy may have shared your email'],
  [/See every company that holds your data\./g, 'See the companies that may hold your data.'],
  [/Then make them delete it\./g, 'Then ask them to delete it.'],
  [/(?<!likely )companies hold your data/g, 'companies likely hold your data'],
  [/<\/span> companies hold your data/g, '</span> companies may hold your data'],
  [/who holds your data/g, 'who may hold your data'],
  [/who has your details/g, 'who may have your details'],
  [/who has your data/g, 'who may have your data'],
  [/every company that has your data/g, 'companies that may have your data'],
  [/who leaked it/g, 'who may have leaked it'],
  [/'Leaked'/g, "'May have leaked'"],
  [/Money leaks/g, 'Money'],
  [/Leak trace/g, 'Alias trace'],
  [/Likely leak found/g, 'Possibly shared'],
  [/@gmail\.com/g, '@example.com'],
  [/@alias\.erase\.me/g, '@alias.example.com'],
  [/\bleaked your email\b/g, 'may have shared your email'],
];

export function readBoard(name) {
  let s = fs.readFileSync(`${ROOT}docs/design/source/${name}.dc.html`, 'utf8').replace(/\r\n/g, '\n');
  for (const [re, to] of REWORDS) s = s.replace(re, to);
  const inner = s.slice(s.indexOf('<x-dc>') + 6, s.indexOf('</x-dc>'));
  const helmet = /<helmet>([\s\S]*?)<\/helmet>/.exec(inner)?.[1] ?? '';
  const template = inner.replace(/<helmet>[\s\S]*?<\/helmet>/, '').trim();
  const script = /<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/.exec(s)?.[1] ?? 'class Component extends DCLogic {}';
  const title = /<title>([^<]*)<\/title>/.exec(s)?.[1] ?? 'Erase.me';
  const style = [...helmet.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
  return { name, title, style, template, script };
}

export function boardValues(script) {
  const DCLogic = class {
    constructor(props = {}) {
      this.props = props;
      this.state = {};
    }
    setState() {}
    renderVals() {
      return {};
    }
  };
  const Component = new Function('DCLogic', `${script}\nreturn Component;`)(DCLogic);
  return new Component({}).renderVals();
}
