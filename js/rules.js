// Pathfinder 1e rules math. No page code here, so these functions can be tested on their own.

import { acWithEffects } from './effects.js';

export const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

export const ABILITY_NAMES = {
  str: 'Strength', dex: 'Dexterity', con: 'Constitution',
  int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma',
};

// Core Rulebook point-buy costs for scores 7-18 (before racial adjustments).
export const POINT_COSTS = { 7: -4, 8: -2, 9: -1, 10: 0, 11: 1, 12: 2, 13: 3, 14: 5, 15: 7, 16: 10, 17: 13, 18: 17 };
export const MIN_SCORE = 7;
export const MAX_SCORE = 18;

export const BUDGETS = [
  { points: 10, label: 'Low fantasy (10)' },
  { points: 15, label: 'Standard fantasy (15)' },
  { points: 20, label: 'High fantasy (20)' },
  { points: 25, label: 'Epic fantasy (25)' },
  // Scores typed in by hand (rolled, or given by the GM): no points counted.
  { points: 'custom', label: 'Custom (enter scores: rolled or given)' },
];
// The base scores allowed: point buy 7-18; entered by hand 3-25.
export const CUSTOM_MIN = 3;
export const CUSTOM_MAX = 25;
export const scoreRange = budget => (budget === 'custom' ? [CUSTOM_MIN, CUSTOM_MAX] : [MIN_SCORE, MAX_SCORE]);

// Size modifier to AC and attack rolls.
export const SIZE_AC = { Fine: 8, Diminutive: 4, Tiny: 2, Small: 1, Medium: 0, Large: -1, Huge: -2 };

export function abilityModifier(score) {
  return Math.floor((score - 10) / 2);
}

export function pointsSpent(baseScores) {
  return ABILITIES.reduce((sum, a) => sum + POINT_COSTS[baseScores[a]], 0);
}

// Racial adjustments for this race. `flexibleChoice` is the ability that gets +2
// for races like human that let the player choose.
export function racialAdjustments(race, flexibleChoice) {
  const adj = Object.fromEntries(ABILITIES.map(a => [a, 0]));
  if (!race) return adj;
  for (const [a, v] of Object.entries(race.ability_modifiers || {})) adj[a] += v;
  // flexibleChoice is one ability, or two for Dual Talent (an alternate trait: +2 to two different abilities).
  const picks = [flexibleChoice].flat().filter(a => ABILITIES.includes(a));
  if (race.flexible_ability_bonus && !race.dual_talent && picks[0]) adj[picks[0]] += 2;
  if (race.dual_talent) [...new Set(picks)].slice(0, 2).forEach(a => { adj[a] += 2; });
  return adj;
}

export function finalScores(baseScores, race, flexibleChoice) {
  const adj = racialAdjustments(race, flexibleChoice);
  return Object.fromEntries(ABILITIES.map(a => [a, baseScores[a] + adj[a]]));
}

export function hitDieSize(cls) {
  return parseInt(String(cls.hit_die).replace(/^d/i, ''), 10);
}

// Turns strings like "+2" or "-1" from the class tables into numbers.
function signedNumber(s) {
  const n = parseInt(String(s ?? '').replace(/\s/g, ''), 10);
  return Number.isNaN(n) ? 0 : n;
}

// Every character gets +1 to an ability score at these levels.
export const INCREASE_LEVELS = [4, 8, 12, 16, 20];

// Per-ability total of the level-based +1 increases reached by `level`.
// `choices` lists the ability picked at each of INCREASE_LEVELS; an empty entry adds nothing.
export function levelIncreases(level, choices = []) {
  const inc = Object.fromEntries(ABILITIES.map(a => [a, 0]));
  INCREASE_LEVELS.forEach((lv, i) => {
    if (level >= lv && ABILITIES.includes(choices[i])) inc[choices[i]] += 1;
  });
  return inc;
}

// Hit points gained after 1st level use the fixed average: half the die plus 1 (d8 -> 5).
export function averageHpPerLevel(cls) {
  return hitDieSize(cls) / 2 + 1;
}
// Hit points a level gives before Constitution: the full hit die at 1st level (index 0), the average after that; with the
// Max HP house rule (maxHp), the full hit die at every level.
export const hpForLevel = (cls, index, maxHp = false) => (index === 0 || maxHp ? hitDieSize(cls) : averageHpPerLevel(cls));

// Iterative attacks as shown on a character sheet, e.g. [11, 6, 1] -> "+11/+6/+1".
export function formatBab(bab) {
  return bab.map(b => (b >= 0 ? `+${b}` : `${b}`)).join('/');
}

// Ability each class casts with, taken from its "Spells" rules text ("must have a ___ score equal to at least 10 + the spell level").
export const CASTING_ABILITY = {
  alchemist: 'int', antipaladin: 'cha', arcanist: 'int', bard: 'cha', bloodrager: 'cha',
  cleric: 'wis', druid: 'wis', hunter: 'wis', inquisitor: 'wis', investigator: 'int', magus: 'int',
  oracle: 'cha', paladin: 'cha', ranger: 'wis', shaman: 'wis', skald: 'cha', sorcerer: 'cha',
  summoner: 'cha', warpriest: 'wis', witch: 'int', wizard: 'int',
  // Classes from later books (Foundry data).
  medium: 'cha', mesmerist: 'cha', occultist: 'int', psychic: 'int', spiritualist: 'wis', 'summoner-unchained': 'cha',
};

// Classes with a monk's AC bonus and unarmed strike table.
export const MONK_IDS = ['monk', 'monk-unchained'];

