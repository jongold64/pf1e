// Numbers for a chosen spell: attack bonus, damage or healing at the caster's level, number of rays or missiles,
// and save DC. Spells carry `actions` from the data build (Foundry roll formulas such as "(min(10, @cl))d6").
// No page code here, so it can be tested on its own.
import { CASTING_ABILITY, SIZE_AC } from './rules.js';
import { casterLevel } from './feats.js';

const SAVES = { fort: 'Fortitude', ref: 'Reflex', will: 'Will' };
const FUNCS = {
  min: Math.min, mins: Math.min, max: Math.max, floor: Math.floor, ceil: Math.ceil, round: Math.round, abs: Math.abs,
  clamp: (v, lo, hi) => Math.min(Math.max(v, lo), hi),
};

// A value is { n: number, dice: { sides: count } } so "1d8 + min(5, @cl)" can be added up.
const num = n => ({ n, dice: {} });
const numeric = v => Object.keys(v.dice).length === 0;

// Evaluates a Foundry roll formula with the given variables ({ cl: 5 }) to text like "5d6", "1d8+5" or "150".
// Returns null for formulas it doesn't understand.
export function evalFormula(formula, vars = {}) {
  const src = String(formula).replace(/\[[^\]]*\]/g, '').replace(/@(\w+)/g, (_, k) => String(vars[k] ?? 0));
  const tokens = src.match(/\d+(?:\.\d+)?|[a-z]+|[()+\-*/,]/gi);
  if (!tokens || tokens.join('') !== src.replace(/\s+/g, '')) return null;
  let i = 0;
  const peek = () => tokens[i];
  const next = () => tokens[i++];
  const expect = t => { if (next() !== t) throw new Error(`expected ${t}`); };

  function expr() {
    let v = term();
    while (peek() === '+' || peek() === '-') {
      const op = next();
      const r = term();
      v = { n: v.n + (op === '+' ? r.n : -r.n), dice: { ...v.dice } };
      for (const [s, c] of Object.entries(r.dice)) v.dice[s] = (v.dice[s] || 0) + (op === '+' ? c : -c);
    }
    return v;
  }
  function term() {
    let v = factor();
    while (peek() === '*' || peek() === '/') {
      const op = next();
      const r = factor();
      if (!numeric(v) || !numeric(r)) throw new Error('dice in * or /');
      v = num(op === '*' ? v.n * r.n : v.n / r.n);
    }
    return v;
  }
  function factor() {
    let v;
    const t = next();
    if (t === '-') v = num(-factor().n);
    else if (t === '(') { v = expr(); expect(')'); }
    else if (/^\d/.test(t)) v = num(Number(t));
    else if (/^[a-z]+$/i.test(t) && FUNCS[t.toLowerCase()] && peek() === '(') {
      next();
      const args = [expr()];
      while (peek() === ',') { next(); args.push(expr()); }
      expect(')');
      if (!args.every(numeric)) throw new Error('dice in a function');
      v = num(FUNCS[t.toLowerCase()](...args.map(a => a.n)));
    } else throw new Error(`unexpected ${t}`);
    // "(min(10, @cl))d6": the value so far is the number of dice (at least one).
    if (peek() && /^d\d*$/i.test(peek())) {
      const d = next();
      const sides = d.length > 1 ? Number(d.slice(1)) : Number(next());
      if (!numeric(v) || !sides) throw new Error('bad dice');
      v = { n: 0, dice: { [sides]: Math.max(1, Math.floor(v.n)) } };
    }
    return v;
  }
  try {
    const v = expr();
    if (i !== tokens.length) return null;
    const dice = Object.entries(v.dice).filter(([, c]) => c).sort((a, b) => b[0] - a[0]).map(([s, c]) => `${c}d${s}`);
    const n = Math.floor(v.n);
    if (!dice.length) return String(n);
    return dice.join('+') + (n ? (n > 0 ? `+${n}` : `${n}`) : '');
  } catch {
    return null;
  }
}

