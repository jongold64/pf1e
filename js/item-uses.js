// Daily uses of magic items (pure functions, no page code): what an item's text says it can do so many times a day
// ("once per day", "three times per day", "3/day"), for so many rounds or minutes a day ("up to 10 rounds each day"), or
// with charges that come back each day ("has 5 charges, renewed each day"). These get tick boxes on the Character tab
// that New day clears. (Charges that don't come back, a staff's or a ring of the ram's, are equipment.js maxCharges.)

const WORDS = { once: 1, twice: 2, thrice: 3, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const N = '(\\d+|one|two|three|four|five|six|seven|eight|nine|ten)';
const num = s => WORDS[String(s).toLowerCase()] ?? Number(s);
const DAY = '(?:\\s*\\/\\s*day|\\s+(?:per|each|a|every)\\s+day)\\b';
// "once per day", "twice each day", "three times per day", "3 times/day", "3/day" ("1d4 times" doesn't count).
const TIMES = new RegExp(`(?<![\\w+-])(once|twice|thrice|${N}\\s+times|\\d+(?=\\s*\\/\\s*day))${DAY}`, 'gi');
// "up to 10 rounds each day", "for 1 minute per day".
const SPAN = new RegExp(`(?<![\\w+-])${N}\\s+(rounds?|minutes?)${DAY}`, 'gi');
// "has 5 charges, renewed each day", "has three charges per day", "contains four charges that recharge each day".
const CHARGES = new RegExp(`\\b(?:has|holds|contains|possesses|stores|with)\\s+${N}\\s+charges\\b(?:\\s+per\\s+day|[^.]{0,60}?\\b(?:renew|recharg|regenerat|replenish)\\w*[^.]{0,30}?\\b(?:each|every|per)\\s+(?:day|dawn|dusk))`, 'gi');

// Words that come just before a spell's name in item text: "as the haste spell", "cast fireball", "use the magic of
// the dimension door spell", "the benefits of heroism".
const CUE = /(?:\bas(?: per| with| though| if)?|\bcast(?:s|ing)?|\buse|\bbenefits? of|\beffects? of|\bmagic of|\bduplicates?|\bimposes?|\bcreates?|\bproduces?)\s+(?:the\s+|an?\s+)?$/i;

// The sentence around a match: from the last full stop (or semicolon) before it to the next after it.
function sentenceAt(text, start, end) {
  const before = Math.max(text.lastIndexOf('. ', start), text.lastIndexOf('; ', start));
  const after = text.slice(end).search(/[.;](\s|$)/);
  return text.slice(before < 0 ? 0 : before + 2, after < 0 ? text.length : end + after + 1).trim();
}

// The spell a sentence names (the longest name found just after a cue word, or just before " spell"), or ''.
// spellNames: spell names in lower case, longest first.
function spellIn(sentence, spellNames) {
  const low = sentence.toLowerCase();
  for (const name of spellNames) {
    let at = low.indexOf(name);
    while (at >= 0) {
      const end = at + name.length;
      const whole = !/\w/.test(low[at - 1] || '') && !/\w/.test(low[end] || '');
      if (whole && (CUE.test(low.slice(0, at)) || low.startsWith(' spell', end))) return name;
      at = low.indexOf(name, at + 1);
    }
  }
  return '';
}

const short = s => (s.length > 110 ? `${s.slice(0, 107).replace(/\s+\S*$/, '')}…` : s);
const title = s => s.replace(/(^|[\s/(-])(\w)/g, (_, a, c) => a + c.toUpperCase());

// What an item can use each day: [{ max, unit ('uses' | 'rounds' | 'minutes' | 'charges'), label, text }], in the order
// its text gives them. label: the spell the use casts (when spellNames, the spell names in lower case, are given), else
// ''. text: the sentence it's in, shortened. A sentence that gives the same limit twice counts once.
export function itemDailyUses(item, spellNames = []) {
  const text = String(item?.description || '').replace(/\s+/g, ' ');
  const names = [...spellNames].sort((a, b) => b.length - a.length);
  const found = [];
  const push = (m, max, unit) => {
    if (!(max > 0 && max <= 99)) return;
    if (found.some(f => m.index < f.end && f.start < m.index + m[0].length)) return;
    const sentence = sentenceAt(text, m.index, m.index + m[0].length);
    found.push({ start: m.index, end: m.index + m[0].length, max, unit, sentence });
  };
  for (const m of text.matchAll(CHARGES)) push(m, num(m[1]), 'charges');
  for (const m of text.matchAll(SPAN)) push(m, num(m[1]), /^min/i.test(m[2]) ? 'minutes' : 'rounds');
  for (const m of text.matchAll(TIMES)) push(m, num(m[2] || m[1].replace(/\s+times$/i, '')), 'uses');
  found.sort((a, b) => a.start - b.start);
  const out = [];
  for (const f of found) {
    if (out.some(o => o.sentence === f.sentence && o.max === f.max && o.unit === f.unit)) continue;
    out.push(f);
  }
  return out.map(({ max, unit, sentence }) => ({ max, unit, label: title(spellIn(sentence, names)), text: short(sentence) }));
}

// The daily uses of the items a character owns, each named for its item (and its spell, or a number, when the item has
// more than one): [{ key, name, max, unit, note, text, item, power }]. power: what the use does, to show beside its
// boxes (its spell, or for an item with more than one, its sentence). owned: [{ id, name, item, qty, where }] (where: the armor or
// weapon an ability is on). key: kept the same whatever the label, so ticks stay when the spell names load.
export function ownedItemUses(owned, spellNames = []) {
  const out = [];
  for (const { id, name, item, qty = 1, where = '' } of owned) {
    const uses = itemDailyUses(item, spellNames);
    uses.forEach((u, k) => {
      const tag = uses.length < 2 ? '' : u.label && uses.filter(x => x.label === u.label).length < 2 ? `: ${u.label}` : ` (${k + 1})`;
      out.push({ key: `item-${id}${where ? `-${where}` : ''}-${k}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        name: `${name}${where ? ` (on your ${where})` : ''}${tag}`, max: u.max * Math.max(1, qty), unit: u.unit,
        note: uses.length < 2 && u.label ? u.label : '', text: u.text, item: !where,
        power: u.label || (uses.length > 1 ? u.text : '') });
    });
  }
  return out;
}
