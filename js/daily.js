// Daily uses (Build tab): every limited ability a character has, with its uses a day, so the player can check them off
// as they're spent and start a new day. state.daily = { key: uses spent }. No page code here.
import { channelEnergy, layOnHands, smite } from './rules.js';
import { featureHandling } from './feature-coverage.js';
import { featureLevel } from './archetypes.js';
import { blackBlade } from './archetype-choices.js';

// Features the Actions card rolls (feature-coverage.js 'roll') that also have a daily limit, so they get a counter too.
const ROLL_AND_DAILY = new Set(['monk:quivering palm']);

const levelOf = (counts, ids) => Math.max(0, ...counts.filter(e => ids.includes(e.cls.id)).map(e => e.level));
const lower = s => String(s || '').toLowerCase();
const key = s => lower(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// "smite evil 3/day" / "Wild shape (2/day)" -> ['smite evil', 3].
const perDay = s => { const m = String(s).match(/^(.*?)\s*\(?(\d+)\/day\)?\s*$/i); return m ? [m[1].trim(), Number(m[2])] : null; };
// Uses the rules work out elsewhere (rules.js), so their "N/day" table entries aren't listed twice.
const COMPUTED = new Set(['smite evil', 'smite good', 'channel energy', 'lay on hands', 'touch of corruption']);

// Feats that make a pool bigger: feat name -> [the pools it adds to (by name), how much each time it's taken].
export const EXTRA_POOL_FEATS = {
  'Extra Ki': [/^Ki pool/i, 2], 'Extra Rage': [/^Rage$/i, 6], 'Extra Performance': [/^(Bardic performance|Raging song)$/i, 6],
  'Extra Bombs': [/^Bombs$/i, 2], 'Extra Arcane Pool': [/^Arcane pool$/i, 2], 'Extra Grit': [/^Grit$/i, 2],
  'Extra Panache': [/^Panache$/i, 2], 'Extra Inspiration': [/^Inspiration$/i, 3], 'Extra Lay On Hands': [/^Lay on hands$/i, 2],
  'Extra Reservoir': [/^Arcane reservoir$/i, 3],
};

// [{ key, name, max, unit ('uses' | 'rounds' | 'points' | 'spells'), note, how, cls, feature, text }] for the character.
// how: how the total is worked out; cls + feature: the class feature whose rules text explains it (or text, for a chosen
// power). view: computeView's result (counts, stats, haveFeats, casting); extra: { spellTables: [{ cls, table }] for
// spontaneous casters, bladebound: bool }.
// items: magic items' uses a day ({ key, name, max, unit, note, text, item }: item-uses.js ownedItemUses).
// powers: chosen powers with a daily limit (school, domain, bloodline, order... powers: see powerUses), { name, max, unit, text }.
export function dailyUses(view, { spellTables = [], bladebound = false, powers = [], items = [] } = {}) {
  const { counts, stats } = view;
  const mod = stats.mod;
  const out = [];
  const add = (name, max, unit = 'uses', note = '', more = {}) => { if (max > 0) out.push({ key: key(name), name, max, unit, note, ...more }); };
  const sg = n => (n < 0 ? `− ${-n}` : `+ ${n}`);
  // Where its rules text is: a class (the first of `ids` the character has) and the feature's name.
  const from = (ids, feature) => ({ cls: counts.find(e => ids.includes(e.cls.id))?.cls.id || '', feature });
  // Rounds a day: rage and bloodrage (4 + Con modifier + 2 a level after 1st), bardic performance and raging song
  // (4 + Cha modifier + 2 a level after 1st).
  const rage = levelOf(counts, ['barbarian', 'barbarian-unchained']);
  const rounds = (ab, n, lv) => `4 ${sg(n)} (${ab} modifier) + 2 for each level after 1st (${2 * (lv - 1)})`;
  if (rage) add('Rage', 4 + mod.con + 2 * (rage - 1), 'rounds', '', { how: rounds('Constitution', mod.con, rage), ...from(['barbarian', 'barbarian-unchained'], 'Rage') });
  const blood = levelOf(counts, ['bloodrager']);
  if (blood) add('Bloodrage', 4 + mod.con + 2 * (blood - 1), 'rounds', '', { how: rounds('Constitution', mod.con, blood), ...from(['bloodrager'], 'Bloodrage') });
  const bard = levelOf(counts, ['bard']);
  if (bard) add('Bardic performance', 4 + mod.cha + 2 * (bard - 1), 'rounds', '', { how: rounds('Charisma', mod.cha, bard), ...from(['bard'], 'Bardic Performance') });
  const skald = levelOf(counts, ['skald']);
  if (skald) add('Raging song', 4 + mod.cha + 2 * (skald - 1), 'rounds', '', { how: rounds('Charisma', mod.cha, skald), ...from(['skald'], 'Raging Song') });
  // Pools.
  const monk = levelOf(counts, ['monk']);
  const half = (lv, what, ab, n) => `half your ${what} level (${Math.floor(lv / 2)}) ${sg(n)} (${ab} modifier)`;
  if (monk >= 4) add('Ki pool', Math.floor(monk / 2) + mod.wis, 'points', '', { how: half(monk, 'monk', 'Wisdom', mod.wis), ...from(['monk'], 'Ki Pool') });
  const umonk = levelOf(counts, ['monk-unchained']);
  if (umonk >= 3) add('Ki pool', Math.floor(umonk / 2) + mod.wis, 'points', '', { how: half(umonk, 'monk', 'Wisdom', mod.wis), ...from(['monk-unchained'], 'Ki Pool') });
  const ninja = levelOf(counts, ['ninja']);
  if (ninja >= 2) add('Ki pool (ninja)', Math.floor(ninja / 2) + mod.cha, 'points', '', { how: half(ninja, 'ninja', 'Charisma', mod.cha), ...from(['ninja'], 'Ki Pool') });
  if (levelOf(counts, ['gunslinger'])) add('Grit', Math.max(1, mod.wis), 'points', 'regained by confirming a critical or a killing blow with a firearm',
    { how: 'your Wisdom modifier (at least 1)', ...from(['gunslinger'], 'Grit') });
  if (levelOf(counts, ['swashbuckler'])) add('Panache', Math.max(1, mod.cha), 'points', 'regained by a critical or a killing blow with a light or one-handed piercing weapon',
    { how: 'your Charisma modifier (at least 1)', ...from(['swashbuckler'], 'Panache') });
  const magus = levelOf(counts, ['magus']);
  if (magus) add('Arcane pool', Math.max(1, Math.floor(magus / (bladebound ? 3 : 2)) + mod.int), 'points', '',
    { how: `${bladebound ? 'a third' : 'half'} of your magus level (${Math.floor(magus / (bladebound ? 3 : 2))}) ${sg(mod.int)} (Intelligence modifier), at least 1${bladebound ? ' (bladebound)' : ''}`, ...from(['magus'], 'Arcane Pool') });
  // A bladebound magus's black blade has an arcane pool of its own (Ultimate Magic): 1 + its Intelligence bonus, for
  // its powers (black blade strike, energy attunement at 5th, teleport blade at 9th, spell defense at 17th).
  const blade = bladebound && blackBlade(magus);
  if (blade) add('Black blade arcane pool', 1 + Math.floor((blade.int - 10) / 2), 'points', 'the black blade’s own pool, for its powers',
    { how: `1 + the black blade’s Intelligence bonus (Int ${blade.int}: +${Math.floor((blade.int - 10) / 2)})` });
  // Weapon bonds (weapon-bonds.js): divine bond and fiendish boon uses, sacred weapon rounds.
  for (const [id, name, feature] of [['paladin', 'Divine bond', 'Divine Bond'], ['antipaladin', 'Fiendish boon', 'Fiendish Boon']]) {
    const lv = levelOf(counts, [id]);
    if (lv >= 5) add(name, Math.min(4, 1 + Math.floor((lv - 5) / 4)), 'uses', 'the weapon bond: the mount’s calling is once a day instead',
      { how: 'once a day at 5th level, one more every 4 levels after (4 at 17th)', ...from([id], feature) });
  }
  const warpriest = levelOf(counts, ['warpriest']);
  if (warpriest >= 4) add('Sacred weapon', warpriest, 'rounds', 'enhancing a sacred weapon', { how: `your warpriest level (${warpriest})`, ...from(['warpriest'], 'Sacred Weapon') });
  const arcanist = levelOf(counts, ['arcanist']);
  if (arcanist) add('Arcane reservoir', 3 + arcanist, 'points', 'holds at most 3 + your arcanist level; starts the day at 3 + half your level',
    { how: `3 + your arcanist level (${arcanist})`, ...from(['arcanist'], 'Arcane Reservoir') });
  const inv = levelOf(counts, ['investigator']);
  if (inv) add('Inspiration', Math.max(1, Math.floor(inv / 2) + mod.int), 'uses', '', { how: `${half(inv, 'investigator', 'Intelligence', mod.int)}, at least 1`, ...from(['investigator'], 'Inspiration') });
  const alch = levelOf(counts, ['alchemist']);
  if (alch) add('Bombs', alch + mod.int, 'uses', '', { how: `your alchemist level (${alch}) ${sg(mod.int)} (Intelligence modifier)`, ...from(['alchemist'], 'Bomb') });
  const wp = levelOf(counts, ['warpriest']);
  if (wp) add('Blessings', 3 + Math.floor(wp / 2), 'uses', '', { how: `3 + half your warpriest level (${Math.floor(wp / 2)})`, ...from(['warpriest'], 'Blessings') });
  if (wp >= 2) add('Fervor', Math.floor(wp / 2) + mod.wis, 'uses', '', { how: half(wp, 'warpriest', 'Wisdom', mod.wis), ...from(['warpriest'], 'Fervor') });
  const psy = levelOf(counts, ['psychic']);
  if (psy) add('Phrenic pool', Math.floor(psy / 2) + Math.max(mod.wis, mod.cha), 'points', 'Wisdom or Charisma, by your discipline',
    { how: half(psy, 'psychic', 'Wisdom or Charisma', Math.max(mod.wis, mod.cha)), ...from(['psychic'], 'Phrenic Pool') });
  // Shadow jump (shadowdancer 4th level): 40 ft. a day, doubling every two levels (320 ft. at 10th), in jumps that each
  // count as at least 10 ft., so counted in 10-ft. jumps.
  const sd = levelOf(counts, ['shadowdancer']);
  if (sd >= 4) {
    const feet = 40 * 2 ** Math.floor((sd - 4) / 2);
    add('Shadow jump (10 ft. each)', feet / 10, 'uses', `${feet} ft. a day`, { how: `40 ft. a day at 4th level, doubling every two levels after (${feet} ft. at ${sd}th), each jump at least 10 ft.`, ...from(['shadowdancer'], 'Shadow Jump') });
  }
  // Dragon disciple breath weapon (3rd level): once a day, plus the draconic bloodline's own uses once the sorcerer
  // level (dragon disciple levels added) grants them: 1 at 9th, 2 at 17th, 3 at 20th.
  const dd = levelOf(counts, ['dragon-disciple']);
  if (dd >= 3) {
    const eff = levelOf(counts, ['sorcerer']) + dd;
    const blood = eff >= 20 ? 3 : eff >= 17 ? 2 : eff >= 9 ? 1 : 0;
    add('Breath weapon', 1 + blood, 'uses', '', { how: `once a day from dragon disciple${blood ? `, plus ${blood} from the draconic bloodline at sorcerer level ${eff}` : ''}`, ...from(['dragon-disciple'], 'Breath Weapon') });
  }
  // Worked out by the rules elsewhere: channel energy, lay on hands / touch of corruption, smite.
  const classOf = name => counts.find(e => e.cls.name === name)?.cls.id || '';
  for (const c of channelEnergy(stats, view.haveFeats)) add(`Channel ${c.energy} energy${c.source !== 'Cleric' ? ` (${c.source})` : ''}`, c.uses, 'uses', '',
    { how: `${(stats.channelFrom || []).some(f => f.source === c.source) ? 1 : 3} ${sg(mod.cha)} (Charisma modifier), and more from feats such as Extra Channel`,
      cls: classOf(c.source) || from(['cleric', 'oracle', 'warpriest', 'paladin'], '').cls, feature: 'Channel Energy',
      text: (stats.channelFrom || []).find(f => f.source === c.source)?.text || '' });
  for (const l of layOnHands(stats)) add(l.name, l.uses, 'uses', '', { how: `half your level ${sg(mod.cha)} (Charisma modifier)`, ...from(['paladin', 'antipaladin'], l.name) });
  for (const s of smite(stats)) add(s.name, s.uses, 'uses', '', { how: 'once a day, and one more at 4th level and every 3 levels after', ...from(['paladin', 'antipaladin'], s.name) });
  // Every other "N/day" entry on a class table (challenge, judgment, wild shape, knockout...): the latest one reached.
  for (const e of counts) {
    const latest = new Map();
    for (const row of e.cls.progression.slice(0, e.level)) {
      for (const s of row.special || []) {
        const p = perDay(s);
        if (p && !COMPUTED.has(lower(p[0]))) latest.set(lower(p[0]), [p[0][0].toUpperCase() + p[0].slice(1), p[1]]);
      }
    }
    for (const [name, n] of latest.values()) add(`${name}${counts.length > 1 ? ` (${e.cls.name})` : ''}`, n, 'uses', '', { how: `${n}/day at ${e.cls.name} level ${e.level} (the class table)`, cls: e.cls.id, feature: name });
  }
  // (Features with a roll on the Actions card that are also limited a day, like quivering palm, are in ROLL_AND_DAILY.)
  // Other class features with a daily limit (feature-coverage.js marks them 'daily'): read from their rules text, or
  // worked out here when the text's wording is one powerUses can't follow. Skipped when already listed (a table "N/day").
  for (const e of counts) {
    const replaced = new Set(e.cls.progression.flatMap(r => r.replaced || []).map(lower));
    for (const f of e.cls.features || []) {
      const id = `${e.cls.id}:${lower(f.name)}`;
      if ((featureHandling(e.cls.id, f.name) !== 'daily' && !ROLL_AND_DAILY.has(id)) || replaced.has(lower(f.name)) || out.some(x => x.key === key(f.name))) continue;
      const lv = featureLevel(e.cls, f) || Number(String(f.text).match(/^\s*(?:At|Starting at|Beginning at) (\d+)(?:st|nd|rd|th) level/i)?.[1]) || 1;
      if (e.level < lv) continue;
      const own = FEATURE_USES[id];
      const u = own ? own(e.level, mod) : powerUses(f.text, e.level, mod);
      if (u && u.max > 0) add(f.name, u.max, u.unit, '', { how: own ? u.how : `from its rules text, at ${e.cls.name} level ${e.level}`, cls: e.cls.id, feature: f.name });
    }
  }
  // Archetype features with a daily limit, read from their rules text at the class level. Skipped when a counter of that
  // name is already listed (an archetype's "Wild Shape" changing the druid's keeps the one counter).
  for (const e of counts) {
    for (const r of e.cls.progression.slice(0, e.level)) {
      for (const f of r.archetype_features || []) {
        const name = limitedName(f.text, archetypeFeatureName(f.name));
        const k = key(name);
        if (out.some(x => x.key === k || key(x.name.replace(/\s*\(.*\)$/, '')) === k)) continue;
        const u = powerUses(f.text, e.level, mod);
        if (!u || u.max <= 0) continue;
        const how = `from its rules text (${f.archetype}), at ${e.cls.name} level ${e.level}`;
        // "This alters martial flexibility." / "This ability modifies wild shape.": that counter takes the new limit.
        const target = String(f.text || '').match(/\b(?:alters|modifies|changes|replaces)\s+(?:the\s+)?(?:[a-z]+'s\s+)?([a-z' -]+?)(?:\s+(?:ability|class feature))?\s*[.,;]/i);
        const old = target && out.find(x => key(x.name.replace(/\s*\(.*\)$/, '')) === key(target[1]));
        if (old) Object.assign(old, { name, max: u.max, unit: u.unit, how, text: f.text || '', cls: '', feature: '' });
        else add(name, u.max, u.unit, '', { how, text: f.text || '' });
      }
    }
  }
  // Chosen powers (school, domain, bloodline...).
  for (const p of powers) if (!out.some(x => x.key === key(p.name))) add(p.name, p.max, p.unit || 'uses', p.note || '', { how: p.how || '', text: p.text || '' });
  // Magic items' uses a day (item-uses.js ownedItemUses): item marks one shown on its own row in Gear (an ability on
  // armor or a weapon shows with the other abilities).
  for (const it of items) add(it.name, it.max, it.unit, it.note, { key: it.key, item: it.item, power: it.power, how: 'from the item’s description', text: it.text });
  // Feats that add to a pool ("Your ki pool increases by 2"), each time taken.
  for (const [feat, [test, n]] of Object.entries(EXTRA_POOL_FEATS)) {
    const times = (view.haveFeats || []).filter(f => f === feat).length;
    if (!times) continue;
    for (const x of out.filter(e => test.test(e.name))) {
      x.max += n * times;
      x.how = `${x.how || 'from your class'}, + ${n * times} from ${feat}${times > 1 ? ` (taken ${times} times)` : ''}`;
    }
  }
  // Spontaneous casters: spells a day of each level.
  for (const { cls, table } of spellTables) {
    for (const r of table.rows) if (r.spellLevel >= 1 && r.canCast && r.total) add(`${cls.name} ${ordinal(r.spellLevel)}-level spells`, r.total, 'spells', '',
      { how: `spells per day from the ${cls.name.toLowerCase()} table, plus bonus spells for a high casting ability`, cls: cls.id, feature: 'Spells' });
  }
  // One entry per key (two classes giving the same pool).
  return [...new Map(out.map(x => [x.key, x])).values()];
}
// An archetype feature's name without its "(Su)" / "(Ex or Su)" / "(Sp, Su)" tag.
export const archetypeFeatureName = name => String(name).replace(/\s*\((?:Ex|Su|Sp)(?:(?:,\s*|\s+or\s+)(?:Ex|Su|Sp))*\)\s*$/i, '');

