// Ability damage and drain (Core Rulebook, Special Abilities: Ability Score Damage, Penalty, and Drain). Pure functions,
// no page code. Saved per character as state.abilityHurt: { str: { damage, drain }, ... } (only abilities hurt).
// - Damage: every 2 points give −1 on everything the ability's modifier counts for (rules.js characterStats takes it off
//   the modifier; the score stays). It heals 1 point a night of rest, 2 after a full day of bed rest, per ability.
//   Damage equal to the score knocks you unconscious; for Constitution you die.
// - Drain: lowers the score itself (and so the modifier) until restored (restoration...): it doesn't heal on its own.
import { ABILITIES } from './rules.js';

export const HURT_KINDS = ['damage', 'drain'];
const MAX = 99;
const count = n => (Number.isInteger(n) && n > 0 ? Math.min(MAX, n) : 0);

// A saved value made valid: whole numbers 1-99, abilities with nothing dropped.
export function tidyAbilityHurt(h) {
  const out = {};
  if (!h || typeof h !== 'object') return out;
  for (const a of ABILITIES) {
    const damage = count(h[a]?.damage);
    const drain = count(h[a]?.drain);
    if (damage || drain) out[a] = { damage, drain };
  }
  return out;
}

// One ability's damage or drain raised (delta > 0) or lowered (never below 0). Returns a new object.
export function changeAbilityHurt(h, ability, kind, delta) {
  if (!ABILITIES.includes(ability) || !HURT_KINDS.includes(kind)) return tidyAbilityHurt(h);
  const now = tidyAbilityHurt(h);
  const cur = now[ability] || { damage: 0, drain: 0 };
  return tidyAbilityHurt({ ...now, [ability]: { ...cur, [kind]: cur[kind] + delta } });
}

// The modifier's penalty from damage: −1 for every 2 points.
export const damagePenalty = damage => -Math.floor(count(damage) / 2);

// A rest: each damaged ability heals 1 point (bedRest: 2). Drain stays. Returns { hurt, healed: { str: n } }.
export function healAbilityDamage(h, bedRest = false) {
  const now = tidyAbilityHurt(h);
  const healed = {};
  const out = {};
  for (const [a, v] of Object.entries(now)) {
    const heal = Math.min(v.damage, bedRest ? 2 : 1);
    if (heal) healed[a] = heal;
    out[a] = { ...v, damage: v.damage - heal };
  }
  return { hurt: tidyAbilityHurt(out), healed };
}

// What the damage and drain do to the character now. scores: the scores after drain (characterStats); h: state.abilityHurt.
// Returns [{ ability, text }]: Con damage up to the score or Con 0 is death; other damage up to the score, unconscious; a
// score of 0: Str helpless, Dex paralyzed, Int / Wis / Cha unconscious.
const ZERO = { str: 'helpless: can’t move', dex: 'paralyzed', con: 'dead', int: 'unconscious (comatose)', wis: 'unconscious', cha: 'unconscious' };
export function abilityHurtWarnings(scores, h) {
  const now = tidyAbilityHurt(h);
  const out = [];
  for (const a of ABILITIES) {
    const score = scores?.[a];
    if (!Number.isFinite(score)) continue;
    const damage = now[a]?.damage || 0;
    if (score <= 0) out.push({ ability: a, text: ZERO[a] });
    else if (damage && damage >= score) out.push({ ability: a, text: a === 'con' ? 'dead' : 'unconscious until the damage is below the score' });
  }
  return out;
}
