// Preview before choosing (pure functions, no page code): the character's numbers worked out with a feat, trait or
// magic item and without it, and what differs, in plain words ("Initiative +4 (now +6)"), shown in the pickers before
// the choice is made.

// A number as the sheet shows it: { value, signed (shown +2 / −1), unit (" ft.") }.
const show = n => (typeof n.value === 'number' ? `${n.signed ? (n.value >= 0 ? '+' : '−') : ''}${n.signed ? Math.abs(n.value) : n.value}${n.unit || ''}` : String(n.value));

// What changes from one set of numbers to the other: before and after are [{ label, value, signed?, unit? }] (a value is a
// number or a text, such as an attack "+6/+1"). Returns [text] in the order of after: a number that moved by how much and
// what it becomes, a text from what to what. Labels only on one side are left out.
export function numberChanges(before, after) {
  const was = new Map(before.map(n => [n.label, n]));
  const out = [];
  for (const n of after) {
    const b = was.get(n.label);
    if (!b || b.value === n.value || b.value === null || n.value === null || b.value === undefined || n.value === undefined) continue;
    if (typeof n.value === 'number' && typeof b.value === 'number') {
      const d = n.value - b.value;
      out.push(`${n.label} ${d > 0 ? '+' : '−'}${Math.abs(d)}${n.unit || ''} (now ${show(n)})`);
    } else out.push(`${n.label} ${show(b)} → ${show(n)}`);
  }
  return out;
}
