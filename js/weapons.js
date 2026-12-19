// Weapon rules: proficiency, attack bonus and damage for a carried weapon, and its price.
// No page code here, so these functions can be tested on their own.

import { magicPart, magicPrefix } from './crafting.js';
import { weaponMaterialById } from './materials.js';
const lower = s => String(s ?? '').toLowerCase();

// Which weapons a class and race are proficient with, read from the class's "Weapon and Armor Proficiency"
// text and the race's weapon familiarity trait. Returns a test function: proficient(weapon) -> true/false.
// Pass a list of classes for a multiclass character: proficient if any class is.
export function proficiencyTest(clsOrList, race) {
  if (Array.isArray(clsOrList)) {
    const tests = clsOrList.map(c => proficiencyTest(c, race));
    return w => tests.some(t => t(w));
  }
  const cls = clsOrList;
  const classText = lower((cls.features || []).find(f => /proficien/i.test(f.name))?.text);
  const raceText = lower((race?.traits || []).filter(t => /weapon familiarity|familiarity/i.test(t.name)).map(t => t.text).join(' '));
  // "all simple weapons", "all simple and martial weapons"
  const simple = /simple (and martial )?weapons/.test(classText);
  const martial = /martial weapons/.test(classText);
  const firearms = /firearms/.test(classText) && !/not proficient with firearms/.test(classText);
  // "treat any weapon with the word 'elven' in its name as a martial weapon"
  const racialWords = [...raceText.matchAll(/word ["“']?([a-z]+)["”']? in (?:its|their) name/g)].map(m => m[1]);
  // A weapon named in the text as a whole word, singular or plural ("longbows"); "composite longbow" also
  // matches "longbow" (elves are proficient with longbows, including composite longbows).
  const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const named = w => {
    const name = lower(w.name);
    const base = name.replace(/^composite /, '');
    const re = new RegExp(`\\b(${escapeRe(name)}|${escapeRe(base)})s?\\b`);
    return re.test(classText) || re.test(raceText);
  };
  return w => {
    // Everyone is proficient with unarmed strikes (Core Rulebook, Unarmed Attacks).
    if (w.id === 'unarmed-strike') return true;
    if (w.firearm && firearms) return true;
    if (w.proficiency === 'simple' && simple) return true;
    if (w.proficiency === 'martial' && martial) return true;
    // Racial weapons count as martial for races with familiarity (e.g. an elf with an elven curve blade).
    if (martial && racialWords.some(word => lower(w.name).includes(word))) return true;
    return named(w);
  };
}

// How much of the character's Str modifier goes to damage.
// Two-handed melee: 1.5×. Thrown weapons, slings and composite bows: 1×. Other bows: only a Str penalty.
// Crossbows, firearms and technological weapons: none.
// A composite bow (Core Rulebook): made for a strength rating; it adds your Str bonus to damage up to that rating, and
// you take -2 on attacks with it if your Str bonus is lower. The rating it counts with: the one set on it, or your
// Str bonus with the adaptive ability, or when none is set (older saved weapons). null for other weapons.
export const isComposite = weapon => /composite/i.test(weapon?.name || '');
export function compositeRating(weapon, entry = {}, strMod = 0) {
  if (!isComposite(weapon)) return null;
  if ((entry.abilities || []).some(a => a.id === 'adaptive') || !Number.isInteger(entry.strRating)) return Math.max(0, strMod);
  return entry.strRating;
}
// Price of a composite bow's strength rating: 100 gp per point for a longbow, 75 gp for a shortbow.
export const ratingPrice = weapon => (/long/i.test(weapon.name) ? 100 : 75);

export function strToDamage(weapon, strMod, rating = null) {
  const name = lower(weapon.name);
  // 1-1/2 times a Str bonus; a Str penalty isn't multiplied.
  if (weapon.group === 'two-handed') return strMod > 0 ? Math.floor(strMod * 1.5) : strMod;
  if (weapon.group !== 'ranged') return strMod;
  if (weapon.firearm || weapon.category === 'Technological Weapons' ||
      /crossbow|pistol|musket|rifle|blunderbuss|gun|cannon|launcher|blowgun|dart gun/.test(name)) return 0;
  if (/bow/.test(name)) return /composite/.test(name) ? (strMod < 0 ? strMod : Math.min(strMod, rating ?? strMod)) : Math.min(0, strMod);
  return strMod;  // slings and thrown ranged weapons (javelin, dart, shuriken, ...)
}

// "1d8" + 4 -> "1d8+4"; "1d6 fire" + 0 -> "1d6 fire".
export function formatDamage(dice, bonus) {
  if (!dice) return '—';
  if (!bonus) return dice;
  const m = String(dice).match(/^(\S+)(.*)$/);
  return `${m[1]}${bonus > 0 ? '+' : ''}${bonus}${m[2]}`;
}

export const isDouble = weapon => (weapon.special || []).some(s => lower(s) === 'double');
export const isMonkWeapon = weapon => weapon.id === 'unarmed-strike' || (weapon.special || []).some(s => lower(s) === 'monk');
// Light weapons (and unarmed strikes, and the other end of a double weapon) are "light" off-hand weapons.
export const isLight = weapon => weapon.group === 'light' || weapon.group === 'unarmed';

// Monk and brawler unarmed damage: the class table gives Medium damage; Small and Large characters use these
// columns (Core Rulebook, Table 3-11: Small or Large Monk Unarmed Damage).
const UNARMED_BY_SIZE = {
  '1d6': { Small: '1d4', Large: '1d8' },
  '1d8': { Small: '1d6', Large: '2d6' },
  '1d10': { Small: '1d8', Large: '2d8' },
  '2d6': { Small: '1d10', Large: '3d6' },
  '2d8': { Small: '2d6', Large: '3d8' },
  '2d10': { Small: '2d8', Large: '4d8' },
};
export function unarmedForSize(mediumDice, size) {
  return UNARMED_BY_SIZE[mediumDice]?.[size] || mediumDice;
}

// Improved Critical doubles the threat range: "19-20/×2" -> "17-20/×2", "×3" -> "19-20/×3".
// Weapon special abilities that add damage (Core Rulebook and Advanced Player's Guide). `hit`: extra dice on every
// hit, never multiplied on a critical; `burst`: extra dice on a confirmed critical, once per step of the multiplier
// above ×1 (×2 = once, ×3 = twice); `vs`: only against those foes (rolled separately); `note`: something else to know.
export const ABILITY_DAMAGE = {
  flaming: { hit: '1d6', type: 'fire' }, frost: { hit: '1d6', type: 'cold' }, shock: { hit: '1d6', type: 'electricity' },
  corrosive: { hit: '1d6', type: 'acid' },
  'flaming-burst': { hit: '1d6', burst: '1d10', type: 'fire' }, 'icy-burst': { hit: '1d6', burst: '1d10', type: 'cold' },
  'shocking-burst': { hit: '1d6', burst: '1d10', type: 'electricity' }, 'corrosive-burst': { hit: '1d6', burst: '1d10', type: 'acid' },
  thundering: { burst: '1d8', type: 'sonic' },
  merciful: { hit: '1d6', type: 'nonlethal', note: 'all its damage is nonlethal (the wielder can turn this off)' },
  vicious: { hit: '2d6', type: '', note: 'the wielder takes 1d6 damage each hit' },
  holy: { vs: 'evil foes', hit: '2d6' }, unholy: { vs: 'good foes', hit: '2d6' },
  axiomatic: { vs: 'chaotic foes', hit: '2d6' }, anarchic: { vs: 'lawful foes', hit: '2d6' },
  bane: { vs: 'its chosen creature type', hit: '2d6', note: 'against that type it also counts as +2 better (+2 on attack and damage rolls)' },
};

// What a weapon's special abilities add: { hit: [{ dice, type }], burst: [{ dice, type }], vs: [{ name, dice, vs }],
// notes: [text], keen } (keen doubles the threat range; it doesn't stack with Improved Critical).
export function abilityDamage(abilities = []) {
  const out = { hit: [], burst: [], vs: [], notes: [], keen: false };
  for (const a of abilities) {
    if (a.id === 'keen') out.keen = true;
    const d = ABILITY_DAMAGE[a.id];
    if (!d) continue;
    if (d.vs) out.vs.push({ name: a.name, dice: d.hit, vs: d.vs });
    else if (d.hit) out.hit.push({ dice: d.hit, type: d.type, name: a.name });
    if (d.burst) out.burst.push({ dice: d.burst, type: d.type, name: a.name });
    if (d.note) out.notes.push(`${a.name}: ${d.note}`);
  }
  return out;
}

// "1d8+3 plus 1d6 fire" (the extra dice every hit adds).
export function damageWithExtras(damage, fx) {
  return fx.hit.length ? `${damage} plus ${fx.hit.map(x => `${x.dice}${x.type ? ` ${x.type}` : ''}`).join(' plus ')}` : damage;
}

export function improvedCritical(w) {
  if (!w.threat) return w.critical;
  const doubled = 21 - 2 * (21 - w.threat);
  const multiplier = String(w.critical || '').replace(/^\d+-20\//, '');
  return `${doubled}-20/${multiplier}`;
}

// Weapons made for a different size of creature (Core Rulebook, Weapon Size): the sizes offered, and what they change.
export const WEAPON_SIZES = ['Small', 'Medium', 'Large'];
const WEAPON_SIZE_COST = { Small: 1, Medium: 1, Large: 2 };
const WEAPON_SIZE_WEIGHT = { Small: 0.5, Medium: 1, Large: 2 };
const SIZE_ORDER = ['Fine', 'Diminutive', 'Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan', 'Colossal'];
const HANDS = ['light', 'one-handed', 'two-handed'];

// Archetype abilities for big weapons, by class level (0 = the character doesn't have the archetype):
// - Titan Mauler (barbarian, Ultimate Combat): Jotungrip (2nd: a two-handed weapon of her size in one hand, -2 on
//   attacks, one-handed for Strength and Power Attack); Massive Weapons (3rd: the penalty for too-large weapons
//   reduced by 1, +1 more every three levels after 3rd).
// - Titan Fighter (fighter, Giant Hunter's Handbook): Giant Weapon Wielder (1st: a two-handed weapon one size larger
//   used as two-handed, an extra -2); Incredible Heft (3rd: the penalty for weapons one size larger reduced by 1, +1 at
//   7th and every 4 levels after); Unstoppable Momentum (5th: +1 CMB and CMD while wielding an oversized weapon, +1 at
//   9th and every 4 levels after).
export function bigWeaponRules({ titanMauler = 0, titanFighter = 0 } = {}) {
  return {
    titanMauler, titanFighter,
    jotungrip: titanMauler >= 2,
    massive: titanMauler >= 3 ? 1 + Math.floor((titanMauler - 3) / 3) : 0,
    giantWielder: titanFighter >= 1,
    heft: titanFighter >= 3 ? 1 + Math.floor((titanFighter - 3) / 4) : 0,
    momentum: titanFighter >= 5 ? 1 + Math.floor((titanFighter - 5) / 4) : 0,
  };
}

// A weapon as used by a creature of wielderSize when it was made for weaponSize (null = the wielder's own size):
// { weapon (with its handedness shifted one step per size difference: a Large longsword is two-handed for a Medium
// creature), diceSize (the damage column to use), penalty (on attacks: -2 per size step, adjusted by the archetype
// rules), rows (the penalty's pieces, for Details), steps, unusable (more than two-handed for the wielder), notes }.
// Ranged weapons keep their handedness. jotungrip: the Titan Mauler's choice to hold a two-handed weapon in one hand.
// Effortless lace (Giant Hunter's Handbook, 2,500 gp): merged with a one-handed piercing or slashing melee weapon.
export const LACE_PRICE = 2500;
export const laceFits = weapon => weapon.group === 'one-handed' && /[PS]/.test(weapon.type || '');

// lace: the weapon has an effortless lace (laceFits): a too-big one's size penalty is 2 less (not below 0); one of the
// wielder's own size counts as light for Weapon Finesse (`finesse` on the weapon returned).
export function sizedWeapon(weapon, weaponSize, wielderSize, rules = bigWeaponRules(), jotungrip = false, lace = false) {
  const own = !weaponSize || weaponSize === wielderSize;
  const steps = own ? 0 : SIZE_ORDER.indexOf(weaponSize) - SIZE_ORDER.indexOf(wielderSize);
  let group = weapon.group;
  let unusable = false;
  const rows = [];
  const notes = [];
  if (steps) rows.push({ label: `Weapon made for a ${weaponSize} creature (-2 per size step)`, value: -2 * Math.abs(steps) });
  if (steps && HANDS.includes(weapon.group)) {
    const i = HANDS.indexOf(weapon.group) + steps;
    unusable = i > 2;
    group = HANDS[Math.max(0, Math.min(2, i))];
    // Giant Weapon Wielder: a two-handed weapon one size larger stays two-handed, at an extra -2.
    if (unusable && rules.giantWielder && steps === 1 && weapon.group === 'two-handed') {
      unusable = false;
      rows.push({ label: 'Giant Weapon Wielder (Titan Fighter): oversized two-handed weapon', value: -2 });
    }
  }
  if (steps > 0) {
    // Massive Weapons and Incredible Heft lower the penalty for too-large weapons (not below 0).
    const total = rows.reduce((n, r) => n + r.value, 0);
    const cut = Math.min(-total, rules.massive + (steps === 1 ? rules.heft : 0));
    if (cut && rules.massive) rows.push({ label: 'Massive Weapons (Titan Mauler)', value: Math.min(cut, rules.massive) });
    if (cut > rules.massive && rules.heft) rows.push({ label: 'Incredible Heft (Titan Fighter)', value: cut - Math.min(cut, rules.massive) });
    if (rules.momentum) notes.push(`Unstoppable Momentum: +${rules.momentum} on combat maneuvers and CMD while wielding it.`);
  }
  const laced = lace && laceFits(weapon);
  if (laced && steps > 0) {
    const cut = Math.min(2, -rows.reduce((n, r) => n + r.value, 0));
    if (cut > 0) rows.push({ label: 'Effortless lace', value: cut });
  }
  const finesse = laced && !steps && !weapon.finesse;
  if (finesse) notes.push('Effortless lace: counts as a light weapon for Weapon Finesse (and feats and abilities for light weapons).');
  // Jotungrip: a two-handed weapon of the wielder's own size in one hand.
  if (jotungrip && rules.jotungrip && !steps && weapon.group === 'two-handed') {
    group = 'one-handed';
    rows.push({ label: 'Jotungrip (Titan Mauler): two-handed weapon in one hand', value: -2 });
  }
  return { weapon: group === weapon.group && !finesse ? weapon : { ...weapon, group, ...(finesse ? { finesse: true } : {}) }, diceSize: own ? wielderSize : weaponSize,
           penalty: rows.reduce((n, r) => n + r.value, 0), rows, steps, unusable, notes };
}

// A carried weapon's weight: as listed for Medium, half for Small and double for Large weapons (a weapon with no size
// chosen is sized for the wielder).
export function weaponWeight(weapon, entry = {}, wielderSize = 'Medium') {
  const size = entry.size || wielderSize;
  const ammo = entry.ammo && AMMO.get(entry.ammo.id);
  const ammoWeight = ammo ? (ammo.weight_lbs || 0) / (ammo.per || 1) * (entry.ammo.count || 0) : 0;
  return (weapon.weight_lbs || 0) * (WEAPON_SIZE_WEIGHT[size] ?? (size === 'Tiny' ? 0.5 : 1)) * (materialOf(entry)?.weight || 1) + ammoWeight;
}

// Ammunition (data/ammo.json, set once loaded) for a launcher's `entry.ammo` = { id, count, material, enh }.
let AMMO = new Map();
export function setAmmoData(list) { AMMO = new Map((list || []).map(a => [a.id, a])); }
// The launcher a weapon shoots: 'bow', 'crossbow', 'sling', 'blowgun'... (null for weapons without ammunition).
export function launcherOf(weapon) {
  if (weapon.firearm) return 'firearm';
  if (weapon.group !== 'ranged' || weapon.thrown) return null;
  const n = lower(weapon.name);
  return /crossbow/.test(n) ? 'crossbow' : /sling/.test(n) ? 'sling' : /blowgun/.test(n) ? 'blowgun' : /atlatl/.test(n) ? 'atlatl'
    : /kestros/.test(n) ? 'kestros' : /throwing arrow cord/.test(n) ? 'throwing arrow cord' : /bow\b/.test(n) ? 'bow' : null;
}
export const ammoFor = weapon => [...AMMO.values()].filter(a => a.launcher === launcherOf(weapon));
// Special materials for ammunition, priced per piece (the materials' ammunition lines; cold iron doubles the price).
// mw: always masterwork. Their effects (bypassing DR...) are the weapon materials' (materials.js).
export const AMMO_MATERIALS = { adamantine: { per: 60, mw: true }, 'blood-crystal': { per: 30 }, 'cold-iron': { double: true },
  'elysian-bronze': { per: 20 }, 'fire-forged-steel': { per: 15, mw: true }, 'frost-forged-steel': { per: 15, mw: true },
  'living-steel': { per: 10 }, silver: { per: 2 }, viridium: { per: 20 } };
// One piece of ammunition's price: its own, its material, and magic (+1 to +5: priced like a weapon with that bonus for
// 50 pieces, masterwork included: 6 gp a piece plus the bonus squared × 40 gp).
// Firearm bullets and pellets (`powder`) each need a dose of black powder: its price is added to every shot.
export function ammoPiecePrice(ammo, a = {}) {
  const powder = ammo.powder ? AMMO.get('black-powder-dose')?.price_gp ?? 10 : 0;
  const base = (ammo.price_gp || 0) / (ammo.per || 1) + powder;
  const mat = AMMO_MATERIALS[a.material];
  const material = !mat ? 0 : mat.double ? base : mat.per;
  const magic = a.enh > 0 ? (mat?.mw ? 0 : 6) + a.enh * a.enh * 40 : 0;
  return base + material + magic;
}

// The special material a carried weapon is made of (materials.js), or null.
export const materialOf = entry => weaponMaterialById.get(entry?.material) || null;

// Power Attack and Deadly Aim: -1 attack / +2 damage, one step more at BAB +4 and every +4 after.
export const powerAttackStep = bab => 1 + Math.floor(Math.max(0, bab) / 4);

// Attack bonuses (one per iterative attack) and damage for a carried weapon.
// entry: { enh (0-5), masterwork, focus, greaterFocus, spec, greaterSpec } — the Focus/Spec flags only
// count if the character has that feat. armorPenalty is the check penalty that applies to attacks when
// not proficient with worn armor (0 or less).
// hand: 'one' (the usual way to wield it), 'main' / 'off' (fighting with two weapons, or each end of a double
// weapon), or 'flurry' (monk or brawler flurry: full Str to damage). end: which end of a double weapon (0 or 1).
// penalty: added to every attack (two-weapon fighting, flurry, Rapid Shot).
// options: { powerAttack, deadlyAim, rapidShot } when chosen; each only counts if the character has the feat
// and the weapon allows it. powerBab is the base attack bonus the Power Attack / Deadly Aim step comes from.
export function weaponAttack({ weapon, entry = {}, bab, mod, sizeAttack = 0, size = 'Medium', haveFeats = [],
                               proficient = true, armorPenalty = 0, unarmedDamage = null,
                               hand = 'one', end = 0, penalty = 0, options = {}, powerBab = bab[0], bonusDamage = 0,
                               effectAttack = 0, effectDamage = 0, misfit = 0, training = [], minDice = null }) {
  const has = new Set(haveFeats);
  const enh = entry.enh || 0;
  const melee = weapon.group !== 'ranged';
  const finesse = melee && weapon.finesse && has.has('Weapon Finesse');
  // Melee attacks use Str (or Dex with Weapon Finesse, if higher); ranged attacks use Dex.
  const abilityUsed = !melee || (finesse && mod.dex > mod.str) ? 'dex' : 'str';
  const abilityMod = mod[abilityUsed];
  const focus = (entry.focus && has.has('Weapon Focus') ? 1 : 0) + (entry.greaterFocus && has.has('Greater Weapon Focus') ? 1 : 0);
  const spec = (entry.spec && has.has('Weapon Specialization') ? 2 : 0) + (entry.greaterSpec && has.has('Greater Weapon Specialization') ? 2 : 0);
  const material = materialOf(entry);
  // Masterwork (or a material that's always masterwork): +1 to attack only.
  const launcherBonus = enh > 0 ? enh : entry.masterwork || material?.mw ? 1 : 0;
  // Ammunition: its enhancement bonus doesn't stack with the launcher's (the higher counts, on attack and damage).
  const ammo = weapon.group === 'ranged' && entry.ammo?.id ? entry.ammo : null;
  const ammoBonus = ammo ? (ammo.enh > 0 ? ammo.enh : AMMO_MATERIALS[ammo.material]?.mw ? 1 : 0) : 0;
  const itemBonus = Math.max(launcherBonus, ammoBonus);
  const damageEnh = Math.max(enh, ammo?.enh || 0);
  const ammoMaterial = ammo ? weaponMaterialById.get(ammo.material) : null;

  // Strength to damage depends on how the weapon is held.
  // Finesse training (unchained rogue): Dexterity instead of Strength on damage with the chosen weapon (melee).
  // Linnorm Style: Wisdom instead (swapStr: 'wis').
  const swapRow = training.find(t => t.swapStr === 'wis') || training.find(t => t.swapStr);
  const dmgMod = melee && swapRow ? mod[swapRow.swapStr === true ? 'dex' : swapRow.swapStr] : mod.str;
  let strDamage;
  if (hand === 'off') strDamage = dmgMod > 0 && !has.has('Double Slice') ? Math.floor(dmgMod / 2) : dmgMod;
  else if ((hand === 'main' || hand === 'flurry') && melee) strDamage = dmgMod;
  else strDamage = strToDamage(weapon, dmgMod, compositeRating(weapon, entry, mod.str));
  // A composite bow whose strength rating is above your Str bonus: -2 on attacks.
  const rating = compositeRating(weapon, entry, mod.str);
  const tooWeak = rating !== null && mod.str < rating ? -2 : 0;

  // Power Attack (melee) / Deadly Aim (ranged). Damage +50% with a weapon in two hands, halved off-hand.
  const step = powerAttackStep(powerBab);
  const used = [];
  let powerHit = 0, powerDamage = 0;
  if (melee && options.powerAttack && has.has('Power Attack')) {
    powerHit = -step;
    powerDamage = hand === 'off' ? step : weapon.group === 'two-handed' && hand !== 'main' ? 3 * step : 2 * step;
    used.push('Power Attack');
  }
  if (!melee && options.deadlyAim && has.has('Deadly Aim')) {
    powerHit = -step;
    powerDamage = 2 * step;
    used.push('Deadly Aim');
  }
  // Rapid Shot: one more ranged attack at the highest bonus, and -2 on all of them.
  let attackBabs = bab;
  let rapid = 0;
  // Point-Blank Shot: +1 on attack and damage rolls with ranged weapons at ranges of up to 30 feet.
  const pointBlank = !melee && options.pointBlank && has.has('Point-Blank Shot') ? 1 : 0;
  if (pointBlank) used.push('Point-Blank Shot');
  if (!melee && options.rapidShot && has.has('Rapid Shot')) {
    attackBabs = [bab[0], ...bab];
    rapid = -2;
    used.push('Rapid Shot');
  }

  // misfit: -2 per size step for a weapon made for a different size of creature.
  // Weapon training (fighter's weapon groups, swashbuckler's): [{ label, value }] on attack and damage rolls.
  // Training rows count on attack and damage, or only on damage (`on: 'damage'`: gun training) or attack (a trait's).
  const trained = training.filter(t => t.on !== 'damage').reduce((n, t) => n + t.value, 0);
  const trainedDamage = training.filter(t => t.on !== 'attack').reduce((n, t) => n + t.value, 0);
  const toHit = abilityMod + sizeAttack + itemBonus + focus + (proficient ? 0 : -4) + armorPenalty + penalty + powerHit + rapid + effectAttack + misfit + tooWeak + trained + pointBlank;
  const sizeKey = { Fine: 't', Diminutive: 't', Tiny: 't', Small: 's', Medium: 'm', Large: 'l' }[size] || 'm';
  const allDice = unarmedDamage || weapon.damage?.[sizeKey] || weapon.damage?.m || null;
  // A double weapon lists each end's damage ("1d8/1d6").
  const ends = String(allDice ?? '').split('/');
  const ownDice = allDice && ends.length > 1 ? ends[Math.min(end, ends.length - 1)] : allDice;
  // A class's bigger dice for this weapon (warpriest sacred weapon, brawler close weapon mastery), when higher.
  const avg = d => { const m = String(d || '').match(/^(\d+)d(\d+)$/); return m ? Number(m[1]) * (Number(m[2]) + 1) / 2 : Number(d) || 0; };
  const dice = minDice && avg(minDice) > avg(ownDice) ? minDice : ownDice;
  // bonusDamage: extra damage such as smite evil's (+paladin level).
  // A material's damage change (alchemical silver -1 with a slashing or piercing weapon, bone and gold -2).
  const materialDamage = (ammoMaterial ? ammoMaterial.damage?.({ type: 'P' }) : material?.damage?.(weapon)) || 0;
  const damageBonus = strDamage + damageEnh + spec + powerDamage + bonusDamage + effectDamage + materialDamage + trainedDamage + pointBlank;
  return {
    attacks: attackBabs.map(b => b + toHit),
    babs: attackBabs,
    abilityUsed,
    damage: formatDamage(dice, damageBonus),
    used,
    parts: { abilityMod, sizeAttack, itemBonus, focus, proficiency: proficient ? 0 : -4, armorPenalty, damageBonus, spec,
             penalty, powerHit, powerDamage, strDamage, strMod: mod.str, effectAttack, effectDamage, rapid, enh, bonusDamage, dice, misfit,
             rating, tooWeak, materialDamage, material: (ammoMaterial || material)?.name || '', training, pointBlank,
             fromAmmo: ammoBonus > launcherBonus, enhDamage: damageEnh },
  };
}

// Dexterity instead of Strength on damage with one weapon, from a feat: Slashing Grace (Advanced Class Guide: the
// chosen one-handed slashing weapon, wielded one-handed) and Fencing Grace (Ultimate Intrigue: a rapier). graceWeapons:
// the weapon ids chosen for Slashing Grace. Returns a training row ({ label, value: 0, swapStr }) or null; only when
// Dexterity is the higher modifier (the feat lets you add it "instead").
export function graceRow(weapon, haveFeats = [], graceWeapons = [], mod = {}) {
  if (!(mod.dex > mod.str) || weapon.group !== 'one-handed') return null;
  if (haveFeats.includes('Slashing Grace') && graceWeapons.includes(weapon.id) && /S/.test(weapon.type || '')) {
    return { label: 'Dexterity instead of Strength (Slashing Grace)', value: 0, swapStr: true };
  }
  if (haveFeats.includes('Fencing Grace') && weapon.id === 'rapier') return { label: 'Dexterity instead of Strength (Fencing Grace)', value: 0, swapStr: true };
  return null;
}

// Everything that adds to a weapon's attack and damage, named (Weapons tab Details popup). a: weaponAttack's result;
// effects: active effect bonuses ({ source, type, value, target: 'attack' | 'damage' }). Returns
// { attackRows, damageRows, attackTotal (first attack), damageTotal (bonus added to the dice) }.
// babLabel: what the base attack bonus row is called (a talented monk's specialty attack bonus).
export function attackBreakdown(a, { proficiencyLabel = 'Not proficient', penaltyLabel = 'Fighting penalty', effects = [], babLabel = 'Base attack bonus' } = {}) {
  const p = a.parts;
  const ab = a.abilityUsed === 'dex' ? 'Dexterity' : 'Strength';
  const attackRows = [{ label: a.babs.length > 1 ? `${babLabel} (attacks at ${a.babs.map(b => (b >= 0 ? `+${b}` : b)).join('/')})` : babLabel,
                        value: a.babs[0] }];
  const add = (rows, label, value, note = '') => { if (value) rows.push({ label, value, note }); };
  attackRows.push({ label: `${ab} modifier`, value: p.abilityMod });
  add(attackRows, 'Size', p.sizeAttack);
  add(attackRows, 'Weapon size (and archetype rules)', p.misfit);
  add(attackRows, p.fromAmmo ? 'Ammunition\u2019s enhancement (the launcher\u2019s doesn\u2019t stack)' : p.enh > 0 ? 'Enhancement bonus' : p.material ? `Masterwork (${p.material})` : 'Masterwork', p.itemBonus);
  add(attackRows, 'Weapon Focus', p.focus);
  for (const t of (p.training || []).filter(x => x.on !== 'damage')) add(attackRows, t.label, t.value);
  add(attackRows, proficiencyLabel, p.proficiency);
  add(attackRows, 'Armor or shield penalty', p.armorPenalty);
  add(attackRows, penaltyLabel, p.penalty);
  add(attackRows, a.used.includes('Deadly Aim') ? 'Deadly Aim' : 'Power Attack', p.powerHit);
  add(attackRows, 'Rapid Shot', p.rapid);
  add(attackRows, 'Point-Blank Shot (within 30 ft.)', p.pointBlank);
  add(attackRows, `Strength below the bow\u2019s strength rating (+${p.rating})`, p.tooWeak);
  const damageRows = [];
  // Which Strength rule applies: full, 1 1/2 times in two hands, half in the off hand, or a bow's limits.
  const sm = p.strMod;
  const strLabel = p.rating !== null && p.rating !== undefined
    ? `Strength (composite bow: your Str bonus, up to its strength rating of +${p.rating})`
    : p.strDamage === sm ? 'Strength modifier'
    : sm > 0 && p.strDamage === Math.floor(sm * 1.5) ? 'Strength × 1½ (held in two hands)'
    : sm > 0 && p.strDamage === Math.floor(sm / 2) ? 'Strength × ½ (off hand)'
    : 'Strength (a bow adds only a penalty, or up to the strength rating of a composite bow; crossbows and firearms none)';
  const swap = (p.training || []).find(t => t.swapStr);
  const strLabelNow = swap ? (/ instead of Strength/.test(swap.label) ? swap.label : 'Dexterity instead of Strength (finesse training)') : strLabel;
  if (p.rating !== null && p.rating !== undefined) damageRows.push({ label: strLabel, value: p.strDamage });
  else add(damageRows, strLabelNow, p.strDamage);
  add(damageRows, p.enhDamage > p.enh ? 'Ammunition\u2019s enhancement bonus' : 'Enhancement bonus', p.enhDamage ?? p.enh);
  add(damageRows, 'Weapon Specialization', p.spec);
  for (const t of (p.training || []).filter(x => x.on !== 'attack')) add(damageRows, t.label, t.value);
  add(damageRows, a.used.includes('Deadly Aim') ? 'Deadly Aim' : 'Power Attack', p.powerDamage);
  add(damageRows, 'Extra damage (smite)', p.bonusDamage);
  add(damageRows, 'Point-Blank Shot (within 30 ft.)', p.pointBlank);
  add(damageRows, `${p.material} (minimum 1 damage)`, p.materialDamage);
  for (const [rows, target, total] of [[attackRows, 'attack', p.effectAttack], [damageRows, 'damage', p.effectDamage]]) {
    const mine = effects.filter(e => e.target === target);
    for (const e of mine) rows.push({ label: `Effect: ${e.source}`, value: e.value, note: `${e.type} bonus` });
    const listed = mine.reduce((n, e) => n + e.value, 0);
    if (listed !== total) rows.push({ label: 'Effects of the same type do not stack', value: total - listed });
  }
  return { attackRows, damageRows, attackTotal: a.attacks[0], damageTotal: p.damageBonus };
}

// Attack penalties for fighting with two weapons (Core Rulebook Table 8-7), for the main hand and the off hand.
export function twoWeaponPenalties(offLight, hasTwoWeaponFighting) {
  const main = (offLight ? -4 : -6) + (hasTwoWeaponFighting ? 2 : 0);
  const off = (offLight ? -8 : -10) + (hasTwoWeaponFighting ? 6 : 0);
  return { main, off };
}

// Off-hand attacks: one, a second at -5 with Improved Two-Weapon Fighting and a third at -10 with Greater.
export function offHandBabs(firstBab, haveFeats) {
  const has = new Set(haveFeats);
  const out = [firstBab];
  if (has.has('Improved Two-Weapon Fighting')) out.push(firstBab - 5);
  if (has.has('Improved Two-Weapon Fighting') && has.has('Greater Two-Weapon Fighting')) out.push(firstBab - 10);
  return out;
}

// Full attack with two weapons: main is { weapon, entry, end }, off likewise (the same weapon with end 1 for a
// double weapon, whose other end counts as a light weapon). common holds the weaponAttack arguments shared by both.
export function twoWeaponAttack({ main, off, bab, haveFeats = [], ...common }) {
  const offLight = isLight(off.weapon) || off.end === 1;
  const pen = twoWeaponPenalties(offLight, haveFeats.includes('Two-Weapon Fighting'));
  return {
    offLight,
    penalties: pen,
    main: weaponAttack({ ...common, ...main, bab, haveFeats, hand: 'main', penalty: pen.main, powerBab: bab[0] }),
    off: weaponAttack({ ...common, ...off, bab: offHandBabs(bab[0], haveFeats), haveFeats, hand: 'off', penalty: pen.off,
                        powerBab: bab[0] }),
  };
}

// Base attack bonuses for a flurry (before its -2 penalty). kind 'monk': monk levels count as BAB for the flurry,
// extra attacks at 1st, 8th and 15th level. kind 'brawler': normal BAB, extra attacks at 2nd, 8th and 15th.
// classLevel is the monk or brawler level; classBab the BAB those levels give; bab the character's total BAB.
export function flurryBabs(kind, classLevel, classBab, bab) {
  if (kind === 'brawler' && classLevel < 2) return null;
  if (kind === 'monk-unchained') {
    // Unchained monk: one more attack at the highest bonus (two from 11th level), no penalty.
    const list = [bab];
    for (let b = bab - 5; b > 0 && list.length < 4; b -= 5) list.push(b);
    return [...Array(classLevel >= 11 ? 2 : 1).fill(bab), ...list];
  }
  const first = kind === 'monk' ? bab - classBab + classLevel : bab;
  const list = [first];
  for (let b = first - 5; b > 0 && list.length < 4; b -= 5) list.push(b);
  const extra = classLevel >= 15 ? 3 : classLevel >= 8 ? 2 : 1;
  return list.flatMap((b, i) => (i < extra ? [b, b] : [b]));
}

// Price of a carried weapon: base, plus masterwork (300 gp) and the enhancement bonus squared × 2,000 gp for
// a magic weapon (Core Rulebook, Magic Weapons). Magic weapons are always masterwork.
// Special abilities add their bonus equivalent (or flat price); a crafted weapon's magic part costs half (Core
// Rulebook, Magic Item Creation), the masterwork weapon itself full price.
// A weapon made for a Large creature costs twice as much (the masterwork and magic costs don't change). A composite
// bow's strength rating: 100 gp (longbow) or 75 gp (shortbow) per point. A special material adds its price (cold iron
// doubles the weapon's, +2,000 gp once magic); one that's always masterwork has the masterwork cost in its price.
// A weapon marked free (found, a gift, a class feature like the black blade) costs no gold.
// Free upgrades (entry.off, gp) come off the price.
export function weaponCost(weapon, entry = {}) {
  if (entry.free) return 0;
  return Math.max(0, weaponCostRows(weapon, entry).reduce((n, r) => n + r.gp, 0) - (Number.isFinite(entry.off) ? entry.off : 0));
}

// The parts of a weapon's price, for its Details: [{ label, gp }] adding up to weaponCost.
export function weaponCostRows(weapon, entry = {}) {
  const enh = entry.enh || 0;
  const abilities = entry.abilities || [];
  const mult = WEAPON_SIZE_COST[entry.size] || 1;
  const rows = [{ label: `${weapon.name}${mult > 1 ? ` (made for a ${entry.size} creature: ×${mult})` : ''}`, gp: (weapon.price_gp || 0) * mult }];
  if (isComposite(weapon) && Number.isInteger(entry.strRating) && entry.strRating) {
    rows.push({ label: `Strength rating +${entry.strRating} (${ratingPrice(weapon)} gp a point)`, gp: entry.strRating * ratingPrice(weapon) });
  }
  const material = materialOf(entry);
  if (material) {
    const weight = (weapon.weight_lbs || 0) * (WEAPON_SIZE_WEIGHT[entry.size] || 1);
    rows.push({ label: `${material.name} (${material.priceText})`,
                gp: material.extra(weapon, { base: (weapon.price_gp || 0) * mult, weight, magic: enh > 0 || abilities.length > 0 }) });
  }
  if ((enh > 0 || entry.masterwork || abilities.length) && !material?.mw) rows.push({ label: 'Masterwork', gp: 300 });
  const bonus = enh + abilities.reduce((n, a) => n + (a.bonus || 0), 0);
  if (bonus) {
    const parts = [`+${enh} enhancement`, ...abilities.filter(a => a.bonus).map(a => `${a.name} +${a.bonus}`)].join(', ');
    rows.push({ label: `Magic: total bonus +${bonus} (${parts}), squared × 2,000 gp`, gp: bonus * bonus * 2000 });
  }
  for (const a of abilities.filter(x => x.gp)) rows.push({ label: a.name, gp: a.gp });
  if (entry.lace && laceFits(weapon)) rows.push({ label: 'Effortless lace', gp: LACE_PRICE });
  const ammo = entry.ammo && AMMO.get(entry.ammo.id);
  if (ammo && entry.ammo.count) {
    const what = [entry.ammo.enh ? `+${entry.ammo.enh}` : '', weaponMaterialById.get(entry.ammo.material)?.name.toLowerCase(), lower(ammo.name)].filter(Boolean).join(' ');
    rows.push({ label: `Ammunition: ${entry.ammo.count} ${what}`, gp: Math.round(ammoPiecePrice(ammo, entry.ammo) * entry.ammo.count * 100) / 100 });
  }
  const magic = magicPart(enh, abilities, 2000);
  if (entry.crafted && magic) rows.push({ label: 'Crafted: the magic costs half', gp: -magic / 2 });
  return rows;
}

// "+1 flaming Longsword", "Masterwork Dagger", "Club", "Greatsword (Large)", "Cold iron Longsword".
export function weaponLabel(weapon, entry = {}) {
  const material = materialOf(entry);
  // "+1 flaming cold iron Longsword", "Mithral Rapier".
  const prefix = [magicPrefix(entry.enh || 0, entry.masterwork && !material?.mw, entry.abilities || []), material?.name.toLowerCase()]
    .filter(Boolean).join(' ').replace(/^[a-z]/, c => c.toUpperCase());
  const rated = isComposite(weapon) && Number.isInteger(entry.strRating) && !(entry.abilities || []).some(a => a.id === 'adaptive')
    ? ` (+${entry.strRating} Str)` : '';
  const name = (entry.size ? `${weapon.name} (${entry.size})` : weapon.name) + rated + (entry.gearTag ? ` (${entry.gearTag})` : '');
  return prefix ? `${prefix} ${name}` : name;
}

// Spell combat (magus, 1st level): a full attack with a light or one-handed melee weapon, every attack at -2, while
// casting a spell with the free hand; a touch spell cast this way gets one more attack at -2 to deliver it. From 2nd
// level (spellstrike) that attack is made with the weapon, at its highest bonus (a hit deals the weapon's damage and the
// spell's); at 1st it is a melee touch attack. a: weaponAttack's result for the weapon; magusLevel; on: the Spell combat
// switch is on (its -2 is already in a's numbers). Returns { attacks: the weapon's, spell: the spell's attack bonus,
// spellstrike } or null for a weapon it can't use.
export const SPELL_COMBAT_GROUPS = ['light', 'one-handed'];
export function spellCombatAttacks(a, group, magusLevel, on = false) {
  if (!magusLevel || !SPELL_COMBAT_GROUPS.includes(group)) return null;
  const pen = on ? 0 : -2;
  const attacks = a.attacks.map(x => x + pen);
  const spellstrike = magusLevel >= 2;
  const p = a.parts || {};
  const touch = a.babs[0] + (p.strMod || 0) + (p.sizeAttack || 0) + (p.effectAttack || 0) + pen;
  return { attacks, spell: spellstrike ? attacks[0] : touch, spellstrike };
}
