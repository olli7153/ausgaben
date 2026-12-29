// Führt zwei gleichzeitig geänderte Fassungen zusammen (Dreiwege-Abgleich).
// base = letzter gemeinsamer Stand, a = dieses Gerät, b = anderer Stand. Ändern beide denselben Wert, gilt a.
const isO = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

export function same(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (!isO(a) || !isO(b)) return false;
  const k = Object.keys(a).filter((q) => a[q] !== undefined), l = Object.keys(b).filter((q) => b[q] !== undefined);
  return k.length === l.length && k.every((q) => has(b, q) && same(a[q], b[q]));
}
const idList = (x) => Array.isArray(x) && x.length > 0 && x.every((e) => isO(e) && e.id !== undefined);
const monthList = (x) => Array.isArray(x) && x.length === 12 && x.every(isO);

// Zelle mit Einzelbeträgen (Ausgaben OLB): l = Beträge, d = wofür, k = Kennungen, o = Summe
const itemCell = (x) => isO(x) && Array.isArray(x.l);
function items(x) {
  if (!isO(x)) return [];
  if (Array.isArray(x.l)) return x.l.map((v, i) => ({id: x.k?.[i] ?? 'i' + i, v, d: x.d?.[i] || ''}));
  return typeof x.o === 'number' && x.o ? [{id: 'i0', v: x.o, d: ''}] : [];
}
function mergeCell(base, a, b) {
  const rest = (x) => { const r = {...(x || {})}; for (const k of ['l', 'd', 'k', 'o']) delete r[k]; return r; };
  const r = mergeObj(rest(base), rest(a), rest(b)), L = mergeIds(items(base), items(a), items(b));
  if (L.length) {
    r.l = L.map((x) => x.v); r.d = L.map((x) => x.d); r.k = L.map((x) => x.id);
    r.o = Math.round(L.reduce((s, x) => s + x.v, 0) * 100) / 100;
  }
  return r;
}
function mergeIds(base, a, b) {
  const map = (l) => new Map(l.map((x) => [x.id, x])), B = map(base), M = map(a), N = map(b), out = new Map();
  for (const id of new Set([...M.keys(), ...N.keys()])) {
    const v = merge3(B.get(id), M.get(id), N.get(id));
    if (v !== undefined) out.set(id, v);
  }
  // Reihenfolge: die geänderte gewinnt, neue Einträge der anderen Seite kommen hinter ihren Vorgänger
  const common = (l) => l.map((x) => x.id).filter((id) => B.has(id) && M.has(id) && N.has(id));
  const [p, q] = same(common(a), common(base)) ? [b, a] : [a, b];
  const ids = p.map((x) => x.id).filter((id) => out.has(id));
  q.forEach((x, i) => {
    if (!out.has(x.id) || ids.includes(x.id)) return;
    let j = i - 1; while (j >= 0 && !ids.includes(q[j].id)) j--;
    ids.splice(j < 0 ? 0 : ids.indexOf(q[j].id) + 1, 0, x.id);
  });
  return ids.map((id) => out.get(id));
}
function mergeObj(base, a, b) {
  const r = {}, o = isO(base) ? base : {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const v = merge3(o[k], a[k], b[k]);
    if (v !== undefined) r[k] = v;
  }
  return r;
}
export function merge3(base, a, b) {
  if (same(a, b)) return a;
  if (same(base, a)) return b;
  if (same(base, b)) return a;
  if (a === undefined) return b; // hier gelöscht, dort geändert: nichts verlieren
  if (b === undefined) return a;
  if (itemCell(a) || itemCell(b)) return mergeCell(base, isO(a) ? a : {}, isO(b) ? b : {});
  if (isO(a) && isO(b)) return mergeObj(base, a, b);
  if (monthList(a) && monthList(b)) return a.map((x, i) => merge3(base?.[i], x, b[i]));
  if ((idList(a) || !a.length) && (idList(b) || !b.length) && Array.isArray(a) && Array.isArray(b)) return mergeIds(idList(base) ? base : [], a, b);
  return a;
}