// A feature that lists several abilities ("Deeds", "Revelations", "Benefactor Hexes") names its counter after the one
// with the daily limit: the "Divining Dance (Su)" heading nearest before the first "per day". fallback: the feature's name.
export function limitedName(text, fallback) {
  const t = String(text || '').replace(/\s+/g, ' ');
  const at = t.search(/\b(?:once|twice|three times|four times|five times|times|rounds|minutes) (?:per|a) day\b/i);
  if (at < 0) return fallback;
  const heads = [...t.slice(0, at).matchAll(/([A-Z][A-Za-z'-]*(?: (?:of|the|and|to|[A-Z][A-Za-z'-]*))*) \((?:Ex|Su|Sp)(?:(?:,\s*|\s+or\s+)(?:Ex|Su|Sp))*\):?/g)];
  return heads.length ? heads[heads.length - 1][1] : fallback;
}

// Daily limits whose wording powerUses can't follow: class:feature (lower case) -> (class level, mods) -> { max, unit, how }.
const FEATURE_USES = {
  'samurai:honorable stand': lv => ({ max: lv >= 16 ? 2 : 1, unit: 'uses', how: 'once a day at 11th level, twice at 16th' }),
  'shadowdancer:shadow power': lv => ({ max: lv >= 10 ? 2 : 1, unit: 'uses', how: 'once a day at 8th level, twice at 10th' }),
  'shadowdancer:shadow illusion': lv => ({ max: Math.floor(lv / 2), unit: 'uses', how: `once a day per two shadowdancer levels (${lv})` }),
  'pathfinder-chronicler:live to tell the tale': lv => ({ max: Math.floor(lv / 2), unit: 'uses', how: `once a day per two Pathfinder chronicler levels (${lv})` }),
  'spiritualist:calm spirit': lv => ({ max: Math.min(4, 1 + (lv >= 11 ? 1 + Math.floor((lv - 11) / 4) : 0)), unit: 'uses',
    how: 'once a day at 7th level, one more at 11th and every 4 levels after (4 at 19th)' }),
  'spiritualist:bonded manifestation': lv => ({ max: 3 + (lv >= 17 ? 2 : 1) * lv, unit: 'rounds',
    how: lv >= 17 ? `3 + twice your spiritualist level (${2 * lv}; dual bond)` : `3 + your spiritualist level (${lv})` }),
  // Dual bond raises bonded manifestation's rounds (above); it has no uses of its own.
  'spiritualist:dual bond': () => null,
  // Shadow jump has its own counter in 10-ft. jumps (dailyUses).
  'shadowdancer:shadow jump': () => null,
};

