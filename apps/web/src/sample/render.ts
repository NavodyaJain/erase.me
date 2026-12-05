// Fills a sample screen's template (sc-for, sc-if, {{path}}) with sample values. The templates and values are this
// repository's own files; nothing from a person or from the network goes through here. Values are set as text and
// attributes, never parsed as markup.
type Values = Record<string, unknown>;

const lookup = (values: Values, scope: Values, path: string): unknown => {
  const [head = '', ...rest] = path.trim().split('.');
  let v: unknown = head in scope ? scope[head] : values[head];
  for (const key of rest) v = v === null || v === undefined ? v : (v as Values)[key];
  return v;
};
const fill = (text: string, values: Values, scope: Values): string => text.replace(/\{\{([^}]+)\}\}/g, (_m, p: string) => String(lookup(values, scope, p) ?? ''));
const bare = (text: string | null): string => /^\{\{([^}]+)\}\}$/.exec(text ?? '')?.[1] ?? '';

function walk(node: Node, into: Node, values: Values, scope: Values): void {
  if (node.nodeType === 3) {
    into.appendChild(document.createTextNode(fill(node.textContent ?? '', values, scope)));
    return;
  }
  if (node.nodeType !== 1) return;
  const source = node as Element;
  const tag = source.tagName.toLowerCase();
  if (tag === 'sc-for') {
    const list = lookup(values, scope, bare(source.getAttribute('list')));
    const as = source.getAttribute('as') ?? 'item';
    for (const item of Array.isArray(list) ? list : []) for (const child of Array.from(source.childNodes)) walk(child, into, values, { ...scope, [as]: item });
    return;
  }
  if (tag === 'sc-if') {
    if (lookup(values, scope, bare(source.getAttribute('value')))) for (const child of Array.from(source.childNodes)) walk(child, into, values, scope);
    return;
  }
  const el = source.namespaceURI === 'http://www.w3.org/2000/svg' ? document.createElementNS(source.namespaceURI, source.tagName) : document.createElement(tag);
  for (const a of Array.from(source.attributes)) {
    if (/^on/i.test(a.name) || a.name.startsWith('hint-')) continue;
    el.setAttribute(a.name, fill(a.value, values, scope));
  }
  for (const child of Array.from(source.childNodes)) walk(child, el, values, scope);
  into.appendChild(el);
}

export function renderBoard(template: string, values: Values): string {
  const source = document.createElement('template');
  source.innerHTML = template;
  const target = document.createElement('div');
  for (const child of Array.from(source.content.childNodes)) walk(child, target, values, {});
  return target.innerHTML;
}
