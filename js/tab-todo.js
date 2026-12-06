// Which tabs still have something to finish, for the light red tint on the tab buttons. No page code here, so it can be
// tested on its own.
//
// left: what is still to do, all numbers (0 when done) except noRace / noClass:
//   noRace, raceFeatsLeft (a racial bonus feat's skill or weapon not chosen), languagesLeft (bonus languages not chosen), pointsLeft (point buy; negative is over budget), increasesLeft, flexibleLeft (racial +2 not chosen),
//   noClass, classChoicesLeft, ranksLeft (negative is too many), featsLeft, traitsLeft, spellsLeft (spells known not
//   chosen), noSpells (a caster with no spells chosen at all), levelsBehind (levels the character's XP reaches beyond
//   the levels taken), xpLevel (the level that XP reaches).
// names: optional { feats: [slot labels], raceFeats: [trait names] } to say which ones.
// Returns { tabId: 'why' } for each tab with something left (tab ids as in index.html: 'character' is the Build tab).
export function tabsToDo(left = {}, names = {}) {
  const out = {};
  const n = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
  const which = list => (list?.length ? ` (${list.join(', ')})` : '');
  if (left.noRace) out.character = 'Choose a race';
  else {
    const race = [left.raceFeatsLeft > 0 && `${n(left.raceFeatsLeft, 'racial bonus feat choice')} to make${which(names.raceFeats)}`,
      left.languagesLeft > 0 && `${n(left.languagesLeft, 'language')} to choose (Race card)`].filter(Boolean);
    if (race.length) out.character = race.join('; ');
  }
  const abilities = [];
  if (left.pointsLeft > 0) abilities.push(`${n(left.pointsLeft, 'point')} left to spend`);
  if (left.pointsLeft < 0) abilities.push(`${n(-left.pointsLeft, 'point')} over budget`);
  if (left.flexibleLeft > 0) abilities.push('racial ability bonus to choose');
  if (left.increasesLeft > 0) abilities.push(`${n(left.increasesLeft, 'ability increase')} to choose`);
  if (abilities.length) out.abilities = abilities.join('; ');
  if (left.noClass) out.classes = 'Choose a class';
  else if (left.classChoicesLeft > 0) out.classes = `${n(left.classChoicesLeft, 'class choice')} to make`;
  // XP enough for a new level: add it on the Classes tab (and the Character tab says so too); its new choices then show here.
  if (left.levelsBehind > 0 && !left.noClass) {
    const up = `your XP reaches level ${left.xpLevel}: add ${n(left.levelsBehind, 'level')}`;
    out.classes = out.classes ? `${out.classes}; ${up}` : up[0].toUpperCase() + up.slice(1);
    out.build = `Level up: ${up} (Classes tab, or XP on the banner)`;
  }
  if (left.ranksLeft > 0) out.skills = `${n(left.ranksLeft, 'skill rank')} left to spend`;
  if (left.ranksLeft < 0) out.skills = `${n(-left.ranksLeft, 'skill rank')} too many`;
  const feats = [];
  if (left.featsLeft > 0) feats.push(`${n(left.featsLeft, 'feat')} to choose${which(names.feats)}`);
  if (left.traitsLeft > 0) feats.push(`${n(left.traitsLeft, 'trait')} to choose`);
  if (feats.length) out.feats = feats.join('; ');
  if (left.spellsLeft > 0) out.spells = `${n(left.spellsLeft, 'spell')} to choose`;
  else if (left.noSpells) out.spells = 'Choose your spells';
  return out;
}

// What's next (the button above the tabs): the first tab with something left, in the order a character is built (race,
// abilities, class, skills, feats and traits, spells), or Classes first when the XP reaches a level not yet added; and the
// card on it to scroll to ('' for the top of the tab). todo: tabsToDo's result. Returns { tab, card, why } or null.
const NEXT_ORDER = ['character', 'abilities', 'classes', 'skills', 'feats', 'spells'];
export function nextToDo(todo = {}) {
  const order = todo.build ? ['classes', ...NEXT_ORDER.filter(t => t !== 'classes')] : NEXT_ORDER;
  const tab = order.find(t => todo[t]);
  if (!tab) return null;
  const why = todo[tab];
  const card = { character: 'race-card', skills: 'skills-card', spells: 'spell-add-card',
    feats: /\bfeats?\b/.test(why) ? 'feats-card' : 'traits-card' }[tab] || '';
  return { tab, card, why };
}