const ordinal = n => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;

// A power's uses a day from its rules text, at a class level with the ability modifiers: { max, unit } or null when the
// text gives no daily limit. The wordings: "a number of times per day equal to 3 + your Wisdom modifier", "rounds per day
// equal to (1/2) your cleric level", "once per day at 8th level, and an additional time per day for every four levels
// beyond 8th", "At 17th level, you can use this ability twice per day", "once per day at 9th level, twice per day at 17th,
// and three times per day at 20th", "once per day, plus one additional time per day at 12th level and every 4 levels
// thereafter", "three times per day", "once per day".
const ABILITY_WORD = { strength: 'str', dexterity: 'dex', constitution: 'con', intelligence: 'int', wisdom: 'wis', charisma: 'cha' };
const COUNT_WORD = { once: 1, twice: 2, 'three times': 3, 'four times': 4, 'five times': 5 };
const NUM_WORD = { two: 2, three: 3, four: 4, five: 5, six: 6 };
// An amount in words, added up term by term: "3 + her Wisdom modifier", "1/2 his antipaladin level plus his Charisma
// bonus", "half her paladin level + her Charisma modifier", "twice her inquisitor level", "double her Wisdom bonus",
// "his Charisma modifier + double his medium level", "4 + his Charisma modifier at 1st level, plus 1 additional round
// per day for each level beyond 1st". It stops at the first part that isn't a number, a level or an ability, so the rest
// of the sentence ("..., a songhealer can cause...", "as per a cleric with an effective level...") isn't counted.
const WHOSE = "(?:(?:your|his|her|their|its|the [a-z' -]+?'s)\\s+)?";
const TIMES = '(1/2|1/4|half|one-half|twice|double|\\d+ times)\\s+(?:of\\s+)?';
const LEVEL_TERM = new RegExp(`^(?:${TIMES})?${WHOSE}(?:[a-z-]+\\s+){0,3}?(?:class\\s+)?levels?\\b`, 'i');
const ABILITY_TERM = new RegExp(`^(?:${TIMES})?${WHOSE}(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)(?:\\s+or\\s+(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma))?\\s+(?:modifier|bonus)`, 'i');
const factor = w => (!w ? 1 : /^1\/4$/.test(w) ? 0.25 : /^(1\/2|half|one-half)$/i.test(w) ? 0.5 : /^(twice|double)$/i.test(w) ? 2 : Number(w.split(' ')[0]));
export function amountOf(expr, level, mod = {}) {
  // "(minimum +1)" is a floor, not a part to add.
  let rest = String(expr || '').replace(/\(minimum[^)]*\)/gi, '');
  let n = 0;
  // "plus 1 (additional) round (per day) for every/each (inquisitor) level above/beyond/after 4th"
  const beyond = rest.match(/,?\s*plus (\d+) (?:additional )?\w+(?: per day)? for (?:every|each) (?:[a-z]+ )?level (?:above|beyond|after) (\d+)(?:st|nd|rd|th)?/i);
  if (beyond) { n += Number(beyond[1]) * Math.max(0, level - Number(beyond[2])); rest = rest.replace(beyond[0], ''); }
  for (const raw of rest.split(/\s*(?:\+|\bplus\b)\s*/i)) {
    const part = raw.trim();
    const num = part.match(/^(\d+)\b(?!\s*(?:times|\/))/);
    const lv = part.match(LEVEL_TERM);
    const ab = part.match(ABILITY_TERM);
    // "his Strength or Dexterity modifier, whichever is higher": the higher of the two.
    if (ab) n += Math.floor(factor(ab[1]) * Math.max(...[ab[2], ab[3]].filter(Boolean).map(w => mod[ABILITY_WORD[w.toLowerCase()]] || 0)));
    else if (lv) n += Math.floor(factor(lv[1]) * level);
    else if (num) n += Number(num[1]);
    else break;
  }
  return n;
}

