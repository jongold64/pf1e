// Magic items' effects: which Active effects (effects.js BUFFS) a magic item you own gives while you wear or hold it, for
// the "From your magic items" list on the Active effects card. The catalog entries made for an item (ref.item = its name)
// are its bonuses; the core items' entries and the spells some items give are listed here.
import { BUFFS, buffById } from './effects.js';

// The core items' catalog entries (effects.js, which have no ref.item), by item id.
const CORE = {
  'belt-of-giant-strength': 'belt-str', 'belt-of-incredible-dexterity': 'belt-dex', 'belt-of-mighty-constitution': 'belt-con',
  'headband-of-vast-intelligence': 'headband-int', 'headband-of-inspired-wisdom': 'headband-wis', 'headband-of-alluring-charisma': 'headband-cha',
  'ring-of-protection': 'ring-of-protection', 'amulet-of-natural-armor': 'amulet-of-natural-armor', 'cloak-of-resistance': 'cloak-of-resistance',
  'ring-of-resistance': 'ring-of-resistance',
  'bracers-of-armor': 'bracers-of-armor', 'boots-of-striding-and-springing': 'boots-of-striding',
  // Ioun stones listed one by one (Adventurer's Guide): the core stones' effects.
  'dusty-rose-prism-normal-ioun-stone': 'ioun-dusty-rose', 'deep-red-sphere-normal-ioun-stone': 'ioun-deep-red',
  'incandescent-blue-sphere-normal-ioun-stone': 'ioun-incandescent-blue', 'pale-blue-rhomboid-normal-ioun-stone': 'ioun-pale-blue',
  'pink-rhomboid-normal-ioun-stone': 'ioun-pink', 'pink-and-green-sphere-normal-ioun-stone': 'ioun-pink-and-green',
  'scarlet-and-blue-sphere-normal-ioun-stone': 'ioun-scarlet-and-blue', 'pale-green-prism-normal-ioun-stone': 'ioun-pale-green',
  'dark-blue-rhomboid-normal-ioun-stone': 'ioun-dark-blue',
};

// Items that give a spell's benefits: always (bracers of falcon's aim), or `when` used (offered switched off).
const SPELLS = {
  'bracers-of-falcons-aim': [{ buff: 'aspect-of-the-falcon' }],
  'boots-of-speed': [{ buff: 'haste', when: 'when you click your heels (10 rounds a day)' }],
  'mithral-full-plate-of-speed': [{ buff: 'haste', when: 'when activated (10 rounds a day)' }],
  'drums-of-haste': [{ buff: 'haste', when: 'when played (DC 20 Perform)' }],
  'rod-of-alertness': [{ buff: 'prayer', when: 'when planted and willed to alertness' }],
  'suzerain-scepter': [{ buff: 'good-hope', when: 'once a day, on command' }],
  'war-drums-of-savagery': [{ buff: 'rage', when: 'while the drums are beaten' }],
  'book-of-marvelous-recipes': [{ buff: 'heroes-feast', when: 'after eating the meal it helps cook' }],
  'juggernauts-pauldrons': [{ buff: 'enlarge-person', when: 'on command' }, { buff: 'deadly-juggernaut', when: 'after you kill a foe (3 times a day)' }],
  'drinking-horn-of-bottomless-valor': [{ buff: 'enlarge-person', when: 'after drinking 2 or 3 charges' }, { buff: 'heroism', when: 'after drinking 3 charges' }],
};

// Items that change a weapon or armor instead of you: where they're counted.
export const ATTACHED = {
  'effortless-lace': 'It merges with a one-handed piercing or slashing melee weapon: check Effortless lace on that weapon on the Weapons tab (its price is added there, so don’t also add it here).',
};

// An ioun stone's color, from its catalog name ("Ioun stone: pink and green sphere" -> "pink and green").
const iounColor = buff => buff.name.replace(/^.*?:\s*/, '').replace(/\s*\(.*\)$/, '').split(' ').slice(0, -1).join(' ');

// What an item gives, as rows: { key, buff } (one effect), or { key: 'pick', choices } (a belt of physical might: you
// choose which two abilities); `when`: only sometimes (starts switched off).
export function itemEffects(item, option) {
  const name = item.name.toLowerCase();
  // (By the item's id where two items share a name: Brawling armor and Brawling weapons.)
  let catalog = BUFFS.filter(b => b.ref?.item && (b.ref.id ? b.ref.id === item.id : b.ref.item.toLowerCase() === name));
  // Ioun stones: the stone's color is the option bought.
  if (name.startsWith('ioun stone')) {
    catalog = BUFFS.filter(b => b.id.startsWith('ioun-') && iounColor(b) === String(option || '').toLowerCase());
  }
  const rows = [];
  if (catalog.length > 1) rows.push({ key: 'pick', choices: catalog.map(b => b.id) });
  else if (catalog.length) rows.push({ key: catalog[0].id, buff: catalog[0].id, ...(catalog[0].when ? { when: catalog[0].when } : {}) });
  if (CORE[item.id]) rows.push({ key: CORE[item.id], buff: CORE[item.id] });
  for (const x of SPELLS[item.id] || []) rows.push({ key: x.buff, ...x });
  return rows.filter(r => (r.choices || [r.buff]).every(id => buffById.has(id)));
}

