// Checks for rules.js and feats.js. Open tests.html through the local server to run them.
import { abilityModifier, pointsSpent, finalScores, characterStats, hitDieSize, formatBab, levelIncreases,
         bonusSpells, spellsPerDay } from './rules.js';
import { featApplied, featSlots, slotAccepts, grantedFeats, proficiencyFeats, casterLevel, featContext, checkPrereq, classFeatureStatus,
         checkFeat, repeatable, featEffects, monkFeatList, readTextPrereq, BONUS_FEAT_RULES } from './feats.js';
import { SKILLS, SKILL_FEATS, skillInfo, splitSkill, classSkillTest, skillRanksAvailable, skillRanksByLevel, racialSkillBonuses,
         skillTotal, skillBreakdown, ranksFor, sizeSkillModifier } from './skills.js';
import { armorEffects, speedInArmor, proficiencyWarnings, armorAttackPenalty, druidMetalWarnings } from './armor.js';
import { normalize, buildIndex, search } from './search.js';
import { WEALTH_BY_LEVEL, startingGold, armorCost, entryStats, equipmentTotals, formatGp, formatLbs,
         magicItemStats, magicItemTotals, ownable } from './equipment.js';
import { paragraphs, ordinal } from './dom.js';
import { abilityDamage, damageWithExtras, attackBreakdown, weaponAttack as weaponAttackForDetails, sizedWeapon, weaponWeight, bigWeaponRules, weaponLabel } from './weapons.js';
import { abilityOptions, magicArmsPrice, spellItemPrice, craftCost, craftTime, craftDC, parseRequirements, checkRequirements as checkCraftRequirements, listedCost, magicPart } from './crafting.js';
import { applyHp, addTempHp, classCounts, babList, racialAdjustments, saveBreakdown, acBreakdown, maneuverBreakdown, initiativeBreakdown, scoreRange, BUDGETS } from './rules.js';
import { domainChoices, domainConflict, domainGrants } from './domains.js';
import { withMaterial, materialsFor, weaponMaterialsFor } from './materials.js';
import { effectTotals, stackTotal, acWithEffects, shiftSize, countedBonuses, BUFFS, buffAmount, setEffectMods, missChance, effectDr, hasteAttack, speedWithEffects } from './effects.js';
import { flawEffects } from './flaws.js';
import { itemEffects, itemBuffs, abilityEntries, gearMagic } from './item-effects.js';
import { talentSlots, talentOptions, slotKinds, archetypeEffects, ruleOf, featTalentSlots } from './talents.js';
import { companionLevel, companionStats, parseAttacks, bardingCost } from './companion.js';
import { classFeatureEffects, armorTrainingStage, uncannyDodge, classDamageReduction, weaponTraining, situationalBonuses } from './class-features.js';
import { armorEffects as armorFx } from './armor.js';
import { familiarStats } from './familiar.js';
import { rollSpec as rollSpecT } from './dice.js';
import { ammoPiecePrice, launcherOf } from './weapons.js';
import { effectTotals as effectTotalsT } from './effects.js';
import { castingClasses, advanceSlots } from './multiclass.js';
import { parseRequirement, castingByTradition, checkRequirements } from './prestige.js';
import { levelsIn, grantedFeatsFor, proficiencyFeatsFor } from './feats.js';
import { proficiencyTest, strToDamage, formatDamage, weaponAttack, weaponCost, weaponCostRows, twoWeaponPenalties, twoWeaponAttack,
         flurryBabs } from './weapons.js';
import { raceTerms } from './race-terms.js';
import { racialAc, combatManeuvers, initiative, currentHp, changeHp, hpStatus, channelEnergy, layOnHands, smite,
         carryingCapacity, encumbrance, slowedSpeed, fastMovement } from './rules.js';
import { tabsToDo, nextToDo } from './tab-todo.js';
import { talentedMonkPicks, talentedMonkEffects, talentedMonkDaily, talentedMonkFeats, tmFastMovement, unfetteredBonus, deadlyStrikesDie,
         styleWeapon, simpleCritical, tmFlurryBabs, armorAllows } from './talented-monk.js';
import { exportData, importData, exportedDate, shortDate, idDate, nextCharacter, exportFileName, olderCopies, copiesOf } from './storage.js';
import { tradition } from './multiclass.js';
import { traitEffects, traitSlotCount } from './traits.js';
import { heroPointMax, heroPointsAfter, clampHeroPoints, spendHeroPoint } from './hero-points.js';
import { replacedEntries, archetypeConflict, classWithArchetypes, featureLevel, changedProficiency, archetypesFor, unchainedGaps, unchainedFit, kiPowerTrades, featureDescription, offTableFeatures } from './archetypes.js';
import { replacedTraits, raceWithAlternates, alternateConflict, favoredOption, favoredOptionTotal, favoredChoices, raceBonusFeats } from './race-options.js';
import { evalFormula, spellContext, spellLines, srCheck } from './spell-math.js';
import { rollDamage, rollSpec } from './dice.js';
import { unarmedForSize, improvedCritical } from './weapons.js';
import { featSkillBonus } from './skills.js';
import { spellFailureByClass, withRacialMaxDex } from './armor.js';
import { slotCharacterLevel, setBloodlineFeats, setStyleFeats } from './feats.js';

const results = [];
function check(name, actual, expected) {
  results.push({ name, pass: Object.is(actual, expected), actual, expected });
}

const [races, classes, allFeats, allArmor, allGear] = await Promise.all([
  fetch('data/races.json').then(r => r.json()),
  fetch('data/classes.json').then(r => r.json()),
  fetch('data/feats.json').then(r => r.json()),
  fetch('data/armor.json').then(r => r.json()),
  fetch('data/equipment.json').then(r => r.json()),
]);
const gearById = new Map(allGear.map(i => [i.id, i]));
const allWeapons = await fetch('data/weapons.json').then(r => r.json());
const weapon = name => allWeapons.find(w => w.name === name);
const armorById = id => allArmor.find(a => a.id === id);
const race = id => races.find(r => r.id === id);
const cls = id => classes.find(c => c.id === id);
const feat = name => allFeats.find(f => f.name === name);
const scores = (str, dex, con, int, wis, cha) => ({ str, dex, con, int, wis, cha });

// Ability modifiers
for (const [score, m] of [[7, -2], [8, -1], [9, -1], [10, 0], [11, 0], [12, 1], [18, 4], [20, 5]]) {
  check(`modifier for ${score}`, abilityModifier(score), m);
}

// Point buy
check('all 10s cost 0', pointsSpent(scores(10, 10, 10, 10, 10, 10)), 0);
check('all 7s cost -24', pointsSpent(scores(7, 7, 7, 7, 7, 7)), -24);
check('18 costs 17', pointsSpent(scores(18, 10, 10, 10, 10, 10)), 17);
check('dwarf fighter spread costs 15', pointsSpent(scores(15, 12, 14, 10, 12, 9)), 15);

// Hit dice
check('fighter hit die', hitDieSize(cls('fighter')), 10);
check('wizard hit die', hitDieSize(cls('wizard')), 6);

// Dwarf fighter
{
  const s = characterStats({ race: race('dwarf'), cls: cls('fighter'), baseScores: scores(15, 12, 14, 10, 12, 9) });
  check('dwarf Con 16', s.scores.con, 16);
  check('dwarf Wis 14', s.scores.wis, 14);
  check('dwarf Cha 7', s.scores.cha, 7);
  check('dwarf fighter HP', s.hp, 13);
  check('dwarf fighter BAB', s.bab[0], 1);
  check('dwarf fighter Fort', s.fort, 5);
  check('dwarf fighter Ref', s.ref, 1);
  check('dwarf fighter Will', s.will, 2);
  check('dwarf fighter AC', s.ac, 11);
  check('dwarf fighter touch', s.touch, 11);
  check('dwarf fighter flat-footed', s.flatFooted, 10);
  // Ability damage: −1 on the modifier per 2 points, the score stays; drain lowers the score.
  const h = characterStats({ race: race('dwarf'), cls: cls('fighter'), baseScores: scores(15, 12, 14, 10, 12, 9),
                             abilityHurt: { con: { damage: 3, drain: 0 }, str: { damage: 0, drain: 2 } } });
  check('3 Con damage: score stays 16, modifier +3 -> +2', `${h.scores.con} ${h.mod.con}`, '16 2');
  check('Con damage lowers HP and Fort', `${h.hp} ${h.fort}`, '12 4');
  check('2 Str drain: score 15 -> 13, modifier +1', `${h.scores.str} ${h.mod.str}`, '13 1');
  check('damage and drain listed', JSON.stringify([h.damage, h.drain]), JSON.stringify([{ con: 3 }, { str: 2 }]));
}

// Halfling wizard: Small size, Str -2, Will +2 base
{
  const s = characterStats({ race: race('halfling'), cls: cls('wizard'), baseScores: scores(10, 14, 12, 16, 10, 10) });
  check('halfling Str 8', s.scores.str, 8);
  check('halfling Dex 16', s.scores.dex, 16);
  check('halfling wizard HP', s.hp, 7);
  check('halfling wizard BAB', s.bab[0], 0);
  check('halfling wizard Will', s.will, 2);
  check('halfling wizard AC (10 + 3 Dex + 1 size)', s.ac, 14);
  check('halfling wizard flat-footed', s.flatFooted, 11);
}

// Human: flexible +2
{
  const base = scores(15, 10, 10, 10, 10, 10);
  check('human +2 to Str', finalScores(base, race('human'), 'str').str, 17);
  check('human +2 to Wis', finalScores(base, race('human'), 'wis').wis, 12);
  check('human no choice yet', finalScores(base, race('human'), '').str, 15);
}

// Armor, shield, favored class, low Con
{
  const s = characterStats({ race: race('elf'), cls: cls('sorcerer'), baseScores: scores(10, 8, 7, 10, 10, 10), favoredHp: true,
                             gear: armorEffects({ armor: armorById('chain-shirt'), shield: armorById('heavy-steel-shield') }) });
  check('elf Con 5 gives -3', s.mod.con, -3);
  check('favored class adds 1 HP', s.hp, 4);  // 6 - 3 + 1
  check('armor + shield AC', s.ac, 16);
  check('touch ignores armor and shield', s.touch, 10);
  const low = characterStats({ race: race('elf'), cls: cls('wizard'), baseScores: scores(10, 7, 7, 10, 10, 10) });
  check('HP with Con penalty', low.hp, 3);  // 6 - 3
  check('Dex penalty stays when flat-footed', low.flatFooted, low.ac);
}

// Monk: Wis to AC
{
  const s = characterStats({ race: race('human'), cls: cls('monk'), baseScores: scores(14, 14, 12, 10, 14, 7), flexibleChoice: 'wis' });
  check('monk AC (10 + 2 Dex + 3 Wis)', s.ac, 15);
  check('monk flat-footed keeps Wis', s.flatFooted, 13);
}

// Higher levels
{
  const base = scores(15, 12, 14, 10, 12, 9);
  const s20 = characterStats({ race: race('dwarf'), cls: cls('fighter'), level: 20, baseScores: base });
  check('fighter 20 HP (13 + 19 × (6 + 3))', s20.hp, 184);
  check('fighter 20 BAB', formatBab(s20.bab), '+20/+15/+10/+5');
  check('fighter 20 Fort', s20.fort, 15);
  check('fighter 20 Ref', s20.ref, 7);
  check('fighter 20 Will', s20.will, 8);

  const s5 = characterStats({ race: race('dwarf'), cls: cls('fighter'), level: 5, baseScores: base, increases: ['str'] });
  check('level 4 increase applies at 5', s5.scores.str, 16);
  check('fighter 5 HP (13 + 4 × 9)', s5.hp, 49);
  const s5fav = characterStats({ race: race('dwarf'), cls: cls('fighter'), level: 5, baseScores: base, increases: ['str'], favoredHp: true });
  check('favored class HP at every level', s5fav.hp, 54);
  const s3 = characterStats({ race: race('dwarf'), cls: cls('fighter'), level: 3, baseScores: base, increases: ['str'] });
  check('level 4 increase not yet at 3', s3.scores.str, 15);
}
{
  const inc = levelIncreases(20, ['str', 'str', 'con', '', 'dex']);
  check('two increases to Str', inc.str, 2);
  check('unchosen increase adds nothing', inc.con + inc.dex, 2);
  check('increases stop at current level', levelIncreases(11, ['str', 'str', 'str']).str, 2);
}
{
  const s = characterStats({ race: race('elf'), cls: cls('wizard'), level: 10, baseScores: scores(10, 8, 7, 10, 10, 10) });
  check('wizard 10 with Con -3 gets 1 HP per level', s.hp, 12);  // 3 + 9 × max(1, 4 - 3)
}
{
  const base = scores(14, 14, 12, 10, 14, 7);
  const m4 = characterStats({ race: race('human'), cls: cls('monk'), level: 4, baseScores: base, flexibleChoice: 'wis', increases: ['wis'] });
  check('monk 4 AC bonus +1 (10 + 2 + 3 + 1)', m4.ac, 16);
  const m8 = characterStats({ race: race('human'), cls: cls('monk'), level: 8, baseScores: base, flexibleChoice: 'wis', increases: ['wis', 'wis'] });
  check('monk 8 Wis 18', m8.scores.wis, 18);
  check('monk 8 AC (10 + 2 + 4 + 2)', m8.ac, 18);
  check('monk 8 BAB', formatBab(m8.bab), '+6/+1');
}

// Spells
for (const [mod, sl, n] of [[4, 1, 1], [4, 4, 1], [4, 5, 0], [5, 1, 2], [8, 1, 2], [9, 1, 3], [0, 1, 0], [5, 0, 0]]) {
  check(`bonus spells: mod +${mod}, level ${sl}`, bonusSpells(mod, sl), n);
}
{
  const spell = (id, level, sc, extraSlot) => spellsPerDay({ cls: cls(id), level, scores: sc, extraSlot });
  const lvl = (sp, sl) => sp.rows.find(r => r.spellLevel === sl);

  check('fighter has no spells', spell('fighter', 5, scores(10, 10, 10, 10, 10, 10)), null);

  const cleric = spell('cleric', 1, scores(10, 10, 10, 10, 16, 10));
  check('cleric casts with Wis', cleric.ability, 'wis');
  check('cleric 1 orisons', lvl(cleric, 0).total, 3);
  check('cleric 1 first level (1 + 1 bonus + 1 domain)', lvl(cleric, 1).total, 3);

  const pal3 = spell('paladin', 3, scores(10, 10, 10, 10, 10, 14));
  check('paladin 3 has no spells yet', pal3.rows.length, 0);
  check('paladin spells start at 4', pal3.firstLevel, 4);
  check('paladin 4 Cha 14: bonus spell only', lvl(spell('paladin', 4, scores(10, 10, 10, 10, 10, 14)), 1).total, 1);
  check('paladin 4 Cha 11: none', lvl(spell('paladin', 4, scores(10, 10, 10, 10, 10, 11)), 1).total, 0);

  const sorc = spell('sorcerer', 4, scores(10, 10, 10, 10, 10, 18));
  check('sorcerer cantrips per day not listed', lvl(sorc, 0).base, null);
  check('sorcerer 4 cantrips known', lvl(sorc, 0).known, 6);
  check('sorcerer 4 first level (6 + 1)', lvl(sorc, 1).total, 7);
  check('sorcerer 4 second level (3 + 1)', lvl(sorc, 2).total, 4);
  check('sorcerer 4 second level known', lvl(sorc, 2).known, 1);

  const wiz10 = spell('wizard', 1, scores(10, 10, 10, 10, 10, 10), true);
  check('wizard Int 10 cannot cast 1st', lvl(wiz10, 1).canCast, false);
  check('wizard Int 10 gets no 1st-level spells', lvl(wiz10, 1).total, 0);
  check('specialist wizard 1 Int 11 (1 + school)', lvl(spell('wizard', 1, scores(10, 10, 10, 11, 10, 10), true), 1).total, 2);
  check('universalist wizard 1 Int 11', lvl(spell('wizard', 1, scores(10, 10, 10, 11, 10, 10), false), 1).total, 1);

  check('druid without domain (1 + 1 bonus)', lvl(spell('druid', 1, scores(10, 10, 10, 10, 12, 10), false), 1).total, 2);
  check('druid with domain', lvl(spell('druid', 1, scores(10, 10, 10, 10, 12, 10), true), 1).total, 3);
}

// Feat slots
{
  const ids = (r, c, level) => featSlots({ race: race(r), cls: cls(c), level }).map(s => s.id).join(' ');
  check('human fighter 1 slots', ids('human', 'fighter', 1), 'L1 race class-fighter-L1');
  check('elf wizard 5 slots', ids('elf', 'wizard', 5), 'L1 L3 L5 class-wizard-L5');
  check('human fighter 20 has 22 feats', featSlots({ race: race('human'), cls: cls('fighter'), level: 20 }).length, 22);
  check('monk 6 slots', ids('dwarf', 'monk', 6), 'L1 L3 L5 class-monk-L1 class-monk-L2 class-monk-L6');
  check('inquisitor 3 teamwork slot', ids('dwarf', 'inquisitor', 3), 'L1 L3 class-inquisitor-L3');
}

// What class bonus slots accept
{
  const slot = (c, level, id) => featSlots({ race: race('dwarf'), cls: cls(c), level }).find(s => s.id === id);
  const fighterSlot = slot('fighter', 1, 'class-fighter-L1');
  check('fighter slot takes Power Attack', slotAccepts(fighterSlot, feat('Power Attack')), true);
  check('fighter slot refuses Toughness', slotAccepts(fighterSlot, feat('Toughness')), false);
  // A custom trait: its bonus and class skill become effects, counted like the list's traits; a bad saved one is tidied.
  const { customTraitRecord, tidyCustomTraits } = await import('./custom-traits.js');
  const ct = customTraitRecord({ id: 'ct-x', name: 'Sea Born', category: 'Regional', text: '', bonus: { target: 'Swim', value: 1 }, classSkill: 'Swim' });
  check('custom trait: +1 Swim and Swim a class skill', JSON.stringify(ct.effects), '{"skills":{"Swim":1},"class_skills":["Swim"]}');
  check('custom trait tidied: unknown category -> Custom, bad bonus dropped',
    JSON.stringify(tidyCustomTraits([{ id: 'ct-1', name: 'X', category: 'Nope', bonus: { target: 'Nonsense', value: 2 } }], ['Swim'])[0]),
    '{"id":"ct-1","name":"X","category":"Custom","text":"","bonus":null,"classSkill":""}');
  // A class with its own bonus feat lists by level (Freeport's corsair): a 5th-level slot takes the 1st- and 5th-level
  // feats, not the 10th's; from combat_from on, any combat feat.
  const corsair = { id: 'x-corsair', name: 'Corsair', progression: Array.from({ length: 20 }, (_, i) => ({ level: i + 1, bab: [i + 1], fort: 0, ref: 0, will: 0,
    special: [1, 5, 10, 15, 20].includes(i + 1) ? ['Bonus feat'] : [] })),
    bonus_feats: { levels: { 1: ['Acrobatic', 'Agile Maneuvers', 'Athletic'], 5: ['Combat Expertise', 'Weapon Finesse'], 10: ['Spring Attack'] }, waive: false, combat_from: 20 } };
  const cs = lv => featSlots({ cls: corsair, level: 20 }).find(s => s.id === `class-x-corsair-L${lv}`);
  check('corsair 5th-level bonus feat: Weapon Finesse and Athletic yes, Spring Attack no',
    [slotAccepts(cs(5), feat('Weapon Finesse')), slotAccepts(cs(5), feat('Athletic')), slotAccepts(cs(5), feat('Spring Attack'))].join(), 'true,true,false');
  check('corsair 20th-level bonus feat: any combat feat (Power Attack)', slotAccepts(cs(20), feat('Power Attack')), true);
  // A bloodline feat slot takes the chosen bloodline's bonus feats ("Skill Focus (Knowledge [dungeoneering])" counts as
  // Skill Focus); with no bloodline chosen, any feat.
  const bloodSlot = featSlots({ cls: cls('sorcerer'), level: 7 }).find(s => s.ruleId === 'bloodline');
  check('sorcerer 7 has a bloodline feat slot', !!bloodSlot, true);
  setBloodlineFeats({});
  check('no bloodline: any feat', slotAccepts(bloodSlot, feat('Power Attack')), true);
  setBloodlineFeats({ sorcerer: ['Combat Casting', 'Skill Focus (Knowledge [dungeoneering])'] });
  check('bloodline feat on the list', slotAccepts(bloodSlot, feat('Combat Casting')), true);
  check('Skill Focus counts', slotAccepts(bloodSlot, feat('Skill Focus')), true);
  check('feat not on the list', slotAccepts(bloodSlot, feat('Power Attack')), false);
  setBloodlineFeats({});
  const wizSlot = slot('wizard', 5, 'class-wizard-L5');
  check('wizard slot takes Empower Spell', slotAccepts(wizSlot, feat('Empower Spell')), true);
  check('wizard slot takes Spell Mastery', slotAccepts(wizSlot, feat('Spell Mastery')), true);
  check('wizard slot refuses Toughness', slotAccepts(wizSlot, feat('Toughness')), false);
  check('monk level 2 slot takes Dodge', slotAccepts(slot('monk', 6, 'class-monk-L2'), feat('Dodge')), true);
  check('monk level 2 slot refuses Mobility', slotAccepts(slot('monk', 6, 'class-monk-L2'), feat('Mobility')), false);
  check('monk level 6 slot takes Mobility', slotAccepts(slot('monk', 6, 'class-monk-L6'), feat('Mobility')), true);
  check('general slot takes anything', slotAccepts({ kind: 'general' }, feat('Toughness')), true);
  const missing = monkFeatList(20).filter(n => !feat(n));
  check('every monk bonus feat exists in the data', missing.join(', '), '');
}

// Prerequisites
{
  const names = allFeats.map(f => f.name);
  const ctxFor = (r, c, level, sc, chosen = []) => {
    const k = cls(c);
    const stats = characterStats({ race: race(r), cls: k, level, baseScores: sc });
    return featContext({ race: race(r), cls: k, level, scores: stats.scores, bab: stats.bab[0],
                         haveFeats: [...chosen, ...grantedFeats(k, level, names), ...proficiencyFeats(k)] });
  };
  const status = (f, ctx, slot) => checkFeat(typeof f === 'string' ? feat(f) : f, ctx, slot).status;
  const str13 = scores(13, 10, 10, 10, 10, 10);
  const plain = scores(10, 10, 10, 10, 10, 10);

  check('Power Attack: fighter 1, Str 13', status('Power Attack', ctxFor('human', 'fighter', 1, str13)), 'met');
  check('Power Attack: Str 12', status('Power Attack', ctxFor('human', 'fighter', 1, scores(12, 10, 10, 10, 10, 10))), 'unmet');
  check('Power Attack: wizard 1 (BAB 0)', status('Power Attack', ctxFor('human', 'wizard', 1, str13)), 'unmet');
  check('Cleave without Power Attack', status('Cleave', ctxFor('human', 'fighter', 1, str13)), 'unmet');
  check('Cleave with Power Attack', status('Cleave', ctxFor('human', 'fighter', 1, str13, ['Power Attack'])), 'met');

  check('Extra Channel: cleric 1', status('Extra Channel', ctxFor('human', 'cleric', 1, plain)), 'met');
  check('Extra Channel: fighter 1', status('Extra Channel', ctxFor('human', 'fighter', 1, plain)), 'unmet');
  check('Extra Channel: paladin 3', status('Extra Channel', ctxFor('human', 'paladin', 3, plain)), 'unmet');
  check('Extra Channel: paladin 4', status('Extra Channel', ctxFor('human', 'paladin', 4, plain)), 'met');

  check('monk gets Improved Unarmed Strike free', grantedFeats(cls('monk'), 1, names).includes('Improved Unarmed Strike'), true);
  check('wizard gets Scribe Scroll free', grantedFeats(cls('wizard'), 1, names).includes('Scribe Scroll'), true);
  check('kineticist: Elemental Focus is the class feature, not the feat', grantedFeats(cls('kineticist'), 1, names).includes('Elemental Focus'), false);
  check('duelist 10: no Precise Strike or Crippling Critical feats; still Combat Reflexes', ['Precise Strike', 'Crippling Critical', 'Combat Reflexes'].map(n => grantedFeats(cls('duelist'), 10, names).includes(n)).join(), 'false,false,true');
  check('Scorpion Style: monk 1', status('Scorpion Style', ctxFor('human', 'monk', 1, plain)), 'met');
  check('Scorpion Style: fighter 1', status('Scorpion Style', ctxFor('human', 'fighter', 1, plain)), 'unmet');

  check('fighter has tower shield proficiency', proficiencyFeats(cls('fighter')).includes('Tower Shield Proficiency'), true);
  check('cleric has shields', proficiencyFeats(cls('cleric')).includes('Shield Proficiency'), true);
  check('cleric has no tower shields', proficiencyFeats(cls('cleric')).includes('Tower Shield Proficiency'), false);
  check('cleric has no heavy armor', proficiencyFeats(cls('cleric')).includes('Armor Proficiency, Heavy'), false);
  check('wizard has no armor or shields', proficiencyFeats(cls('wizard')).length, 0);
  check('monk has no armor or shields', proficiencyFeats(cls('monk')).length, 0);
  check('Shield Focus: fighter 1', status('Shield Focus', ctxFor('human', 'fighter', 1, plain)), 'met');
  check('Shield Focus: wizard 1', status('Shield Focus', ctxFor('human', 'wizard', 1, plain)), 'unmet');

  const fighter4 = { type: 'class_level', class: 'fighter', value: 4 };
  check('fighter 3 is not fighter level 4', checkPrereq(fighter4, ctxFor('human', 'fighter', 3, plain), feat('Weapon Specialization')).status, 'unmet');
  check('swashbuckler 4 counts as fighter 4 for combat feats',
        checkPrereq(fighter4, ctxFor('human', 'swashbuckler', 4, plain), feat('Weapon Specialization')).status, 'met');
  check('...but not for other feats', checkPrereq(fighter4, ctxFor('human', 'swashbuckler', 4, plain), feat('Toughness')).status, 'unmet');
  const bab6 = { type: 'bab', value: 6 };
  const wp6 = ctxFor('human', 'warpriest', 6, plain);
  check('warpriest 6 has BAB +4', wp6.bab, 4);
  check('warpriest bonus feat uses level as BAB', checkPrereq(bab6, wp6, feat('Power Attack'), BONUS_FEAT_RULES.warpriest).status, 'met');
  check('...but not for other feats', checkPrereq(bab6, wp6, feat('Power Attack')).status, 'unmet');

  check('caster level: wizard 3', casterLevel(cls('wizard'), 3), 3);
  check('caster level: paladin 5', casterLevel(cls('paladin'), 5), 2);
  check('caster level: paladin 3', casterLevel(cls('paladin'), 3), 0);
  check('caster level: fighter', casterLevel(cls('fighter'), 10), 0);
  const cl3 = { type: 'caster_level', value: 3 };
  check('CL 3: paladin 6', checkPrereq(cl3, ctxFor('human', 'paladin', 6, plain), {}).status, 'met');
  check('CL 3: paladin 5', checkPrereq(cl3, ctxFor('human', 'paladin', 5, plain), {}).status, 'unmet');

  const elfOnly = { type: 'race', race: 'elf' };
  check('half-elf counts as an elf', checkPrereq(elfOnly, ctxFor('half-elf', 'fighter', 1, plain), {}).status, 'met');
  check('dwarf is not an elf', checkPrereq(elfOnly, ctxFor('dwarf', 'fighter', 1, plain), {}).status, 'unmet');

  const ctx = ctxFor('human', 'fighter', 1, plain);
  check('skill ranks cannot be checked', checkPrereq({ type: 'skill', skill: 'Acrobatics', ranks: 1 }, ctx, {}).status, 'unknown');
  check('text prerequisites cannot be checked', checkPrereq({ type: 'other', text: 'Small size' }, ctx, {}).status, 'unknown');
  const str20 = { type: 'ability', ability: 'str', value: 20 };
  const skill = { type: 'skill', skill: 'Acrobatics', ranks: 1 };
  check('any_of: unmet or unknown', checkPrereq({ type: 'any_of', options: [str20, skill] }, ctx, {}).status, 'unknown');
  check('any_of: one met', checkPrereq({ type: 'any_of', options: [str20, { type: 'bab', value: 1 }] }, ctx, {}).status, 'met');
  check('one unmet part makes the feat unmet', checkFeat({ prerequisites: [skill, str20] }, ctx).status, 'unmet');

  const monkSlot = featSlots({ race: race('human'), cls: cls('monk'), level: 1 }).find(s => s.kind === 'class');
  check('monk bonus feat waives prerequisites', status('Improved Grapple', ctxFor('human', 'monk', 1, plain), monkSlot), 'met');
  check('...but not in a general slot', status('Improved Grapple', ctxFor('human', 'monk', 1, plain)), 'unmet');

  // Prerequisites the data left as text
  check('reads "8th-level fighter"', JSON.stringify(readTextPrereq('8th-level fighter')),
        JSON.stringify({ type: 'class_level', class: 'fighter', value: 8 }));
  check('reads "Weapon Focus with selected weapon"', readTextPrereq('Weapon Focus with selected weapon').feat, 'Weapon Focus');
  check('leaves "Proficiency with selected weapon"', readTextPrereq('Proficiency with selected weapon'), null);
  check('reads "Ability to cast 4th-level spells"', readTextPrereq('Ability to cast 4th-level spells').value, 4);
  check('Greater Weapon Focus: fighter 1', status('Greater Weapon Focus', ctxFor('human', 'fighter', 1, str13)), 'unmet');
  check('Greater Weapon Focus: fighter 8 without Weapon Focus', status('Greater Weapon Focus', ctxFor('human', 'fighter', 8, str13)), 'unmet');
  check('Greater Weapon Focus: fighter 8 with Weapon Focus (proficiency not checked)',
        status('Greater Weapon Focus', ctxFor('human', 'fighter', 8, str13, ['Weapon Focus'])), 'unknown');
  const int14 = scores(10, 10, 10, 14, 10, 10);
  check('Minor Spell Expertise: wizard 7 Int 14', checkPrereq({ type: 'other', text: 'Ability to cast 4th-level spells' },
        ctxFor('human', 'wizard', 7, int14), {}).status, 'met');
  check('Minor Spell Expertise: wizard 5', checkPrereq({ type: 'other', text: 'Ability to cast 4th-level spells' },
        ctxFor('human', 'wizard', 5, int14), {}).status, 'unmet');
  check('Minor Spell Expertise: wizard 7 Int 13', checkPrereq({ type: 'other', text: 'Ability to cast 4th-level spells' },
        ctxFor('human', 'wizard', 7, scores(10, 10, 10, 13, 10, 10)), {}).status, 'unmet');

  check('Weapon Focus can be taken more than once', repeatable(feat('Weapon Focus')), true);
  check('Power Attack cannot', repeatable(feat('Power Attack')), false);
  check('repeatable when the Benefit or Normal says so (Sacred Geometry, Knowledgeable Spellcaster, Toxic Secretions)',
        ['Sacred Geometry', 'Knowledgeable Spellcaster', 'Toxic Secretions'].map(n => repeatable(feat(n))).join(), 'true,true,true');
  check('...not for "no more than once per round" (Stunning Fist) or Extra Channel (Paizo gives it no Special)',
        ['Stunning Fist', 'Extra Channel'].map(n => repeatable(feat(n))).join(), 'false,false');
}

// Feat effects on the numbers
{
  check('Toughness at level 1', featEffects(['Toughness'], 1).hp, 3);
  check('Toughness at level 10', featEffects(['Toughness'], 10).hp, 10);
  const base = scores(15, 12, 14, 10, 12, 9);
  const s = characterStats({ race: race('dwarf'), cls: cls('fighter'), baseScores: base,
                             featBonuses: featEffects(['Toughness', 'Iron Will', 'Dodge'], 1) });
  check('dwarf fighter with Toughness HP', s.hp, 16);
  check('Iron Will', s.will, 4);
  check('Dodge AC', s.ac, 12);
  check('Dodge touch AC', s.touch, 12);
  check('no Dodge when flat-footed', s.flatFooted, 10);
  const g = characterStats({ race: race('dwarf'), cls: cls('fighter'), baseScores: base,
                             featBonuses: featEffects(['Great Fortitude', 'Lightning Reflexes'], 1) });
  check('Great Fortitude', g.fort, 7);
  check('Lightning Reflexes', g.ref, 3);
}

// Skills
{
  // The class data names skills with an ability; they should agree with the skill list.
  // (Some prestige classes, which the app doesn't offer yet, have source errors like "Handle Animals".)
  const mismatches = [];
  for (const c of classes.filter(x => x.category !== 'prestige' && x.category !== 'npc')) {
    for (const s of c.class_skills || []) {
      const info = skillInfo(s.skill) || SKILLS.find(x => x.name === splitSkill(s.skill).base);
      const expected = info?.ability ?? (splitSkill(s.skill).base === 'Knowledge' ? 'int' : null);
      if (expected !== s.ability) mismatches.push(`${c.id}:${s.skill}`);
    }
  }
  check('class skill abilities match the skill list', mismatches.join(', '), '');

  const fighter = classSkillTest(cls('fighter'));
  check('fighter: Climb is a class skill', fighter('Climb'), true);
  check('fighter: Acrobatics is not', fighter('Acrobatics'), false);
  check('fighter: any Craft is', fighter('Craft (alchemy)'), true);
  check('fighter: Knowledge (engineering) is', fighter('Knowledge (engineering)'), true);
  check('fighter: Knowledge (arcana) is not', fighter('Knowledge (arcana)'), false);
  check('bard: every Knowledge is a class skill', classSkillTest(cls('bard'))('Knowledge (planes)'), true);
  const limited = classes.find(c => (c.class_skills || []).some(s => s.skill.startsWith('Perform (oratory')));
  check('limited Perform list: sing', classSkillTest(limited)('Perform (sing)'), true);
  check('limited Perform list: dance', classSkillTest(limited)('Perform (dance)'), false);

  const ranks = (r, c, level, base, extra = {}) => skillRanksAvailable({ race: race(r), cls: cls(c), level, baseScores: base, ...extra });
  check('human fighter 1, Int 10 (2 + 0 + 1 Skilled)', ranks('human', 'fighter', 1, scores(10, 10, 10, 10, 10, 10), { flexibleChoice: 'str' }), 3);
  check('elf wizard 1, Int 18 (2 + 4)', ranks('elf', 'wizard', 1, scores(10, 10, 10, 16, 10, 10)), 6);
  check('dwarf fighter 3, Int 7: at least 1 per level', ranks('dwarf', 'fighter', 3, scores(10, 10, 10, 7, 10, 10)), 3);
  const int13 = scores(10, 10, 10, 13, 10, 10);
  check('Int increase at 4 counts from 4th level on (3 × 4 + 5)',
        ranks('human', 'fighter', 4, int13, { flexibleChoice: 'str', increases: ['int'] }), 17);
  check('favored class skill ranks', ranks('human', 'fighter', 4, int13, { flexibleChoice: 'str', increases: ['int'], favoredSkill: true }), 21);
  check('aasimar "Skilled" is a skill bonus, not extra ranks', ranks('aasimar', 'fighter', 1, scores(10, 10, 10, 10, 10, 10)), 2);

  const sorted = o => JSON.stringify(Object.fromEntries(Object.entries(o).sort()));
  check('elf racial skills (Spellcraft bonus is conditional)', sorted(racialSkillBonuses(race('elf'))), '{"Perception":2}');
  check('halfling racial skills', sorted(racialSkillBonuses(race('halfling'))), '{"Acrobatics":2,"Climb":2,"Perception":2}');
  check('half-orc racial skills', sorted(racialSkillBonuses(race('half-orc'))), '{"Intimidate":2}');
  check('goblin racial skills', sorted(racialSkillBonuses(race('goblin'))), '{"Ride":4,"Stealth":4}');
  check('kobold racial skills', sorted(racialSkillBonuses(race('kobold'))), '{"Craft (trapmaking)":2,"Perception":2,"Profession (miner)":2}');
  check('nagaji: only the unconditional bonus', sorted(racialSkillBonuses(race('nagaji'))), '{"Perception":2}');
  check('svirfneblin racial skills', sorted(racialSkillBonuses(race('svirfneblin'))), '{"Craft (alchemy)":2,"Perception":2,"Stealth":2}');
  check('tengu racial skills', sorted(racialSkillBonuses(race('tengu'))), '{"Linguistics":4,"Perception":2,"Stealth":2}');
  check('kitsune: Disguise bonus is conditional', sorted(racialSkillBonuses(race('kitsune'))), '{"Acrobatics":2}');
  check('strix: dim light bonus is conditional', sorted(racialSkillBonuses(race('strix'))), '{}');
  check('dwarf has no unconditional skill bonus', sorted(racialSkillBonuses(race('dwarf'))), '{}');

  const str16 = scores(16, 10, 10, 10, 12, 10);
  const climb = skillTotal({ name: 'Climb', ranks: 1, scores: str16, isClassSkill: true });
  check('Climb: 1 rank + 3 Str + 3 class', climb.total, 7);
  check('class bonus needs a rank', skillTotal({ name: 'Climb', ranks: 0, scores: str16, isClassSkill: true }).total, 3);
  check('trained-only skill with no ranks is unusable', skillTotal({ name: 'Spellcraft', ranks: 0, scores: str16, isClassSkill: false }).usable, false);
  check('Knowledge with no ranks: limited use (DC 10 or lower)', !!skillTotal({ name: 'Knowledge (arcana)', ranks: 0, scores: str16, isClassSkill: false }).limited, true);
  const why = skillBreakdown({ name: 'Climb', ranks: 2, scores: str16, isClassSkill: true, featNames: ['Athletic'], checkPenalty: -1,
    effects: [{ source: 'Heroism', type: 'morale', value: 2 }, { source: 'Good hope', type: 'morale', value: 2 }], effectTotal: 2 });
  check('skill details add up to the total', why.lines.reduce((n, l) => n + l.value, 0), why.total);
  check('skill details: Climb 2 + Str 3 + class 3 + Athletic 2 - armor 1 + morale 2', why.total, 11);
  check('untrained skill is usable', skillTotal({ name: 'Climb', ranks: 0, scores: str16, isClassSkill: false }).usable, true);
  const perc = skillTotal({ name: 'Perception', ranks: 10, scores: str16, isClassSkill: false,
                            racialBonuses: { Perception: 2 }, featNames: ['Alertness'] });
  check('Perception: 10 ranks + 1 Wis + 2 race + 4 Alertness', perc.total, 17);
  check('Alertness is +2 below 10 ranks', skillTotal({ name: 'Perception', ranks: 9, scores: str16, isClassSkill: false,
                                                       featNames: ['Alertness'] }).feat, 2);
  const missingSkillFeats = Object.keys(SKILL_FEATS).filter(n => !feat(n));
  check('every skill feat exists in the data', missingSkillFeats.join(', '), '');
  const wrongText = Object.entries(SKILL_FEATS).filter(([n, sk]) => !sk.every(s => feat(n).benefit.includes(s))).map(([n]) => n);
  check('skill feat benefits name their skills', wrongText.join(', '), '');

  check('ranksFor exact', ranksFor('Craft (alchemy)', { 'Craft (alchemy)': 3 }), 3);
  check('ranksFor any Craft', ranksFor('Craft', { 'Craft (alchemy)': 3 }), 3);
  check('ranksFor other specialty', ranksFor('Craft (traps)', { 'Craft (alchemy)': 3 }), 0);
  check('ranksFor "or" specialties', ranksFor('Perform (oratory or sing)', { 'Perform (sing)': 2 }), 2);
  check('ranksFor plain skill', ranksFor('Acrobatics', { Acrobatics: 5 }), 5);

  const k = cls('fighter');
  const skillCtx = featContext({ race: race('human'), cls: k, level: 5, scores: str16, bab: 5, haveFeats: [],
                                 skillRanks: { Acrobatics: 5 } });
  check('skill prerequisite met', checkPrereq({ type: 'skill', skill: 'Acrobatics', ranks: 3 }, skillCtx, {}).status, 'met');
  check('skill prerequisite unmet', checkPrereq({ type: 'skill', skill: 'Acrobatics', ranks: 6 }, skillCtx, {}).status, 'unmet');
}

// Armor
{
  const chainmail = armorById('chainmail');
  check('chainmail from the data', [chainmail.bonus, chainmail.max_dex, chainmail.check_penalty, chainmail.spell_failure].join(), '6,2,-5,30');
  check('tower shield from the data', [armorById('tower-shield').bonus, armorById('tower-shield').max_dex].join(), '4,2');
  const e = armorEffects({ armor: chainmail });
  check('chainmail bonus', e.armorBonus, 6);
  check('chainmail max Dex', e.maxDex, 2);
  check('chainmail check penalty', e.checkPenalty, -5);
  const magic = armorEffects({ armor: chainmail, armorEnh: 1 });
  check('+1 chainmail bonus', magic.armorBonus, 7);
  check('+1 chainmail check penalty (masterwork)', magic.checkPenalty, -4);
  const mwChain = armorEffects({ armor: armorById('chainmail'), armorMw: true });
  check('masterwork chainmail: check penalty -4, no AC bonus', `${mwChain.checkPenalty} ${mwChain.armorBonus}`, '-4 6');
  check('masterwork chainmail costs 150 + 150', armorCost(armorById('chainmail'), 0, true), 300);
  check('+1 padded check penalty stays 0', armorEffects({ armor: armorById('padded'), armorEnh: 1 }).checkPenalty, 0);
  const plateTower = armorEffects({ armor: armorById('full-plate'), shield: armorById('tower-shield') });
  check('full plate + tower shield: lowest max Dex', plateTower.maxDex, 1);
  check('full plate + tower shield: penalties add', plateTower.checkPenalty, -16);
  check('full plate + tower shield: spell failure adds', plateTower.spellFailure, 85);
  check('shields have no max Dex', armorEffects({ shield: armorById('heavy-steel-shield') }).maxDex, null);

  const dex18 = scores(10, 18, 10, 10, 10, 10);
  const inChain = characterStats({ race: race('dwarf'), cls: cls('fighter'), baseScores: dex18, gear: e });
  check('Dex +4 capped at +2 in chainmail: AC', inChain.ac, 18);
  check('capped Dex: touch AC', inChain.touch, 12);
  check('capped Dex: flat-footed AC', inChain.flatFooted, 16);
  const dex8 = characterStats({ race: race('dwarf'), cls: cls('fighter'), baseScores: scores(10, 8, 10, 10, 10, 10),
                               gear: armorEffects({ armor: armorById('full-plate') }) });
  check('Dex penalty is not capped (10 + 9 - 1)', dex8.ac, 18);

  const monkBase = scores(14, 14, 12, 10, 14, 7);
  const monk = gear => characterStats({ race: race('human'), cls: cls('monk'), baseScores: monkBase, flexibleChoice: 'wis', gear });
  check('monk unarmored keeps Wis to AC', monk(null).ac, 15);
  check('monk in leather loses Wis to AC (10 + 2 + 2)', monk(armorEffects({ armor: armorById('leather') })).ac, 14);

  check('human in chainmail: 30 -> 20 ft.', speedInArmor(30, e, race('human')), 20);
  check('halfling in chainmail: 20 -> 15 ft.', speedInArmor(20, e, race('halfling')), 15);
  check('dwarf in full plate keeps 20 ft.', speedInArmor(20, plateTower, race('dwarf')), 20);
  check('light armor does not slow', speedInArmor(30, armorEffects({ armor: armorById('leather') }), race('human')), 30);

  const profs = c => proficiencyFeats(cls(c));
  check('fighter proficient with full plate + tower shield', proficiencyWarnings(plateTower, profs('fighter')).length, 0);
  check('wizard not proficient with chainmail', proficiencyWarnings(e, profs('wizard')).length, 1);
  check('cleric not proficient with tower shield',
        proficiencyWarnings(armorEffects({ shield: armorById('tower-shield') }), profs('cleric')).length, 1);
  check('cleric proficient with a heavy shield',
        proficiencyWarnings(armorEffects({ shield: armorById('heavy-steel-shield') }), profs('cleric')).length, 0);
  check('feat gives proficiency', proficiencyWarnings(e, [...profs('wizard'), 'Armor Proficiency, Medium']).length, 0);
  check('attack penalty: proficient fighter in chainmail', armorAttackPenalty(e, profs('fighter')), 0);
  check('attack penalty: wizard in chainmail (-5)', armorAttackPenalty(e, profs('wizard')), -5);
  check('attack penalty: wizard in +1 chainmail (-4)', armorAttackPenalty(armorEffects({ armor: chainmail, armorEnh: 1 }), profs('wizard')), -4);
  check('attack penalty: fighter with a tower shield (-2 always)', armorAttackPenalty(plateTower, profs('fighter')), -2);
  check('attack penalty: cleric with a tower shield (-10 - 2)',
        armorAttackPenalty(armorEffects({ shield: armorById('tower-shield') }), profs('cleric')), -12);

  const s10 = scores(14, 10, 10, 10, 10, 10);
  check('armor check penalty on Climb', skillTotal({ name: 'Climb', ranks: 1, scores: s10, isClassSkill: true, checkPenalty: -5 }).total, 1);
  check('no armor check penalty on Perception', skillTotal({ name: 'Perception', ranks: 1, scores: s10, isClassSkill: false, checkPenalty: -5 }).total, 1);
  // Size on Stealth (+4 a step smaller) and Fly (+2 a step), Core Rulebook.
  check('Small: Stealth +4', sizeSkillModifier('Stealth', 'Small'), 4);
  check('Large: Stealth -4', sizeSkillModifier('Stealth', 'Large'), -4);
  check('Tiny: Fly +4', sizeSkillModifier('Fly', 'Tiny'), 4);
  check('Huge: Fly -4', sizeSkillModifier('Fly', 'Huge'), -4);
  check('size only on Fly and Stealth', sizeSkillModifier('Climb', 'Large'), 0);
  check('Small Stealth total', skillTotal({ name: 'Stealth', ranks: 1, scores: s10, isClassSkill: false, size: 'Small' }).total, 5);
  check('Large shows a Size line', skillBreakdown({ name: 'Stealth', ranks: 0, scores: s10, isClassSkill: false, size: 'Large' }).lines.some(l => l.label === 'Size (Large)' && l.value === -4), true);
  check('armor check penalty skills', SKILLS.filter(x => x.acp).map(x => x.name).join(', '),
        'Acrobatics, Climb, Disable Device, Escape Artist, Fly, Ride, Sleight of Hand, Stealth, Swim');
}

// Search
{
  check('normalize strips punctuation and case', normalize("Mage's  Armor"), 'mages armor');
  check('normalize strips accents', normalize('Élan Vital'), 'elan vital');
  const index = buildIndex([
    { type: 'spell', id: 'mage-armor', name: 'Mage Armor' },
    { type: 'armor', id: 'chainmail', name: 'Chainmail' },
    { type: 'magic-item', id: 'ring-of-protection', name: 'Ring of Protection' },
    { type: 'feat', id: 'armor-proficiency-light', name: 'Armor Proficiency, Light' },
    { type: 'race', id: 'elf', name: 'Elf' },
    { type: 'magic-item', id: 'elven-chain', name: 'Elven Chain' },
  ]);
  const names = q => search(index, q).map(e => e.name).join(' | ');
  check('search: one letter finds nothing', names('e'), '');
  check('search: starts-with ranks first', names('elf'), 'Elf');
  check('search: word match', names('armor'), 'Armor Proficiency, Light | Mage Armor');
  check('search: contains', names('chain'), 'Chainmail | Elven Chain');
  check('search: words in any position', names('ring prot'), 'Ring of Protection');
  check('search: "mage\'s" becomes "mages", which isn\'t in "Mage Armor"', names("mage's"), '');
  check('search: limit', search(index, 'ar', 1).length, 1);
}

// Rules text display
{
  check('paragraphs', paragraphs('One.\n\nTwo.'), '<p>One.</p><p>Two.</p>');
  check('line breaks are kept', paragraphs('Line one\nLine two'), '<p>Line one<br>Line two</p>');
  check('text is escaped', paragraphs('a < b & c'), '<p>a &lt; b &amp; c</p>');
  const t = paragraphs('Intro text.\nHit Points | Duration\n50 or less | Permanent\n51-100 | 1d4+1 minutes');
  check('table rows become a table', (t.match(/<tr>/g) || []).length, 3);
  check('first table row is the header', t.includes('<th>Hit Points</th><th>Duration</th>'), true);
  check('text before the table stays text', t.startsWith('<p>Intro text.</p>'), true);
  check('a single "a | b" line stays text', paragraphs('Just | one'), '<p>Just | one</p>');
}

// Equipment
{
  check('formatGp: gold', formatGp(1250), '1,250 gp');
  check('formatGp: silver', formatGp(0.5), '5 sp');
  check('formatGp: copper', formatGp(0.01), '1 cp');
  check('formatGp: mixed', formatGp(2.55), '2 gp 5 sp 5 cp');
  check('formatGp: zero', formatGp(0), '0 gp');
  check('formatGp: negative', formatGp(-12.5), '−12 gp 5 sp');
  check('formatLbs', `${formatLbs(1)} / ${formatLbs(2.5)}`, '1 lb. / 2.5 lbs.');

  check('fighter starting gold', startingGold(cls('fighter'), classes), 175);
  check('wizard starting gold', startingGold(cls('wizard'), classes), 70);
  check('antipaladin uses the paladin figure', startingGold(cls('antipaladin'), classes), 175);
  check('wealth at level 5', WEALTH_BY_LEVEL[5], 10500);
  check('wealth at level 20', WEALTH_BY_LEVEL[20], 880000);

  check('chainmail costs 150 gp', armorCost(armorById('chainmail')), 150);
  check('+1 chainmail: 150 + 150 masterwork + 1,000', armorCost(armorById('chainmail'), 1), 1300);
  check('+2 heavy steel shield: 20 + 150 + 4,000', armorCost(armorById('heavy-steel-shield'), 2), 4170);

  const backpack = gearById.get('backpack');
  check('backpack from the data (common is the default)', `${backpack.price_gp} ${backpack.weight_lbs}`, '2 2');
  check('masterwork backpack version', JSON.stringify(entryStats(backpack, 'Masterwork')), '{"price_gp":50,"weight_lbs":4}');
  check('grappling hook mithral price ignores the footnote',
        gearById.get('grappling-hook').variants.find(v => v.name === 'Mithral').price_gp, 1000);
  check('silk rope merged with "Rope, Silk"', gearById.get('silk-rope').also_in?.includes('Core Rulebook'), true);

  const inv = [{ id: 'backpack', qty: 1 }, { id: 'backpack', variant: 'Masterwork', qty: 1 }, { id: 'rope', qty: 2 },
               { id: 'candle', qty: 10 }, { id: 'no-such-item', qty: 1 }];
  const t = equipmentTotals(inv, gearById, { armor: armorById('chainmail'), armorEnh: 0 });
  check('inventory cost (2 + 50 + 2 + 0.10 + 150 chainmail)', t.cost, 204.1);
  check('inventory weight (2 + 4 + 20 + 40 chainmail; candles have no weight)', t.weight, 66);
  check('items without a weight are listed', t.unweighed.join(), 'Candle');

  const ring = { name: 'Ring of Protection', category: 'Rings', price_gp: 2000, weight_lbs: null,
                 price_options: [{ label: '+1', price_gp: 2000 }, { label: '+2', price_gp: 8000 }] };
  const cloak = { name: 'Cloak of Resistance', category: 'Wondrous Items', price_gp: 1000, weight_lbs: 1 };
  check('magic item price option', magicItemStats(ring, '+2').price_gp, 8000);
  check('magic item default price', magicItemStats(cloak).price_gp, 1000);
  const owned = magicItemTotals([{ id: 'ring', option: '+2', qty: 1 }, { id: 'cloak', qty: 2 }],
                                new Map([['ring', ring], ['cloak', cloak]]));
  check('magic items cost (8,000 + 2 × 1,000)', owned.cost, 10000);
  check('magic items weight', owned.weight, 2);
  check('special abilities can\'t be owned alone', ownable({ category: 'Weapon Special Abilities' }), false);
  check('wondrous items can be owned', ownable(cloak), true);
}

// Weapons
{
  const ls = weapon('Longsword');
  // Every weapon that deals damage has a threat range and multiplier that match its listed critical.
  const critMismatch = allWeapons.filter(x => x.damage?.m && !/see text|special/i.test(x.damage.m)).filter(x => {
    const c = String(x.critical || '');
    const t = c.match(/(\d+)\s*[-–]\s*20/);
    const m = c.match(/[x×]\s*(\d)/);
    return !x.threat || !x.multiplier || (t ? Number(t[1]) : 20) !== x.threat || (m ? Number(m[1]) : 2) !== x.multiplier;
  }).map(x => x.name);
  // (Not: kobold tail attachments, each with its own stats in the text; the rocket launcher's area damage can't be a critical.)
  check('every weapon with damage: threat and multiplier match its critical', critMismatch.join(', '), 'Kobold Tail Attachments, Rocket Launcher');
  check("slaver's crossbow threatens on 19-20", allWeapons.find(x => x.id === 'light-slavers-crossbow')?.threat, 19);
  check('longsword from the data', `${ls.proficiency} ${ls.group} ${ls.damage.m} ${ls.threat}/${ls.multiplier} ${ls.price_gp}`, 'martial one-handed 1d8 19/2 15');
  check('rapier works with Weapon Finesse', weapon('Rapier').finesse, true);
  check('longsword does not', ls.finesse, false);
  check('dagger is a thrown light weapon', `${weapon('Dagger').group} ${weapon('Dagger').thrown}`, 'light true');
  check('heavy crossbow merged with "Crossbow, Heavy"', weapon('Heavy Crossbow').also_in?.includes('Core Rulebook'), true);

  const fighterProf = proficiencyTest(cls('fighter'), race('human'));
  check('fighter: martial weapons', fighterProf(ls), true);
  check('fighter: simple weapons too ("simple and martial weapons")', fighterProf(weapon('Dagger')), true);
  check('everyone with simple weapons can use an unarmed strike', fighterProf(weapon('Unarmed Strike')), true);
  check('fighter: not exotic', fighterProf(weapon('Bastard Sword')), false);
  const wizProf = proficiencyTest(cls('wizard'), race('human'));
  check('wizard: dagger (named in class text)', wizProf(weapon('Dagger')), true);
  check('wizard: heavy crossbow (named)', wizProf(weapon('Heavy Crossbow')), true);
  check('wizard: not a longsword', wizProf(ls), false);
  const elfWiz = proficiencyTest(cls('wizard'), race('elf'));
  check('elf wizard: longbow from weapon familiarity', elfWiz(weapon('Longbow')), true);
  check('elf wizard: composite longbow too', elfWiz(weapon('Composite Longbow')), true);
  check('elf fighter: elven curve blade counts as martial', proficiencyTest(cls('fighter'), race('elf'))(weapon('Elven Curve Blade')), true);
  check('human fighter: elven curve blade is exotic', fighterProf(weapon('Elven Curve Blade')), false);
  check('gunslinger: firearms', proficiencyTest(cls('gunslinger'), race('human'))(weapon('Pistol')), true);
  check('fighter: no firearms', fighterProf(weapon('Pistol')), false);

  check('Str to damage: two-handed ×1.5', strToDamage(weapon('Greatsword'), 3), 4);
  check('Str to damage: one-handed', strToDamage(ls, 3), 3);
  check('Str to damage: longbow bonus ignored', strToDamage(weapon('Longbow'), 3), 0);
  check('Str to damage: longbow penalty applies', strToDamage(weapon('Longbow'), -1), -1);
  check('Str to damage: composite longbow', strToDamage(weapon('Composite Longbow'), 3), 3);
  check('Str to damage: composite longbow, rating +2', strToDamage(weapon('Composite Longbow'), 3, 2), 2);
  check('Str to damage: composite bow, a penalty always', strToDamage(weapon('Composite Longbow'), -1, 2), -1);
  {
    const clb = weapon('Composite Longbow');
    const at = (str, entry) => weaponAttack({ weapon: clb, entry, bab: [5], mod: { str, dex: 2 } });
    check('composite +2 rating, Str +4: +2 damage', at(4, { strRating: 2 }).parts.strDamage, 2);
    check('composite +3 rating, Str +1: -2 attack, +1 damage', [at(1, { strRating: 3 }).attacks[0], at(1, { strRating: 3 }).parts.strDamage].join(), '5,1');
    check('composite, no rating set: all your Strength', at(4, {}).parts.strDamage, 4);
    check('adaptive composite: matches Strength', at(4, { strRating: 1, abilities: [{ id: 'adaptive' }] }).parts.strDamage, 4);
    check('composite longbow +3 rating: 100 + 300 gp', weaponCost(clb, { strRating: 3 }), 400);
    check('composite shortbow +2 rating: 75 + 150 gp', weaponCost(weapon('Composite Shortbow'), { strRating: 2 }), 225);
    const entry = { enh: 2, strRating: 3, abilities: [{ id: 'flaming', name: 'Flaming', bonus: 1 }], crafted: true, size: 'Large' };
    check('price rows add up to the price', weaponCostRows(clb, entry).reduce((n, r) => n + r.gp, 0), weaponCost(clb, entry));
  }
  check('Str to damage: crossbow none', strToDamage(weapon('Heavy Crossbow'), 3), 0);
  check('Str to damage: javelin (thrown)', strToDamage(weapon('Javelin'), 2), 2);
  check('formatDamage', `${formatDamage('1d8', 4)} / ${formatDamage('1d6 fire', 0)} / ${formatDamage('1d4', -1)}`, '1d8+4 / 1d6 fire / 1d4-1');

  // Human fighter 6, Str 18 (+4), Dex 14 (+2): BAB +6/+1
  const mod = { str: 4, dex: 2 };
  const a = weaponAttack({ weapon: ls, bab: [6, 1], mod, entry: { enh: 1, focus: true, spec: true },
                           haveFeats: ['Weapon Focus', 'Weapon Specialization'] });
  check('+1 longsword with Focus: +6 +4 Str +1 magic +1 focus', a.attacks.join('/'), '12/7');
  check('+1 longsword with Specialization: 1d8+4+1+2', a.damage, '1d8+7');
  const noFeat = weaponAttack({ weapon: ls, bab: [6, 1], mod, entry: { focus: true } });
  check('Focus flag without the feat adds nothing', noFeat.attacks.join('/'), '10/5');
  check('masterwork: +1 attack, no damage', weaponAttack({ weapon: ls, bab: [1], mod, entry: { masterwork: true } }).attacks[0] +
        ' ' + weaponAttack({ weapon: ls, bab: [1], mod, entry: { masterwork: true } }).damage, '6 1d8+4');
  check('not proficient: -4', weaponAttack({ weapon: weapon('Bastard Sword'), bab: [1], mod, proficient: false }).attacks[0], 1);
  const rapier = weaponAttack({ weapon: weapon('Rapier'), bab: [1], mod: { str: 0, dex: 3 }, haveFeats: ['Weapon Finesse'] });
  check('Weapon Finesse uses Dex for a rapier', `${rapier.attacks[0]} ${rapier.abilityUsed} ${rapier.damage}`, '4 dex 1d6');
  check('longbow uses Dex, no Str damage', `${weaponAttack({ weapon: weapon('Longbow'), bab: [1], mod }).attacks[0]} ${weaponAttack({ weapon: weapon('Longbow'), bab: [1], mod }).damage}`, '3 1d8');
  check('Small size: +1 attack, Small damage dice', `${weaponAttack({ weapon: ls, bab: [1], mod, sizeAttack: 1, size: 'Small' }).attacks[0]} ` +
        weaponAttack({ weapon: ls, bab: [1], mod, sizeAttack: 1, size: 'Small' }).damage, '6 1d6+4');
  check('greatsword two-handed Str', weaponAttack({ weapon: weapon('Greatsword'), bab: [1], mod }).damage, '2d6+6');
  check('a Str penalty isn\'t multiplied two-handed', strToDamage(weapon('Greatsword'), -1), -1);

  // Combat options
  const pa = { powerAttack: true, deadlyAim: true, rapidShot: true };
  const paLs = weaponAttack({ weapon: ls, bab: [1], mod, haveFeats: ['Power Attack'], options: pa });
  check('Power Attack at BAB +1: -1 attack, +2 damage', `${paLs.attacks[0]} ${paLs.damage}`, '4 1d8+6');
  check('Power Attack two-handed: +3 damage', weaponAttack({ weapon: weapon('Greatsword'), bab: [1], mod, haveFeats: ['Power Attack'], options: pa }).damage, '2d6+9');
  check('Power Attack at BAB +8: -3 / +6', weaponAttack({ weapon: ls, bab: [8, 3], mod, haveFeats: ['Power Attack'], options: pa }).attacks.join('/') +
        ' ' + weaponAttack({ weapon: ls, bab: [8, 3], mod, haveFeats: ['Power Attack'], options: pa }).damage, '9/4 1d8+10');
  check('Power Attack switched on without the feat does nothing', weaponAttack({ weapon: ls, bab: [1], mod, options: pa }).damage, '1d8+4');
  check('Power Attack doesn\'t apply to a bow', weaponAttack({ weapon: weapon('Longbow'), bab: [1], mod, haveFeats: ['Power Attack'], options: pa }).damage, '1d8');
  const bow = weaponAttack({ weapon: weapon('Longbow'), bab: [6, 1], mod: { str: 0, dex: 3 }, haveFeats: ['Deadly Aim', 'Rapid Shot'], options: pa });
  check('Deadly Aim + Rapid Shot at BAB +6', `${bow.attacks.join('/')} ${bow.damage}`, '5/5/0 1d8+4');
  check('two-weapon penalties', ['00', '01', '10', '11'].map(k => Object.values(twoWeaponPenalties(k[0] === '1', k[1] === '1')).join('/')).join(' '),
        '-6/-10 -4/-4 -4/-8 -2/-2');
  const twf = twoWeaponAttack({ bab: [6, 1], mod, haveFeats: ['Two-Weapon Fighting', 'Improved Two-Weapon Fighting'],
                                main: { weapon: ls }, off: { weapon: weapon('Shortsword') } });
  check('longsword + short sword, TWF and Improved TWF', `${twf.main.attacks.join('/')} ${twf.main.damage}; ${twf.off.attacks.join('/')} ${twf.off.damage}`,
        '8/3 1d8+4; 8/3 1d6+2');
  const twoLong = twoWeaponAttack({ bab: [1], mod, main: { weapon: ls }, off: { weapon: ls } });
  check('two longswords without the feat: -6 / -10', `${twoLong.main.attacks[0]} ${twoLong.off.attacks[0]}`, '-1 -5');
  const tbs = weapon('Two-Bladed Sword');
  const dbl = twoWeaponAttack({ bab: [1], mod, haveFeats: ['Two-Weapon Fighting', 'Double Slice'], main: { weapon: tbs, end: 0 }, off: { weapon: tbs, end: 1 } });
  check('two-bladed sword as two weapons, Double Slice', `${dbl.main.attacks[0]} ${dbl.main.damage}; ${dbl.off.attacks[0]} ${dbl.off.damage}`, '3 1d8+4; 3 1d8+4');
  check('dwarven urgrosh other end', weaponAttack({ weapon: weapon('Dwarven Urgrosh'), bab: [1], mod, hand: 'off', end: 1 }).damage, '1d6+2');
  check('double weapon held two-handed shows one end', weaponAttack({ weapon: tbs, bab: [1], mod }).damage, '1d8+6');
  check('monk 1 flurry', flurryBabs('monk', 1, 0, 0).map(b => b - 2).join('/'), '-1/-1');
  check('monk 8 flurry matches the class table', flurryBabs('monk', 8, 6, 6).map(b => b - 2).join('/'), '6/6/1/1');
  check('monk 15 flurry matches the class table', flurryBabs('monk', 15, 11, 11).map(b => b - 2).join('/'), '13/13/8/8/3/3');
  check('fighter 4 / monk 4 flurry', flurryBabs('monk', 4, 3, 7).join('/'), '8/8/3');
  {
    // Spell combat and spellstrike (spell-strike.js): a +1 longsword (Str 3, BAB 6/1) for a 7th-level magus: +10/+5.
    const SS = await import('./spell-strike.js');
    const ls = weaponAttack({ weapon: weapon('Longsword'), bab: [6, 1], mod: { ...mod, str: 3 }, entry: { enh: 1 } });
    const lsw = weapon('Longsword');
    const magus = (lv, arch = []) => SS.spellStrikeRules([{ cls: { id: 'magus' }, level: lv }], { magus: arch });
    const m7 = magus(7);
    const sc = SS.spellCombatAttacks(ls, { combat: true, kinds: SS.strikeKinds(m7, lsw) });
    check('spell combat: every attack -2', `${ls.attacks.join('/')} -> ${sc.attacks.join('/')}`, '10/5 -> 8/3');
    check('spell combat: spellstrike at the highest weapon bonus', `${sc.spellstrike} ${sc.spell}`, 'true 8');
    check('spell combat switched on: the -2 already counted', SS.spellCombatAttacks(ls, { combat: true, on: true, kinds: ['melee touch'] }).attacks.join('/'), '10/5');
    const l1 = SS.spellCombatAttacks(weaponAttack({ weapon: lsw, bab: [0], mod: { ...mod, str: 3 }, entry: { enh: 1 } }), { combat: true, kinds: SS.strikeKinds(magus(1), lsw) });
    check('spell combat at 1st: melee touch (no weapon bonus)', `${l1.spellstrike} ${l1.attacks[0]} ${l1.spell}`, 'false 2 1');
    const gs = weapon('Greatsword');
    check('spell combat: not with a two-handed weapon', `${SS.WEAPON_KINDS[m7.combat.weapons](gs)}`, 'false');
    const g = SS.spellCombatAttacks(ls, { combat: false, kinds: SS.strikeKinds(m7, gs) });
    check('spellstrike alone (a greatsword): the free attack at the highest bonus, no penalty', `${g.combat} ${g.attacks.length} ${g.spell}`, 'false 0 10');
    check('no spell combat or spellstrike: no row', SS.spellCombatAttacks(ls, { combat: false, kinds: [] }), null);
    check('not without the classes', SS.spellStrikeRules([{ cls: { id: 'fighter' }, level: 5 }], {}), null);
    check('magus 8: improved spell combat; 14 greater', `${magus(8).combat.improved} ${magus(8).combat.greater} ${magus(14).combat.greater}`, 'true false true');
    const bow = weapon('Longbow');
    const ea = magus(2, ['magus-eldritch-archer']);
    check('eldritch archer: spell combat with a bow, ranged spellstrike for ranged touch spells', `${SS.WEAPON_KINDS[ea.combat.weapons](bow)} ${SS.strikeKinds(ea, bow)} ${SS.strikeKinds(ea, lsw).length}`, 'true ranged touch 0');
    check('armored battlemage: no spell combat, still spellstrike', `${magus(5, ['magus-armored-battlemage']).combat} ${SS.strikeKinds(magus(5, ['magus-armored-battlemage']), lsw)}`, 'null melee touch');
    const myr = magus(4, ['magus-myrmidarch']);
    check('myrmidarch 4: spellstrike in melee, and ranged touch spells through a bow', `${SS.strikeKinds(myr, lsw)} | ${SS.strikeKinds(myr, bow)} | ${myr.combat.improved}`, 'melee touch | ranged touch | false');
    const unarmed = weapon('Unarmed Strike');
    const es = magus(1, ['magus-esoteric']);
    check('esoteric: spellstrike at 1st, unarmed strikes only', `${SS.strikeKinds(es, unarmed)} | ${SS.strikeKinds(es, lsw).length}`, 'melee touch | 0');
    check('card caster: thrown weapons (a dagger), not a longsword', `${SS.strikeKinds(magus(2, ['magus-card-caster']), weapon('Dagger')).length > 0} ${SS.strikeKinds(magus(2, ['magus-card-caster']), lsw).length}`, 'true 0');
    check('sigilus, spellblade, puppetmaster: no spellstrike', ['sigilus', 'spellblade', 'puppetmaster'].map(a => magus(5, [`magus-${a}`]).strikes.length).join(), '0,0,0');
    check('skirnir: spell combat from 8th', `${magus(7, ['magus-skirnir']).combat} ${!!magus(8, ['magus-skirnir']).combat}`, 'null true');
    check('Close Range: ray spells through a melee weapon too', SS.strikeKinds(m7, lsw, true).join(), 'melee touch,ranged touch');
    const pb = SS.spellStrikeRules([{ cls: { id: 'spiritualist' }, level: 2 }], { spiritualist: ['spiritualist-phantom-blade'] });
    check('phantom blade: spell combat and spellstrike with spiritualist spells', `${pb.cls} ${!!pb.combat} ${pb.strikes.length}`, 'spiritualist true 1');
    const am = lv => SS.spellStrikeRules([{ cls: { id: 'bard' }, level: lv }], { bard: ['bard-arrowsong-minstrel'] });
    check('arrowsong minstrel: ranged spellstrike from 6th, no spell combat', `${am(5)} ${am(6).combat} ${SS.strikeKinds(am(6), bow)} ${SS.strikeKinds(am(6), lsw).length}`, 'null null ranged touch 0');
    check('hexcrafter: curse spells by spellstrike', `${magus(3, ['magus-hexcrafter']).curse} ${SS.spellCombatAttacks(ls, { combat: true, kinds: ['melee touch'], spellKind: 'curse' }).spellstrike}`, 'true true');
    check('a ranged touch spell can\'t go through a longsword: a touch attack in spell combat', SS.spellCombatAttacks(ls, { combat: true, kinds: ['melee touch'], spellKind: 'ranged touch' }).spellstrike, false);
  }
  check('brawler 1 has no flurry', flurryBabs('brawler', 1, 1, 1), null);
  check('brawler 8 flurry', flurryBabs('brawler', 8, 8, 8).join('/'), '8/8/3/3');
  const flurry = weaponAttack({ weapon: weapon('Quarterstaff'), bab: flurryBabs('monk', 1, 0, 0), mod, hand: 'flurry', penalty: -2 });
  check('flurry with a quarterstaff: full Str, not 1-1/2', `${flurry.attacks.join('/')} ${flurry.damage}`, '3/3 1d6+4');

  check('longsword price', weaponCost(ls), 15);
  check('masterwork longsword', weaponCost(ls, { masterwork: true }), 315);
  check('+2 longsword: 15 + 300 + 8,000', weaponCost(ls, { enh: 2 }), 8315);

  // Fast movement: barbarian +10 (not in heavy armor or with a heavy load); monk +10 per 3 levels, unarmored and light load.
  const fastFt = (id, lv, opts) => fastMovement([{ cls: cls(id), level: lv }], opts).reduce((n, x) => n + x.value, 0);
  check('barbarian 1: +10 ft.', fastFt('barbarian', 1), 10);
  check('barbarian in medium armor: still +10', fastFt('barbarian', 1, { armorCategory: 'medium' }), 10);
  check('barbarian in heavy armor: none', fastFt('barbarian', 1, { armorCategory: 'heavy' }), 0);
  check('monk 6: +20 ft.', fastFt('monk', 6), 20);
  check('monk in light armor: none', fastFt('monk', 6, { armorCategory: 'light' }), 0);
  check('fighter: none', fastFt('fighter', 5), 0);
  check('40 ft. slowed by a load or armor: 30 ft.', slowedSpeed(40), 30);
  // Max Starting Gold house rule: the most the dice can give.
  check('barbarian starting gold: average 105', startingGold(cls('barbarian')), 105);
  check('barbarian starting gold: maximum 180 (3d6 x 10)', startingGold(cls('barbarian'), classes, true), 180);

  // Fast movement: barbarian +10 (not in heavy armor or with a heavy load); monk +10 per 3 levels, unarmored and light load.
  const fm = (id, lv, opts) => fastMovement([{ cls: cls(id), level: lv }], opts).reduce((n, x) => n + x.value, 0);
  check('barbarian 1: +10 ft.', fm('barbarian', 1), 10);
  check('barbarian in medium armor: still +10', fm('barbarian', 1, { armorCategory: 'medium' }), 10);
  check('barbarian in heavy armor: none', fm('barbarian', 1, { armorCategory: 'heavy' }), 0);
  check('monk 6: +20 ft.', fm('monk', 6), 20);
  check('monk in light armor: none', fm('monk', 6, { armorCategory: 'light' }), 0);
  check('fighter: none', fm('fighter', 5), 0);
  check('40 ft. slowed by a load or armor: 30 ft.', slowedSpeed(40), 30);
  // Max Starting Gold house rule: the most the dice can give.
  check('barbarian starting gold: average 105', startingGold(cls('barbarian')), 105);
  check('barbarian starting gold: maximum 180 (3d6 x 10)', startingGold(cls('barbarian'), classes, true), 180);

  // Crossblooded sorcerer: one fewer spell known of each level, not below 0.
  const sorc = cls('sorcerer');
  const plainKnown = spellsPerDay({ cls: sorc, level: 4, scores: { cha: 16 } }).rows.map(r => r.known);
  check('crossblooded: one fewer spell known', spellsPerDay({ cls: sorc, level: 4, scores: { cha: 16 }, knownChange: -1 }).rows.map(r => r.known).join(),
    plainKnown.map(n => (n === null ? null : Math.max(0, n - 1))).join());

  // Ability scores: point buy 7-18; Custom (entered by hand) 3-25.
  check('point buy range', scoreRange(15).join('-'), '7-18');
  check('custom range', scoreRange('custom').join('-'), '3-25');
  check('custom is a budget choice', BUDGETS.some(b => b.points === 'custom'), true);

  // Weapon materials (Core Rulebook / Ultimate Equipment, Special Materials).
  check('cold iron longsword: twice the price', weaponCost(ls, { material: 'cold-iron' }), 30);
  check('+1 cold iron longsword: 30 + 300 + 2,000 + 2,000', weaponCost(ls, { material: 'cold-iron', enh: 1 }), 4330);
  check('adamantine longsword: +3,000, masterwork included', weaponCost(ls, { material: 'adamantine', masterwork: true }), 3015);
  check('adamantine: +1 on attacks without choosing masterwork',
    weaponAttack({ weapon: ls, entry: { material: 'adamantine' }, bab: [1], mod }).parts.itemBonus, 1);
  check('mithral rapier: +500 gp a pound', weaponCost(weapon('Rapier'), { material: 'mithral' }), 20 + 500 * weapon('Rapier').weight_lbs);
  check('mithral rapier: half weight', weaponWeight(weapon('Rapier'), { material: 'mithral' }), weapon('Rapier').weight_lbs / 2);
  const dagger = weapon('Dagger');
  check('silver dagger: +20 gp (light)', weaponCost(dagger, { material: 'silver' }), 22);
  check('silver dagger: -1 damage', weaponAttack({ weapon: dagger, entry: { material: 'silver' }, bab: [1], mod }).parts.damageBonus,
    weaponAttack({ weapon: dagger, bab: [1], mod }).parts.damageBonus - 1);
  const staff = weapon('Quarterstaff');
  check('darkwood quarterstaff: masterwork + 10 gp a pound', weaponCost(staff, { material: 'darkwood' }), 300 + 10 * staff.weight_lbs);
  check('a quarterstaff is never cold iron', weaponMaterialsFor(staff).some(m => m.id === 'cold-iron'), false);
  check('a quarterstaff can be darkwood', weaponMaterialsFor(staff).some(m => m.id === 'darkwood'), true);
  check('label', weaponLabel(ls, { material: 'cold-iron', enh: 1 }), '+1 cold iron Longsword');
  check('label without magic', weaponLabel(ls, { material: 'mithral' }), 'Mithral Longsword');
  check('material price rows add up', weaponCostRows(ls, { material: 'cold-iron', enh: 1 }).reduce((n, r) => n + r.gp, 0), 4330);
  // Weapons from later books (build_aon_weapons.py): the butchering axe.
  const axe = weapon('Butchering axe');
  check('butchering axe', axe && `${axe.proficiency} ${axe.group} ${axe.damage.m} ${axe.damage.l} x${axe.multiplier} ${axe.source}`,
    "exotic two-handed 3d6 4d6 x3 Adventurer's Armory 2");
}

// Multiclassing
{
  const f = cls('fighter'), r = cls('rogue'), w = cls('wizard'), c = cls('cleric');
  const levels = [f, f, f, r, r];
  check('class counts', classCounts(levels).map(e => `${e.cls.id} ${e.level}`).join(', '), 'fighter 3, rogue 2');
  check('babList 11', babList(11).join('/'), '11/6/1');
  check('babList 0', babList(0).join('/'), '0');
  check('babList 20', babList(20).join('/'), '20/15/10/5');

  const s = characterStats({ race: race('human'), classLevels: levels, baseScores: scores(10, 10, 10, 10, 10, 10), flexibleChoice: 'str' });
  check('fighter 3 / rogue 2 BAB (3 + 1)', s.bab.join('/'), '4');
  check('fighter 3 / rogue 2 Fort (3 + 0)', s.fort, 3);
  check('fighter 3 / rogue 2 Ref (1 + 3)', s.ref, 4);
  check('fighter 3 / rogue 2 Will (1 + 0)', s.will, 1);
  check('fighter 3 / rogue 2 HP (10 + 6 + 6 + 5 + 5)', s.hp, 32);
  const fav = (favoredClassId) => characterStats({ race: race('human'), classLevels: levels, baseScores: scores(10, 10, 10, 10, 10, 10),
                                                   flexibleChoice: 'str', favoredHp: true, favoredClassId }).hp;
  check('favored class fighter: +3 HP', fav('fighter'), 35);
  check('favored class rogue: +2 HP', fav('rogue'), 34);
  check('single-class call still works', characterStats({ race: race('dwarf'), cls: f, level: 20, baseScores: scores(15, 12, 14, 10, 12, 9) }).hp, 184);

  check('skill ranks per level class (3 × 3 + 9 × 2)',
        skillRanksAvailable({ race: race('human'), classLevels: levels, baseScores: scores(10, 10, 10, 10, 10, 10), flexibleChoice: 'str' }), 27);
  check('favored skill ranks only for favored class levels',
        skillRanksAvailable({ race: race('human'), classLevels: levels, favoredClassId: 'rogue', favoredSkill: true,
                              baseScores: scores(10, 10, 10, 10, 10, 10), flexibleChoice: 'str' }), 29);
  const both = classSkillTest([f, r]);
  check('class skills combine: Acrobatics (rogue)', both('Acrobatics'), true);
  check('class skills combine: Climb (both)', both('Climb'), true);
  check('class skills combine: Spellcraft (neither)', both('Spellcraft'), false);

  check('feat slots for fighter 3 / rogue 2',
        featSlots({ race: race('human'), classLevels: levels }).map(x => x.id).join(' '), 'L1 L3 L5 race class-fighter-L1 class-fighter-L2');
  const names = allFeats.map(x => x.name);
  const ctxFor = lv => {
    const counts = classCounts(lv);
    const st = characterStats({ race: race('human'), classLevels: lv, baseScores: scores(16, 14, 10, 14, 14, 10), flexibleChoice: 'str' });
    return featContext({ race: race('human'), counts, scores: st.scores, bab: st.bab[0],
                         haveFeats: [...grantedFeatsFor(counts, names), ...proficiencyFeatsFor(counts.map(e => e.cls))] });
  };
  const fighter4 = { type: 'class_level', class: 'fighter', value: 4 };
  check('fighter 3 / rogue 2 is not fighter level 4', checkPrereq(fighter4, ctxFor(levels), {}).status, 'unmet');
  check('fighter 4 / rogue 1 is', checkPrereq(fighter4, ctxFor([f, f, f, f, r]), {}).status, 'met');
  check('levelsIn counts one class', levelsIn(ctxFor(levels), 'rogue'), 2);
  check('class feature from the second class (sneak attack)',
        checkPrereq({ type: 'class_feature', feature: 'sneak attack' }, ctxFor(levels), {}).status, 'met');
  check('proficiencies combine (wizard + fighter: heavy armor)', proficiencyFeatsFor([w, f]).includes('Armor Proficiency, Heavy'), true);

  // Spellcasting across classes and prestige classes
  const mt = cls('mystic-theurge'), ek = cls('eldritch-knight');
  const theurge = classCounts([c, c, c, w, w, w, mt, mt]);
  const cast = castingClasses(theurge);
  check('mystic theurge 2 raises both cleric and wizard', cast.casting.map(x => `${x.cls.id} ${x.classLevel}->${x.effectiveLevel}`).join(', '),
        'cleric 3->5, wizard 3->5');
  const knight = classCounts([f, w, w, w, w, w, ek, ek, ek]);
  check('eldritch knight 3 adds 2 (none at 1st)', castingClasses(knight).casting.map(x => `${x.cls.id} ${x.effectiveLevel}`).join(), 'wizard 7');
  const sorcWiz = classCounts([w, w, w, cls('sorcerer'), cls('sorcerer'), cls('sorcerer'), ek, ek]);
  check('advance goes to the first arcane class by default', castingClasses(sorcWiz).casting.map(x => `${x.cls.id} ${x.effectiveLevel}`).join(', '), 'wizard 4, sorcerer 3');
  const slotKey = advanceSlots(sorcWiz)[0].key;
  check('advance can go to another class', castingClasses(sorcWiz, { [slotKey]: 'sorcerer' }).casting.map(x => `${x.cls.id} ${x.effectiveLevel}`).join(', '), 'wizard 3, sorcerer 4');

  // Prestige requirements
  const aa = parseRequirement({ name: 'Feats', text: 'Point Blank Shot, Precise Shot, Weapon Focus (longbow or shortbow).' });
  check('requirement feats', aa.map(p => p.feat).join(' | '), 'Point Blank Shot | Precise Shot | Weapon Focus');
  check('requirement "A or B" feats', parseRequirement({ name: 'Feats', text: 'Alignment Channel or Elemental Channel.' })[0].type, 'any_of');
  check('requirement skills', JSON.stringify(parseRequirement({ name: 'Skills', text: 'Disguise 2 ranks, Stealth 5 ranks.' })),
        '[{"type":"skill","skill":"Disguise","ranks":2},{"type":"skill","skill":"Stealth","ranks":5}]');
  check('requirement spells (two traditions)', parseRequirement({ name: 'Spells', text: 'Able to cast 2nd-level divine spells and 2nd-level arcane spells.' })
        .map(p => `${p.tradition} ${p.level}`).join(', '), 'divine 2, arcane 2');
  check('requirement alignment can\'t be checked', parseRequirement({ name: 'Alignment', text: 'Any evil.' })[0].type, 'text');

  const before = [c, c, c, w, w, w];
  const bctx = ctxFor(before);
  const bcast = castingByTradition(castingClasses(classCounts(before)).casting, bctx.scores);
  check('cleric 3 / wizard 3 casts 2nd-level spells of both kinds', `${bcast.arcane} ${bcast.divine}`, '2 2');
  const mtCheck = checkRequirements(mt, { ...bctx, skillRanks: { 'Knowledge (arcana)': 3, 'Knowledge (religion)': 3 } }, bcast, false);
  check('mystic theurge requirements met', mtCheck.status, 'met');
  const noSkills = checkRequirements(mt, { ...bctx, skillRanks: {} }, bcast, false);
  check('...not without the skill ranks', noSkills.status, 'unmet');
  const ekWizard = checkRequirements(ek, ctxFor([w, w, w, w, w]), castingByTradition(castingClasses(classCounts([w, w, w, w, w])).casting,
                                     ctxFor([w, w, w, w, w]).scores), false);
  check('eldritch knight: wizard 5 lacks martial proficiency', ekWizard.parts.find(p => /martial/.test(p.why)).status, 'unmet');
}

{
  // Rules accuracy
  check('kobold +1 natural armor', JSON.stringify(racialAc(race('kobold'))), '{"natural":1,"dodge":0}');
  check('kasatha +2 dodge', JSON.stringify(racialAc(race('kasatha'))), '{"natural":0,"dodge":2}');
  check('dwarf: giant-only dodge bonus left out', JSON.stringify(racialAc(race('dwarf'))), '{"natural":0,"dodge":0}');
  const kob = characterStats({ race: race('kobold'), cls: cls('fighter'), level: 1, baseScores: scores(10, 14, 10, 10, 10, 10) });
  // Kobold: Dex 16 (+3), Small +1, natural +1 -> 15; touch 14; flat-footed 12
  check('kobold AC / touch / flat-footed', `${kob.ac} ${kob.touch} ${kob.flatFooted}`, '15 14 12');
  const kas = characterStats({ race: race('kasatha'), cls: cls('fighter'), level: 1, baseScores: scores(10, 10, 10, 10, 10, 10) });
  check('kasatha dodge: AC / touch / flat-footed', `${kas.ac} ${kas.touch} ${kas.flatFooted}`, '13 13 10');
  check('a monk is proficient with unarmed strikes', proficiencyTest(cls('monk'), race('human'))(weapon('Unarmed Strike')), true);
  check('Small monk unarmed damage', ['1d6', '1d8', '1d10', '2d6', '2d8', '2d10'].map(d => unarmedForSize(d, 'Small')).join(' '),
        '1d4 1d6 1d8 1d10 2d6 2d8');
  check('Medium monk unarmed damage unchanged', unarmedForSize('1d8', 'Medium'), '1d8');
  const leather = armorEffects({ armor: armorById('leather'), shield: armorById('light-steel-shield') });
  const failure = counts => spellFailureByClass(leather, classCounts(counts)).map(e => `${e.cls.id} ${e.chance}`).join(', ');
  check('leather + light shield: bard only the shield counts... none (bards can use shields)', failure([cls('bard')]), 'bard 0');
  check('...magus: the shield counts', failure([cls('magus')]), 'magus 5');
  check('...wizard: both', failure([cls('wizard')]), 'wizard 15');
  check('...cleric: no arcane spells', failure([cls('cleric')]), '');
  const chain = armorEffects({ armor: armorById('chainmail') });
  check('magus 6 in chainmail (medium) fails, magus 7 doesn\'t',
        `${spellFailureByClass(chain, classCounts(Array(6).fill(cls('magus'))))[0].chance} ${spellFailureByClass(chain, classCounts(Array(7).fill(cls('magus'))))[0].chance}`, '30 0');
  check('Small armor weighs half', equipmentTotals([], new Map(), { armor: armorById('chainmail'), size: 'Small' }).weight, 20);
  {
    const suit = armorById('spider-silk-bodysuit');
    const drow = { id: 'drow', traits: [{ name: 'Darkvision' }, { name: 'Weapon Familiarity' }] };
    const dex = (race, a = suit) => withRacialMaxDex(a, race)?.max_dex;
    check('spider-silk bodysuit: max Dex +6, +8 for a drow with weapon familiarity', [dex({ id: 'elf', traits: [{ name: 'Weapon Familiarity' }] }), dex(drow)].join(), '6,8');
    check('a drow who traded weapon familiarity away, or other armor: no bonus', [dex({ id: 'drow', traits: [{ name: 'Darkvision' }] }), dex(drow, armorById('leather'))].join(), '6,6');
    check('the drow bonus says why, and armor training adds on top', `${withRacialMaxDex(suit, drow).racial_dex} ${armorEffects({ armor: withRacialMaxDex(suit, drow), training: 1 }).maxDex}`, '+2 for drow weapon familiarity 9');
  }
  const fr = [cls('fighter'), cls('rogue'), cls('fighter'), cls('fighter')];
  check('fighter bonus feat 2 comes at character level 3 (fighter/rogue/fighter)',
        slotCharacterLevel({ kind: 'class', clsId: 'fighter', level: 2 }, fr), 3);
  check('general slots count character levels', slotCharacterLevel({ kind: 'general', level: 3 }, fr), 3);
}

{
  // Data gaps
  check('arcanist 1 prepares 4 cantrips and 2 first-level spells',
        spellsPerDay({ cls: cls('arcanist'), level: 1, scores: scores(10, 10, 10, 16, 10, 10) }).rows.map(r => `${r.spellLevel}:${r.prepared}`).join(' '),
        '0:4 1:2');
  check('arcanist 20 prepares 3 ninth-level spells',
        spellsPerDay({ cls: cls('arcanist'), level: 20, scores: scores(10, 10, 10, 30, 10, 10) }).rows.at(-1).prepared, 3);
  check('wizard has no prepared column', spellsPerDay({ cls: cls('wizard'), level: 1, scores: scores(10, 10, 10, 16, 10, 10) }).rows[1].prepared, null);
  check('Skill Focus: +3', featSkillBonus(['Skill Focus (Stealth)'], 'Stealth', 4), 3);
  check('Skill Focus: +6 at 10 ranks', featSkillBonus(['Skill Focus (Stealth)'], 'Stealth', 10), 6);
  check('Skill Focus for another skill', featSkillBonus(['Skill Focus (Stealth)'], 'Perception', 4), 0);
  check('Improved Critical: longsword', improvedCritical(weapon('Longsword')), '17-20/×2');
  check('Improved Critical: battleaxe', improvedCritical(weapon('Battleaxe')), '19-20/×3');
  check('Improved Critical: rapier', improvedCritical(weapon('Rapier')), '15-20/×2');
  check('no separate masterwork backpack', gearById.has('backpack-masterwork'), false);
  const items = await fetch('data/magic-items.json').then(r => r.json());
  const bag = items.find(i => i.name === 'Bag of Holding');
  check('bag of holding type II', JSON.stringify(magicItemStats(bag, 'Type II')), '{"price_gp":5000,"weight_lbs":25}');
  check('bag of holding without a type uses type I', magicItemStats(bag).price_gp, 2500);
}

{
  // Using the app: combat maneuvers for the sheet, export/import format
  const ftr = characterStats({ race: race('human'), cls: cls('fighter'), level: 4, baseScores: scores(16, 14, 10, 10, 10, 10), flexibleChoice: 'str' });
  // BAB 4, Str 18 (+4), Dex +2: CMB 8, CMD 10 + 4 + 4 + 2 = 20
  check('human fighter 4 CMB / CMD', JSON.stringify(combatManeuvers(ftr, 'Medium')), '{"cmb":8,"cmd":20,"maneuvers":[]}');
  const trip = combatManeuvers(ftr, 'Medium', ['Improved Trip', 'Greater Trip']).maneuvers[0];
  check('Improved + Greater Trip: +4 CMB, +2 CMD against trips', `${trip.name} ${trip.cmb} ${trip.cmd}`, 'Trip 12 22');
  check('Agile Maneuvers uses Dex if higher', combatManeuvers(ftr, 'Medium', ['Agile Maneuvers']).cmb, 8);
  const agile = characterStats({ race: race('human'), cls: cls('rogue'), level: 4, baseScores: scores(10, 16, 10, 10, 10, 10), flexibleChoice: 'dex' });
  check('rogue with Agile Maneuvers: BAB 3 + Dex 4', combatManeuvers(agile, 'Medium', ['Agile Maneuvers']).cmb, 7);
  const monk5 = characterStats({ race: race('human'), cls: cls('monk'), level: 5, baseScores: scores(14, 10, 10, 10, 10, 10), flexibleChoice: 'str' });
  check('monk 5 maneuver training: level 5 instead of BAB 3', combatManeuvers(monk5, 'Medium').cmb, 8);
  check('current hp: full when not tracked, capped at max', `${currentHp(null, 20)} ${currentHp(25, 20)} ${currentHp(7, 20)}`, '20 20 7');
  check('damage and healing (healing stops at max)', `${changeHp(null, 20, -8)} ${changeHp(12, 20, 5)} ${changeHp(18, 20, 10)}`, '12 17 20');
  check('0 disabled, below 0 dying, -Con dead', ['5', '0', '-3', '-12'].map(h => hpStatus(Number(h), 12) || 'ok').join(' '), 'ok disabled dying dead');
  const cl5 = characterStats({ race: race('human'), cls: cls('cleric'), level: 5, baseScores: scores(10, 10, 10, 10, 14, 14), flexibleChoice: 'wis' });
  // Cleric 5, Cha 14 (+2): 3d6, DC 10 + 2 + 2 = 14, 3 + 2 = 5/day
  check('cleric 5 channel energy', JSON.stringify(channelEnergy(cl5).map(c => [c.dice, c.dc, c.uses])), '[["3d6",14,5]]');
  check('Improved Channel adds 2 to the DC', channelEnergy(cl5, ['Improved Channel'])[0].dc, 16);
  check('Extra Channel: 2 more channels a day, each time taken (twice with the house rule)',
        [channelEnergy(cl5, ['Extra Channel'])[0].uses, channelEnergy(cl5, ['Extra Channel', 'Extra Channel'])[0].uses].join(), '7,9');
  const pal4 = characterStats({ race: race('human'), cls: cls('paladin'), level: 4, baseScores: scores(14, 10, 10, 10, 10, 14), flexibleChoice: 'cha' });
  // Paladin 4, Cha 16 (+3): 2d6, DC 10 + 2 + 3 = 15, lay on hands 2 + 3 = 5 uses -> 2 channels
  check('paladin 4 channel energy', JSON.stringify(channelEnergy(pal4).map(c => [c.source, c.dice, c.dc, c.uses])), '[["Paladin","2d6",15,2]]');
  const pal3 = characterStats({ race: race('human'), cls: cls('paladin'), level: 3, baseScores: scores(14, 10, 10, 10, 10, 14), flexibleChoice: 'cha' });
  check('paladin 3 has no channel yet', channelEnergy(pal3).length, 0);
  // Paladin 4, Cha 16 (+3): lay on hands 2d6, 2 + 3 = 5 per day
  check('paladin 4 lay on hands', JSON.stringify(layOnHands(pal4)), '[{"name":"Lay on hands","dice":"2d6","uses":5,"heals":true}]');
  // Paladin 4, Cha 16 (+3): smite +3 attack, +4 damage (+8 first hit), +3 deflection, 2/day (1 + 1 at 4th)
  check('paladin 4 smite evil', JSON.stringify(smite(pal4)), '[{"name":"Smite evil","attack":3,"damage":4,"firstHit":8,"deflection":3,"uses":2}]');
  const lsw = weaponAttack({ weapon: weapon('Longsword'), bab: [4], mod: pal4.mod, penalty: 3, bonusDamage: 4 });
  check('smite on a longsword: +3 to hit, +4 damage', `${lsw.attacks[0]} ${lsw.damage}`, '9 1d8+6');
  check('paladin 1 has no lay on hands yet', layOnHands(characterStats({ race: race('human'), cls: cls('paladin'), level: 1,
        baseScores: scores(14, 10, 10, 10, 10, 14), flexibleChoice: 'cha' })).length, 0);
  const wp7 = characterStats({ race: race('human'), cls: cls('warpriest'), level: 7, baseScores: scores(14, 10, 10, 10, 14, 10), flexibleChoice: 'wis' });
  check('warpriest 7 channels as cleric 4: 2d6', channelEnergy(wp7)[0].dice, '2d6');
  const or5 = characterStats({ race: race('human'), cls: cls('oracle'), level: 5, baseScores: scores(10, 10, 10, 10, 10, 14), flexibleChoice: 'cha' });
  check('oracle without the Channel revelation does not channel', channelEnergy(or5).length, 0);
  // Oracle 5 with the Channel revelation, Cha 16 (+3): positive energy, 3d6, DC 10 + 2 + 3 = 15, 1 + 3 = 4/day (+2 Extra Channel)
  const or5c = { ...or5, channelFrom: [{ source: 'Oracle', level: 5 }] };
  check('oracle 5 Channel revelation', JSON.stringify(channelEnergy(or5c, ['Extra Channel']).map(c => [c.source, c.energy, c.dice, c.dc, c.uses])),
        '[["Oracle","positive","3d6",15,6]]');
  // A phylactery of positive channeling worn: +2d6 (3d6 -> 5d6); a negative one does nothing for positive energy.
  check('phylactery of positive channeling: +2d6', channelEnergy({ ...or5c, channelItems: ['phylactery-of-positive-channeling'] })[0].dice, '5d6');
  check('phylactery of negative channeling: no change to positive', channelEnergy({ ...or5c, channelItems: ['phylactery-of-negative-channeling'] })[0].dice, '3d6');
  check('cleric with a phylactery: +2d6 when channeling positive', channelEnergy({ ...cl5, channelItems: ['phylactery-of-positive-channeling'] }).map(c => `${c.dice} ${c.items}`).join(),
        '5d6 +2d6 from a phylactery of positive channeling (when channeling positive energy)');
  check('carrying capacity Str 10, 18, 30', ['10', '18', '30'].map(s => JSON.stringify(carryingCapacity(Number(s)))).join(' '),
        '{"light":33,"medium":66,"heavy":100} {"light":100,"medium":200,"heavy":300} {"light":533,"medium":1066,"heavy":1600}');
  check('Small carries three quarters', carryingCapacity(10, 'Small').heavy, 75);
  check('loads', [30, 50, 90, 120].map(w => encumbrance(w, carryingCapacity(10)).load).join(' '), 'light medium heavy overloaded');
  check('medium load: max Dex +3, -3 check penalty', JSON.stringify(encumbrance(50, carryingCapacity(10))), '{"load":"medium","maxDex":3,"checkPenalty":-3,"slows":true}');
  check('slowed speeds (40 ft. -> 30 ft., Core Rulebook table)', [30, 20, 40, 15].map(slowedSpeed).join(' '), '20 15 30 10');
  check('initiative: Dex +2, +4 with Improved Initiative', `${initiative(ftr)} ${initiative(ftr, ['Improved Initiative'])}`, '2 6');
  const hm = characterStats({ race: race('halfling'), cls: cls('monk'), level: 1, baseScores: scores(10, 14, 10, 10, 14, 10) });
  // Halfling monk 1: Str 8 (-1), Dex 16 (+3), Wis 14 (+2), Small. CMB 0 - 1 - 1 = -2; CMD 10 + 0 - 1 + 3 - 1 + 2 Wis = 13
  check('halfling monk 1 CMB / CMD (Small, monk Wis to CMD)', JSON.stringify(combatManeuvers(hm, 'Small')), '{"cmb":-2,"cmd":13,"maneuvers":[]}');
  const exported = exportData({ race: 'elf', classLevels: ['wizard'] });
  check('export has a format tag', exported.format, 'pf1e-builder-character');
  check('import reads an export', importData(JSON.parse(JSON.stringify(exported))).race, 'elf');
  check('import accepts a bare saved character', importData({ race: 'dwarf', classLevels: ['fighter'] }).race, 'dwarf');
  check('import refuses other JSON', importData({ hello: 1 }), null);
  const halfElf = { traits: [{ name: 'Adaptability' }, { name: 'Keen Senses' }] };
  check('half-elf Adaptability: Skill Focus', JSON.stringify(raceBonusFeats(halfElf, { Adaptability: 'Perception' }).map(f => [f.feat, f.value])), '[["Skill Focus","Perception"]]');
  const arms = { traits: [{ name: 'Ancestral Arms' }] };
  const wpns = new Map([['longbow', { proficiency: 'martial' }], ['bastard-sword', { proficiency: 'exotic' }]]);
  check('Ancestral Arms, martial weapon', raceBonusFeats(arms, { 'Ancestral Arms': 'longbow' }, wpns)[0].feat, 'Martial Weapon Proficiency');
  check('Ancestral Arms, exotic weapon', raceBonusFeats(arms, { 'Ancestral Arms': 'bastard-sword' }, wpns)[0].feat, 'Exotic Weapon Proficiency');
  check('Ancestral Arms, not chosen yet', raceBonusFeats(arms, {}, wpns)[0].value, '');
  check('no racial bonus feat for a human', raceBonusFeats({ traits: [{ name: 'Bonus Feat' }] }).length, 0);
  check('what’s next: nothing left', nextToDo({}), null);
  check('what’s next: race before skills', JSON.stringify(nextToDo({ skills: '2 skill ranks left to spend', character: 'Choose a race' })), JSON.stringify({ tab: 'character', card: 'race-card', why: 'Choose a race' }));
  check('what’s next: a level to add comes first', nextToDo({ abilities: 'x', classes: 'Your XP reaches level 6: add 1 level', build: 'Level up' }).tab, 'classes');
  check('what’s next: a trait (no feat) goes to the Traits card', nextToDo({ feats: '1 trait to choose' }).card, 'traits-card');
  check('what’s next: a feat goes to the Feats card', nextToDo({ feats: '1 feat to choose (level 5); 1 trait to choose' }).card, 'feats-card');
  check('what’s next: the Character tab’s level-up note alone isn’t a place to go', nextToDo({ build: 'Level up' }), null);
  check('finished character: no tab to do', JSON.stringify(tabsToDo({ pointsLeft: 0, ranksLeft: 0, featsLeft: 0 })), '{}');
  check('new character: build and classes to do', Object.keys(tabsToDo({ noRace: true, noClass: true, classChoicesLeft: 2 })).join(','), 'character,classes');
  check('racial bonus feat to choose', tabsToDo({ raceFeatsLeft: 1 }).character, '1 racial bonus feat choice to make');
  check('to-do names the empty slot', tabsToDo({ featsLeft: 1 }, { feats: ['Level 3'] }).feats, '1 feat to choose (Level 3)');
  check('no class wins over choices', tabsToDo({ noClass: true, classChoicesLeft: 2 }).classes, 'Choose a class');
  check('abilities: points and increases', tabsToDo({ pointsLeft: 3, increasesLeft: 1 }).abilities, '3 points left to spend; 1 ability increase to choose');
  check('abilities: over budget', tabsToDo({ pointsLeft: -1 }).abilities, '1 point over budget');
  check('skills: ranks left', tabsToDo({ ranksLeft: 1 }).skills, '1 skill rank left to spend');
  check('skills: too many', tabsToDo({ ranksLeft: -2 }).skills, '2 skill ranks too many');
  check('feats and traits share the Feats tab', tabsToDo({ featsLeft: 1, traitsLeft: 2 }).feats, '1 feat to choose; 2 traits to choose');
  check('spells to choose', tabsToDo({ spellsLeft: 4 }).spells, '4 spells to choose');
  check('prepared caster with no spells', tabsToDo({ noSpells: true }).spells, 'Choose your spells');
  check('export file name: odd characters taken out; none gives character.json', [exportFileName('Ghai Aether: v2?'), exportFileName('')].join(), 'Ghai Aether v2.json,character.json');
  check('export date read back', exportedDate({ format: 'pf1e-builder-character', exported: '2026-11-01T10:00:00.000Z' }), '2026-11-01T10:00:00.000Z');
  check('no export date on a bare character', exportedDate({ race: 'elf' }), null);
  check('id gives the day it was made', idDate(Date.UTC(2026, 0, 2).toString(36) + 'abcd'), '2026-01-02T00:00:00.000Z');
  check('odd id has no date', idDate('hello'), null);
  const now = new Date(2026, 10, 13, 15, 0);
  check('date today', shortDate(new Date(2026, 10, 13, 14, 5).toISOString(), now), 'today 2:05 pm');
  check('date yesterday', shortDate(new Date(2026, 10, 12, 9, 30).toISOString(), now), 'yesterday 9:30 am');
  const ros = { characters: [{ id: 'a' }, { id: 'b', archived: true }, { id: 'c' }] };
  check('next character skips archived', nextCharacter(ros, 'a'), 'c');
  check('next character wraps round', nextCharacter(ros, 'c'), 'a');
  const copies = [
    { id: 'k1', name: 'Kara', changed: '2026-12-01T10:00:00Z' },
    { id: 'k2', name: ' kara ', changed: '2026-12-10T10:00:00Z' },
    { id: 'k3', name: 'Kara', changed: '2026-12-05T10:00:00Z', archived: true },
    { id: 'v1', name: 'Valeros', changed: '2026-11-01T10:00:00Z' },
    { id: 'u1', name: '', changed: '2026-11-01T10:00:00Z' },
    { id: 'u2', name: '', changed: '2026-12-01T10:00:00Z' },
  ];
  check('older copies of a name are archived, not the newest (spacing and case ignored)', olderCopies(copies).join(), 'k1');
  check('characters without a name are never copies', olderCopies(copies).includes('u1'), false);
  check('a newer copy that was archived leaves the one on the main list there', olderCopies([{ id: 'a', name: 'X', changed: '2026-01-01' }, { id: 'b', name: 'X', changed: '2026-02-01', archived: true }]).join(), '');
  check('copies of the open character, newest first', copiesOf(copies, 'k2').map(e => e.id).join(), 'k3,k1');
  check('no copies for a character without a name', copiesOf(copies, 'u1').length, 0);
  check('only archived ones left', nextCharacter({ characters: [{ id: 'a' }, { id: 'b', archived: true }] }, 'a'), 'b');
  check('no other character', nextCharacter({ characters: [{ id: 'a' }] }, 'a'), null);
  check('older date', shortDate(new Date(2026, 9, 3, 12, 0).toISOString(), now), '3 Oct 2026');
}

{
  // Classes from later books (Foundry data)
  const psy = spellsPerDay({ cls: cls('psychic'), level: 1, scores: scores(10, 10, 10, 16, 10, 10) });
  check('psychic casts with Int', psy.ability, 'int');
  check('psychic 1: 3 + 1 bonus first-level spells, 4 knacks and 2 first known',
        psy.rows.map(r => `${r.spellLevel}:${r.total ?? '-'}/${r.known}`).join(' '), '0:-/4 1:4/2');
  check('psychic magic is its own tradition', `${tradition('psychic')} ${tradition('medium')} ${tradition('summoner-unchained')}`, 'psychic psychic arcane');
  check('medium 1 knows two knacks, no 1st-level spells yet',
        spellsPerDay({ cls: cls('medium'), level: 1, scores: scores(10, 10, 10, 10, 10, 16) }).rows.map(r => `${r.spellLevel}:${r.known}`).join(' '), '0:2');
  check('kineticist: light armor only', proficiencyFeats(cls('kineticist')).join(', '), 'Armor Proficiency, Light');
  check('vigilante: shields but not tower shields', proficiencyFeats(cls('vigilante')).includes('Shield Proficiency') &&
        !proficiencyFeats(cls('vigilante')).includes('Tower Shield Proficiency'), true);
  check('unchained monk proficient with a kama', proficiencyTest(cls('monk-unchained'), race('human'))(weapon('Kama')), true);
  check('unchained rogue gets Weapon Finesse free', grantedFeats(cls('rogue-unchained'), 1, allFeats.map(f => f.name)).includes('Weapon Finesse'), true);
  const um4 = characterStats({ race: race('human'), cls: cls('monk-unchained'), level: 4, baseScores: scores(10, 14, 10, 10, 14, 10), flexibleChoice: 'wis' });
  check('unchained monk 4 AC: 10 + 2 Dex + 3 Wis + 1 monk', um4.ac, 16);
  check('unchained monk bonus feat slots', featSlots({ race: race('dwarf'), cls: cls('monk-unchained'), level: 6 }).filter(s => s.kind === 'class').map(s => s.id).join(' '),
        'class-monk-unchained-L1 class-monk-unchained-L2 class-monk-unchained-L6');
  check('unchained monk flurry: one extra attack at full BAB', flurryBabs('monk-unchained', 1, 1, 1).join('/'), '1/1');
  check('unchained monk 11 flurry: two extra attacks', flurryBabs('monk-unchained', 11, 11, 11).join('/'), '11/11/11/6/1');
  check('duskwalker ability changes', JSON.stringify(finalScores(scores(10, 10, 10, 10, 10, 10), race('duskwalker'))),
        '{"str":10,"dex":12,"con":8,"int":10,"wis":12,"cha":10}');
  check('duskwalker racial skills', JSON.stringify(racialSkillBonuses(race('duskwalker'))), '{"Knowledge (religion)":2,"Heal":2}');
  check('ogre is Large, vine leshy Small', `${race('ogre').size} ${race('vine-leshy').size}`, 'Large Small');
  check('every new race has size, speed and ability changes', races.filter(r => r.origin).every(r => r.size && r.base_speed && Object.keys(r.ability_modifiers).length), true);
  check('occultist 4 casts 2nd-level psychic spells', castingByTradition(castingClasses(classCounts(Array(4).fill(cls('occultist')))).casting,
        scores(10, 10, 10, 16, 10, 10)).psychic, 2);
}

{
  // Spell attack, damage and save DC
  check('fireball at CL 5 and 12', `${evalFormula('(min(10, @cl))d6', { cl: 5 })} ${evalFormula('(min(10, @cl))d6', { cl: 12 })}`, '5d6 10d6');
  check('cure light wounds at CL 3', evalFormula('1d8 + min(5, @cl)', { cl: 3 }), '1d8+3');
  check('heal at CL 11', evalFormula('min(150, @cl * 10)', { cl: 11 }), '110');
  check('per two levels: at least one die', `${evalFormula('(min(5, floor(@cl / 2)))d8', { cl: 1 })} ${evalFormula('(min(5, floor(@cl / 2)))d8', { cl: 6 })}`, '1d8 3d8');
  check('formula it can\'t read', evalFormula('sizeRoll(1, 6, @size)', {}), null);
  const allSpells = await fetch('data/spells.json').then(r => r.json());
  const sp = name => allSpells.find(s => s.name === name);
  const wiz = characterStats({ race: race('human'), cls: cls('wizard'), level: 5, baseScores: scores(10, 14, 10, 16, 10, 10), flexibleChoice: 'int' });
  const wctx = spellContext({ cls: cls('wizard'), effectiveLevel: 5, stats: wiz, size: 'Medium', featChoices: [] });
  const line = name => spellLines(sp(name), wctx).map(l => l.text).join(' | ');
  check('wizard 5 fireball: DC 10 + 3 + 4 Int', line('Fireball'), 'DC 17 Reflex half, 5d6 fire');
  check('wizard 5 magic missile: 3 missiles', line('Magic Missile'), 'hits automatically, 3 missiles of 1d4+1 force');
  check('wizard 5 scorching ray: ranged touch BAB 2 + Dex 2, one ray', line('Scorching Ray'), 'ranged touch +4, 4d6 fire');
  // Intense Spells (evocation wizard 5): +2 on an evocation spell's damage, once a spell.
  const ictx = spellContext({ cls: cls('wizard'), effectiveLevel: 5, stats: wiz, size: 'Medium', schoolBonus: { school: 'evocation', amount: 2, name: 'Intense Spells' } });
  const iline = name => spellLines(sp(name), ictx).map(l => l.text).join(' | ');
  check('Intense Spells: fireball 5d6+2', iline('Fireball'), 'DC 17 Reflex half, 5d6+2 fire, (+2 Intense Spells)');
  check('Intense Spells: magic missile once on the total, not each missile', iline('Magic Missile'), 'hits automatically, 3 missiles of 1d4+1 force, +2 Intense Spells once on the total');
  check('...and the roll adds it once to the total', rollSpec(spellLines(sp('Magic Missile'), ictx)[0].roll, (seq => () => seq.shift())([1, 2, 3])).lines[0], 'Total damage: 11 (3 × 1d4+1, +2 Intense Spells)');
  check('Intense Spells: not on a non-evocation spell (mage armor)', iline('Mage Armor'), line('Mage Armor'));
  const focused = spellContext({ cls: cls('wizard'), effectiveLevel: 5, stats: wiz, size: 'Medium',
                                 featChoices: [{ feat: 'Spell Focus', value: 'evocation' }] });
  check('Spell Focus (evocation) adds 1 to the DC', spellLines(sp('Fireball'), focused)[0].text.slice(0, 5), 'DC 18');
  const cleric9 = characterStats({ race: race('human'), cls: cls('cleric'), level: 9, baseScores: scores(10, 10, 10, 10, 16, 10), flexibleChoice: 'wis' });
  const cctx = spellContext({ cls: cls('cleric'), effectiveLevel: 9, stats: cleric9, size: 'Medium' });
  const heal = name => spellLines(sp(name), cctx).find(l => l.roll?.groups[0].heal);
  check('cleanse heals 4d8 + CL (read from its text)', heal('Cleanse')?.text, 'heals 4d8+9');
  check('healing roll button is marked as healing', heal('Cure Moderate Wounds')?.roll.groups[0].damage, '2d8+9');
  check('hold person (wizard 3rd level): the save only', line('Hold Person').startsWith('DC 17 Will negates'), true);
}

{
  // Dice rolling (with fixed "dice" so the results are known)
  const dice = (...values) => () => values.shift();
  check('roll 1d8+4', rollDamage('1d8+4', dice(5)).text, '1d8 (5) + 4 = 9');
  check('damage is at least 1', rollDamage('1d4-3', dice(1)).total, 1);
  check('fixed healing', rollDamage('110').total, 110);
  check('several dice types', rollDamage('3d6+2d6', dice(1, 2, 3, 4, 5)).total, 15);
  check('Fortitude save roll', rollSpec({ title: 'Fortitude save', check: 'Fortitude save', groups: [{ attacks: [5] }] }, dice(14)).lines[0],
        'Fortitude save: d20 (14) + 5 = 19');
  const crit = rollSpec({ title: 'Longsword', groups: [{ attacks: [6], damage: '1d8+4', threat: 19, mult: 2 }] }, dice(19, 10, 3, 4, 5)).lines;
  check('critical threat: the attack, then confirm, damage and critical damage each on a line under it', crit.join(' | '),
        'Attack: d20 (19) + 6 = 25, critical threat! | 	Confirm: d20 (10) + 6 = 16 (if it hits AC, ×2 damage) | 	Damage 1d8 (3) + 4 = 7 | 	!Critical damage 1d8 (4) + 4 + 1d8 (5) + 4 = 17');
  const nat20 = rollSpec({ title: 'Longsword', groups: [{ attacks: [6], damage: '1d8+4', threat: 19, mult: 2 }] }, dice(20, 10, 3, 4, 5)).lines;
  check('natural 20: damage, then the critical damage highlighted', nat20.join(' | '),
        'Attack: d20 (20) + 6 = 26 (natural 20: hits), critical threat! | 	Confirm: d20 (10) + 6 = 16 (if it hits AC, ×2 damage) | 	Damage 1d8 (3) + 4 = 7 | 	!Critical damage 1d8 (4) + 4 + 1d8 (5) + 4 = 17');
  check('damage only', rollSpec({ title: 'x', groups: [{ attacks: [], damage: '1d8+4' }] }, dice(6)).lines[0], 'damage 1d8 (6) + 4 = 10');
  check('critical damage ×3', rollSpec({ title: 'x', groups: [{ attacks: [], damage: '1d8+4', critMult: 3 }] }, dice(1, 2, 3)).lines[0],
        '!critical damage (×3) 1d8 (1) + 4 + 1d8 (2) + 4 + 1d8 (3) + 4 = 18');
  check('Max Healing house rule: healing gives its maximum', rollSpec({ title: 'x', groups: [{ attacks: [], damage: '2d8+5', heal: true }] },
        dice(1, 1), { maxHealing: true }).lines[0], 'healing 2d8 (8, 8) + 5 = 21 (Max Healing)');
  check('...but not damage', rollSpec({ title: 'x', groups: [{ attacks: [], damage: '1d6' }] }, dice(2), { maxHealing: true }).lines[0], 'damage 1d6 (2) = 2');
  check('natural 1 misses', rollSpec({ title: 'x', groups: [{ attacks: [20], damage: '1d6' }] }, dice(1)).lines[0], 'Attack: d20 (1) + 20 = 21, natural 1: miss');
  check('iterative attacks: each attack on its own line with its damage under it', rollSpec({ title: 'x', groups: [{ attacks: [6, 1], damage: '1d6' }] }, dice(10, 2, 11, 3)).lines.join(' | '),
        'Attack 1: d20 (10) + 6 = 16 | 	Damage 1d6 (2) = 2 | Attack 2: d20 (11) + 1 = 12 | 	Damage 1d6 (3) = 3');
  check('magic missile: the total first, then each of the 3 missiles under it', rollSpec({ title: 'Magic Missile', groups: [{ attacks: [], damage: '1d4+1', times: 3 }] }, dice(1, 2, 3)).lines.join(' | '),
        'Total damage: 9 (3 × 1d4+1) | 	#1 damage 1d4 (1) + 1 = 2 | 	#2 damage 1d4 (2) + 1 = 3 | 	#3 damage 1d4 (3) + 1 = 4');
  const wizard = characterStats({ race: race('human'), cls: cls('wizard'), level: 5, baseScores: scores(10, 14, 10, 16, 10, 10), flexibleChoice: 'int' });
  const spells2 = await fetch('data/spells.json').then(r => r.json());
  // Free spells (free-spells.js): an oracle 5 of Life (casts up to 2nd level) knows cure light and cure moderate wounds,
  // plus detect undead (2nd) and lesser restoration (4th); a cleric's spontaneous spells follow alignment.
  const FS = await import('./free-spells.js');
  const lifeText = 'detect undead (2nd), lesser restoration (4th), neutralize poison (6th), restoration (8th)';
  check('oracle 5 of Life, cure: free spells',
    FS.oracleFreeSpells(spells2, { classLevel: 5, maxLevel: 2, kind: 'cure', mystery: 'Life', mysteryText: lifeText }).map(f => `${f.spell.name}:${f.level}`).join(', '),
    'Cure Light Wounds:1, Cure Moderate Wounds:2, Detect Undead:1, Restoration, Lesser:2');
  check('oracle 3, inflict: inflict light and moderate wounds',
    FS.oracleFreeSpells(spells2, { classLevel: 3, maxLevel: 1, kind: 'inflict' }).map(f => f.spell.name).join(', '), 'Inflict Light Wounds');
  check('cleric: good cure (no choice), evil inflict, neutral chooses',
    [FS.healingKind('cleric', 'LG'), FS.healingKind('cleric', 'CE'), FS.healingKind('cleric', 'N', { cleric: 'inflict' }), FS.healingKind('oracle', 'LG', { oracle: 'inflict' })]
      .map(h => `${h.kind}${h.canChoose ? '?' : ''}`).join(), 'cure,inflict,inflict?,inflict?');
  check('warpriest spontaneous cure spells to 2nd level', FS.healingSpells(spells2, 'warpriest', 'cure').filter(s => s.levels.warpriest <= 2).length, 2);
  check('sorcerer 5 aberrant bloodline: enlarge person (3rd) and see invisibility (5th), not tongues (7th)',
    FS.pathFreeSpells(spells2, { classId: 'sorcerer', classLevel: 5, label: 'Aberrant bloodline',
      list: [{ level: 3, name: 'enlarge person' }, { level: 5, name: 'see invisibility' }, { level: 7, name: 'tongues' }] }).map(f => `${f.spell.name}:${f.level}`).join(', '),
    'Enlarge Person:1, See Invisibility:2');
  // Spells a spell's text names (spell-links.js): several-word names anywhere, one-word names after like/as or before
  // "spell", never the spell itself, and not rules terms like "spell resistance".
  const { spellRefs } = await import('./spell-links.js');
  const refNames = (text, self = '') => spellRefs(text, spells2, self).map(r => text.slice(r.start, r.end)).join(', ');
  check('spell links: cure light wounds, lesser restoration, "like haste"; not "light" or spell resistance',
    refNames('This spell functions like haste and cure light wounds; see lesser restoration. In bright light, spell resistance applies.'),
    'haste, cure light wounds, lesser restoration');
  check('spell links: never the spell itself', refNames('Like other cure spells, mass cure light wounds deals damage', 'cure-light-wounds-mass'), '');
  check('witch patron spell "cat\'s grace (mass)" is Cat\'s Grace, Mass', FS.spellByName(spells2, "cat's grace (mass)")?.name, "Cat's Grace, Mass");
  const fireball = spells2.find(s => s.name === 'Fireball');
  check('SR check: caster level 5', srCheck(fireball, spellContext({ cls: cls('wizard'), effectiveLevel: 5, stats: wizard, size: 'Medium' })).bonus, 5);
  check('SR check with Spell Penetration', srCheck(fireball, spellContext({ cls: cls('wizard'), effectiveLevel: 5, stats: wizard, size: 'Medium',
                                                                          haveFeats: ['Spell Penetration'] })).bonus, 7);
  check('no SR check for a spell without spell resistance', srCheck(spells2.find(s => s.name === 'Mage Armor'),
        spellContext({ cls: cls('wizard'), effectiveLevel: 5, stats: wizard, size: 'Medium' })), null);
}

{
  // Traits
  const allTraits = await fetch('data/traits.json').then(r => r.json());
  const trait = name => allTraits.find(t => t.name === name);
  check('two trait slots, three with Extra Campaign Trait', `${traitSlotCount({})} ${traitSlotCount({ extraTrait: true })}`, '2 3');
  const fx = traitEffects([trait('Reactionary'), trait('Resilient'), trait('Suspicious')]);
  check('Reactionary +2 initiative, Resilient +1 Fort, Suspicious +1 Sense Motive (class skill)',
        `${fx.initiative} ${fx.saves.fort} ${fx.skills['Sense Motive']} ${fx.classSkills.has('Sense Motive')}`, '2 1 1 true');
  const flawSlots = featSlots({ race: race('dwarf'), cls: cls('wizard'), level: 1, flaws: [{ name: 'Feeble' }, { name: '' }, { name: 'Third' }] });
  check('a named flaw gives a bonus feat slot (at most two; empty ones don\'t count)', flawSlots.map(s => s.id).join(' '), 'flaw-1 L1');
  check('trait bonuses don\'t stack: highest counts', traitEffects([trait('Resilient'), trait('Resilient')]).saves.fort, 1);
  const withTrait = skillTotal({ name: 'Sense Motive', ranks: 1, scores: scores(10, 10, 10, 10, 10, 10), isClassSkill: true,
                                 traitBonuses: fx.skills });
  check('Sense Motive: 1 rank + 3 class + 1 trait', withTrait.total, 5);
  // Traits that change starting gold (traitStartingGold): Rich Parents raises it to 900 gp, Lesser Noble adds 100 gp,
  // Dusk Agent doubles it; and a Knowledge skill's bracket doesn't stop its bonus being read (Lesser Noble).
  const { traitStartingGold } = await import('./equipment.js');
  check('Rich Parents: a fighter starts with 900 gp', traitStartingGold(175, [trait('Rich Parents')]).gp, 900);
  check('Lesser Noble: +100 gp; +1 Diplomacy and Knowledge (nobility)', `${traitStartingGold(175, [trait('Lesser Noble')]).gp} ${trait('Lesser Noble').effects.skills['Knowledge (nobility)']}`, '275 1');
  check('Dusk Agent and Lesser Noble: double, then +100', traitStartingGold(70, [trait('Lesser Noble'), trait('Dusk Agent')]).gp, 240);
  check('Rich Parents and Lesser Noble: 900 gp, then +100', traitStartingGold(175, [trait('Lesser Noble'), trait('Rich Parents')]).gp, 1000);
  check('no gold trait: unchanged', traitStartingGold(175, [trait('Reactionary')]).gp, 175);
  check('gear worth 150 gp is not gold (Employee)', trait('Employee').effects?.gold, undefined);
  // Trait combat bonuses (traitCombat): switches, counted while on; two trait bonuses to one thing don't stack.
  const { traitCombat } = await import('./traits.js');
  const { effectTotals } = await import('./effects.js');
  const gs = traitCombat([trait('Giant Slayer')]);
  check('Giant Slayer: +1 attack and damage, off until switched on', `${gs.length} ${gs[0].effect.target} ${gs[0].effect.more[0].target} ${gs[0].on}`, '1 attack damage false');
  const on = traitCombat([trait('Giant Slayer'), trait('Crusader')], ['giant-slayer:0', 'crusader:0']);
  const tfx = effectTotals([], on.filter(s => s.on).map(s => s.effect));
  check('Giant Slayer and Crusader on: attack +1 (trait bonuses don\'t stack), damage +1', `${tfx.attack} ${tfx.damage}`, '1 1');
  check('Stable: +1 CMB, not AC (Acrobatics isn\'t AC)', trait('Stable').effects.combat[0].bonuses.map(x => x.target).join(), 'cmb');
  check('Defender of the Society: +1 AC when in medium or heavy armor', trait('Defender of the Society').effects.combat[0].bonuses[0].target, 'ac');
  // Weapon traits (traitWeaponRows): counted on that weapon's row, not a switch.
  const { traitWeaponRows } = await import('./traits.js');
  const { weaponAttack: wa } = await import('./weapons.js');
  const rr = [trait('River Rat')];
  check('River Rat: no switch; +1 damage with a dagger, nothing with a longsword',
        `${traitCombat(rr).length} ${JSON.stringify(traitWeaponRows(rr, { id: 'dagger', name: 'Dagger' }))} ${traitWeaponRows(rr, { id: 'longsword', name: 'Longsword' }).length}`,
        '0 [{"label":"Trait: River Rat","value":1,"on":"damage"}] 0');
  check('Dwarven Weapon Trained: a dwarven waraxe', traitWeaponRows([trait('Dwarven Weapon Trained')], { id: 'dwarven-waraxe', name: 'Dwarven waraxe' }).length, 1);
  check('Superior Clutch: only a weapon made for a larger creature', [traitWeaponRows([trait('Superior Clutch')], { id: 'longsword' }, { size: 'Large' }, 'Medium').length,
        traitWeaponRows([trait('Superior Clutch')], { id: 'longsword' }, {}, 'Medium').length].join(), '1,0');
  check('Ancestral Weapon: +1 attack, not damage, with a cold iron weapon', JSON.stringify(traitWeaponRows([trait('Ancestral Weapon')], { id: 'longsword' }, { material: 'cold-iron' }).map(r => [r.on, r.value])), '[["attack",1]]');
  check('a trait switch already on: the weapon trait adds only what is more', traitWeaponRows(rr, { id: 'dagger' }, {}, 'Medium', { damage: 1 }).length, 0);
  // Traits with a weapon choice (state.traitPicks): Monk Weapon Skill's +1 damage with the chosen monk weapon only;
  // Heirloom Weapon's chosen benefit with its weapon.
  const { heirloomFor, pickableWeapon } = await import('./traits.js');
  const mws = [trait('Monk Weapon Skill')];
  check('Monk Weapon Skill: no switch; +1 damage with the chosen kama, not a sai or with nothing chosen',
        `${traitCombat(mws).length} ${traitWeaponRows(mws, { id: 'kama' }, {}, 'Medium', {}, { 'monk-weapon-skill': { weapon: 'kama' } }).map(r => r.value).join()} ${traitWeaponRows(mws, { id: 'sai' }, {}, 'Medium', {}, { 'monk-weapon-skill': { weapon: 'kama' } }).length} ${traitWeaponRows(mws, { id: 'kama' }).length}`,
        '0 1 0 0');
  check('a monk weapon, not unarmed strike; heirloom: simple or martial only', [pickableWeapon('monk', { id: 'kama', special: ['monk', 'trip'] }),
        pickableWeapon('monk', { id: 'unarmed-strike', special: ['monk'] }), pickableWeapon('simple-martial', { proficiency: 'exotic' })].join(), 'true,false,false');
  const hw = [trait('Heirloom Weapon')];
  check('Heirloom Weapon (proficiency): proficient with that weapon only',
        `${heirloomFor(hw, { 'heirloom-weapon': { weapon: 'longsword', benefit: 'proficiency' } }, 'longsword').proficient} ${heirloomFor(hw, { 'heirloom-weapon': { weapon: 'longsword', benefit: 'proficiency' } }, 'dagger').proficient}`, 'true false');
  check('Heirloom Weapon (trip): +2 on trip with it', JSON.stringify(heirloomFor(hw, { 'heirloom-weapon': { weapon: 'longsword', benefit: 'maneuver', maneuver: 'trip' } }, 'longsword').maneuver),
        '{"name":"trip","bonus":2}');
  check('Heirloom Weapon (attacks of opportunity): +1 with it, nothing with another weapon',
        [heirloomFor(hw, { 'heirloom-weapon': { weapon: 'longsword', benefit: 'aoo' } }, 'longsword').aoo, heirloomFor(hw, { 'heirloom-weapon': { weapon: 'longsword', benefit: 'aoo' } }, 'dagger').aoo].join(), '1,0');
  const dag = wa({ weapon: { id: 'dagger', name: 'Dagger', group: 'light', damage: { m: '1d4' } }, bab: [1], mod: { str: 2, dex: 0 },
                   training: [{ label: 'Trait: Ancestral Weapon', value: 1, on: 'attack' }] });
  check('an attack-only row: +1 to hit, nothing on damage', `${dag.attacks[0]} ${dag.damage}`, '4 1d4+2');
}

{
  // Items under the Race picker, each with an explanation
  const dwarf = raceTerms(race('dwarf'));
  check('dwarf items start with size, type, speed', dwarf.slice(0, 3).map(i => i.label).join(' | '), 'Medium | Humanoid | Speed 20 ft.');
  check('size explains the rule', /no size bonuses/.test(dwarf[0].text.join(' ')), true);
  check('speed uses the race\'s own trait', dwarf[2].title, 'Slow and Steady');
  check('languages come last', dwarf.at(-1).label, 'Languages');
  check('every trait is listed once', dwarf.length, race('dwarf').traits.length - 1 + 2);
  check('every item of every race has text', races.every(r => raceTerms(r).every(i => i.label && i.text.length && i.text.every(Boolean))), true);
  check('native outsider explained', raceTerms(race('aasimar'))[1].text.join(' ').includes('native'), true);
}

{
  // Hero points (Action Points house rule, Advanced Player's Guide)
  const fortune = ["Hero's Fortune"];
  check('hero points start at 1 whatever the level', heroPointsAfter(null, { levelsGained: 5 }), 1);
  check('each level gained adds 1', heroPointsAfter(1, { levelsGained: 1 }), 2);
  check('at most 3; extra points are lost', heroPointsAfter(2, { levelsGained: 4 }), 3);
  check('losing levels takes none away', heroPointsAfter(2, { levelsGained: -3 }), 2);
  check("Hero's Fortune: +1 when taken and at most 5", `${heroPointsAfter(3, { gotFortune: true, haveFeats: fortune })} ${heroPointMax(fortune)}`, '4 5');
  check('Blood of Heroes: 2 per level', heroPointsAfter(1, { levelsGained: 1, haveFeats: [...fortune, 'Blood of Heroes'] }), 3);
  check('the count stays between 0 and the maximum', `${clampHeroPoints(-1, [])} ${clampHeroPoints(9, [])}`, '0 3');
  check('a reroll costs 1', spendHeroPoint(2, 'reroll').points, 1);
  check('cheating death costs 2', spendHeroPoint(2, 'cheat-death').points, 0);
  check('cheating death needs 2 points', spendHeroPoint(1, 'cheat-death').spent, 0);
  check('Luck of Heroes keeps the point on 16+ for a reroll', spendHeroPoint(2, 'reroll', { haveFeats: ['Luck of Heroes'], d20: 16 }).points, 2);
  check('Luck of Heroes: 15 spends it', spendHeroPoint(2, 'reroll', { haveFeats: ['Luck of Heroes'], d20: 15 }).points, 1);
  check('Luck of Heroes does not help an extra action', spendHeroPoint(2, 'extra-action', { haveFeats: ['Luck of Heroes'], d20: 20 }).points, 1);
  const anti = featSlots({ race: race('dwarf'), cls: cls('wizard'), level: 1, antihero: true });
  check('an antihero gets a bonus feat at 1st level', anti.map(s => s.id).join(' '), 'antihero L1');
}

{
  // Alternate racial traits and favored class options
  const dwarf = race('dwarf'), human = race('human'), halfling = race('halfling');
  const alt = (r, name) => r.alternate_traits.find(a => a.name === name);
  check('Ancient Enmity replaces Hatred', replacedTraits(dwarf, alt(dwarf, 'Ancient Enmity')).join(), 'Hatred');
  check('Gift of Tongues replaces two gnome traits', replacedTraits(race('gnome'), alt(race('gnome'), 'Gift of Tongues')).join(), 'Defensive Training,Hatred');
  const enmity = raceWithAlternates(dwarf, ['Ancient Enmity']);
  check('the alternate takes the replaced trait\'s place', `${enmity.traits.some(t => t.name === 'Hatred')} ${enmity.traits.some(t => t.name === 'Ancient Enmity')}`, 'false true');
  check('no alternates: the same race', raceWithAlternates(dwarf, []), dwarf);
  check('unknown alternates are ignored', raceWithAlternates(dwarf, ['Nope']), dwarf);
  check('two alternates replacing the same trait conflict', alternateConflict(dwarf, alt(dwarf, 'Deep Warrior'), ['Ancient Enmity']), '');
  const second = dwarf.alternate_traits.find(a => a.name !== 'Ancient Enmity' && replacedTraits(dwarf, a).includes('Hatred'));
  check('another alternate replacing Hatred is blocked', !!(second && alternateConflict(dwarf, second, ['Ancient Enmity'])), true);
  const focused = raceWithAlternates(human, ['Focused Study']);
  check('Focused Study removes the human bonus feat slot', featSlots({ race: focused, cls: cls('fighter'), level: 1 }).some(s => s.id === 'race'), false);
  const fleet = raceWithAlternates(halfling, ['Fleet of Foot']);
  check('Fleet of Foot: base speed 30', fleet.base_speed, 30);
  const dual = raceWithAlternates(human, ['Dual Talent']);
  check('Dual Talent replaces the +2, bonus feat and Skilled', replacedTraits(human, alt(human, 'Dual Talent')).length, 3);
  const dualAdj = racialAdjustments(dual, ['str', 'con']);
  check('Dual Talent: +2 to two abilities', `${dualAdj.str} ${dualAdj.con} ${dualAdj.dex}`, '2 2 0');
  check('Dual Talent: the same ability twice counts once', racialAdjustments(dual, ['str', 'str']).str, 2);
  check('human without Dual Talent: one +2', racialAdjustments(human, 'str').str, 2);
  const leshy = race('vine-leshy');
  const agile = racialAdjustments(raceWithAlternates(leshy, ['Agile']), 'str');
  check('vine leshy Agile: +2 Dex instead of +2 Con', `${agile.con} ${agile.dex}`, '0 2');
  const lashunta = race('lashunta-male');
  check('a race type is never replaced (Lashunta)', replacedTraits(lashunta, alt(lashunta, 'Insidious Telepathy')).join(), 'Lashunta Magic');
  check('"+2 Natural Armor" is matched by "natural armor"', replacedTraits(race('ghoran'), alt(race('ghoran'), 'Natural Camouflage')).join(), '+2 Natural Armor');
  check('human fighter option', favoredOption(human, cls('fighter'))?.class, 'Fighter');
  check('unchained rogue uses the rogue option', favoredOption(human, cls('rogue-unchained'))?.class, 'Rogue');
  check('option total: 5 × +1/4 = +1 1/4', favoredOptionTotal({ text: 'Add +1/4 to the natural armor bonus.' }, 5), '+1 1/4');
  check('option total: 4 × 1/6 = +2/3', favoredOptionTotal({ text: 'Gain 1/6 of a new rage power.' }, 4), '+2/3');
  check('option total: 3 × +1 = +3', favoredOptionTotal({ text: 'Add +1 to the total number of rage rounds per day.' }, 3), '+3');
  check('option total: percent kept', favoredOptionTotal({ text: 'Reduce arcane spell failure chance by +1%. Once the total reaches 10%, ...' }, 5), '+5%');
  const f = cls('fighter'), w = cls('wizard');
  const picks = favoredChoices(human, [f, w, f, f], 'fighter', ['skill', 'skill', 'option', undefined]);
  check('favored choices: only favored class levels, missing = hp', picks.join(), 'skill,,option,hp');
  const base = { race: human, classLevels: [f, w, f, f], favoredClassId: 'fighter', baseScores: scores(10, 10, 10, 10, 10, 10), flexibleChoice: 'str' };
  check('favored picks: 1 HP level', characterStats({ ...base, favoredPicks: picks }).hp - characterStats(base).hp, 1);
  check('favored picks: 1 skill rank level', skillRanksAvailable({ ...base, favoredPicks: picks }) - skillRanksAvailable(base), 1);
}

{
  // Archetypes
  const archetypes = await fetch('data/archetypes.json').then(r => r.json());
  const arch = id => archetypes.find(a => a.id === id);
  const fighter = cls('fighter');
  const thf = arch('fighter-two-handed-fighter');
  check('Two-Handed Fighter replaces every bravery step and armor training 1-4',
        replacedEntries(fighter, thf).map(e => e.level).join(), '2,3,6,7,10,11,14,15,18,19');
  check('Two-Handed Fighter and Armor Master clash over bravery', /bravery/.test(archetypeConflict(fighter, arch('fighter-armor-master'), [thf])), true);
  check('Two-Handed Fighter and Crossbowman ... are fine together or clash for a reason', typeof archetypeConflict(fighter, arch('fighter-crossbowman'), [thf]), 'string');
  const changed = classWithArchetypes(fighter, [thf]);
  check('replaced entries leave the class table', changed.progression[1].special.some(s => /bravery/i.test(s)), false);
  check('the archetype feature is listed at its level', changed.progression[2].archetype_features.map(f => f.name).join(), 'Overhand Chop');
  check('fighter bonus feats stay', featSlots({ race: race('human'), classLevels: [changed, changed], cls: changed }).filter(s => s.kind === 'class').length, 2);
  check('no archetypes: the same class', classWithArchetypes(fighter, []), fighter);
  const zen = classWithArchetypes(cls('monk'), [arch('monk-zen-archer')]);
  check('Zen Archer keeps the monk bonus feat entries (it changes the list)', zen.progression[0].special.some(s => /bonus feat/i.test(s)), true);
  check('Zen Archer loses stunning fist', zen.progression[0].special.some(s => /stunning fist/i.test(s)), false);
  const cad = classWithArchetypes(fighter, [arch('fighter-cad')]);
  check('Cad: Bluff becomes a class skill, Climb stops being one',
        `${classSkillTest(cad)('Bluff')} ${classSkillTest(cad)('Climb')}`, 'true false');
  check('Cad: no heavy armor proficiency', proficiencyFeats(cad).includes('Armor Proficiency, Heavy'), false);
  check('Cad: still light armor', proficiencyFeats(cad).includes('Armor Proficiency, Light'), true);
  check('Urban Barbarian: Diplomacy in, Survival out',
        `${classSkillTest(classWithArchetypes(cls('barbarian'), [arch('barbarian-urban-barbarian')]))('Diplomacy')} ${classSkillTest(classWithArchetypes(cls('barbarian'), [arch('barbarian-urban-barbarian')]))('Survival')}`, 'true false');
  check('proficiency text: tower shields removed', /except tower shields/.test(changedProficiency('all armor (heavy, light, and medium) and shields (including tower shields)', { remove: ['tower shields'] })), true);
  check('Rogue Talents (extra choices) is listed where rogue talents start', featureLevel(cls('rogue'), arch('rogue-scout').features.find(f => f.name === 'Rogue Talents')), 2);
  check('Hedge Witch Major Hexes (extra choices) is listed where major hexes start', featureLevel(cls('witch'), arch('witch-hedge-witch').features.find(f => f.name === 'Major Hexes')), 10);
  check('every archetype belongs to a known class', archetypes.every(a => classes.some(c => c.id === a.class)), true);
  const ur = cls('rogue-unchained');
  check('the unchained rogue is offered rogue archetypes', archetypesFor('rogue-unchained', archetypes).some(a => a.class === 'rogue'), true);
  check('a rogue archetype replacing trap sense fits the unchained rogue (danger sense)', unchainedGaps(cls('rogue'), ur, arch('rogue-scout')).length, 0);
  check('...and replaces danger sense there, every step', replacedEntries(ur, { features: [{ name: 'x', replaces: ['trap sense'] }] }).map(e => e.name).join(), 'Danger Sense,Danger sense +2,Danger sense +3,Danger sense +4,Danger sense +5,Danger sense +6');
  const um = cls('monk-unchained'), monk = cls('monk');
  const zenFit = unchainedFit(monk, um, arch('monk-zen-archer'));
  check('Zen Archer on the unchained monk: allowed, trading ki powers for the abilities it lacks', `${zenFit.why === ''} ${zenFit.kiPowers > 0}`, 'true true');
  const trades = kiPowerTrades(monk, um, [arch('monk-zen-archer')]).trades;
  check('each traded ability takes a different ki power, gained at or after its level',
        trades.every((t, i) => t.level >= 4 && trades.findIndex(x => x.level === t.level) === i), true);
  const qing = arch('monk-qinggong-monk'), asp = arch('monk-black-asp');
  const both = kiPowerTrades(monk, um, [qing, asp]);
  check('two archetypes needing more than the 9 ki powers: some abilities are short', both.short.length > 0 || both.trades.length <= 9, true);
  check('the traded ki powers show as replaced in the class table',
        classWithArchetypes(um, [arch('monk-zen-archer')], trades).progression.some(r => (r.replaced || []).some(x => /ki power/.test(x))), true);
  check('feature text: "bravery +1" finds Bravery', /Will saves against fear/.test(featureDescription(cls('fighter'), 'bravery +1')), true);
  check('off-table features: the fighter’s Weapon and Armor Proficiency', offTableFeatures(cls('fighter')).some(f => /proficiency/i.test(f.name)), true);
  check('off-table features: the ranger’s favored enemy is on the table ("1st favored enemy")', offTableFeatures(cls('ranger')).some(f => /favored enemy/i.test(f.name)), false);
  check('off-table features: none of them is on the level table', offTableFeatures(cls('fighter')).some(f => /^bravery$/i.test(f.name)), false);
  check('off-table features: a feature an archetype replaced (kensai: knowledge pool) stays on the table',
        offTableFeatures(classWithArchetypes(cls('magus'), [arch('magus-kensai')])).some(f => /knowledge pool|spell recall/i.test(f.name)), false);
  check('feature text: a bard performance inside Bardic Performance', /counter magic effects/.test(featureDescription(cls('bard'), 'countersong')), true);
  check('feature text: "Summon monster II" finds Summon Monster I', /summon monster I/.test(featureDescription(cls('summoner'), 'Summon monster II')), true);
  check('ordinal', `${ordinal(1)} ${ordinal(2)} ${ordinal(3)} ${ordinal(11)} ${ordinal(12)} ${ordinal(22)}`, '1st 2nd 3rd 11th 12th 22nd');
  check('the unchained barbarian is offered barbarian archetypes, not rogue ones',
        archetypesFor('barbarian-unchained', archetypes).every(a => ['barbarian', 'barbarian-unchained'].includes(a.class)), true);
}

{
  // Magic item creation (Core Rulebook)
  const p1 = magicArmsPrice({ kind: 'weapon', enh: 1, abilities: [{ bonus: 1 }], abilityCls: [10] });
  check('+1 flaming weapon: +2 in all, 8,000 gp magic, caster level 10', `${p1.effective} ${p1.base} ${p1.casterLevel}`, '2 8000 10');
  check('armor bonuses cost half as much: +3 armor 9,000 gp', magicArmsPrice({ kind: 'armor', enh: 3 }).base, 9000);
  check('abilities need +1 enhancement first', magicArmsPrice({ kind: 'weapon', enh: 0, abilities: [{ bonus: 1 }] }).errors.length, 1);
  check('at most +10 in all', magicArmsPrice({ kind: 'weapon', enh: 5, abilities: [{ bonus: 5 }, { bonus: 1 }] }).errors.length, 1);
  check('+3 enhancement needs caster level 9', magicArmsPrice({ kind: 'weapon', enh: 3 }).casterLevel, 9);
  check('flat-priced abilities add their gp', magicArmsPrice({ kind: 'armor', enh: 1, abilities: [{ gp: 3750 }] }).base, 4750);
  check('potion: 50 × spell level × caster level', spellItemPrice('potion', 1, 1).base, 50);
  check('0-level spell counts as 1/2', spellItemPrice('scroll', 0, 1).base, 12.5);
  check('wand: 750 × 2 × 3', spellItemPrice('wand', 2, 3).base, 4500);
  check('potions hold 3rd-level spells at most', spellItemPrice('potion', 4, 7).errors.length, 1);
  check('cost: half the base price + masterwork item in full', craftCost(8000, 315), 4315);
  check('time: 1 day per 1,000 gp', craftTime(8000, 'item').days, 8);
  check('time: potions of 250 gp or less take 2 hours', craftTime(50, 'potion').hours, 2);
  check('time: rushing halves it', craftTime(8000, 'item', true).hours, 32);
  check('DC: 5 + CL + 5 per unmet requirement + 5 rushed', craftDC(10, 1, true), 25);
  check('fortification comes in light/moderate/heavy', abilityOptions({ id: 'fortification', price: 'varies' }).map(o => o.bonus).join(), '1,3,5');
  check('spell resistance versions', abilityOptions({ id: 'x', price: '+2 bonus (SR 13), +3 bonus (SR 15)' }).length, 2);
  check('a flat ability price', abilityOptions({ id: 'x', price: '+3,750 gp' })[0].gp, 3750);
  const reqs = parseRequirements('Craft Magic Arms and Armor and flame blade, flame strike, or fireball', ['Craft Magic Arms and Armor'],
                                 new Map([['flame blade', 'fb'], ['flame strike', 'fs'], ['fireball', 'fire']]));
  check('requirements: the feat, then any one of three spells', reqs.map(r => r.type + (r.options ? r.options.length : '')).join(), 'feat,spells3');
  const status = checkCraftRequirements(reqs, { haveFeats: [], canCast: id => id === 'fire', casterLevel: 5, skillRanks: () => 0 });
  check('requirements checked: feat missing, one spell castable', status.map(r => r.status).join(), 'unmet,met');
  check('listed cost line per version', listedCost({ construction: { cost: '500 gp (+1), 2,000 gp (+2)' } }, '+2', 4000), 2000);
  check('no cost line: half the price', listedCost({ construction: {} }, null, 1000), 500);
  check('crafted weapon: magic at half, masterwork in full', weaponCost({ price_gp: 15 }, { enh: 1, abilities: [{ bonus: 1 }], crafted: true }), 4315);
  check('bought weapon: full price', weaponCost({ price_gp: 15 }, { enh: 1, abilities: [{ bonus: 1 }] }), 8315);
  check('magic part of a mundane item is 0', magicPart(0, [], 2000), 0);
  const fx = abilityDamage([{ id: 'flaming-burst', name: 'Flaming Burst' }, { id: 'keen', name: 'Keen' }, { id: 'holy', name: 'Holy' }]);
  check('flaming burst: +1d6 fire every hit, 1d10 fire burst; keen; holy only vs evil',
        `${fx.hit.map(x => x.dice + x.type).join()} ${fx.burst.map(x => x.dice).join()} ${fx.keen} ${fx.vs.map(v => v.vs).join()}`, '1d6fire 1d10 true evil foes');
  check('damage text with extras', damageWithExtras('1d8+3', fx), '1d8+3 plus 1d6 fire');
  const seq = [20, 20, 3, 4, 5, 6, 7, 8, 9, 10];  // attack 20, confirm 20, then damage dice
  let k = 0;
  const fixed = () => seq[k++ % seq.length];
  const r = rollSpec({ title: 't', groups: [{ attacks: [5], damage: '1d8', threat: 19, mult: 3, extra: fx.hit, burst: fx.burst }] }, fixed);
  check('a critical with a burst weapon rolls the burst dice (x3: two d10s)', /fire burst 1d10 \(\d+\) \+ 1d10/.test(r.lines.join(' ')), true);
  check('...and the extra 1d6 fire once, not multiplied', (r.lines.join(' ').match(/fire 1d6/g) || []).length, 2);
}

{
  // Armor proficiency read from class text (druid "light and medium armor"; bard's spell-failure sentence isn't proficiency)
  const armorOf = id => proficiencyFeats(cls(id)).filter(f => /Armor Proficiency/.test(f)).map(f => f.split(', ')[1][0]).join('');
  check('druid: light and medium armor', armorOf('druid'), 'LM');
  check('bard: light armor only', armorOf('bard'), 'L');
  check('paladin: all armor', armorOf('paladin'), 'LMH');
  check('magus: light armor only', armorOf('magus'), 'L');
  check('investigator: light armors', armorOf('investigator'), 'L');
  check('monk: none', armorOf('monk'), '');
  const byId = armorById;
  check('druid in chainmail: warned', druidMetalWarnings({ armor: byId('chainmail') }, ['druid']).length, 1);
  check('druid in hide with a wooden shield: fine', druidMetalWarnings({ armor: byId('hide'), shield: byId('light-wooden-shield') }, ['druid']).length, 0);
  check('fighter in chainmail: no druid warning', druidMetalWarnings({ armor: byId('chainmail') }, ['fighter']).length, 0);
}

// Domains: who chooses which, subdomain conflicts, and what a subdomain gives.
{
  const all = await fetch('data/domains.json').then(r => r.json());
  const byId = new Map(all.map(d => [d.id, d]));
  const ids = cid => domainChoices(cid, all).map(d => d.id);
  check('druid may take Animal', ids('druid').includes('animal'), true);
  check('druid may not take War', ids('druid').includes('war'), false);
  check('druid may take a druid domain (Wolf)', ids('druid').includes('druid-wolf'), true);
  check('druid may take the Feather subdomain (Animal)', ids('druid').includes('subdomain-feather'), true);
  check('cleric may not take druid domains', ids('cleric').includes('druid-wolf'), false);
  check('inquisitor may take an inquisition', ids('inquisitor').some(id => id.startsWith('inquisition-')), true);
  check('wizard: no domains', ids('wizard').length, 0);
  check('Feather with Animal: conflict', domainConflict(byId.get('subdomain-feather'), [byId.get('animal')]) !== '', true);
  check('Feather with War: fine', domainConflict(byId.get('subdomain-feather'), [byId.get('war')]), '');
  const g = domainGrants(byId.get('subdomain-feather'), byId);
  check('Feather keeps nine domain spells', Object.keys(g.spells).length, 9);
  check('Feather replaces one Animal power', g.powers.length, byId.get('animal').powers.length);
  check('Wolf has Improved Trip and Pack Tactics', byId.get('druid-wolf').powers.map(p => p.name).join(', '), 'Improved Trip, Pack Tactics');
}

// Special materials for armor (Core Rulebook / Ultimate Equipment).
{
  const a = id => armorById(id);
  const mc = withMaterial(a('chain-shirt'), 'mithral');
  check('mithral chain shirt: max Dex +6', mc.max_dex, 6);
  check('mithral chain shirt: check penalty 0', mc.check_penalty, 0);
  check('mithral chain shirt: spell failure 10%', mc.spell_failure, 10);
  check('mithral chain shirt: 12.5 lbs.', mc.weight_lbs, 12.5);
  check('mithral chain shirt: 1,100 gp (masterwork included)', armorCost(mc, 0, false), 1100);
  check('+1 mithral chain shirt: 2,100 gp', armorCost(mc, 1, false), 2100);
  const fp = withMaterial(a('full-plate'), 'mithral');
  check('mithral full plate: check penalty -3', fp.check_penalty, -3);
  check('mithral full plate: counts as medium', fp.move_category, 'medium');
  check('mithral full plate: still needs heavy proficiency', fp.category, 'heavy');
  check('mithral full plate: 10,500 gp', fp.price_gp, 10500);
  check('mithral breastplate: not slowed', armorEffects({ armor: withMaterial(a('breastplate'), 'mithral') }).slows, false);
  check('mithral full plate: still slowed', armorEffects({ armor: fp }).slows, true);
  check('mithral armor: the masterwork -1 is not added twice', armorEffects({ armor: fp, armorEnh: 2 }).checkPenalty, -3);
  check('adamantine breastplate: DR 2', armorEffects({ armor: withMaterial(a('breastplate'), 'adamantine') }).dr, 2);
  check('adamantine breastplate: check penalty -3', withMaterial(a('breastplate'), 'adamantine').check_penalty, -3);
  const dw = withMaterial(a('heavy-wooden-shield'), 'darkwood');
  check('darkwood heavy shield: check penalty 0', dw.check_penalty, 0);
  check('darkwood heavy shield: 257 gp (7 + 150 + 10 per lb.)', dw.price_gp, 257);
  check('dragonhide breastplate: 700 gp', withMaterial(a('breastplate'), 'dragonhide').price_gp, 700);
  check('dragonhide breastplate: a druid may wear it', druidMetalWarnings({ armor: withMaterial(a('breastplate'), 'dragonhide') }, ['druid']).length, 0);
  check('mithral chain shirt: still metal for a druid', druidMetalWarnings({ armor: mc }, ['druid']).length, 1);
  check('darkleaf leather: spell failure 5%', withMaterial(a('leather'), 'darkleaf-cloth').spell_failure, 5);
  check('gold breastplate: armor +4, penalty -6', [withMaterial(a('breastplate'), 'gold').bonus, withMaterial(a('breastplate'), 'gold').check_penalty].join(), '4,-6');
  check('no mithral leather', materialsFor(a('leather')).some(m => m.id === 'mithral'), false);
  check('leather can be eel hide', materialsFor(a('leather')).some(m => m.id === 'eel-hide'), true);
  check('a material that does not fit is ignored', withMaterial(a('leather'), 'mithral'), a('leather'));
  check('bard in a mithral breastplate: no spell failure', spellFailureByClass(armorEffects({ armor: withMaterial(a('breastplate'), 'mithral') }), [{ cls: { id: 'bard' }, level: 1 }])[0].chance, 0);
}

// Active effects: stacking and what they change.
{
  check('same type: highest counts (bless + heroism morale)', effectTotals([{ id: 'bless' }, { id: 'heroism' }]).attack, 2);
  check('different types add (heroism morale + prayer luck + haste)', effectTotals([{ id: 'heroism' }, { id: 'prayer' }, { id: 'haste' }]).attack, 4);
  check('haste speed: 30 ft. to 60; 20 ft. (heavy armor) only to 40; with longstrider still +30; fly 50 to 80, but longstrider not on fly',
    [speedWithEffects(30, [{ id: 'haste' }]), speedWithEffects(20, [{ id: 'haste' }]), speedWithEffects(30, [{ id: 'haste' }, { id: 'longstrider' }]),
     speedWithEffects(50, [{ id: 'haste' }], [], false), speedWithEffects(50, [{ id: 'longstrider' }], [], false)].join(), '60,40,60,80,50');
  check('haste, fervor’s extra attack (choice 3) or a speed weapon give one more attack; switched off or fervor’s +2, none',
    [hasteAttack([{ id: 'haste' }]), hasteAttack([{ id: 'blessing-of-fervor', cl: 3 }]), hasteAttack([], [{ id: 'speed' }]),
     hasteAttack([{ id: 'haste', on: false }]), hasteAttack([{ id: 'blessing-of-fervor', cl: 1 }])].join('|'), 'Haste|Blessing of fervor|Speed weapon||');
  check('dodge bonuses stack', stackTotal([{ type: 'dodge', value: 1 }, { type: 'dodge', value: 1 }]), 2);
  check('penalties all count', stackTotal([{ type: 'morale', value: 2 }, { type: 'untyped', value: -2 }, { type: 'untyped', value: -1 }]), -1);
  check('all saves reach each save', effectTotals([{ id: 'resistance' }]).will, 1);
  check('resistance on all saves and on one: highest', effectTotals([{ id: 'resistance' }], [{ name: 'cloak', target: 'fort', type: 'resistance', value: 2 }]).fort, 2);
  check('custom effect switched off is ignored', effectTotals([], [{ target: 'attack', type: 'luck', value: 2, on: false }]).attack, 0);
  check('shield of faith CL 12: +4', effectTotals([{ id: 'shield-of-faith', cl: 12 }]).ac.deflection, 4);
  check('barkskin CL 12: +5', effectTotals([{ id: 'barkskin', cl: 12 }]).ac['natural armor enhancement'], 5);
  check('inspire courage, bard 5: +2', effectTotals([{ id: 'inspire-courage', cl: 5 }]).damage, 2);
  check('enlarge person: one size up', shiftSize('Medium', effectTotals([{ id: 'enlarge-person' }]).size), 'Large');
  const ac = acWithEffects({ armor: 4, natural: 0, dex: 2 }, { armor: 4, deflection: 2, 'natural armor enhancement': 2, dodge: 1 });
  check('mage armor with a chain shirt: armor counts once', ac.ac, 10 + 4 + 2 + 2 + 2 + 1);
  check('touch leaves out armor and natural armor', ac.touch, 10 + 2 + 2 + 1);
  check('flat-footed leaves out Dex and dodge', ac.flatFooted, 10 + 4 + 2 + 2);
  const fighter = classes.find(c => c.id === 'fighter');
  const human = races.find(r => r.id === 'human');
  const base = { str: 14, dex: 12, con: 12, int: 10, wis: 10, cha: 10 };
  const plain = characterStats({ race: human, cls: fighter, level: 1, baseScores: base, flexibleChoice: 'str' });
  const buffed = characterStats({ race: human, cls: fighter, level: 1, baseScores: base, flexibleChoice: 'str',
    effects: effectTotals([{ id: 'bulls-strength' }, { id: 'bears-endurance' }]) });
  check("bull's strength: Str +4", buffed.scores.str - plain.scores.str, 4);
  check("bear's endurance: +2 hp at 1st level", buffed.hp - plain.hp, 2);
  check("bear's endurance: Fort +2", buffed.fort - plain.fort, 2);
  const large = characterStats({ race: human, cls: fighter, level: 1, baseScores: base, flexibleChoice: 'str', size: 'Large' });
  check('Large: -1 AC', large.ac - plain.ac, -1);
}

// Animal companions (Core Rulebook table and animals).
{
  const comp = await fetch('data/companions.json').then(r => r.json());
  const animal = id => comp.animals.find(a => a.id === id);
  const cls = id => classes.find(c => c.id === id);
  check('druid 5: companion level 5', companionLevel([{ cls: cls('druid'), level: 5 }]).level, 5);
  check('druid with a domain instead: none', companionLevel([{ cls: cls('druid'), level: 5 }], { natureBond: 'domain' }).level, 0);
  check('druid with the Animal domain: level - 3', companionLevel([{ cls: cls('druid'), level: 5 }], { natureBond: 'domain', animalDomain: () => true }).level, 2);
  check('ranger 3: none yet', companionLevel([{ cls: cls('ranger'), level: 3 }]).level, 0);
  check('druid 4 + ranger 6 stack: 7', companionLevel([{ cls: cls('druid'), level: 4 }, { cls: cls('ranger'), level: 6 }]).level, 7);
  check('cleric 7 without the Animal domain: none', companionLevel([{ cls: cls('cleric'), level: 7 }]).level, 0);
  const w1 = companionStats(animal('wolf'), 1, comp.progression);
  check('wolf at 1st: 13 hp (2d8+4)', w1.hp, 13);
  check('wolf at 1st: AC 14', w1.ac, 14);
  check('wolf at 1st: bite +2, 1d6+1', `${w1.attacks[0].bonus} ${w1.attacks[0].damage}`, '2 1d6+1');
  check('wolf at 1st: Fort +5, Will +1', `${w1.fort} ${w1.will}`, '5 1');
  const w7 = companionStats(animal('wolf'), 7, comp.progression, { increases: ['str'] });
  check('wolf at 7th: Large', w7.size, 'Large');
  check('wolf at 7th: Str 24 (13 + 8 + 2 + 1)', w7.scores.str, 24);
  check('wolf at 7th: AC 19', w7.ac, 19);
  check('wolf at 7th: bite +10, 1d8+10 (one attack: 1 1/2 Str)', `${w7.attacks[0].bonus} ${w7.attacks[0].damage}`, '10 1d8+10');
  check('wolf at 7th: CMD 24 (10 + 4 + Str 7 + Dex 2 + 1)', w7.cmd, 24);
  const horse = companionStats(animal('horse'), 1, comp.progression);
  check('horse hooves are secondary (-5)', horse.attacks.find(x => x.name === 'hooves').bonus, horse.attacks.find(x => x.name === 'bite').bonus - 5);
  check('ape at 9th: Multiattack with 3 attacks', companionStats(animal('ape'), 9, comp.progression).multiattack, true);
  check('attacks parsed with riders', JSON.stringify(parseAttacks('bite (1d6 plus trip), 2 claws (1d4)').map(x => [x.count, x.name, x.dice, x.rider])),
    JSON.stringify([[1, 'bite', '1d6', 'trip'], [2, 'claws', '1d4', '']]));
  // Barding: a wolf at 1st (AC 14: natural +2... Dex +2) in a chain shirt (+4, max Dex 4, check -2).
  const armorData = await fetch('data/armor.json').then(r => r.json());
  const shirt = armorData.find(x => x.id === 'chain-shirt');
  const scale = armorData.find(x => x.id === 'scale-mail');
  const wb = companionStats(animal('wolf'), 1, comp.progression, { armor: { item: shirt, enh: 0 } });
  check('wolf in a chain shirt: AC 18, touch unchanged', `${wb.ac} ${wb.touch}`, `${w1.ac + 4} ${w1.touch}`);
  check('no Armor Proficiency, Light: -2 on its bite', wb.attacks[0].bonus, w1.attacks[0].bonus - 2);
  check('with the feat: no attack penalty', companionStats(animal('wolf'), 1, comp.progression, { feats: ['Armor Proficiency, Light'], armor: { item: shirt, enh: 0 } }).attacks[0].bonus, w1.attacks[0].bonus);
  check('scale mail barding slows a wolf (50 ft.) to 35 ft.', /^35 ft/.test(companionStats(animal('wolf'), 1, comp.progression, { armor: { item: scale, enh: 0 } }).speed), true);
  check('chain shirt barding for a Medium animal: x2 cost', bardingCost(shirt, 'Medium'), shirt.price_gp * 2);
  check('for a Large animal: x4, +1 adds 1,150 gp', bardingCost(shirt, 'Large', 1), shirt.price_gp * 4 + 1150);
  // Weapon Focus and Improved Natural Attack for the bite.
  const wf = companionStats(animal('wolf'), 3, comp.progression, { feats: ['Weapon Focus', 'Improved Natural Attack'], featPicks: ['bite', 'bite'] });
  const w3 = companionStats(animal('wolf'), 3, comp.progression);
  check('Weapon Focus (bite): +1', wf.attacks[0].bonus, w3.attacks[0].bonus + 1);
  check('Improved Natural Attack (bite): 1d6 becomes 1d8', wf.attacks[0].dice, '1d8');
}

// Class features that always count (class-features.js).
{
  const c = id => classes.find(x => x.id === id);
  const one = (id, lv) => [{ cls: c(id), level: lv }];
  const fxOf = (id, lv, opts) => classFeatureEffects(one(id, lv), opts);
  const val = (list, name, target) => { const e = list.find(x => x.name === name); return e && [e, ...(e.more || [])].find(p => p.target === target)?.value; };
  check('paladin 2, Cha +3: divine grace +3 on saves', val(fxOf('paladin', 2, { mod: { cha: 3 } }), 'Divine grace', 'saves'), 3);
  check('paladin 1: no divine grace yet', fxOf('paladin', 1, { mod: { cha: 3 } }).length, 0);
  check('bard 5: bardic knowledge +2 on Knowledge (arcana)', val(fxOf('bard', 5), 'Bardic knowledge', 'skill:Knowledge (arcana)'), 2);
  check('bard 1: bardic knowledge at least +1', val(fxOf('bard', 1), 'Bardic knowledge', 'skill:Knowledge (local)'), 1);
  check('druid: nature sense +2 Survival', val(fxOf('druid', 1), 'Nature sense', 'skill:Survival'), 2);
  check('inquisitor 4, Wis +3: cunning initiative +3', val(fxOf('inquisitor', 4, { mod: { wis: 3 } }), 'Cunning initiative', 'init'), 3);
  check('inquisitor 4: stern gaze +2 Sense Motive', val(fxOf('inquisitor', 4, { mod: {} }), 'Stern gaze', 'skill:Sense Motive'), 2);
  check('rogue 6: trapfinding +3 Disable Device', val(fxOf('rogue', 6), 'Trapfinding', 'skill:Disable Device'), 3);
  check('gunslinger 6: nimble +2 dodge', val(fxOf('gunslinger', 6), 'Nimble', 'ac'), 2);
  check('gunslinger in medium armor: no nimble', fxOf('gunslinger', 6, { armorCategory: 'medium' }).length, 0);
  check('brawler 9: AC bonus +2 (AC and CMD)', `${val(fxOf('brawler', 9), 'AC bonus (brawler)', 'ac')} ${val(fxOf('brawler', 9), 'AC bonus (brawler)', 'cmd')}`, '2 2');
  check('fighter 7: armor training 2', armorTrainingStage(one('fighter', 7)), 2);
  const fp = armorFx({ armor: { bonus: 9, max_dex: 1, check_penalty: -6, category: 'heavy', spell_failure: 35 }, training: 2 });
  check('armor training 2 in full plate: penalty -4, max Dex 3, not slowed', `${fp.checkPenalty} ${fp.maxDex} ${fp.slows}`, '-4 3 false');
  check('barbarian 2: uncanny dodge', uncannyDodge(one('barbarian', 2)), 'Barbarian');
  check('rogue 3: no uncanny dodge yet', uncannyDodge(one('rogue', 3)), null);
  check('barbarian 13: DR 3/—', classDamageReduction(one('barbarian', 13)).map(d => `${d.value}/${d.against}`).join(), '3/—');
  const sword = { name: 'Longsword', group: 'one-handed', type: 'S', groups: ['Blades, heavy'] };
  check('fighter 9, heavy blades at 5th, axes at 9th: longsword +2', weaponTraining(one('fighter', 9), sword, ['Blades, heavy', 'Axes']).map(t => t.value).join(), '2');
  check('fighter 9: no training with a weapon outside the groups', weaponTraining(one('fighter', 9), { ...sword, groups: ['Hammers'] }, ['Blades, heavy', 'Axes']).length, 0);
  check('swashbuckler 9 with a rapier: +2', weaponTraining(one('swashbuckler', 9), { name: 'Rapier', group: 'one-handed', type: 'P' }).map(t => t.value).join(), '2');
  check('fighter 6: bravery +2 vs fear (note)', situationalBonuses(one('fighter', 6)).will.some(t => /\+2/.test(t)), true);
}

// Familiars at the master's level (Core Rulebook): a cat (Bestiary) for a 5th-level wizard with 27 hp, BAB +2, base
// saves Fort +1 Ref +1 Will +4, 5 ranks of Perception.
{
  const cat = { size: 'Tiny', type: 'animal', ac: 14, touch: 14, flat: 12, hd: 1, fort: 1, ref: 4, will: 1, bab: 0, cmb: 0, cmd: 6,
    scores: { str: 3, dex: 15, con: 8, int: 2, wis: 12, cha: 7 }, melee: '2 claws +4 (1d2–4), bite +4 (1d3–4)',
    skills: [['Climb', 6], ['Perception', 5], ['Stealth', 14]], racial: '+4 Climb, +4 Stealth' };
  const f = familiarStats(cat, { familiarLevel: 5, level: 5, hp: 27, bab: 2, baseSaves: { fort: 1, ref: 1, will: 4 }, skillRanks: { Perception: 5 } });
  check('cat familiar at 5th: hp 13 (half of 27)', f.hp, 13);
  check('natural armor +3 at 5th: AC 17, flat-footed 15, touch 14', `${f.ac} ${f.flat} ${f.touch}`, '17 15 14');
  check('Int 8 at 5th', f.scores.int, 8);
  check('Will: master base +4, its Wis +1', f.saves.will, 5);
  check('Reflex: its own base +2 (better than master +1), Dex +2', f.saves.ref, 4);
  check('attacks moved to BAB +2', f.melee, '2 claws +6 (1d2–4), bite +6 (1d3–4)');
  check('Perception: master 5 ranks + Wis 1 + class skill 3 = +9', f.skills.find(x => x.name === 'Perception').total, 9);
  check('abilities at 5th include speak with master', f.abilities.includes('Speak with master'), true);
  check('CMB +2', f.cmb, 2);
}

// Auto-Crit house rule: a natural 20 confirms itself; a 19 in the threat range still rolls to confirm.
{
  const dice = rolls => { let i = 0; return () => rolls[i++ % rolls.length]; };
  const spec = { title: 'Longsword', groups: [{ attacks: [5], damage: '1d8+3', threat: 19, mult: 2 }] };
  const nat20 = rollSpecT(spec, dice([20, 4, 4, 4, 4]), { autoCrit: true }).lines.join(' | ');
  check('Auto-Crit: natural 20 needs no confirmation roll', /Confirm:/.test(nat20), false);
  check('Auto-Crit: natural 20 rolls critical damage', /Critical damage/.test(nat20), true);
  check('Auto-Crit: the attack line says auto-crit', /auto-crit!/.test(nat20) && !/critical threat/.test(nat20), true);
  check('Auto-Crit: only the critical damage, no regular damage line', rollSpecT(spec, dice([20, 4, 4, 4, 4]), { autoCrit: true }).lines.some(l => /^\s*Damage /.test(l)), false);
  check('Auto-Crit: a 19 still rolls to confirm', /Confirm:/.test(rollSpecT(spec, dice([19, 4, 4, 4, 4]), { autoCrit: true }).lines.join(' | ')), true);
  check('without Auto-Crit: a natural 20 rolls to confirm', /Confirm:/.test(rollSpecT(spec, dice([20, 4, 4, 4, 4])).lines.join(' | ')), true);
}

// Boon Companion, effects on a companion, Point-Blank Shot.
{
  const comp = await fetch('data/companions.json').then(r => r.json());
  const wolf = comp.animals.find(a => a.id === 'wolf');
  const ranger = classes.find(x => x.id === 'ranger');
  check('ranger 5: companion level 2', companionLevel([{ cls: ranger, level: 5 }]).level, 2);
  check('with Boon Companion: 6 (2 + 4, at most character level 5 -> 5)', companionLevel([{ cls: ranger, level: 5 }], { boon: true, characterLevel: 5 }).level, 5);
  check('ranger 8 with Boon Companion: 9 capped at 8', companionLevel([{ cls: ranger, level: 8 }], { boon: true, characterLevel: 8 }).level, 8);
  const plainWolf = companionStats(wolf, 3, comp.progression);
  const strong = companionStats(wolf, 3, comp.progression, { fx: effectTotalsT([{ id: 'bulls-strength', cl: 3 }, { id: 'barkskin', cl: 3 }]) });
  check("bull's strength on the wolf: Str +4", strong.scores.str, plainWolf.scores.str + 4);
  check("bull's strength: bite +2", strong.attacks[0].bonus, plainWolf.attacks[0].bonus + 2);
  const big = companionStats(wolf, 3, comp.progression, { fx: effectTotalsT([{ id: 'enlarge-person', cl: 3 }]) });
  check('enlarge person on a Medium wolf: Large', big.size, 'Large');
  check('enlarge person: bite 1d6 becomes 1d8', big.attacks[0].dice, '1d8');
  check('enlarge person: AC -1 (size) -1 (Dex -2)', big.ac, plainWolf.ac - 2);
  check('enlarge person: bite -1 size, +1 Str (+2), so the same', big.attacks[0].bonus, plainWolf.attacks[0].bonus);
  const grown = companionStats(wolf, 3, comp.progression, { fx: effectTotalsT([{ id: 'animal-growth', cl: 9 }]) });
  check('animal growth: Large, Str +8, Con +4, bite 1d8', `${grown.size} ${grown.scores.str - plainWolf.scores.str} ${grown.scores.con - plainWolf.scores.con} ${grown.attacks[0].dice}`, 'Large 8 4 1d8');
  check('animal growth and enlarge person together: still one size step', companionStats(wolf, 3, comp.progression,
    { fx: effectTotalsT([{ id: 'animal-growth', cl: 9 }, { id: 'enlarge-person', cl: 9 }]) }).size, 'Large');
  check('barkskin: AC +2 (natural armor enhancement), touch unchanged', `${strong.ac - plainWolf.ac} ${strong.touch - plainWolf.touch}`, '2 0');
  const bow = { name: 'Longbow', group: 'ranged', damage: { m: '1d8' }, multiplier: 3, threat: 20 };
  const pb = weaponAttack({ weapon: bow, bab: [5], mod: { str: 0, dex: 3 }, haveFeats: ['Point-Blank Shot'], options: { pointBlank: true } });
  const plain = weaponAttack({ weapon: bow, bab: [5], mod: { str: 0, dex: 3 }, haveFeats: ['Point-Blank Shot'] });
  check('Point-Blank Shot: +1 attack and damage', `${pb.attacks[0] - plain.attacks[0]} ${pb.parts.damageBonus - plain.parts.damageBonus}`, '1 1');
  // Ammunition: price a piece; enhancement doesn't stack with the launcher's; silver -1 damage.
  const arrows = { id: 'arrows', price_gp: 1, per: 20, launcher: 'bow' };
  check('arrow: 1/20 gp a piece', ammoPiecePrice(arrows, {}), 0.05);
  check('cold iron arrow: twice', ammoPiecePrice(arrows, { material: 'cold-iron' }), 0.1);
  check('adamantine arrow: +60 gp', ammoPiecePrice(arrows, { material: 'adamantine' }), 60.05);
  check('+1 arrow: 6 + 40 gp more', ammoPiecePrice(arrows, { enh: 1 }), 46.05);
  const lb = { name: 'Longbow', group: 'ranged', damage: { m: '1d8' }, multiplier: 3, threat: 20 };
  const plus2arrows = weaponAttack({ weapon: lb, entry: { enh: 1, ammo: { id: 'arrows', count: 20, enh: 2 } }, bab: [5], mod: { str: 0, dex: 3 } });
  check('+1 bow, +2 arrows: +2 on attack and damage (not +3)', `${plus2arrows.parts.itemBonus} ${plus2arrows.parts.damageBonus}`, '2 2');
  const silverArrows = weaponAttack({ weapon: lb, entry: { ammo: { id: 'arrows', count: 20, material: 'silver' } }, bab: [5], mod: { str: 0, dex: 3 } });
  check('silver arrows: -1 damage', silverArrows.parts.damageBonus, -1);
  check('launcher of a longbow', launcherOf(lb), 'bow');
  check('a pistol shoots firearm ammunition', launcherOf({ name: 'Pistol', group: 'ranged', firearm: true }), 'firearm');
  check('firearm bullet: 1 gp plus a 10 gp dose of black powder', ammoPiecePrice({ price_gp: 1, per: 1, powder: true }), 11);
  check('paper cartridge: powder included', ammoPiecePrice({ price_gp: 12, per: 1, powder: false }), 12);
  check('mithral chain shirt barding: masterwork not paid twice', bardingCost({ price_gp: 1100, mw_included: true }, 'Medium', 1), 2200 + 1000);
}

// Abilities that count as another class feature: an oracle's Channel revelation (and a shaman's Life spirit Channel)
// count as channel energy; a bloodrager's bloodrage counts as rage.
{
  const ctx = (id, talentNames = []) => ({ counts: [{ cls: classes.find(c => c.id === id), level: 1 }], haveFeats: new Set(), featureWords: null, talentNames });
  check('oracle without the Channel revelation: channel energy not met', classFeatureStatus('channel energy', ctx('oracle')), 'unmet');
  check('oracle with the Channel revelation: channel energy met', classFeatureStatus('channel energy', ctx('oracle', ['Channel'])), 'met');
  check('oracle with the Channel revelation: channel positive energy met too', classFeatureStatus('channel positive energy', ctx('oracle', ['Channel'])), 'met');
  check('channel positive energy: met by a good cleric or a Channel oracle, not by an antipaladin',
    [['positive or negative'], ['positive'], ['negative']].map(channels => classFeatureStatus('channel positive energy', { ...ctx('cleric'), channels })).join(), 'met,met,unmet');
  check('bloodrager: rage met (bloodrage)', classFeatureStatus('rage', ctx('bloodrager')), 'met');
}

// "Animal companion" prerequisites (Boon Companion) met by any class feature that gives one (a ranger's hunter's bond).
{
  const ranger = classes.find(c => c.id === 'ranger');
  const base = { counts: [{ cls: ranger, level: 5 }], haveFeats: new Set(), featureWords: null };
  check('ranger 5 with a companion: animal companion met', classFeatureStatus('animal companion', { ...base, companion: 2 }), 'met');
  check('Boon Companion text form', classFeatureStatus('Animal companion class feature or familiar class feature', { ...base, companion: 2 }), 'met');
}

// Ranger combat style feat slots: the style's feats up to the slot's level; prerequisites waived.
{
  const ranger = classes.find(c => c.id === 'ranger');
  const styleSlot = lv => featSlots({ cls: ranger, level: lv }).find(s => s.ruleId === 'rangerStyle' && s.level === lv);
  setStyleFeats({ ranger: { 2: ['Far Shot', 'Point-Blank Shot', 'Precise Shot', 'Rapid Shot'], 6: ['Manyshot'], 10: ['Pinpoint Targeting'] } });
  check('archery at 2nd: Rapid Shot', slotAccepts(styleSlot(2), feat('Rapid Shot')), true);
  check('archery at 2nd: not Manyshot yet', slotAccepts(styleSlot(2), feat('Manyshot')), false);
  check('archery at 6th: Manyshot', slotAccepts(styleSlot(6), feat('Manyshot')), true);
  check('archery: not Power Attack', slotAccepts(styleSlot(6), feat('Power Attack')), false);
  setStyleFeats({});
  check('no style chosen: any feat', slotAccepts(styleSlot(2), feat('Power Attack')), true);
}

// Saving throw details.
{
  const fighter = classes.find(c => c.id === 'fighter');
  const rogue = classes.find(c => c.id === 'rogue');
  const b = saveBreakdown({ save: 'ref', counts: [{ cls: fighter, level: 2 }, { cls: rogue, level: 2 }], mod: { dex: 2 },
    featNames: ['Lightning Reflexes'], traits: [{ name: 'Reactionary', effects: { saves: { ref: 1 } } }],
    effects: [{ source: 'Resistance', type: 'resistance', value: 1 }, { source: 'Cloak', type: 'resistance', value: 2 }], effectTotal: 2 });
  check('Reflex details: fighter 0 + rogue 3 + Dex 2 + Lightning Reflexes 2 + trait 1 + best resistance 2', b.total, 10);
}

// AC and combat maneuver details add up to the numbers shown.
{
  const fighter = classes.find(c => c.id === 'fighter');
  const human = races.find(r => r.id === 'human');
  const base = { str: 14, dex: 14, con: 12, int: 10, wis: 10, cha: 10 };
  const fx = effectTotals([{ id: 'mage-armor' }, { id: 'haste' }, { id: 'shield-of-faith', cl: 6 }]);
  const st = characterStats({ race: human, cls: fighter, level: 4, baseScores: base, flexibleChoice: 'str', featBonuses: { dodgeAc: 1 },
    gear: armorEffects({ armor: armorById('chain-shirt'), armorEnh: 1 }), effects: fx });
  const ac = acBreakdown(st, {}, [{ source: 'Mage armor', type: 'armor', value: 4 }, { source: 'Haste', type: 'dodge', value: 1 },
    { source: 'Shield of faith', type: 'deflection', value: 3 }]);
  const sum = col => ac.rows.reduce((n, r) => n + (r[col] ?? 0), 0);
  check('AC details add up (AC, touch, flat-footed)', [sum('ac'), sum('touch'), sum('flat')].join(), [st.ac, st.touch, st.flatFooted].join());
  const cm = maneuverBreakdown(st, 'Medium', [], [{ source: 'Haste', target: 'attack', type: 'untyped', value: 1 }]);
  check('CMB details add up', cm.cmbRows.reduce((n, r) => n + r.value, 0), cm.cmb);
  check('CMD details add up', cm.cmdRows.reduce((n, r) => n + r.value, 0), cm.cmd);
}

// Initiative and weapon attack details add up.
{
  const ini = initiativeBreakdown({ mod: { dex: 3 }, fx: { init: 2 } }, ['Improved Initiative'], [{ name: 'Reactionary', effects: { initiative: 2 } }],
    [{ source: 'Charm', type: 'luck', value: 2 }]);
  check('initiative details: Dex 3 + Improved Initiative 4 + trait 2 + luck 2', ini.total, 11);
  const sword = allWeapons.find(w => w.id === 'longsword');
  const a = weaponAttackForDetails({ weapon: sword, entry: { enh: 2 }, bab: [6, 1], mod: { str: 3, dex: 1 }, effectAttack: 3, effectDamage: 1 });
  const b = attackBreakdown(a, { effects: [{ target: 'attack', source: 'Heroism', type: 'morale', value: 2 }, { target: 'attack', source: 'Bless', type: 'morale', value: 1 },
    { target: 'attack', source: 'Haste', type: 'untyped', value: 1 }, { target: 'damage', source: 'Prayer', type: 'luck', value: 1 }] });
  check('attack details add up to the first attack', b.attackRows.reduce((n, r) => n + r.value, 0), a.attacks[0]);
  check('damage details add up to the damage bonus', b.damageRows.reduce((n, r) => n + r.value, 0), b.damageTotal);
}

// Companion details add up.
{
  const comp = await fetch('data/companions.json').then(r => r.json());
  const horse = comp.animals.find(a => a.id === 'horse');
  const s = companionStats(horse, 9, comp.progression, { increases: ['str', 'dex'], feats: ['Toughness', 'Dodge'], skills: { Perception: 4 } });
  const sum = rows => rows.reduce((n, r) => n + (r.value || 0), 0);
  check('companion hp details add up', sum(s.why.hp), s.hp);
  check('companion AC details add up', [s.why.ac.reduce((n, r) => n + (r.ac ?? 0), 0), s.why.ac.reduce((n, r) => n + (r.touch ?? 0), 0), s.why.ac.reduce((n, r) => n + (r.flat ?? 0), 0)].join(),
    [s.ac, s.touch, s.flatFooted].join());
  check('companion saves, CMB, CMD details add up', [sum(s.why.fort), sum(s.why.ref), sum(s.why.will), sum(s.why.cmb), sum(s.why.cmd)].join(),
    [s.fort, s.ref, s.will, s.cmb, s.cmd].join());
  check('companion attack details add up', s.attacks.map(x => sum(x.why.attack)).join(), s.attacks.map(x => x.bonus).join());
  check('companion skill details add up', s.skills.map(k => sum(k.why)).join(), s.skills.map(k => k.total).join());
}

// What the app says it counts for a feat (Feats tab Details).
{
  check('Toughness at 6th level: +6 hp', /\+6 hit points/.test(featApplied('Toughness', { level: 6 })), true);
  check('Athletic: skill feat text', /Climb and Swim/.test(featApplied('Athletic', { skillFeats: SKILL_FEATS }) || ''), true);
  check('Cleave: not counted automatically', featApplied('Cleave'), null);
}

// Temporary hit points and Spirit Boost.
{
  const t1 = addTempHp([], { id: 'false-life', name: 'False life', amount: 12 });
  check('temporary hp from the same source: the higher stays', addTempHp(t1, { id: 'false-life', name: 'False life', amount: 8 })[0].amount, 12);
  check('temporary hp from different sources add up', addTempHp(t1, { id: 'aid', name: 'Aid', amount: 5 }).reduce((n, t) => n + t.amount, 0), 17);
  const hit = applyHp({ current: null, max: 30, temps: [{ id: 'aid', name: 'Aid', amount: 5 }], amount: -8 });
  check('damage comes off temporary hp first', [hit.current, hit.temps.length].join(), '27,0');
  const healed = applyHp({ current: 25, max: 30, temps: [], amount: 12, spiritBoost: 5 });
  check('Spirit Boost: healing past the maximum becomes temporary hp, up to the oracle level', [healed.current, healed.temps[0]?.amount].join(), ',5');
  check('without Spirit Boost healing stops at the maximum', applyHp({ current: 25, max: 30, amount: 12 }).temps.length, 0);
}

// Weapons made for a different size of creature.
{
  const w = id => allWeapons.find(x => x.id === id);
  const big = sizedWeapon(w('longsword'), 'Large', 'Medium');
  check('Large longsword for a Medium creature: two-handed, Large dice, -2', [big.weapon.group, big.diceSize, big.penalty].join(), 'two-handed,Large,-2');
  check('Large greatsword is too big for a Medium creature', sizedWeapon(w('greatsword'), 'Large', 'Medium').unusable, true);
  check('Medium longsword for a Large creature: light-ish one step down (light)', sizedWeapon(w('longsword'), 'Medium', 'Large').weapon.group, 'light');
  check('own size: no change', sizedWeapon(w('longsword'), null, 'Medium').penalty, 0);
  const a = weaponAttackForDetails({ weapon: big.weapon, entry: {}, bab: [6, 1], mod: { str: 4, dex: 1 }, size: big.diceSize, misfit: big.penalty });
  check('Large longsword: 2d6 + 1 1/2 Str, attack -2', `${a.attacks[0]} ${a.damage}`, '8 2d6+6');
  check('Large weapon: double price', weaponCost(w('longsword'), { size: 'Large' }), 30);
  check('Large weapon: double weight', weaponWeight(w('longsword'), { size: 'Large' }, 'Medium'), 8);
  check('no size chosen, Small wielder: half weight', weaponWeight(w('longsword'), {}, 'Small'), 2);
}

// Titan Mauler and Titan Fighter rules for big weapons.
{
  const w = id => allWeapons.find(x => x.id === id);
  check('Massive Weapons at 6th: -2 cut to 0', sizedWeapon(w('longsword'), 'Large', 'Medium', bigWeaponRules({ titanMauler: 6 })).penalty, 0);
  check('Massive Weapons at 3rd: -2 cut to -1', sizedWeapon(w('longsword'), 'Large', 'Medium', bigWeaponRules({ titanMauler: 3 })).penalty, -1);
  const jg = sizedWeapon(w('greatsword'), null, 'Medium', bigWeaponRules({ titanMauler: 2 }), true);
  check('Jotungrip: greatsword one-handed at -2', [jg.weapon.group, jg.penalty].join(), 'one-handed,-2');
  // Effortless lace: light for Weapon Finesse at your size; a too-big weapon's penalty 2 less.
  check('effortless lace: a longsword counts for Weapon Finesse', sizedWeapon(w('longsword'), null, 'Medium', bigWeaponRules(), false, true).weapon.finesse, true);
  check('effortless lace: Large longsword -2 cut to 0', sizedWeapon(w('longsword'), 'Large', 'Medium', bigWeaponRules(), false, true).penalty, 0);
  check('effortless lace: Huge longsword -4 cut to -2', sizedWeapon(w('longsword'), 'Huge', 'Medium', bigWeaponRules(), false, true).penalty, -2);
  check('effortless lace: not on a mace (bludgeoning)', sizedWeapon(w('mace-heavy'), null, 'Medium', bigWeaponRules(), false, true).weapon.finesse || false, false);
  check('effortless lace: Dex to hit with Weapon Finesse', weaponAttackForDetails({ weapon: sizedWeapon(w('longsword'), null, 'Medium', bigWeaponRules(), false, true).weapon, entry: {}, bab: [1], mod: { str: 0, dex: 3 }, haveFeats: ['Weapon Finesse'] }).abilityUsed || 'see', 'dex');
  check('Jotungrip needs 2nd level', sizedWeapon(w('greatsword'), null, 'Medium', bigWeaponRules({ titanMauler: 1 }), true).weapon.group, 'two-handed');
  const tf = sizedWeapon(w('greatsword'), 'Large', 'Medium', bigWeaponRules({ titanFighter: 7 }));
  check('Titan Fighter 7: Large greatsword usable, -4 + 2 = -2', [tf.unusable, tf.weapon.group, tf.penalty].join(), 'false,two-handed,-2');
  check('Titan Fighter 1: Large greatsword at -4', sizedWeapon(w('greatsword'), 'Large', 'Medium', bigWeaponRules({ titanFighter: 1 })).penalty, -4);
  check('without the archetype a Large greatsword is too big', sizedWeapon(w('greatsword'), 'Large', 'Medium').unusable, true);
  check('Unstoppable Momentum at 9th: +2', bigWeaponRules({ titanFighter: 9 }).momentum, 2);
}

// Effects on ability checks and on all d20 rolls.
{
  check('good hope: +2 on ability checks', effectTotals([{ id: 'good-hope' }]).checks, 2);
  const all = effectTotals([], [{ name: 'Luckstone', target: 'd20', type: 'luck', value: 1, on: true }]);
  check('all d20 rolls: attacks, each save, skills and ability checks', [all.attack, all.fort, all.ref, all.will, all.skills, all.checks].join(), '1,1,1,1,1,1');
  check('all d20 rolls and prayer (both luck): the higher counts', effectTotals([{ id: 'prayer' }], [{ target: 'd20', type: 'luck', value: 2, on: true }]).attack, 2);
}

// Flaws (Unearthed Arcana) and drawbacks' extra trait.
{
  const f = flawEffects([{ id: 'feeble' }, { id: 'weak-will' }]);
  check('Feeble: -2 on Str, Dex and Con checks and skills', [f.checks.str, f.checks.dex, f.checks.con, f.skillsByAbility.dex, f.checks.wis ?? 0].join(), '-2,-2,-2,-2,0');
  check('Weak Will: -3 Will (as an untyped effect)', effectTotals([], f.effects).will, -3);
  check('Pathetic (Dex): Dex -2', effectTotals([], flawEffects([{ id: 'pathetic', choice: 'dex' }]).effects).dex, -2);
  check('Noncombatant / Shaky: melee -2, ranged -2', [flawEffects([{ id: 'noncombatant' }]).melee, flawEffects([{ id: 'shaky' }]).ranged].join(), '-2,-2');
  check('Inattentive: Perception -4', flawEffects([{ id: 'inattentive' }]).skills.Perception, -4);
  check('a drawback gives an extra trait slot (with the house rule)', [traitSlotCount({ drawbacks: true }, 'anxious'), traitSlotCount({ drawbacks: true }), traitSlotCount({}, 'anxious')].join(), '3,2,2');
}

// A custom effect with several bonuses (e.g. a barbarian's rage).
{
  const rage = effectTotals([], [{ name: 'Rage', target: 'str', type: 'morale', value: 4, on: true,
    more: [{ target: 'con', type: 'morale', value: 4 }, { target: 'will', type: 'morale', value: 2 }, { target: 'ac', type: 'untyped', value: -2 }] }]);
  check('one effect, several bonuses: Str +4, Con +4, Will +2, AC -2', [rage.str, rage.con, rage.will, rage.ac.untyped].join(), '4,4,2,-2');
  check('switched off: none of them count', effectTotals([], [{ name: 'Rage', target: 'str', type: 'morale', value: 4, on: false, more: [{ target: 'con', type: 'morale', value: 4 }] }]).con, 0);
}

// Skill ranks by level: class + Int (at least 1), Skilled, favored class.
{
  const fighter = { id: 'fighter', name: 'Fighter', skill_ranks_per_level: 2 };
  const rows = skillRanksByLevel({ race: { traits: [{ name: 'Skilled', text: 'an additional skill rank at each level' }] },
    classLevels: [fighter, fighter], baseScores: { str: 10, dex: 10, con: 10, int: 6, wis: 10, cha: 10 }, favoredPicks: ['skill', 'hp'] });
  check('skill ranks by level: 2 - 2 Int = at least 1, +1 Skilled, +1 favored', rows.map(r => r.total).join(), '3,2');
}

// Class rages, and melee-only bonuses stacking with all-attack ones.
{
  const rage = effectTotals([{ id: 'barbarian-rage', cl: 7 }]);
  check('barbarian rage 7: +4 Str, +4 Con, +2 Will, -2 AC', [rage.str, rage.con, rage.will, rage.ac.untyped].join(), '4,4,2,-2');
  check('barbarian rage 11: greater rage +6', effectTotals([{ id: 'barbarian-rage', cl: 11 }]).str, 6);
  const un = effectTotals([{ id: 'unchained-rage', cl: 7 }]);
  check('unchained rage 7: +2 melee attack and damage, +2 Will, no Str', [un['melee-attack'], un['melee-damage'], un.will, un.str, un.attack].join(), '2,2,2,0,0');
  const both = effectTotals([{ id: 'unchained-rage', cl: 7 }, { id: 'heroism', cl: 5 }]);
  check('melee morale +2 and all-attack morale +2 do not stack', [both.attack, both['melee-attack']].join(), '2,0');
  check('skald inspired rage 8: +4 Str', effectTotals([{ id: 'inspired-rage', cl: 8 }]).str, 4);
}

// Class feature prerequisites as Paizo words them.
{
  const ctxOf = (entries, extra = {}) => ({ counts: entries.map(([id, lv]) => ({ cls: cls(id), level: lv })), haveFeats: new Set(), ...extra });
  check('"the grit": a gunslinger', classFeatureStatus('the grit', ctxOf([['gunslinger', 1]])), 'met');
  check('"wizard school": a wizard', classFeatureStatus('wizard school', ctxOf([['wizard', 1]])), 'met');
  check('"wizard school": not a fighter', classFeatureStatus('wizard school', ctxOf([['fighter', 5]])), 'unmet');
  check('"rage or raging song": a skald', classFeatureStatus('rage or raging song', ctxOf([['skald', 1]])), 'met');
  check('"rage or raging song": a barbarian', classFeatureStatus('rage or raging song', ctxOf([['barbarian', 1]])), 'met');
  check('"sorcerer bloodline": a sorcerer', classFeatureStatus('sorcerer bloodline', ctxOf([['sorcerer', 1]])), 'met');
  check('"spellcaster with familiar": a witch', classFeatureStatus('spellcaster with familiar', ctxOf([['witch', 1]])), 'met');
  check('"spellbook": a wizard', classFeatureStatus('spellbook', ctxOf([['wizard', 1]])), 'met');
  check('"domain or mystery": an oracle', classFeatureStatus('domain or mystery', ctxOf([['oracle', 2]])), 'met');
  check('"amateur gunslinger or grit": the feat counts', classFeatureStatus('amateur gunslinger or grit',
    { ...ctxOf([['fighter', 1]]), haveFeats: new Set(['amateur gunslinger']) }), 'met');
  const ranger = c => ctxOf([['ranger', 5]], { choices: c });
  check('"favored enemy (undead)": chosen', classFeatureStatus('favored enemy (undead)', ranger([{ label: 'Favored enemy', value: 'Undead' }])), 'met');
  check('"favored enemy (undead)": another enemy', classFeatureStatus('favored enemy (undead)', ranger([{ label: 'Favored enemy', value: 'Animal' }])), 'unmet');
  check('"favored enemy (giants)": Humanoid (giant)', classFeatureStatus('favored enemy (giants)', ranger([{ label: 'Favored enemy', value: 'Humanoid (giant)' }])), 'met');
  check('"favored terrain (mountains)": Mountain', classFeatureStatus('favored terrain (mountains)', ctxOf([['ranger', 3]], { choices: [{ label: 'Favored terrain', value: 'Mountain' }] })), 'met');
  check('"weapon training (thrown)"', classFeatureStatus('weapon training (thrown)', ctxOf([['fighter', 5]], { choices: [{ label: 'Weapon training group', value: 'Thrown' }] })), 'met');
  const drunk = { name: 'Drunken Master', features: [{ name: 'Drunken Ki', level: 3 }] };
  check('"drunken ki": from the archetype at 3rd', classFeatureStatus('drunken ki', ctxOf([['monk', 3]], { archetypes: { monk: [drunk] } })), 'met');
  check('"drunken ki": not at 2nd', classFeatureStatus('drunken ki', ctxOf([['monk', 2]], { archetypes: { monk: [drunk] } })), 'unmet');
  check('a feature the data never names: can\u2019t be checked', classFeatureStatus('lesser spirit power', ctxOf([['fighter', 1]], { featureWords: [new Set(['rage'])] })), 'unknown');
}

// Prerequisites naming classes and skills in other words.
{
  const ctxOf = (entries, extra = {}) => ({ counts: entries.map(([id, lv]) => ({ cls: cls(id), level: lv })), haveFeats: new Set(),
    classNames: new Set(classes.flatMap(c => [c.id, c.name.toLowerCase()])), ...extra });
  check('"unchained summoner" level 1', checkPrereq({ type: 'class_level', class: 'unchained summoner', value: 1 }, ctxOf([['summoner-unchained', 1]]), {}).status, 'met');
  check('"specialist wizard" level 1', checkPrereq({ type: 'class_level', class: 'specialist wizard', value: 1 }, ctxOf([['wizard', 3]]), {}).status, 'met');
  check('"flowing monk" level 5 with the archetype', checkPrereq({ type: 'class_level', class: 'flowing monk', value: 5 },
    ctxOf([['monk', 5]], { archetypes: { monk: [{ name: 'Flowing Monk', features: [] }] } }), {}).status, 'met');
  const tm = lv => ({ counts: [{ cls: { id: 'talented-monk', name: 'Talented Monk', progression: [] }, level: lv }], haveFeats: new Set(),
    classNames: new Set(['talented-monk', 'talented monk', 'monk']) });
  check('"monk level 3rd": a 3rd-level talented monk', checkPrereq({ type: 'class_level', class: 'monk', value: 3 }, tm(3), {}).status, 'met');
  check('"monk level 3rd": an unchained monk 3', checkPrereq({ type: 'class_level', class: 'monk', value: 3 }, ctxOf([['monk-unchained', 3]]), {}).status, 'met');
  check('"monk level 3rd": a 2nd-level talented monk', checkPrereq({ type: 'class_level', class: 'monk', value: 3 }, tm(2), {}).status, 'unmet');
  // "base attack bonus +7, brawler level 4th, or monk level 4th" is one choice (data build), not three requirements.
  const dodge = allFeats.find(f => f.name === 'Anticipate Dodge');
  check('Anticipate Dodge: BAB, brawler or monk level is one choice', dodge.prerequisites.filter(p => p.type === 'any_of').length, 1);
  check('Anticipate Dodge: a 4th-level talented monk with Dodge and Mobility', checkFeat(dodge, { ...tm(4), bab: 3, haveFeats: new Set(['dodge', 'mobility']) }).status, 'met');
  check('Marked for Glory: one of the three save feats', checkFeat(allFeats.find(f => f.name === 'Marked for Glory'), { ...tm(1), haveFeats: new Set(['iron will']) }).status, 'met');
  check('"arcane caster" level: can\u2019t be checked', checkPrereq({ type: 'class_level', class: 'arcane caster', value: 1 }, ctxOf([['wizard', 3]]), {}).status, 'unknown');
  const sk = (skill, ranks, skillRanks, feats = []) => checkPrereq({ type: 'skill', skill, ranks }, { ...ctxOf([['rogue', 5]]), skillRanks, haveFeats: new Set(feats) }, {}).status;
  check('"Acrobatics or Fly"', sk('Acrobatics or Fly', 5, { Fly: 5 }), 'met');
  check('"Knowledge (any)"', sk('Knowledge (any)', 3, { 'Knowledge (planes)': 3 }), 'met');
  check('"SpellCraft"', sk('SpellCraft', 2, { Spellcraft: 2 }), 'met');
  check('"Performance (sing)"', sk('Performance (sing)', 1, { 'Perform (sing)': 1 }), 'met');
  check('"Spell Penetration or Bluff": the feat', sk('Spell Penetration or Bluff', 5, {}, ['spell penetration']), 'met');
}

// Class feature prerequisites: singular and plural match ("Rage Powers" in the unchained barbarian's table).
{
  const ub = cls('barbarian-unchained');
  const ctxFor = lv => ({ counts: [{ cls: ub, level: lv }] });
  check('Extra Rage Power: unchained barbarian 2 has rage powers', checkPrereq({ type: 'class_feature', feature: 'rage power' }, ctxFor(2), {}).status, 'met');
  check('Extra Rage Power: unchained barbarian 1 not yet', checkPrereq({ type: 'class_feature', feature: 'rage power' }, ctxFor(1), {}).status, 'unmet');
}

// Extra feats add class choice picks.
{
  const s = featTalentSlots([{ slotId: 'L3', name: 'Extra Rage Power', charLevel: 3 }, { slotId: 'L5', name: 'Extra Rage Power', charLevel: 5 },
                             { slotId: 'L1', name: 'Power Attack', charLevel: 1 }], ['fighter', 'barbarian', 'barbarian', 'barbarian', 'barbarian']);
  check('Extra Rage Power twice: two rage power picks', s.map(x => `${x.classId}:${x.rule.key}:${x.classLevel}`).join(), 'barbarian:rage-power:2,barbarian:rage-power:4');
  check('Extra Rogue Talent on a ninja: a ninja trick pick', featTalentSlots([{ slotId: 'L1', name: 'Extra Rogue Talent', charLevel: 1 }], ['ninja'])[0]?.rule.key, 'ninja-trick');
  check('Extra Hex with no witch or shaman: none', featTalentSlots([{ slotId: 'L1', name: 'Extra Hex', charLevel: 1 }], ['fighter']).length, 0);
}

// The effects catalog: every bonus amount appears in its rules text (the spell, magic item, class feature or class option
// named in its `ref`). Amounts at the first level / amount / each form; ones from an ability modifier are skipped.
{
  const [spellsD, itemsD, talentsD] = await Promise.all(['spells', 'magic-items', 'talents'].map(n => fetch(`data/${n}.json`).then(r => r.json())));
  const textOf = ref => (ref.with ? `${textOne(ref)} ${textOne(ref.with)}` : textOne(ref));
  const textOne = ref => {
    if (ref.spell) return [ref.spell, ...(ref.also || [])].map(n => spellsD.find(x => x.name.toLowerCase() === n.toLowerCase())?.description || '').join(' ') || null;
    if (ref.item) return itemsD.find(x => (ref.id ? x.id === ref.id : x.name.toLowerCase() === ref.item.toLowerCase()))?.description;
    if (ref.cls) return classes.find(c => c.id === ref.cls)?.features?.find(f => f.name.startsWith(ref.feature))?.text;
    if (ref.talent) return talentsD.find(t => t.name === ref.talent)?.text;
    return null;
  };
  setEffectMods({});
  const missingRef = [], missingNumber = [];
  for (const buff of BUFFS.filter(x => x.ref)) {
    const text = textOf(buff.ref);
    if (!text) { missingRef.push(buff.name); continue; }
    const amounts = buff.forms ? buff.forms.map((_, i) => i + 1) : [buff.levels ? buff.levels[0] : 1];
    // (At 1st level a bonus equal to the level, like smite's damage, isn't a number the text prints.)
    const nums = new Set(amounts.flatMap(n => buff.bonuses(buffAmount(buff, n), {})).map(x => Math.abs(x.value)).filter(v => v && !(buff.scales && v === 1 && /level/.test(buff.levelName || ''))));
    for (const n of nums) if (!new RegExp(`(^|[^0-9])[+−-]?${n}([^0-9]|$)`).test(text)) missingNumber.push(`${buff.name}: ${n}`);
  }
  check(`effects catalog: every entry's rules text found (${BUFFS.filter(x => x.ref).length} entries)`, missingRef.join(', ') || 'all found', 'all found');
  check('effects catalog: every bonus amount appears in its rules text', missingNumber.join(', ') || 'all found', 'all found');
}

// Magic items you own give their effects while worn (item-effects.js).
{
  const itemsD = await fetch('data/magic-items.json').then(r => r.json());
  const byId = new Map(itemsD.map(x => [x.id, x]));
  const fx = entries => itemBuffs(entries, byId).map(x => `${x.id}:${x.cl}`).join();
  check("bracers of falcon's aim: aspect of the falcon, always", fx([{ id: 'bracers-of-falcons-aim', qty: 1 }]), 'aspect-of-the-falcon:' + (byId.get('bracers-of-falcons-aim').cl || 1));
  check('bracers taken off: nothing', fx([{ id: 'bracers-of-falcons-aim', qty: 1, off: true }]), '');
  check('belt of giant strength +4', fx([{ id: 'belt-of-giant-strength', option: '+4', qty: 1 }]), 'belt-str:4');
  check('boots of speed: haste only when switched on', [fx([{ id: 'boots-of-speed', qty: 1 }]), fx([{ id: 'boots-of-speed', qty: 1, on: ['haste'] }])].join('|'), '|haste:' + byId.get('boots-of-speed').cl);
  check('ioun stone, pink: the pink rhomboid only', fx([{ id: 'ioun-stones', option: 'Pink', qty: 1 }]), 'ioun-pink:' + byId.get('ioun-stones').cl);
  check('ioun stone, clear: nothing counted', fx([{ id: 'ioun-stones', option: 'Clear', qty: 1 }]), '');
  check('belt of physical might: the chosen pair', fx([{ id: 'belt-of-physical-might', option: '+4', qty: 1, pick: 'belt-physical-might-dex-con' }]), 'belt-physical-might-dex-con:4');
  check('rod of alertness: +1 insight initiative; prayer when used', [fx([{ id: 'rod-of-alertness', qty: 1 }]), itemEffects(byId.get('rod-of-alertness')).map(r => r.when ? `${r.key}?` : r.key).join()].join('|'), `mi-rod-of-alertness:${byId.get('rod-of-alertness').cl}|mi-rod-of-alertness,prayer?`);
  check('ring of resistance +2: +2 resistance on each save, like a cloak', effectTotals(itemBuffs([{ id: 'ring-of-resistance', option: '+2', qty: 1 }], byId)).fort, 2);
  check('two rings of protection: both listed (the higher counts by stacking)', effectTotals(itemBuffs([{ id: 'ring-of-protection', option: '+1', qty: 1 }, { id: 'ring-of-protection', option: '+3', qty: 1 }], byId)).ac.deflection, 3);
  check('an item with no bonuses: no effects', itemEffects(byId.get('bag-of-holding') || { name: 'Bag of Holding', id: 'x' }).length, 0);
  check('item effects named for the item', itemBuffs([{ id: 'bracers-of-falcons-aim', qty: 1 }], byId)[0].label, "Bracers of Falcon's Aim: aspect of the falcon");
  // Alignment rules (alignment.js): a paladin is lawful good, a monk lawful, a barbarian not lawful, a druid neutral on
  // one axis, a cleric within one step of her deity (not diagonally).
  {
    const { alignmentRule, alignmentProblems, oneStep } = await import('./alignment.js');
    check('paladin: lawful good only', alignmentRule('Lawful good.').allowed.join(), 'LG');
    check('druid: any neutral', alignmentRule('Any neutral.').allowed.join(), 'NG,LN,N,CN,NE');
    check('barbarian: any nonlawful', alignmentRule('Any nonlawful.').allowed.join(), 'NG,CG,N,CN,NE,CE');
    check('one step: LG-NG yes, LG-N no, N-NE yes', [oneStep('LG', 'NG'), oneStep('LG', 'N'), oneStep('N', 'NE')].join(), 'true,false,true');
    const pal = [{ id: 'paladin', name: 'Paladin', alignment: 'Lawful good.' }];
    check('paladin with no alignment: offered lawful good', alignmentProblems('', pal).map(p => p.fix).join(), 'LG');
    check('paladin who is neutral good: a problem', alignmentProblems('NG', pal).length, 1);
    check('paladin who is lawful good: fine', alignmentProblems('LG', pal).length, 0);
    const cleric = [{ id: 'cleric', name: 'Cleric', alignment: "A cleric's alignment must be within one step of her deity's" }];
    check('cleric of a LG deity: LN fine, N not', [alignmentProblems('LN', cleric, { name: 'Iomedae', alignment: 'LG' }).length,
      alignmentProblems('N', cleric, { name: 'Iomedae', alignment: 'LG' }).length].join(), '0,1');
    check('fighter: any alignment', alignmentProblems('CE', [{ id: 'fighter', name: 'Fighter', alignment: 'Any.' }]).length, 0);
  }
  // Barbed chains: base attack bonus + casting modifier; hydraulic push: caster level + the best mental modifier.
  {
    const { maneuverBonus } = await import('./spell-math.js');
    const ctx = { cl: 5, bab: 3, castMod: 3, mod: { str: 1, int: 0, wis: 3, cha: 4 }, sizeAttack: 0, abilityName: 'Wisdom' };
    const spellList = await fetch('data/spells.json').then(r => r.json());
    const sp = name => spellList.find(x => x.name === name);
    check('maneuver spells: barbed chains, hydraulic push, forceful hand, tsunami, ghost whip',
      ['Barbed Chains', 'Hydraulic Push', 'Forceful Hand', 'Tsunami', 'Ghost Whip'].map(n => maneuverBonus(sp(n), ctx).total).join(), '6,9,14,17,4');
  }
  check('effects catalog ids are unique', new Set(BUFFS.map(x => x.id)).size, BUFFS.length);
  // Special abilities on worn armor and weapons count like items.
  const st = { armorId: 'chain-shirt', armorAbilities: [{ id: 'shadow', name: 'Shadow' }], shieldId: '', shieldAbilities: [{ id: 'slick', name: 'Slick' }],
               weapons: [{ id: 'longsword', abilities: [{ id: 'dueling', name: 'Dueling' }] }, { id: 'dagger', abilities: [{ id: 'dueling', name: 'Dueling', on: ['mi-dueling'] }] }] };
  const ents = abilityEntries(st, new Map([['dagger', { name: 'Dagger' }]]));
  check('ability entries: armor, and each weapon (no shield worn)', ents.map(x => `${x.ref}=${x.where}`).join(), 'armor:0=armor,weapon:0:0=weapon,weapon:1:0=dagger');
  check('shadow armor: +5 Stealth; dueling only where switched on', fx(ents), 'mi-shadow:' + (byId.get('shadow').cl || 1) + ',mi-dueling:' + (byId.get('dueling').cl || 1));
  check('shadow armor named for the armor', itemBuffs(ents, byId)[0].label, 'Shadow (on your armor)');
  // The magic on worn armor and weapons, for the Active effects card (shadow has a bonus, so itemBuffs lists it instead).
  const gm = gearMagic({ ...st, armorEnh: 1, weapons: [{ id: 'dagger', enh: 2, abilities: [{ id: 'flaming', name: 'Flaming' }] }, { id: 'dagger' }] },
    { armor: { name: 'Chain shirt' }, weaponsById: new Map([['dagger', { name: 'Dagger' }]]), itemsById: byId });
  check('gear magic: armor enhancement, weapon enhancement and flaming; a plain dagger has none', gm.join(' | '),
    '+1 Chain shirt: +1 enhancement to armor bonus | +2 Dagger: +2 enhancement on attack and damage, flaming');
  check('brawling armor vs brawling weapon: by id', [itemEffects(byId.get('brawling-armor-and-shield-special-abilities')).length, itemEffects(itemsD.find(x => x.name === 'Brawling' && x.id !== 'brawling-armor-and-shield-special-abilities')).length].join(), '1,0');
}

// Adjustments: items with amounts, conditions and their flags.
{
  check('belt of giant strength +4', effectTotals([{ id: 'belt-str', cl: 4 }]).str, 4);
  check('belt with no amount chosen: its first (+2)', effectTotals([{ id: 'belt-str', cl: 1 }]).str, 2);
  check('shaken: -2 on attacks, saves, skills, checks', [effectTotals([{ id: 'shaken', cl: 1 }]).attack, effectTotals([{ id: 'shaken', cl: 1 }]).will].join(), '-2,-2');
  check('flat-footed flags no Dex to AC', effectTotals([{ id: 'flat-footed', cl: 1 }]).flags.join(), 'noDexAc');
  check('2 negative levels: -10 hp', effectTotals([{ id: 'energy-drained', cl: 2 }]).hp, -10);
  check('shooting into melee: ranged only', [effectTotals([{ id: 'shooting-into-melee', cl: 1 }])['ranged-attack'], effectTotals([{ id: 'shooting-into-melee', cl: 1 }]).attack].join(), '-4,0');
  const human = race('human'), ftr = cls('fighter');
  const st = fx => characterStats({ race: human, cls: ftr, level: 1, baseScores: { str: 10, dex: 16, con: 10, int: 10, wis: 10, cha: 10 }, flexibleChoice: 'str', effects: fx });
  check('flat-footed AC: Dex bonus lost', st(effectTotals([{ id: 'flat-footed', cl: 1 }])).ac, 10);
  check('stunned: -2 and no Dex', st(effectTotals([{ id: 'stunned', cl: 1 }])).ac, 8);
  check('normal AC with Dex 16', st(effectTotals([])).ac, 13);
}

// Which bonuses count: the highest of a type; penalties and dodge/untyped ones always.
{
  const c = countedBonuses([{ type: 'enhancement', value: 4 }, { type: 'enhancement', value: 2 }, { type: 'morale', value: 2 },
                            { type: 'untyped', value: 1 }, { type: 'enhancement', value: -2 }]);
  check('counted bonuses: +4 enh counts, +2 enh not, morale, untyped and penalty do', c.map(x => x.counts ? 'y' : 'n').join(''), 'ynyyy');
}

// Class choices: slots by class level, kinds opening up later, and options taken or too high.
{
  check('barbarian 7: rage powers at 2, 4, 6', talentSlots('barbarian', 7).map(s => s.classLevel).join(), '2,4,6');
  check('witch 1: one hex', talentSlots('witch', 1).length, 1);
  check('bard 6: two versatile performances', talentSlots('bard', 6).length, 2);
  check('wizard: none', talentSlots('wizard', 20).length, 0);
  const rogue = talentSlots('rogue', 10);
  check('rogue 8th slot: rogue talents only', slotKinds(rogue[3]).join(), 'rogue-talent');
  check('rogue 10th slot: advanced talents too', slotKinds(rogue[4]).join(), 'rogue-talent,advanced-rogue-talent');
  const all = [{ id: 'a', kind: 'rage-power', level: null }, { id: 'b', kind: 'rage-power', level: 8 },
               { id: 'c', kind: 'rage-power', level: null, repeatable: true }, { id: 'd', kind: 'hex' }];
  const opts = talentOptions(talentSlots('barbarian', 4)[1], all, { taken: ['a', 'c'] });
  check('options: the slot kind only', opts.length, 3);
  check('taken / too high / repeatable', opts.map(o => o.why || 'ok').join(), 'already taken,needs 8th level,ok');
  const rev = [{ id: 'x', kind: 'revelation', mystery: 'Flame' }, { id: 'y', kind: 'revelation', mystery: 'Bones' }];
  check('paladin 9: mercies at 3, 6, 9', talentSlots('paladin', 9).map(s => s.classLevel).join(), '3,6,9');
  check('unchained monk 5: ki powers 4 and a style strike', talentSlots('monk-unchained', 5).map(s => s.rule.key).join(), 'ki-power,style-strike');
  check('skald 7: 2 rage powers, 2 versatile performances', talentSlots('skald', 7).length, 4);
  // Talented monk (third-party): three edges and two talents at 1st level, numbered apart.
  const tm1 = talentSlots('talented-monk', 1);
  check('talented monk 1: 3 edges, 2 talents', tm1.map(x => x.rule.key).join(), 'edge,edge,edge,talent,talent');
  check('talented monk 1: slot ids apart', tm1.map(x => x.id).slice(0, 3).join(), 'talented-monk|edge|1,talented-monk|edge|1-2,talented-monk|edge|1-3');
  check('talented monk 8: 7 edges, 10 talents', [talentSlots('talented-monk', 8).filter(x => x.rule.key === 'edge').length,
    talentSlots('talented-monk', 8).filter(x => x.rule.key === 'talent').length].join(), '7,10');
  check('talented monk 20: 8 edges, 21 talents, a grand talent', ['edge', 'talent', 'grand'].map(k => talentSlots('talented-monk', 20).filter(x => x.rule.key === k).length).join(), '8,21,1');
  check('talented monk: advanced talents from 10th', slotKinds(talentSlots('talented-monk', 10).filter(x => x.rule.key === 'talent').pop()).join(), 'tm-talent,tm-advanced-talent');
  check('ranger favored enemy: a fixed list', !!ruleOf('ranger|favored-enemy|5').choices.Undead, true);
  const stance = [{ id: 's1', name: 'Accurate Stance (Unchained)', kind: 'rage-power' }, { id: 'f1', name: 'Animal Fury', kind: 'rage-power' },
                  { id: 'f2', name: 'Animal Fury (Unchained)', kind: 'rage-power' }];
  check('core barbarian: no unchained versions', talentOptions(talentSlots('barbarian', 2)[0], stance).map(o => o.talent.id).join(), 'f1');
  check('unchained barbarian: the unchained version only', talentOptions(talentSlots('barbarian-unchained', 2)[0], stance).map(o => o.talent.id).join(), 's1,f2');
  const arch = (text, cls = 'barbarian') => archetypeEffects(cls, [{ name: 'A', features: [{ name: 'F', text }] }]);
  check('archetype: replaces the rage powers gained at 4th, 8th, and 12th levels',
    Object.keys(arch('This replaces the rage powers gained at 4th, 8th, and 12th levels.').replaced['rage-power']).join(), '4,8,12');
  check('archetype: the rage power gained at second level', Object.keys(arch('This replaces the rage power gained at second level.').replaced['rage-power']).join(), '2');
  check('archetype: weapon training 3 and 4', Object.keys(arch('This ability replaces weapon training 3 and 4.', 'fighter').replaced['weapon-training']).join(), '13,17');
  check("archetype: the ranger's second favored enemy", Object.keys(arch("This replaces the ranger's second favored enemy.", 'ranger').replaced['favored-enemy']).join(), '5');
  check('archetype: the 1st-level arcanist exploit', Object.keys(arch('This ability replaces the 1st-level arcanist exploit.', 'arcanist').replaced['arcanist-exploit']).join(), '1');
  check('archetype: replaces versatile performance (all)', Object.keys(arch('This replaces versatile performance.', 'bard').replaced['versatile-performance']).length, 5);
  check('archetype: in place of a rage power is a note, not a replacement',
    [!!arch('She can take Catch Off-Guard in place of a rage power.').replaced['rage-power'], arch('She can take Catch Off-Guard in place of a rage power.').notes['rage-power'].length].join(), 'false,1');
  check('archetype: another feature named in passing replaces nothing',
    Object.keys(arch('This ability replaces metakinesis and infusion specialization.', 'kineticist').replaced).length, 0);
  const shared = [{ id: 'bd', name: 'Brain Drain', kind: 'revelation', mystery: 'Lore' }, { id: 'af1', name: 'Assumed Form (Intrigue)', kind: 'revelation', mystery: 'Intrigue' },
                  { id: 'af2', name: 'Assumed Form (Whimsy)', kind: 'revelation', mystery: 'Whimsy' }, { id: 'zz', name: 'Other', kind: 'revelation', mystery: 'Whimsy' }];
  check("oracle: the mystery's list by name, shared ones and its own version",
    talentOptions(talentSlots('oracle', 1).find(s => s.rule.key === 'revelation'), shared, { mystery: 'Whimsy', revelationNames: ['Brain Drain', 'Assumed Form'] })
      .map(o => o.talent.id).join(), 'bd,af2');
  check('oracle: only the mystery revelations', talentOptions(talentSlots('oracle', 1).find(s => s.rule.key === 'revelation'), rev, { mystery: 'Flame' }).map(o => o.talent.id).join(), 'x');

  // Talented monk edges and talents as numbers (talented-monk.js).
  const tmp = (...names) => names.map(n => ({ name: n, text: '' }));
  const tmFx = (picks, lv, o) => Object.fromEntries(talentedMonkEffects(picks, lv, o).map(e => [e.name, [e, ...(e.more || [])].map(x => `${x.target}:${x.type}:${x.value}`).join(' ')]));
  check('unfettered kata 8, Wis +3: +5 AC', tmFx(tmp('Unfettered Kata'), 8, { mod: { wis: 3 } })['Unfettered kata (talented monk)'], 'ac:untyped:5');
  check('unfettered kata: not in armor', tmFx(tmp('Unfettered Kata', 'Light Armor Kata'), 8, { mod: { wis: 3 }, armorCategory: 'light' })['Unfettered kata (talented monk)'], undefined);
  check('unfettered kata bonus caps at +5', unfetteredBonus(20), 5);
  check('fast movement edge 1st / 6th / 9th / 18th', [1, 6, 9, 18].map(tmFastMovement).join(), '10,20,30,60');
  check('fast movement: not in light armor without the kata', tmFx(tmp('Fast Movement'), 3, { armorCategory: 'light' })['Fast movement (talented monk)'], undefined);
  check('fast movement: light armor kata', tmFx(tmp('Fast Movement', 'Light Armor Kata'), 3, { armorCategory: 'light' })['Fast movement (talented monk)'], 'speed:untyped:10');
  check('medium armor needs medium kata', [armorAllows(tmp('Light Armor Kata'), 'medium'), armorAllows(tmp('Medium Armor Kata'), 'medium')].join(), 'false,true');
  check('iron monk +1 natural armor', tmFx(tmp('Iron Monk'), 1)['Iron monk (talented monk)'], 'ac:natural armor:1');
  check('devoted guardian 7: +3 init', tmFx(tmp('Devoted Guardian'), 7)['Devoted guardian (talented monk)'], 'init:untyped:3');
  check('maneuver training: specialty on CMD', tmFx(tmp('Maneuver Training'), 6, { specialty: 2 })['Maneuver training (talented monk)'], 'cmd:untyped:2');
  check('deadly strikes medium 4th / small 1st / table 2 medium 12th', [deadlyStrikesDie(4), deadlyStrikesDie(1, 'Small'), deadlyStrikesDie(12, 'Medium', false)].join(), '1d8,1d4,1d10');
  check('20/x2 vs 18-20 critical', [simpleCritical({ critical: '20/x2' }), simpleCritical({ critical: '18-20/x2' }), simpleCritical({ critical: 'x3' })].join(), 'true,false,false');
  const styles = [{ name: 'Fighting Style: Monk', weapon_group: 'Monk', text: 'Monk: bo staff, kama, and wushu dart.\n\nrules' },
                  { name: 'Fighting Style: Pirate', weapon_group: 'Pirate', text: 'Pirate: crossbow, cutlass, dagger, hook hand, rapier, and short sword.\n\nrules' }];
  check('fighting style by weapon group', styleWeapon(styles, { id: 'quarterstaff', name: 'Quarterstaff', groups: ['Double', 'Monk'] }), true);
  check('fighting style by the list (pirate: short sword)', styleWeapon(styles, { id: 'short-sword', name: 'Sword, short', groups: ['Blades, light'] }), true);
  check('not a style weapon', styleWeapon(styles, { id: 'longsword', name: 'Longsword', groups: ['Blades, heavy'] }), false);
  check('unarmed with unfettered kata', [styleWeapon(tmp('Unfettered Kata'), { id: 'unarmed-strike', name: 'Unarmed strike' }), styleWeapon([], { id: 'unarmed-strike', name: 'Unarmed strike' })].join(), 'true,false');
  check('talented flurry 1st / 8th / 15th', [tmFlurryBabs([1], 1), tmFlurryBabs([8, 3], 8), tmFlurryBabs([15, 10, 5], 15)].map(x => x.join('/')).join(' '), '1/1 8/8/5/3 15/15/12/8/10/5');
  check('ki pool edge 6, Wis +2: 5 points', talentedMonkDaily(tmp('Ki Pool'), 6, 0, { wis: 2 })[0].max, 5);
  check('stunning fist talent 5 + 4 other levels: 6/day', talentedMonkDaily(tmp('Stunning Fist'), 5, 4, {})[0].max, 6);
  check('granted feats', talentedMonkFeats(tmp('Unfettered Kata', 'Stunning Fist')).join(), 'Improved Unarmed Strike,Stunning Fist');
  check('picks: only the talented monk slots', talentedMonkPicks({ 'talented-monk|edge|1': 'a', 'rogue|rogue-talent|2': 'b' },
    new Map([['a', { name: 'A' }], ['b', { name: 'B' }]])).map(x => x.name).join(), 'A');
}


// Archetype choices: the kensai's chosen weapon, the black blade, diminished spellcasting.
{
  const { blackBlade, archetypeChoiceEffects, kensaiEffects, archetypeChoices } = await import('./archetype-choices.js');
  check('black blade: none before 3rd, +1 at 3rd, +2 at 5th, +5 at 17th', [blackBlade(2), blackBlade(3)?.enh, blackBlade(5)?.enh, blackBlade(17)?.enh].join(), ',1,2,5');
  const magus = cls('magus');
  const fx = archetypeChoiceEffects([{ cls: magus, level: 3 }], { magus: ['magus-kensai'] }, { 'magus-kensai:weapon': 'katana' });
  check('kensai: Weapon Focus with the chosen weapon, proficient', `${fx.feats.map(f => `${f.name}:${f.weapon}`).join()}|${fx.proficient.join()}`, 'Weapon Focus:katana|katana');
  check('black blade chosen at 3rd, not before', [archetypeChoices(['magus-bladebound'], 2).length, archetypeChoices(['magus-bladebound'], 3).length].join(), '0,1');
  // Talented monk adaptive style: each pick its own weapon, which counts as a style weapon and gives proficiency.
  const { choiceSources } = await import('./archetype-choices.js');
  const adTalents = { 'talented-monk|talent|1': 'tm-adaptive-style', 'talented-monk|talent|1-2': 'tm-adaptive-style', 'rogue|rogue-talent|2': 'x' };
  check('adaptive style twice: two sources', choiceSources('talented-monk', {}, adTalents).slice(1).join(), 'talent:tm-adaptive-style,talent:tm-adaptive-style#2');
  check('adaptive style choices', archetypeChoices(choiceSources('talented-monk', {}, adTalents).slice(1), 1).map(c => `${c.id}=${c.label}`).join(' '),
    'talent:tm-adaptive-style:weapon=Adaptive style weapon talent:tm-adaptive-style#2:weapon=Adaptive style weapon 2');
  const adFx = archetypeChoiceEffects([{ cls: { id: 'talented-monk' }, level: 1 }], {}, { 'talent:tm-adaptive-style:weapon': 'kama', 'talent:tm-adaptive-style#2:weapon': 'longsword' }, adTalents);
  check('adaptive style weapons: proficient and picked', [adFx.proficient.join(), adFx.picks.adaptive.join()].join(' '), 'kama,longsword kama,longsword');
  check('adaptive style weapon is a style weapon', styleWeapon([], { id: 'longsword', name: 'Longsword', groups: ['Blades, heavy'] }, ['longsword']), true);
  const k = lv => kensaiEffects([{ cls: magus, level: lv }], { magus: ['magus-kensai'] }, { mod: { int: 4 } }).map(e => `${e.target}:${e.value}`).join();
  check('kensai 1: canny defense +1 (Int up to level); 7: iaijutsu +4 and canny +4', [k(1), k(7)].join('|'), 'ac:1|init:4,ac:4');
  check('kensai in armor: no canny defense', kensaiEffects([{ cls: magus, level: 7 }], { magus: ['magus-kensai'] }, { mod: { int: 4 }, armor: true }).map(e => e.target).join(), 'init');
  const sp = d => spellsPerDay({ cls: magus, level: 7, scores: { str: 10, dex: 10, con: 10, int: 13, wis: 10, cha: 10 }, diminished: d }).rows.map(r => r.total).join();
  // Int 13: high enough for 3rd-level spells, with a bonus 1st-level spell (at Int 10 the magus casts no 1st-level spells at all).
  check('diminished spellcasting: one fewer spell of each level from 1st', `${sp(false)}|${sp(true)}`, '5,5,3,1|5,4,2,0');
  // Weapons class features make (gear): enhancement by class level, masterwork, proficiency.
  const gear = (counts, archetypes, choices, talents) => archetypeChoiceEffects(counts, archetypes, choices, talents).gear
    .map(g => `${g.weapon}+${g.enh}${g.masterwork ? ' mw' : ''}${g.proficient ? ' prof' : ''}${g.material ? ` ${g.material}` : ''}`).join();
  check('black blade at magus 5: +2, masterwork', gear([{ cls: magus, level: 5 }], { magus: ['magus-bladebound'] }, { 'magus-bladebound:blade': 'longsword' }), 'longsword+2 mw');
  check('gunslinger 1: battered pistol, not a gun training pick', [gear([{ cls: cls('gunslinger'), level: 1 }], {}, { 'gunslinger:gunsmith': 'pistol' }),
    archetypeChoiceEffects([{ cls: cls('gunslinger'), level: 1 }], {}, { 'gunslinger:gunsmith': 'pistol' }).picks.gun.length].join('|'), 'pistol+0 prof|0');
  check('steel hound: battered gun from 2nd level', [1, 2].map(lv => gear([{ cls: cls('investigator'), level: lv }], { investigator: ['investigator-steel-hound'] }, { 'investigator-steel-hound:gun': 'musket' })).join('|'), '|musket+0 prof');
  const phantom = lv => gear([{ cls: cls('spiritualist'), level: lv }], { spiritualist: ['spiritualist-phantom-blade'] }, { 'spiritualist-phantom-blade:weapon': 'rapier' });
  check('phantom weapon: +0 (masterwork) at 1st, +1 at 3rd, +3 at 9th, +5 at 17th', [1, 3, 9, 17].map(phantom).join('|'), 'rapier+0 mw|rapier+1 mw|rapier+3 mw|rapier+5 mw');
  const mind = lv => gear([{ cls: magus, level: lv }], { magus: ['magus-mindblade'] }, { 'magus-mindblade:weapon': 'longsword' });
  check('psychic weapon: +1 at 1st, +2 at 3rd, +3 at 6th, +5 at 12th', [1, 3, 6, 12].map(mind).join('|'), 'longsword+1 prof|longsword+2 prof|longsword+3 prof|longsword+5 prof');
  const shadow = lv => gear([{ cls: cls('fighter'), level: lv }], { fighter: ['fighter-gloomblade'] }, { 'fighter-gloomblade:weapon': 'longsword' });
  check('shadow weapon: none at 2nd, +1 at 3rd, +2 at 6th, +5 at 18th', [2, 3, 6, 18].map(shadow).join('|'), '|longsword+1|longsword+2|longsword+5');
  const oracle = (id, lv) => gear([{ cls: cls('oracle'), level: lv }], {}, { [`talent:${id}:weapon`]: 'longsword' }, { 'oracle|revelation|1': id });
  check('ancestral weapon (revelation): +0 at 1st, masterwork at 3rd, +1 at 7th, +3 at 19th', [1, 3, 7, 19].map(lv => oracle('ancestral-weapon', lv)).join('|'),
    'longsword+0 prof|longsword+0 mw prof|longsword+1 mw prof|longsword+3 mw prof');
  check('iron weapon: cold iron at 3rd, adamantine at 11th', [3, 11].map(lv => oracle('iron-weapon', lv)).join('|'), 'longsword+0 prof cold-iron|longsword+1 prof adamantine');
  check('a revelation weapon needs the revelation chosen', gear([{ cls: cls('oracle'), level: 7 }], {}, { 'talent:ancestral-weapon:weapon': 'longsword' }, {}), '');
}

// Slashing Grace and Fencing Grace: Dexterity instead of Strength on damage.
{
  const { graceRow, weaponAttack } = await import('./weapons.js');
  const scimitar = weapon('Scimitar'), rapier = weapon('Rapier'), longsword = weapon('Longsword');
  const mod = { str: 1, dex: 4 };
  check('Slashing Grace with the chosen scimitar: Dex to damage', !!graceRow(scimitar, ['Slashing Grace'], ['scimitar'], mod)?.swapStr, true);
  check('...not another weapon, nor with Str the higher', [graceRow(longsword, ['Slashing Grace'], ['scimitar'], mod), graceRow(scimitar, ['Slashing Grace'], ['scimitar'], { str: 4, dex: 2 })].join(), ',');
  check('Fencing Grace: rapier', !!graceRow(rapier, ['Fencing Grace'], [], mod), true);
  const a = weaponAttack({ weapon: scimitar, bab: [3], mod, haveFeats: ['Slashing Grace'], training: [graceRow(scimitar, ['Slashing Grace'], ['scimitar'], mod)] });
  check('scimitar damage with Slashing Grace: 1d6+4 (attack still Str)', `${a.damage} ${a.attacks[0]}`, '1d6+4 4');
}

// Defensive switches (defense.js).
{
  const { defenseEffects, defenseSwitches, expertiseStep, revelationArmor } = await import('./defense.js');
  const show = list => list.map(e => `${e.target}:${e.type}:${e.value}`).join(', ');
  check('Combat Expertise step: 1, 2 at BAB +4, 3 at +8', [0, 4, 8].map(expertiseStep).join(), '1,2,3');
  check('Combat Expertise at BAB +5: −2 melee and CMB, +2 dodge', show(defenseEffects({ combatExpertise: true }, { bab: 5, haveFeats: ['Combat Expertise'] })),
        'melee-attack:untyped:-2, cmb:untyped:-2, ac:dodge:2');
  check('...but only with the feat', defenseEffects({ combatExpertise: true }, { bab: 5 }).length, 0);
  check('fighting defensively: −4 attacks, +2 dodge (+3 with 3 Acrobatics ranks)', [0, 3].map(a => show(defenseEffects({ fightingDefensively: true }, { acrobatics: a }))).join(' | '),
        'attack:untyped:-4, ac:dodge:2 | attack:untyped:-4, ac:dodge:3');
  check('total defense: +4 dodge (+6 trained), alone', [0, 3].map(a => show(defenseEffects({ totalDefense: true, fightingDefensively: true, combatExpertise: true },
    { acrobatics: a, haveFeats: ['Combat Expertise'] }))).join(' | '), 'ac:dodge:4 | ac:dodge:6');
  check('revelation armor: +4, +6 at 7th, +8 at 11th', [1, 7, 11].map(revelationArmor).join(), '4,6,8');
  check('conjured armor: an armor bonus', show(defenseEffects({ conjured: 'armor-of-bones' }, { conjured: [{ id: 'armor-of-bones', name: 'Armor of Bones', bonus: 6 }] })), 'ac:armor:6');
  check('switches: shield only when one is worn', [defenseSwitches({}).map(s => s.key).join(), defenseSwitches({ shield: 'Buckler' })[0].label].join(' | '),
        'fightingDefensively,totalDefense | Buckler in hand');
  check('spell combat (magus): −2 on attacks; only for a magus', [show(defenseEffects({ spellCombat: true }, { magus: 1 })), defenseEffects({ spellCombat: true }, {}).length].join(' | '), 'attack:untyped:-2 | 0');
  check('mounted charge (cavalier 3+): +4 melee attack; cavalier 2: no switch', [show(defenseEffects({ mountedCharge: true }, { cavalier: 3 })),
    defenseSwitches({ cavalier: 2 }).some(s => s.key === 'mountedCharge')].join(' | '), 'melee-attack:untyped:4 | false');
  check('class switches are attack switches; spell combat concentration text grows at 8th and 14th',
        [defenseSwitches({ magus: 1, cavalier: 3 }).filter(s => s.attack).map(s => s.key).join(), /improved/.test(defenseSwitches({ magus: 8 }).find(s => s.key === 'spellCombat').rows[1][1]),
          /twice/.test(defenseSwitches({ magus: 14 }).find(s => s.key === 'spellCombat').rows[1][1])].join(' | '), 'spellCombat,mountedCharge | true | true');
  const { setCombatSwitch } = await import('./tab-armor.js');
  check('total defense switches off spell combat, and spell combat total defense',
        [JSON.stringify(setCombatSwitch({ spellCombat: true }, 'totalDefense', true).spellCombat), JSON.stringify(setCombatSwitch({ totalDefense: true }, 'spellCombat', true).totalDefense)].join(), 'false,false');
}

// Natural attacks read from class feature texts (natural-attacks.js).
{
  const { naturalAttacks, naturalAttackRows } = await import('./natural-attacks.js');
  const data = { bloodlines: await fetch('data/bloodlines.json').then(r => r.json()), talents: await fetch('data/talents.json').then(r => r.json()) };
  const show = list => list.map(a => `${a.count} ${a.name} ${a.dice}${a.extra.length ? ` ${a.extra.join(' ')}` : ''}${a.when ? ` (${a.when})` : ''}${a.choose ? ' (choose)' : ''}`).join('; ');
  const bl = id => data.bloodlines.find(b => b.id === id);
  const power = (id, name) => bl(id).powers.find(p => p.name === name).text;
  const abyssal = power('sorcerer-abyssal', 'Claws');
  check('abyssal claws: 2 × 1d4 at 1st, 1d6 at 7th, +1d6 fire at 11th', [1, 7, 11].map(lv => show(naturalAttacks(abyssal, lv))).join(' | '),
    '2 Claw 1d4 | 2 Claw 1d6 | 2 Claw 1d6 +1d6 fire');
  check('abyssal claws, Small: 1d3 at 1st', show(naturalAttacks(abyssal, 1, { small: true })), '2 Claw 1d3');
  check('draconic bloodrager claws at 12th: 1d8, +1d6 energy', show(naturalAttacks(power('bloodrager-draconic', 'Claws'), 12)), '2 Claw 1d8 +1d6 energy');
  check('naga poison fangs: the poison is not a bite', naturalAttacks(power('bloodrager-naga', 'Poison Fangs'), 12).length, 0);
  const talent = id => data.talents.find(t => t.id === id).text;
  check('feral mutagen: a bite and two claws with the mutagen', show(naturalAttacks(talent('feral-mutagen'), 2)), '1 Bite 1d8 (with your mutagen); 2 Claw 1d6 (with your mutagen)');
  check('feral shifting: a bite or two claws', show(naturalAttacks(talent('feral-shifting'), 1)), '1 Bite 1d6 (choose); 2 Claw 1d4 (choose)');
  check('animal fury: bite while raging, Small 1d3', show(naturalAttacks(talent('animal-fury'), 1, { small: true })), '1 Bite 1d3 (while raging)');
  check("beast's gift (allies only): none", naturalAttacks(talent('beasts-gift'), 10).length, 0);
  const shifter = cls('shifter').features.find(f => f.name === 'Shifter Claws').text;
  check('shifter claws: 1d4, 1d6 at 7th, 1d8 at 11th, 1d10 at 13th', [1, 7, 11, 13].map(lv => naturalAttacks(shifter, lv)[0].dice).join(), '1d4,1d6,1d8,1d10');
  const bite = naturalAttacks(cls('dragon-disciple').features.find(f => f.name === 'Dragon Bite').text, 2)[0];
  check('dragon bite: 1d6 with 1½ × Strength', `${bite.dice} x${bite.strMult}`, '1d6 x1.5');
  const biteText = cls('dragon-disciple').features.find(f => f.name === 'Dragon Bite').text;
  check('dragon bite: +1d6 energy from 6th level ("upon reaching")', [naturalAttacks(biteText, 5)[0].extra.join(), naturalAttacks(biteText, 6)[0].extra.join()].join('|'), '|+1d6 energy');
  check('rows: dragon bite +4 Str → 1d6+6; claws are two attacks', [naturalAttackRows([{ attack: bite, from: 'Dragon Bite' }], { melee: 7, str: 4 })[0].dice,
    naturalAttackRows([{ attack: naturalAttacks(abyssal, 1)[0], from: 'Claws' }], { melee: 7, str: 4 })[0].count].join(), '1d6+6,2');
}

// Alternate racial traits from Archives of Nethys name what they replace in `replaces`.
{
  const he = race('half-elf');
  const blended = (he.alternate_traits || []).find(a => a.name === 'Blended View');
  check('Blended View (Blood of Shadows) is a half-elf alternate trait', blended?.source, 'Blood of Shadows');
  check('Blended View replaces multitalented, not keen senses (its text names keen senses for elves)', replacedTraits(he, blended).join(), 'Multitalented');
  check('Blended View: darkvision 60 ft. and low-light vision', raceWithAlternates(he, ['Blended View']).senses.join(), 'low-light vision,darkvision 60 ft.');
}

// Free gear, weapons and magic items cost no gold.
{
  check('free weapon costs nothing', weaponCost({ name: 'Longsword', price_gp: 15, weight_lbs: 4, group: 'one-handed' }, { enh: 1, free: true }), 0);
  check('free magic item costs nothing', magicItemTotals([{ id: 'x', qty: 1, free: true }], new Map([['x', { name: 'X', price_gp: 4000 }]])).cost, 0);
}

// More class features counted: duelist, mesmerist, stalwart defender; magus armor proficiency.
{
  const fx = (id, lv, opts) => classFeatureEffects([{ cls: cls(id), level: lv }], opts).map(e => `${e.name}:${e.value}`).join();
  check('duelist 8, Int +3, no armor: reaction +4, canny +3, grace +2', fx('duelist', 8, { mod: { int: 3 } }), 'Improved reaction (duelist):4,Canny defense (duelist, with a melee weapon):3,Grace (duelist):2');
  check('mesmerist 4, Cha +3: Bluff +2, Will +3', fx('mesmerist', 4, { mod: { cha: 3 } }), 'Consummate liar (mesmerist):2,Towering ego (mesmerist):3');
  check('stalwart defender 7: +3 dodge AC', fx('stalwart-defender', 7, {}), 'AC bonus (stalwart defender):3');
  check('magus 7: medium armor proficiency; 6: not', [grantedFeats(cls('magus'), 7, ['Armor Proficiency, Medium']).join(), grantedFeats(cls('magus'), 6, ['Armor Proficiency, Medium']).join()].join('|'), 'Armor Proficiency, Medium|');
}

// Batch two: dragon disciple, paladin damage reduction, situational notes, skill access, medium spirits.
{
  const { classAbilityBoosts } = await import('./rules.js');
  const { classDamageReduction: dr, situationalBonuses: sit, skillAccess, classFeatureEffects: cfe } = await import('./class-features.js');
  const ddc = cls('dragon-disciple');
  check('dragon disciple 8: Str +4, Con +2, Int +2', Object.entries(classAbilityBoosts([{ cls: ddc, level: 8 }])).filter(([, v]) => v).map(([a, v]) => `${a}${v}`).join(), 'str4,con2,int2');
  check('dragon disciple 4: natural armor +2', cfe([{ cls: ddc, level: 4 }], {}).find(e => e.name.startsWith('Natural armor'))?.value, 2);
  check('natural armor increase stacks with racial natural armor, not on touch', JSON.stringify((({ ac, touch }) => ({ ac, touch }))(acWithEffects({ natural: 2 }, { 'natural armor increase': 1 }))), '{"ac":13,"touch":10}');
  check('paladin 17: DR 5/evil; 20: DR 10/evil', [dr([{ cls: cls('paladin'), level: 17 }])[0]?.value, dr([{ cls: cls('paladin'), level: 20 }])[0]?.value].join(), '5,10');
  check('druid 5, Cha +2: wild empathy d20 + 7', (sit([{ cls: cls('druid'), level: 5 }], { cha: 2 }).skills.Diplomacy || []).join(), 'Wild empathy (to influence an animal): d20 + 7 (class level + Charisma modifier).');
  check('bard 10: Use Magic Device untrained; bard 9 not', [skillAccess([{ cls: cls('bard'), level: 10 }]).untrained('Use Magic Device'), skillAccess([{ cls: cls('bard'), level: 9 }]).untrained('Use Magic Device')].join(), 'true,false');
  check('bard 16: all class skills', skillAccess([{ cls: cls('bard'), level: 16 }]).allClass, true);
  check('medium 8 channeling a guardian: +3 AC, Fort, Ref', effectTotals([{ id: 'medium-spirit-guardian', cl: 8 }]).ac.untyped + ',' + effectTotals([{ id: 'medium-spirit-guardian', cl: 8 }]).fort, '3,3');
}

// Batch three: class attacks, gun and finesse training, class weapon dice, class choices.
{
  const { classAttacks, weaponTraining: wt, classWeaponDice } = await import('./class-features.js');
  const { archetypeChoiceEffects: ace } = await import('./archetype-choices.js');
  const ca = (list, o) => classAttacks(list.map(([id, level]) => ({ cls: cls(id), level })), o).map(c => `${c.name}:${c.attack ?? '-'}:${c.dice}`).join();
  // (The assassin's death attack, from 1st level, is its own row with no dice.)
  check('rogue 5 / assassin 3: sneak attack 3d6 + 2d6 = 5d6', ca([['rogue', 5], ['assassin', 3]], {}), 'Sneak attack:-:5d6,Death attack:-:');
  check('alchemist 5, BAB 3, Dex +2, Int +3: bomb +6, 3d6+3', ca([['alchemist', 5]], { bab: [3], mod: { dex: 2, int: 3 } }), 'Bomb:6:3d6+3');
  // Chosen powers' attacks and damage, read from their text (powerAttack): a 5th-level wizard with Int +4.
  {
    const { powerAttack } = await import('./class-features.js');
    const paths = await fetch('data/class-paths.json').then(r => r.json());
    const doms = await fetch('data/domains.json').then(r => r.json());
    const pw = (list, from, name) => list.filter(x => x.name === from).flatMap(x => x.powers || []).find(x => x.name === name);
    const o = { level: 5, mod: { str: 1, dex: 2, int: 4, wis: 3 }, melee: 3, ranged: 4 };
    const show = r => (r ? `${r.attack ?? '-'}:${r.dice || '-'}:${r.note}` : 'none');
    check('force missile: no attack roll, 1d4 + intense spells', show(powerAttack(pw(paths, 'Evocation', 'Force Missile'), o)), '-:1d4+2:hits automatically');
    check('grave touch: a melee touch attack, no damage', show(powerAttack(pw(paths, 'Necromancy', 'Grave Touch'), o)), '3:-:melee touch');
    check('acid dart: ranged touch, 1d6 + 1 per two levels', show(powerAttack(pw(paths, 'Conjuration', 'Acid Dart'), o)), '4:1d6+2:ranged touch · acid');
    check('fire jet: no attack roll, Reflex half at 10 + 2 + Int', show(powerAttack(pw(paths, 'Fire', 'Fire Jet'), o)), '-:1d6+2:no attack roll · fire · DC 16 Reflex half');
    check('cleric fire bolt: ranged touch 1d6 + 1 per two levels', show(powerAttack(pw(doms, 'Fire', 'Fire Bolt'), o)), '4:1d6+2:ranged touch · fire');
    check('calming touch: heals 1d6 + cleric level', `${show(powerAttack(pw(doms, 'Community', 'Calming Touch'), o))} ${powerAttack(pw(doms, 'Community', 'Calming Touch'), o).heal}`, '-:1d6+5:heals · nonlethal true');
    check('freezing shards: piercing and cold rolled together', show(powerAttack(pw(paths, 'Ice', 'Freezing Shards'), o)), '-:1d4+1d6+2:no attack roll · piercing and cold · DC 16 Reflex half');
    const bls = await fetch('data/bloodlines.json').then(r => r.json());
    const sorc = { ...o, mod: { ...o.mod, cha: 3 } };
    check('elemental strikes: extra damage on your attacks', `${show(powerAttack(pw(bls, 'Elemental', 'Elemental Strikes'), sorc))} ${powerAttack(pw(bls, 'Elemental', 'Elemental Strikes'), sorc).extra}`, '-:1d6:extra damage on your attacks true');
    check('draconic breath weapon: 1d6 per sorcerer level, Reflex half', show(powerAttack(bls.find(b => b.name === 'Draconic' && b.powers.some(x => /per sorcerer level/.test(x.text))).powers.find(x => x.name === 'Breath Weapon'), sorc)), '-:5d6:no attack roll · DC 15 Reflex half');
    check('draconic claws: a natural attack, counted elsewhere', show(powerAttack(pw(bls, 'Draconic', 'Claws'), sorc)), 'none');
    check('fast healing for 1d4 rounds: nothing to roll', show(powerAttack(pw(paths, 'Nature', 'Spirit of Nature'), o)), 'none');
    check('intense spells (a passive bonus): not an attack', show(powerAttack(pw(paths, 'Evocation', 'Intense Spells'), o)), 'none');
  }
  check('kineticist 5, BAB 3, Deadly Aim and Point-Blank Shot: −1+1 attack, +2+1 damage', ca([['kineticist', 5]], { bab: [3], mod: { dex: 2, con: 3 }, combat: { deadlyAim: true, pointBlank: true } }), 'Kinetic blast (physical):5:3d6+9,Kinetic blast (energy):5:3d6+4');
  check('kineticist 9, BAB 6: Deadly Aim −2/+4', ca([['kineticist', 9]], { bab: [6], mod: { dex: 0, con: 0 }, combat: { deadlyAim: true } }), 'Kinetic blast (physical):4:5d6+9,Kinetic blast (energy):4:5d6+4');
  check('alchemist 5, BAB 3, Point-Blank Shot: bomb +7, 3d6+4', ca([['alchemist', 5]], { bab: [3], mod: { dex: 2, int: 3 }, combat: { pointBlank: true } }), 'Bomb:7:3d6+4');
  check('kineticist 5, Con +3: blasts 3d6+6 and 3d6+1', ca([['kineticist', 5]], { bab: [3], mod: { dex: 2, con: 3 } }), 'Kinetic blast (physical):5:3d6+6,Kinetic blast (energy):5:3d6+1');
  const pistol = { id: 'pistol', firearm: true, group: 'ranged' };
  check('gun training: Dex on damage only, with the chosen firearm', JSON.stringify(wt([{ cls: cls('gunslinger'), level: 5 }], pistol, [], { mod: { dex: 4 }, picks: { gun: ['pistol'] } })), '[{"label":"Gun training (Dexterity on damage)","value":4,"on":"damage"}]');
  const g = ace([{ cls: cls('gunslinger'), level: 9 }], {}, { 'gunslinger:gun1': 'pistol', 'gunslinger:gun2': 'musket' });
  check('gunslinger 9: two firearms chosen', g.picks.gun.join(), 'pistol,musket');
  const w = ace([{ cls: cls('warpriest'), level: 1 }], {}, { 'warpriest:focus': 'longsword' });
  check('warpriest focus weapon: Weapon Focus with it', w.feats.map(f => `${f.name}:${f.weapon}`).join(), 'Weapon Focus:longsword');
  check('warpriest 10: sacred weapon 1d10 with the focus weapon', classWeaponDice([{ cls: cls('warpriest'), level: 10 }], { id: 'longsword' }, { focus: 'longsword' })?.dice, '1d10');
  check('brawler 5: close weapon 1d6', classWeaponDice([{ cls: cls('brawler'), level: 5 }], { id: 'punching-dagger', groups: ['Close'] })?.dice, '1d6');
  const rapier = { id: 'rapier', name: 'Rapier', group: 'one-handed', finesse: true, damage: { m: '1d6' }, type: 'P' };
  const atk = weaponAttack({ weapon: rapier, entry: {}, bab: [3], mod: { str: 1, dex: 4 }, haveFeats: ['Weapon Finesse'], training: [{ label: 'Finesse training', value: 0, swapStr: true }] });
  check('finesse training: Dex to damage with the rapier', atk.damage, '1d6+4');
  const sacred = weaponAttack({ weapon: { id: 'dagger', name: 'Dagger', group: 'light', damage: { m: '1d4' } }, entry: {}, bab: [3], mod: { str: 0, dex: 0 }, minDice: '1d8' });
  check('a bigger class die replaces the weapon die', sacred.damage, '1d8');
}

// Batch four: how each class feature is handled (feature-coverage.js), skald DR, duelist precise strike, notes.
{
  const { featureHandling } = await import('./feature-coverage.js');
  const { classDamageReduction: dr, weaponTraining: wt, situationalBonuses: sit } = await import('./class-features.js');
  check('feature tags', ['rogue:Sneak attack +3d6', 'ranger:1st favored enemy', 'barbarian:Rage power', 'assassin:+2 save bonus against poison', 'monk:A feature no list names', 'cleric:channel energy 3d6', 'wizard:Scribe Scroll', 'druid:Wild shape (2/day)']
    .map(x => featureHandling(...x.split(':'))).join(), 'roll,choice,choice,note,text,roll,feat,effect');
  check('skald 14: DR 2/-', dr([{ cls: cls('skald'), level: 14 }])[0]?.value, 2);
  check('duelist 5: precise strike +5 damage with a rapier', wt([{ cls: cls('duelist'), level: 5 }], { id: 'rapier', group: 'one-handed', type: 'P' }).map(t => `${t.value}:${t.on}`).join(), '5:damage');
  check('summoner 12: shield ally +4 on AC note', sit([{ cls: cls('summoner'), level: 12 }]).ac.join().includes('+4 shield'), true);
}

// Eidolon (eidolon.js) and kineticist elements.
{
  const { eidolonStats, evolutionAttack } = await import('./eidolon.js');
  const { talentOptions: to } = await import('./talents.js');
  const { classAttacks: kca, classDamageReduction: kdr, classFeatureEffects: kfe } = await import('./class-features.js');
  const [eid, paths, kin, tal] = await Promise.all(['eidolons', 'class-paths', 'kineticist-elements', 'talents'].map(n => fetch(`data/${n}.json`).then(r => r.json())));
  const biped = paths.find(p => p.id === 'base-form-summoner-biped');
  const st = eidolonStats({ level: 5, form: biped, chosen: [{ id: 'bite' }, { id: 'ability-increase', choice: 'str' }, { id: 'improved-natural-armor' }], increases: ['str'],
                            table: eid.tables.summoner, evolutions: eid.evolutions.summoner });
  check('eidolon (summoner 5, biped): Str 21, AC 20, hp 26, 4 of 8 points', [st.scores.str, st.ac, st.hp, st.used, st.pool].join(), '21,20,26,4,8');
  check('eidolon attacks: 2 claws and a bite at +9', st.attacks.map(a => `${a.count}${a.name}${a.bonus}:${a.damage}`).join(), '2claw9:1d4+5,1bite9:1d6+5');
  const large = eidolonStats({ level: 8, form: biped, chosen: [{ id: 'large' }], table: eid.tables.summoner, evolutions: eid.evolutions.summoner });
  // Biped Str 16 + 3 (the summoner 8 table's Str/Dex bonus) + 8 for Large.
  check('Large eidolon: Str +8 and its claws 1d6', [large.size, large.scores.str, large.attacks[0].damage.split('+')[0]].join(), 'Large,27,1d6');
  check('every evolution with damage dice reads as an attack', eid.evolutions.summoner.filter(e => /points? of damage \(\d+d\d+ if Large/.test(e.text)).every(e => evolutionAttack(e) || /grappl|overrun/i.test(e.text)), true);
  const earth = kin.find(e => e.id === 'element-earth');
  check('earth element: Climb and Knowledge (dungeoneering), earth blast, flesh of stone', [earth.class_skills.join('/'), earth.blasts.map(b => b.name).join(), earth.defense.name].join('|'), 'Climb/Knowledge (dungeoneering)|Earth Blast|Flesh of Stone');
  check('kineticist 6 earth: DR 3/adamantine', kdr([{ cls: cls('kineticist'), level: 6 }], { element: 'earth' }).map(d => `${d.value}/${d.against}`).join(), '3/adamantine');
  check('kineticist 6 water: shroud of water +5 armor', kfe([{ cls: cls('kineticist'), level: 6 }], { element: 'water' }).find(e => e.name.startsWith('Shroud'))?.value, 5);
  check('kineticist fire blast (energy): half Con', kca([{ cls: cls('kineticist'), level: 3 }], { bab: [2], mod: { dex: 2, con: 4 }, blasts: kin.find(e => e.id === 'element-fire').blasts }).map(c => c.dice).join(), '2d6+2');
  const slot = { rule: { kinds: ['wild-talent'] }, classId: 'kineticist', classLevel: 6 };
  const geo = to(slot, tal, { elements: ['earth'] });
  check('wild talents of another element say which element they need', geo.find(o => o.talent.name === 'Basic Pyrokinesis')?.why, 'needs the fire element');
  check('a universal or earth wild talent can be taken', [geo.find(o => o.talent.name === 'Basic Geokinesis')?.why].join(), '');
  const { basicWildTalent, withBasicTalent } = await import('./talents.js');
  check('every element has its basic wild talent', kin.map(e => basicWildTalent(e, tal)?.name).join(),
    kin.map(e => `Basic ${{ aether: 'Telekinesis', air: 'Aerokinesis', earth: 'Geokinesis', fire: 'Pyrokinesis', void: 'Chaokinesis', water: 'Hydrokinesis', wood: 'Phytokinesis' }[e.name.toLowerCase()]}`).join());
  const aether = withBasicTalent(kin.find(e => e.id === 'element-aether'), tal);
  check('aether powers: blast, then basic telekinesis (1st), then force ward', aether.powers.map(p => `${p.name.replace(/ \(.*/, '')}@${p.level}`).join(),
    'Telekinetic Blast@1,Basic Telekinesis@1,Force Ward@2');
  check('adding the basic talent twice adds it once', withBasicTalent(aether, tal).powers.length, aether.powers.length);
  const { invocationSpells, invocationTalents } = await import('./talents.js');
  const featData = await fetch('data/feats.json').then(r => r.json());
  const inv = invocationSpells(featData.find(f => f.name === 'Kinetic Invocation').benefit);
  check('Kinetic Invocation: 5 aether spells, telekinetic charge 4th level with 2 burn', `${inv.filter(x => x.element === 'aether').length} ${JSON.stringify(inv.find(x => x.name === 'Telekinetic Charge'))}`,
    '5 {"element":"aether","name":"Telekinetic Charge","level":4,"burn":2,"note":""}');
  check('Kinetic Invocation names as on the Spells tab', inv.find(x => x.element === 'fire').name, 'Blessing of the Salamander');
  check('Kinetic Invocation: every element has spells; notes kept', `${new Set(inv.map(x => x.element)).size} ${inv.find(x => x.name === 'Statue').note} ${inv.find(x => x.name === 'Statue').burn}`, '7 self only 0');
  const invTal = invocationTalents(featData.find(f => f.name === 'Kinetic Invocation').benefit);
  const rev = invTal.find(t => t.name === 'Kinetic Reverberation');
  check('kinetic reverberation: an aether wild talent from 4th level, with its spell', `${rev.kind} ${rev.level} ${rev.spellId} ${rev.text.split('\n')[0]}`, 'wild-talent 4 kinetic-reverberation Element aether; Type utility (Sp); Level 2; Burn 1');
  const withInv = [...tal, ...invTal];
  const util4 = { rule: { kinds: ['wild-talent'] }, classId: 'kineticist', classLevel: 4 };
  check('invocation spells only with the feat', `${to(util4, withInv, { elements: ['aether'] }).some(o => o.talent.invocation)} ${to(util4, withInv, { elements: ['aether'], invocation: true }).find(o => o.talent.id === rev.id)?.why}`, 'false ');
  check('an invocation spell of another element or too high a level says why', [to(util4, withInv, { elements: ['aether'], invocation: true }).find(o => o.talent.name === 'Etheric Shards')?.why,
    to(util4, withInv, { elements: ['aether'], invocation: true }).find(o => o.talent.name === 'Air Step')?.why].join('|'), 'needs 10th level|needs the air element');
  const { burnState, sizeBonusText } = await import('./burn.js');
  const bs = (kin, con, lv, b) => { const s = burnState(kin, con, lv, b); return `${s.max} ${s.perRound} ${s.nonlethal} +${s.overflow.attack}/+${s.overflow.damage} [${s.sizeBonus}] ${s.ignoreCrit}%`; };
  check('kineticist 1, Con +2, no burn: max 5, 1 a round, no overflow yet', bs(1, 2, 1, 0), '5 1 0 +0/+0 [] 0%');
  check('kineticist 5, 2 burn: 10 nonlethal, overflow capped at +1/+2', bs(5, 3, 5, 2), '6 1 10 +1/+2 [] 0%');
  check('kineticist 9, 3 burn: 3 a round, overflow +3/+6, +2/+2 size, 15% crit', bs(9, 4, 9, 3), '7 3 27 +3/+6 [2,2] 15%');
  check('kineticist 12: 4 a round; 11th with 5 burn: +4/+2/+2', `${burnState(12, 0, 12, 0).perRound} ${burnState(11, 4, 11, 5).sizeBonus}`, '4 4,2,2');
  check('kineticist 16 with 7 burn: +6/+4/+2 size', sizeBonusText(burnState(16, 5, 16, 7).sizeBonus), '+6 size bonus to one physical ability score, +4 to a second and +2 to the third');
  check('not a kineticist: no burn', burnState(0, 2, 5, 0), null);
  const { infusionSpecialization, infusionBurn, infusionCosts } = await import('./burn.js');
  check('infusion specialization: 0 before 5th, 1 at 5th, +1 at 8th, 11th, 14th, 17th, 20th',
        [4, 5, 7, 8, 11, 14, 17, 20].map(infusionSpecialization).join(), '0,1,1,2,3,4,5,6');
  check('infusion burn: combined, less specialization, never below 0', [infusionBurn([1], 5), infusionBurn([1, 2], 5), infusionBurn([1], 4), infusionBurn([2], 11)].join(), '0,2,1,0');
  check('infusion costs: read from the talent text, utility talents left out',
        JSON.stringify(infusionCosts([{ name: 'Kinetic Fist Infusion', kind: 'infusion', text: 'Element universal; Type form infusion; Level 1; Burn 1' },
          { name: 'Pushing Infusion', kind: 'infusion', text: 'Level 1; Burn 1' }, { name: 'Basic Telekinesis', kind: 'utility', text: 'Burn 0' }], 5)),
        '[{"name":"Kinetic Fist","burn":1,"after":0},{"name":"Pushing","burn":1,"after":0}]');
  const g = kin => { const s = burnState(kin, 2, kin, 0); return `${s.gather.move}/${s.gather.full} [${s.metakinesis.map(m => `${m.name}:${m.burn}`)}] buffer ${s.bufferMax} composite ${s.compositeCut}`; };
  check('kineticist 4: gather power 1/2, no metakinesis, no buffer', g(4), '1/2 [] buffer 0 composite 0');
  check('kineticist 6: empower, internal buffer 1', g(6), '1/2 [empower:1] buffer 1 composite 0');
  check('kineticist 11: supercharge 2/3, maximize, buffer 2', g(11), '2/3 [empower:1,maximize:2] buffer 2 composite 0');
  check('kineticist 17: all four metakineses, buffer 3, composite specialization', g(17), '2/3 [empower:1,maximize:2,quicken:3,double blast:4] buffer 3 composite 1');
  {
    const { elementalDefense: ed } = await import('./burn.js');
    check('force ward 5: 5 temp HP; 2 burn: 9, regaining 2', [ed('aether', 5, 5).tempMax, ed('aether', 5, 5, 2).tempMax, ed('aether', 5, 5, 2).regen].join(), '5,9,2');
    check('enveloping winds 7: 25%; at most 75%', [ed('air', 7).miss, ed('air', 7, 7, 20).miss, ed('air', 7, 7, 20).extra].join(), '25,75,10');
    check('flesh of stone 6: DR 3; burn up to DR 6', [ed('earth', 6).dr, ed('earth', 6, 6, 9).dr].join(), '3,6');
    check('searing flesh 8: 2; seven burn at most: 16', [ed('fire', 8).damage, ed('fire', 8, 8, 9).damage, ed('fire', 3).damage].join(), '2,16,1');
    check('shroud of water 6: +5 armor, +3 shield; burn +2 at most', [ed('water', 6).armor, ed('water', 6).shield, ed('water', 6, 6, 5).armor, ed('water', 6, 6, 5).shield].join(), '5,3,7,4');
    check('flesh of wood 2: burn to +2; 17th: +7', [ed('wood', 2, 2, 5).natural, ed('wood', 17, 17, 9).natural].join(), '2,7');
    check('emptiness with 1 burn: resist 4, 10%, +2 Will', ['resist', 'ignoreCrit', 'will'].map(k => ed('void', 4, 4, 1)[k]).join(), '4,10,2');
    check('no defense at 1st level', ed('aether', 1), null);
    const { blastPlan, blastPlanText, tidyBlastPlan, burnState: bst } = await import('./burn.js');
    const inf = (id, type, burn, save = 'none', blasts = 'any') => ({ id, name: id.replace(/-infusion$/, '').replace(/-/g, ' ') + ' Infusion', kind: 'infusion',
      text: `Element universal; Type ${type} infusion; Level 1; Burn ${burn}
Associated Blasts ${blasts}
Saving Throw ${save}

It does a thing. More.` });
    const tal = [inf('extended-range-infusion', 'form', 1), inf('focused-blast-infusion', 'form', 2), inf('wall', 'form', 3, 'Reflex half'),
      inf('entangling', 'substance', 2, 'Reflex negates'), inf('burning', 'substance', 1, 'Reflex negates', 'fire, plasma'), inf('kinetic-fist-infusion', 'form', 1)];
    const bp = (plan, kin = 5) => blastPlan(plan, { kin, talents: tal, bs: bst(kin, 4, kin, 0), dex: 3, con: 4, blast: 'Telekinetic Blast' });
    check('blast plan: options fit the blast (no kinetic fist, no fire-only)', [bp({}).options.form.map(f => f.id).join(), bp({}).options.substance.map(f => f.id).join()].join('|'), 'extended-range-infusion,focused-blast-infusion,wall|entangling');
    check('blast plan 5: extended range + entangling = 3 − 1 specialization; empower +1; gather a move −1', [bp({ form: 'extended-range-infusion', substance: 'entangling', meta: ['empower'] }).burn,
      bp({ form: 'extended-range-infusion', substance: 'entangling', meta: ['empower'], gather: 1 }).burn].join(), '3,2');
    check('blast plan: gather never below 0; range 120 ft.', [bp({ form: 'extended-range-infusion', gather: 2 }).burn, bp({ form: 'extended-range-infusion' }).range].join(), '0,120 ft.');
    check('focused blast +3: attack +3, burn 2+4−1', [bp({ form: 'focused-blast-infusion', focus: 3 }).attack, bp({ form: 'focused-blast-infusion', focus: 3 }).burn].join(), '3,5');
    check('wall: no attack roll, DC 10+2+Dex 3; entangling DC uses Con', JSON.stringify([bp({ form: 'wall', substance: 'entangling' }).noAttack, bp({ form: 'wall', substance: 'entangling' }).saves.map(x => x.dc)]), '[true,[15,16]]');
    check('blast plan: maximize needs 9th level; over the round limit', [bp({ meta: ['maximize'] }).maximize, bp({ form: 'wall', substance: 'entangling' }).overLimit].join(), 'false,true');
    check('blast plan text', blastPlanText(bp({ form: 'focused-blast-infusion', focus: 2, meta: ['empower'], gather: 1 })), 'focused blast +2, empower, gather power −1 · 3 burn');
    check('tidy blast plan', JSON.stringify(tidyBlastPlan({ form: 5, meta: ['empower', 'x'], gather: 3, focus: 9 })), '{"form":"","substance":"","meta":["empower"],"gather":0,"focus":5}');
    const { rollDamage: rd } = await import('./dice.js');
    check('empowered damage: ×1.5 rounded down', rd('2d6+3', () => 3, 1, 1.5).text, '2d6 (3, 3) + 3 = 9 × 1.5 = 13');
    const { forceWardTemps: fwt } = await import('./burn.js');
    const tmp = [{ id: 'aid', name: 'Aid', amount: 6 }, { id: 'force-ward', name: 'Force ward', amount: 2 }];
    check('force ward: fill puts it first, at its max', JSON.stringify(fwt(tmp, 5, Infinity).map(t => `${t.id}:${t.amount}`)), '["force-ward:5","aid:6"]');
    check('force ward: recover 3 up to 4; a lower max cuts it; 0 drops it', [fwt(tmp, 4, 3)[0].amount, fwt(tmp, 1, 0)[0].amount, fwt(tmp, 0, 5).length].join(), '4,1,1');
  }
  check('burn state carries the infusion specialization cut', [burnState(4, 2, 4, 0).infusionCut, burnState(8, 2, 8, 0).infusionCut].join(), '0,2');
  const fist = lv => kca([{ cls: cls('kineticist'), level: lv }], { bab: [3], mod: { dex: 2, con: 4 }, blasts: kin.find(e => e.id === 'element-aether').blasts,
    talents: ['Kinetic Fist Infusion'], overflow: burnState(lv, 4, lv, 2).overflow }).find(c => c.name === 'Kinetic fist');
  check('kinetic fist: 1d6 per 3 blast dice, at least 1d6, no Con or overflow', [fist(1).dice, fist(5).dice, fist(11).dice, fist(17).dice, fist(5).attack].join(), '1d6,1d6,2d6,3d6,');
  check('kinetic fist: burn 1 before 5th level, 0 after infusion specialization', [/burn 1 /.test(fist(4).note), /burn 0 \(1, less infusion specialization\)/.test(fist(5).note)].join(), 'true,true');
  const row = (id, level, name, mod = {}, more = []) => { const r = kca([{ cls: cls(id), level }, ...more], { bab: [level], mod }).find(c => c.name === name); return r ? `${r.dice || r.dc}` : 'none'; };
  check('dragon disciple 3 (sorcerer 5), Cha +4: breath weapon 8d6, Reflex DC 18', [row('dragon-disciple', 3, 'Breath weapon', { cha: 4 }, [{ cls: cls('sorcerer'), level: 5 }]),
    /Reflex DC 18/.test(kca([{ cls: cls('dragon-disciple'), level: 3 }, { cls: cls('sorcerer'), level: 5 }], { mod: { cha: 4 } }).find(c => c.name === 'Breath weapon').note)].join(), '8d6,true');
  check('dragon disciple 2: no breath weapon yet', row('dragon-disciple', 2, 'Breath weapon'), 'none');
  check('mesmerist 7: hypnotic stare −2, painful stare 2d6+3', [row('mesmerist', 7, 'Hypnotic stare'), row('mesmerist', 7, 'Painful stare')].join(), '−2 Will,2d6+3');
  check('mesmerist 2: painful stare 1 (no d6 yet); 8th: stare −3', [row('mesmerist', 2, 'Painful stare'), row('mesmerist', 8, 'Hypnotic stare')].join(), '1,−3 Will');
  check('assassin 5, Int +3: death attack DC 18', row('assassin', 5, 'Death attack', { int: 3 }), 'DC 18 Fort');
  check('monk 15, Wis +4: quivering palm DC 21; monk 14: none', [row('monk', 15, 'Quivering palm', { wis: 4 }), row('monk', 14, 'Quivering palm')].join(), 'DC 21 Fort,none');
  check('master strike: rogue 20 Int +5 DC 25, unchained rogue 20 Dex +6 DC 26', [row('rogue', 20, 'Master strike', { int: 5 }), row('rogue-unchained', 20, 'Master strike', { dex: 6 })].join(), 'DC 25 Fort,DC 26 Fort');
  const { classSenses, spellResistance, classNumbers } = await import('./class-features.js');
  check('senses: shadowdancer 2 adds darkvision 60, or 30 more; dragon disciple 5 / 10 blindsense 30 / 60',
        [classSenses([{ cls: cls('shadowdancer'), level: 2 }], []), classSenses([{ cls: cls('shadowdancer'), level: 2 }], ['darkvision 60 ft.']),
          classSenses([{ cls: cls('dragon-disciple'), level: 5 }]), classSenses([{ cls: cls('dragon-disciple'), level: 10 }])].map(s => s.join('+')).join('|'),
        'darkvision 60 ft.|darkvision 90 ft.|blindsense 30 ft.|blindsense 60 ft.');
  const drowRace = { traits: [{ name: 'Spell Resistance', text: 'Drow possess spell resistance equal to 6 plus their class levels.' }] };
  const sr = (race, counts, level) => { const r = spellResistance(race, counts, level); return r ? `${r.value} ${r.from} [${r.notes}]` : 'none'; };
  check('spell resistance: drow 5 → 11; monk 13 → 23 (diamond soul); drow monk 13 → the higher; human fighter none',
        [sr(drowRace, [], 5), sr({}, [{ cls: cls('monk'), level: 13 }], 13), sr(drowRace, [{ cls: cls('monk'), level: 13 }], 13), sr({}, [{ cls: cls('fighter'), level: 5 }], 5)].join('|'),
        '11 spell resistance []|23 diamond soul []|23 diamond soul []|none');
  check('spell resistance only against some spells is a note', sr({ traits: [{ name: 'Exalted Resistance', text: 'An aasimar with this racial trait gains spell resistance equal to 5 + her level against spells with the evil descriptor.' }] }, [], 4), '0  [SR 9 against some spells (Exalted Resistance)]');
  check('monk numbers: slow fall 40 ft. at 8th; 20th any distance; wholeness of body heals monk level',
        [classNumbers([{ cls: cls('monk'), level: 8 }]).map(c => c.text).join(' / '), classNumbers([{ cls: cls('monk'), level: 20 }])[0].text].join(' | '),
        '40 ft. shorter fall, beside a wall / heal 8 hit points of your own (2 ki, standard action) | any distance, beside a wall');
  const { scalingDice } = await import('./class-features.js');
  const sd = (t, l) => { const d = scalingDice(t, l); return d ? `${d.count}d${d.sides}` : 'none'; };
  check('scaling dice: +1d6 at 4th and every 4 after; every 2 after 3rd up to 10d6; "At 4th level and every four levels thereafter"; "increases to 3d6 at 15th"',
        [sd('dealing 1d6 points of sneak attack damage at 1st level; the damage increases by 1d6 at 4th level and every 4 alchemist levels thereafter.', 12),
          sd('Each bolt of lightning deals 1d6 points of electricity damage. This damage increases by 1d6 at 3rd level and every 2 levels thereafter, to a maximum of 10d6 at 19th level.', 20),
          sd('At 4th level and every four levels thereafter, a bushwhacker deals 1d6 points of extra damage.', 10),
          sd('A colluding scoundrel deals 2d6 additional points of damage. This increases to 3d6 points of damage at 15th level.', 15),
          sd('At 5th level, a sandman inflicts +1d6 points of damage. This damage increases by +1d6 every five levels after 5th.', 15)].join(), '4d6,10d6,2d6,3d6,3d6');
  const { classWithArchetypes: cwa } = await import('./archetypes.js');
  const allArchetypes = await fetch('data/archetypes.json').then(r => r.json());
  const withArch = (id, a, level, mod = {}) => kca([{ cls: cwa(cls(id), [allArchetypes.find(x => x.id === a)]), level }], { bab: [level], mod });
  check('archetype sneak attack joins the Sneak attack row (eldritch poisoner 8: 3d6)', withArch('alchemist', 'alchemist-eldritch-poisoner', 8).find(c => c.name === 'Sneak attack')?.dice, '3d6');
  check('archetype attack rows: storm caller 10 storm\'s fury 5d6; vox 5 wounding words 1d6+5; thug gets no row for giving up sneak dice',
        [withArch('summoner', 'summoner-storm-caller', 10).find(c => /Storm's Fury/.test(c.name))?.dice, withArch('mesmerist', 'mesmerist-vox', 5).find(c => c.name === 'Wounding Words')?.dice,
          withArch('rogue', 'rogue-thug', 5).some(c => c.name === 'Brutal Beating')].join(), '5d6,1d6+5,false');
  check('no kinetic fist row without the infusion', kca([{ cls: cls('kineticist'), level: 5 }], { mod: { con: 2 } }).some(c => c.name === 'Kinetic fist'), false);
  check('kineticist 6 fire blast with 2 burn: +2 attack, +4 damage', kca([{ cls: cls('kineticist'), level: 6 }], { bab: [4], mod: { dex: 2, con: 4 },
    blasts: kin.find(e => e.id === 'element-fire').blasts, overflow: burnState(6, 4, 6, 2).overflow }).map(c => `${c.attack} ${c.dice}`).join(), '8 3d6+6');
}

// Thassilonian specialist: two school slots a level.
{
  const t = n => spellsPerDay({ cls: cls('wizard'), level: 3, scores: { str: 10, dex: 10, con: 10, int: 16, wis: 10, cha: 10 }, extraSlot: n }).rows.map(r => r.total).join();
  check('wizard 3 (Int 16): one school slot a level, or two for a Thassilonian specialist', `${t(true)}|${t(2)}`, '4,4,3|4,5,4');
}

// Deities: domains a cleric of the deity may choose, favored weapon.
{
  const { deityDomainWhy, favoredWeaponIds } = await import('./deities.js');
  const iomedae = { name: 'Iomedae', domains: ['Glory', 'Good', 'Law', 'Sun', 'War'], subdomains: ['Archon (Good)', 'Archon (Law)', 'Day', 'Heroism', 'Hubris (Glory)'], weapon: 'Longsword' };
  check('Iomedae: Sun yes, Death no', [deityDomainWhy(iomedae, { kind: 'domain', name: 'Sun' }), deityDomainWhy(iomedae, { kind: 'domain', name: 'Death' })].join('|'), '|not a domain of Iomedae');
  check('Iomedae: Archon and Day subdomains yes, Undead no', ['Archon', 'Day', 'Undead'].map(n => deityDomainWhy(iomedae, { kind: 'subdomain', name: n }) || 'ok').join(), 'ok,ok,not a subdomain of Iomedae');
  check('no deity: any domain', deityDomainWhy(null, { kind: 'domain', name: 'Death' }), '');
  check('favored weapon by name, words in any order', favoredWeaponIds({ weapon: 'Heavy mace' }, [{ id: 'mace-heavy', name: 'Mace, Heavy' }, { id: 'longsword', name: 'Longsword' }]).join(), 'mace-heavy');
}

// Warpriest blessings.
{
  const { blessingWhy, blessingUses } = await import('./deities.js');
  const bl = await fetch('data/blessings.json').then(r => r.json());
  const b = id => bl.find(x => x.id === id);
  const iomedae = { name: 'Iomedae', domains: ['Glory', 'Good', 'Law', 'Sun', 'War'] };
  const gozreh = { name: 'Gozreh', domains: ['Air', 'Animal', 'Plant', 'Water', 'Weather'] };
  check('Iomedae: War and Godclaw yes, Death no', ['war', 'godclaw', 'death'].map(id => blessingWhy(b(id), iomedae) || 'ok').join(), 'ok,ok,not a blessing of Iomedae');
  check('Gozreh (Air, Water): Tornado and Flood go with them', ['tornado', 'flood', 'wildfire'].map(id => blessingWhy(b(id), gozreh) || 'ok').join(), 'ok,ok,not a blessing of Gozreh');
  check('blessings a day: 3 + half the level', [blessingUses(1), blessingUses(10)].join(), '3,8');
}

// Character details: height and weight.
{
  const { heightRow, rollHeightWeight, heightRange, formatHeight, parseHeight, parseWeight } = await import('./details.js');
  const rows = [{ race: 'dwarf', gender: 'male', base_height: 45, base_weight: 150, dice: '2d4', weight_multiplier: 7 },
    { race: 'changeling', gender: 'female', base_height: 58, base_weight: 90, dice: '2d4', weight_multiplier: 5 }];
  const dwarf = heightRow(rows, 'dwarf', 'male');
  const r = rollHeightWeight(dwarf, () => 0.5); // each d4 rolls 3
  check('dwarf male: 3 ft. 9 in. + 2d4 (3+3) = 4 ft. 3 in., 150 + 6 × 7 = 192 lbs.', [formatHeight(r.height), r.weight].join(', '), '4 ft. 3 in., 192');
  check('dwarf male range: 3 ft. 11 in. to 4 ft. 5 in., 164 to 206 lbs.', JSON.stringify(heightRange(dwarf)), '{"height":[47,53],"weight":[164,206]}');
  const azhar = { base_height: 56, base_weight: 115, dice: '2d10', weight_multiplier: '2d4' };
  check('azhar male (Freeport): 4 ft. 8 in. + 2d10 (6+6), 115 + 12 × 2d4 (3+3) = 187 lbs.; weight 119 to 275 lbs.',
    [formatHeight(rollHeightWeight(azhar, () => 0.5).height), rollHeightWeight(azhar, () => 0.5).weight, JSON.stringify(heightRange(azhar).weight)].join(', '), '5 ft. 8 in., 187, [119,275]');
  check('a race with one row (changeling) uses it for any gender', heightRow(rows, 'changeling', 'male')?.gender, 'female');
  check('no row for a race without a table', heightRow(rows, 'elf', 'male'), null);
  check('older typed heights and weights are read', [parseHeight('5 ft. 4 in.'), parseHeight(`5'10"`), parseHeight('6 ft'), parseHeight('tall'), parseWeight('150 lbs.')].join(), '64,70,72,,150');
  const { ageRow, ageGroup, rollAge, HAIR, pickOne } = await import('./details.js');
  const ages = { groups: { intuitive: ['barbarian', 'rogue'], self_taught: ['fighter'], trained: ['wizard', 'monk'] },
    races: [{ race: 'human', adulthood: 15, intuitive: '1d4', self_taught: '1d6', trained: '2d6' }] };
  check('age groups: rogue intuitive, unchained monk trained, kineticist none', [ageGroup(ages, 'rogue'), ageGroup(ages, 'monk-unchained'), ageGroup(ages, 'kineticist')].join(), 'intuitive,trained,');
  const a = rollAge(ageRow(ages, 'human'), 'trained', () => 0.5); // each d6 rolls 4
  check('human wizard: 15 + 2d6 (4+4) = 23', [a.dice, a.rolls.join('+'), a.age].join(' '), '2d6 4+4 23');
  check('no age row for a race without a table', ageRow(ages, 'elf'), null);
  check('a random hair color comes from the list', HAIR.includes(pickOne(HAIR)), true);
}
// Upgrading gear: the price change beside a quality or material.
{
  const { priceChange } = await import('./equipment.js');
  check('price change: +1 armor from plain chain shirt (100 gp) to 1,250 gp', priceChange(100, 1250), ' (+1,150 gp)');
  check('price change: back to plain is less', priceChange(1250, 100), ' (−1,150 gp)');
  check('price change: the same price says nothing', priceChange(300, 300), '');
  const { wornPaid, upgradeDiscount } = await import('./equipment.js');
  check('+1 chain shirt (1,250 gp) upgraded for free from plain (100): 1,150 off, for that armor only; free costs nothing',
    [wornPaid(1250, { paid: { id: 'chain-shirt', off: 1150 }, id: 'chain-shirt' }), wornPaid(1250, { paid: { id: 'other', off: 1150 }, id: 'chain-shirt' }), wornPaid(1250, { free: true })].join(), '100,1250,0');
  check('free upgrade adds the change to the discount; a paid one keeps it (you pay the difference)',
    [upgradeDiscount({ before: 100, after: 1250, free: true }), upgradeDiscount({ off: 1150, before: 1250, after: 4250 }), upgradeDiscount({ off: 1150, before: 1250, after: 4250, free: true })].join(), '1150,1150,4150');
  check('back down from a free upgrade: the free part goes first (a free masterwork backpack back to common costs the 2 gp paid)',
    [upgradeDiscount({ off: 48, before: 50, after: 2 }), upgradeDiscount({ off: 1150, before: 4250, after: 1250 })].join(), '0,0');
  const { gearPaid } = await import('./equipment.js');
  const pack = { id: 'backpack', price_gp: 2, variants: [{ name: 'Common', price_gp: 2 }, { name: 'Masterwork', price_gp: 50 }] };
  check('a masterwork backpack costs 50 gp; upgraded for free from common, 2 gp; free, nothing',
    [gearPaid(pack, { variant: 'Masterwork' }), gearPaid(pack, { variant: 'Masterwork', off: 48 }), gearPaid(pack, { variant: 'Masterwork', free: true })].join(), '50,2,0');
  const { magicItemPaid } = await import('./equipment.js');
  const cloak = { id: 'cloak', price_options: [{ label: '+1', price_gp: 1000 }, { label: '+3', price_gp: 9000 }] };
  check('a +3 cloak bought costs 9,000 gp; upgraded for free from +1 it counts at the 1,000 paid; free costs nothing',
    [magicItemPaid(cloak, { option: '+3' }), magicItemPaid(cloak, { option: '+3', paid: 1000 }), magicItemPaid(cloak, { option: '+3', free: true })].join(), '9000,1000,0');
}
// Custom races.
{
  const { customRaceRecord, tidyCustomRaces } = await import('./custom-races.js');
  const [d] = tidyCustomRaces([{ id: 'cr-x', name: 'Sky folk', size: 'Small', speed: 20, flexible: false, mods: { dex: 2, con: -2, wis: 3 }, darkvision: true, skilled: true }]);
  const r = customRaceRecord(d);
  check('custom race: Small, speed 20, +2 Dex −2 Con (a +3 is dropped), darkvision, Skilled, Common',
    [r.size, r.base_speed, JSON.stringify(r.ability_modifiers), r.senses.join(), r.traits.some(t => t.name === 'Skilled'), r.languages.starting.join()].join(' | '),
    'Small | 20 | {"dex":2,"con":-2} | darkvision 60 ft. | true | Common');
  check('custom race with +2 to one ability is flexible', customRaceRecord(tidyCustomRaces([{ name: 'X' }])[0]).flexible_ability_bonus, true);
}
// Custom classes.
{
  const { babAt, saveAt, customClassRecord, tidyCustomClasses } = await import('./custom-classes.js');
  check('custom class: full BAB at 11 is +11/+6/+1, three-quarters at 8 is +6/+1, half at 4 is +2', [babAt('full', 11).join('/'), babAt('medium', 8).join('/'), babAt('half', 4).join('/')].join(' | '), '11/6/1 | 6/1 | 2');
  check('saves: good at 5 is +4, poor at 5 is +1', [saveAt(true, 5), saveAt(false, 5)].join(), '4,1');
  const r = customClassRecord(tidyCustomClasses([{ id: 'cc-x', name: 'Spellblade', hitDie: 10, bab: 'full', fort: true, features: [{ level: 2, name: 'Arcane strike', text: 'x' }] }])[0]);
  check('custom class record: d10, 20 levels, its feature at 2nd', [r.hit_die, r.progression.length, r.progression[1].special.join(), r.category].join(), 'd10,20,Arcane strike,custom');
}
// The Craft tab.
{
  const { craftingAvailable } = await import('./crafting.js');
  const feats = ['Brew Potion', 'Scribe Scroll'];
  check('Craft tab: a Craft skill, an item creation feat, an artificer, an alchemist; not a plain fighter',
    [craftingAvailable({ specialties: ['Craft (weapons)'] }), craftingAvailable({ haveFeats: ['Scribe Scroll'], itemCreationFeats: feats }),
     craftingAvailable({ archetypes: ['magus-jistkan-artificer'] }), craftingAvailable({ classIds: ['alchemist'] }), craftingAvailable({ classIds: ['fighter'], haveFeats: ['Power Attack'], itemCreationFeats: feats })].join(),
    'true,true,true,true,false');
}
// Custom skills.
{
  const { tidyCustomSkills } = await import('./custom-skills.js');
  const list = tidyCustomSkills([{ name: 'Sailing', ability: 'wis', classSkill: true }, { name: 'Stealth' }, { name: 'sailing' }], ['Stealth']);
  check('custom skills: a name already used is left out', JSON.stringify(list.map(d => [d.name, d.ability, d.classSkill])), '[["Sailing","wis",true]]');
}
// Custom feats.
{
  const { customFeatRecord, customFeatEffects, tidyCustomFeats } = await import('./custom-feats.js');
  const [d] = tidyCustomFeats([{ id: 'cf-x', name: 'Blade Dancer', type: 'Combat', prereq: 'Dex 13', bonus: { target: 'skill:Acrobatics', type: 'untyped', value: 2 } }], ['skill:Acrobatics'], ['untyped']);
  const r = customFeatRecord(d);
  check('custom feat: Combat, its prerequisite in words (can\u2019t be checked)', [r.types[0], r.prerequisites[0].type].join(), 'Combat,other');
  check('custom feat bonus counts only while chosen', [customFeatEffects([d], ['cf-x']).length, customFeatEffects([d], []).length].join(), '1,0');
  check('tidy custom feats: an unknown bonus target dropped', tidyCustomFeats([{ bonus: { target: 'nope', type: 'untyped', value: 2 } }], ['ac'], ['untyped'])[0].bonus, null);
}
// Custom armor.
{
  const { customArmorRecord, tidyCustomArmor } = await import('./custom-armor.js');
  const [d] = tidyCustomArmor([{ id: 'ca-x', name: 'Dragonhide coat', category: 'medium', bonus: 5, maxDex: 3, check: -3, spellFailure: 25, price: 400 }]);
  const r = customArmorRecord(d);
  check('custom medium armor: +5, max Dex 3, −3, slows to 20 ft.', [r.bonus, r.max_dex, r.check_penalty, r.speed_30, r.category].join(), '5,3,-3,20,medium');
  check('custom shield: no limit on Dex, no slowing', [customArmorRecord(tidyCustomArmor([{ category: 'shield', bonus: 2, maxDex: null }])[0]).max_dex, customArmorRecord(tidyCustomArmor([{ category: 'shield' }])[0]).speed_30].join(), ',30');
}
// Custom spells.
{
  const { customSpellFormula, customSpellRecord, tidyCustomSpells } = await import('./custom-spells.js');
  const [d] = tidyCustomSpells([{ id: 'cs-x', name: 'Frost lance', level: 2, attack: 'ranged touch', dice: 'd6', scaling: 'level', max: 10, damageType: 'cold', save: 'none' }]);
  check('custom spell formula: 1d6 per level, max 10; per two levels; flat 3d8', [customSpellFormula(d), customSpellFormula({ ...d, scaling: 'two', max: 5, dice: 'd8' }), customSpellFormula({ ...d, scaling: 'flat', count: 3, dice: 'd8' })].join(' | '),
    '(min(10, @cl))d6 | (min(5, floor(@cl / 2)))d8 | 3d8');
  const r = customSpellRecord(d, ['wizard', 'magus']);
  check('custom spell record: on the wizard and magus lists at 2nd, a ranged touch with cold damage', [r.levels.wizard, r.levels.magus, r.actions[0].kind, r.actions[0].damage[0].types[0]].join(), '2,2,ranged touch,cold');
  check('a custom spell with no dice or save has no action', customSpellRecord(tidyCustomSpells([{ dice: 'none', save: 'none' }])[0], ['cleric']).actions.length, 0);
}
// Intensified Spell.
{
  const { intensifyFormula, intensifiable } = await import('./spell-math.js');
  check('intensified: shocking grasp cap 5 → 10, vampiric touch 10 → 12, flat dice unchanged',
    [intensifyFormula('(min(5, @cl))d6'), intensifyFormula('(min(10, floor(@cl / 2)))d6'), intensifyFormula('1d8 + min(@cl, 5)')].join(' | '),
    '(min(10, @cl))d6 | (min(12, floor(@cl / 2)))d6 | 1d8 + min(@cl, 5)');
  check('intensifiable: shocking grasp yes, cure light wounds no', [intensifiable({ actions: [{ damage: [{ formula: '(min(5, @cl))d6' }] }] }),
    intensifiable({ actions: [{ damage: [{ formula: '1d8 + min(@cl, 5)' }] }] })].join(), 'true,false');
}
// Charges.
{
  const { maxCharges, chargedPrice } = await import('./equipment.js');
  const { craftedItemCost } = await import('./crafting.js');
  check('charges: a staff 10, ring of the ram 50, a cube of force (renews) none, staff of the magi 50',
    [maxCharges({ category: 'Staves', description: 'A staff.' }), maxCharges({ category: 'Rings', description: 'A newly created ring has 50 charges. When all the charges are expended, the ring is useless.' }),
     maxCharges({ category: 'Wondrous Items', description: 'The cube has 36 charges when fully charged-charges used are automatically renewed each day.' }),
     maxCharges({ category: 'Artifacts', description: 'Like a normal staff, a staff of the magi holds 50 charges and cannot be recharged normally.' })].join(), '10,50,,50');
  check('a staff with 4 of 10 charges: 40% of the price', chargedPrice(14800, 4, 10), 5920);
  check('a wand of cure light wounds with 20 charges: 300 gp', craftedItemCost({ kind: 'wand', spellLevel: 1, cl: 1, bought: true, startCharges: 20 }), 300);
  {
    const { usedUpGold } = await import('./equipment.js');
    check('a 50 gp potion drunk: its cost stays spent', usedUpGold(1000, 50), 950);
    check('something found (cost 0) used up: gold unchanged', usedUpGold(12.5, 0), 12.5);
  }
  {
    const { durationRounds, nextRound } = await import('./rounds.js');
    check('haste at CL 5: 5 rounds', durationRounds('1 round/level', 5), 5);
    check('bless at CL 3: 30 rounds', durationRounds('1 min./level', 3), 30);
    check('divine favor: 1 minute = 10 rounds', durationRounds('1 minute', 7), 10);
    check('rage: concentration + 1 round/level', durationRounds('concentration + 1 round/level (D)', 4), 4);
    check('mage armor (hours): no countdown', durationRounds('1 hour/level (D)', 5), null);
    check('1d4 rounds: no countdown', durationRounds('1d4 rounds', 5), null);
    check('permanent: no countdown', durationRounds('permanent', 5), null);
    const r = nextRound([{ id: 'haste', cl: 5, rounds: 2 }, { id: 'bless', cl: 3, rounds: 1 }, { id: 'mage-armor', cl: 5 }], b => b.rounds ?? null);
    check('next round: haste 2 -> 1', r.buffs[0].rounds, 1);
    check('next round: bless runs out and switches off', JSON.stringify(r.buffs[1]), JSON.stringify({ id: 'bless', cl: 3, on: false }));
    check('next round: no countdown, stays on', JSON.stringify(r.buffs[2]), JSON.stringify({ id: 'mage-armor', cl: 5 }));
    check('next round: says what ended', JSON.stringify(r.ended), '["bless"]');
    const { buffRounds } = await import('./rounds.js');
    const spells = [{ id: 'haste', name: 'Haste', duration: '1 round/level' }];
    check('haste found by its id: CL 4, 4 rounds', buffRounds({ id: 'haste', cl: 4 }, { id: 'haste', name: 'Haste' }, spells), 4);
    check('a count already going wins', buffRounds({ id: 'haste', cl: 4, rounds: 2 }, { id: 'haste', name: 'Haste' }, spells), 2);
    check('a condition has no countdown', buffRounds({ id: 'haste', cl: 4 }, { id: 'haste', name: 'Haste', group: 'condition' }, spells), null);
  }
  {
    const { toggleCondition, QUICK_CONDITIONS, ALL_CONDITIONS, buffById: byId } = await import('./effects.js');
    check('shaken on', JSON.stringify(toggleCondition([], 'shaken')), JSON.stringify([{ id: 'shaken', cl: 1 }]));
    check('shaken off again', JSON.stringify(toggleCondition([{ id: 'shaken', cl: 1 }], 'shaken')), '[]');
    check('a switched-off condition comes back on', JSON.stringify(toggleCondition([{ id: 'prone', cl: 1, on: false }], 'prone')), JSON.stringify([{ id: 'prone', cl: 1 }]));
    check('every quick condition is a known effect', QUICK_CONDITIONS.every(id => byId.has(id)), true);
    check('negative levels stay in Add effects', ALL_CONDITIONS.includes('energy-drained'), false);
  }
  {
    const { tickUsed, boxGroups } = await import('./consumables.js');
    check('4 potions, check box 1: 3 left, 1 used', JSON.stringify(tickUsed(4, 0, 1, true)), JSON.stringify({ left: 3, used: 1, delta: 1 }));
    check('3 left 1 used, uncheck box 1: back to 4', JSON.stringify(tickUsed(3, 1, 1, false)), JSON.stringify({ left: 4, used: 0, delta: -1 }));
    check('2 left 0 used, check box 4: only 2 can be used', JSON.stringify(tickUsed(2, 0, 4, true)), JSON.stringify({ left: 0, used: 2, delta: 2 }));
    check('45 arrows in quivers of 20', JSON.stringify(boxGroups(45, 20)), '[20,20,5]');
    check('4 potions: one row', JSON.stringify(boxGroups(4)), '[4]');
  }
  {
    const V = await import('./versions.js');
    const t = (d, h = 20) => new Date(2026, 11, d, h).getTime();
    let vl = V.addVersion([], { day: '2026-12-03', at: t(3), data: { name: 'A', portrait: 'data:image/png;base64,xx' } });
    vl = V.addVersion(vl, { day: '2026-12-05', at: t(5), data: { name: 'B' } });
    check('versions: newest first, portrait left out', `${vl.map(v => v.data.name)} ${'portrait' in vl[1].data}`, 'B,A false');
    vl = V.addVersion(vl, { day: '2026-12-05', at: t(5, 22), data: { name: 'C' } });
    check('versions: a later copy of the same day replaces it', vl.map(v => v.data.name).join(), 'C,A');
    vl = V.addVersion(vl, { day: '2026-12-05', at: t(5, 23), note: 'Before restoring', data: { name: 'D' } });
    check('versions: "Before restoring" sits beside the day’s copy', vl.map(v => v.data.name).join(), 'D,C,A');
    for (let d = 6; d < 30; d++) vl = V.addVersion(vl, { day: `2026-12-${d}`, at: t(d), data: { name: String(d) } });
    check('versions: only the last ' + V.VERSIONS_KEEP + ' kept', `${vl.length} ${vl[0].data.name}`, `${V.VERSIONS_KEEP} 29`);
    check('versions: days in words', [V.versionDay('2026-12-06', t(6)), V.versionDay('2026-12-05', t(6)), V.versionDay('2026-12-05', t(9))].join(' | '), 'Today | Yesterday | Saturday, Dec 5');
    check('versions: day on the device calendar', V.dayOf(new Date(2026, 0, 2, 23, 30)), '2026-01-02');
  }
  {
    const { holdText, tipPlace } = await import('./hold-help.js');
    check('hold help: the tooltip first', holdText({ title: 'Text size 100%', ariaLabel: 'Bigger text', text: 'A+' }), 'Text size 100%');
    check('hold help: the spoken label when it says more', `${holdText({ ariaLabel: 'Details: Str', text: '?' })} | ${holdText({ title: 'Details', ariaLabel: 'Details: Str', text: '?' })}`, 'Details: Str | Details: Str');
    check('hold help: nothing when the label only repeats the words', `[${holdText({ ariaLabel: 'Party', text: ' party ' })}] [${holdText({})}]`, '[] []');
    const view = { width: 820, height: 1180 }, tip = { width: 200, height: 60 };
    check('hold help: above the button when there is room', JSON.stringify(tipPlace({ left: 300, top: 500, width: 100, height: 40, bottom: 540 }, tip, view)), JSON.stringify({ left: 250, top: 432, below: false }));
    check('hold help: below near the top, kept on screen', JSON.stringify(tipPlace({ left: 780, top: 20, width: 40, height: 40, bottom: 60 }, tip, view)), JSON.stringify({ left: 612, top: 68, below: true }));
  }
  {
    const { swipeDir, tabBeside } = await import('./swipe.js');
    check('swipe: left is the next tab, right the one before', `${swipeDir({ dx: -120, dy: 10, ms: 200 })} ${swipeDir({ dx: 120, dy: -20, ms: 300 })}`, '1 -1');
    check('swipe: too short, too slow or too steep is no swipe', [swipeDir({ dx: -40, dy: 0, ms: 100 }), swipeDir({ dx: -150, dy: 0, ms: 1500 }), swipeDir({ dx: -100, dy: 80, ms: 200 })].join(), '0,0,0');
    const order = ['character', 'abilities', 'classes', 'build'];
    check('swipe: the tab beside, none past the ends or off the bar', [tabBeside(order, 'abilities', 1), tabBeside(order, 'abilities', -1), tabBeside(order, 'build', 1), tabBeside(order, 'character', -1), tabBeside(order, 'guide', 1)].join(), 'classes,character,,,');
  }
  {
    const { stampOf, isNewer, versionText } = await import('./update-check.js');
    const put = new Date(2026, 11, 10, 13, 1, 20).getTime();
    check('update: the app version as a date and time', versionText('12/10/2026 13:01:20', put + 3600000), 'Dec 10, 2026, 1:01 pm');
    check('update: no version when the page had no stamp (its time is when it opened) or none at all', `[${versionText('12/10/2026 13:01:20', put + 500)}] [${versionText('', put)}]`, '[] []');
    const hd = o => new Headers(o);
    check('update: the last-changed time is the stamp, else the tag', `${stampOf(hd({ 'last-modified': 'Sun, 06 Dec 2026 21:29:32 GMT', etag: 'x' }))} | ${stampOf(hd({ etag: '"abc"' }))} | ${stampOf(hd({}))}`, 'Sun, 06 Dec 2026 21:29:32 GMT | "abc" | ');
    check('update: tags: newer only when both are known and differ', `${isNewer('a', 'b')} ${isNewer('a', 'a')} ${isNewer('', 'b')} ${isNewer('a', '')}`, 'true false false false');
    const t1 = 'Sun, 06 Dec 2026 21:29:32 GMT', t2 = 'Thu, 10 Dec 2026 20:01:20 GMT';
    check('update: times: newer only when later (a server still on the old copy is no update)', `${isNewer(t1, t2)} ${isNewer(t2, t1)} ${isNewer(t2, t2)}`, 'true false false');
  }
  {
    const { partyHp, partySaves, partyOrder } = await import('./party.js');
    check('party: full HP', JSON.stringify(partyHp(null, 48)), JSON.stringify({ text: '48 / 48', state: '' }));
    check('party: half or less is low, with temp', JSON.stringify(partyHp(20, 48, 5)), JSON.stringify({ text: '20 / 48 +5 temp', state: 'low' }));
    check('party: 0 or below is down', partyHp(-3, 48).state, 'down');
    check('party: no class yet, no hit points: a dash', JSON.stringify(partyHp(null, 0)), JSON.stringify({ text: '—', state: '' }));
    check('party: saves in one cell', partySaves({ fort: 5, ref: -1, will: 0 }), 'F +5 · R −1 · W +0');
    check('party: the open one first, then by name, no name last', partyOrder([{ id: 'a', name: 'Zed' }, { id: 'b', name: '' }, { id: 'c', name: 'Amy' }, { id: 'd', name: 'Bo' }], 'd').map(r => r.id).join(), 'd,c,a,b');
  }
  {
    const { numberChanges } = await import('./preview.js');
    const before = [{ label: 'Initiative', value: 2, signed: true }, { label: 'AC', value: 19 }, { label: 'Speed', value: 30, unit: ' ft.' }, { label: 'Sword attack', value: '+5' }, { label: 'Fly', value: 3 }];
    const after = [{ label: 'Initiative', value: 6, signed: true }, { label: 'AC', value: 19 }, { label: 'Speed', value: 20, unit: ' ft.' }, { label: 'Sword attack', value: '+6' }];
    check('preview: what moves, in words', numberChanges(before, after).join(' | '), 'Initiative +4 (now +6) | Speed −10 ft. (now 20 ft.) | Sword attack +5 → +6');
    check('preview: nothing moves, nothing listed', numberChanges(before, before).length, 0);
    check('preview: a signed number going below 0', numberChanges([{ label: 'Will', value: 1, signed: true }], [{ label: 'Will', value: -1, signed: true }])[0], 'Will −2 (now −1)');
  }
  {
    const { tidyBackups, needsBackup, agoWords } = await import('./backup.js');
    const D = 864e5, now = 100 * D;
    check('backup: never copied, made 20 days ago: note', needsBackup({ changed: now - D, made: now - 20 * D, backup: undefined, now }), true);
    check('backup: never copied, made 5 days ago: no note yet', needsBackup({ changed: now - D, made: now - 5 * D, backup: undefined, now }), false);
    check('backup: copied 20 days ago, changed since: note', needsBackup({ changed: now - D, made: 0, backup: { at: now - 20 * D }, now }), true);
    check('backup: copied 20 days ago, unchanged since: no note', needsBackup({ changed: now - 25 * D, made: 0, backup: { at: now - 20 * D }, now }), false);
    check('backup: Later 3 days ago hides it', needsBackup({ changed: now - D, made: 0, backup: { at: now - 30 * D, later: now - 3 * D }, now }), false);
    check('backup: Later 8 days ago shows it again', needsBackup({ changed: now - D, made: 0, backup: { at: now - 30 * D, later: now - 8 * D }, now }), true);
    check('backup: words', [3 * D, 20 * D, 90 * D].map(agoWords).join(' / '), '3 days / 2 weeks / 3 months');
    check('backup: tidied to characters on the list', Object.keys(tidyBackups({ a: { at: 5 }, b: { at: 'x' }, gone: { at: 1 } }, ['a', 'b'])).join(), 'a');
  }
  {
    const { tidyTextSize, stepTextSize } = await import('./text-size.js');
    check('text size: A+ from normal is 115%, again 130%', `${stepTextSize(1, 1)} ${stepTextSize(1.15, 1)}`, '1.15 1.3');
    check('text size: stops at the ends', `${stepTextSize(1.5, 1)} ${stepTextSize(0.85, -1)}`, '1.5 0.85');
    check('text size: a saved size that isn’t a step is normal', `${tidyTextSize('2')} ${tidyTextSize(null)} ${tidyTextSize('1.3')}`, '1 1 1.3');
  }
  {
    const { tidyRolls, rollWhen, ROLLS_KEPT } = await import('./roll-ui.js');
    const at = new Date(2026, 11, 6, 14, 5).getTime();
    check('roll history: today shows the time', rollWhen(at, new Date(2026, 11, 6, 20, 0).getTime()), '2:05 pm');
    check('roll history: yesterday', rollWhen(at, new Date(2026, 11, 7, 9, 0).getTime()), 'Yesterday 2:05 pm');
    check('roll history: older shows the date', rollWhen(at, new Date(2026, 11, 20).getTime()), 'Dec 6, 2:05 pm');
    const tr = tidyRolls([{ title: 'Attack', lines: ['d20 12 + 5 = 17'], at, who: 'Omicron' }, { title: 'bad' }, null,
      ...Array.from({ length: 30 }, (_, i) => ({ title: `r${i}`, lines: [], at }))]);
    check('roll history: broken entries dropped, ' + ROLLS_KEPT + ' kept', `${tr[0].who} ${tr[1].title} ${tr.length}`, `Omicron r0 ${ROLLS_KEPT}`);
  }
  {
    const { tidyPlaces, placeToOpen } = await import('./place.js');
    const tabs = ['character', 'feats', 'build'];
    const pl = tidyPlaces({ a: { tab: 'feats', play: false, scroll: 812.6 }, b: { tab: 'nope' }, gone: { tab: 'build' }, c: { tab: 'build', play: true, scroll: -5 } }, ['a', 'b', 'c'], tabs);
    check('place: kept for characters on the list with a real tab', Object.keys(pl).join(), 'a,c');
    check('place: scroll a whole number, never below 0', `${pl.a.scroll} ${pl.c.scroll}`, '813 0');
    check('place: nothing saved, the usual start', placeToOpen(undefined, ''), null);
    check('place: the saved tab and scroll', JSON.stringify(placeToOpen(pl.a, '')), JSON.stringify(pl.a));
    check('place: a tab in the address wins, from the top', JSON.stringify(placeToOpen(pl.a, 'build')), JSON.stringify({ tab: 'build', scroll: 0 }));
    check('place: an older save in play mode opens on the Character tab', JSON.stringify(tidyPlaces({ d: { tab: 'feats', play: true, scroll: 40 } }, ['d'], tabs).d), JSON.stringify({ tab: 'build', scroll: 40 }));
    check('place: the same tab in the address keeps the scroll', placeToOpen(pl.a, 'feats').scroll, 813);
  }
  {
    const { yourTurn, TURN_RULES } = await import('./turn-help.js');
    const yt = o => Object.fromEntries(yourTurn(o));
    const fighter = yt({ speed: 30, bab: [8, 3], dex: 3, feats: ['Combat Reflexes', 'Improved Trip', 'Improved Disarm', 'Run'] });
    check('turn help: speed 30 with Run moves 30, 60, runs 150 (120 in heavy armor)', fighter.Move.startsWith('30 ft. a move action; 60 ft. with both actions; run 150 ft.') && fighter.Move.includes('120 ft. in heavy armor'), true);
    check('turn help: full attack +8/+3', fighter['Full attack'].startsWith('+8/+3'), true);
    check('turn help: Combat Reflexes with Dex +3 gives 4 attacks of opportunity', fighter['Attacks of opportunity'], '4 a round');
    check('turn help: Improved Trip and Disarm don’t provoke', fighter['No attack of opportunity'], 'Disarm or Trip (Improved feats)');
    const plain = yt({ speed: 20, bab: [0], dex: 2, feats: [] });
    check('turn help: no feats, 1 attack of opportunity and runs 4× (80 ft.)', `${plain['Attacks of opportunity']} ${plain.Move.includes('run 80 ft.')} ${'Quick Draw' in plain}`, '1 a round true false');
    check('turn help: every section has lines', TURN_RULES.every(s => s.items.length > 0), true);
  }
  {
    const { hpDiff, logHp, takeBackHp, hpLogWords, HP_LOG_MAX } = await import('./hp-log.js');
    const { applyHp: ah } = await import('./rules.js');
    const before = { current: 20, temps: [{ id: 'aid', name: 'Aid', amount: 5 }] };
    const after = ah({ current: 20, max: 30, temps: before.temps, amount: -8 });
    const hit = { id: 'a', kind: 'damage', amount: 8, note: 'orc', ...hpDiff(before, after, 30) };
    check('HP log: 8 damage through 5 Aid is −3 hit points, −5 temporary', hpLogWords(hit), '−3 hit points, −5 temporary');
    check('HP log: taking back the hit gives back 3 and the Aid', JSON.stringify(takeBackHp({ ...after, max: 30 }, hit)), JSON.stringify(before));
    const heal = { id: 'b', kind: 'heal', amount: 40, note: '', ...hpDiff({ current: 17, temps: [] }, { current: null, temps: [] }, 30) };
    check('HP log: healing 40 from 17 of 30 is +13', heal.hp, 13);
    check('HP log: taking the heal back leaves 17', takeBackHp({ current: null, max: 30, temps: [] }, heal).current, 17);
    check('HP log: taking back damage never goes past the maximum', takeBackHp({ current: null, max: 30, temps: [] }, { hp: -8, temps: [] }).current, null);
    check('HP log: a change that moved nothing is not kept', logHp([], { hp: 0, temps: [] }).length, 0);
    const full = logHp(Array.from({ length: HP_LOG_MAX }, (_, i) => ({ id: i })), { id: 'new', hp: 1, temps: [] });
    check('HP log: keeps the newest ' + HP_LOG_MAX, `${full.slice(0, 2).map(e => e.id)} ${full.length}`, `new,0 ${HP_LOG_MAX}`);
  }
  {
    const { rest, durationHours } = await import('./rest.js');
    check('duration: 1 hour/level at 5 is 5 hours', durationHours('1 hour/level', 5), 5);
    check('duration: 10 min./level at 6 is 1 hour', durationHours('10 min./level', 6), 1);
    check('duration: 24 hours', durationHours('24 hours', 3), 24);
    check('duration: permanent has none', durationHours('permanent', 5), null);
    const hours = { bless: 0.5, 'mage-armor': 5, 'long-one': 10 };
    const buffs = [{ id: 'bless', cl: 5 }, { id: 'mage-armor', cl: 5 }, { id: 'long-one', cl: 5 }, { id: 'ring', cl: 1 }, { id: 'rage', cl: 1, rounds: 3 }, { id: 'fatigued', cl: 1 }];
    const r = rest({ hpCurrent: 20, maxHp: 48, level: 5, buffs, hoursOf: b => hours[b.id] ?? null });
    check('rest: heals hit points equal to level', [r.healed, r.hpCurrent].join(), '5,25');
    check('rest: effects shorter than 8 hours, rage and fatigue end', r.ended.join(), 'bless,mage-armor,rage,fatigued');
    check('rest: a 10-hour effect stays on to check', r.kept.join(), 'long-one');
    check('rest: an item effect stays on', r.buffs.find(b => b.id === 'ring').on, undefined);
    check('rest: an ended effect is switched off, its count dropped', JSON.stringify(r.buffs.find(b => b.id === 'rage')), JSON.stringify({ id: 'rage', cl: 1, on: false }));
    check('bed rest: twice the hit points, up to full (null)', rest({ hpCurrent: 40, maxHp: 48, level: 5, buffs: [], bedRest: true }).hpCurrent, null);
    const ex = rest({ hpCurrent: null, maxHp: 10, level: 1, buffs: [{ id: 'exhausted', cl: 1 }] });
    check('rest: exhausted eases to fatigued', [ex.fatigue, ex.buffs.filter(b => b.on !== false).map(b => b.id).join()].join('|'), 'exhausted eased to fatigued|fatigued');
  }
  {
    const { changedKeys, undoWords, joinsLast } = await import('./undo.js');
    check('undo: only fields that really change', JSON.stringify(changedKeys({ hpCurrent: 10, daily: {} }, { hpCurrent: 4, daily: {} })), '["hpCurrent"]');
    check('undo: plain words', undoWords(['hpCurrent']), 'hit points');
    check('undo: two things', undoWords(['buffs', 'daily']), 'effects and daily uses');
    check('undo: many things', undoWords(['base', 'feats', 'skills']), 'ability scores and 2 more');
    check('undo: typing a name joins the change before', joinsLast({ keys: ['name'], at: 1000 }, ['name'], 2500), true);
    check('undo: a pause starts a new change', joinsLast({ keys: ['name'], at: 1000 }, ['name'], 4000), false);
    check('undo: damage twice is two changes', joinsLast({ keys: ['hpCurrent'], at: 1000 }, ['hpCurrent'], 1200), false);
  }
  {
    const { spellCards } = await import('./sheet.js');
    const sp = { id: 'bless', name: 'Bless', school: 'enchantment', levels: { cleric: 1 }, casting_time: '1 standard action', range: '50 ft.',
      effects: [['Area', 'allies in a 50-ft. burst']], duration: '1 min./level', description: 'Allies gain +1.\n\nMore text.' };
    const html = spellCards([{ spell: sp }, { spell: sp, why: 'prepared' }], []);
    check('spell cards: one card a spell, even when listed twice', (html.match(/class="sheet-card"/g) || []).length, 1);
    check('spell cards: every detail and the whole text', ['Casting time', '50 ft.', 'Area', '1 min./level', 'Allies gain +1.', 'More text.'].every(t => html.includes(t)), true);
    check('spell cards: none when there are no spells', spellCards([], []), '');
  }
  {
    const { firstSentence, featShort, traitShort, spellShort, shortThenFull } = await import('./short-rules.js');
    check('first sentence: "10 ft." doesn’t end it', firstSentence('You can move 10 ft. as a swift action. Then more.'), 'You can move 10 ft. as a swift action.');
    check('first sentence: (Ex) left off', firstSentence('(Ex) A monk gains evasion. More text.'), 'A monk gains evasion.');
    check('first sentence: a long one is cut with …', firstSentence('word '.repeat(60)).endsWith('…'), true);
    check('feat: its table description', featShort({ description: 'Your magic flows through your ally.', benefit: 'Long text. More.' }), 'Your magic flows through your ally.');
    check('feat: no description (None) uses the benefit', featShort({ description: 'None', benefit: 'You get +2 on Climb checks. Also more.' }), 'You get +2 on Climb checks.');
    check('trait: the benefit, not the flavor', traitShort({ text: 'You hate demons.\n\nBenefit(s) You deal 1 more damage to demons. More.' }), 'You deal 1 more damage to demons.');
    check('spell: its summary', spellShort({ summary: 'Force the target to speak the truth.', description: 'x' }), 'Force the target to speak the truth.');
    check('short then full: full text folded', shortThenFull('Short.', '<p>Full.</p>').includes('<details class="full-rule"><summary>Full rules text</summary><p>Full.</p></details>'), true);
    check('no short line: the full text as it is', shortThenFull('', '<p>Full.</p>'), '<p>Full.</p>');
  }
  {
    const { itemDailyUses, ownedItemUses } = await import('./item-uses.js');
    const uses = d => itemDailyUses({ description: d }, ['dimension door', 'haste', 'heroism', 'geas']).map(u => `${u.max} ${u.unit}${u.label ? ` ${u.label}` : ''}`).join('; ');
    check('cape: dimension door once per day', uses('On command, this cape allows the wearer to use the magic of the dimension door spell once per day.'), '1 uses Dimension Door');
    check('three times per day / 3/day', uses('Three times per day, the wearer can do it. It works 3/day.'), '3 uses; 3 uses');
    check('boots of speed: up to 10 rounds each day, as haste', uses('The wearer can act as though affected by a haste spell for up to 10 rounds each day.'), '10 rounds Haste');
    check('charges renewed each day', uses('The ring has 5 charges, renewed each day.'), '5 charges');
    check('charges that don’t come back are not daily', uses('The ring has 50 charges. It can’t be recharged.'), '');
    check('two powers, two spells', uses('Once per day, the wearer can impose a geas. Three times per day, it grants the benefits of heroism to all.'), '1 uses Geas; 3 uses Heroism');
    check('a shield is not the shield spell', itemDailyUses({ description: 'Three times per day, the wearer of a shield with this ability can do it.' }, ['shield'])[0].label, '');
    check('1d4 times per day is not a number to tick', uses('It works 1d4 times per day.'), '');
    check('one sentence giving the limit twice counts once', uses('Once per day (no more than once per day), it glows.'), '1 uses');
    const owned = ownedItemUses([{ id: 'praenomen', name: 'Praenomen', item: { description: 'Once per day, impose a geas. Three times per day, the benefits of heroism.' }, qty: 1 },
      { id: 'deflecting', name: 'Deflecting', item: { description: 'Three times per day, plates orbit.' }, where: 'shield' }], ['geas', 'heroism']);
    check('owned items: named for their spells, keys from the item', owned.map(u => `${u.key}|${u.name}|${u.max}|${u.item}`).join('; '),
      'item-praenomen-0|Praenomen: Geas|1|true; item-praenomen-1|Praenomen: Heroism|3|true; item-deflecting-shield-0|Deflecting (on your shield)|3|false');
    check('two of an item: twice the uses', ownedItemUses([{ id: 'x', name: 'X', item: { description: 'Once per day, it glows.' }, qty: 2 }])[0].max, 2);
  }
}
// Custom weapons.
{
  const { sizeDice, customWeaponRecord, tidyCustomWeapons } = await import('./custom-weapons.js');
  check('custom weapon dice: 1d8 → Small 1d6, Tiny 1d4, Large 2d6', JSON.stringify(sizeDice('1d8')), '{"t":"1d4","s":"1d6","m":"1d8","l":"2d6"}');
  const r = customWeaponRecord(tidyCustomWeapons([{ id: 'cw-x', name: 'Moon blade', proficiency: 'exotic', group: 'one-handed', damage: '1d10', threat: 19, multiplier: 2, type: 'S', price: 50, weight: 4 }])[0]);
  check('custom weapon record: critical 19-20/×2, no range, price 50', [r.critical, r.range_ft, r.price_gp, r.category].join(), '19-20/×2,,50,Custom Weapons');
  check('a thrown custom weapon has a range (10 ft. at least)', customWeaponRecord({ ...tidyCustomWeapons([{ thrown: true }])[0] }).range_ft, 10);
}
// Custom equipment.
{
  const { customGearCost, customGearWeight, tidyCustomGear } = await import('./custom-gear.js');
  const list = [{ name: 'Pipe', price: 2.5, weight: 0.5, qty: 2 }, { name: 'Gift', price: 10, weight: 1, qty: 1, free: true }];
  check('custom gear: cost 5 gp (the gift free), weight 2 lbs.', [customGearCost(list), customGearWeight(list)].join(), '5,2');
  check('tidy custom gear: negative price to 0, qty at least 1', JSON.stringify(tidyCustomGear([{ name: 'X', price: -3, qty: 0 }]).map(g => [g.price, g.qty])), '[[0,1]]');
}
// Non-magical crafting (Craft skill).
{
  const { craftDC, craftSkillFor, newProject, workOn, projectState, weeksTaking10 } = await import('./mundane-craft.js');
  check('Craft DCs: longsword 15, dagger 12, bastard sword 18, longbow 12, chainmail 16, acid 15, sunrod 25',
    [craftDC('weapon', { name: 'Longsword', proficiency: 'martial' }), craftDC('weapon', { name: 'Dagger', proficiency: 'simple' }),
     craftDC('weapon', { name: 'Bastard sword', proficiency: 'exotic' }), craftDC('weapon', { name: 'Longbow', proficiency: 'martial' }),
     craftDC('armor', { name: 'Chainmail', bonus: 6 }), craftDC('gear', { name: 'Acid', category: 'Alchemical Items' }), craftDC('gear', { name: 'Sunrod', category: 'Alchemical Items' })].join(), '15,12,18,12,16,15,25');
  check('Craft skills: bows, weapons, armor, alchemy', [craftSkillFor('weapon', { name: 'Shortbow' }), craftSkillFor('weapon', { name: 'Light crossbow' }), craftSkillFor('armor', {}), craftSkillFor('gear', { category: 'Alchemical Items' })].join(), 'Craft (bows),Craft (weapons),Craft (armor),Craft (alchemy)');
  const p = newProject({ kind: 'weapon', item: { id: 'longsword', name: 'Longsword', price_gp: 15, proficiency: 'martial' }, mw: true, skill: 'Craft (weapons)' });
  check('masterwork longsword: raw materials (15 + 300) ÷ 3 = 105 gp; DC 15', [p.spent, p.dc, p.mwPrice].join(), '105,15,300');
  const w1 = workOn(p, 20);
  check('a week at 20 against DC 15: 300 sp, item done (150 sp), then masterwork', [w1.progress, projectState(w1).itemDone, projectState(w1).dc].join(), '150,true,20');
  check('missing by 5: half the raw materials again (2.5 gp)', workOn(p, 10).spent, 107.5);
  check('taking 10 with Craft +10: 1 week for the sword, 8 for the masterwork part', weeksTaking10(p, 10), 9);
  check('taking 10 can’t make DC 20 with +5', weeksTaking10(w1, 5), null);
}
// Custom magic items (Table 15-29).
{
  const { customItemPrice, customItemEffects, customItemPaid, tidyCustomItems } = await import('./custom-items.js');
  const cloak = { slot: 'shoulders', powers: [{ kind: 'resistance', bonus: 2 }] };
  check('custom cloak of resistance +2: 4,000 gp, crafted 2,000', [customItemPrice(cloak).price, customItemPaid({ ...cloak, crafted: true })].join(), '4000,2000');
  check('custom cloak upgraded for free (3,000 off): counts at 1,000 gp', customItemPaid({ ...cloak, discount: 3000 }), 1000);
  const both = { slot: 'neck', powers: [{ kind: 'natural', bonus: 1 }, { kind: 'resistance', bonus: 1 }] };
  check('two powers: 2,000 + 1,000 × 1.5 = 3,500', customItemPrice(both).price, 3500);
  check('slotless doubles: ioun-style +1 deflection 4,000', customItemPrice({ slot: 'slotless', powers: [{ kind: 'deflection', bonus: 1 }] }).price, 4000);
  check('spell effect: 3rd-level, CL 5, command word, 1/day = 5,400', customItemPrice({ slot: 'ring', powers: [{ kind: 'spell', spellLevel: 3, spellCl: 5, activation: 'command', perDay: 1 }] }).price, 5400);
  check('skill +5 competence: 2,500; SR 15: 30,000', [customItemPrice({ slot: 'feet', powers: [{ kind: 'skill', bonus: 5, skill: 'Stealth' }] }).price,
    customItemPrice({ slot: 'ring', powers: [{ kind: 'sr', sr: 15 }] }).price].join(), '2500,30000');
  check('custom item effects: belt +4 Str; off gives none', [JSON.stringify(customItemEffects([{ name: 'Belt', powers: [{ kind: 'ability', ability: 'str', bonus: 4 }] }]).map(e => `${e.target}:${e.type}:${e.value}`)),
    customItemEffects([{ name: 'Belt', off: true, powers: [{ kind: 'ability', ability: 'str', bonus: 4 }] }]).length].join('|'), '["str:enhancement:4"]|0');
  check('tidy custom items: unknown power dropped, slot fixed', JSON.stringify(tidyCustomItems([{ name: 'X', slot: 'tail', powers: [{ kind: 'nope' }, { kind: 'armor', bonus: 3 }] }]).map(i => [i.slot, i.powers.length])), '[["slotless",1]]');
}
// Instant armor.
{
  const { instantArmorId, defenseSwitches: ds2, defenseEffects: de2 } = await import('./defense.js');
  check('instant armor by caster level', [5, 6, 9, 12].map(instantArmorId).join(), 'chainmail,banded-mail,half-plate,full-plate');
  const { unhinderedArmor } = await import('./defense.js');
  const u = unhinderedArmor({ id: 'chainmail', category: 'medium', bonus: 6, max_dex: 2, check_penalty: -5, spell_failure: 30, speed_30: 20, speed_20: 15 });
  check('instant armor hinders nothing: bonus kept, no max Dex, penalties or slower speed', [u.bonus, u.max_dex, u.check_penalty, u.spell_failure, u.speed_30, u.category].join(), '6,,0,0,30,light');
  const ia = { id: 'instant-armor', name: 'Instant armor (chainmail)', armor: { name: 'Chainmail', bonus: 6, maxDex: 2, check: -5 } };
  check('instant armor: a switch, counted as gear (no armor bonus effect)', [ds2({ conjured: [ia] }).some(s => s.key === 'conjured:instant-armor'), de2({ conjured: 'instant-armor' }, { conjured: [ia] }).length].join(), 'true,0');
}
// Max HP house rule.
{
  const { hpForLevel, characterStats: cs } = await import('./rules.js');
  const fighter = cls('fighter');
  check('hit points a level: d10 full at 1st, 6 after; Max HP: 10 every level', [hpForLevel(fighter, 0), hpForLevel(fighter, 3), hpForLevel(fighter, 3, true)].join(), '10,6,10');
  const base = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
  const human = races.find(r => r.id === 'human');
  check('fighter 5, Con 10: 34 HP, 50 with Max HP', [cs({ race: human, cls: fighter, level: 5, baseScores: base, flexibleChoice: 'str' }).hp,
    cs({ race: human, cls: fighter, level: 5, baseScores: base, flexibleChoice: 'str', maxHp: true }).hp].join(), '34,50');
}
// What's charged.
{
  const { sellGold } = await import('./equipment.js');
  check('sell at half: 100 gp item paid 100 → gold 1000 becomes 950', sellGold(1000, 100, 100).gold, 950);
  check('sell for a haggled 70 gp', [sellGold(1000, 100, 100, 70).gold, sellGold(1000, 100, 100, 70).gets].join(), '970,70');
}
{
  const { chargedCosts, tidyAdjustments } = await import('./equipment.js');
  const c = chargedCosts({ armor: 100, gear: 30, weapons: 15, magic: 2000 }, { magic: true }, [{ note: 'gift', gp: 10 }, { note: 'inn', gp: -2.5 }]);
  check('magic items given: not charged; adjustments +10 and −2.5', [c.magic, c.adjust, c.spent].join(), '0,7.5,137.5');
  check('tidy adjustments: amounts only, no zeros', JSON.stringify(tidyAdjustments([{ note: 'x', gp: 5 }, { gp: 0 }, { note: 'y' }])), '[{"note":"x","gp":5}]');
}
// Experience.
{
  const { tabsToDo } = await import('./tab-todo.js');
  const t = tabsToDo({ levelsBehind: 2, xpLevel: 7 });
  check('XP two levels ahead: Classes and Character tabs flagged', [t.classes, !!t.build].join('|'), 'Your XP reaches level 7: add 2 levels|true');
  check('XP level-up joins other class choices', tabsToDo({ classChoicesLeft: 1, levelsBehind: 1, xpLevel: 6 }).classes, '1 class choice to make; your XP reaches level 6: add 1 level');
  check('no level-up without a class', tabsToDo({ noClass: true, levelsBehind: 1, xpLevel: 2 }).build, undefined);
  check('languages to choose flag the Build tab', tabsToDo({ languagesLeft: 2 }).character, '2 languages to choose (Race card)');
}
{
  const { xpProgress, XP_TABLE } = await import('./rules.js');
  check('XP: medium track 9,000 for 4th level, 3.6 million for 20th', [XP_TABLE.medium[3], XP_TABLE.medium[19]].join(), '9000,3600000');
  const p = xpProgress(12000, 4);
  check('level 4 with 12,000 XP (medium): 15,000 next, 3,000 to go, not ready', [p.next, p.toGo, p.ready].join(), '15000,3000,false');
  check('level 4 with 16,000 XP: ready (reaches 5th)', [xpProgress(16000, 4).ready, xpProgress(16000, 4).reached].join(), 'true,5');
  check('no XP entered: the start of the level; fast track', [xpProgress(null, 5).xp, xpProgress(null, 5, 'fast').xp].join(), '15000,10000');
  check('20th level: no next', xpProgress(4000000, 20).next, null);
}

// Languages.
{
  const { languageState, allLanguages, tidyLanguages } = await import('./languages.js');
  const elf = { languages: { starting: ['Common', 'Elven'], bonus: ['Celestial', 'Draconic', 'Sylvan'] } };
  const human = { languages: { starting: ['Common'], bonus: ['Any (except secret languages)'] } };
  const all = allLanguages([elf, human]);
  check('languages: Druidic and "Any..." aren’t learnable names', [all.includes('Druidic'), all.some(l => /^Any/.test(l)), all.includes('Elven')].join(), 'false,false,true');
  const e = languageState({ race: elf, intMod: 2, linguistics: 1, chosen: ['Sylvan', 'Elven', 'Orc'], all });
  check('elf, Int +2, Linguistics 1: room for 3; Elven already known; Orc off the list uses the rank', [e.known.join(), e.slots, e.problems.length].join('|'), 'Common,Elven,Sylvan,Orc|3|0');
  check('elf, Int +1, no Linguistics: Orc needs a rank, and 2 is too many', languageState({ race: elf, intMod: 1, chosen: ['Sylvan', 'Orc'], all }).problems.length, 2);
  check('human: any language counts for Intelligence', languageState({ race: human, intMod: 1, chosen: ['Aklo'], all }).problems.length, 0);
  check('druid knows Druidic; cleric may take Infernal for Intelligence', [languageState({ race: elf, classIds: ['druid'], all }).free.join(),
    languageState({ race: elf, classIds: ['cleric'], intMod: 1, chosen: ['Infernal'], all }).problems.length].join('|'), 'Common,Elven,Druidic|0');
  check('tidy languages', JSON.stringify(tidyLanguages(['Orc', 'Orc', 3, ''])), '["Orc"]');
  const list = [{ name: 'Azlanti', secret: false }, { name: 'Druidic', secret: true }, { name: 'Tien', secret: false }];
  check('languages from the data file: secret ones left out', allLanguages([elf], list).join(), 'Celestial,Common,Draconic,Elven,Sylvan,Tien'.split(',').concat('Azlanti').sort().join());
}

// Daily uses (Build tab).
{
  const { dailyUses, usesLeft } = await import('./daily.js');
  const v = (id, level, mod = {}) => ({ counts: [{ cls: cls(id), level }], haveFeats: [], stats: { mod: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0, ...mod }, bab: [level] } });
  const names = (id, level, mod) => dailyUses(v(id, level, mod)).map(d => `${d.name}:${d.max}`).join();
  check('barbarian 5, Con +3: rage 15 rounds', names('barbarian', 5, { con: 3 }), 'Rage:15');
  check('monk 6, Wis +3: ki pool 6', dailyUses(v('monk', 6, { wis: 3 })).find(d => d.name === 'Ki pool')?.max, 6);
  check('bladebound magus 5, Int +3: arcane pool 4, black blade pool 2; 2nd: no blade pool', [dailyUses(v('magus', 5, { int: 3 }), { bladebound: true }).filter(d => /pool/i.test(d.name)).map(d => `${d.name}:${d.max}`).join(),
    dailyUses(v('magus', 2, { int: 3 }), { bladebound: true }).some(d => d.name === 'Black blade arcane pool')].join('|'), 'Arcane pool:4,Black blade arcane pool:2|false');
  {
    const { bladeStrikeBonus, blackBladePowers } = await import('./archetype-choices.js');
    check('black blade strike: +1 at 3rd, +2 at 5th, +5 at 17th', [3, 5, 17].map(bladeStrikeBonus).join(), '1,2,5');
    check('black blade powers at 5th: strike, energy attunement', blackBladePowers(5).map(p => p.id).join(), 'strike,energy');
    const { maxDamage } = await import('./dice.js');
    {
      const { spellstrikeRoll } = await import('./spell-math.js');
      const { rollSpec } = await import('./dice.js');
      const spec = spellstrikeRoll('Shocking grasp', { attacks: [11, 6], damage: '1d8+7', threat: 19, mult: 3 }, '5d6', 'Shocking Grasp');
      check('spellstrike with a touch spell without damage: just the weapon', JSON.stringify(spellstrikeRoll('x', { attacks: [11, 6], damage: '1d8+7', threat: 19, mult: 3 }, null, 'Ghoul Touch').groups[0]), '{"attacks":[11],"damage":"1d8+7","threat":19,"mult":3,"label":""}');
      check('spellstrike: one attack with the weapon’s bonus and threat', [spec.groups[0].attacks.join(), spec.groups[0].threat].join('|'), '11|19');
      // Every die rolls 2 and the d20 rolls 19: a threat, confirmed.
      const lines = rollSpec(spec, sides => (sides === 20 ? 19 : 2)).lines.join(' / ');
      check('spellstrike hit: weapon damage plus the spell', /Damage 1d8 \(2\) \+ 7 = 9; plus Shocking Grasp 5d6 \(2, 2, 2, 2, 2\) = 10/.test(lines), true);
      check('spellstrike critical: weapon ×3, the spell twice', /Critical damage .* = 27; plus Shocking Grasp 5d6 .* = 10; Shocking Grasp \(critical ×2\) 5d6 .* = 10 → 47/.test(lines), true);
    }
    check('most damage: 1d8+7 = 15; 2d6-1 = 11', [maxDamage('1d8+7'), maxDamage('2d6-1 slashing')].join(), '15,11');
    const { defenseSwitches: ds, defenseEffects: de } = await import('./defense.js');
    check('Arcane Strike at caster level 5: +2 damage; no switch without an arcane caster level', [de({ arcaneStrike: true }, { haveFeats: ['Arcane Strike'], arcaneCL: 5 }).map(x => `${x.target}:${x.value}`).join(),
      ds({ haveFeats: ['Arcane Strike'] }).some(x => x.key === 'arcaneStrike')].join('|'), 'damage:2|false');
  }
  check('monk 6, Wis +3, Extra Ki twice: ki pool 10', dailyUses({ ...v('monk', 6, { wis: 3 }), haveFeats: ['Extra Ki', 'Extra Ki'] }).find(d => d.name === 'Ki pool')?.max, 10);
  check('talented monk ki pool (a chosen power) + Extra Ki', dailyUses({ ...v('fighter', 1), haveFeats: ['Extra Ki'] }, { powers: [{ name: 'Ki pool', max: 3, unit: 'points' }] }).find(d => d.name === 'Ki pool')?.max, 5);
  check('barbarian 5, Extra Rage: 21 rounds', dailyUses({ ...v('barbarian', 5, { con: 3 }), haveFeats: ['Extra Rage'] }).find(d => d.name === 'Rage')?.max, 21);
  check('cavalier 7: challenge 3/day (the latest table entry)', dailyUses(v('cavalier', 7)).find(d => /challenge/i.test(d.name))?.max, 3);
  check('druid 6: wild shape 2/day', dailyUses(v('druid', 6)).find(d => /wild shape/i.test(d.name))?.max, 2);
  check('uses left: max less what was spent', usesLeft({ key: 'rage', max: 15 }, { rage: 4 }), 11);
  const use = (id, level, name, mod) => { const d = dailyUses(v(id, level, mod)).find(x => x.name.toLowerCase() === name.toLowerCase()); return d ? `${d.max} ${d.unit}` : 'none'; };
  check('brawler 6, Int 0: martial flexibility 3 + half level = 6', use('brawler', 6, 'Martial Flexibility'), '6 uses');
  check('brawler 4: knockout once a day (one counter, from the table)', dailyUses(v('brawler', 4)).filter(x => /knockout/i.test(x.name)).map(x => x.max).join(), '1');
  check('summoner 1, Cha +3: summon monster 6 a day', use('summoner', 1, 'Summon Monster I', { cha: 3 }), '6 uses');
  check('summoner 5: no maker\'s call before 6th', use('summoner', 5, "Maker's Call"), 'none');
  check('summoner 10: maker\'s call twice a day', use('summoner', 10, "Maker's Call"), '2 uses');
  check('inquisitor 7: discern lies 7 rounds', use('inquisitor', 7, 'Discern Lies'), '7 rounds');
  check('arcane archer 8: seeker arrow 3, phase arrow 2, hail of arrows 1',
        ['Seeker Arrow', 'Phase Arrow', 'Hail of Arrows'].map(n => use('arcane-archer', 8, n)).join(), '3 uses,2 uses,1 uses');
  check('arcane archer 7: no hail of arrows yet (8th level)', use('arcane-archer', 7, 'Hail of Arrows'), 'none');
  check('arcane trickster 9: invisible thief 9 rounds (two-word class name)', use('arcane-trickster', 9, 'Invisible Thief'), '9 rounds');
  check('samurai 16: honorable stand twice a day', use('samurai', 16, 'Honorable Stand'), '2 uses');
  check('shadowdancer 10: shadow power twice, shadow illusion 5, shadow call 4',
        ['Shadow Power', 'Shadow Illusion', 'Shadow Call'].map(n => use('shadowdancer', 10, n)).join(), '2 uses,5 uses,4 uses');
  check('spiritualist 17: bonded manifestation 3 + twice level; calm spirit 3; no dual bond counter',
        [use('spiritualist', 17, 'Bonded Manifestation'), use('spiritualist', 17, 'Calm Spirit'), use('spiritualist', 17, 'Dual Bond')].join(), '37 rounds,3 uses,none');
  check('ranger 20: master hunter gets no counter (once per favored enemy type)', use('ranger', 20, 'Master Hunter'), 'none');
  check('monk 15: quivering palm once a day', use('monk', 15, 'Quivering Palm'), '1 uses');
  const bw = (dd, sorc) => dailyUses({ ...v('dragon-disciple', dd), counts: [{ cls: cls('dragon-disciple'), level: dd }, ...(sorc ? [{ cls: cls('sorcerer'), level: sorc }] : [])] })
    .find(x => x.name === 'Breath weapon')?.max ?? 0;
  check('shadow jump: shadowdancer 4: 4 jumps (40 ft.), 8th: 16 (160 ft.), 3rd: none',
        [use('shadowdancer', 4, 'Shadow jump (10 ft. each)'), use('shadowdancer', 8, 'Shadow jump (10 ft. each)'), use('shadowdancer', 3, 'Shadow jump (10 ft. each)')].join(), '4 uses,16 uses,none');
  check('breath weapon: dragon disciple 3 once; with sorcerer 6 (level 9) twice; dragon disciple 2 none', [bw(3, 0), bw(3, 6), bw(2, 7)].join(), '1,2,0');
  const { amountOf } = await import('./daily.js');
  const am = (e, l) => amountOf(e, l, { str: 2, dex: 4, con: 2, int: 3, wis: 3, cha: 3 });
  check('amounts in words: 3 + Wis, half level + Cha, twice level, double Wis, Cha + double level',
        [am('3 + her Wisdom modifier', 10), am('half her paladin level + her Charisma modifier', 10), am('twice her inquisitor level', 10),
          am('double her Wisdom bonus', 10), am('his Charisma modifier + double his medium level', 10)].join(), '6,8,20,6,23');
  check('amounts: the rest of the sentence isn\'t counted; "plus 1 for each level beyond 1st"; the higher of two abilities; 1/4 level',
        [am('his Charisma modifier, a songhealer can cause any healing effect of his level', 20), am('4 + his Charisma modifier at 1st level, plus 1 additional round per day for each level beyond 1st', 10),
          am('his Strength or Dexterity modifier, whichever is higher', 10), am('1/4 her witch level', 12), am('the immolator\'s level', 7)].join(), '3,16,4,3,7');
  const { classWithArchetypes } = await import('./archetypes.js');
  const allArch = await fetch('data/archetypes.json').then(r => r.json());
  const archOf = id => allArch.find(a => a.id === id);
  const archUse = (clsId, archId, level, name, mod = {}) => {
    const d = dailyUses({ ...v(clsId, level, mod), counts: [{ cls: classWithArchetypes(cls(clsId), [archOf(archId)]), level }] }).find(x => x.name === name);
    return d ? `${d.max} ${d.unit}` : 'none';
  };
  check('archetype counters: vox wounding words 3 + Cha; martyr 7 stigmata 4 + Cha + a round a level after 1st; bouncer lesser flexibility at least 3',
        [archUse('mesmerist', 'mesmerist-vox', 5, 'Wounding Words', { cha: 4 }), archUse('paladin', 'paladin-martyr', 7, 'Stigmata', { cha: 2 }),
          archUse('brawler', 'brawler-bouncer', 1, 'Lesser Flexibility')].join(), '7 uses,12 rounds,3 uses');
  const { powerUses: pu, limitedName } = await import('./daily.js');
  check('more uses by level: "plus once per six levels beyond 2nd", "three times ... plus one per 4 levels beyond 2nd", "one more at 5th and every 4 levels thereafter"',
        [pu('At 2nd level, an archivist may take 20 on Knowledge checks once per day, plus once per six levels beyond 2nd.', 12)?.max,
          pu('A verdivant can use this ability three times per day, plus one additional time per day for every 4 cavalier levels he has beyond 2nd.', 12)?.max,
          pu('He can only do this once per day. He can create one additional demolition bomb per day at 5th level and every 4 alchemist levels thereafter.', 12)?.max].join(), '2,5,3');
  check('"once per day for every 4 fighter levels he has": 3 at 12th', pu('The opportunist can use this ability once per day for every 4 fighter levels he has.', 12)?.max, 3);
  check('a feature listing several abilities names the counter after the limited one',
        limitedName('A Keleshite prophet must take the following revelation at 1st level. Divining Dance (Su) Once per day, you can dance.', 'Revelations'), 'Divining Dance');
  check('an archetype feature that alters a counter changes it instead of adding one (bouncer 6: one flexibility counter, 2 + 3 = 5)',
        dailyUses({ ...v('brawler', 6), counts: [{ cls: classWithArchetypes(cls('brawler'), [archOf('brawler-bouncer')]), level: 6 }] })
          .filter(x => /flexibility/i.test(x.name)).map(x => `${x.name}:${x.max}`).join(), 'Lesser Flexibility:5');
  const { steadyBonuses, archetypeBonusEffects } = await import('./archetype-bonuses.js');
  const sb = (t, l, name = '', mod = {}) => steadyBonuses(t, l, mod, name).map(b => `${b.target} +${b.value} ${b.type}`).join(', ') || 'none';
  check('steady bonus: "+2 bonus on Fly checks, +4 at 5th, +6 at 8th"; "+1 per 4 levels after 2nd"; level lists; "At 4th, and every 4 levels thereafter"',
        [sb('At 2nd level, an aerochemist gains a +2 bonus on Fly checks. This bonus increases to +4 at 5th level, and +6 at 8th level.', 6, 'Aerochemist'),
          sb('At 2nd level, a tactician gains a +1 bonus on initiative checks. This bonus increases by +1 for every four levels after 2nd level.', 10, 'Tactician'),
          sb('She gains a +1 natural armor bonus to AC. At 10th, 13th, 16th, and 19th levels, this bonus increases by 1.', 13, 'Hag-Riven'),
          sb('A wit gains a +1 bonus on Bluff and Diplomacy checks. At 4th level, and every 4 bard levels thereafter, this bonus increases by 1, to a maximum of +6 at 20th level.', 8, 'Wit')].join(' | '),
        'skill:Fly +4 untyped | init +3 untyped | ac +3 natural armor | skill:Bluff +3 untyped, skill:Diplomacy +3 untyped');
  check('steady bonus: "equal to half her level (minimum +1)"; a sacred bonus on two saves',
        [sb('An umbral stalker gains a morale bonus on all Acrobatics and Stealth checks equal to half her inquisitor level (minimum +1).', 7, 'Umbral Stalker'),
          sb('She gains a +1 sacred bonus on Fortitude and Will saving throws.', 5, 'Sanctified Rogue')].join(' | '),
        'skill:Acrobatics +3 morale, skill:Stealth +3 morale | fort +1 sacred, will +1 sacred');
  check('not steady: in some terrain, a companion\'s or an item\'s, a choice, an ability used per day, against some creatures',
        [sb('An arctic druid gains a bonus on Initiative checks equal to 1/2 her druid level in cold or icy terrain.', 6, 'Arctic Druid'),
          sb('The clockwork spy gains a +2 resistance bonus on Reflex saves.', 6, 'Tinkerer'),
          sb('A Jistkan artificer\'s golem arm gains a +1 enhancement bonus on attack and damage rolls.', 6, 'Jistkan Artificer'),
          sb('At 7th level, he selects two powers. Dark Power: The fiend keeper gains a +1 profane bonus on attack and damage rolls.', 7, 'Fiend Keeper'),
          sb('She can invoke her patron for a number of minutes per day equal to her level, and she gains a +2 resistance bonus on saving throws.', 6, 'Invoker'),
          sb('The realm wanderer gains a bonus on attack rolls equal to his Wisdom modifier against creatures that have saved.', 6, 'Realm Wanderer', { wis: 3 })].join(),
        'none,none,none,none,none,none');
  const { classWithArchetypes: cwa2 } = await import('./archetypes.js');
  const archList = await fetch('data/archetypes.json').then(r => r.json());
  check('archetype bonus effects: a nimble guardian monk 3 gets +2 on Reflex saves',
        archetypeBonusEffects([{ cls: cwa2(cls('monk'), [archList.find(a => a.id === 'monk-nimble-guardian')]), level: 3 }]).map(x => `${x.target}:${x.value}`).join(), 'ref:2');
  const { featureHandling } = await import('./feature-coverage.js');
  check('daily dot: grit, summon monster IV, knockout 2/day', [featureHandling('gunslinger', 'Grit'), featureHandling('summoner', 'Summon monster IV'), featureHandling('brawler', 'knockout 2/day')].join(), 'daily,daily,daily');
}

// Powers' uses a day read from their text (school, domain, bloodline powers).
{
  const { powerUses } = await import('./daily.js');
  const u = (t, lv, mod = {}) => { const r = powerUses(t, lv, mod); return r ? `${r.max} ${r.unit}` : 'none'; };
  check('3 + Wisdom modifier', u('You can use this ability a number of times per day equal to 3 + your Wisdom modifier.', 1, { wis: 4 }), '7 uses');
  check('rounds equal to your cleric level', u('You can use this ability for a number of rounds per day equal to your cleric level.', 6), '6 rounds');
  check('once at 8th, +1 every four levels', [u('You can use this ability once per day at 8th level, and an additional time per day for every four levels beyond 8th.', 8), u('You can use this ability once per day at 8th level, and an additional time per day for every four levels beyond 8th.', 16)].join('|'), '1 uses|3 uses');
  check('once at 9th, twice at 17th, three times at 20th', [9, 17, 20].map(lv => u('You can use this ability once per day at 9th level, twice per day at 17th, and three times per day at 20th.', lv)).join('|'), '1 uses|2 uses|3 uses');
  check('no daily limit', u('You gain a +2 bonus on saves.', 5), 'none');
  // Every chosen-power text that says "per day" is read (a few name something else that's limited, like a spell's uses).
  const [dom, paths] = await Promise.all(['domains', 'class-paths'].map(n => fetch(`data/${n}.json`).then(r => r.json())));
  const texts = [...dom, ...paths].flatMap(x => (x.powers || []).map(p => p.text || '')).filter(t => /per day/i.test(t));
  const missed = texts.filter(t => !powerUses(t, 20, { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 }));
  check(`powers with "per day" read (${texts.length - missed.length} of ${texts.length})`, missed.length <= texts.length * 0.05, true);
}

// Miss chance on attacks against you from concealment effects: the highest applies, they don't stack.
{
  const m = l => { const r = missChance(l.map(id => ({ id }))); return r ? `${r.chance} ${r.from.join('+')}` : 'none'; };
  check('blur: 20% miss chance', m(['blur']), '20 Blur');
  check('blur and displacement: the higher 50%', m(['blur', 'displacement']), '50 Displacement');
  check('blur and concealment: 20%, both named', m(['blur', 'concealment']), '20 Blur+Concealment');
  check('no concealment effect: none', m(['bless', 'haste']), 'none');
  const drs = l => effectDr(l.map(([id, cl]) => ({ id, cl }))).map(d => `${d.value}/${d.against}`).join(', ') || 'none';
  check('stoneskin: DR 10/adamantine', drs([['stoneskin', 7]]), '10/adamantine');
  check('righteous might: DR 5, 10 from caster level 15', drs([['righteous-might', 9]]) + ' | ' + drs([['righteous-might', 15]]), '5/evil or good (the opposite of your alignment) | 10/evil or good (the opposite of your alignment)');
  check('two DR/magic effects: the higher counts; other kinds listed', drs([['form-of-the-dragon-2', 9], ['frightful-aspect', 15], ['stoneskin', 9]]), '10/magic, 10/adamantine');
}

// Path of War (third-party): initiator level, maneuver levels, slots, learning, stances, class features.
{
  const M = await import('./maneuvers.js');
  const tp = await fetch('data/third-party.json').then(r => r.json());
  const pc = id => tp.classes.find(c => c.id === id);
  const byId = new Map(tp.maneuvers.map(m => [m.id, m]));
  const warlord = pc('warlord'), stalker = pc('stalker'), warder = pc('warder');
  check('Path of War: classes with initiator data', [warlord, stalker, warder].every(c => c?.initiator && c.progression.length === 20), true);
  check('warlord: Charisma, five disciplines + Piercing Thunder or Tempest Gale',
    `${warlord.initiator.ability} ${warlord.initiator.disciplines.length} ${warlord.initiator.choose.join('/')}`, 'cha 5 Piercing Thunder/Tempest Gale');
  const ct = list => list.map(([c, level]) => ({ cls: c, level }));
  const fighter = classes.find(c => c.id === 'fighter');
  check('initiator level: single class', M.initiatorLevel(ct([[warlord, 5]]), 'warlord'), 5);
  check('initiator level: + half the other levels', M.initiatorLevel(ct([[warlord, 4], [fighter, 3]]), 'warlord'), 5);
  check('initiator level: no martial class, half the character level', M.initiatorLevel(ct([[fighter, 7]]), 'warlord'), 3);
  check('max maneuver level by initiator level', [1, 2, 3, 6, 16, 17, 20].map(M.maxManeuverLevel).join(','), '1,1,2,3,8,9,9');
  check('warlord 1st level: 6 known, 4 readied, 1 stance', JSON.stringify(M.maneuverSlots(warlord, 1)), '{"known":6,"readied":4,"stances":1}');
  check('Extra Readied Maneuver and Advanced Study add', JSON.stringify(M.maneuverSlots(warder, 1, M.maneuverFeatCounts(['Extra Readied Maneuver', 'Advanced Study']))),
    '{"known":7,"readied":4,"stances":1}');
  check('disciplines: the "either" pick joins', M.disciplinesFor(warlord, 'Tempest Gale').includes('Tempest Gale') && !M.disciplinesFor(warlord, '').includes('Tempest Gale'), true);
  const gl = tp.maneuvers.filter(m => m.discipline === 'Golden Lion');
  const needsOne = gl.find(m => m.prerequisite === 1 && m.level === 3);
  const free = gl.filter(m => m.prerequisite === 0 && m.type !== 'stance');
  const ctx = known => ({ disciplines: M.disciplinesFor(warlord, ''), il: 5, known, byId });
  check(`${needsOne.name}: needs one other Golden Lion maneuver`, M.canLearn(needsOne, ctx([])).ok, false);
  check(`${needsOne.name}: with one known`, M.canLearn(needsOne, ctx([free[0].id])).ok, true);
  check('a level too high for the initiator level', M.canLearn(gl.find(m => m.level === 4), ctx(free.map(m => m.id))).why.startsWith('level 4'), true);
  check('another class’s discipline', M.canLearn(tp.maneuvers.find(m => m.discipline === 'Iron Tortoise'), ctx([])).ok, false);
  const tidy = M.tidyChoices({ known: [free[0].id, free[1].id, 'nope'], readied: [free[1].id, 'x'], stances: [free[0].id], stance: 'x' }, { known: 1, readied: 4, stances: 1 }, byId);
  check('tidy: unknown ids out, cut to the slots, readied only from known', JSON.stringify(tidy), JSON.stringify({ discipline: '', known: [free[0].id], stances: [], readied: [], stance: '' }));
  const st = name => M.stanceEffects(tp.maneuvers.find(m => m.name === name), 9).map(e => [e, ...(e.more || [])].map(x => `${x.target} ${x.type} ${x.value}`).join('; ')).join('');
  check('Iron Hand Stance at initiator level 9: +3 shield', st('Iron Hand Stance'), 'ac shield 3');
  check('Silver Crane Waltz at 9: +5 init, +3 Ref and AC (insight)', st('Silver Crane Waltz'), 'init insight 5; ref insight 3; ac insight 3');
  check('a stance with no plain numbers: nothing counted', st('Circular Stance'), '');
  const fxs = M.martialClassEffects([{ cls: stalker, level: 6, initMod: 3 }, { cls: warlord, level: 3, initMod: 2 }])
    .map(e => [e, ...(e.more || [])].map(x => `${x.target} ${x.type} ${x.value}`).join('; '));
  check('stalker 6: dodge +2, combat insight +3; warlord 3: Will +2', fxs.join(' | '), 'ac dodge 2 | init insight 3; ref insight 3 | will untyped 2');
  check('stalker ki pool: half level + initiation modifier', M.martialDaily([{ cls: stalker, level: 5, initMod: 2 }])[0].max, 4);
  check('warder: Combat Reflexes', M.martialFeats([{ cls: warder, level: 1 }]).join(), 'Combat Reflexes');
  check('Path of War feats: Greater Unarmed Strike is one', tp.feats.some(f => f.name === 'Greater Unarmed Strike' && f.third_party === 'path-of-war'), true);
  // Path of War Expanded: harbinger, mystic, zealot.
  const harbinger = pc('harbinger'), mystic = pc('mystic'), zealot = pc('zealot');
  check('Expanded: harbinger Int, mystic Wis, zealot Cha', [harbinger, mystic, zealot].map(c => `${c.initiator.ability} ${c.progression.length}`).join(), 'int 20,wis 20,cha 20');
  check('mystic 1st level: 7 known, 5 readied (2 granted), 1 stance', JSON.stringify(M.maneuverSlots(mystic, 1)), '{"known":7,"readied":5,"stances":1,"granted":2}');
  const hfx = lv => M.martialClassEffects([{ cls: harbinger, level: lv, initMod: 4 }]).map(e => [e, ...(e.more || [])].map(x => `${x.target} ${x.type} ${x.value}`).join('; '));
  check('harbinger 1 (Int +4): attack +2 insight, speed +10', hfx(1).join(' | '), 'attack insight 2 | speed competence 10');
  check('harbinger 10: damage +4 too, speed +20', hfx(10).join(' | '), 'attack insight 2; damage insight 4 | speed competence 20');
  check('zealot 1 (Cha +3): 1 power point + 1 bonus', M.martialDaily([{ cls: zealot, level: 1, initMod: 3 }])[0].max, 2);
  check('zealot 5: Diehard; 4: not yet', `${M.martialFeats([{ cls: zealot, level: 5 }]).join()}|${M.martialFeats([{ cls: zealot, level: 4 }]).join()}`, 'Diehard|');
  check('zealot missions: three', tp.talents.filter(t => t.kind === 'pow-mission').map(t => t.name).join(), 'Creation,Destruction,Protection');
  check('maneuvers: every one has a discipline, type and level', tp.maneuvers.every(m => m.discipline && ['strike', 'boost', 'counter', 'stance'].includes(m.type) && m.level >= 1 && m.level <= 9), true);
}

// Unarmed strike extras: ki strike, Jabbing Style, Linnorm Style, exploit weakness.
{
  {
    const D2 = await import('./defense.js');
    const monk = { kiPool: true, exploit: true, ironLimb: true, flowingDodge: 5, level: 13 };
    const keys = D2.defenseSwitches({ monk, haveFeats: ['Linnorm Style'] }).map(x => x.key);
    check('monk switches: both exploit weakness uses, both iron limb, both Linnorm halves, ki and flowing dodge',
      ['exploitWeakness', 'exploitDefense', 'ironLimb', 'ironLimbKi', 'linnormStance', 'linnormStyle', 'kiFlurry', 'kiSpeed', 'kiDefense', 'flowingDodge'].every(k => keys.includes(k)), true);
    const fx = c => D2.defenseEffects(c, { monk, haveFeats: ['Linnorm Style'] }).map(f => `${f.target}:${f.type}:${f.value}`).join(' ');
    check('exploit weakness, read a foe (monk 13): +6 dodge AC, Reflex, Sense Motive', fx({ exploitDefense: true }), 'ac:dodge:6 ref:untyped:6 skill:Sense Motive:untyped:6');
    check('iron limb with ki: +4 shield AC and CMD', fx({ ironLimbKi: true }), 'ac:shield:4 cmd:shield:4');
    check('ki speed and defense; flowing dodge 3 adjacent; Linnorm in style -2 AC', fx({ kiSpeed: true, kiDefense: true, flowingDodge: 3, linnormStance: true }),
      'speed:untyped:20 ac:dodge:4 ac:dodge:3 ac:untyped:-2');
    check('flowing dodge: no more than the Wisdom limit', fx({ flowingDodge: 9 }), 'ac:dodge:5');
    check('ki costs: extra attack, speed, defense, iron limb +4, ninja Stealth', Object.keys(D2.KI_COST).join(), 'kiFlurry,kiSpeed,kiDefense,ironLimbKi,kiStealth');
  }
  const TM = await import('./talented-monk.js');
  const kw = TM.tidyKiWeapons({ enh: 2, abilities: [{ id: 'flaming', name: 'Flaming', bonus: 1 }, { id: 'keen', name: 'Keen', bonus: 1 }], on: true });
  check('ki weapons: +2 and flaming fit in 3 ki; keen is one too many', `${kw.abilities.map(x => x.id)} ${TM.kiWeaponsCost(kw)} ${kw.on}`, 'flaming 3 true');
  check('ki weapons: off when nothing is chosen; enhancement capped at 3', `${TM.tidyKiWeapons({ on: true }).on} ${TM.tidyKiWeapons({ enh: 7 }).enh}`, 'false 3');
  const ke = TM.kiWeaponsEntry({ id: 'unarmed-strike', enh: 1, abilities: [{ id: 'flaming' }] }, kw);
  check('ki weapons on: the higher enhancement, abilities not doubled', `${ke.enh} ${ke.abilities.map(x => x.id)}`, '2 flaming');
  check('ki weapons off: the weapon as it is', TM.kiWeaponsEntry({ enh: 1 }, { ...kw, on: false }).enh, 1);
  check('ki weapons text', TM.kiWeaponsText(kw), '+2, flaming (3 ki)');
  const RO = await import('./race-options.js');
  const rr = (id, alts = []) => RO.raceResistances(RO.raceWithAlternates(races.find(r => r.id === id), alts))
    .map(x => (x.choice ? `${x.choice.join('/')} ${x.value}?` : `${x.type} ${x.value}`)).join(', ');
  const fl = (id, alts = []) => { const f = RO.raceFlySpeed(RO.raceWithAlternates(races.find(r => r.id === id), alts)); return f ? `${f.speed} ${f.maneuverability}` : 'none'; };
  check('fly speed: strix 60 average; wing-clipped 20 poor; human none', [fl('strix'), fl('strix', ['Wing-Clipped']), fl('human')].join('|'), '60 average|20 poor|none');
  check('fly speed: wyvaran 30 clumsy (with ... maneuverability)', fl('wyvaran'), '30 clumsy');
  check('racial resistance: aasimar acid, cold, electricity 5', rr('aasimar'), 'acid 5, cold 5, electricity 5');
  check('racial resistance: tiefling cold, electricity, fire 5', rr('tiefling'), 'cold 5, electricity 5, fire 5');
  check('racial resistance: suli acid, cold, electricity, fire 5', rr('suli'), 'acid 5, cold 5, electricity 5, fire 5');
  check('racial resistance: human none; dwarf with Desert Delver cold and fire 1', `${rr('human')}|${rr('dwarf', ['Desert Delver'])}`, '|cold 1, fire 1');
  check('racial resistance: elf with Elemental Resistance is one choice', rr('elf', ['Elemental Resistance']), 'acid/cold/electricity/fire 5?');
  check('racial resistance: dragon-scaled kobold is one choice by color', rr('kobold', ['Dragon-Scaled']), 'acid/electricity/fire/cold 5?');
  const E = await import('./effects.js');
  const re = E.buffById.get('resist-energy');
  const fire20 = re.forms.findIndex(f => f.label.startsWith('Fire 20')) + 1;
  const ring = E.buffById.get('ring-of-energy-resistance');
  const fire10 = ring.forms.findIndex(f => f.label.startsWith('Fire 10')) + 1;
  const cold = ring.forms.findIndex(f => f.label.startsWith('Cold 30')) + 1;
  check('resist energy: fire 20 and a ring of fire 10 -> fire 20 (they don’t stack); cold 30 from another ring',
    JSON.stringify(E.effectResist([{ id: 'resist-energy', cl: fire20 }, { id: 'ring-of-energy-resistance', cl: fire10 }, { id: 'ring-of-energy-resistance', cl: cold }]).map(r => [r.type, r.value])),
    '[["cold",30],["fire",20]]');
  check('protection from energy: absorbs, listed apart', E.effectResist([{ id: 'protection-from-energy', cl: 4 }]).map(r => `${r.type} ${r.absorb}`).join(), 'fire true');
  const { goldForLeft, sellGold } = await import('./equipment.js');
  check('Sell: a bought 2,000 gp item gives 1,000 (Gold 5,000 -> 4,000, Left up 1,000)', JSON.stringify(sellGold(5000, 2000, 2000)), '{"gold":4000,"gets":1000}');
  check('Sell: found (free) 2,000 gp item adds 1,000 to Gold', sellGold(5000, 2000, 0).gold, 6000);
  check('Sell: crafted for 1,000, sells for 1,000: Gold unchanged', sellGold(5000, 2000, 1000).gold, 5000);
  check('Gold left now: 0 left with 1,234.5 gp spent sets Gold to 1,234.5', goldForLeft('0', 1234.5), 1234.5);
  check('Gold left now: 200 left, 50 spent: Gold 250; blank or negative: no change', `${goldForLeft(200, 50)} ${goldForLeft('', 50)} ${goldForLeft(-1, 50)}`, '250 null null');
  const CF = await import('./class-features.js');
  const D = await import('./defense.js');
  const W = await import('./weapons.js');
  const tp = await fetch('data/third-party.json').then(r => r.json());
  const tmCls = tp.classes.find(c => c.id === 'talented-monk');
  const monk = classes.find(c => c.id === 'monk');
  const ks = (counts, opts) => CF.kiStrike(counts, opts)?.kinds.join(', ') ?? 'none';
  check('ki strike: monk 3 none, 4 magic', `${ks([{ cls: monk, level: 3 }])} | ${ks([{ cls: monk, level: 4 }])}`, 'none | magic');
  check('ki strike: monk 16', ks([{ cls: monk, level: 16 }]), 'magic, cold iron, silver, lawful, adamantine');
  check('ki strike: talented monk needs the ki pool edge', ks([{ cls: tmCls, level: 13 }], { alignment: 'LN' }), 'none');
  check('ki strike: talented monk 13 LN with ki pool', ks([{ cls: tmCls, level: 13 }], { alignment: 'LN', kiPool: true }), 'magic, cold iron, silver, lawful');
  check('ki strike: talented monk LG picks one, TN none', `${ks([{ cls: tmCls, level: 10 }], { alignment: 'LG', kiPool: true })} | ${ks([{ cls: tmCls, level: 10 }], { alignment: 'N', kiPool: true })}`,
    'magic, cold iron, silver, lawful or good | magic, cold iron, silver');
  check('Jabbing Style: 1d6 and 2d6; with Jabbing Master 2d6 and 4d6',
    `${CF.unarmedStyleDamage(['Jabbing Style']).map(j => j.dice)} | ${CF.unarmedStyleDamage(['Jabbing Style', 'Jabbing Master']).map(j => j.dice)} | ${CF.unarmedStyleDamage([]).length}`, '1d6,2d6 | 2d6,4d6 | 0');
  const unarmed = { id: 'unarmed-strike', name: 'Unarmed Strike', group: 'unarmed', finesse: true, damage: { m: '1d3' }, critical: '×2' };
  const mod = { str: -2, dex: 4, wis: 5 };
  const base = { weapon: unarmed, bab: [13], mod, haveFeats: ['Weapon Finesse'] };
  check('Linnorm Style: Wisdom instead of Strength on unarmed damage', W.weaponAttack({ ...base, training: CF.linnormRows(['Linnorm Style'], mod) }).damage, '1d3+5');
  check('Linnorm Style: not when Strength is higher', CF.linnormRows(['Linnorm Style'], { str: 3, wis: 1 }).length, 0);
  check('Linnorm Vengeance: +2 attack', W.weaponAttack({ ...base, training: CF.linnormRows(['Linnorm Style', 'Linnorm Vengeance'], mod) }).attacks[0], 19);
  check('exploit weakness switch: +2 attack while on', JSON.stringify(D.defenseEffects({ exploitWeakness: true }, { exploit: true }).map(f => [f.target, f.value])), '[["attack",2]]');
  check('Linnorm Style switch only with the feat', [D.defenseSwitches({ haveFeats: ['Linnorm Style'] }), D.defenseSwitches({})].map(l => l.some(s => s.key === 'linnormStyle')).join(), 'true,false');
}

// Other classes' versions of the talented monk's pieces: ninja ki switches, weapon bonds, effects that spend a use.
{
  const D3 = await import('./defense.js');
  const nk = D3.defenseSwitches({ ninja: true }).map(s => s.key);
  check('ninja ki pool: extra attack, +20 ft., +4 Stealth, no dodge', ['kiFlurry', 'kiSpeed', 'kiStealth'].every(k => nk.includes(k)) && !nk.includes('kiDefense'), true);
  check('ninja ki Stealth: +4 insight', JSON.stringify(D3.defenseEffects({ kiStealth: true }, { ninja: true }).map(f => [f.target, f.type, f.value])), '[["skill:Stealth","insight",4]]');
  const WB = await import('./weapon-bonds.js');
  const cls = id => classes.find(c => c.id === id);
  const bud = (id, lv) => WB.bondsFor([{ cls: cls(id), level: lv }], 'LG').map(b => `${b.id} ${b.budget}`).join();
  check('weapon bonds: magus 1 +1, 9 +3, 17 +5', [1, 9, 17].map(l => bud('magus', l)).join(' | '), 'arcane-pool 1 | arcane-pool 3 | arcane-pool 5');
  check('weapon bonds: paladin 4 none, 5 +1, 20 +6', [4, 5, 20].map(l => bud('paladin', l)).join(' | '), ' | divine-bond 1 | divine-bond 6');
  check('weapon bonds: warpriest 4 +1, 20 +5; antipaladin 8 +2', `${bud('warpriest', 4)} | ${bud('warpriest', 20)} | ${bud('antipaladin', 8)}`, 'sacred-weapon 1 | sacred-weapon 5 | fiendish-boon 2');
  check('weapon bonds: magus abilities from 5th', [4, 5].map(l => WB.bondsFor([{ cls: cls('magus'), level: l }])[0].abilities).join(), 'false,true');
  const sw = a => WB.bondsFor([{ cls: cls('warpriest'), level: 8 }], a)[0].allowed;
  check('sacred weapon: good adds holy and ghost touch, neutral spell storing', `${sw('NG').includes('Holy')} ${sw('NG').includes('Ghost Touch')} ${sw('N').includes('Spell Storing')} ${sw('LE').includes('Holy')}`, 'true true true false');
  const t = WB.tidyBond({ enh: 2, abilities: [{ id: 'flaming', name: 'Flaming', bonus: 1 }, { id: 'speed', name: 'Speed', bonus: 3 }], weapon: 0, on: true }, 3);
  check('weapon bond tidied to its budget: +2 and flaming fit +3, speed dropped', `${t.abilities.map(x => x.id)} ${WB.bondCost(t)} ${t.weapon} ${t.on}`, 'flaming 3 0 true');
  const be = WB.bondEntry({ id: 'longsword', enh: 4, abilities: [{ id: 'flaming' }] }, t);
  check('weapon bond on: enhancement stacks to +5, abilities not doubled', `${be.enh} ${be.abilities.map(x => x.id)}`, '5 flaming');
  const fl = { enh: 1, abilities: [{ id: 'flaming', bonus: 1 }] };
  const sw2 = WB.fitBond({ ...fl, abilities: [...fl.abilities, { id: 'frost', bonus: 1 }] }, 2, 'frost');
  check('weapon bond: frost past the budget swaps out flaming', `${sw2.enh} ${sw2.abilities.map(a => a.id)}`, '1 frost');
  const up = WB.fitBond({ ...fl, enh: 2 }, 2, 'enh');
  check('weapon bond: +2 past the budget drops the abilities', `${up.enh} ${up.abilities.length}`, '2 0');
  const big = WB.fitBond({ enh: 2, abilities: [{ id: 'speed', bonus: 3 }] }, 3, 'speed');
  check('weapon bond: speed (+3) past the budget lowers the enhancement', `${big.enh} ${big.abilities.map(a => a.id)}`, '0 speed');
  check('weapon bond: within the budget, nothing changes', WB.bondCost(WB.fitBond(fl, 3, 'enh')), 2);
  check('weapon bond problems: abilities need +1 first', WB.bondProblems({ enh: 0, abilities: [{ id: 'keen', bonus: 1 }] }, 0).length, 1);
  const E2 = await import('./effects.js');
  const uses = [{ key: 'smite-evil', name: 'Smite evil' }, { key: 'judgment', name: 'Judgment' }, { key: 'rage', name: 'Rage' }];
  check('switching smite evil on takes a use', E2.effectSpends([], [{ id: 'smite-evil' }], uses).join(), 'smite-evil');
  check('changing one judgment for another takes nothing', E2.effectSpends([{ id: 'judgment-justice' }], [{ id: 'judgment-justice', on: false }, { id: 'judgment-destruction' }], uses).join(), '');
  check('rage: one round; already on, none', `${E2.effectSpends([], [{ id: 'barbarian-rage' }], uses)} | ${E2.effectSpends([{ id: 'barbarian-rage' }], [{ id: 'barbarian-rage' }], uses)}`, 'rage | ');
}

// Spell ranges at a caster level (spell-math.js rangeAt).
{
  const { rangeAt } = await import('./spell-math.js');
  check('close at caster level 4: 35 ft.', rangeAt('close (25 ft. + 5 ft./2 levels)', 4), '35 ft.');
  check('close at caster level 5: still 35 ft. (every 2 levels)', rangeAt('close (25 ft. + 5 ft./2 levels)', 5), '35 ft.');
  check('medium at caster level 3: 130 ft.', rangeAt('medium (100 ft. + 10 ft./level)', 3), '130 ft.');
  check('long at caster level 10: 800 ft.', rangeAt('long (400 ft. + 40 ft./level)', 10), '800 ft.');
  check('"short" with odd spacing counts as close', rangeAt('short (25 ft. +5 ft. 2/levels)', 6), '40 ft.');
  check('40 ft./level at 5: 200 ft.', rangeAt('40 ft./level', 5), '200 ft.');
  check('1 mile/level at 3: 3 miles', rangeAt('1 mile/level', 3), '3 miles');
  check('fixed ranges and no caster level: nothing', [rangeAt('touch', 5), rangeAt('60 ft.', 5), rangeAt('close (25 ft. + 5 ft./2 levels)', 0)].join('|'), '||');
}

// The notes log (notes-log.js).
{
  const { tidyNotesLog, logNote, removeNote, noteTitle, migrateNotes, NOTES_KEPT } = await import('./notes-log.js');
  const l1 = logNote([], '  Met the duke.\nHe owes us 50 gp.  ', 1000);
  check('logging a note: trimmed, dated', JSON.stringify(l1), JSON.stringify([{ at: 1000, text: 'Met the duke.\nHe owes us 50 gp.' }]));
  check('an empty box logs nothing', logNote(l1, '   ', 2000).length, 1);
  const l2 = logNote(l1, 'Second', 1000);
  check('two notes at the same moment get different times, newest first', l2.map(n => n.at).join(), '1001,1000');
  check('removing a note', removeNote(l2, 1001).map(n => n.text).join(), 'Met the duke.\nHe owes us 50 gp.');
  check('broken entries are dropped', tidyNotesLog([{ at: 5, text: '' }, { at: -1, text: 'x' }, null, { at: 7, text: 'ok' }]).map(n => n.at).join(), '7');
  check('at most ' + NOTES_KEPT + ' notes kept', tidyNotesLog(Array.from({ length: NOTES_KEPT + 5 }, (_, i) => ({ at: i + 1, text: 'n' }))).length, NOTES_KEPT);
  check('a note\'s title is its first line', noteTitle('Quest: find the bell\nmore'), 'Quest: find the bell');
  check('a long first line is cut', noteTitle('x'.repeat(100)).length, 80);
  check('older notes become the first log entry, the box empty', JSON.stringify(migrateNotes({ notes: 'Old notes' }, 9)), JSON.stringify({ notes: '', notesLog: [{ at: 9, text: 'Old notes' }] }));
  check('no old notes: an empty log', JSON.stringify(migrateNotes({}, 9)), JSON.stringify({ notes: '', notesLog: [] }));
  check('a save with a log keeps its box and log', JSON.stringify(migrateNotes({ notes: 'draft', notesLog: [{ at: 3, text: 'a' }] })), JSON.stringify({ notes: 'draft', notesLog: [{ at: 3, text: 'a' }] }));
}

// Ability damage and drain (ability-damage.js); negative levels (effects.js).
{
  const AD = await import('./ability-damage.js');
  const E3 = await import('./effects.js');
  check('ability hurt tidied: bad values dropped', JSON.stringify(AD.tidyAbilityHurt({ str: { damage: 2, drain: -1 }, dex: { damage: 'x' }, foo: { damage: 3 } })),
    JSON.stringify({ str: { damage: 2, drain: 0 } }));
  let h = AD.changeAbilityHurt({}, 'con', 'damage', 1);
  h = AD.changeAbilityHurt(h, 'con', 'damage', 1);
  check('ability damage raised twice', h.con.damage, 2);
  check('ability damage lowered to 0 drops the ability', JSON.stringify(AD.changeAbilityHurt({ str: { damage: 1, drain: 0 } }, 'str', 'damage', -1)), '{}');
  check('damage penalty: −1 per 2 points', [1, 2, 5].map(AD.damagePenalty).join(), '0,-1,-2');
  const night = AD.healAbilityDamage({ str: { damage: 3, drain: 2 }, dex: { damage: 1, drain: 0 } });
  check('rest: 1 point of each heals, drain stays', JSON.stringify([night.hurt, night.healed]), JSON.stringify([{ str: { damage: 2, drain: 2 } }, { str: 1, dex: 1 }]));
  check('bed rest: 2 points of each', JSON.stringify(AD.healAbilityDamage({ wis: { damage: 3, drain: 0 } }, true).hurt), JSON.stringify({ wis: { damage: 1, drain: 0 } }));
  const sc = { str: 10, dex: 0, con: 12, int: 10, wis: 10, cha: 10 };
  check('warnings: Dex 0 paralyzed, Con damage to the score dead, Str damage to the score unconscious',
    AD.abilityHurtWarnings(sc, { con: { damage: 12, drain: 0 }, str: { damage: 10, drain: 0 } }).map(w => `${w.ability}:${w.text.split(' ')[0]}`).join(), 'str:unconscious,dex:paralyzed,con:dead');
  check('no negative levels', E3.negativeLevels([]), 0);
  const b2 = E3.setNegativeLevels([], 2);
  check('two negative levels', `${E3.negativeLevels(b2)} ${E3.effectTotals(b2).negLevels}`, '2 2');
  check('one taken off', E3.negativeLevels(E3.setNegativeLevels(b2, 1)), 1);
  check('none left: switched off', JSON.stringify(E3.setNegativeLevels(b2, 0)), JSON.stringify([{ id: 'energy-drained', cl: 2, on: false }]));
  const wiz = characterStats({ race: race('human'), cls: cls('wizard'), level: 5, baseScores: scores(10, 10, 10, 16, 10, 10), effects: E3.effectTotals(b2) });
  check('2 negative levels: wizard 5 casts at caster level 3', spellContext({ cls: cls('wizard'), effectiveLevel: 5, stats: wiz, size: 'Medium' }).cl, 3);
  const t = skillTotal({ name: 'Climb', ranks: 1, scores: { str: 14 }, isClassSkill: false, damage: { str: 4 } });
  check('4 Str damage: Climb −2', t.total, 1);
}

// The report: every check above (it must stay last, or later checks' failures go unseen).
const failed = results.filter(r => !r.pass);
document.getElementById('list').innerHTML = results.map(r =>
  `<li class="${r.pass ? 'pass' : 'fail'}">${r.pass ? '✓' : '✗'} ${r.name}` +
  (r.pass ? '' : ` — expected ${r.expected}, got ${r.actual}`) + '</li>').join('');

document.getElementById('summary').textContent =
  failed.length ? `${failed.length} of ${results.length} checks FAILED` : `All ${results.length} checks passed`;
document.getElementById('summary').className = failed.length ? 'fail' : 'pass';
