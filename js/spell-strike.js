// Spell combat and spellstrike, for every class and archetype that has them: casting a spell while attacking (spell
// combat: every attack -2, a full-round action) and delivering a touch spell through a weapon attack (spellstrike).
// Pure functions: the weapon rows that use them are in tab-weapons.js.
//
// spellStrikeRules(counts, archetypes): counts [{ cls: { id }, level }], archetypes { class id: [archetype ids] }.
// Returns { cls (the class whose spells are used), combat, strikes, curse } or null:
//   combat: null, or { level, weapons (a WEAPON_KINDS key), improved, greater (have improved / greater spell combat) }
//   strikes: [{ from (level), weapons (a WEAPON_KINDS key), kinds: the spell attacks it can deliver }], those reached
//   curse: Hexcrafter's accursed strike (curse spells, touch or not, can be delivered by spellstrike).
// Core magus: spell combat at 1st (a light or one-handed melee weapon), improved at 8th, greater at 14th; spellstrike
// at 2nd with any melee weapon, for melee touch spells (ray spells too with the Close Range arcana: the caller adds it).

// The weapons each can use. w: a weapon record (with its group sized for the wielder).
export const WEAPON_KINDS = {
  'one-hand-melee': w => ['light', 'one-handed'].includes(w.group),
  melee: w => w.group !== 'ranged',
  ranged: w => w.group === 'ranged',
  thrown: w => !!w.thrown || (w.group === 'ranged' && !w.firearm && !/bow|sling|blowgun/i.test(w.name || '')),
  unarmed: w => w.id === 'unarmed-strike' || w.group === 'unarmed',
};
const TOUCH = ['melee touch'];
const RANGED_TOUCH = ['ranged touch'];

export function spellStrikeRules(counts = [], archetypes = {}) {
  const lv = id => counts.find(c => c.cls.id === id)?.level || 0;
  const has = (cls, id) => (archetypes[cls] || []).includes(id);
  const magus = lv('magus');
  if (magus) {
    const a = id => has('magus', `magus-${id}`);
    let combat = { from: 1, weapons: 'one-hand-melee', improvedAt: 8, greaterAt: 14 };
    if (a('armored-battlemage')) combat = null;
    else if (a('skirnir')) combat = { from: 8, weapons: 'one-hand-melee', improvedAt: 14, greaterAt: 0 };
    else if (a('eldritch-archer')) combat.weapons = 'ranged';
    else if (a('mindblade')) combat = { ...combat, weapons: 'melee', greaterAt: 0 };
    if (combat && a('magic-warrior')) combat = { ...combat, improvedAt: 14, greaterAt: 0 };
    if (combat && a('eldritch-scion')) combat = { ...combat, improvedAt: 14, greaterAt: 18 };
    if (combat && a('myrmidarch')) combat = { ...combat, improvedAt: 0, greaterAt: 0 };
    let strikes = [{ from: 2, weapons: 'melee', kinds: TOUCH }];
    if (a('puppetmaster') || a('sigilus') || a('spellblade')) strikes = [];
    else if (a('eldritch-archer')) strikes = [{ from: 2, weapons: 'ranged', kinds: RANGED_TOUCH }];
    else if (a('card-caster')) strikes = [{ from: 2, weapons: 'thrown', kinds: [...TOUCH, ...RANGED_TOUCH] }];
    else if (a('esoteric')) strikes = [{ from: 1, weapons: 'unarmed', kinds: TOUCH }];
    else if (a('iron-ring-striker') || a('jistkan-artificer')) strikes = [{ from: 2, weapons: 'unarmed', kinds: TOUCH }];
    if (a('myrmidarch')) strikes.push({ from: 4, weapons: 'ranged', kinds: RANGED_TOUCH });
    return finish('magus', magus, combat, strikes, a('hexcrafter'));
  }
  // Phantom blade (spiritualist): spell combat and, from 2nd, spellstrike, with her phantom weapon.
  const spiritualist = lv('spiritualist');
  if (spiritualist && has('spiritualist', 'spiritualist-phantom-blade')) {
    return finish('spiritualist', spiritualist, { from: 1, weapons: 'one-hand-melee', improvedAt: 0, greaterAt: 0 },
      [{ from: 2, weapons: 'melee', kinds: TOUCH }], false);
  }
  // Arrowsong minstrel (bard, 6th): ranged touch spells through a ranged weapon attack; no spell combat.
  const bard = lv('bard');
  if (bard >= 6 && has('bard', 'bard-arrowsong-minstrel')) return finish('bard', bard, null, [{ from: 6, weapons: 'ranged', kinds: RANGED_TOUCH }], false);
  return null;
}
function finish(cls, level, combat, strikes, curse) {
  const c = combat && level >= combat.from ? { level, weapons: combat.weapons,
    improved: !!combat.improvedAt && level >= combat.improvedAt, greater: !!combat.greaterAt && level >= combat.greaterAt } : null;
  const s = strikes.filter(x => level >= x.from);
  return c || s.length ? { cls, level, combat: c, strikes: s, curse } : null;
}

// The spell attacks a weapon can deliver by spellstrike (rules: spellStrikeRules's; closeRange: the magus arcana, ray
// spells through melee weapons too): [] when it can't.
export function strikeKinds(rules, weapon, closeRange = false) {
  const kinds = new Set();
  for (const s of rules?.strikes || []) {
    if (!WEAPON_KINDS[s.weapons](weapon)) continue;
    s.kinds.forEach(k => kinds.add(k));
    if (closeRange && s.weapons === 'melee') kinds.add('ranged touch');
  }
  return [...kinds];
}

// A weapon's spell combat and spellstrike attacks. a: weaponAttack's result for it; on: the Spell combat switch is on
// (its -2 already in a's numbers); kinds: strikeKinds for it; spellKind: the chosen spell's attack ('melee touch',
// 'ranged touch', 'curse', or '' with none chosen); ranged: a ranged weapon (its touch attack is a ranged one).
// Returns null, or { combat: true / false, attacks (the weapon's), spell (the spell's attack bonus), spellstrike }:
// - spell combat with this weapon: every attack -2, and one more at -2 for the spell; by spellstrike (when it can go
//   through this weapon) at the weapon's highest bonus, otherwise a touch attack (melee: BAB + Str; ranged: BAB + Dex).
// - spellstrike alone (no spell combat with this weapon): cast the spell, and its free attack is made with the weapon
//   at its highest bonus, no penalty.
export function spellCombatAttacks(a, { combat = false, on = false, kinds = [], spellKind = '', ranged = false } = {}) {
  const fits = kinds.length && (!spellKind || kinds.includes(spellKind) || (spellKind === 'curse'));
  if (!combat && !fits) return null;
  const pen = combat ? (on ? 0 : -2) : (on ? 2 : 0);
  const attacks = a.attacks.map(x => x + pen);
  if (fits) return { combat, attacks: combat ? attacks : [], spell: attacks[0], spellstrike: true };
  const p = a.parts || {};
  const touch = a.babs[0] + (ranged ? (p.abilityMod || 0) : (p.strMod || 0)) + (p.sizeAttack || 0) + (p.effectAttack || 0) + pen;
  return { combat, attacks, spell: touch, spellstrike: false };
}