// Classes with one extra slot per spell level they can cast (1st and up). The class tables in the
// data don't include these. `optional` slots depend on a choice the player makes.
export const EXTRA_SLOTS = {
  cleric: { name: 'Domain', optional: false },
  shaman: { name: 'Spirit magic', optional: false },
  wizard: { name: 'School', optional: true, label: 'Specialist wizard (not a universalist)', default: true },
  druid: { name: 'Domain', optional: true, label: 'Chose a domain for Nature Bond', default: false },
};

// Arcanist spells prepared (Advanced Class Guide, Table: Arcanist Spells Prepared), by class level, from spell
// level 0 up. The data build keeps only the spells-per-day table, so this is entered by hand.
export const ARCANIST_PREPARED = [
  [4, 2], [5, 2], [5, 3], [6, 3, 1], [6, 4, 2], [7, 4, 2, 1], [7, 5, 3, 2], [8, 5, 3, 2, 1], [8, 5, 4, 3, 2],
  [9, 5, 4, 3, 2, 1], [9, 5, 5, 4, 3, 2], [9, 5, 5, 4, 3, 2, 1], [9, 5, 5, 4, 4, 3, 2], [9, 5, 5, 4, 4, 3, 2, 1],
  [9, 5, 5, 4, 4, 4, 3, 2], [9, 5, 5, 4, 4, 4, 3, 2, 1], [9, 5, 5, 4, 4, 4, 3, 3, 2], [9, 5, 5, 4, 4, 4, 3, 3, 2, 1],
  [9, 5, 5, 4, 4, 4, 3, 3, 3, 2], [9, 5, 5, 4, 4, 4, 3, 3, 3, 3],
];

// Bonus spells per day from a high casting ability (Core Rulebook Table 1-3). None for level 0.
export function bonusSpells(abilityMod, spellLevel) {
  if (spellLevel < 1 || abilityMod < spellLevel) return 0;
  return Math.floor((abilityMod - spellLevel) / 4) + 1;
}

// Spells per day for a class at `level`, or null for classes that never cast.
// `scores` are final ability scores; `extraSlot` turns on an optional EXTRA_SLOTS entry.
// Each row: { spellLevel, base, bonus, extra, total, known, canCast }. `base` and `known` are null
// when the class table has no number for that spell level (e.g. a sorcerer's cantrips per day).
// knownChange: added to each spells known number (a crossblooded sorcerer: -1, not below 0).
// diminished: Diminished Spellcasting (kensai...): one fewer spell per day of each level from 1st; a level left at 0 is
// cast only with bonus spells.
export function spellsPerDay({ cls, level, scores, extraSlot = false, knownChange = 0, diminished = false }) {
  const ability = CASTING_ABILITY[cls.id];
  if (!ability) return null;
  const row = cls.progression[level - 1];
  const perDay = row.spells_per_day || {};
  const known = row.spells_known || {};
  const firstLevel = cls.progression.find(r => r.spells_per_day)?.level;
  const mod = abilityModifier(scores[ability]);
  const slot = EXTRA_SLOTS[cls.id];
  const hasExtra = !!slot && (!slot.optional || extraSlot);

  const prepared = cls.id === 'arcanist' ? Object.fromEntries((ARCANIST_PREPARED[level - 1] || []).map((n, sl) => [sl, n])) : {};
  const spellLevels = [...new Set([...Object.keys(perDay), ...Object.keys(known), ...Object.keys(prepared)])]
    .map(Number).sort((a, b) => a - b);
  const rows = spellLevels.map(sl => {
    const canCast = scores[ability] >= 10 + sl;
    const base = perDay[sl] === undefined || perDay[sl] === null ? null : diminished && sl >= 1 ? Math.max(0, perDay[sl] - 1) : perDay[sl];
    const bonus = canCast && base !== null ? bonusSpells(mod, sl) : 0;
    // extraSlot can be a count (a Thassilonian specialist's two school slots).
    const extra = canCast && base !== null && hasExtra && sl >= 1 ? (typeof extraSlot === 'number' ? extraSlot : 1) : 0;
    return {
      spellLevel: sl,
      base,
      bonus,
      extra,
      total: base === null ? null : (canCast ? base + bonus + extra : 0),
      known: known[sl] === undefined || known[sl] === null ? null : Math.max(0, known[sl] + knownChange),
      prepared: prepared[sl] ?? null,
      canCast,
    };
  });
  return { ability, score: scores[ability], firstLevel, extraSlotName: hasExtra ? slot.name : null, rows };
}

// Levels in each class, in the order the classes were first taken: [{ cls, level }].
// `classLevels` is the character's class at each level, e.g. [fighter, fighter, rogue].
export function classCounts(classLevels) {
  const out = [];
  for (const cls of classLevels) {
    const entry = out.find(e => e.cls.id === cls.id);
    if (entry) entry.level += 1;
    else out.push({ cls, level: 1 });
  }
  return out;
}

// Attack bonuses from a total base attack bonus: an extra attack at +6, +11 and +16 (e.g. 11 -> [11, 6, 1]).
export function babList(total) {
  const out = [total];
  for (let b = total - 5; b > 0 && out.length < 4; b -= 5) out.push(b);
  return out;
}

// Everything the results panel shows. A single-class character can be given as { cls, level }; a
// multiclass one as `classLevels` (the class at each level, first level first).
// Base attack bonus and base saves add up across classes (Core Rulebook, Multiclassing). HP is the first
// class's full hit die at 1st level, then the average for each later level's class.
// favoredHp is true if the favored class bonus goes to HP; it counts only levels in the favored class
// (`favoredClassId`, which defaults to the first class). favoredPicks (from favoredChoices in race-options.js), if
// given, is the choice at each level instead ('hp', 'skill', 'option' or null).
// featBonuses holds the numbers feats add ({ hp, fort, ref, will, dodgeAc }, see featEffects in feats.js).
// gear is what worn armor and a shield do (armorEffects in armor.js); leave it out for no armor.
// Ability score increases from class levels, gained as if through level advancement: the dragon disciple's ability
// boosts (Str +2 at 2nd and 4th, Con +2 at 6th, Int +2 at 8th). counts: [{ cls, level }].
export function classAbilityBoosts(counts) {
  const out = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
  const dd = Math.max(0, ...counts.filter(e => e.cls.id === 'dragon-disciple').map(e => e.level));
  out.str += (dd >= 2 ? 2 : 0) + (dd >= 4 ? 2 : 0);
  out.con += dd >= 6 ? 2 : 0;
  out.int += dd >= 8 ? 2 : 0;
  return out;
}

