// Undo (pure functions, no page code): a copy of the character is kept before each change, and Undo puts the last one
// back. This says what a change touched, in plain words for the Undo button ("Undo: hit points"), and whether a change
// joins the one before it (typing a name or notes letter by letter is one change, not one per letter).

// How many changes back Undo can go.
export const UNDO_MAX = 30;

const WORDS = {
  hpCurrent: 'hit points', hpLog: 'hit points', tempHp: 'temporary hit points', daily: 'daily uses', buffs: 'effects', round: 'round',
  prepared: 'prepared spells', craftedItems: 'potions, scrolls and wands', inventory: 'equipment', magicItems: 'magic items',
  weapons: 'weapons', combat: 'combat switches', heroPoints: 'hero points', gold: 'gold', xp: 'XP', notes: 'notes',
  name: 'name', spells: 'spells', feats: 'feats', skills: 'skill ranks', traits: 'traits', classLevels: 'classes',
  base: 'ability scores', increases: 'ability increases', race: 'race', burn: 'burn', customEffects: 'custom effects',
  portrait: 'portrait', details: 'details', talents: 'class choices', archetypes: 'archetypes', domains: 'domains',
  armorId: 'armor', shieldId: 'shield', costAdjust: 'costs and adjustments', houseRules: 'house rules',
};
// Changes typed letter by letter, joined into one while the same field keeps changing.
const TYPED = new Set(['name', 'notes', 'details']);
// How long a typed change stays open to join (milliseconds).
const JOIN_MS = 2000;

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// The fields a change really changes (ones set to what they already were don't count), sorted.
export const changedKeys = (state, changes) => Object.keys(changes).filter(k => !same(state[k], changes[k])).sort();

// "hit points", "daily uses and effects", "classes and 2 more": what an Undo would take back.
export function undoWords(keys) {
  const words = [...new Set(keys.map(k => WORDS[k] || 'other changes'))];
  if (!words.length) return 'last change';
  if (words.length > 2) return `${words[0]} and ${words.length - 1} more`;
  return words.join(' and ');
}

// Whether a change joins the last one kept: the same typed field, changed again soon after. last: { keys, at } or null.
export const joinsLast = (last, keys, now) => !!last && keys.length === 1 && TYPED.has(keys[0])
  && last.keys.length === 1 && last.keys[0] === keys[0] && now - last.at < JOIN_MS;
