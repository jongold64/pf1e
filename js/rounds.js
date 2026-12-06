// Combat rounds for active effects (pure functions, no page code): how many rounds a spell's effect lasts from its
// duration and caster level, and what Next round does to the effects on (each counts down one; at 0 it switches off).
// A minute is 10 rounds. Effects lasting an hour or more, or an unknown time (instantaneous, permanent, 1d4 rounds,
// see text), have no countdown: they stay on until switched off.
import { spellByName } from './free-spells.js';

const PER_UNIT = { round: 1, minute: 10, min: 10 };

// "1 round/level" at caster level 5 -> 5; "1 min./level (D)" -> 50; "10 min./level" -> 500; "1 minute" -> 10;
// "concentration + 1 round/level" -> the level part; "1 hour/level", "permanent", "1d4 rounds" -> null.
export function durationRounds(text, cl = 1) {
  const t = String(text || '').toLowerCase();
  const m = t.match(/(?:^|[^d\d])(\d+)\s*(round|minute|min)s?\.?(\s*\/\s*(?:caster\s+)?level)?/);
  if (!m || /\bhour|\bday/.test(t.slice(0, m.index + m[0].length))) return null;
  const n = Number(m[1]) * PER_UNIT[m[2]] * (m[3] ? Math.max(1, cl) : 1);
  return n > 0 && n < 600 ? n : null;
}

// An active effect's rounds left: the ones set (or counted down) so far, else its spell's duration at its caster level
// (buffDef: the effects.js entry, whose ref.spell names the spell; spells: the spell data, if loaded).
export function buffRounds(buff, buffDef, spells) {
  if (Number.isInteger(buff.rounds)) return buff.rounds;
  const spell = buffSpell(buffDef, spells);
  return spell ? durationRounds(spell.duration, buff.cl) : null;
}

// The spell an active effect comes from, or null. (The common spells, haste, bless..., name no spell: they're found by
// their id or name. Conditions have none.)
export const buffSpell = (buffDef, spells) => (!spells || !buffDef || buffDef.group === 'condition' ? null
  : buffDef.ref?.spell ? spellByName(spells, buffDef.ref.spell)
  : spells.find(s => s.id === buffDef.id) || spellByName(spells, buffDef.name));

// Next round: each effect that's on with rounds left counts down one; one that reaches 0 switches off (its count is
// dropped). roundsOf(buff): its rounds left (buffRounds). Returns the new effects and the ids that ended.
export function nextRound(buffs, roundsOf) {
  const ended = [];
  const out = buffs.map(b => {
    if (b.on === false) return b;
    const r = roundsOf(b);
    if (!Number.isInteger(r)) return b;
    if (r <= 1) { ended.push(b.id); const { rounds, ...rest } = b; return { ...rest, on: false }; }
    return { ...b, rounds: r - 1 };
  });
  return { buffs: out, ended };
}