export function characterStats({ race, cls, level = 1, classLevels = null, favoredClassId = null, baseScores,
                                 flexibleChoice, increases = [], favoredHp = false, favoredPicks = null, featBonuses = {}, gear = null,
                                 effects = null, size: sizeNow = null, uncanny = null, maxHp = false, abilityHurt = null }) {
  const levels = classLevels || Array.from({ length: level }, () => cls);
  const total = levels.length;
  const counts = classCounts(levels);
  const g = { armorBonus: 0, shieldBonus: 0, maxDex: null, ...gear };
  const fb = { hp: 0, fort: 0, ref: 0, will: 0, dodgeAc: 0, ...featBonuses };
  const racial = finalScores(baseScores, race, flexibleChoice);
  const inc = levelIncreases(total, increases);
  const boosts = classAbilityBoosts(counts);
  for (const a of ABILITIES) inc[a] = (inc[a] || 0) + boosts[a];
  // Active effects (effects.js effectTotals): ability bonuses, saves, hit points, AC by type; others are passed on as `fx`.
  const fx = { ac: {}, attack: 0, damage: 0, fort: 0, ref: 0, will: 0, init: 0, speed: 0, skills: 0, checks: 0, cmb: 0, cmd: 0, hp: 0, ...effects };
  // Ability drain lowers the score; ability damage leaves it and takes 1 off the modifier for every 2 points
  // (ability-damage.js; abilityHurt: { str: { damage, drain } }).
  const hurt = abilityHurt || {};
  const scores = Object.fromEntries(ABILITIES.map(a => [a, racial[a] + inc[a] + (fx[a] || 0) - (hurt[a]?.drain || 0)]));
  const mod = Object.fromEntries(ABILITIES.map(a => [a, abilityModifier(scores[a]) - Math.floor((hurt[a]?.damage || 0) / 2)]));
  const rowFor = e => e.cls.progression[e.level - 1];
  const sum = key => counts.reduce((n, e) => n + (rowFor(e)[key] || 0), 0);

  // Full hit die at 1st level, the average after that (every level full with Max HP). A Con penalty can't make a level
  // give less than 1 HP.
  let hp = 0;
  levels.forEach((c, i) => { hp += Math.max(1, hpForLevel(c, i, maxHp) + mod.con); });
  const favored = favoredClassId || levels[0]?.id;
  if (favoredPicks) hp += favoredPicks.filter(p => p === 'hp').length;
  else if (favoredHp) hp += levels.filter(c => c.id === favored).length;
  hp += fb.hp + fx.hp;

  // Monks add Wis (if positive) plus their monk-level AC bonus, but only with no armor and no shield.
  let classAc = 0;
  const monk = counts.find(e => MONK_IDS.includes(e.cls.id));
  if (monk && !g.armor && !g.shield) {
    classAc = Math.max(0, mod.wis) + signedNumber(rowFor(monk).other?.['AC Bonus']);
  }
  const size = SIZE_AC[sizeNow || race?.size] ?? 0;
  // Armor's max Dex caps a Dex bonus to AC; a Dex penalty always applies.
  const dexAc = g.maxDex === null ? mod.dex : Math.min(mod.dex, g.maxDex);
  // Racial natural armor (kept when flat-footed, lost against touch) and racial dodge bonuses.
  const raceAc = racialAc(race);
  const dodge = fb.dodgeAc + raceAc.dodge;
  // Flat-footed, stunned, blinded...: no Dex bonus (a penalty stays) and no dodge bonuses.
  const noDex = (fx.flags || []).includes('noDexAc');
  const acFx = noDex ? Object.fromEntries(Object.entries(fx.ac).filter(([t]) => t !== 'dodge')) : fx.ac;
  const acParts = acWithEffects({ armor: g.armorBonus, shield: g.shieldBonus, natural: raceAc.natural, dex: noDex ? Math.min(0, dexAc) : dexAc,
                                  dodge: noDex ? 0 : dodge, other: size + classAc }, acFx);
  const bab = counts.reduce((n, e) => n + rowFor(e).bab[0], 0);

  return {
    level: total,
    classCounts: counts,
    increases: inc,
    scores,
    mod,
    // Ability damage and drain by ability ({ str: 4 }), for showing beside the scores.
    damage: Object.fromEntries(ABILITIES.filter(a => hurt[a]?.damage).map(a => [a, hurt[a].damage])),
    drain: Object.fromEntries(ABILITIES.filter(a => hurt[a]?.drain).map(a => [a, hurt[a].drain])),
    hp,
    bab: babList(bab),
    fort: sum('fort') + mod.con + fb.fort + fx.fort,
    ref: sum('ref') + mod.dex + fb.ref + fx.ref,
    will: sum('will') + mod.wis + fb.will + fx.will,
    ac: acParts.ac,
    dexAc,
    naturalArmor: acParts.naturalPart,
    // Touch loses armor, shield and natural armor; flat-footed loses a Dex bonus and dodge bonuses (a Dex penalty
    // still applies), unless uncanny dodge (a class feature) keeps them.
    touch: acParts.touch,
    flatFooted: uncanny && !noDex ? acParts.ac : acParts.flatFooted,
    fx,
    // The pieces of AC, for the Details popup (acBreakdown).
    acInfo: { armor: g.armorBonus, shield: g.shieldBonus, armorPart: acParts.armorPart, shieldPart: acParts.shieldPart,
              natural: raceAc.natural, dex: dexAc, dexMod: mod.dex, maxDex: g.maxDex, size, classAc, featDodge: fb.dodgeAc,
              raceDodge: raceAc.dodge, wis: mod.wis, uncanny: uncanny && !noDex ? uncanny : null },
  };
}

