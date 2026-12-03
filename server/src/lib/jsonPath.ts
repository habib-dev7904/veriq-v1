/**
 * Minimal path resolver: "choices.0.message.content", "data.items[0].text".
 * "$" returns the whole value. Returns undefined when any segment is missing.
 */
export function getPath(root: unknown, path: string): unknown {
  const p = path.trim();
  if (p === '$' || p === '') return root;
  const segments = p.replace(/\[(\d+)\]/g, '.$1').replace(/^\$\./, '').split('.').filter(Boolean);
  let cur: unknown = root;
  for (const seg of segments) {
    if (cur === null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[seg];
  }
  return cur;
}
