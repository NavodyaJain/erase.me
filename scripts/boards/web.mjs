// Makes the user app's sample screens from the boards: `node scripts/boards/web.mjs`. It writes the page content of each
// board (without the board's own navigation, which the app's frame draws) and, apart from it, the sample values the
// content is filled with, so real data can take their place later.
import fs from 'node:fs';
import { boardValues, readBoard, ROOT, Window } from './core.mjs';

// screen: [phone board, desktop board, roadmap item that replaces the sample data]
const SCREENS = {
  money: ['Money', 'DesktopMoney', '2.1 (money)'],
  exposure: ['KYC', 'DesktopKYC', '2.3 (risk) and 2.4 (Aadhaar map)'],
  aliases: ['Leak', 'DesktopLeak', '2C (aliases)'],
  registry: ['Registry', 'DesktopRegistry', '10.3 (registry)'],
  contactVerified: ['ContactVerified', 'DesktopContactVerified', '1.9 (contacts)'],
  contactNone: ['ContactNone', 'DesktopContactNone', '1.9 and 3A.7 (no verified contact)'],
  contactSearching: ['ContactSearching', 'DesktopContactSearching', '3A.1 (contact queue)'],
  contactAdd: ['ContactAdd', 'DesktopContactAdd', '3A.7 (add a contact)'],
  contactStale: ['ContactStale', 'DesktopContactStale', '3A.4 and 3A.8 (stale, report a wrong contact)'],
};

const ROUTES = {
  Home: '/overview', Desktop: '/overview', CompanyList: '/overview', Money: '/money', KYC: '/exposure', Leak: '/aliases', Registry: '/registry',
  Tracker: '/requests', Approve: '/requests/review', Connect: '/connect',
  ContactVerified: '/contacts/verified', ContactNone: '/contacts/none', ContactSearching: '/contacts/searching', ContactAdd: '/contacts/add', ContactStale: '/contacts/stale',
};
for (const [name, route] of Object.entries({ ...ROUTES })) ROUTES[`Desktop${name}`] = route;
ROUTES.DesktopMoney = '/money';

// Words on controls that would do something in a product that had the feature. Here they do nothing and say so.
const ACTIONS = /^(\+\s*)?(cancel( link)?|request( deletion)?|block alias|send \d+ requests?|export list|new alias( for a signup)?|learn why|report|save|send|submit|add|copy|open the form|download|use this|look for|tell us)/i;

const window = new Window();
const { document } = window;

const style = (el) => el.getAttribute('style') ?? '';
const setStyle = (el, css) => el.setAttribute('style', css);

function content(board, desktop) {
  const b = readBoard(board);
  const holder = document.createElement('div');
  holder.innerHTML = b.template.replace(/<!--[\s\S]*?-->/g, '');
  const root = holder.firstElementChild;
  let parts = [...root.children];
  if (desktop) {
    parts = parts.filter((el) => !/flex:\s*0 0 248px/.test(style(el)));
  } else {
    parts = parts.filter((el) => !(el.innerHTML.includes('{{nav}}') || /height:76px/.test(style(el)) || el.tagName === 'NAV'));
    if (parts[0]) setStyle(parts[0], style(parts[0]).replace(/flex:1;min-height:0;overflow:hidden;/, '').replace(/padding:(56|48)px 20px 0/, 'padding:0'));
  }
  const out = document.createElement('div');
  for (const part of parts) out.appendChild(part);

  for (const el of [...out.querySelectorAll('a')]) {
    const target = /^([A-Za-z]+)\.dc\.html/.exec(el.getAttribute('href') ?? '')?.[1];
    const words = el.textContent.trim();
    const route = target ? ROUTES[target] : undefined;
    if (route && !ACTIONS.test(words)) el.setAttribute('href', route);
    else toButton(el);
  }
  // Controls the boards draw as plain boxes: a fixed height, centred text and nothing inside but words and an icon.
  for (const el of [...out.querySelectorAll('div, span')]) {
    if (/min-height:(36|40|44|48|52)px/.test(style(el)) && /justify-content:center/.test(style(el)) && el.textContent.trim() && !el.querySelector('div, a, button')) toButton(el);
  }
  return out.innerHTML.replace(/\n\s*\n/g, '\n').trim();
}

function toButton(el) {
  const button = document.createElement('button');
  button.setAttribute('type', 'button');
  button.setAttribute('data-inert', '1');
  for (const a of el.attributes) if (a.name !== 'href') button.setAttribute(a.name, a.value);
  setStyle(button, `font-family:inherit;cursor:pointer;${/border:/.test(style(el)) ? '' : 'border:0;'}${/background/.test(style(el)) ? '' : 'background:transparent;'}${style(el)}`);
  while (el.firstChild) button.appendChild(el.firstChild);
  el.replaceWith(button);
}

const templates = {};
const data = {};
for (const [screen, [phone, desktop, item]] of Object.entries(SCREENS)) {
  templates[screen] = { phone: content(phone, false), desktop: content(desktop, true) };
  data[screen] = { item, phone: values(phone), desktop: values(desktop) };
}
function values(board) {
  const { nav: _nav, inboxes: _inboxes, ...rest } = boardValues(readBoard(board).script);
  return JSON.parse(JSON.stringify(rest).replace(/"([A-Za-z]+)\.dc\.html"/g, (_m, n) => JSON.stringify(ROUTES[n] ?? '#')));
}
// The Overview's panels for features that are not built use the same values as the Home and desktop overview boards.
const home = boardValues(readBoard('Home').script);
const desk = boardValues(readBoard('Desktop').script);
const overview = {
  item: '2.1 (amounts), 2.3 and 2.4 (documents), 2C (aliases)',
  // Only the alias action: the other things to do are worked out from real companies.
  alias: (({ title, sub, cta, d }) => ({ title, sub, cta, d }))(home.actions.at(-1)),
  subscriptions: desk.subs,
  documents: desk.docs,
};

const header = '// Made from the design boards by scripts/boards/web.mjs. Do not edit by hand.\n';
fs.writeFileSync(`${ROOT}apps/web/src/sample/templates.ts`, `${header}export const TEMPLATES = ${JSON.stringify(templates, null, 2)} as const;\n`);
fs.writeFileSync(
  `${ROOT}apps/web/src/sample/data.ts`,
  `${header}// SAMPLE DATA: invented, fictional values and never the user's own. This is the one place they live. Each entry names the
// roadmap item whose real data replaces it. The proof pack (roadmap 7.1) has no values: its button does nothing yet.
export const SAMPLE = ${JSON.stringify(data, null, 2)} as const;

export const SAMPLE_OVERVIEW = ${JSON.stringify(overview, null, 2)} as const;
`,
);
console.log(Object.entries(templates).map(([k, v]) => `${k} ${v.phone.length}/${v.desktop.length}`).join(', '));
window.close();