// Everything that adds to AC, named, with what counts for touch and flat-footed AC (Details popup on the Race card).
// stats: from characterStats; names: { armor, shield (worn item names), race, monk (monk class name) };
// effects: active effect bonuses to AC ({ source, type, value }). Returns { rows: [{ label, ac, touch, flat, note? }],
// totals: { ac, touch, flat } } where touch / flat are null for a piece that doesn't count there.
const NOT_TOUCH = new Set(['armor', 'shield', 'natural armor', 'natural armor enhancement']);
export function acBreakdown(stats, names = {}, effects = []) {
  const i = stats.acInfo;
  const rows = [];
  const add = (label, value, { touch = true, flat = true, note = '' } = {}) => {
    if (!value && !note) return;
    rows.push({ label, ac: value, touch: touch ? value : null, flat: flat ? value : null, note });
  };
  add('Base', 10);
  if (i.armor) add(`Armor: ${names.armor || 'worn armor'}`, i.armor, { touch: false });
  if (i.shield) add(`Shield: ${names.shield || 'shield'}`, i.shield, { touch: false });
  // Uncanny dodge keeps the Dex bonus (and so dodge bonuses) when flat-footed.
  const keep = !!i.uncanny;
  add(`Dexterity modifier`, i.dex, { flat: keep || i.dex < 0, note: [i.maxDex !== null && i.dexMod > i.maxDex ? `Dex ${i.dexMod >= 0 ? '+' : ''}${i.dexMod}, capped by armor` : '',
    keep ? `kept when flat-footed: uncanny dodge (${i.uncanny}), dodge bonuses too` : ''].filter(Boolean).join('; ') });
  add('Size', i.size);
  if (i.natural) add(`Natural armor (${names.race || 'race'})`, i.natural, { touch: false });
  if (i.featDodge) add('Feat: Dodge', i.featDodge, { flat: keep });
  if (i.raceDodge) add(`Dodge bonus (${names.race || 'race'})`, i.raceDodge, { flat: keep });
  if (i.classAc) add(`${names.monk || 'Monk'} AC bonus (Wis + class)`, i.classAc);
  for (const e of effects) {
    add(`Effect: ${e.source}`, e.value, { touch: !NOT_TOUCH.has(e.type), flat: keep || !(e.type === 'dodge' && e.value > 0), note: `${e.type} bonus` });
  }

  // What the stacking rules take off: same-type effects, and armor / shield / natural armor bonuses that compete.
  const listed = (col, f) => rows.reduce((n, r) => n + (f(r) ?? 0), 0);
  const fix = (label, target) => {
    const d = { ac: target.ac - listed('ac', r => r.ac), touch: target.touch - listed('touch', r => r.touch), flat: target.flat - listed('flat', r => r.flat) };
    if (d.ac || d.touch || d.flat) rows.push({ label, ac: d.ac, touch: d.touch, flat: d.flat });
  };
  fix('Bonuses of the same type do not stack (the highest counts)', { ac: stats.ac, touch: stats.touch, flat: stats.flatFooted });
  return { rows, totals: { ac: stats.ac, touch: stats.touch, flat: stats.flatFooted } };
}

// CMB and CMD, named (Details popup). Mirrors combatManeuvers: CMB = BAB (monk levels count for a monk's) + Str (or Dex
// with Agile Maneuvers) + special size modifier + attack roll bonuses from effects; CMD = 10 + BAB + Str + Dex + size
// + the AC bonuses that count against touch attacks (dodge, deflection, a monk's AC bonus...).
export function maneuverBreakdown(stats, size, haveFeats = [], effects = []) {
  const { cmb, cmd } = combatManeuvers(stats, size, haveFeats);
  const sizeMod = -(SIZE_AC[size] ?? 0);
  const bab = stats.bab[0];
  const monk = (stats.classCounts || []).find(e => e.cls.id === 'monk' && e.level >= 3);
  const cmbBab = monk ? bab - monk.cls.progression[monk.level - 1].bab[0] + monk.level : bab;
  const agile = haveFeats.includes('Agile Maneuvers') && stats.mod.dex > stats.mod.str;
  const cmbRows = [{ label: monk ? 'Base attack bonus (monk levels count in full)' : 'Base attack bonus', value: cmbBab },
    { label: agile ? 'Dexterity modifier (Agile Maneuvers)' : 'Strength modifier', value: agile ? stats.mod.dex : stats.mod.str }];
  if (sizeMod) cmbRows.push({ label: 'Size', value: sizeMod });
  for (const e of effects.filter(x => x.target === 'attack' || x.target === 'cmb')) {
    cmbRows.push({ label: `Effect: ${e.source}`, value: e.value, note: `${e.type} bonus${e.target === 'attack' ? ' on attack rolls' : ''}` });
  }
  const i = stats.acInfo;
  const cmdRows = [{ label: 'Base', value: 10, text: '10' }, { label: 'Base attack bonus', value: bab }, { label: 'Strength modifier', value: stats.mod.str },
    { label: 'Dexterity modifier', value: i.dex, note: i.maxDex !== null && i.dexMod > i.maxDex ? 'capped by armor' : '' }];
  if (sizeMod) cmdRows.push({ label: 'Size', value: sizeMod });
  if (i.featDodge) cmdRows.push({ label: 'Feat: Dodge', value: i.featDodge });
  if (i.raceDodge) cmdRows.push({ label: 'Racial dodge bonus', value: i.raceDodge });
  if (i.classAc) cmdRows.push({ label: 'Monk AC bonus', value: i.classAc });
  for (const e of effects.filter(x => (x.target === 'ac' && !NOT_TOUCH.has(x.type)) || x.target === 'cmd')) {
    cmdRows.push({ label: `Effect: ${e.source}`, value: e.value, note: `${e.type} bonus` });
  }
  for (const [rows, total] of [[cmbRows, cmb], [cmdRows, cmd]]) {
    const listed = rows.reduce((n, r) => n + r.value, 0);
    if (listed !== total) rows.push({ label: 'Bonuses of the same type do not stack (the highest counts)', value: total - listed });
  }
  return { cmb, cmd, cmbRows, cmdRows };
}

