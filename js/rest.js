// Resting (pure functions, no page code): what a night's rest does (Core Rulebook, Natural Healing): 8 hours of sleep
// heals hit points equal to your character level, a full day and night of bed rest twice that. The effects that last
// less than the rest run out; ones that might last longer stay on for the player to check. After 8 hours of complete
// rest fatigue goes away, and exhaustion eases to fatigue (after 1 hour) and then needs 8 more hours. The fight ends.
// (Daily uses, spell slots and burn come back too: app.js does those, as New day always has.)

const PER_HOUR = { round: 1 / 600, minute: 1 / 60, min: 1 / 60, hour: 1, hr: 1, day: 24 };

// A spell duration in hours at a caster level: "1 hour/level" at 5 -> 5; "10 min./level" at 5 -> 50/60; "24 hours" ->
// 24; "1 day/level" at 3 -> 72; "permanent", "instantaneous", "see text", "1d4 rounds" -> null.
export function durationHours(text, cl = 1) {
  const t = String(text || '').toLowerCase();
  const m = t.match(/(?:^|[^d\d])(\d+)\s*(round|minute|min|hour|hr|day)s?\.?(\s*\/\s*(?:caster\s+)?level)?/);
  if (!m) return null;
  return Number(m[1]) * PER_HOUR[m[2]] * (m[3] ? Math.max(1, cl) : 1);
}

// What a rest changes. hpCurrent: hit points now (null = full); maxHp; level: character level; buffs: the active effects;
// bedRest: a full day of bed rest (else 8 hours); hoursOf(buff): an effect's duration in hours, or null when it has none
// that runs out (an item's, a condition's, a class feature's). Returns { hpCurrent, healed, buffs, ended: [ids], kept:
// [ids] (effects that may outlast the rest), fatigue: '' | 'fatigued gone' | 'exhausted eased to fatigued' }.
export function rest({ hpCurrent, maxHp, level, buffs, bedRest = false, hoursOf = () => null }) {
  const hours = bedRest ? 24 : 8;
  const now = hpCurrent ?? maxHp;
  const healed = Math.max(0, Math.min(maxHp - now, level * (bedRest ? 2 : 1)));
  const ended = [];
  const kept = [];
  let fatigue = '';
  const on = b => b.on !== false;
  const has = id => buffs.some(b => b.id === id && on(b));
  const off = b => { const { rounds, ...rest } = b; return { ...rest, on: false }; };
  let out = buffs.map(b => {
    if (!on(b)) return b;
    // Exhausted: fatigued after 1 hour; that fatigue goes after 8 more hours (a full day of bed rest).
    if (b.id === 'exhausted') { ended.push(b.id); return off(b); }
    if (b.id === 'fatigued') { ended.push(b.id); return off(b); }
    // An effect counting rounds (rage, a spell on the round counter) has run out.
    if (Number.isInteger(b.rounds)) { ended.push(b.id); return off(b); }
    const h = hoursOf(b);
    if (h === null || h === undefined) return b;
    if (h <= hours) { ended.push(b.id); return off(b); }
    kept.push(b.id);
    return b;
  });
  if (has('exhausted')) {
    if (bedRest) fatigue = 'exhausted: rested off';
    else {
      fatigue = 'exhausted eased to fatigued';
      const i = out.findIndex(b => b.id === 'fatigued');
      out = i >= 0 ? out.map((b, j) => (j === i ? { ...b, on: true } : b)) : [...out, { id: 'fatigued', cl: 1 }];
      const k = ended.indexOf('fatigued');
      if (k >= 0) ended.splice(k, 1);
    }
  } else if (has('fatigued')) fatigue = 'fatigued gone';
  const hpAfter = now + healed >= maxHp ? null : now + healed;
  return { hpCurrent: hpAfter, healed, buffs: out, ended, kept, fatigue };
}
