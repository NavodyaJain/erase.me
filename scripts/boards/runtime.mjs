// The template language of the boards, in one self-contained function so the same code runs at build time and, for a
// page with tabs, in the browser.
function create() {
  const value = (vals, path, scope) => {
    const parts = path.trim().split('.');
    let v = parts[0] in scope ? scope[parts[0]] : vals[parts[0]];
    for (let i = 1; i < parts.length && v != null; i++) v = v[parts[i]];
    return v;
  };
  const fill = (text, vals, scope) => text.replace(/\{\{([^}]+)\}\}/g, (_m, p) => String(value(vals, p, scope) ?? ''));
  const bare = (text) => /^\{\{([^}]+)\}\}$/.exec(text || '')?.[1];

  const walk = (doc, node, into, vals, scope, trail) => {
    if (node.nodeType === 3) {
      into.appendChild(doc.createTextNode(fill(node.textContent, vals, scope)));
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.tagName.toLowerCase();
    if (tag === 'sc-for') {
      const listPath = bare(node.getAttribute('list'));
      const as = node.getAttribute('as');
      (value(vals, listPath, scope) || []).forEach((item, i) => {
        for (const child of node.childNodes) walk(doc, child, into, vals, { ...scope, [as]: item }, { ...trail, [as]: `${trail[listPath.split('.')[0]] || listPath}.${i}` });
      });
      return;
    }
    if (tag === 'sc-if') {
      if (value(vals, bare(node.getAttribute('value')), scope)) for (const child of node.childNodes) walk(doc, child, into, vals, scope, trail);
      return;
    }
    const el = node.namespaceURI === 'http://www.w3.org/2000/svg' ? doc.createElementNS(node.namespaceURI, node.tagName) : doc.createElement(tag);
    for (const a of node.attributes) {
      if (/^on/i.test(a.name)) {
        const p = bare(a.value);
        if (p) {
          const [head, ...rest] = p.split('.');
          el.setAttribute('data-on', [trail[head] || head, ...rest].join('.'));
        }
        continue;
      }
      if (a.name.startsWith('hint-')) continue;
      el.setAttribute(a.name, fill(a.value, vals, scope));
    }
    for (const child of node.childNodes) walk(doc, child, el, vals, scope, trail);
    into.appendChild(el);
  };

  const render = (doc, template, vals) => {
    const source = doc.createElement('div');
    source.innerHTML = template;
    const target = doc.createElement('div');
    for (const child of source.childNodes) walk(doc, child, target, vals, {}, {});
    return target.innerHTML;
  };
  return { render, value };
}

export const runtime = { ...create(), source: create.toString() };
