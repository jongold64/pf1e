// The hit point log (pure functions, no page code): recent damage and healing, each with what it was, so a player can
// see what happened and take one back (a hit the GM says missed, a heal counted twice) without undoing everything after it.

// How many entries the log keeps (the newest first).
export const HP_LOG_MAX = 20;

// What a change did: how much the hit points moved (signed) and how each source of temporary hit points moved
// ([{ id, name, amount }], signed). before and after are { current (null = full), temps }; max is the maximum.
export function hpDiff(before, after, max) {
  const hp = v => (v === null || v === undefined ? max : v);
  const temps = [];
  const ids = new Set([...before.temps, ...after.temps].map(t => t.id));
  for (const id of ids) {
    const b = before.temps.find(t => t.id === id), a = after.temps.find(t => t.id === id);
    const d = (a?.amount || 0) - (b?.amount || 0);
    if (d) temps.push({ id, name: (a || b).name, amount: d });
  }
  return { hp: hp(after.current) - hp(before.current), temps };
}

// The log with a new entry first: { id, kind ('damage' or 'heal'), amount (as typed), note, hp, temps (hpDiff) }.
// A change that moved nothing isn't kept.
export function logHp(log, entry) {
  if (!entry.hp && !entry.temps.length) return log;
  return [entry, ...(log || [])].slice(0, HP_LOG_MAX);
}

// Takes one entry back: hit points move back by what it moved them (never above the maximum), and temporary hit points
// it took (or gave) are given back (or taken away). Returns { current (null = full), temps }.
export function takeBackHp({ current, max, temps }, entry) {
  const hp = Math.min(max, (current ?? max) - entry.hp);
  let left = temps.map(t => ({ ...t }));
  for (const d of entry.temps) {
    const t = left.find(x => x.id === d.id);
    if (t) t.amount -= d.amount;
    else if (d.amount < 0) left.push({ id: d.id, name: d.name, amount: -d.amount });
  }
  left = left.filter(t => t.amount > 0);
  return { current: hp >= max ? null : hp, temps: left };
}

// One line for an entry: "−8 hit points (orc's greataxe)", "+5 hit points, +2 temporary (Spirit Boost)".
export function hpLogWords(entry) {
  const parts = [];
  if (entry.hp) parts.push(`${entry.hp > 0 ? '+' : '−'}${Math.abs(entry.hp)} hit point${Math.abs(entry.hp) === 1 ? '' : 's'}`);
  const t = entry.temps.reduce((n, d) => n + d.amount, 0);
  if (t) parts.push(`${t > 0 ? '+' : '−'}${Math.abs(t)} temporary`);
  return parts.join(', ');
}
