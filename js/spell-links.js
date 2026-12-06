// Other spells a spell's text names ("This spell functions like cure light wounds, except..."): found by name, so the
// spell's popup can open them (pure functions, no page code). The spell data keeps no italics, so names are matched in
// plain text. A name of two or more words counts wherever it appears ("lesser restoration" is "Restoration, Lesser").
// A one-word name is also an everyday word (light, fly, silence), so it counts only where the text plainly means the
// spell: "like haste", "as haste", "as the light spell", "the shield spell".

const cache = new WeakMap();
// Names that are also rules terms ("spell resistance", "returns to its true form", "a magic weapon", "a divination
// spell"): linked only after "like" or "as".
const CONTEXT_ONLY = new Set(['spell resistance', 'true form', 'energy drain', 'magic weapon', 'divination']);

// "Restoration, Lesser" -> ["restoration, lesser", "lesser restoration"].
const variants = name => {
  const n = name.toLowerCase();
  const m = n.match(/^(.+?), (.+)$/);
  return m ? [n, `${m[2]} ${m[1]}`] : [n];
};
const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// The spells' names as two patterns (several words; one word) and a lookup from a name to its spell's id.
function index(spells) {
  if (cache.has(spells)) return cache.get(spells);
  const byName = new Map();
  for (const s of spells) for (const v of variants(s.name)) if (!byName.has(v)) byName.set(v, s.id);
  const names = [...byName.keys()].sort((a, b) => b.length - a.length);
  const multi = names.filter(n => /\s/.test(n) && !CONTEXT_ONLY.has(n)).map(escapeRe);
  const single = names.filter(n => !/\s/.test(n) && n.length >= 3 && !CONTEXT_ONLY.has(n)).map(escapeRe);
  // After "like" or "as": the one-word names and the rules-term names.
  const context = [...single, ...[...CONTEXT_ONLY].filter(n => byName.has(n)).map(escapeRe)].sort((a, b) => b.length - a.length);
  const out = {
    byName,
    multi: multi.length ? new RegExp(`\\b(${multi.join('|')})\\b`, 'gi') : null,
    // "like haste", "as haste", "as the light spell", "the shield spell", "haste spell".
    single: single.length ? new RegExp(`\\b(?:(?:like|as)\\s+(?:the\\s+)?(${context.join('|')})\\b|(${single.join('|')})\\s+spells?\\b)`, 'gi') : null,
  };
  cache.set(spells, out);
  return out;
}

// The other spells a text names: [{ start, end, id }], in order and not overlapping, never the spell itself.
export function spellRefs(text, spells, selfId = '') {
  const t = String(text || '');
  const { byName, multi, single } = index(spells);
  const found = [];
  const add = (start, name) => {
    const id = byName.get(name.toLowerCase());
    if (!id || id === selfId) return;
    const end = start + name.length;
    if (!found.some(f => start < f.end && end > f.start)) found.push({ start, end, id });
  };
  if (multi) for (const m of t.matchAll(multi)) add(m.index, m[1]);
  if (single) for (const m of t.matchAll(single)) {
    const name = m[1] || m[2];
    add(m.index + m[0].toLowerCase().indexOf(name.toLowerCase()), name);
  }
  return found.sort((a, b) => a.start - b.start);
}

// A text as HTML with each spell it names as a link (link(id, shownText) gives that link's HTML); esc: the page's
// escaping.
export function linkSpells(text, spells, selfId, link, esc) {
  const t = String(text || '');
  let out = '', at = 0;
  for (const r of spellRefs(t, spells, selfId)) {
    out += esc(t.slice(at, r.start)) + link(r.id, t.slice(r.start, r.end));
    at = r.end;
  }
  return out + esc(t.slice(at));
}
