// The turn cheat sheet (pure functions, no page code): what a character can do on its turn in Pathfinder 1e (Core
// Rulebook, Combat chapter, put in plain words), with this character's own numbers first: its moves, its full attack, its
// attacks of opportunity and the feats that change an action.

import { formatBab } from './rules.js';

// Feats that change what an action costs or whether it provokes, and how (shown under Yours when the character has one).
const FEAT_NOTES = [
  ['Quick Draw', 'draw a weapon as a free action (a hidden one as a move action)'],
  ['Combat Reflexes', 'attacks of opportunity even while flat-footed'],
  ['Combat Casting', '+4 on concentration checks to cast defensively or while grappled'],
  ['Mobility', '+4 AC against attacks of opportunity for moving out of a threatened square'],
  ['Spring Attack', 'as a full-round action, move, attack once, and keep moving, all within your speed (no attack of opportunity from that foe)'],
  ['Vital Strike', 'as a standard action, attack once and roll the weapon damage dice twice'],
  ['Power Attack', 'trade attack bonus for damage on every melee attack this turn'],
  ['Rapid Shot', 'one more ranged attack in a full attack, −2 on all of them'],
  ['Manyshot', 'the first two arrows of a full attack hit together (one roll, damage twice)'],
  ['Rapid Reload', 'reload a light or hand crossbow as a free action (a heavy one as a move action)'],
  ['Two-Weapon Fighting', 'one more attack with the off hand in a full attack, smaller penalties'],
  ['Improved Unarmed Strike', 'unarmed strikes don’t provoke'],
  ['Lunge', 'reach +5 ft. until the end of your turn, −2 AC until your next turn'],
  ['Step Up', 'when a foe takes a 5-foot step away, take one after it (an immediate action)'],
  ['Run', 'run at five times your speed (four in heavy armor), and keep Dex to AC while running'],
];
const MANEUVERS = ['Bull Rush', 'Dirty Trick', 'Disarm', 'Drag', 'Grapple', 'Overrun', 'Reposition', 'Steal', 'Sunder', 'Trip'];

// This character's lines: { speed (ft.), bab ([+8, +3]), dex (modifier), feats (names) } -> [[name, text]].
export function yourTurn({ speed, bab = [0], dex = 0, feats = [] }) {
  const has = n => feats.includes(n);
  const out = [];
  if (speed) {
    const run = has('Run') ? 5 : 4;
    out.push(['Move', `${speed} ft. a move action; ${2 * speed} ft. with both actions; run ${run * speed} ft. (a full-round action, ${(run - 1) * speed} ft. in heavy armor)`]);
  }
  out.push(['Full attack', `${formatBab(bab)} (base attack bonus${bab.length > 1 ? ', one attack each' : ''}); one attack only after moving more than 5 ft.`]);
  const aoo = has('Combat Reflexes') ? 1 + Math.max(0, dex) : 1;
  out.push(['Attacks of opportunity', `${aoo} a round`]);
  for (const [name, text] of FEAT_NOTES) if (has(name)) out.push([name, text]);
  const free = MANEUVERS.filter(m => has(`Improved ${m}`));
  if (free.length) out.push(['No attack of opportunity', `${free.join(', ').replace(/, (?=[^,]*$)/, ' or ')} (Improved feat${free.length > 1 ? 's' : ''})`]);
  return out;
}

// The rules everyone shares: [{ title, items: [[name, text]] }].
export const TURN_RULES = [
  { title: 'Each turn', items: [
    ['You get', 'a standard action, a move action and a swift action, plus free actions; or a full-round action (plus swift and free actions)'],
    ['Swap', 'a move action instead of the standard action (two moves)'],
    ['5-foot step', 'if you don’t otherwise move this turn; doesn’t provoke (not in difficult terrain)'],
    ['Immediate action', 'any time, even on another’s turn, but it uses your next swift action'],
  ] },
  { title: 'Standard actions', items: [
    ['Attack', 'one melee or ranged attack (or an unarmed strike)'],
    ['Cast a spell', 'most spells (casting time 1 standard action); provokes unless cast defensively'],
    ['Combat maneuver', 'bull rush, dirty trick, disarm, drag, grapple, reposition, steal, sunder or trip (overrun during a move)'],
    ['Use an item or ability', 'drink a potion (provokes), use a wand or staff, most special abilities'],
    ['Aid another', 'hit AC 10 to give an ally +2 on their next attack against that foe, or +2 AC against its next attack'],
    ['Total defense', '+4 dodge bonus to AC until your next turn; you can’t make attacks of opportunity'],
    ['Feint', 'Bluff against the foe’s Sense Motive; your next melee attack against it denies it its Dex bonus to AC'],
    ['Ready', 'choose an action and a trigger; it happens just before the trigger'],
    ['Stabilize', 'Heal check DC 15 on a dying ally'],
  ] },
  { title: 'Move actions', items: [
    ['Move', 'up to your speed'],
    ['Draw or sheathe a weapon', 'with a base attack bonus of +1, drawing can go with a move'],
    ['Stand up', 'from prone (provokes)'],
    ['Pick up or get an item', 'from the ground or a pack (provokes)'],
    ['Other', 'open a door, load a light crossbow (provokes), mount or dismount, direct a spell'],
  ] },
  { title: 'Full-round actions', items: [
    ['Full attack', 'every attack your base attack bonus gives (and extra ones from feats and haste); only a 5-foot step besides'],
    ['Charge', 'up to twice your speed in a straight line, then one attack: +2 to hit, −2 AC until your next turn'],
    ['Run', 'four times your speed in a straight line; you lose Dex to AC'],
    ['Withdraw', 'twice your speed; leaving the first square doesn’t provoke'],
    ['Other', 'cast a full-round spell, coup de grace (provokes), load a heavy crossbow (provokes)'],
  ] },
  { title: 'Swift and free actions', items: [
    ['Swift', 'one a turn: a quickened spell, many class abilities'],
    ['Free', 'drop an item, fall prone, speak a few words, stop concentrating on a spell'],
  ] },
  { title: 'Attacks of opportunity', items: [
    ['Provokes', 'leaving a threatened square (not a 5-foot step or the first square of a withdraw), casting a spell, a ranged attack, drinking a potion, standing up, an unarmed attack, a combat maneuver without its Improved feat'],
    ['How many', 'one a round (more with Combat Reflexes); none while flat-footed'],
    ['Cast defensively', 'concentration check DC 15 + twice the spell level, or lose the spell'],
  ] },
  { title: 'Handy numbers', items: [
    ['Flanking', '+2 to hit when an ally is right across the foe'],
    ['Cover', '+4 AC and +2 Reflex; soft cover (a creature in the way) +4 AC against ranged attacks'],
    ['Prone', '−4 on melee attacks; +4 AC against ranged attacks, −4 AC against melee'],
    ['Higher ground', '+1 on melee attacks'],
    ['Shooting into melee', '−4 unless you have Precise Shot'],
    ['Concentration when hit', 'DC 10 + damage taken + spell level'],
  ] },
];