// Everything that adds to initiative, named (Details popup): Dex, Improved Initiative, the best trait bonus, effects.
export function initiativeBreakdown(stats, haveFeats = [], traits = [], effects = []) {
  const lines = [{ label: 'Dexterity modifier', value: stats.mod.dex }];
  if (haveFeats.includes('Improved Initiative')) lines.push({ label: 'Feat: Improved Initiative', value: 4 });
  const withTrait = traits.filter(t => t.effects?.initiative).sort((a, b) => b.effects.initiative - a.effects.initiative);
  withTrait.forEach((t, i) => lines.push({ label: `Trait: ${t.name}`, value: i === 0 ? t.effects.initiative : 0,
                                           note: i === 0 ? '' : `+${t.effects.initiative}, does not stack with another trait bonus` }));
  for (const e of effects) lines.push({ label: `Effect: ${e.source}`, value: e.value, note: `${e.type} bonus` });
  const listed = effects.reduce((n, e) => n + e.value, 0);
  if (listed !== (stats.fx?.init || 0)) lines.push({ label: 'Effects of the same type do not stack', value: (stats.fx?.init || 0) - listed });
  return { lines, total: lines.reduce((n, l) => n + l.value, 0) };
}

// Everything that adds to one saving throw ('fort' | 'ref' | 'will'), named, for the Details popup: each class's base
// save, the ability modifier, Great Fortitude / Lightning Reflexes / Iron Will, the best trait bonus (trait bonuses
// don't stack) and active effects (effectTotal is their total after stacking). Returns { lines: [{ label, value, note? }], total }.
const SAVE_INFO = { fort: ['con', 'Constitution', 'Great Fortitude'], ref: ['dex', 'Dexterity', 'Lightning Reflexes'],
                    will: ['wis', 'Wisdom', 'Iron Will'] };
// extra: other lines ({ label, value }), such as a crossblooded archetype's -2 on Will.
export function saveBreakdown({ save, counts, mod, featNames = [], traits = [], effects = [], effectTotal = 0, extra = [] }) {
  const [ability, abilityName, feat] = SAVE_INFO[save];
  const lines = counts.map(e => ({ label: `${e.cls.name} ${e.level} base save`, value: e.cls.progression[e.level - 1][save] || 0 }));
  lines.push({ label: `${abilityName} modifier`, value: mod[ability] });
  if (featNames.includes(feat)) lines.push({ label: `Feat: ${feat}`, value: 2 });
  const withTrait = traits.filter(t => t.effects?.saves?.[save]).sort((a, b) => b.effects.saves[save] - a.effects.saves[save]);
  withTrait.forEach((t, i) => lines.push({ label: `Trait: ${t.name}`, value: i === 0 ? t.effects.saves[save] : 0,
                                           note: i === 0 ? '' : `+${t.effects.saves[save]}, does not stack with another trait bonus` }));
  lines.push(...extra);
  for (const e of effects) lines.push({ label: `Effect: ${e.source}`, value: e.value, note: `${e.type} bonus` });
  const listed = effects.reduce((n, e) => n + e.value, 0);
  if (listed !== effectTotal) lines.push({ label: 'Effects of the same type do not stack', value: effectTotal - listed });
  return { lines, total: lines.reduce((n, l) => n + l.value, 0) };
}

// Current hit points: `current` is what was saved (null = full); it can't be above the maximum (e.g. after the
// character loses a level or Con).
export function currentHp(current, max) {
  return current === null || current === undefined ? max : Math.min(current, max);
}

// Applying damage (negative) or healing (positive): healing stops at the maximum.
export function changeHp(current, max, amount) {
  return Math.min(max, currentHp(current, max) + amount);
}

