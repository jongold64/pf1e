// Spells a class gets without choosing them (pure functions, no page code):
// - An oracle adds every cure spell, or every inflict spell, to her spells known as soon as she can cast it (the choice
//   is made at 1st level), and her mystery's bonus spells at 2nd level and every two levels after (Advanced Player's
//   Guide). Neither counts against her spells known.
// - A cleric or warpriest can lose a prepared spell to cast a cure spell (inflict for an evil one) of the same level or
//   lower: spontaneous casting. A good one uses cure, an evil one inflict, a neutral one chooses (Core Rulebook,
//   Advanced Class Guide).
// The cure spells are those with "cure" in the name, the inflict spells those with "inflict" (on the class's list).

export const HEALING_CLASSES = { oracle: 'known', cleric: 'spontaneous', warpriest: 'spontaneous' };

// The cure or inflict spells on a class's list: [spell], lowest level first.
export function healingSpells(spells, classId, kind = 'cure') {
  const word = kind === 'inflict' ? /\binflict\b/i : /\bcure\b/i;
  return spells.filter(s => s.levels?.[classId] !== undefined && word.test(s.name))
    .sort((a, b) => a.levels[classId] - b.levels[classId] || a.name.localeCompare(b.name));
}

// Cure or inflict for a class: the one chosen (choices: { [classId]: 'cure' | 'inflict' }), else by alignment (an
// evil character inflict, any other cure). Whether the character may choose: an oracle always (at 1st level), a
// cleric or warpriest only when neutral on good and evil.
export function healingKind(classId, alignment = '', choices = {}) {
  const evil = /E$/.test(alignment), good = /G$/.test(alignment);
  const canChoose = classId === 'oracle' || !(evil || good);
  const kind = canChoose && ['cure', 'inflict'].includes(choices[classId]) ? choices[classId] : evil ? 'inflict' : 'cure';
  return { kind, canChoose };
}

// A spell by the name a book's list gives it: "lesser restoration" is "Restoration, Lesser" in the spell data.
export function spellByName(spells, name) {
  const want = String(name).toLowerCase().trim();
  const flip = n => { const m = n.match(/^(.+?), (.+)$/); return m ? `${m[2]} ${m[1]}` : n; };
  return spells.find(s => s.name.toLowerCase() === want || flip(s.name).toLowerCase() === want) || null;
}

// A mystery's bonus spells ("detect undead (2nd), lesser restoration (4th), ..."): [{ spell, classLevel }].
export function mysterySpells(bonusText, spells) {
  return [...String(bonusText || '').matchAll(/([^,(]+?)\s*\((\d+)(?:st|nd|rd|th)\)/g)]
    .map(m => ({ spell: spellByName(spells, m[1]), classLevel: Number(m[2]) })).filter(x => x.spell);
}

// The spells an oracle knows for free at her class level, able to cast spells up to maxLevel:
// [{ spell, level (spell level), why }]. kind: 'cure' or 'inflict'. mysteryText: her mystery's bonus spells.
export function oracleFreeSpells(spells, { classLevel, maxLevel, kind = 'cure', mystery = '', mysteryText = '' }) {
  const out = healingSpells(spells, 'oracle', kind).filter(s => s.levels.oracle <= maxLevel)
    .map(s => ({ spell: s, level: s.levels.oracle, why: `every oracle knows the ${kind} spells` }));
  for (const { spell, classLevel: at } of mysterySpells(mysteryText, spells)) {
    if (at > classLevel || out.some(x => x.spell.id === spell.id)) continue;
    // A mystery spell is cast as an oracle spell of half the class level it comes at (2nd: 1st-level, 4th: 2nd...).
    out.push({ spell, level: at / 2, why: `${mystery} mystery spell (oracle level ${at})` });
  }
  return out;
}