// What the character needs to know about casting a spell as a given class: caster level, casting ability
// modifier, BAB and attack modifiers, and school focus bonuses.
// schoolBonus: extra damage on one school's spells, once a spell (an evocation wizard's Intense Spells):
// { school, amount, name } or null.
// Intensified Spell: a damage formula's cap on caster level raised by 5 levels ("(min(5, @cl))d6" -> 10; 1d6 per two
// levels, "min(10, floor(@cl / 2))" -> 12). Formulas without such a cap are unchanged.
export function intensifyFormula(f) {
  return String(f).replace(/min\(\s*(\d+)\s*,\s*floor\(\s*@cl\s*\/\s*(\d+)\s*\)\s*\)/g, (m, n, k) => `min(${Number(n) + Math.floor(5 / Number(k))}, floor(@cl / ${k}))`)
    .replace(/min\(\s*(\d+)\s*,\s*@cl\s*\)/g, (m, n) => `min(${Number(n) + 5}, @cl)`);
}
// Whether a spell has damage Intensified Spell can raise (a cap on caster level in a damage formula).
export const intensifiable = spell => (spell.actions || []).some(a => (a.damage || []).some(d => intensifyFormula(d.formula) !== String(d.formula)));

export function spellContext({ cls, effectiveLevel, stats, size, featChoices = [], haveFeats = [], flawMelee = 0, flawRanged = 0, schoolBonus = null, intensified = null }) {
  const ability = CASTING_ABILITY[cls.id];
  const focus = {};
  for (const c of featChoices) {
    if ((c.feat === 'Spell Focus' || c.feat === 'Greater Spell Focus') && c.value) focus[c.value] = (focus[c.value] || 0) + 1;
  }
  // Spell Penetration and Greater Spell Penetration: +2 each on caster level checks to overcome spell resistance.
  const penetration = (haveFeats.includes('Spell Penetration') ? 2 : 0) + (haveFeats.includes('Greater Spell Penetration') ? 2 : 0);
  return {
    // Each negative level takes 1 off caster level (effects.js negativeLevels).
    cls, cl: Math.max(0, casterLevel(cls, effectiveLevel) - (stats.fx?.negLevels || 0)), negLevels: stats.fx?.negLevels || 0, castMod: stats.mod[ability] ?? 0, bab: stats.bab[0], mod: stats.mod,
    // Active effects' bonus on attack rolls counts on spell attacks too (fxAttack).
    sizeAttack: SIZE_AC[size] ?? 0, fxAttack: stats.fx?.attack || 0, fxMelee: stats.fx?.['melee-attack'] || 0, fxRanged: stats.fx?.['ranged-attack'] || 0, focus, penetration, flawMelee, flawRanged,
    abilityName: { int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' }[ability] || ability, schoolBonus,
    // Spells cast intensified (ids), with Intensified Spell.
    intensified: intensified instanceof Set ? intensified : new Set(),
  };
}

// The Roll button spec for a caster level check against spell resistance, or null if the spell allows none.
export function srCheck(spell, ctx) {
  if (!/^yes/i.test(spell.spell_resistance || '')) return null;
  const bonus = ctx.cl + ctx.penetration;
  return { title: `${spell.name}: caster level check vs. spell resistance`, check: 'Caster level check', groups: [{ attacks: [bonus] }], bonus };
}

const signed = n => (n >= 0 ? `+${n}` : `${n}`);

// A spell's combat maneuver bonus, from how its text says to work it out: { total, rows } (rows for the Details popup).
// Barbed chains: base attack bonus + casting modifier. Hydraulic push, ice spears: caster level + the best of Int, Wis,
// Cha (tsunami +8 for the wave's size). Incorporeal chains: caster level + Int. Telekinesis: caster level + casting
// modifier. Thunderstomp: caster level or base attack bonus, and casting or Strength modifier (the better of each).
// Forceful and clenched fist: caster level + the hand's Strength and size bonuses. Otherwise (a ghost whip) your own CMB.
export function maneuverBonus(spell, ctx) {
  const d = String(spell.description || '').replace(/\s+/g, ' ');
  const best = Math.max(ctx.mod.int, ctx.mod.wis, ctx.mod.cha);
  const cl = { label: 'Caster level', value: ctx.cl };
  const castRow = { label: `${ctx.abilityName || 'Casting ability'} modifier`, value: ctx.castMod };
  const bestRow = { label: 'Best of Intelligence, Wisdom and Charisma modifiers', value: best };
  let rows;
  let m;
  if (/base attack bonus plus your key spellcasting ability score modifier as its attack bonus and combat maneuver bonus/i.test(d)) {
    rows = [{ label: 'Base attack bonus', value: ctx.bab }, castRow];
  } else if ((m = d.match(/caster level in place of its base attack bonus, with a \+(\d+) bonus for its Strength score(?: \(\d+\))?,? and a \+(\d+) bonus for being (\w+)/i))) {
    rows = [cl, { label: 'The hand’s Strength', value: Number(m[1]) }, { label: `Size (${m[3]})`, value: Number(m[2]) }];
  } else if ((m = d.match(/caster level \+ your relevant spellcasting ability score modifier \(whichever is highest\) \+ (\d+)/i))) {
    rows = [cl, bestRow, { label: 'The wave’s size', value: Number(m[1]) }];
  } else if (/caster level plus your Intelligence, Wisdom, or Charisma modifier/i.test(d)) {
    rows = [cl, bestRow];
  } else if (/caster level \+ your Intelligence modifier/i.test(d)) {
    rows = [cl, { label: 'Intelligence modifier', value: ctx.mod.int }];
  } else if (/caster level in place of your Combat Maneuver Bonus/i.test(d)) {
    rows = [cl, castRow];
  } else if (/thunderstomp/i.test(`${spell.name} ${d}`)) {
    rows = [ctx.cl >= ctx.bab ? cl : { label: 'Base attack bonus', value: ctx.bab },
            ctx.castMod >= ctx.mod.str ? castRow : { label: 'Strength modifier', value: ctx.mod.str }];
  } else {
    rows = [{ label: 'Base attack bonus', value: ctx.bab }, { label: 'Strength modifier', value: ctx.mod.str },
            ...(ctx.sizeAttack ? [{ label: 'Size', value: -ctx.sizeAttack }] : [])];
  }
  return { total: rows.reduce((n, r) => n + r.value, 0), rows };
}

// The spell's lines, each { label, text }: "Ranged touch +6, 2 rays of 4d6 fire", "DC 16 Reflex half, 5d6 fire".
export function spellLines(spell, ctx) {
  const level = spell.levels?.[ctx.cls.id];
  const dc = level === undefined ? null : 10 + level + ctx.castMod + (ctx.focus[spell.school] || 0);
  // What makes up the DC, for the Details popup.
  const dcRows = dc === null ? null : [{ label: 'Base', value: 10, text: '10' }, { label: `Spell level (${ctx.cls.name})`, value: level },
    { label: `${ctx.abilityName || 'Casting ability'} modifier`, value: ctx.castMod },
    ...(ctx.focus[spell.school] ? [{ label: `Spell Focus (${spell.school})${ctx.focus[spell.school] > 1 ? ' and Greater Spell Focus' : ''}`, value: ctx.focus[spell.school] }] : [])];
  const fx = ctx.fxAttack || 0;
  const attackRows = ability => [{ label: 'Base attack bonus', value: ctx.bab },
    { label: ability === 'dex' ? 'Dexterity modifier' : 'Strength modifier', value: ctx.mod[ability] },
    ...(ctx.sizeAttack ? [{ label: 'Size', value: ctx.sizeAttack }] : []),
    ...(fx ? [{ label: 'Active effects on attack rolls', value: fx }] : [])];
  const vars = { cl: ctx.cl };
  const lines = [];
  for (const a of spell.actions || []) {
    const parts = [];
    const why = { attack: null, dc: null, damage: [] };
    let attack = null;
    let maneuver = null;
    if (a.kind === 'ranged touch' || a.kind === 'ranged') {
      attack = a.auto_hit ? null : ctx.bab + ctx.mod.dex + ctx.sizeAttack + fx + (ctx.fxRanged || 0) + (ctx.flawRanged || 0);
      if (attack !== null) why.attack = [...attackRows('dex'), ...(ctx.flawRanged ? [{ label: 'Flaw: Shaky', value: ctx.flawRanged }] : [])];
      parts.push(a.auto_hit ? 'hits automatically' : `${a.kind === 'ranged' ? 'ranged attack' : 'ranged touch'} ${signed(attack)}`);
    } else if (a.kind === 'melee touch' || a.kind === 'melee') {
      attack = ctx.bab + ctx.mod.str + ctx.sizeAttack + fx + (ctx.fxMelee || 0) + (ctx.flawMelee || 0);
      why.attack = [...attackRows('str'), ...(ctx.flawMelee ? [{ label: 'Flaw: Noncombatant', value: ctx.flawMelee }] : [])];
      parts.push(`${a.kind === 'melee' ? 'melee attack' : 'melee touch'} ${signed(attack)}`);
    } else if (a.kind === 'maneuver') {
      const mb = maneuverBonus(spell, ctx);
      maneuver = mb.total;
      why.attack = mb.rows;
      parts.push(`combat maneuver ${signed(maneuver)}`);
    }
    if (a.save && dc !== null) {
      // Foundry marks a whole spell harmless; the attack half of a cure/inflict spell isn't.
      const harmless = a.harmless && !/touch|melee|ranged/.test(a.kind);
      parts.push(`DC ${dc} ${a.save_text || SAVES[a.save]}${harmless ? ' (harmless)' : ''}`);
      why.dc = dcRows;
    }
    const intense = ctx.intensified?.has(spell.id);
    const formulaOf = d => (intense ? intensifyFormula(d.formula) : d.formula);
    const amounts = (a.damage || []).map(d => ({ amount: evalFormula(formulaOf(d), vars), types: d.types || [] }))
      .filter(d => d.amount !== null);
    const count = a.extra_attacks ? 1 + Math.max(0, Number(evalFormula(a.extra_attacks, vars)) || 0) : 1;
    // Intense Spells (evocation wizard): + half the wizard level to the damage, once a spell; on one damage roll it's
    // added to it, for missiles or rays once to the total (never to each one).
    const sb = ctx.schoolBonus;
    const bonus = sb && a.kind !== 'heal' && amounts.length && String(spell.school || '').toLowerCase() === sb.school ? sb.amount : 0;
    if (bonus && count === 1) amounts[0] = { ...amounts[0], amount: `${amounts[0].amount}+${bonus}` };
    const damage = amounts.map(d => `${d.amount}${d.types.length ? ` ${d.types.join('/')}` : ''}`);
    why.damage = (a.damage || []).map(d => ({ formula: formulaOf(d), amount: evalFormula(formulaOf(d), vars) })).filter(d => d.amount !== null);
    if (damage.length) {
      const what = a.kind === 'heal' ? 'heals ' : '';
      const unit = /missile/i.test(spell.name) ? 'missile' : /ray/i.test(spell.name) ? 'ray' : 'attack';
      parts.push(count > 1 ? `${count} ${unit}s of ${damage.join(' + ')}` : what + damage.join(' + '));
      if (bonus) parts.push(count > 1 ? `+${bonus} ${sb.name} once on the total` : `(+${bonus} ${sb.name})`);
    }
    const label = a.name && a.name !== 'Use' && a.name !== 'Cast' ? a.name : '';
    // What the Roll button rolls: an attack roll for each ray (natural 20 threatens a ×2 critical) and the damage,
    // or just the damage (or healing) when there's no attack roll.
    const rollDamage = amounts.map(d => d.amount).join('+') || null;
    let roll = null;
    if (attack !== null && (rollDamage || a.kind !== 'maneuver')) {
      roll = { title: `${spell.name}${label ? `: ${label}` : ''}`, check: 'Attack',
               groups: [{ attacks: Array(count).fill(attack), damage: rollDamage, threat: 20, mult: 2, heal: a.kind === 'heal',
                          ...(bonus && count > 1 ? { bonusOnce: bonus, bonusName: sb.name } : {}) }] };
    } else if (rollDamage) {
      roll = { title: `${spell.name}${label ? `: ${label}` : ''}`, groups: [{ attacks: [], damage: rollDamage, times: count, heal: a.kind === 'heal',
                                                                   ...(bonus && count > 1 ? { bonusOnce: bonus, bonusName: sb.name } : {}) }] };
    }
    // A combat maneuver: its check (no critical hits).
    if (maneuver !== null && !roll) roll = { title: `${spell.name}${label ? `: ${label}` : ''}`, check: 'Combat maneuver', plain: true, groups: [{ attacks: [maneuver] }] };
    if (parts.length) lines.push({ label, text: parts.join(', '), roll, kind: a.kind, spellDamage: rollDamage, why: { ...why, maneuver: maneuver !== null, attackTotal: attack ?? maneuver, dcTotal: why.dc ? dc : null, cl: ctx.cl, count } });
  }
  // A save with no action data: the spell's own saving throw line.
  if (!lines.length && dc !== null && spell.saving_throw && !/^none/i.test(spell.saving_throw)) {
    lines.push({ label: '', text: `DC ${dc} ${spell.saving_throw}`, why: { attack: null, dc: dcRows, damage: [], dcTotal: dc, cl: ctx.cl, count: 1 } });
  }
  return lines;
}

// Spellstrike (magus, 2nd level): a touch spell delivered with a melee weapon attack instead of a touch attack. The
// weapon's attack roll, threat range and damage, with the spell's damage on a hit; on a confirmed critical the weapon
// rolls its own multiplier and the spell ×2 (critOnce: rolled once more). weaponGroup: the weapon's Roll group
// ({ attacks, damage, threat, mult, extra, burst }); spellDamage: "5d6"; spellName.
// With no spell damage (a touch spell with only an effect), just the weapon's attack and damage.
export function spellstrikeRoll(title, weaponGroup, spellDamage, spellName) {
  if (!spellDamage) return { title, check: 'Attack', groups: [{ ...weaponGroup, label: '', attacks: [weaponGroup.attacks[0]] }] };
  const spellDice = { dice: spellDamage, type: spellName };
  return { title, check: 'Attack', groups: [{ ...weaponGroup, label: '', attacks: [weaponGroup.attacks[0]],
    extra: [...(weaponGroup.extra || []), spellDice], critOnce: [{ ...spellDice, type: `${spellName} (critical ×2)` }] }] };
}

// A spell's range worked out at a caster level, or '' when it doesn't change with level: close (also "short") is 25 ft.
// + 5 ft. for every 2 levels, medium 100 ft. + 10 ft. a level, long 400 ft. + 40 ft. a level; "40 ft./level" is 40 ft.
// times the level and "1 mile/level" a mile a level. "close (25 ft. + 5 ft./2 levels)" at caster level 4 -> "35 ft.".
export function rangeAt(range, cl) {
  const t = String(range || '').toLowerCase();
  const n = Math.max(0, Math.floor(Number(cl) || 0));
  if (!n || !/level/.test(t)) return '';
  const ft = x => `${x.toLocaleString('en-US')} ft.`;
  if (/\b(close|short)\b/.test(t)) return ft(25 + 5 * Math.floor(n / 2));
  if (/\bmedium\b/.test(t)) return ft(100 + 10 * n);
  if (/\blong\b/.test(t)) return ft(400 + 40 * n);
  const mile = t.match(/(\d+)\s*miles?\s*\/\s*level/);
  if (mile) { const m = Number(mile[1]) * n; return `${m} mile${m === 1 ? '' : 's'}`; }
  const per = t.match(/(\d+)\s*ft\.?\s*\/\s*level/);
  if (per && !/cube/.test(t)) return ft(Number(per[1]) * n);
  return '';
}