// Ways to have hit points above the maximum (the Hit points card's Xtra-HP popup): temporary hit points from spells and
// class features. formula(cl, hd) gives the dice to roll (null: type the amount in).
export const TEMP_HP_SOURCES = [
  { id: 'aid', name: 'Aid', kind: 'spell', usesCl: true, formula: cl => `1d8+${Math.min(10, cl)}`,
    text: '1d8 + caster level (max +10) temporary hit points for 1 minute per level; also +1 morale on attacks and saves against fear.' },
  { id: 'false-life', name: 'False life', kind: 'spell', usesCl: true, formula: cl => `1d10+${Math.min(10, cl)}`,
    text: '1d10 + caster level (max +10) temporary hit points for 1 hour per level.' },
  { id: 'greater-false-life', name: 'False life, greater', kind: 'spell', usesCl: true, formula: cl => `2d10+${Math.min(20, cl)}`,
    text: '2d10 + caster level (max +20) temporary hit points for 1 hour per level.' },
  { id: 'greater-heroism', name: 'Heroism, greater', kind: 'spell', usesCl: true, formula: cl => `${Math.min(20, cl)}`,
    text: 'Temporary hit points equal to the caster level (max 20), for 1 minute per level; also +4 morale on attacks, saves and skills.' },
  { id: 'divine-power', name: 'Divine power', kind: 'spell', usesCl: true, formula: cl => `${cl}`,
    text: '1 temporary hit point per caster level, for 1 round per level.' },
  { id: 'death-knell', name: 'Death knell', kind: 'spell', formula: () => '1d8',
    text: '1d8 temporary hit points (and +2 Str, +1 caster level) for 10 minutes per Hit Die of the creature that died.' },
  { id: 'vampiric-touch', name: 'Vampiric touch', kind: 'spell', formula: null,
    text: 'Temporary hit points equal to the damage the touch dealt (type it in), for 1 hour.' },
  { id: 'unchained-rage', name: 'Rage (unchained barbarian)', kind: 'class feature', usesHd: true, formula: (cl, hd) => `${2 * hd}`,
    text: 'Temporary hit points equal to 2 × Hit Dice while raging; lost first, and gone when the rage ends.' },
  { id: 'custom', name: 'Other', kind: 'other', formula: null,
    text: 'Any other source of temporary hit points (an item, a feat, a GM ruling): name it and type the amount.' },
];

// Adds temporary hit points ([{ id, name, amount }]). Temporary hit points from the same source don't stack: the higher
// amount stays. Different sources add up.
export function addTempHp(temps, { id, name, amount }) {
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  if (!n) return temps;
  const same = temps.find(t => t.id === id);
  if (same) return temps.map(t => (t.id === id ? { ...t, name, amount: Math.max(t.amount, n) } : t));
  return [...temps, { id, name, amount: n }];
}

// Damage (negative) or healing (positive) with temporary hit points: damage comes off temporary hit points first;
// healing never restores them and stops at the maximum, except that with Spirit Boost (an oracle's Life mystery
// revelation, spiritBoost = the oracle's level) healing past the maximum becomes temporary hit points, up to the
// oracle's level. Returns { current (null = full), temps }.
export function applyHp({ current, max, temps = [], amount, spiritBoost = 0 }) {
  let hp = currentHp(current, max);
  let left = temps.map(t => ({ ...t }));
  if (amount < 0) {
    let dmg = -amount;
    for (const t of left) {
      const take = Math.min(t.amount, dmg);
      t.amount -= take;
      dmg -= take;
    }
    left = left.filter(t => t.amount > 0);
    hp -= dmg;
  } else if (amount > 0) {
    const over = hp + amount - max;
    hp = Math.min(max, hp + amount);
    if (spiritBoost > 0 && over > 0) left = addTempHp(left, { id: 'spirit-boost', name: 'Spirit Boost', amount: Math.min(spiritBoost, over) });
  }
  return { current: hp >= max ? null : hp, temps: left };
}

// What 0 or fewer hit points means (Core Rulebook, Injury and Death): 0 disabled, below 0 dying, and dead at a
// negative amount equal to the Constitution score.
export function hpStatus(hp, conScore) {
  if (hp <= -conScore) return 'dead';
  if (hp < 0) return 'dying';
  if (hp === 0) return 'disabled';
  return '';
}

// Channel energy for each class that has it (Core Rulebook cleric and paladin, antipaladin, warpriest; holy vindicator
// levels add to the cleric's). Returns [{ source, energy, level, dice, dc, uses }]: dice = (effective cleric level + 1) / 2
// d6, DC 10 + half the effective level + Cha (+2 Improved Channel), uses per day 3 + Cha for a cleric, or half the lay
// on hands / touch of corruption / fervor uses for the others (2 of those per channel).
const CHANNEL_ITEMS = { 'phylactery-of-positive-channeling': 'positive', 'phylactery-of-negative-channeling': 'negative' };
export function channelEnergy(stats, haveFeats = []) {
  const counts = stats.classCounts || [];
  const lv = id => counts.find(e => e.cls.id === id)?.level || 0;
  const cha = stats.mod.cha;
  const out = [];
  // Extra Channel: two more channels a day (a paladin's or warpriest's four more lay on hands or fervor, used only to
  // channel, come to the same), for each time it's taken (more than once only with the house rule).
  const extra = 2 * haveFeats.filter(f => f === 'Extra Channel').length;
  const add = (source, energy, level, uses) => {
    if (level < 1) return;
    out.push({ source, energy, level, dice: `${Math.ceil(level / 2)}d6`, items: [], itemTags: [], uses: Math.max(0, uses) + extra,
               dc: 10 + Math.floor(level / 2) + cha + (haveFeats.includes('Improved Channel') ? 2 : 0) });
  };
  if (lv('cleric')) add('Cleric', 'positive or negative', lv('cleric') + lv('holy-vindicator'), 3 + cha);
  if (lv('paladin') >= 4) add('Paladin', 'positive', lv('paladin'), Math.floor((Math.floor(lv('paladin') / 2) + cha) / 2));
  if (lv('antipaladin') >= 4) add('Antipaladin', 'negative', lv('antipaladin'), Math.floor((Math.floor(lv('antipaladin') / 2) + cha) / 2));
  if (lv('warpriest') >= 4) add('Warpriest', 'positive or negative', lv('warpriest') - 3,
                               Math.floor((Math.floor(lv('warpriest') / 2) + stats.mod.wis) / 2));
  // Channel like a cleric from a chosen ability (an oracle's Life mystery Channel revelation, a shaman's Life spirit):
  // positive energy at that class level, 1 + Cha times a day. stats.channelFrom: [{ source, level }] (app.js).
  for (const c of stats.channelFrom || []) add(c.source, 'positive', c.level, 1 + cha);
  // A worn phylactery of positive (or negative) channeling: +2d6 when channeling that energy (Core Rulebook).
  // stats.channelItems: the ids of the magic items worn (app.js).
  for (const c of out) {
    for (const [id, energy] of Object.entries(CHANNEL_ITEMS)) {
      if (!(stats.channelItems || []).includes(id) || !c.energy.includes(energy)) continue;
      c.dice = `${Math.ceil(c.level / 2) + 2}d6`;
      c.items = [...(c.items || []), `+2d6 from a phylactery of ${energy} channeling${c.energy === energy ? '' : ` (when channeling ${energy} energy)`}`];
      c.itemTags = [...(c.itemTags || []), `+2d6 phylactery${c.energy === energy ? '' : ` (${energy})`}`];
    }
  }
  return out;
}

