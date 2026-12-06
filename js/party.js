// Party view (pure functions, no page code): for the GM, every character on this device on one screen: hit points, AC,
// saves, initiative, Perception, CMD, speed and conditions. Each row's numbers are worked out by the page; these put
// them in words.

const signed = n => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);

// Hit points as the table shows them: "35 / 48", "+5 temp", and how hurt: '' (more than half), 'low' (half or less),
// 'down' (0 or below). current null means full. No hit points yet (no class): a dash.
export function partyHp(current, max, temp = 0) {
  if (!(max > 0)) return { text: '—', state: '' };
  const hp = current ?? max;
  return { text: `${hp} / ${max}${temp ? ` +${temp} temp` : ''}`, state: hp <= 0 ? 'down' : hp * 2 <= max ? 'low' : '' };
}

// Saves in one cell: "F +5 · R +4 · W +5".
export const partySaves = ({ fort, ref, will }) => `F ${signed(fort)} · R ${signed(ref)} · W ${signed(will)}`;

// The rows in table order: the open character first, then the rest by name (no name last).
export function partyOrder(rows, currentId) {
  return [...rows].sort((a, b) => (b.id === currentId) - (a.id === currentId)
    || (!a.name) - (!b.name) || a.name.localeCompare(b.name));
}
