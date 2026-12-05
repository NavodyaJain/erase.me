// Builds a static site from boards: `node scripts/boards/site.mjs <landing|product|support>`. The pages are the boards'
// own markup, filled in at build time. A page with tabs or questions (the landing page) also carries its template and
// class so it works in the browser. Nothing on these pages sends anything.
import fs from 'node:fs';
import path from 'node:path';
import { boardValues, readBoard, ROOT, Window } from './core.mjs';
import { runtime } from './runtime.mjs';
import { PAGES, SITES } from './sites.mjs';

const site = process.argv[2];
if (!SITES[site]) throw new Error(`usage: site.mjs <${Object.keys(SITES).join('|')}>`);
const out = path.join(ROOT, 'apps', site, 'dist');
fs.mkdirSync(out, { recursive: true });

const urlOf = (board) => {
  const page = PAGES[board];
  if (!page) return null;
  const [owner, file] = page;
  if (owner === 'app') return `${process.env.APP_URL ?? 'http://localhost:3000'}${file}`;
  const href = file === 'index.html' ? '/' : `/${file}`;
  return owner === site ? href : `${process.env[`${owner.toUpperCase()}_URL`] ?? `http://localhost:${SITES[owner].port}`}${href}`;
};

// Phones: the boards are drawn at 1440 wide and wrap by themselves; these rules stop what does not wrap from overflowing.
const RESPONSIVE = `*{box-sizing:border-box}img,svg{max-width:100%}
@media (max-width:760px){
  body{overflow-x:hidden}
  [style*="padding:0 32px"],[style*="padding:18px 32px"],[style*="padding:0 40px"]{padding-left:16px!important;padding-right:16px!important}
  [style*="flex:1 1 560px"],[style*="flex:2 1 560px"],[style*="flex:1 1 760px"],[style*="flex:1 1 480px"],[style*="flex:1 1 420px"]{flex-basis:100%!important;min-width:0!important}
  [style*="font-size:52px"],[style*="font-size:56px"]{font-size:34px!important;line-height:40px!important}
  [style*="grid-template-columns:repeat(4"]{grid-template-columns:repeat(2,minmax(0,1fr))!important}
  [style*="grid-template-columns:2fr"],[style*="grid-template-columns:120px"],[style*="grid-template-columns:40px"]{grid-template-columns:minmax(0,1fr)!important}
  nav,[data-nav]{flex-wrap:wrap}
}
.board-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99;max-width:calc(100% - 32px);padding:10px 16px;border-radius:8px;background:#0B1220;color:#fff;font:600 13px Inter,system-ui,sans-serif}
a:focus-visible,button:focus-visible{outline:2px solid #2F55F4;outline-offset:2px}`;

const window = new Window();
const { document } = window;

for (const [board, [owner, file]] of Object.entries(PAGES)) {
  if (owner !== site) continue;
  const b = readBoard(board);
  // Links between boards become links between pages. A link to a board that is not shipped goes nowhere and says so.
  const template = b.template.replace(/href="([A-Za-z]+)\.dc\.html(#[^"]*)?"/g, (_m, name, hash = '') => {
    const url = urlOf(name);
    return url ? `href="${url}${hash}"` : 'href="#" data-inert="1"';
  });
  const holder = document.createElement('div');
  holder.innerHTML = runtime.render(document, template, boardValues(b.script));
  const interactive = /\son[A-Z]\w*="\{\{/.test(b.template) || /\bonclick="\{\{/i.test(template);
  const code = interactive
    ? `<template id="board-template">${template}</template>
<script>
class DCLogic{constructor(p){this.props=p||{};this.state={}}setState(n){Object.assign(this.state,n);paint()}componentDidMount(){}renderVals(){return{}}}
${b.script}
const R=(${runtime.source})();
const board=new Component({});
const root=document.getElementById('board');
const source=document.getElementById('board-template').innerHTML;
let values;
function paint(){values=board.renderVals();root.innerHTML=R.render(document,source,values)}
root.addEventListener('click',e=>{const t=e.target.closest('[data-on]');if(!t)return;e.preventDefault();const f=R.value(values,t.getAttribute('data-on'),{});if(f)f()});
paint();board.componentDidMount();
</script>`
    : '';
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${b.title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>${b.style}
${RESPONSIVE}</style>
</head>
<body>
<div id="board">${holder.innerHTML}</div>
${code}
<script>
document.addEventListener('click',e=>{const t=e.target.closest('[data-inert],button');if(!t||t.closest('[data-on]'))return;e.preventDefault();
let n=document.querySelector('.board-toast');if(!n){n=document.createElement('div');n.className='board-toast';n.setAttribute('role','status');document.body.appendChild(n)}
n.textContent='Sample page. Nothing was sent.';clearTimeout(n.t);n.t=setTimeout(()=>n.remove(),3000)});
</script>
</body>
</html>
`;
  fs.writeFileSync(path.join(out, file), html);
}
console.log(`${site}: ${fs.readdirSync(out).length} page(s) in apps/${site}/dist`);
window.close();