// Lay on hands (paladin) and touch of corruption (antipaladin) from 2nd level: 1d6 per two class levels, used
// half the class level + Cha times per day. Returns [{ name, dice, uses, heals }].
export function layOnHands(stats) {
  const counts = stats.classCounts || [];
  const out = [];
  for (const [id, name, heals] of [['paladin', 'Lay on hands', true], ['antipaladin', 'Touch of corruption', false]]) {
    const level = counts.find(e => e.cls.id === id)?.level || 0;
    if (level >= 2) out.push({ name, dice: `${Math.floor(level / 2)}d6`, uses: Math.max(0, Math.floor(level / 2) + stats.mod.cha), heals });
  }
  return out;
}

// Smite evil (paladin) / smite good (antipaladin): +Cha bonus (if any) on attack rolls, +class level on damage (the
// first hit against evil outsiders, evil dragons and undead deals +2 per level instead), and +Cha deflection bonus to
// AC against the target. Uses: 1 at 1st level, +1 at 4th and every 3 levels after. Returns [{ name, attack, damage,
// firstHit, deflection, uses }].
export function smite(stats) {
  const counts = stats.classCounts || [];
  const out = [];
  for (const [id, name] of [['paladin', 'Smite evil'], ['antipaladin', 'Smite good']]) {
    const level = counts.find(e => e.cls.id === id)?.level || 0;
    if (!level) continue;
    const cha = Math.max(0, stats.mod.cha);
    out.push({ name, attack: cha, damage: level, firstHit: 2 * level, deflection: cha, uses: 1 + Math.floor((level - 1) / 3) });
  }
  return out;
}

// Carrying capacity (Core Rulebook Table 7-4): the most a character can carry as a heavy load, by Strength; light is
// a third of it and medium two thirds. Above 29, each +10 Strength multiplies by 4. Size multiplies it (bipeds).
const HEAVY_LOAD = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 115, 130, 150, 175, 200, 230, 260, 300, 350, 400, 460, 520, 600,
  700, 800, 920, 1040, 1200, 1400];
const SIZE_CARRY = { Fine: 1 / 8, Diminutive: 1 / 4, Tiny: 1 / 2, Small: 3 / 4, Medium: 1, Large: 2, Huge: 4 };
export function carryingCapacity(str, size = 'Medium') {
  let heavy;
  if (str < 1) heavy = 0;
  else if (str <= 29) heavy = HEAVY_LOAD[str];
  else heavy = HEAVY_LOAD[20 + ((str - 20) % 10)] * 4 ** Math.floor((str - 20) / 10);
  heavy *= SIZE_CARRY[size] ?? 1;
  return { light: Math.floor(heavy / 3), medium: Math.floor(heavy * 2 / 3), heavy: Math.floor(heavy) };
}

// The load a weight makes and what it does (Core Rulebook Table 7-5): medium caps Dex at +3 with a -3 check penalty,
// heavy at +1 with -6; both slow the character like medium or heavy armor. Above heavy the character is overloaded
// (can barely move). { load, maxDex, checkPenalty, slows }
export function encumbrance(weight, capacity) {
  if (weight <= capacity.light) return { load: 'light', maxDex: null, checkPenalty: 0, slows: false };
  if (weight <= capacity.medium) return { load: 'medium', maxDex: 3, checkPenalty: -3, slows: true };
  if (weight <= capacity.heavy) return { load: 'heavy', maxDex: 1, checkPenalty: -6, slows: true };
  return { load: 'overloaded', maxDex: 0, checkPenalty: -6, slows: true };
}

// Speed slowed by medium/heavy armor or load (Core Rulebook Table 7-6): 30 -> 20, 20 -> 15, otherwise two thirds
// rounded to 5 feet.
export function slowedSpeed(speed) {
  if (speed === null || speed === undefined) return speed;
  // Core Rulebook (armor, load and barding tables): 20 -> 15, 30 -> 20, 40 -> 30, 50 -> 35, 60 -> 40.
  const table = { 20: 15, 30: 20, 40: 30, 50: 35, 60: 40 };
  if (table[speed]) return table[speed];
  return Math.max(5, Math.round(speed * 2 / 3 / 5) * 5);
}

// Fast movement (Core Rulebook and later): barbarians, unchained barbarians and bloodragers gain +10 ft. from 1st level
// unless they wear heavy armor or carry a heavy load; monks (and unchained monks) +10 ft. at 3rd level and every 3 levels
// after, only without armor and with a light load. It's added to the base speed, before armor or load slow it.
// counts: [{ cls, level }]; armorCategory: the worn armor's category for movement (null for none); load: 'light' etc.
// Returns [{ label, value }].
export function fastMovement(counts, { armorCategory = null, load = 'light' } = {}) {
  const out = [];
  const raging = counts.find(e => ['barbarian', 'barbarian-unchained', 'bloodrager'].includes(e.cls.id) && e.level >= 1);
  if (raging && armorCategory !== 'heavy' && load !== 'heavy') out.push({ label: `Fast movement (${raging.cls.name})`, value: 10 });
  const monk = counts.filter(e => ['monk', 'monk-unchained'].includes(e.cls.id)).sort((a, b) => b.level - a.level)[0];
  const monkBonus = monk ? 10 * Math.floor(monk.level / 3) : 0;
  if (monkBonus && !armorCategory && load === 'light') out.push({ label: `Fast movement (${monk.cls.name} ${monk.level})`, value: monkBonus });
  return out;
}