export function powerUses(text, level, mod = {}) {
  const t = String(text || '').replace(/\s+/g, ' ');
  // "a number of <unit> per day equal to <amount>": the amount is added up from its parts (3 +, a class level or half
  // of it, an ability modifier or bonus, "3 times your level", "plus 1 round for every inquisitor level above 4th").
  const eq = t.match(/(?:number|total number) of (times|rounds|minutes|bolts[a-z ]*?|uses)(?: of this effect)? per day (?:is )?equal to ([^.;]*)/i)
    || t.match(/(times|rounds|minutes) per day equal to ([^.;]*)/i);
  if (eq) {
    const unit = /rounds/i.test(eq[1]) ? 'rounds' : /minutes/i.test(eq[1]) ? 'minutes' : /bolt/i.test(eq[1]) ? 'bolts' : 'uses';
    const least = Number(t.match(/\(minimum (\d+)/i)?.[1] || 0);
    return { max: Math.max(least, amountOf(eq[2], level, mod)), unit };
  }
  // "1 minute per day per cleric level", "10 feet per cleric level per day", "3 times your wizard level per day" (points).
  const perLevel = t.match(/(\d+) (minute|foot|feet) per day per [a-z]+ level/i) || t.match(/(\d+) (feet) per [a-z]+ level per day/i);
  if (perLevel) return { max: Number(perLevel[1]) * level, unit: /min/i.test(perLevel[2]) ? 'minutes' : 'feet' };
  const timesLevel = t.match(/equal to (\d+) times your [a-z]+ level per day/i);
  if (timesLevel) return { max: Number(timesLevel[1]) * level, unit: 'points' };
  const every = t.match(/once per day at (\d+)(?:st|nd|rd|th) level,? (?:and|plus) (?:an|one) additional time per day for every (\w+) (?:[a-z]+ )?levels?/i);
  if (every) {
    const from = Number(every[1]);
    const step = NUM_WORD[every[2].toLowerCase()] || Number(every[2]) || 4;
    return level >= from ? { max: 1 + Math.floor((level - from) / step), unit: 'uses' } : { max: 0 };
  }
  const plusAt = t.match(/once per day, plus one additional time per day at (\d+)(?:st|nd|rd|th) level and every (\d+) levels/i);
  if (plusAt) {
    const from = Number(plusAt[1]);
    return { max: 1 + (level >= from ? 1 + Math.floor((level - from) / Number(plusAt[2])) : 0), unit: 'uses' };
  }
  // Steps by level: "once per day at 9th level, twice per day at 17th..." and "At 17th level, you can use this ability twice per day".
  const steps = [...[...t.matchAll(/(once|twice|three times|four times) per day at (\d+)(?:st|nd|rd|th)/gi)].map(m => [m[1], m[2]]),
    // (Only "At 17th level, ..." starting a sentence: "once per day at 9th level, twice per day at 17th" is the first kind.)
    ...[...t.matchAll(/(?:^|[.!]\s+)At (\d+)(?:st|nd|rd|th) level,[^.]*?(once|twice|three times|four times) per day/gi)].map(m => [m[2], m[1]])]
    .map(([w, lv]) => [COUNT_WORD[w.toLowerCase()], Number(lv)]);
  // "once per day for every 4 fighter levels he has", "once per day per two class levels".
  const perLevels = t.match(/\bonce per day (?:for every|per|for each) (\w+) (?:[a-z]+ )?levels?\b/i);
  if (perLevels && stepOf(perLevels[1]) > 1) return { max: Math.floor(level / stepOf(perLevels[1])), unit: 'uses' };
  const flat = t.match(/\b(once|twice|three times|four times|five times) per day(?! at)/i);
  const plain = flat ? COUNT_WORD[flat[1].toLowerCase()] : 0;
  if (steps.length) {
    const base = Math.max(plain, ...steps.filter(([, lv]) => level >= lv).map(([n]) => n), 0);
    return { max: base + (base && flat ? moreUses(t.slice(flat.index), level) : 0), unit: 'uses' };
  }
  if (plain) return { max: plain + moreUses(t.slice(flat.index), level), unit: 'uses' };
  return null;
}

// More uses a level brings, after a flat count: "plus once per six levels beyond 2nd", "plus one additional time per
// day for every 4 cavalier levels he has beyond 2nd", "one additional demolition bomb per day at 5th level and every 4
// alchemist levels thereafter". t: the text from the flat count on.
const stepOf = w => NUM_WORD[String(w).toLowerCase()] || Number(w) || 0;
function moreUses(t, level) {
  const beyond = t.match(/^[^.]*?\bplus (?:once|one(?: additional| more)?(?: time| use)?|1 (?:additional|more)(?: time| use)?)(?: per day)? (?:for every|per|every) (\w+) (?:[a-z]+ )?levels? (?:(?:she|he|it|you) (?:has|have|possesses|possess) )?(?:beyond|after|above) (\d+)/i);
  if (beyond && stepOf(beyond[1])) return Math.max(0, Math.floor((level - Number(beyond[2])) / stepOf(beyond[1])));
  const from = t.match(/^[^.]*?(?:\.\s*[^.]*?)?\b(?:one|1) additional [a-z ]*?per day at (\d+)(?:st|nd|rd|th) level and (?:every|each) (\w+) (?:[a-z]+ )?levels? (?:thereafter|after that)/i);
  if (from && stepOf(from[2])) return level >= Number(from[1]) ? 1 + Math.floor((level - Number(from[1])) / stepOf(from[2])) : 0;
  return 0;
}

// Uses left of an entry: its max less what's spent today (never below 0).
export const usesLeft = (entry, daily = {}) => Math.max(0, entry.max - Math.min(entry.max, daily[entry.key] || 0));