// The effect a row gives with the item's choices: the chosen one of a `pick` row.
export const rowBuff = (row, entry) => (row.choices ? (row.choices.includes(entry.pick) ? entry.pick : row.choices[0]) : row.buff);

// The amount an item's effect gives: a "+4" belt's +4 (the option bought), or the item's caster level for a spell.
export function itemAmount(buff, item, option) {
  if (buff.levels) {
    const n = Number(String(option || '').replace(/^\+/, ''));
    return buff.levels.includes(n) ? n : buff.levels[0];
  }
  return Math.min(20, Math.max(1, Number(item.cl) || 1));
}

// Whether a row is counted now: the item is worn (not unchecked: entry.off), and a `when` row is switched on (entry.on).
export const rowOn = (row, entry) => !entry.off && (!row.when || (entry.on || []).includes(row.key));

// The effects your magic items give now, as buffs ({ id, cl, label }) to add to the ones you switched on.
// The same effect twice at the same amount (two pairs of boots of speed) counts once.
export function itemBuffs(entries = [], itemsById) {
  if (!itemsById) return [];
  const out = [];
  const seen = new Set();
  for (const e of entries) {
    const item = itemsById.get(e.id);
    if (!item) continue;
    const itemName = `${item.name}${e.option || e.where ? ` (${[e.option, e.where && `on your ${e.where}`].filter(Boolean).join(', ')})` : ''}`;
    for (const row of itemEffects(item, e.option)) {
      if (!rowOn(row, e)) continue;
      const buff = buffById.get(rowBuff(row, e));
      const cl = itemAmount(buff, item, e.option);
      if (seen.has(`${buff.id}|${cl}`)) continue;
      seen.add(`${buff.id}|${cl}`);
      out.push({ id: buff.id, cl, label: buff.group === 'item' ? itemName : `${itemName}: ${buff.name.toLowerCase()}` });
    }
  }
  return out;
}

// The special abilities on the armor and shield you wear and on your weapons, as entries like magic items' ({ id, option,
// on }), with `ref` ('armor:<j>', 'shield:<j>', 'weapon:<i>:<j>') and `where` (what they're on). Weapon abilities' bonuses
// only apply while you wield it, so they are all switched on by hand (catalog `when`).
export function abilityEntries(state, weaponsById) {
  const of = (list, ref, where) => (list || []).map((a, j) => ({ id: a.id, ...(a.option ? { option: a.option } : {}), ...(a.on ? { on: a.on } : {}), ref: `${ref}:${j}`, where }));
  return [...(state.armorId ? of(state.armorAbilities, 'armor', 'armor') : []), ...(state.shieldId ? of(state.shieldAbilities, 'shield', 'shield') : []),
    ...state.weapons.flatMap((w, i) => of(w.abilities, `weapon:${i}`, weaponsById?.get(w.id)?.name.toLowerCase() || 'weapon'))];
}

// The magic on the armor and shield you wear and on your weapons, for the Active effects card: enhancement bonuses and the
// special abilities that work without a switch (flaming: already counted in the weapon's damage). Abilities with a bonus to
// count (shadow armor's Stealth) come through itemBuffs instead. armor, shield: the worn ones' data records.
// Returns labels: "+1 flaming Longsword: +1 enhancement on attack and damage, flaming".
export function gearMagic(state, { armor = null, shield = null, weaponsById = null, itemsById = null } = {}) {
  const out = [];
  const plain = list => (list || []).filter(a => { const item = itemsById?.get(a.id); return !item || !itemEffects(item, a.option).length; })
    .map(a => `${a.name.toLowerCase()}${a.option ? ` (${a.option})` : ''}`);
  const add = (name, enh, what, abilities) => {
    const parts = [enh > 0 ? `+${enh} enhancement ${what}` : '', ...plain(abilities)].filter(Boolean);
    if (parts.length) out.push(`${enh > 0 ? `+${enh} ` : ''}${name}: ${parts.join(', ')}`);
  };
  if (armor) add(armor.name, state.armorEnh || 0, 'to armor bonus', state.armorAbilities);
  if (shield) add(shield.name, state.shieldEnh || 0, 'to shield bonus', state.shieldAbilities);
  for (const w of state.weapons || []) {
    const weapon = weaponsById?.get(w.id);
    if (weapon) add(weapon.name, w.enh || 0, 'on attack and damage', w.abilities);
  }
  return out;
}