// Initiative: Dex modifier, +4 with Improved Initiative.
export function initiative(stats, haveFeats = [], traitBonus = 0) {
  return stats.mod.dex + (haveFeats.includes('Improved Initiative') ? 4 : 0) + traitBonus + (stats.fx?.init || 0);
}

// Combat Maneuver Bonus and Defense (Core Rulebook, Combat Maneuvers). The size modifier is the reverse of the AC
// one (Small -1). CMD adds everything touch AC counts besides Dex and size (dodge, deflection, a monk's AC bonus),
// so it starts from touch AC: touch - size AC bonus + size CMD modifier + BAB + Str.
// haveFeats adds: Agile Maneuvers (Dex instead of Str for CMB, if higher), and Improved / Greater <maneuver> feats
// (+2 each on that maneuver's CMB; Improved also +2 to CMD against it), listed in `maneuvers`.
// A monk from 3rd level uses monk level in place of the monk levels' BAB for CMB (maneuver training).
export const MANEUVERS = ['Bull Rush', 'Dirty Trick', 'Disarm', 'Drag', 'Grapple', 'Overrun', 'Reposition', 'Steal',
  'Sunder', 'Trip'];
export function combatManeuvers(stats, size, haveFeats = []) {
  const sizeMod = -(SIZE_AC[size] ?? 0);
  const bab = stats.bab[0];
  const monk = (stats.classCounts || []).find(e => e.cls.id === 'monk' && e.level >= 3);
  const cmbBab = monk ? bab - monk.cls.progression[monk.level - 1].bab[0] + monk.level : bab;
  const ability = haveFeats.includes('Agile Maneuvers') ? Math.max(stats.mod.str, stats.mod.dex) : stats.mod.str;
  // Bonuses on attack rolls from effects (bless, haste...) count on CMB too.
  const cmb = cmbBab + ability + sizeMod + (stats.fx?.attack || 0) + (stats.fx?.cmb || 0);
  const cmd = stats.touch + sizeMod + sizeMod + bab + stats.mod.str + (stats.fx?.cmd || 0);
  const maneuvers = MANEUVERS.map(name => {
    const improved = haveFeats.includes(`Improved ${name}`);
    const greater = haveFeats.includes(`Greater ${name}`);
    return improved || greater ? { name, cmb: cmb + (improved ? 2 : 0) + (greater ? 2 : 0), cmd: cmd + (improved ? 2 : 0) } : null;
  }).filter(Boolean);
  return { cmb, cmd, maneuvers };
}

// Racial AC bonuses that always apply, read from the race's traits: "Kobolds have a +1 natural armor bonus.",
// "Kasathas have a +2 dodge bonus to Armor Class." Conditional ones ("against giants", "when adjacent to…")
// are left out.
export function racialAc(race) {
  const out = { natural: 0, dodge: 0 };
  for (const t of race?.traits || []) {
    const text = String(t.text || '');
    if (/\b(against|when|while|if)\b/i.test(text)) continue;
    // "have a +1 natural armor bonus", "granting them a +1 natural armor bonus", "grants a +2 natural armor bonus"
    const natural = text.match(/\b(?:have|has|gain|gains|granting \w+|grants?) a \+(\d+) (?:racial bonus to )?natural armor bonus\b/i);
    if (natural) out.natural += Number(natural[1]);
    const dodge = text.match(/\b(?:have|has|gain|gains) a \+(\d+) dodge bonus to (?:AC|Armor Class)\b/i);
    if (dodge) out.dodge += Number(dodge[1]);
  }
  return out;
}

// Experience (Core Rulebook, Table 3-1: Character Advancement): the XP needed to reach each level on the slow, medium
// and fast tracks. XP_TABLE[track][level - 1].
export const XP_TABLE = {
  slow: [0, 3000, 7500, 14000, 23000, 35000, 53000, 77000, 115000, 160000, 235000, 330000, 475000, 665000, 955000, 1350000, 1900000, 2700000, 3850000, 5350000],
  medium: [0, 2000, 5000, 9000, 15000, 23000, 35000, 51000, 75000, 105000, 155000, 220000, 315000, 445000, 635000, 890000, 1300000, 1800000, 2550000, 3600000],
  fast: [0, 1300, 3300, 6000, 10000, 15000, 23000, 34000, 50000, 71000, 105000, 145000, 210000, 295000, 425000, 600000, 850000, 1200000, 1700000, 2400000],
};
// Where a character stands: xp (null: none entered, so the start of their level), level (character level), track.
// Returns { xp, next (XP for the next level; null at 20th), reached (the level that XP reaches), ready (enough to level
// up), toGo (XP still needed) }.
export function xpProgress(xp, level, track = 'medium') {
  const t = XP_TABLE[track] || XP_TABLE.medium;
  const lv = Math.max(1, Math.min(20, level || 1));
  const have = Number.isFinite(xp) ? Math.max(0, Math.floor(xp)) : t[lv - 1];
  const reached = t.filter(n => have >= n).length;
  const next = lv < 20 ? t[lv] : null;
  return { xp: have, next, reached, ready: reached > lv, toGo: next === null ? 0 : Math.max(0, next - have) };
}
