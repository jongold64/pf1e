// Page code: loads the data, builds the controls, switches tabs, and shows the results from the rules modules.
import { levelIncreases, abilityModifier, finalScores,
  ABILITIES, ABILITY_NAMES, BUDGETS, POINT_COSTS, INCREASE_LEVELS, scoreRange,
  EXTRA_SLOTS,
  pointsSpent, racialAdjustments, characterStats, hitDieSize, averageHpPerLevel, hpForLevel, saveBreakdown, initiativeBreakdown, acBreakdown, maneuverBreakdown, MONK_IDS, formatBab, spellsPerDay, classCounts, initiative, combatManeuvers, CASTING_ABILITY,
  currentHp, changeHp, applyHp, addTempHp, TEMP_HP_SOURCES, hpStatus, channelEnergy, layOnHands, smite, SIZE_AC, carryingCapacity, encumbrance, slowedSpeed, fastMovement,
  XP_TABLE, xpProgress,
} from './rules.js';
import {
  BONUS_FEAT_RULES, featSlots, slotAccepts, grantedFeatsFor, proficiencyFeatsFor, featContext, featureIndex, checkFeat,
  repeatable, featEffects, slotCharacterLevel, CHOICE_FEATS, SPELL_SCHOOLS, featApplied, setBloodlineFeats, setStyleFeats,
} from './feats.js';
import { castingClasses, casterLevelOf, ARCANE } from './multiclass.js';
import { checkRequirements, castingByTradition } from './prestige.js';
import { proficiencyTest, weaponWeight, WEAPON_SIZES, setAmmoData, AMMO_MATERIALS, ammoPiecePrice } from './weapons.js';
import { tickUsed, boxGroups, MAX_BOXES } from './consumables.js';
import { nextRound, buffRounds, buffSpell } from './rounds.js';
import { rest, durationHours } from './rest.js';
import { tidyAbilityHurt, changeAbilityHurt, healAbilityDamage, abilityHurtWarnings } from './ability-damage.js';
import { setUntrainedOk,
  SKILLS, SKILL_FEATS, CRAFTS, skillBreakdown, splitSkill, skillInfo, classSkillTest, skillRanksAvailable, skillRanksByLevel, racialSkillBonuses, skillTotal, setCustomSkills } from './skills.js';
import { armorEffects, speedInArmor, withRacialMaxDex, armorAttackPenalty } from './armor.js';
import { fitLines, openLines, $, esc, signed, ordinal, paragraphs, facts, sourceText, closePopupsOnOutsideClick } from './dom.js';
import { initArmorTab, renderArmorTab, armorDetails, showArmorWhy, popArmor, setCombatSwitch, switchValue, showDefenseWhy } from './tab-armor.js';
import { defenseEffects, KI_COST, ARMOR_REVELATIONS, revelationArmor, instantArmorId, unhinderedArmor } from './defense.js';
import { initSpellList, renderSpellList, showSpell } from './tab-spells.js';
import { initItemsTab, renderItemsTab, renderMyItems, showItem } from './tab-items.js';
import { renderCrafting } from './tab-crafting.js';
import { initEquipmentTab, renderEquipmentTab, renderEquipment, showGear, gearDetails, moneyNow, goldNow } from './tab-equipment.js';
import { equipmentTotals, magicItemTotals, sizeWeightFactor, formatGp, WEALTH_BY_LEVEL, startingGold, tidyNoCharge, tidyAdjustments, usedUpGold, gearPaid, maxCharges } from './equipment.js';
import { initWeaponsTab, renderWeaponsTab, renderMyWeapons, showWeapon } from './tab-weapons.js';
import { popBlast, initBlast } from './tab-blast.js';
import { askAmount } from './amount-prompt.js';
import { customItemEffects, customItemNotes, tidyCustomItems } from './custom-items.js';
import { tidyProjects } from './mundane-craft.js';
import { tidyCustomGear, customGearWeight } from './custom-gear.js';
import { tidyCustomWeapons, customWeaponRecord } from './custom-weapons.js';
import { tidyCustomSpells, customSpellRecord } from './custom-spells.js';
import { tidyCustomArmor, customArmorRecord } from './custom-armor.js';
import { FEAT_TYPES, customFeatRecord, customFeatEffects, tidyCustomFeats } from './custom-feats.js';
import { customTraitRecord, tidyCustomTraits } from './custom-traits.js';
import { tidyCustomSkills } from './custom-skills.js';
import { BAB_KINDS, customClassRecord, tidyCustomClasses } from './custom-classes.js';
import { RACE_SIZES, RACE_TYPES, RACE_SPEEDS, customRaceRecord, tidyCustomRaces } from './custom-races.js';
import { GENDERS, heightRow, rollHeightWeight, heightRange, formatHeight, parseHeight, parseWeight, AGE_GROUPS, ageRow, ageGroup, rollAge, HAIR, EYES, SKIN, pickOne } from './details.js';
import { wheelHtml, startWheels, syncWheels } from './wheel.js';
import { renderMundaneCraft, initMundaneCraft } from './tab-mundane-craft.js';
import { allLanguages, languageState, tidyLanguages } from './languages.js';
import { initSearch } from './search-ui.js';
import { raceTerms, termButtons, initTermPopover } from './race-terms.js';
import { cleanAbilities, craftingAvailable, craftedItemCost } from './crafting.js';
import { withMaterial, materialById, weaponMaterialById } from './materials.js';
import { itemBuffs, abilityEntries, gearMagic } from './item-effects.js';
import { featureHandling, HANDLING } from './feature-coverage.js';
import { renderBuild, popDailyUses, newDayPrepared, bigCard, castSpellNumbers } from './tab-build.js';
import { burnState, infusionCosts, elementalDefense, forceWardTemps, blastPlan, blastPlanText, tidyBlastPlan } from './burn.js';
import { archetypeBonusEffects } from './archetype-bonuses.js';
import { dailyUses, powerUses, usesLeft } from './daily.js';
import { spellStrikeRules } from './spell-strike.js';
import { popWeaponPart, showAttackDetails, showCombatSwitch, popKiWeapons, popBond, popSpellstrike } from './tab-weapons.js';
import { popSpell, preparers, slotCount, spellsLeftToChoose, spellDetails, freeSpellsFor } from './tab-spells.js';
import { tabsToDo, nextToDo } from './tab-todo.js';
import { UNDO_MAX, changedKeys, undoWords, joinsLast } from './undo.js';
import { featShort, traitShort, firstSentence, shortThenFull } from './short-rules.js';
import { popBuff, popOnNow } from './tab-effects.js';
import { popSource, itemRowChange, itemRowClick, ownedSources } from './item-rows.js';
import { ownedItemUses } from './item-uses.js';
import { DEITY_CLASSES, NO_DEITY, deityDomainWhy, favoredWeaponIds, blessingWhy, blessingUses } from './deities.js';
import { archetypeChoices, archetypeChoiceEffects, kensaiEffects, diminishedSpellcasting, blackBlade, choiceSources } from './archetype-choices.js';
import { buffById, BONUS_TYPES, TARGETS, SKILL_TARGET_NAMES, effectTotals, shiftSize, activeBonuses, countedBonuses, setEffectMods, missChance, effectSpends, speedWithEffects, toggleCondition, ALL_CONDITIONS, negativeLevels, setNegativeLevels } from './effects.js';
import { FLAWS, flawById, flawEffects } from './flaws.js';
import { talentSlots, talentOptions, ruleOf, pluralOf, archetypeEffects, featTalentSlots, withBasicTalent, invocationTalents } from './talents.js';
import { initEffects } from './tab-effects.js';
import { companionLevel, ANIMAL_SKILLS, TRICKS } from './companion.js';
import { renderFamiliar } from './tab-familiar.js';
import { initEidolon, renderEidolon } from './tab-eidolon.js';
import { bondsFor, tidyBonds } from './weapon-bonds.js';
import { TALENTED_MONK, talentedMonkPicks, talentedMonkEffects, talentedMonkDaily, talentedMonkFeats, tidyKiWeapons } from './talented-monk.js';
import { classFeatureEffects, armorTrainingStage, uncannyDodge, classDamageReduction, classSenses, spellResistance, classNumbers, archetypeAttacks, situationalBonuses, skillAccess, classAttacks, weaponTraining, sacredWeaponDice, powerAttack } from './class-features.js';
import { naturalAttacks, naturalAttackRows } from './natural-attacks.js';
import { initCompanion, renderCompanion } from './tab-companion.js';
import { DOMAIN_CLASSES, domainChoices, domainConflict, domainGrants } from './domains.js';
import { classWithArchetypes, archetypeConflict, replacedEntries, featureDescription, archetypesFor, unchainedFit, kiPowerTrades, UNCHAINED_FROM, offTableFeatures } from './archetypes.js';
import { raceWithAlternates, replacedTraits, alternateConflict, favoredOption, favoredOptionTotal, favoredChoices, raceBonusFeats } from './race-options.js';
import { traitEffects, traitSlotCount, traitCombat } from './traits.js';
import { initTraits, renderTraits } from './tab-traits.js';
import { openRoster, saveRoster, loadCharacter, saveCharacter, removeCharacter, setArchived, nextCharacter, newId, idDate, exportData, importData, exportedDate, shortDate, exportFileName, olderCopies, copiesOf } from './storage.js';
import { BACKUP_KEY, tidyBackups, needsBackup, agoWords } from './backup.js';
import { folderSaveSupported, savedFolder, chooseFolder, saveToFolder } from './folder-save.js';
import { buildSheet } from './sheet.js';
import { initRolls, rollButton, setRollOptions, setRollWho, rollHistory, clearRolls, rollLinesHtml, rollWhen } from './roll-ui.js';
import { spellContext } from './spell-math.js';
import { HERO_POINT_USES, heroPointMax, heroPointsAfter, clampHeroPoints, spendHeroPoint } from './hero-points.js';
import { randomDie, rollDamage } from './dice.js';
import { yourTurn, TURN_RULES } from './turn-help.js';
import { PLACE_KEY, tidyPlaces, placeToOpen } from './place.js';
import { TEXT_KEY, TEXT_SIZES, tidyTextSize, stepTextSize } from './text-size.js';
import { numberChanges } from './preview.js';
import { partyHp, partySaves, partyOrder } from './party.js';
import { watchForUpdates, versionText } from './update-check.js';
import { swipeDir, tabBeside } from './swipe.js';
import { HOLD_MS, HOLD_SLOP, holdText, tipPlace } from './hold-help.js';
import { logNote, removeNote, noteTitle, migrateNotes, NOTE_MAX } from './notes-log.js';
import { VERSIONS_KEEP, versionsKey, tidyVersions, addVersion, dayOf, versionDay } from './versions.js';
import { HP_LOG_MAX, hpDiff, logHp, takeBackHp, hpLogWords } from './hp-log.js';
import { weaponSummaries } from './tab-weapons.js';
import { ALIGNMENTS, ALIGNMENT_NAMES, alignmentProblems } from './alignment.js';
import { tidyChoices, initiatorClasses, initiatorLevel, maxManeuverLevel, maneuverSlots, disciplinesFor, initiationModifier,
         maneuverFeatCounts, choiceProblems, stanceEffects, martialClassEffects, martialDaily, martialFeats } from './maneuvers.js';
import { renderManeuvers, initManeuvers } from './tab-maneuvers.js';

const RACE_GROUPS = [['core', 'Core'], ['featured', 'Featured'], ['uncommon', 'Uncommon'], ['other', 'Other'], ['third-party', 'Third-party'],
                     ['custom', 'My custom races']];
const CLASS_GROUPS = [['core', 'Core'], ['base', 'Base'], ['hybrid', 'Hybrid'], ['occult', 'Occult'], ['unchained', 'Unchained'],
                      ['alternate', 'Alternate'], ['prestige', 'Prestige'], ['third-party', 'Third-party'], ['custom', 'My custom classes']];
const TABS = ['character', 'abilities', 'classes', 'feats', 'skills', 'spells', 'magic-items', 'craft', 'armor', 'weapons', 'equipment', 'build', 'guide'];

// Everything loaded from data/. Spells and magic items are big, so they load the first time they're needed.
const data = {
  races: [], classes: [], feats: [], featsById: new Map(), armor: [], armorById: new Map(),
  spells: null, items: null, itemsById: null, gear: null, gearById: null, weapons: null, weaponsById: null,
};
const pending = {};
function loadOnce(name, file, prepare = x => x) {
  pending[name] ??= fetch(file).then(r => r.json()).then(prepare).then(x => { data[name] = x; return x; });
  return pending[name];
}
// Mythic spells are already left out of the data file.
const loadSpells = () => loadOnce('spells', 'data/spells.json', spells => {
  data.spellsById = new Map(spells.map(s => [s.id, s]));
  return spells;
});
const loadItems = () => loadOnce('items', 'data/magic-items.json', items => {
  data.itemsById = new Map(items.map(i => [i.id, i]));
  return items;
});
// Weapons, and the ammunition launchers use (data/ammo.json).
const loadWeapons = () => loadOnce('weapons', 'data/weapons.json', async weapons => {
  data.weaponsById = new Map(weapons.map(w => [w.id, w]));
  data.ammo = await fetch('data/ammo.json').then(r => r.json());
  setAmmoData(data.ammo);
  return weapons;
});
const loadGear = () => loadOnce('gear', 'data/equipment.json', gear => {
  data.gearById = new Map(gear.map(i => [i.id, i]));
  return gear;
});

// Set by render() and used by the feat picker and tabs, so everything checks rules the same way.
let view = null;
let pickerSlotId = null;
let tab = 'character';
let raceItems = [];
// Popup text for the class feature buttons on the Classes card (rebuilt on each draw).
let classItems = [];
let alsoItems = [];  // the Feats tab's "From your class" list, for its popups

const state = {
  name: '',                  // the player's name for the character; '' shows "Human Fighter 1" instead
  hpCurrent: null,           // current hit points during play; null means full
  abilityHurt: {},           // ability damage and drain: { str: { damage, drain } } (ability-damage.js; Character tab, Abilities)
  burn: 0,                   // a kineticist's points of burn now (burn.js); a new day clears it
  buffer: 0,                 // points in a kineticist's internal buffer (6th level); they stay until spent
  blastPlan: { form: '', substance: '', meta: [], gather: 0, focus: 1 }, // the kineticist's infusions and metakinesis on her next blast (burn.js blastPlan)
  metamagic: {},             // metamagic applied to a spell when cast: { [spell id]: { intensified: true } } (Character tab)
  customClasses: [],         // custom classes (Classes tab, Custom): custom-classes.js
  customRaces: [],           // custom races (Build tab, Custom): custom-races.js
  customSkills: [],          // custom skills (Skills tab, Custom): custom-skills.js
  customFeats: [],           // custom feats' definitions (Feats tab, Custom): custom-feats.js
  customTraits: [],          // custom traits' definitions (Feats tab, the trait list): custom-traits.js
  customArmor: [],           // custom armor and shields' definitions (Armor tab, Custom): custom-armor.js
  customSpells: [],          // custom spells' definitions (Spells tab, Custom): custom-spells.js
  customWeapons: [],         // custom weapons' definitions (Weapons tab, Custom): custom-weapons.js
  customGear: [],            // custom equipment (Equipment tab, Custom): custom-gear.js
  craftProjects: [],         // non-magical items being made with the Craft skill (Craft tab): mundane-craft.js
  customItems: [],           // custom magic items (Magic Items tab, Custom): custom-items.js
  noCharge: {},              // kinds of purchase that cost no gold: { armor, gear, weapons, magic } (equipment.js chargedCosts)
  costAdjust: [],            // gold adjustments by hand: [{ note, gp }], gp > 0 not spent after all, < 0 an extra cost
  xp: null,                  // experience points (null: none entered, the start of the level); rules.js xpProgress
  xpTrack: 'medium',         // the campaign's XP track: slow, medium or fast
  languages: [],             // languages chosen beyond the race's starting ones (languages.js)
  bladeStrike: false,        // a black blade's black blade strike on (bladebound magus; tab-weapons.js)
  defenseBurn: 0,            // of that burn, the points accepted to raise her elemental defense (burn.js elementalDefense)
  hpLog: [],                 // recent damage and healing, newest first (hp-log.js): [{ id, kind, amount, note, hp, temps }]
  tempHp: [],                // temporary hit points: [{ id (rules.js TEMP_HP_SOURCES or 'spirit-boost'), name, amount }]
  spiritBoost: 0,            // Spirit Boost (oracle Life revelation): the oracle's level when switched on, 0 when off
  heroPoints: null,          // Action Points house rule: hero points now; null until first counted (then starts at 1)
  antihero: false,           // Action Points house rule: no hero points, a bonus feat at 1st level instead
  houseRules: {},            // house rules switched on ({ maxHp: true, ... }); the keys are in HOUSE_RULES below
  books: {},                 // third-party books checked (data/third-party.json books[].id: true); count with the 3rd Party house rule
  race: 'human',
  classLevels: [],           // class id at each character level, 1st level first (a new character has none yet)
  favoredClass: '',          // favored class id; '' means the first class
  casterChoices: {},         // prestige spellcasting advance slot -> class id it raises (see multiclass.js)
  // Kept in step with classLevels by syncDerived(), for code that wants the total level or first class.
  cls: '',
  level: 0,
  budget: 15,
  base: Object.fromEntries(ABILITIES.map(a => [a, 10])),
  flexible: 'str',
  flexible2: 'dex',  // second +2 for Dual Talent (a human alternate trait)
  alternates: [],    // alternate racial traits taken (names from the race's alternate_traits)
  archetypes: {},    // class id -> archetype ids taken for that class
  archChoices: {},   // 'archetype id:key' -> weapon id: a kensai's chosen weapon, a bladebound magus's black blade (archetype-choices.js)
  domains: {},       // class id -> domain ids chosen (cleric 2, inquisitor 1, druid 1 with a Nature Bond domain)
  natureBond: 'companion',  // druid's Nature Bond: 'companion' (animal companion) or 'domain'
  increases: INCREASE_LEVELS.map(() => ''),  // ability picked at each of levels 4, 8, 12, 16, 20
  // Favored class bonus at each character level: 'hp', 'skill' or 'option' (the race's favored class option);
  // missing means 'hp'. Only levels in the favored class count.
  favoredPicks: [],
  extraSlots: {},  // class id -> true/false for optional extra spell slots (see EXTRA_SLOTS)
  feats: {},       // feat slot id (see featSlots) -> feat id
  featChoices: {}, // feat slot id -> { feat: feat id, value } for CHOICE_FEATS (weapon id, skill name or school)
  skills: {},      // skill name -> ranks, e.g. { Acrobatics: 2, 'Craft (alchemy)': 1 }
  specialties: [], // Craft/Perform/Profession specialties the player added, e.g. ['Craft (alchemy)']
  traits: [],      // chosen trait ids, one per trait slot (null for an empty slot); see traits.js
  // Path of War (third-party) martial disciple classes: class id -> { discipline, known, stances, readied, stance }
  // (maneuvers.js).
  maneuvers: {},
  talents: {},     // class choices by slot ("barbarian|rage-power|4" -> talent id; bard versatile performance -> Perform type)
  mystery: '',     // an oracle's mystery (for which revelations fit)
  paths: {},       // one-time class choices by "class|kind": { 'wizard|school': 'school-evocation', 'wizard|opposition': [names] }
  drawback: '',    // Drawbacks house rule: the drawback taken (data/drawbacks.json id), '' for none
  flaws: [],       // Flaws house rule: up to two { id (flaws.js FLAWS, or 'other'), choice? (Pathetic's ability), name, effect }
  armorId: '',     // worn armor (data/armor.json id), '' for none
  armorEnh: 0,     // its magic enhancement bonus, 0-5
  armorMw: false,  // masterwork (non-magic); magic armor is always masterwork
  shieldMw: false,
  // Animal companion: animal id (data/companions.json), name, ability increases ('str'...), feat names, tricks, skill ranks.
  companion: { animal: '', name: '', increases: [], feats: [], featPicks: [], tricks: [], skills: {}, armorId: '', armorEnh: 0, armorMaterial: '', buffs: [] },
  // A summoner's eidolon (tab-eidolon.js): name, evolutions [{ id (data/eidolons.json), choice }], ability score increases.
  eidolon: { name: '', evolutions: [], increases: [] },
  blessings: [],     // a warpriest's two blessings (data/blessings.json ids)
  daily: {},         // Build tab: uses spent today, by daily.js key
  kiWeapons: { enh: 0, abilities: [], on: false },  // a talented monk's ki weapons (talented-monk.js tidyKiWeapons)
  spellstrike: '',  // the spell chosen for a magus's spell combat row (tab-weapons.js popSpellstrike)
  weaponBonds: {},  // arcane pool, divine bond, fiendish boon, sacred weapon choices (weapon-bonds.js tidyBond)
  notes: '',         // Character tab: the Notes box (what's being written, not yet logged)
  notesLog: [],      // Character tab: logged notes, { at, text }, newest first (notes-log.js)
  details: {},       // Build tab, Character card: player, campaign, gender, age, height, weight, hair, eyes, homeland, story
  portrait: '',      // Character tab: the character's picture, a small square JPEG (data URL); '' for the silhouette
  deity: '',         // data/deities.json id, 'none' for an ideal or philosophy, '' not chosen (any class; a cleric, warpriest or inquisitor needs one)
  alignment: '',     // 'LG', 'NG'... 'CE' (alignment.js), '' not chosen
  buffs: [],          // active common buffs: [{ id (effects.js BUFFS), cl (caster level), rounds? (left, once counting) }]
  round: 0,           // the fight's round (Character tab's Next round); 0 out of a fight
  customEffects: [],  // typed-in effects: [{ name, target, type, value, on }]
  traitOn: [],        // trait combat bonuses switched on (traits.js traitCombat): ['giant-slayer:0', ...]
  raceFeats: {},      // what a racial bonus feat is for (race-options.js RACE_FEATS): { Adaptability: 'Perception', 'Ancestral Arms': 'longbow' }
  traitPicks: {},     // choices a trait asks for (traits.js TRAIT_PICKS): { 'heirloom-weapon': { weapon, benefit, maneuver } }
  armorMaterial: '',   // special material (materials.js id: 'mithral'...), '' for the usual
  shieldMaterial: '',
  shieldId: '',
  shieldEnh: 0,
  armorAbilities: [],   // special abilities on the worn armor ([{ id, name, option?, bonus? | gp? }])
  shieldAbilities: [],
  armorCrafted: false,  // made by the character (its magic costs half)
  armorFree: false,     // found or a gift: costs no gold
  shieldFree: false,
  armorPaid: null,      // upgraded for free: { id (the armor), off (gp the free upgrades added) }; null: its market price
  shieldPaid: null,
  shieldCrafted: false,
  craftedItems: [],     // potions, scrolls and wands: [{ kind, spellId, spellName, spellLevel, cl, qty, bought? }] (made, or bought)
  gold: null,      // gold the character has; null means the class's average starting gold
  inventory: [],   // [{ id, variant, qty }] from data/equipment.json; variant is e.g. 'Masterwork'
  spells: [],      // ids of the character's chosen spells (known spells or spellbook) from data/spells.json
  // Cure or inflict spells, where the class may choose (free-spells.js healingKind): { oracle: 'inflict' }; missing means
  // by alignment (evil: inflict, any other: cure).
  healingSpells: {},
  prepared: {},    // today's prepared spells: { class id: { spell level: [{ id ('' for an empty slot), cast }] } }
  // [{ id, option, qty }] from data/magic-items.json; option is e.g. '+2'. Its effects in Active effects (item-effects.js):
  // off: true = unchecked (not worn), on: [effect ids] = the ones that apply only sometimes switched on, pick: the chosen effect.
  magicItems: [],
  weapons: [],     // [{ id, enh, masterwork, focus, greaterFocus, spec, greaterSpec, proficient }] from data/weapons.json
  // Combat options on the Weapons tab: Power Attack / Deadly Aim / Rapid Shot switched on, and the weapons used
  // for two-weapon fighting as indexes into `weapons` ("2", or "2:1" for the other end of double weapon 2).
  combat: { main: '', off: '' },
};

// House rules the player can switch on (Build tab, House Rules card): [key, button label, what it does].
const HOUSE_RULES = [
  ['encumbrance', 'Encumbrance', 'Encumbrance: what you carry (armor, weapons, equipment, magic items; not coins) sets your load; a medium or heavy load limits Dex, adds a check penalty and slows you.'],
  ['maxHp', 'Max HP', 'Max HP: every level gives the full hit die in hit points (a d10 class: 10 a level), not just 1st level; Constitution, favored class and Toughness add as usual.'],
  ['maxHealing', 'Max Healing', 'Max Healing: healing rolls (cure spells, channel energy, lay on hands) give their maximum.'],
  ['autoCrit', 'Auto-Crit', "Auto-Crit: a natural 20 on an attack roll is a confirmed critical hit, with no confirmation roll (other numbers in the threat range, like a longsword's 19, still roll to confirm)."],
  ['maxGold', 'Max Starting Gold', "Max Starting Gold: a 1st-level character starts with the most its class's starting gold roll can give (a barbarian's 3d6 × 10 gp: 180 gp) instead of the average (105 gp)."],
  ['actionPoints', 'Action Points', "Action Points: Pathfinder's hero points (Advanced Player's Guide), in the Race card: 1 to start, 1 more each level gained, at most 3, and at most 1 spent a round."],
  ['flaws', 'Flaws', 'Flaws: up to two flaws, each giving a bonus feat (Feats tab).'],
  ['extraTrait', 'Extra Campaign Trait', 'Extra Campaign Trait: a third trait slot (Feats tab).'],
  ['drawbacks', 'Drawbacks', "Drawbacks (Ultimate Campaign): take one drawback and gain an extra trait (Feats tab)."],
  // Your table's own rule, not a Paizo one (like Max HP).
  ['openTraits', 'Open Traits', 'Open Traits: traits can come from the same category (two combat traits, two faith traits...), not just one from each.'],
  // Your table's own rule too: lets Extra Channel be taken again (canRepeat), each copy counted by rules.js.
  ['extraChannel', 'Extra Channel (multiple)', 'Extra Channel (multiple): Extra Channel can be taken more than once, each time for two more channels a day (by the official rules it can be taken only once).'],
  ['thirdParty', '3rd Party', '3rd Party: third-party (non-Paizo) books can be switched on one by one in the Third-party books card below.'],
];

// A fresh character, for "New" and for resetting before a saved one is loaded.
const DEFAULTS = structuredClone(state);
// The saved characters (see storage.js) and which one is open.
let roster = null;
let currentId = null;

// Pick up where you left off (place.js): each character's tab and scroll, saved as they change and used when
// the app opens or that character is switched back to. Nothing is saved until the place has been put back (or the
// opening tab's scroll of 0 would overwrite it).
let places = {};
let placeReady = false;

// The backup reminder (backup.js): when each character last left this device (Export, Send, Import), and Later.
let backups = null;
function backupsNow() {
  if (!backups) { try { backups = tidyBackups(JSON.parse(localStorage.getItem(BACKUP_KEY)), roster.characters.map(c => c.id)); } catch { backups = {}; } }
  return backups;
}
function saveBackups() {
  try { localStorage.setItem(BACKUP_KEY, JSON.stringify(tidyBackups(backups, roster.characters.map(c => c.id)))); } catch { /* not saved */ }
}
// The open character was copied off the device (or Later: put the note off a week).
function markBackup(later = false) {
  const b = backupsNow();
  backups = { ...b, [currentId]: later ? { ...(b[currentId] || { at: 0 }), later: Date.now() } : { at: Date.now() } };
  saveBackups();
  showBackupNote();
}
// The note under the tabs, when the open character needs a copy.
function showBackupNote() {
  const note = $('backup-note');
  const entry = roster?.characters.find(c => c.id === currentId);
  const made = idDate(currentId);
  const backup = entry && backupsNow()[currentId];
  const show = entry && needsBackup({ changed: Date.parse(entry.changed), made: made ? Date.parse(made) : null, backup: backup?.at ? backup : backup?.later ? { later: backup.later } : undefined, now: Date.now() });
  note.hidden = !show;
  if (!show) return;
  const name = esc(characterLabel(state));
  note.innerHTML = `<span><b>Back up ${name}?</b> ${backup?.at ? `It's changed since its last copy left this device, ${agoWords(Date.now() - backup.at)} ago.` : `It hasn't been copied off this device yet.`}
      Safari can erase saved characters when the app isn't used for a while (and clearing the browser's history deletes them).</span>
    <span class="backup-buttons"><button type="button" class="primary" data-backup="send">Send</button><button type="button" data-backup="export">Export</button><button type="button" data-backup="later">Later</button></span>`;
}
function rememberPlace() {
  if (!placeReady || !currentId) return;
  places = { ...places, [currentId]: { tab, scroll: Math.round(scrollY) } };
  try { localStorage.setItem(PLACE_KEY, JSON.stringify(tidyPlaces(places, roster.characters.map(c => c.id), TABS))); } catch { /* not saved */ }
}
// Opens the current character where it was left: its tab and scroll; with no saved place, the Character tab for a
// finished character, else the tab in the address. The scroll is tried again a moment later, as a tab's long
// lists (spells) can arrive after it's drawn, unless the page was scrolled since.
function goToPlace(hashTab = '') {
  placeReady = false;
  backTo = null;
  const p = placeToOpen(places[currentId], TABS.includes(hashTab) ? hashTab : '');
  if (p) showTab(p.tab, 'plain');
  else if (finished() && hashTab !== 'guide') showTab('build', 'plain');
  const y = p?.scroll || 0;
  scrollTo({ top: y });
  const first = scrollY;
  placeReady = true;
  if (y) setTimeout(() => { if (Math.abs(scrollY - first) < 2 && scrollY < y) scrollTo({ top: y }); }, 600);
}

// Shared with the tab modules.
const app = {
  state, data, update, loadSpells, loadItems, loadGear, loadWeapons, showTab, openDetail, openResult, skillTotalFor,
  previewHtml: (changes, instead, verb, which) => previewHtml(changes, instead, verb, which),
  knownChange: cid => knownChange(cid),
  // A Thassilonian specialist's prohibited schools (their spells can't be prepared).
  prohibitedSchools: cid => (isThassilonian(cid) ? oppositionOf(cid) : []),
  diminished: cid => diminished(cid),
  extraSlotOn: cid => extraSlotOn(cid),
  domainSpells: cid => domainSpellsFor(cid),
  // A sorcerer's or bloodrager's bloodline and a witch's patron: their spells, added to spells known (free-spells.js).
  // (A crossblooded sorcerer picks between two bloodlines' spells: only the first bloodline's are listed.)
  pathSpells: cid => pathsFor(cid).filter(({ rule, path }) => path?.spells?.length && path.spells_by !== 'spell' && ['bloodline', 'patron'].includes(rule.kind)
    && (rule.slot || 'bloodline') !== 'bloodline2')
    .map(({ rule, path }) => ({ label: `${path.name} ${rule.kind}`, spells: path.spells })),
  showAcDetails: column => showAcDetails(column),
  dailyUses: () => dailyUsesFor(),
  popRest: () => popRest(),
  // The effects that ran out on the last Next round (named on the round bar).
  roundEnded: () => roundEnded,
  popWealth: () => popWealth(),
  blastPlanFor: name => blastPlanFor(name),
  changeBurn: (how, times) => changeBurn(how, times),
  burnNow: () => burnNow(),
  get view() { return view; },
};

// Puts a saved character (or null for a new one) into `state`, repairing anything an older version saved
// differently or that the data no longer has.
function load(saved) {
  // (Another character, or one imported: nothing to undo yet.)
  undoStack.length = 0;
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, structuredClone(DEFAULTS));
  if (saved && typeof saved === 'object') Object.assign(state, structuredClone(saved), { base: { ...state.base, ...saved.base } });
  state.name = typeof state.name === 'string' ? state.name.slice(0, 60) : '';
  // A portrait: only a picture's data URL of a sensible size.
  state.portrait = typeof state.portrait === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(state.portrait) && state.portrait.length < 400000 ? state.portrait : '';
  if (!Number.isInteger(state.hpCurrent)) state.hpCurrent = null;
  state.abilityHurt = tidyAbilityHurt(state.abilityHurt);
  state.burn = Number.isInteger(state.burn) && state.burn > 0 ? Math.min(40, state.burn) : 0;
  state.buffer = Number.isInteger(state.buffer) && state.buffer > 0 ? Math.min(3, state.buffer) : 0;
  state.blastPlan = tidyBlastPlan(state.blastPlan);
  state.bladeStrike = state.bladeStrike === true;
  state.languages = tidyLanguages(state.languages);
  // The "cost nothing" switches for a whole kind of purchase are gone: a save that used them keeps its gold, with
  // each item of that kind marked free instead.
  const nc = tidyNoCharge(state.noCharge);
  if (nc.armor) { state.armorFree = !!state.armorId; state.shieldFree = !!state.shieldId; }
  if (nc.gear) state.inventory = (state.inventory || []).map(e => ({ ...e, free: true }));
  if (nc.gear) state.customGear = (state.customGear || []).map(e => ({ ...e, free: true }));
  if (nc.weapons) state.weapons = (state.weapons || []).map(e => ({ ...e, free: true }));
  if (nc.magic) {
    state.magicItems = (state.magicItems || []).map(e => ({ ...e, free: true }));
    state.craftedItems = (state.craftedItems || []).map(e => ({ ...e, free: true }));
    state.customItems = (state.customItems || []).map(e => ({ ...e, free: true }));
  }
  state.noCharge = {};
  state.customItems = tidyCustomItems(state.customItems);
  state.craftProjects = tidyProjects(state.craftProjects);
  state.customGear = tidyCustomGear(state.customGear);
  state.customWeapons = tidyCustomWeapons(state.customWeapons);
  state.customSpells = tidyCustomSpells(state.customSpells);
  state.customArmor = tidyCustomArmor(state.customArmor);
  state.customFeats = tidyCustomFeats(state.customFeats, FEAT_BONUS_TARGETS.map(([k]) => k), BONUS_TYPES);
  state.customTraits = tidyCustomTraits(state.customTraits, SKILLS.map(s => s.name));
  const hs = state.healingSpells && typeof state.healingSpells === 'object' ? state.healingSpells : {};
  state.healingSpells = Object.fromEntries(Object.entries(hs).filter(([c, k]) => ['oracle', 'cleric', 'warpriest'].includes(c) && ['cure', 'inflict'].includes(k)));
  state.metamagic = Object.fromEntries(Object.entries(state.metamagic && typeof state.metamagic === 'object' ? state.metamagic : {})
    .filter(([id, m]) => typeof id === 'string' && m?.intensified === true).map(([id]) => [id, { intensified: true }]));
  state.costAdjust = tidyAdjustments(state.costAdjust);
  state.xp = Number.isFinite(state.xp) && state.xp >= 0 ? Math.min(99999999, Math.floor(state.xp)) : null;
  if (!XP_TABLE[state.xpTrack]) state.xpTrack = 'medium';
  state.defenseBurn = Number.isInteger(state.defenseBurn) && state.defenseBurn > 0 ? Math.min(state.burn, state.defenseBurn) : 0;
  state.tempHp = (Array.isArray(state.tempHp) ? state.tempHp : [])
    .filter(t => t && typeof t.id === 'string' && Number.isInteger(t.amount) && t.amount > 0)
    .map(t => ({ id: t.id, name: String(t.name || t.id).slice(0, 60), amount: t.amount })).slice(0, 20);
  state.hpLog = (Array.isArray(state.hpLog) ? state.hpLog : [])
    .filter(e => e && typeof e.id === 'string' && Number.isInteger(e.hp) && Array.isArray(e.temps))
    .map(e => ({ id: e.id, kind: e.kind === 'heal' ? 'heal' : 'damage', amount: Number.isInteger(e.amount) ? e.amount : Math.abs(e.hp),
      note: String(e.note || '').slice(0, 80), hp: e.hp,
      temps: e.temps.filter(t => t && typeof t.id === 'string' && Number.isInteger(t.amount)).map(t => ({ id: t.id, name: String(t.name || t.id).slice(0, 60), amount: t.amount })) }))
    .slice(0, HP_LOG_MAX);
  state.spiritBoost = Number.isInteger(state.spiritBoost) && state.spiritBoost > 0 ? Math.min(20, state.spiritBoost) : 0;
  if (!Number.isInteger(state.heroPoints) || state.heroPoints < 0) state.heroPoints = null;
  state.antihero = state.antihero === true;
  const hr = state.houseRules && typeof state.houseRules === 'object' ? state.houseRules : {};
  state.houseRules = Object.fromEntries(HOUSE_RULES.filter(([k]) => hr[k] === true).map(([k]) => [k, true]));
  const books = state.books && typeof state.books === 'object' ? state.books : {};
  state.books = Object.fromEntries((data.thirdParty?.books || []).filter(b => books[b.id] === true).map(b => [b.id, true]));
  // Custom races join the race data first, so a character of one keeps it.
  state.customRaces = tidyCustomRaces(state.customRaces);
  syncCustomRaces();
  if (!data.races.some(r => r.id === state.race)) state.race = DEFAULTS.race;
  if (!BUDGETS.some(b => b.points === state.budget)) state.budget = DEFAULTS.budget;
  if (!ABILITIES.includes(state.flexible)) state.flexible = DEFAULTS.flexible;
  if (!ABILITIES.includes(state.flexible2)) state.flexible2 = DEFAULTS.flexible2;
  // Saves from before per-level favored class choices had one choice for every level.
  if (!Array.isArray(saved?.favoredPicks)) {
    state.favoredPicks = state.favored === 'skill' ? (state.classLevels || []).map(() => 'skill') : [];
  }
  state.favoredPicks = state.favoredPicks.slice(0, 20).map(p => (['hp', 'skill', 'option'].includes(p) ? p : 'hp'));
  delete state.favored;
  // Archetypes: only ones that exist, for the class they're filed under.
  const arch = state.archetypes && typeof state.archetypes === 'object' && !Array.isArray(state.archetypes) ? state.archetypes : {};
  state.archetypes = Object.fromEntries(Object.entries(arch)
    .map(([cid, ids]) => [cid, (Array.isArray(ids) ? ids : [])
      .filter(id => [cid, UNCHAINED_FROM[cid]].includes(data.archetypesById.get(id)?.class))])
    .filter(([, ids]) => ids.length));
  // Archetype choices (a weapon id each).
  const ac = state.archChoices && typeof state.archChoices === 'object' && !Array.isArray(state.archChoices) ? state.archChoices : {};
  state.archChoices = Object.fromEntries(Object.entries(ac).filter(([k, v]) => typeof k === 'string' && typeof v === 'string' && v));
  // Domains: only ones the class may choose, at most as many as it gets.
  const dom = state.domains && typeof state.domains === 'object' && !Array.isArray(state.domains) ? state.domains : {};
  state.domains = Object.fromEntries(Object.entries(dom).filter(([cid]) => DOMAIN_CLASSES[cid]).map(([cid, ids]) => {
    const allowed = new Set(domainChoices(cid, data.domains).map(d => d.id));
    return [cid, [...new Set(Array.isArray(ids) ? ids : [])].filter(id => allowed.has(id)).slice(0, DOMAIN_CLASSES[cid].count)];
  }).filter(([, ids]) => ids.length));
  if (state.natureBond !== 'domain') state.natureBond = 'companion';
  const altNames = new Set((data.races.find(r => r.id === state.race)?.alternate_traits || []).map(a => a.name));
  state.alternates = (Array.isArray(state.alternates) ? state.alternates : []).filter(n => altNames.has(n));
  state.raceFeats = Object.fromEntries(Object.entries(state.raceFeats && typeof state.raceFeats === 'object' ? state.raceFeats : {})
    .filter(([k, v]) => typeof k === 'string' && typeof v === 'string' && v));
  // Saves from before multiclassing have one class and a level instead of a class for each level.
  const legacyClass = !!saved && !Array.isArray(saved.classLevels);
  if (legacyClass) state.classLevels = [];
  for (const a of ABILITIES) {
    // Point buy: 7-18; scores entered by hand (Custom): 3-25.
    const [lo, hi] = scoreRange(state.budget);
    if (!(Number.isInteger(state.base[a]) && state.base[a] >= lo && state.base[a] <= hi)) state.base[a] = 10;
  }
  if (!(Number.isInteger(state.level) && state.level >= 0 && state.level <= 20)) state.level = legacyClass ? 1 : 0;
  state.increases = INCREASE_LEVELS.map((_, i) =>
    ABILITIES.includes(state.increases?.[i]) ? state.increases[i] : '');
  if (typeof state.extraSlots !== 'object' || state.extraSlots === null) state.extraSlots = {};
  if (typeof state.feats !== 'object' || state.feats === null) state.feats = {};
  // (Custom feats count: they're added to the feat data first.)
  syncCustomFeats();
  for (const [slotId, featId] of Object.entries(state.feats)) {
    if (!data.featsById.has(featId)) delete state.feats[slotId];
  }
  if (!Array.isArray(state.specialties)) state.specialties = [];
  state.specialties = state.specialties.filter(n => skillInfo(n)?.family && splitSkill(n).specialty);
  state.flaws = (Array.isArray(state.flaws) ? state.flaws : []).slice(0, 2).map(f => {
    const name = String(f?.name || '').slice(0, 60);
    const known = flawById.get(f?.id) || FLAWS.find(x => x.name.toLowerCase() === name.trim().toLowerCase());
    if (known) return { id: known.id, name: known.name, effect: '', ...(known.choice && ABILITIES.includes(f?.choice) ? { choice: f.choice } : {}) };
    return name.trim() ? { id: 'other', name, effect: String(f?.effect || '').slice(0, 200) } : { id: '', name: '', effect: '' };
  });
  if (!data.drawbacksById?.has(state.drawback)) state.drawback = '';
  // Class choices: known slots holding a known option (a talent id, or a Perform type for versatile performance).
  const tal = state.talents && typeof state.talents === 'object' && !Array.isArray(state.talents) ? state.talents : {};
  state.talents = Object.fromEntries(Object.entries(tal).filter(([slot, v]) => {
    const rule = ruleOf(slot);
    return rule && typeof v === 'string' && (rule.choices ? Object.hasOwn(rule.choices, v) : data.talentsById.has(v));
  }));
  if (typeof state.mystery !== 'string' || !data.mysteries.some(m => m.name === state.mystery)) state.mystery = '';
  // Maneuvers: per class, tidied to each class's level when the view is worked out (maneuvers.js tidyChoices).
  const mv = state.maneuvers && typeof state.maneuvers === 'object' && !Array.isArray(state.maneuvers) ? state.maneuvers : {};
  state.maneuvers = Object.fromEntries(Object.entries(mv).filter(([cid, v]) => data.classes.some(c => c.id === cid && c.initiator)
    && v && typeof v === 'object').map(([cid, v]) => [cid, tidyChoices(v, { known: 99, readied: 99, stances: 99 }, data.maneuversById)]));
  const ps = state.paths && typeof state.paths === 'object' && !Array.isArray(state.paths) ? { ...state.paths } : {};
  // Bloodlines saved by an earlier version ({ sorcerer: id }) move into paths.
  const oldBloodlines = state.bloodlines && typeof state.bloodlines === 'object' ? state.bloodlines : {};
  for (const [cid, id] of Object.entries(oldBloodlines)) ps[`${cid}|bloodline`] ??= id;
  delete state.bloodlines;
  state.paths = Object.fromEntries(Object.entries(ps).filter(([key, v]) => {
    const [cid, slot] = key.split('|');
    if (slot === 'opposition') return Array.isArray(v) && v.length <= 2 && v.every(n => CLASSIC_SCHOOLS.includes(n));
    if (slot === 'crosspower') return !!CROSSBLOODED[cid] && v && typeof v === 'object' && Object.values(v).every(x => typeof x === 'string');
    const kind = slot === 'bloodline2' && CROSSBLOODED[cid] ? 'bloodline' : slot;
    const x = data.pathsById.get(v);
    // (A rule with its own slot, such as the kineticist's expanded elements, is found by that slot.)
    const rule = PATH_RULES[cid]?.find(r => (r.slot || r.kind) === kind) || (cid === 'sorcerer' && kind === 'arcane-bond' ? SORCERER_BOND : null);
    return !!x && !!rule && (rule.kinds || [rule.kind]).includes(x.kind) && x.classes.includes(cid);
  }));
  // (Custom traits count: they're added to the trait data first.)
  syncCustomTraits();
  state.traits = (Array.isArray(state.traits) ? state.traits : []).slice(0, 4)
    .map(id => (typeof id === 'string' && data.traitsById.has(id) ? id : null));
  if (typeof state.skills !== 'object' || state.skills === null) state.skills = {};
  // Custom skills join the skill list first, so their ranks stay.
  state.customSkills = tidyCustomSkills(state.customSkills, SKILLS.filter(s => !s.custom).map(s => s.name));
  setCustomSkills(state.customSkills);
  for (const [name, ranks] of Object.entries(state.skills)) {
    const known = SKILLS.some(s => s.name === name && !s.family) || state.specialties.includes(name);
    if (!known || !Number.isInteger(ranks) || ranks < 0) delete state.skills[name];
  }
  // Older versions saved typed-in armor and shield bonuses as numbers.
  delete state.armor;
  delete state.shield;
  // (Custom armor counts: it's added to the armor data first.)
  syncCustomArmor();
  const worn = (id, category) => data.armorById.get(id) && (data.armorById.get(id).category === 'shield') === (category === 'shield');
  if (!worn(state.armorId, 'armor')) state.armorId = '';
  if (!worn(state.shieldId, 'shield')) state.shieldId = '';
  state.armorMw = state.armorMw === true;
  state.shieldMw = state.shieldMw === true;
  // Animal companion: only known animals, skills and tricks.
  state.daily = Object.fromEntries(Object.entries(state.daily && typeof state.daily === 'object' && !Array.isArray(state.daily) ? state.daily : {})
    .filter(([k, v]) => typeof k === 'string' && Number.isInteger(v) && v > 0).map(([k, v]) => [k, Math.min(999, v)]));
  // Notes: the box and the log; a character saved before the log has its notes as the log's first entry.
  Object.assign(state, migrateNotes(saved && typeof saved === 'object' ? saved : {}));
  // Player, campaign and homeland: an empty one takes the remembered one (the last typed on this device).
  state.details = withRemembered(tidyDetails(state.details));
  state.blessings = [...new Set((Array.isArray(state.blessings) ? state.blessings : []).filter(id => data.blessingsById?.has(id)))].slice(0, 2);
  state.deity = typeof state.deity === 'string' && (state.deity === NO_DEITY || data.deitiesById?.has(state.deity)) ? state.deity : '';
  state.alignment = Object.hasOwn(ALIGNMENT_NAMES, state.alignment) ? state.alignment : '';
  const eid = state.eidolon && typeof state.eidolon === 'object' && !Array.isArray(state.eidolon) ? state.eidolon : {};
  state.eidolon = {
    name: typeof eid.name === 'string' ? eid.name.slice(0, 40) : '',
    evolutions: (Array.isArray(eid.evolutions) ? eid.evolutions : []).filter(x => x && typeof x.id === 'string').slice(0, 60)
      .map(x => ({ id: x.id, ...(typeof x.choice === 'string' && x.choice ? { choice: x.choice } : {}) })),
    increases: (Array.isArray(eid.increases) ? eid.increases : []).slice(0, 3).map(a => (['str', 'dex', 'con', 'int', 'wis', 'cha'].includes(a) ? a : '')),
  };
  const comp = state.companion && typeof state.companion === 'object' ? state.companion : {};
  const list = x => (Array.isArray(x) ? x : []);
  state.companion = {
    animal: data.companions.animals.some(a => a.id === comp.animal) ? comp.animal : '',
    name: String(comp.name || '').slice(0, 40),
    increases: list(comp.increases).slice(0, 4).map(a => (['str', 'dex', 'con', 'int', 'wis', 'cha'].includes(a) ? a : 'str')),
    feats: list(comp.feats).slice(0, 8).map(n => String(n || '')),
    // The natural attack each feat is for (Weapon Focus, Improved Natural Attack), by feat position.
    featPicks: list(comp.featPicks).slice(0, 8).map(n => String(n || '')),
    // Barding: an armor id from data/armor.json and its enhancement bonus.
    armorId: data.armorById.has(comp.armorId) && data.armorById.get(comp.armorId).category !== 'shield' ? comp.armorId : '',
    armorEnh: Number.isInteger(comp.armorEnh) && comp.armorEnh >= 0 && comp.armorEnh <= 5 ? comp.armorEnh : 0,
    armorMaterial: materialById.has(comp.armorMaterial) ? comp.armorMaterial : '',
    // Spells and effects on the companion: Active effects catalog ids, with a caster level (1-20).
    buffs: list(comp.buffs).filter(x => x && buffById.has(x.id)).map(x => ({ id: x.id, cl: Math.min(20, Math.max(1, Math.floor(Number(x.cl)) || 1)) }))
      .filter((x, i, a) => a.findIndex(y => y.id === x.id) === i),
    tricks: [...new Set(list(comp.tricks).filter(t => TRICKS.includes(t)))],
    skills: Object.fromEntries(Object.entries(comp.skills && typeof comp.skills === 'object' ? comp.skills : {})
      .filter(([n, r]) => ANIMAL_SKILLS.includes(n) && Number.isInteger(r) && r > 0 && r <= 20)),
  };
  // Active effects: known buffs once each, caster level 1-20; custom effects with a known target and type.
  const seenBuffs = new Set();
  state.buffs = (Array.isArray(state.buffs) ? state.buffs : []).filter(x => x && buffById.has(x.id) && !seenBuffs.has(x.id) && seenBuffs.add(x.id))
    .map(x => ({ id: x.id, cl: Math.min(20, Math.max(1, Math.floor(Number(x.cl)) || 1)), ...(x.on === false ? { on: false } : {}),
                 // Rounds left (Next round counts them down).
                 ...(Number.isInteger(x.rounds) && x.rounds > 0 && x.rounds < 10000 ? { rounds: x.rounds } : {}) }));
  state.round = Number.isInteger(state.round) && state.round > 0 ? Math.min(9999, state.round) : 0;
  state.traitOn = (Array.isArray(state.traitOn) ? state.traitOn : []).filter(k => typeof k === 'string');
  state.traitPicks = Object.fromEntries(Object.entries(state.traitPicks && typeof state.traitPicks === 'object' ? state.traitPicks : {})
    .filter(([, v]) => v && typeof v === 'object')
    .map(([k, v]) => [k, Object.fromEntries(['weapon', 'benefit', 'maneuver', 'spell'].filter(f => typeof v[f] === 'string').map(f => [f, v[f]]))]));
  state.customEffects = (Array.isArray(state.customEffects) ? state.customEffects : []).filter(x => x && typeof x === 'object')
    .map(x => {
      const part = p => ({ target: TARGETS.some(([t]) => t === p?.target) ? p.target : 'attack',
                           type: BONUS_TYPES.includes(p?.type) ? p.type : 'untyped', value: Math.trunc(Number(p?.value)) || 0 });
      const more = (Array.isArray(x.more) ? x.more : []).filter(p => p && typeof p === 'object').slice(0, 8).map(part);
      return { name: String(x.name || '').slice(0, 60), ...part(x), on: x.on !== false, ...(more.length ? { more } : {}) };
    })
    .slice(0, 20);
  // A material only if the worn item can be made of it.
  for (const k of ['armor', 'shield']) {
    const m = materialById.get(state[`${k}Material`]);
    const item = data.armorById.get(state[`${k}Id`]);
    if (!m || !item || !m.fits(item)) state[`${k}Material`] = '';
  }
  for (const k of ['armorEnh', 'shieldEnh']) {
    if (!(Number.isInteger(state[k]) && state[k] >= 0 && state[k] <= 5)) state[k] = 0;
  }
  // Classes: older saves have one class and a level. The first level can't be a prestige class.
  // Custom classes join the class data first, so their levels stay.
  state.customClasses = tidyCustomClasses(state.customClasses);
  syncCustomClasses();
  const byId = new Map(data.classes.map(c => [c.id, c]));
  const firstBase = id => (byId.has(id) && byId.get(id).category !== 'prestige' ? id : data.classes[0].id);
  let levels = Array.isArray(state.classLevels) ? state.classLevels.filter(id => byId.has(id)).slice(0, 20) : [];
  // (A character with no classes yet keeps none; only an old save's single class is turned into levels.)
  if (!levels.length && legacyClass) levels = Array.from({ length: Math.max(1, state.level) }, () => firstBase(state.cls));
  if (levels.length) levels[0] = firstBase(levels[0]);
  state.classLevels = levels;
  // Bonus feats saved under the old single-class slot ids ("class-L4") belong to the first class.
  for (const [slotId, featId] of Object.entries(state.feats)) {
    const m = slotId.match(/^class-L(\d+)$/);
    if (m) {
      delete state.feats[slotId];
      state.feats[`class-${levels[0]}-L${m[1]}`] ??= featId;
    }
  }
  if (!levels.includes(state.favoredClass) || byId.get(state.favoredClass)?.category === 'prestige') state.favoredClass = '';
  if (typeof state.casterChoices !== 'object' || state.casterChoices === null) state.casterChoices = {};
  syncDerived();
  state.kiWeapons = tidyKiWeapons(state.kiWeapons);
  state.weaponBonds = tidyBonds(state.weaponBonds);
  if (typeof state.spellstrike !== 'string') state.spellstrike = '';
  // Gold can be below 0 after selling something bought over budget (Sell keeps Left right).
  if (!(typeof state.gold === 'number' && Number.isFinite(state.gold))) state.gold = null;
  // Items the equipment data no longer has are skipped when shown. The separate masterwork entries that were
  // removed from the data become the base item's Masterwork version.
  const MERGED = { 'backpack-masterwork': 'backpack', 'artisans-tools-masterwork': 'artisans-tools',
                   'thieves-tools-masterwork': 'thieves-tools' };
  state.inventory = (Array.isArray(state.inventory) ? state.inventory : [])
    .filter(e => e && typeof e.id === 'string' && Number.isInteger(e.qty) && e.qty > 0)
    .map(e => (MERGED[e.id] ? { id: MERGED[e.id], variant: 'Masterwork', qty: e.qty }
      : { id: e.id, ...(typeof e.variant === 'string' ? { variant: e.variant } : {}), qty: e.qty, ...(e.free === true ? { free: true } : {}),
          // Upgraded to another version for free: the gp that came off its price (each).
          ...(Number.isFinite(e.off) && e.off > 0 ? { off: e.off } : {}),
          // How many have been used (checked boxes on the Character tab).
          ...(Number.isInteger(e.used) && e.used > 0 ? { used: Math.min(9999, e.used) } : {}) }));
  state.spells = [...new Set((Array.isArray(state.spells) ? state.spells : []).filter(id => typeof id === 'string'))];
  const prep = state.prepared && typeof state.prepared === 'object' && !Array.isArray(state.prepared) ? state.prepared : {};
  state.prepared = Object.fromEntries(Object.entries(prep).filter(([, lv]) => lv && typeof lv === 'object').map(([cid, lv]) =>
    [cid, Object.fromEntries(Object.entries(lv).filter(([l, slots]) => /^[0-9]$/.test(l) && Array.isArray(slots)).map(([l, slots]) =>
      [l, slots.slice(0, 30).map(x => ({ id: typeof x?.id === 'string' ? x.id : '', cast: x?.cast === true }))]))]));
  state.magicItems = (Array.isArray(state.magicItems) ? state.magicItems : [])
    .filter(e => e && typeof e.id === 'string' && Number.isInteger(e.qty) && e.qty > 0)
    .map(e => ({ id: e.id, ...(typeof e.option === 'string' ? { option: e.option } : {}), qty: e.qty,
                 ...(e.crafted === true ? { crafted: true } : {}),
                 ...(e.free === true ? { free: true } : {}),
                 // Upgraded to another version for free: what it cost before (each).
                 ...(Number.isFinite(e.paid) && e.paid >= 0 ? { paid: e.paid } : {}),
                 ...(e.off === true ? { off: true } : {}),
                 // Charges left, and how many it was bought with (fewer than full: priced in proportion).
                 ...(Number.isInteger(e.charges) && e.charges >= 0 && e.charges <= 999 ? { charges: e.charges } : {}),
                 ...(Number.isInteger(e.startCharges) && e.startCharges > 0 && e.startCharges <= 999 ? { startCharges: e.startCharges } : {}),
                 ...(Array.isArray(e.on) && e.on.some(id => buffById.has(id)) ? { on: [...new Set(e.on.filter(id => buffById.has(id)))] } : {}),
                 ...(buffById.has(e.pick) ? { pick: e.pick } : {}) }));
  const FLAGS = ['masterwork', 'focus', 'greaterFocus', 'spec', 'greaterSpec', 'impCrit', 'proficient', 'crafted', 'jotungrip', 'lace', 'free'];
  state.weapons = (Array.isArray(state.weapons) ? state.weapons : [])
    .filter(e => e && typeof e.id === 'string')
    .map(e => ({ id: e.id, enh: Number.isInteger(e.enh) && e.enh >= 0 && e.enh <= 5 ? e.enh : 0,
                 ...Object.fromEntries(FLAGS.filter(f => e[f] === true).map(f => [f, true])),
                 ...(cleanAbilities(e.abilities).length ? { abilities: cleanAbilities(e.abilities) } : {}),
                 ...(WEAPON_SIZES.includes(e.size) ? { size: e.size } : {}),
                 // A special material (materials.js WEAPON_MATERIALS).
                 ...(weaponMaterialById.has(e.material) ? { material: e.material } : {}),
                 // A launcher's ammunition: data/ammo.json id, how many, material, enhancement (+0 to +5).
                 ...(e.ammo && typeof e.ammo.id === 'string' ? { ammo: { id: e.ammo.id, count: Math.min(9999, Math.max(0, Math.floor(Number(e.ammo.count)) || 0)),
                   ...(AMMO_MATERIALS[e.ammo.material] ? { material: e.ammo.material } : {}),
                   enh: Number.isInteger(e.ammo.enh) && e.ammo.enh >= 0 && e.ammo.enh <= 5 ? e.ammo.enh : 0,
                   ...(Number.isInteger(e.ammo.used) && e.ammo.used > 0 ? { used: Math.min(9999, e.ammo.used) } : {}) } } : {}),
                 // Upgraded for free: the gp the free upgrades added (taken off its price).
                 ...(Number.isFinite(e.off) && e.off > 0 ? { off: e.off } : {}),
                 // A composite bow's strength rating (0-10); none on older saves (counts as your Strength).
                 ...(Number.isInteger(e.strRating) && e.strRating >= 0 && e.strRating <= 10 ? { strRating: e.strRating } : {}),
                 // A weapon a class feature made (its archetype-choices id); older saves marked the black blade blackBlade.
                 ...(typeof e.classGear === 'string' ? { classGear: e.classGear } : e.blackBlade === true ? { classGear: 'magus-bladebound:blade' } : {}) }));
  // Crafted items (Magic Items tab's Crafting card): abilities on worn armor, and potions, scrolls and wands.
  state.armorAbilities = cleanAbilities(state.armorAbilities);
  state.shieldAbilities = cleanAbilities(state.shieldAbilities);
  state.armorCrafted = state.armorCrafted === true;
  state.armorFree = state.armorFree === true;
  state.shieldFree = state.shieldFree === true;
  for (const k of ['armorPaid', 'shieldPaid']) {
    const p = state[k];
    state[k] = p && typeof p.id === 'string' && Number.isFinite(p.off) && p.off > 0 ? { id: p.id, off: p.off } : null;
  }
  state.shieldCrafted = state.shieldCrafted === true;
  state.craftedItems = (Array.isArray(state.craftedItems) ? state.craftedItems : [])
    .filter(e => e && ['potion', 'scroll', 'wand'].includes(e.kind) && typeof e.spellId === 'string' && typeof e.spellName === 'string'
      && Number.isInteger(e.spellLevel) && Number.isInteger(e.cl) && e.cl > 0 && Number.isInteger(e.qty) && e.qty > 0)
    .map(({ kind, spellId, spellName, spellLevel, cl, qty, bought, free, charges, startCharges, used }) => ({ kind, spellId, spellName, spellLevel, cl, qty,
                                                                          // Potions and scrolls used (checked boxes on the Character tab).
                                                                          ...(kind !== 'wand' && Number.isInteger(used) && used > 0 ? { used: Math.min(9999, used) } : {}),
                                                                          ...(kind === 'wand' && Number.isInteger(startCharges) && startCharges > 0 && startCharges < 50 ? { startCharges } : {}),
                                                                          ...(bought === true ? { bought: true } : {}),
                                                                          ...(free === true ? { free: true } : {}),
                                                                          // A wand's charges left (50 when new).
                                                                          ...(kind === 'wand' && Number.isInteger(charges) && charges >= 0 && charges <= 50 ? { charges } : {}) }));
  state.featChoices = Object.fromEntries(Object.entries(state.featChoices && typeof state.featChoices === 'object' ? state.featChoices : {})
    .filter(([, v]) => v && typeof v.feat === 'string' && typeof v.value === 'string'));
  const c = state.combat && typeof state.combat === 'object' ? state.combat : {};
  const hand = v => (typeof v === 'string' && /^\d+(:1)?$/.test(v) ? v : '');
  state.combat = { ...Object.fromEntries(['powerAttack', 'deadlyAim', 'rapidShot', 'pointBlank', 'combatExpertise', 'fightingDefensively', 'totalDefense', 'shieldOff', 'spellCombat', 'mountedCharge', 'linnormStyle', 'linnormStance', 'exploitWeakness', 'exploitDefense',
    'kiFlurry', 'kiSpeed', 'kiDefense', 'kiStealth', 'ironLimb', 'ironLimbKi', 'arcaneStrike']
    .filter(k => c[k] === true).map(k => [k, true])),
                   ...(typeof c.conjured === 'string' && c.conjured ? { conjured: c.conjured } : {}),
                   ...(Number.isInteger(c.flowingDodge) && c.flowingDodge > 0 ? { flowingDodge: Math.min(20, c.flowingDodge) } : {}),
                   main: hand(c.main), off: hand(c.off) };
  syncClassWeapons();
}

function syncDerived() {
  state.level = state.classLevels.length;
  state.cls = state.classLevels[0];
  syncClassWeapons();
}

// Weapons class features make (black blade, battered gun, phantom weapon, psychic and shadow weapons, oracle revelation
// weapons: archetype-choices.js `gear`) are in the weapons list, free, with the enhancement bonus, masterwork, material
// and proficiency their class level gives. One comes when its choice is made and goes when the class feature (or the
// choice) does. gearTag and gearNote are worked out here, not saved.
function syncClassWeapons() {
  if (!Array.isArray(state.weapons)) return;
  const counts = [...new Set(state.classLevels)].map(id => ({ cls: { id }, level: state.classLevels.filter(x => x === id).length }));
  const gear = new Map(archetypeChoiceEffects(counts, state.archetypes || {}, state.archChoices || {}, state.talents || {}).gear.map(g => [g.id, g]));
  const made = g => ({ id: g.weapon, enh: g.enh, free: true, classGear: g.id, gearTag: g.tag, gearNote: g.note,
                       ...(g.masterwork ? { masterwork: true } : {}), ...(g.proficient ? { proficient: true } : {}), ...(g.material ? { material: g.material } : {}) });
  // (A save from before classGear marked the black blade blackBlade.)
  const marked = state.weapons.map(w => {
    if (!w.blackBlade) return w;
    const { blackBlade: _, ...rest } = w;
    return { ...rest, classGear: rest.classGear || 'magus-bladebound:blade' };
  });
  const weapons = marked.filter(w => !w.classGear || gear.has(w.classGear)).map(w => {
    if (!w.classGear) return w;
    const g = gear.get(w.classGear);
    // Same weapon: keep its own extras (abilities, size, feats checked); a different one starts afresh.
    if (w.id !== g.weapon) return made(g);
    const { masterwork: _m, material: _x, ...rest } = w;
    return { ...rest, ...made(g) };
  });
  for (const g of gear.values()) if (!weapons.some(w => w.classGear === g.id)) weapons.push(made(g));
  state.weapons = weapons;
}

// Skill rows in table order: each Craft/Perform/Profession row is followed by its specialties.
function skillRowNames() {
  return SKILLS.filter(s => !s.book || bookOn(s.book)).flatMap(s => (s.family
    ? [s.name, ...state.specialties.filter(n => splitSkill(n).base === s.name).sort()]
    : [s.name]));
}

// Whether the optional extra spell slot is on for a class, falling back to its default.
// A number (2: a Thassilonian specialist's two school slots) or true/false.
function extraSlotOn(clsId) {
  if (isThassilonian(clsId)) return THASSILONIAN[pathOf(clsId, 'school')?.name] ? 2 : false;
  // A druid's domain slot comes with a Nature Bond domain (chosen on the Classes card).
  if (clsId === 'druid') return state.natureBond === 'domain' && !!state.domains.druid?.length;
  const slot = EXTRA_SLOTS[clsId];
  if (!slot?.optional) return false;
  return typeof state.extraSlots[clsId] === 'boolean' ? state.extraSlots[clsId] : slot.default;
}

// A cleric's (or Nature Bond druid's) domain spells, for the domain slot: [{ level, name, domain }] (the spell's name as
// the domain lists it, "summon monster IX (good spell only)").
function domainSpellsFor(clsId) {
  if (!['cleric', 'druid'].includes(clsId)) return [];
  return (state.domains[clsId] || []).map(id => data.domainsById.get(id)).filter(Boolean)
    .flatMap(d => Object.entries(domainGrants(d, data.domainsById).spells).map(([lv, name]) => ({ level: Number(lv), name, domain: d.name })));
}

// touch: false when opening a character, so its date in the Character list stays (see storage.js).
function save(touch = true) {
  const entry = roster.characters.find(c => c.id === currentId);
  const was = entry?.changed;
  if (touch && entry) keepDayVersion(entry);
  saveCharacter(roster, currentId, state, characterLabel(state), touch);
  // The page was drawn before this save: show the new date.
  if (entry && entry.changed !== was) renderCharacterBar();
}

// Saved versions (versions.js): before the first change on a new day, the character as it was at the end of the last day
// it was changed is kept (only the date check runs on other saves).
const versionsOf = id => { try { return tidyVersions(JSON.parse(localStorage.getItem(versionsKey(id)))); } catch { return []; } };
function saveVersions(id, list) {
  // (A full browser store: the oldest copies give way, one at a time.)
  for (let l = list; l.length; l = l.slice(0, -1)) {
    try { localStorage.setItem(versionsKey(id), JSON.stringify(l)); return; } catch { /* too big: try with fewer */ }
  }
}
function keepDayVersion(entry) {
  const lastDay = dayOf(entry.changed);
  if (lastDay === dayOf(Date.now())) return;
  const before = loadCharacter(currentId);
  if (!before || JSON.stringify(before) === JSON.stringify(state)) return;
  const list = versionsOf(currentId);
  if (list.some(v => v.day === lastDay && !v.note)) return;
  saveVersions(currentId, addVersion(list, { day: lastDay, at: Date.parse(entry.changed), data: before }));
}
// Versions: the copies, newest first, each with Restore. Restoring keeps a copy of how the character is now first
// ("Before restoring"), goes through the same tidying as opening a character, keeps the portrait, and Undo takes it back.
// With them, its older copies (other saved characters with the same name, such as a file imported again; copiesOf).
// fromList: opened by Retrieve in the Character list (Back to characters).
function popVersions(fromList = false) {
  const copies = copiesOf(rosterEntries(), currentId).map(c => ({ day: dayOf(c.changed), at: Date.parse(c.changed) || 0, copy: true, note: c.archived ? 'older copy (archived)' : 'another copy', data: loadCharacter(c.id) })).filter(v => v.data);
  const list = [...versionsOf(currentId), ...copies].sort((a, b) => b.at - a.at);
  const when = v => `${versionDay(v.day)}${v.note ? ` · ${v.note}` : ''} · ${new Date(v.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase()}`;
  openDetail('Previous versions', `<p class="hint">${esc(characterLabel(state))} as it was at the end of each day it was changed (up to ${VERSIONS_KEEP}, kept on this
      device), and its older copies (saved characters with the same name, such as a file imported again), newest first. <b>Restore</b> brings one back;
      the character as it is now is kept here first, and Undo takes the restore back.</p>
    ${list.length ? `<table class="skill-why versions"><tbody>${list.map((v, i) => `<tr><td><b>${esc(when(v))}</b>
      <small class="muted">${esc(characterLabel({ ...v.data, classLevels: v.data.classLevels || [] }) || 'No name')} · level ${(v.data.classLevels || []).length}</small></td>
      <td class="num"><button type="button" data-version="${i}">Restore</button></td></tr>`).join('')}</tbody></table>`
      : '<p class="muted">No previous versions yet: the first is kept the next day you change this character.</p>'}`,
  fromList ? [{ label: 'Back to characters', run: popCharacters }] : []);
  $('detail-body').querySelectorAll('[data-version]').forEach(b => b.addEventListener('click', () => {
    const v = list[Number(b.dataset.version)];
    if (!v || !confirm(`Restore ${characterLabel(state)} as it was ${onDay(v.day)}?`)) return;
    restoreVersion(v);
    $('detail-dialog').close();
  }));
}
// "today", "yesterday", "on Saturday, Dec 5".
const onDay = day => { const d = versionDay(day); return ['Today', 'Yesterday'].includes(d) ? d.toLowerCase() : `on ${d}`; };
function restoreVersion(v) {
  // The version, tidied as opening it would (older saves migrate), without touching the character or its Undo.
  const keepState = structuredClone(state), keepUndo = undoStack.slice();
  let tidied;
  try { load(v.data); tidied = structuredClone(state); } finally {
    for (const k of Object.keys(state)) delete state[k];
    Object.assign(state, keepState);
    undoStack.length = 0;
    undoStack.push(...keepUndo);
  }
  saveVersions(currentId, addVersion(versionsOf(currentId), { day: dayOf(Date.now()), at: Date.now(), note: 'Before restoring', data: keepState }));
  undoName = `restoring ${onDay(v.day).replace(/^on /, '')}`;
  update({ ...tidied, portrait: state.portrait });
}

// Every saved character as { id, name, changed, archived } for storage.js olderCopies / copiesOf. Names are read once
// (the open character's from the page); fromDisk: at startup, before the open one is loaded.
const nameCache = new Map();
function rosterEntries(fromDisk = false) {
  const nameOf = id => {
    if (id === currentId && !fromDisk) return state.name;
    if (!nameCache.has(id)) nameCache.set(id, loadCharacter(id)?.name || '');
    return nameCache.get(id);
  };
  return roster.characters.map(c => ({ id: c.id, name: nameOf(c.id), changed: c.changed, archived: !!c.archived }));
}
// One copy of each name on the main list: older copies move to Archived (Retrieve still lists them). Run when the app
// opens and after an import. Returns the ids archived.
function archiveOlderCopies(fromDisk = false) {
  const ids = olderCopies(rosterEntries(fromDisk));
  ids.forEach(id => setArchived(roster, id, true));
  return ids;
}

// "Valeros", or "Human Fighter 1" / "Elf Wizard 3 / Fighter 2" for a character without a name.
function characterLabel(s) {
  if (s.name?.trim()) return s.name.trim();
  const race = data.races.find(r => r.id === s.race);
  const byId = new Map(data.classes.map(c => [c.id, c]));
  const counts = classCounts(s.classLevels.map(id => byId.get(id)).filter(Boolean));
  return `${race?.name || ''} ${counts.map(e => `${e.cls.name} ${e.level}`).join(' / ')}`.trim();
}

// The character bar: pick a saved character, name it, add, copy, delete, export, import and print.
function renderCharacterBar() {
  const isArchived = !!roster.characters.find(c => c.id === currentId)?.archived;
  $('char-archive').textContent = isArchived ? 'Unarchive' : 'Archive';
  $('char-archive').title = isArchived ? 'Move this character back up to the main list' : 'Move this character to the Archived group at the bottom of the Character list';
  $('char-party').hidden = roster.characters.filter(c => !c.archived).length < 2;
  $('char-versions').hidden = !versionsOf(currentId).length && !copiesOf(rosterEntries(), currentId).length;
  $('char-current').textContent = `${characterLabel(state)}${isArchived ? ' (archived)' : ''}`;
}

// The Character list (the Character button): every saved character, the archived ones folded at the bottom; tap one to
// open it. Pressing and holding one (or right-clicking it) shows its Retrieve button: its previous versions and older
// copies (popVersions), opening that character first.
function popCharacters() {
  const entries = rosterEntries();
  const row = c => {
    const label = c.id === currentId ? characterLabel(state) : c.label || 'Unnamed character';
    const n = copiesOf(entries, c.id).length;
    const line = [c.id === currentId ? 'open now' : '', c.changed ? shortDate(c.changed) : '', n ? `${n} other cop${n === 1 ? 'y' : 'ies'}` : ''].filter(Boolean).join(' · ');
    return `<div class="char-row${c.id === currentId ? ' current' : ''}"><button type="button" class="char-open" data-char-open="${esc(c.id)}"><b>${esc(label)}</b>${line ? `<small>${esc(line)}</small>` : ''}</button>
      <button type="button" class="char-retrieve" data-char-retrieve="${esc(c.id)}" hidden>Retrieve</button></div>`;
  };
  const main = roster.characters.filter(c => !c.archived), archived = roster.characters.filter(c => c.archived);
  openDetail('Characters', `<p class="hint">Tap one to open it. Press and hold one (right-click with a mouse) for <b>Retrieve</b>: its earlier
      versions and older copies (the same name, such as a file imported again; only the newest copy stays on the list).</p>
    <div class="char-list">${main.map(row).join('')}</div>
    ${archived.length ? `<details class="char-archived"${archived.some(c => c.id === currentId) ? ' open' : ''}><summary>Archived (${archived.length})</summary>
      <div class="char-list">${archived.map(row).join('')}</div></details>` : ''}`);
  const body = $('detail-body');
  let timer = 0, start = null, held = false;
  const showRetrieve = id => body.querySelectorAll('[data-char-retrieve]').forEach(b => { b.hidden = b.dataset.charRetrieve !== id; });
  const cancel = () => { clearTimeout(timer); timer = 0; start = null; };
  body.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-char-open]');
    cancel();
    if (!b) return;
    held = false;
    start = { x: e.clientX, y: e.clientY };
    timer = setTimeout(() => { held = true; timer = 0; showRetrieve(b.dataset.charOpen); }, HOLD_MS);
  });
  body.addEventListener('pointermove', e => { if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > HOLD_SLOP) cancel(); });
  body.addEventListener('pointerup', cancel);
  body.addEventListener('pointercancel', cancel);
  body.addEventListener('contextmenu', e => {
    const b = e.target.closest('[data-char-open]');
    if (!b) return;
    e.preventDefault();
    cancel();
    showRetrieve(b.dataset.charOpen);
  });
  body.addEventListener('click', e => {
    const r = e.target.closest('[data-char-retrieve]');
    if (r) {
      if (r.dataset.charRetrieve !== currentId) { save(); switchCharacter(r.dataset.charRetrieve); }
      popVersions(true);
      return;
    }
    const b = e.target.closest('[data-char-open]');
    if (!b) return;
    // (The tap that ends a hold only shows Retrieve.)
    if (held) { held = false; return; }
    $('detail-dialog').close();
    if (b.dataset.charOpen !== currentId) { save(); switchCharacter(b.dataset.charOpen); }
  });
}

// About (beside Name at the top): the name to type (saved as you type), then race, class, level and the Build tab's
// details (tab-build.js bigCards.about).
function popAbout() {
  openDetail('About', `<label class="about-name">Name <input type="text" data-about-name maxlength="60" autocomplete="off"
      placeholder="${esc(characterLabel({ ...state, name: '' }) || 'Your character\u2019s name')}" value="${esc(state.name)}"></label>
    <div class="build b-about-pop">${bigCard('about')?.html || ''}</div>`);
  $('detail-body').querySelector('[data-about-name]').addEventListener('input', e => update({ name: e.target.value.slice(0, 60) }));
}

function switchCharacter(id, character = undefined) {
  rememberPlace();
  nameCache.delete(currentId);
  currentId = id;
  roster.current = id;
  saveRoster(roster);
  load(character === undefined ? loadCharacter(id) : character);
  save(false);
  pickerSlotId = null;
  render();
  // Where that character was left; a new one (or a finished one never opened here) as usual.
  goToPlace();
}

// changed: the date to show (an imported file's export date); now by default.
function addCharacter(character, changed = new Date().toISOString()) {
  const id = newId();
  roster.characters.push({ id, label: '', changed });
  switchCharacter(id, character);
}

function initCharacterBar() {
  $('char-select').addEventListener('click', () => popCharacters());
  $('char-about').addEventListener('click', popAbout);
  $('char-notes').addEventListener('click', () => popNotes());
  $('char-new').addEventListener('click', () => { save(); addCharacter(null); });
  $('char-copy').addEventListener('click', () => {
    save();
    addCharacter({ ...structuredClone(state), name: `${characterLabel(state)} (copy)` });
  });
  $('char-delete').addEventListener('click', () => {
    if (!confirm(`Delete ${characterLabel(state)}? This can't be undone.`)) return;
    const next = nextCharacter(roster, currentId);
    try { localStorage.removeItem(versionsKey(currentId)); } catch { /* blocked */ }
    removeCharacter(roster, currentId);
    if (next) switchCharacter(next);
    else addCharacter(null);
  });
  // Archive: the character moves to the Archived group at the bottom of the list and the next one opens. An archived
  // character, opened from that group, has Unarchive instead.
  // The ☰ Character menu closes when one of its buttons is chosen, on a tap outside it, and with Escape.
  const tabJump = $('tab-jump');
  tabJump.addEventListener('toggle', () => { if (tabJump.open) fillJump(); });
  $('tab-jump-list').addEventListener('click', e => { const b = e.target.closest('[data-jump]'); if (b) jumpTo(Number(b.dataset.jump)); });
  document.addEventListener('pointerdown', e => { if (tabJump.open && !tabJump.contains(e.target)) tabJump.open = false; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && tabJump.open) { tabJump.open = false; tabJump.querySelector('summary').focus(); } });
  // Rows that slide sideways (the character's buttons, the tab bar): a mouse wheel turned up or down slides them, when
  // there's more to see that way. (A finger or a trackpad drags them as it is.)
  document.querySelectorAll('.slide-row').forEach(row => row.addEventListener('wheel', e => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || row.scrollWidth <= row.clientWidth) return;
    const before = row.scrollLeft;
    row.scrollLeft += e.deltaY;
    if (row.scrollLeft !== before) e.preventDefault();
  }, { passive: false }));
  $('char-archive').addEventListener('click', () => {
    save();
    if (roster.characters.find(c => c.id === currentId)?.archived) {
      setArchived(roster, currentId, false);
      render();
      return;
    }
    setArchived(roster, currentId, true);
    const next = nextCharacter(roster, currentId);
    if (next && !roster.characters.find(c => c.id === next).archived) switchCharacter(next);
    else render();
  });
  // Export: save the open character to a file. Edge and Chrome on a computer (folder-save.js) save it straight into one
  // folder, picked the first time and remembered, replacing its earlier copy there; the 📁 button beside Export (its tooltip
  // names the folder) picks another. A tablet's Share sheet offers Save to Files; otherwise it downloads.
  const showFolder = name => {
    $('char-folder').hidden = !name;
    $('char-folder').textContent = '📁';
    $('char-folder').setAttribute('aria-label', `Choose another folder (now ${name})`);
    $('char-folder').title = `Export saves to the folder ${name}. Tap to choose another folder.`;
  };
  if (folderSaveSupported()) savedFolder().then(dir => showFolder(dir && (dir.name || 'your folder')));
  // Send: the open character's file in the device's share sheet (AirDrop, Messages, Mail; Windows: Nearby sharing,
  // Mail, Phone Link), to Import on the other device. Without a share sheet it says so and offers Export.
  $('char-send').addEventListener('click', async () => {
    const name = exportFileName(characterLabel(state));
    const file = new File([JSON.stringify(exportData(state), null, 2)], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        // Just the file (a message with it would arrive as a separate clip by AirDrop).
        await navigator.share({ files: [file], title: characterLabel(state) });
        markBackup();
      } catch (err) {
        if (err?.name !== 'AbortError') alert(`Couldn't send it: ${err?.message || err}`);
      }
      return;
    }
    openDetail('Send', `<p>This browser has no share sheet. Use <b>Export</b> to save the character's file, then move it
        to the other device by email, a USB stick or a shared folder (OneDrive, iCloud Drive), and <b>Import</b> it there.</p>`,
      [{ label: 'Export', primary: true, run: () => $('char-export').click() }]);
  });
  // Export, from the ☰ Character menu or 💾 Save beside the app's name (btn: the one tapped, which says Saved ✓).
  const exportCharacter = async btn => {
    const text = JSON.stringify(exportData(state), null, 2);
    const name = exportFileName(characterLabel(state));
    if (folderSaveSupported()) {
      const label = btn.textContent;
      try {
        const folder = await saveToFolder(name, text);
        if (!folder) return;  // the folder window was closed
        showFolder(folder);
        btn.textContent = 'Saved ✓';
        markBackup();
        setTimeout(() => { btn.textContent = label; }, 2000);
      } catch (err) {
        alert(`Couldn't save to the folder: ${err?.message || err}`);
      }
      return;
    }
    const file = new File([text], name, { type: 'application/json' });
    // (A tablet or phone: a touch screen that can share files.)
    if (navigator.maxTouchPoints > 0 && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: name }); markBackup(); return; } catch (err) { if (err?.name === 'AbortError') return; }
    }
    markBackup();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('char-export').addEventListener('click', () => exportCharacter($('char-export')));
  $('char-save').addEventListener('click', () => exportCharacter($('char-save')));
  $('char-folder').addEventListener('click', async () => {
    try { const dir = await chooseFolder(); if (dir) showFolder(dir.name || 'your folder'); } catch (err) { alert(`Couldn't choose that folder: ${err?.message || err}`); }
  });
  // Import: a character file; Edge and Chrome open in the folder Export used.
  const FILE_TYPES = [{ description: 'Pathfinder character', accept: { 'application/json': ['.json'] } }];
  const importText = async text => {
    let character = null;
    let when = null;
    try { const parsed = JSON.parse(text); character = importData(parsed); when = exportedDate(parsed); } catch { character = null; }
    if (!character) {
      alert('That file isn\'t a character exported from this app.');
      return;
    }
    save();
    addCharacter(character, when || undefined);
    // (It came from a file, so a copy is already off this device.)
    markBackup();
    // A character already here with its name: the older of the two goes to Archived (an older file stays open there).
    const moved = archiveOlderCopies();
    if (moved.length) {
      render();
      alert(moved.includes(currentId)
        ? `${characterLabel(state)} is already here with newer changes, so this copy went to Archived. Hold the character in the Character list for Retrieve to bring either back.`
        : `This is the newest ${characterLabel(state)}: the older copy went to Archived. Hold the character in the Character list for Retrieve to bring it back.`);
    }
  };
  $('backup-note').addEventListener('click', e => {
    const b = e.target.closest('[data-backup]')?.dataset.backup;
    if (b === 'send') $('char-send').click();
    else if (b === 'export') $('char-export').click();
    else if (b === 'later') markBackup(true);
  });
  $('char-import').addEventListener('click', async () => {
    if (window.showOpenFilePicker) {
      try {
        const [handle] = await window.showOpenFilePicker({ id: 'pf1e-characters', types: FILE_TYPES });
        await importText(await (await handle.getFile()).text());
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    $('char-file').click();
  });
  // Opened from Windows ("Open with" -> PF1e Builder) with the app installed from Edge or Chrome: each file is imported
  // like Import does (manifest.webmanifest's file_handlers). Other browsers and tablets don't have launchQueue.
  if ('launchQueue' in window) {
    window.launchQueue.setConsumer(async params => {
      for (const handle of params.files || []) await importText(await (await handle.getFile()).text());
    });
  }
  // Drag and drop: a character file dropped anywhere on the page is imported, as Import does (an iPad: drag it from the
  // Files app with the two side by side; a laptop: from File Explorer). A hint covers the page while a file is over it.
  const draggingFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
  let dragDepth = 0;
  const showDropHint = on => { $('drop-hint').hidden = !on; };
  document.addEventListener('dragenter', e => { if (draggingFiles(e)) { dragDepth += 1; showDropHint(true); } });
  document.addEventListener('dragleave', e => { if (draggingFiles(e)) { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) showDropHint(false); } });
  document.addEventListener('dragover', e => { if (draggingFiles(e)) e.preventDefault(); });
  document.addEventListener('drop', async e => {
    if (!draggingFiles(e)) return;
    e.preventDefault();
    dragDepth = 0;
    showDropHint(false);
    for (const file of e.dataTransfer.files) await importText(await file.text());
  });
  $('char-file').addEventListener('change', async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) await importText(await file.text());
  });
  $('char-print').addEventListener('click', printSheet);
  $('char-party').addEventListener('click', popParty);
  $('char-versions').addEventListener('click', () => popVersions());
  $('char-guide').addEventListener('click', () => showTab('guide'));
  // Printing from the browser menu (Ctrl+P) gets the sheet too, with whatever data is loaded.
  window.addEventListener('beforeprint', fillSheet);
}

// What Print makes: 'sheet' (the character sheet), 'both' (the sheet, then spell cards) or 'cards' (spell cards alone).
// The last choice stays for the browser's own print (Ctrl+P) until the page reloads.
let printParts = 'both';

// Print: a caster (or a character with spells chosen) picks what to print; anyone else gets the sheet at once.
function printSheet() {
  if (!state.spells.length && !view.casting.casting.length) { printNow('sheet'); return; }
  openDetail('Print', `<p class="hint">What should the printout hold? Spell cards are one bordered card per spell the
      character can cast, with its whole text and numbers worked out, on pages of their own.</p>`, [
    { label: 'Character sheet', primary: true, run: () => printNow('sheet') },
    { label: 'Sheet and spell cards', run: () => printNow('both') },
    { label: 'Spell cards only', run: () => printNow('cards') },
  ]);
}

// The printed sheet needs the gear, weapons, magic items and spells data, and their tabs drawn.
async function printNow(parts) {
  printParts = parts;
  $('char-print').disabled = true;
  try {
    await Promise.all([loadGear(), state.weapons.length ? loadWeapons() : null, state.magicItems.length ? loadItems() : null,
                       state.spells.length || view.casting.casting.length ? loadSpells() : null, state.featChoices && Object.keys(state.featChoices).length ? loadWeapons() : null]);
    render();
    await renderEquipment(app, view);
    fillSheet();
    window.print();
  } finally {
    $('char-print').disabled = false;
  }
}

// The Build tab: drawn when it's shown and whenever the character changes while it's shown (weapons and spells load first).
async function drawBuild() {
  if (tab !== 'build') return;
  const need = [];
  if (state.weapons.length && !data.weaponsById) need.push(loadWeapons());
  if (state.magicItems.length && !data.itemsById) need.push(loadItems());
  if ((state.inventory.length && !data.gearById)) need.push(loadGear());
  if (need.length) { await Promise.all(need); view = computeView(); }
  renderBuild(app, view, buildParts());
}

// Archetype features that read like natural attacks but aren't the character's own: shapes taken (like wild shape),
// and attacks given to a phantom, an animal companion or allies.
const NOT_OWN_NATURAL = new Set(['druid-devolutionist/Devolution (Sp)', 'druid-draconic-druid/Dragon Shape', 'druid-naga-aspirant/Naga Shape (Su)',
  'druid-naga-aspirant/Augmented Form (Su)', 'druid-supernaturalist/Animal Spirit (Su)', 'hunter-totem-bonded/Shared Strength (Su)',
  'skald-bekyar-demon-dancer/Fiendish Maw (Su)', 'spiritualist-geist-channeler/Geistform Phantom (Su)', 'spiritualist-grim-apostle/Bloodlust (Su)',
  'bard-watersinger/Bardic Performance', 'medium-fiend-keeper/Dark Communion (Su)']);
// Class features (by class) that give natural attacks, from the level they're on the class table.
const NATURAL_FEATURES = { shifter: ['Shifter Claws'], 'dragon-disciple': ['Dragon Bite'] };

// Natural attacks the character's class features give (natural-attacks.js reads them from the rules text): chosen
// bloodline and other path powers, talents (rage powers, discoveries, revelations, hexes...), archetype features and a
// few class features, at the class level. A shifter aspect is a form taken, like wild shape, so it isn't listed.
function classNaturalAttacks() {
  const small = view.size === 'Small';
  const out = [];
  const add = (text, level, from, opts = {}) => {
    for (const a of naturalAttacks(text, level, { small })) out.push({ attack: { ...a, ...(opts.when && !a.when ? { when: opts.when } : {}) }, from, text });
  };
  for (const { cls, level } of view.counts) {
    const bloodrager = cls.id === 'bloodrager';
    for (const { path } of pathsFor(cls.id)) {
      if (!path || ['eidolon-subtype', 'base-form'].includes(path.kind)) continue;
      for (const p of path.powers || []) if ((p.level || 1) <= level) add(p.text, level, `${p.name} (${path.name})`, bloodrager ? { when: 'while bloodraging' } : {});
    }
    for (const [slot, id] of Object.entries(state.talents)) {
      const t = slot.split('|')[0] === cls.id && data.talentsById.get(id);
      if (t && t.kind !== 'shifter-aspect') add(t.text, level, t.name);
    }
    for (const a of chosenArchetypes(cls.id)) {
      for (const f of a.features || []) {
        if ((f.level || 1) <= level && !NOT_OWN_NATURAL.has(`${a.id}/${f.name}`)) add(f.text, level, `${f.name.replace(/\s*\((?:Ex|Su|Sp)\)$/, '')} (${a.name})`);
      }
      // Feral champion: sacred claws, two primary claws with the warpriest's sacred weapon damage.
      if (a.id === 'warpriest-feral-champion') {
        out.push({ attack: { name: 'Claw', count: 2, dice: sacredWeaponDice(level, view.size), strMult: 1, extra: [], when: '', choose: false }, from: 'Sacred claws (Feral champion)' });
      }
    }
    const reached = cls.progression.slice(0, level).flatMap(r => r.special || []).map(n => n.toLowerCase());
    for (const name of NATURAL_FEATURES[cls.id] || []) {
      const f = (cls.features || []).find(x => x.name === name);
      if (f && reached.some(n => n.startsWith(name.toLowerCase()))) add(f.text, level, name);
    }
  }
  return out;
}

// Items, armor and weapons class features make that aren't one fixed weapon on the weapons list (those are added there:
// syncClassWeapons): archetype features by "archetype id/feature name" -> [kind, note].
const CLASS_ITEMS = {
  'brawler-constructed-pugilist/Constructed Limb (Ex)': ['item', 'a prosthetic limb built for fighting'],
  'magus-jistkan-artificer/Golem Arm (Ex)': ['weapon', 'a masterwork golem arm, used like an unarmed strike'],
  'magus-eldritch-archer/Ranged Weapon Bond (Ex)': ['weapon', 'a ranged weapon as your arcane bonded object'],
  'witch-bonded-witch/Bonded Item (Sp)': ['item', 'a bonded item instead of a familiar'],
  'wizard-undead-master/Corpse Bond (Su)': ['item', 'a bonded object of bone (or an undead companion)'],
  'investigator-antiquarian/Relic Magic (Su)': ['item', 'religious trinkets that serve as your formula book'],
  'spiritualist-ectoplasmatist/Ectoplasmic Lash (Su)': ['weapon', 'one or two ectoplasmic lashes'],
  'paladin-legate/Celestial Armor (Sp)': ['armor', 'conjured armor, as instant armor'],
  'paladin-divine-defender/Divine Bond': ['armor', 'your bonded armor gains enhancement or special abilities'],
  'antipaladin-iron-tyrant/Fiendish Bond (Su)': ['armor', 'your bonded armor gains enhancement or special abilities'],
};
// An evocation wizard's Intense Spells (Core Rulebook): + half the wizard level (at least 1) to an evocation spell's
// damage, once a spell, from the level the school's power comes at. Its school (or a focused school that keeps it).
function intenseSpells(counts) {
  const wiz = counts.find(e => e.cls.id === 'wizard');
  const power = wiz && (pathOf('wizard', 'school')?.powers || []).find(p => /^intense spells$/i.test(p.name) && (p.level || 1) <= wiz.level);
  return power ? { school: 'evocation', amount: Math.max(1, Math.floor(wiz.level / 2)), name: 'Intense Spells' } : null;
}

// Channeling like a cleric from a chosen ability (rules.js channelEnergy): an oracle's Channel revelation (Life mystery),
// a shaman's Life spirit. [{ source, level, text }].
function channelGrants(counts) {
  const out = [];
  const level = id => counts.find(e => e.cls.id === id)?.level || 0;
  if (level('oracle') && Object.entries(state.talents).some(([slot, id]) => slot.split('|')[0] === 'oracle' && id === 'channel'))
    out.push({ source: 'Oracle', level: level('oracle'), text: data.talentsById.get('channel')?.text || '' });
  const spiritChannel = level('shaman') && (pathOf('shaman', 'spirit')?.powers || []).find(p => /^channel$/i.test(p.name));
  if (spiritChannel) out.push({ source: 'Shaman', level: level('shaman'), text: spiritChannel.text });
  return out;
}

// Armor the character's revelations conjure (defense.js): [{ id, name, bonus }] at the oracle level.
function conjuredArmors(counts) {
  const ia = instantArmorFor(counts);
  return [...counts.flatMap(({ cls, level }) => Object.entries(state.talents)
    .filter(([slot, id]) => slot.split('|')[0] === cls.id && ARMOR_REVELATIONS.has(id))
    .map(([, id]) => ({ id, name: data.talentsById.get(id)?.name || id, bonus: revelationArmor(level) }))),
    ...(ia ? [{ id: 'instant-armor', name: `Instant armor (${ia.armor.name.toLowerCase()})`,
      armor: { name: ia.armor.name, bonus: ia.armor.bonus, maxDex: ia.armor.max_dex, check: ia.armor.check_penalty } }] : [])];
}
// Instant armor a kineticist can conjure (Kinetic Invocation's aether talent, caster level = kineticist level):
// { cl, armor (its armor record, counted as proficient and unhindered: defense.js unhinderedArmor) }, or null.
function instantArmorFor(counts) {
  const kin = counts.find(e => e.cls.id === 'kineticist')?.level || 0;
  if (!kin || !Object.entries(state.talents).some(([slot, id]) => slot.startsWith('kineticist|') && id === 'invocation-aether-instant-armor')) return null;
  const armor = data.armorById.get(instantArmorId(kin));
  return armor ? { cl: kin, armor: unhinderedArmor(armor) } : null;
}

// What class features make, for the Build tab's Gear and Defense cards: [{ name, kind ('item' | 'armor' | 'weapon'),
// note, text }]: the items above (conjured armor is a defense switch instead), a wizard's (or arcane sorcerer's) bonded object, kinetic blades,
// and the weapons on the weapons list that class features made (named; their numbers are on the Attacks card).
function classGearNotes() {
  const out = [];
  for (const { cls, level } of view.counts) {
    for (const a of chosenArchetypes(cls.id)) {
      for (const f of a.features || []) {
        const item = CLASS_ITEMS[`${a.id}/${f.name}`];
        if (item && (f.level || 1) <= level) out.push({ name: f.name.replace(/\s*\((?:Ex|Su|Sp)\)$/, ''), kind: item[0], note: `${item[1]} (${a.name})`, text: f.text });
      }
    }
    for (const [slot, id] of Object.entries(state.talents)) {
      const t = slot.split('|')[0] === cls.id && data.talentsById.get(id);
      if (!t) continue;
      if (['kinetic-blade-infusion', 'kinetic-whip-infusion'].includes(t.id)) out.push({ name: t.name.replace(/ Infusion$/, ''), kind: 'weapon', note: 'a weapon of your element: one kinetic blast as a melee attack (form infusion)', text: t.text });
    }
    const bond = pathOf(cls.id, 'arcane-bond');
    if (bond?.kind === 'arcane-bond' && !/familiar/i.test(bond.name)) out.push({ name: bond.name, kind: 'item', note: `arcane bond (${cls.name}): once a day, cast any spell in your spellbook`, text: bond.text || '' });
  }
  for (const w of state.weapons.filter(x => x.classGear)) {
    const def = data.weaponsById?.get(w.id);
    if (def) out.push({ name: `${def.name} (${w.gearTag})`, kind: 'weapon', note: 'on your weapons list, free; its numbers are on the Attacks card', text: w.gearNote || '' });
  }
  return out;
}

// A class feature's rules text by name ("Sneak attack", "Channel positive energy", "Smite evil"), from the character's
// classes; "" when none of them has it.
function classFeatureText(name) {
  const tries = [name, name.replace(/\s*\(.*\)$/, ''), name.replace(/^Channel (positive|negative|positive or negative) energy$/i, 'Channel Energy'),
    name.replace(/^(Kinetic blast).*/i, '$1'), name.replace(/^Bomb$/i, 'Bomb')];
  for (const cls of view.classes) for (const n of tries) {
    const t = featureDescription(cls, n);
    if (t) return t;
  }
  // Channeling from an oracle's revelation or a shaman's spirit: that ability's text.
  if (/^channel/i.test(name)) return view.stats.channelFrom?.[0]?.text || '';
  return '';
}

// A kineticist's burn now: limits, nonlethal damage and elemental overflow (burn.js), or null for anyone else.
function burnNow() {
  const kin = view.counts.find(e => e.cls.id === 'kineticist')?.level || 0;
  const bs = burnState(kin, view.stats.mod.con, state.classLevels.length, state.burn);
  // The chosen infusions' burn on a blast, after infusion specialization.
  const chosen = Object.entries(state.talents).filter(([k]) => k.startsWith('kineticist|')).map(([, v]) => data.talentsById.get(v));
  const element = (kineticElements()[0]?.name || '').toLowerCase();
  return bs && { ...bs, infusions: infusionCosts(chosen, kin), buffer: Math.min(state.buffer, bs.bufferMax),
    defense: elementalDefense(element, kin, state.classLevels.length, defenseBurnNow()) };
}
// Damage or healing (Character tab banner, Build tab): asks for the amount, then takes it off (temporary hit points
// first) or adds it (with Spirit Boost, healing past the maximum becomes temporary hit points).
// Each one goes in the hit point log with what it was (typed in, or left empty).
async function hpAsk(how) {
  const damage = how === 'damage';
  const got = await askAmount({ title: damage ? 'Damage' : 'Heal', label: damage ? 'Damage taken' : 'Hit points healed', ok: damage ? 'Take damage' : 'Heal',
    note: 'What was it (if you like)' });
  if (!got?.amount) return;
  const n = got.amount;
  const r = applyHp({ current: state.hpCurrent, max: view.stats.hp, temps: state.tempHp, amount: damage ? -n : n, spiritBoost: state.spiritBoost });
  hpChange(r, damage ? 'damage' : 'heal', n, got.note);
}
// Sets hit points and temporary hit points to r ({ current, temps }) and logs what moved.
function hpChange(r, kind, amount, note) {
  const diff = hpDiff({ current: state.hpCurrent, temps: state.tempHp }, r, view.stats.hp);
  const entry = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, kind, amount, note: note || '', ...diff };
  update({ hpCurrent: r.current, tempHp: r.temps, hpLog: logHp(state.hpLog, entry) });
}
// The hit point log: the recent damage and healing, newest first, each with Take back (only that one, leaving the
// ones after it).
function popHpLog() {
  const log = state.hpLog;
  openDetail('Hit point log', `<p class="hint">Recent damage and healing, newest first. <b>Take back</b> undoes just that one
      (a hit that missed after all, a heal counted twice) and leaves the others.</p>
    ${log.length ? `<table class="skill-why hp-log"><tbody>${log.map(e => `<tr><td><b class="${e.hp < 0 || (!e.hp && e.kind === 'damage') ? 'hp-log-dmg' : 'hp-log-heal'}">${esc(hpLogWords(e))}</b>
      <span class="muted">${e.kind === 'damage' ? `${e.amount} damage` : `healed ${e.amount}`}${e.note ? ` · ${esc(e.note)}` : ''}</span></td>
      <td class="num"><button type="button" data-hp-back="${esc(e.id)}">Take back</button></td></tr>`).join('')}</tbody></table>
      <div class="line-controls"><button type="button" data-hp-clear>Clear the log</button></div>`
      : '<p class="muted">No damage or healing yet.</p>'}`);
  $('detail-body').querySelectorAll('[data-hp-back]').forEach(b => b.addEventListener('click', () => {
    const e = state.hpLog.find(x => x.id === b.dataset.hpBack);
    if (!e) return;
    const r = takeBackHp({ current: state.hpCurrent, max: view.stats.hp, temps: state.tempHp }, e);
    undoName = 'taking back ' + hpLogWords(e);
    update({ hpCurrent: r.current, tempHp: r.temps, hpLog: state.hpLog.filter(x => x !== e) });
    popHpLog();
  }));
  $('detail-body').querySelector('[data-hp-clear]')?.addEventListener('click', () => { update({ hpLog: [] }); popHpLog(); });
}

// The burn accepted for the elemental defense that still counts (burn removed takes it with it).
const defenseBurnNow = () => Math.min(state.defenseBurn || 0, state.burn);

// The kineticist's chosen wild talents (records).
const kineticistTalents = () => Object.entries(state.talents).filter(([k]) => k.startsWith('kineticist|')).map(([, v]) => data.talentsById.get(v)).filter(Boolean);
// The Infuse popup's choices on one blast (burn.js blastPlan).
function blastPlanFor(name) {
  const kin = view.counts.find(e => e.cls.id === 'kineticist')?.level || 0;
  return blastPlan(state.blastPlan, { kin, talents: kineticistTalents(), bs: burnNow(), dex: view.stats.mod.dex, con: view.stats.mod.con, blast: name });
}
// A blast row changed by its plan. A form infusion with a save has no attack roll (its DC is in the note instead).
function infusedBlast(c, p) {
  const text = blastPlanText(p);
  const note = (p.range ? c.note.replace('30 ft.', p.range) : c.note)
    + (p.attack ? ` · ${p.form.name.toLowerCase()} +${p.attack}` : '')
    + p.saves.map(x => ` · ${x.name.toLowerCase()}: DC ${x.dc} ${x.save}`).join('')
    + (p.maximize ? ` · maximized${p.empower ? ' (empower: add half a normal damage roll)' : ''}` : p.empower ? ' · empowered ×1.5' : '');
  return { ...c, plan: p, planText: text, note, attack: p.noAttack ? null : c.attack + p.attack, word: 'damage',
    dice: p.maximize ? String(c.blast.dice * 6 + c.blast.bonus) : c.dice, scale: p.empower && !p.maximize ? 1.5 : 1 };
}

// The attack penalty from armor or a shield you aren't proficient with (0 when none).
const armorPenaltyNow = () => armorAttackPenalty(view.gear, view.haveFeats);

// Attacks from class features: sneak attack, bombs, kinetic blasts... (classAttacks) and natural attacks.
function allClassAttacks(stats) {
  const melee = stats.bab[0] + stats.mod.str + (SIZE_AC[view.size] ?? 0) + stats.fx.attack + (stats.fx['melee-attack'] || 0);
  return [...classAttacks(view.counts, { bab: stats.bab, mod: stats.mod, fx: stats.fx, sizeAttack: SIZE_AC[view.size] ?? 0,
    blasts: [...new Map(kineticElements().flatMap(e => e.blasts || []).map(b => [b.name, b])).values()],
    overflow: burnNow()?.overflow,
    // Deadly Aim and Point-Blank Shot switched on (Actions card or Weapons tab), for a character with the feat.
    combat: { deadlyAim: !!state.combat.deadlyAim && view.haveFeats.includes('Deadly Aim'), pointBlank: !!state.combat.pointBlank && view.haveFeats.includes('Point-Blank Shot') },
    talents: Object.entries(state.talents).filter(([k]) => k.startsWith('kineticist|')).map(([, v]) => data.talentsById.get(v)?.name).filter(Boolean) })
      // Kinetic fist's Details: the infusion's own text.
      .map(c => (c.name === 'Kinetic fist' ? { ...c, text: data.talentsById.get('kinetic-fist-infusion')?.text || '' } : c))
      // A kinetic blast with the Infuse popup's choices: their attack bonus, range, save DCs, empower (×1.5) or maximize.
      .map(c => (c.blast ? infusedBlast(c, blastPlanFor(c.name)) : c))
      // Armor or a shield you aren't proficient with: its check penalty on every attack roll (instant armor on a kineticist).
      .map(c => (c.attack !== null && c.attack !== undefined && armorPenaltyNow() ? { ...c, attack: c.attack + armorPenaltyNow(), note: `${c.note} · armor −${-armorPenaltyNow()} (not proficient)` } : c)),
    ...naturalAttackRows(classNaturalAttacks(), { melee, str: stats.mod.str })];
}

// What the Build tab needs from here: the name, skills worth showing, class choice lines, class attacks, spontaneous
// casters' spells a day, prepared spells, and each class's casting ability.
function buildParts() {
  const skills = skillRowNames().map(name => {
    const t = skillTotalFor(name);
    return { name, ranks: state.skills[name] || 0, total: t.total, bonus: t.total - t.abilityMod - (t.armor || 0), usable: t.usable, limited: !!t.limited };
  }).filter(s => skillInfo(s.name));
  const spontaneous = view.casting.casting.map(c => ({ cls: c.cls, table: spellsPerDay({ cls: c.cls, level: c.effectiveLevel, scores: view.stats.scores,
    extraSlot: extraSlotOn(c.cls.id), knownChange: knownChange(c.cls.id), diminished: diminished(c.cls.id) }) }))
    .filter(x => x.table && x.cls.id !== 'arcanist' && x.table.rows.some(r => r.known !== null));
  const preps = preparers(app, view);
  const prepIds = new Set(preps.map(p => p.cls.id));
  // Today's slots of each level: a prepared list saved before the slots shrank (Kensai's diminished spellcasting) shows
  // only the spells that still fit, as on the Spells tab.
  const slotsAt = (cid, lv) => { const p = preps.find(x => x.cls.id === cid); const r = p?.table.rows.find(x => x.spellLevel === lv); return r ? slotCount(p.cls, r) : 0; };
  return {
    name: characterLabel(state), skills, spontaneous, powers: dailyPowers(), itemUses: itemUsesNow(), classGear: classGearNotes(),
    bladebound: (state.archetypes.magus || []).includes('magus-bladebound'),
    castingAbility: cid => CASTING_ABILITY[cid],
    prepared: cid => (!prepIds.has(cid) ? null : Object.entries(state.prepared[cid] || {}).map(([lv, slots]) => ({ lv: Number(lv), slots: slots.slice(0, slotsAt(cid, Number(lv))) }))
      .filter(x => x.slots.some(y => y.id)).sort((a, b) => a.lv - b.lv)),
    classAttacks: allClassAttacks(view.stats), powerAttacks: powerAttackRows(), burn: burnNow(),
    choices: (cid, lv) => choiceItems(cid, lv),
    // A class feature's rules text (for its short line on the Character tab).
    featureText: (cid, name) => featureDescription(view.classes.find(c => c.id === cid), name) || '',
  };
}

// The Build tab's controls: Details (+), hit points, switching an effect off, combat switches, cast boxes, daily uses
// (the popup: a box per use, or −/+), new day, and notes (saved as they're typed, without redrawing).
function initBuild() {
  const box = $('build');
  const dailyPop = key => popDailyUses(app, view, buildParts(), key);
  box.addEventListener('click', e => {
    const d = e.target.closest('[data-b-detail]');
    if (d) { buildDetail(d.dataset.bDetail, d.dataset.arg); return; }
    const hp = e.target.closest('[data-b-hp]');
    if (hp) {
      if (hp.dataset.bHp === 'full') { hpChange({ current: null, temps: state.tempHp }, 'heal', view.stats.hp - (state.hpCurrent ?? view.stats.hp), 'Full'); return; }
      if (hp.dataset.bHp === 'log') { popHpLog(); return; }
      // Damage and Heal ask for the amount.
      hpAsk(hp.dataset.bHp);
      return;
    }
    const off = e.target.closest('[data-b-off]');
    if (off) {
      const [kind, id] = off.dataset.bOff.split(':');
      if (kind === 'buff') update({ buffs: state.buffs.map(x => (x.id === id ? { ...x, on: false } : x)) });
      else if (kind === 'combat') update({ combat: setCombatSwitch(state.combat, off.dataset.bOff.slice(7), false) });
      else if (kind === 'trait') update({ traitOn: state.traitOn.filter(k => k !== off.dataset.bOff.slice(6)) });
      else update({ customEffects: state.customEffects.map((c, i) => (i === Number(id) ? { ...c, on: false } : c)) });
      return;
    }
    // An item's name (a spell, a potion, armor, a weapon, a feat...) opens its details, as its ? does.
    const nd = nameDetail(e.target);
    if (nd) { nd.click(); return; }
    // Next round: each timed effect counts down (one that runs out switches off); End fight; Timers to change them.
    if (e.target.closest('[data-b-next-round]')) { nextRoundNow(); return; }
    if (e.target.closest('[data-b-end-fight]')) { roundEnded = []; update({ round: 0 }); return; }
    if (e.target.closest('[data-b-timers]')) { popTimers(); return; }
    if (e.target.closest('[data-b-turn-help]')) { popTurnHelp(); return; }
    if (e.target.closest('[data-b-rolls]')) { popRolls(); return; }
    // A condition switched on or off with one tap; More… lists them all.
    const cond = e.target.closest('[data-b-cond]');
    if (cond) { update({ buffs: toggleCondition(state.buffs, cond.dataset.bCond) }); return; }
    // The Conditions box: + Conditions, or a tap anywhere else in it, lists them all.
    if (e.target.closest('[data-b-cond-more], .b-condbox')) { popConditions(); return; }
    // The portrait (a placeholder for now).
    if (e.target.closest('[data-b-portrait]')) { popPortrait(); return; }
    // A tap anywhere else in the On now card opens it larger (popOnNow).
    if (e.target.closest('.b-onnow')) { popOnNow(app); return; }
    // Abilities, Attacks: a tap that isn't on a roll, ? or switch opens the card larger, with the same rolls and ?s.
    const big = e.target.closest('[data-big]');
    if (big && !e.target.closest('button, [data-roll], input, select, a, label, textarea')) { openBigCard(big.dataset.big); return; }
    // Ki weapons (talented monk): choose and switch on in its popup, or switch off.
    if (e.target.closest('[data-b-kiw]')) { popKiWeapons(app, null); return; }
    // The Hero points box: a tap anywhere on it opens the popup to spend one.
    if (e.target.closest('.b-hero-big')) { popHeroPoints(); return; }
    if (e.target.closest('[data-b-langs]')) { popLanguages(); return; }
    if (e.target.closest('[data-b-xp]')) { popXp(); return; }
    if (e.target.closest('[data-b-neg]')) { popNegLevels(); return; }
    // Actions and Skills under the ability scores: that card, larger.
    const bo = e.target.closest('[data-b-big-open]');
    if (bo) { openBigCard(bo.dataset.bBigOpen); return; }
    if (e.target.closest('[data-b-wealth]')) { popWealth(); return; }
    if (e.target.closest('[data-b-kiw-off]')) { update({ kiWeapons: { ...state.kiWeapons, on: false } }); return; }
    // Arcane pool, divine bond, fiendish boon, sacred weapon (weapon-bonds.js): the same, in their own popup.
    const bond = e.target.closest('[data-b-bond]');
    if (bond) { popBond(app, bond.dataset.bBond, null); return; }
    const inf = e.target.closest('[data-b-infuse]');
    if (inf) { popBlast(app, inf.dataset.bInfuse); return; }
    if (e.target.closest('[data-b-toggle="bladeStrike"]')) { toggleBladeStrike(); return; }
    const bondOff = e.target.closest('[data-b-bond-off]');
    if (bondOff) { const id = bondOff.dataset.bBondOff; update({ weaponBonds: { ...state.weaponBonds, [id]: { ...state.weaponBonds[id], on: false } } }); return; }
    // Gear: Use a potion, scroll or wand charge; a magic item's Details.
    const use = e.target.closest('[data-b-use-item]');
    if (use) { useCraftedItem(Number(use.dataset.bUseItem)); return; }
    if (itemRowClick(app, e)) return;
    const ud = e.target.closest('[data-b-use-daily]');
    if (ud) { spendDaily(ud.dataset.bUseDaily); return; }
    const u = e.target.closest('[data-b-uses]');
    if (u) { dailyPop(u.dataset.bUses); return; }
    if (e.target.closest('[data-b-newday]')) { popRest(); return; }
    const burn = e.target.closest('[data-b-burn]');
    if (burn) changeBurn(burn.dataset.bBurn);
    const buf = e.target.closest('[data-b-buffer]');
    if (buf) changeBuffer(buf.dataset.bBuffer);
  });
  box.addEventListener('change', e => {
    const t = e.target;
    // A daily use's check box (Actions: channel energy, ki, a day's spells...): checking the nth marks n used.
    if (t.dataset.bTickLine !== undefined) { tickDaily(t); return; }
    // A charge box on a magic item (a staff, a ring of the ram): checking the nth marks n spent; unchecking puts it back.
    if (t.dataset.bItemCharge !== undefined) {
      const i = Number(t.dataset.bItemCharge);
      const max = maxCharges(data.itemsById?.get(state.magicItems[i]?.id));
      const n = Number(t.dataset.n);
      if (max) update({ magicItems: state.magicItems.map((x, j) => (j === i ? { ...x, charges: Math.max(0, max - (t.checked ? n : n - 1)) } : x)) });
      return;
    }
    // (The shield's switch reads "in hand": checked means not put away.)
    if (t.dataset.bCombat) update({ combat: setCombatSwitch(state.combat, t.dataset.bCombat, switchValue(t)) });
    // A magic item worn or not, or one of its sometimes-bonuses (item-rows.js).
    if (itemRowChange(app, t)) return;
    if (t.dataset.bCast) {
      const [cid, lv, i] = t.dataset.bCast.split('|');
      const prep = structuredClone(state.prepared);
      if (prep[cid]?.[lv]?.[Number(i)]) prep[cid][lv][Number(i)].cast = t.checked;
      update({ prepared: prep });
    }
  });
  box.addEventListener('input', e => {
  });
  // The XP and Wealth popups: their buttons change the numbers and the popup shows them again.
  $('detail-body').addEventListener('click', e => {
    // Level up from the XP popup: one more level of that class.
    const add = e.target.closest('.xp-pop [data-xp-addlevel]');
    if (add) { if (state.classLevels.length < 20) update({ classLevels: [...state.classLevels, add.dataset.xpAddlevel] }); popXp(); return; }
    // A level tapped: the XP at the start of that level.
    const lv = e.target.closest('.xp-pop [data-xp-level]');
    if (lv) { update({ xp: XP_TABLE[state.xpTrack][Number(lv.dataset.xpLevel) - 1] }); popXp(); return; }
    const x = e.target.closest('.xp-pop [data-xp]');
    if (x) {
      const how = x.dataset.xp;
      askAmount({ title: how === 'add' ? 'Add XP' : how === 'sub' ? 'Take off XP' : 'Set total XP', label: 'XP',
        ok: how === 'set' ? 'Set' : how === 'add' ? 'Add' : 'Take off' }).then(n => {
        if (n === null) return;
        const now = xpProgress(state.xp, state.level, state.xpTrack).xp;
        update({ xp: how === 'set' ? n : Math.max(0, now + (how === 'add' ? n : -n)) });
        popXp();
      });
      return;
    }
    const g = e.target.closest('.wealth-pop [data-gold]');
    if (g) {
      const how = g.dataset.gold;
      askAmount({ title: how === 'add' ? 'Add gold' : how === 'sub' ? 'Spend gold' : 'Set gold left', label: 'Gold (gp)', decimals: true,
        ok: how === 'add' ? 'Add' : how === 'sub' ? 'Spend' : 'Set' }).then(n => {
        const m = moneyNow(app, view);
        if (n === null || !m) return;
        const spent = m.gold - m.left;
        const gold = how === 'set' ? n + spent : m.gold + (how === 'add' ? n : -n);
        update({ gold: Math.round(gold * 100) / 100 });
        popWealth();
      });
      return;
    }
    if (e.target.closest('.wealth-pop [data-wealth-equipment]')) { $('detail-dialog').close(); showTab('equipment'); }
    // Costs and adjustments: an adjustment added (amount and what for) or removed.
    const adj = e.target.closest('.wealth-pop [data-adjust]');
    if (adj) {
      const back = adj.dataset.adjust === 'back';
      askAmount({ title: back ? 'Gold back (not spent)' : 'Extra cost', label: 'Gold (gp)', decimals: true, ok: 'Add', note: 'What for',
        hint: back ? 'Gold you didn\u2019t really spend on something listed: a gift, a discount, a share of the party\u2019s loot.' : 'Gold spent on something not on your lists.' }).then(r => {
        if (!r || !r.amount) return;
        update({ costAdjust: [...state.costAdjust, { note: r.note, gp: back ? r.amount : -r.amount }] });
        popWealth();
      });
      return;
    }
    const rm = e.target.closest('.wealth-pop [data-adjust-remove]');
    if (rm) { update({ costAdjust: state.costAdjust.filter((_, i) => i !== Number(rm.dataset.adjustRemove)) }); popWealth(); return; }
    // Use starting gold, or the wealth for your level, as your gold.
    const use = e.target.closest('.wealth-pop [data-wealth-use]');
    if (use) {
      const m = moneyNow(app, view);
      update({ gold: use.dataset.wealthUse === 'level' ? WEALTH_BY_LEVEL[state.level] : m?.start ?? null });
      popWealth();
    }
  });
  $('detail-body').addEventListener('change', e => {
    if (e.target.id === 'xp-track' && e.target.closest('.xp-pop')) { update({ xpTrack: e.target.value }); popXp(); }
    // Max starting gold (the house rule), from the Wealth popup or a class's popup on the Classes tab.
    if (e.target.matches('[data-max-gold]')) {
      update({ houseRules: { ...state.houseRules, maxGold: e.target.checked } });
      if (e.target.closest('.wealth-pop')) popWealth();
      else if (e.target.dataset.maxGold) popClass(e.target.dataset.maxGold);
    }
    // A level chosen: the XP at the start of that level.
  });
  // Intensified Spell checked or unchecked on a spell (Character tab).
  $('build').addEventListener('change', e => {
    const b = e.target.closest('[data-b-intensify]');
    if (!b) return;
    const id = b.dataset.bIntensify;
    const { [id]: _, ...rest } = state.metamagic;
    update({ metamagic: b.checked ? { ...state.metamagic, [id]: { intensified: true } } : rest });
  });
  // The Languages popup: a box adds or removes a language, and the popup shows the new count.
  $('detail-body').addEventListener('change', e => {
    const t = e.target.closest('.lang-pop [data-lang]');
    if (!t) return;
    const rest = state.languages.filter(l => l !== t.dataset.lang);
    update({ languages: t.checked ? [...rest, t.dataset.lang] : rest });
    popLanguages();
  });
  // The daily uses popup (in the shared details window): a box checks that many uses; −/+ for long lists.
  $('detail-body').addEventListener('change', e => {
    const t = e.target.closest('[data-b-tick]');
    if (!t) return;
    const n = Number(t.dataset.n);
    const used = t.checked ? n : n - 1;
    update({ daily: { ...state.daily, [t.dataset.bTick]: used } });
    dailyPop(t.dataset.bTick);
  });
  $('detail-body').addEventListener('click', e => {
    const b = e.target.closest('[data-b-step]');
    if (!b) return;
    const k = b.dataset.bStep;
    const max = (dailyUsesFor().find(x => x.key === k) || {}).max ?? 999;
    update({ daily: { ...state.daily, [k]: Math.max(0, Math.min(max, (state.daily[k] || 0) + Number(b.dataset.n))) } });
    dailyPop(k);
  });
}
const dailyUsesFor = () => dailyUses(view, { spellTables: buildParts().spontaneous, bladebound: (state.archetypes.magus || []).includes('magus-bladebound'), powers: dailyPowers(), items: itemUsesNow() });

// One use (round, point) of a daily ability spent, up to its total.
// Burn: + accepts a point, − takes one off (a mistake), rest clears it all (a full night's rest).
// defense accepts a point to raise the elemental defense (up to its limit); ward fills force ward's temporary hit points
// (they regenerate 1 a minute); accepting burn (an aether wild talent) gives force ward back the character level.
// times: how many points + accepts at once (a blast's whole cost: force ward gets its points back once).
function changeBurn(how, times = 1) {
  const d = burnNow()?.defense;
  if (how === 'defense' && !(d && d.extra < d.maxExtra)) return;
  const burn = how === 'ward' ? state.burn : how === 'rest' ? 0 : Math.max(0, Math.min(40, state.burn + (how === 'less' ? -1 : how === 'more' ? times : 1)));
  const defenseBurn = how === 'defense' ? defenseBurnNow() + 1 : Math.min(defenseBurnNow(), burn);
  let tempHp = state.tempHp;
  if (d?.name === 'Force ward') {
    const kin = view.counts.find(e => e.cls.id === 'kineticist').level;
    const max = elementalDefense('aether', kin, d.recover, defenseBurn).tempMax;
    tempHp = forceWardTemps(state.tempHp, max, how === 'ward' ? Infinity : ['more', 'defense'].includes(how) ? d.recover : 0);
  }
  update({ burn, defenseBurn, tempHp });
}
// Black blade strike on (a point from the black blade's pool) or off.
function toggleBladeStrike() {
  if (state.bladeStrike) { update({ bladeStrike: false }); return; }
  const d = dailyUsesFor().find(x => x.name === 'Black blade arcane pool');
  const used = state.daily[d?.key] || 0;
  if (d && used >= d.max && !confirm('No points left in the black blade’s pool today. Switch it on anyway?')) return;
  update({ bladeStrike: true, ...(d ? { daily: { ...state.daily, [d.key]: Math.min(d.max, used + 1) } } : {}) });
}
// Internal buffer: fill accepts 1 burn to store 1 point (up to its most); spend takes a point out instead of accepting burn.
function changeBuffer(how) {
  const most = burnNow()?.bufferMax || 0;
  if (how === 'fill' && state.buffer < most) update({ buffer: state.buffer + 1, burn: Math.min(40, state.burn + 1) });
  if (how === 'spend' && state.buffer > 0) update({ buffer: state.buffer - 1 });
}

function spendDaily(key) {
  const d = dailyUsesFor().find(x => x.key === key);
  if (d) update({ daily: { ...state.daily, [key]: Math.min(d.max, (state.daily[key] || 0) + 1) } });
}

// Chosen powers with a daily limit, for Daily uses: the powers of each class's school, bloodline, order, spirit... and
// domains that its level has reached, their uses read from their text (daily.js powerUses); a wizard's bonded object.
// The owned magic items' uses a day (and the abilities on the armor, shield and weapons), named for their spells once
// the spell list has loaded (it's fetched the first time an item has one).
let spellNamesLower = null;
function itemUsesNow() {
  if (!data.itemsById) return [];
  if (data.spells && !spellNamesLower) spellNamesLower = data.spells.map(s => s.name.toLowerCase());
  const owned = ownedSources(state, data).map(({ entry: e, item, where }) => ({ id: `${e.id}${e.option ? `-${e.option}` : ''}`,
    name: e.option ? `${item.name} (${e.option})` : item.name, item, qty: where ? 1 : e.qty || 1, where: where || '' }));
  const uses = ownedItemUses(owned, spellNamesLower || []);
  if (uses.length && !data.spells) loadSpells().then(() => render());
  return uses;
}

function dailyPowers() {
  const out = [];
  for (const { cls, level } of view.counts) {
    const add = (p, from) => {
      // (A Life spirit's Channel is channel energy, counted with the rest: rules.js channelEnergy.)
      if ((p.level || 1) > level || /^channel$/i.test(p.name)) return;
      const u = powerUses(p.text, level, view.stats.mod);
      if (u?.max > 0) out.push({ name: `${p.name} (${from})`, max: u.max, unit: u.unit, text: p.text, how: `from its rules text at ${cls.name} level ${level}` });
    };
    // (An eidolon's subtype and base form are its own abilities, not the summoner's.)
    for (const { path } of pathsFor(cls.id)) if (!['eidolon-subtype', 'base-form'].includes(path?.kind)) for (const p of path?.powers || []) add(p, path.name);
    for (const id of state.domains[cls.id] || []) {
      const d = data.domainsById.get(id);
      if (d) for (const p of domainGrants(d, data.domainsById).powers || []) add(p, `${d.name} domain`);
    }
    if (cls.id === TALENTED_MONK && view.tm) {
      const other = view.classLevels.length - level;
      out.push(...talentedMonkDaily(view.tm.picks, level, other, view.stats.mod));
    }
    // Path of War: a stalker's ki pool.
    out.push(...martialDaily((view.initiators || []).filter(e => e.cls.id === cls.id)));
    const bond = pathOf(cls.id, 'arcane-bond');
    if (bond?.kind === 'arcane-bond') out.push({ name: `Bonded object: ${bond.name.replace(/^Bonded object:\s*/i, '')} (any spell in your spellbook)`, max: 1, unit: 'uses',
      text: bond.text || '', how: 'once a day' });
  }
  return out;
}

// Chosen powers with a roll (a wizard's force missile, acid dart or grave touch, a cleric's fire bolt or healing touch,
// a sorcerer's elemental ray or elemental strikes...), read from their text (powerAttack), with the touch attack bonuses: the same
// powers as dailyPowers, named the same way so their uses left show beside them.
function powerAttackRows() {
  const s = view.stats;
  const size = SIZE_AC[view.size] ?? 0;
  const melee = s.bab[0] + s.mod.str + size + s.fx.attack + (s.fx['melee-attack'] || 0);
  const ranged = s.bab[0] + s.mod.dex + size + s.fx.attack + (s.fx['ranged-attack'] || 0);
  const out = [];
  for (const { cls, level } of view.counts) {
    const add = (p, from) => {
      if ((p.level || 1) > level) return;
      const r = powerAttack(p, { level, charLevel: view.level, mod: s.mod, melee, ranged });
      if (r) out.push({ ...r, name: `${p.name} (${from})`, text: p.text });
    };
    for (const { path } of pathsFor(cls.id)) if (!['eidolon-subtype', 'base-form'].includes(path?.kind)) for (const p of path?.powers || []) add(p, path.name);
    for (const id of state.domains[cls.id] || []) {
      const d = data.domainsById.get(id);
      if (d) for (const p of domainGrants(d, data.domainsById).powers || []) add(p, `${d.name} domain`);
    }
  }
  return out;
}

// Details from the Build tab: the same popups the other tabs open.
// Whether an element has text of its own (not only inside its children): a tap there is on text, not empty space.
const directText = el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());

// A Build tab card in a popup: the card itself is moved into the window (so every box, list and button in it works as
// on the tab, and the app keeps drawing it), with a placeholder where it was; it goes back when the window closes.
// A popup opened from inside it (a Details ?) puts it back first and reopens it when that one closes.
let poppedCard = null;
let resumeCard = null;
function popCard(card) {
  if (poppedCard) restoreCard();
  openDetail(card.querySelector('h2')?.firstChild?.textContent.trim() || 'Build', '', []);
  const holder = document.createElement('div');
  holder.className = 'card-holder';
  card.before(holder);
  card.classList.add('popped-card');
  $('detail-body').append(card);
  // (Moving a card scrolls its height and weight wheels to the top: back to their values.)
  syncWheels(card);
  poppedCard = card;
}
function restoreCard() {
  const card = poppedCard;
  poppedCard = null;
  const holder = document.querySelector('.card-holder');
  card.classList.remove('popped-card');
  if (holder) { holder.replaceWith(card); }
  syncWheels(card);
}

// A Character tab card, larger, in a popup (bigCard: its contents as last drawn).
// HP, Init and AC: the box larger (its buttons and rolls work there), then what makes up the number.
function openBigCard(key) {
  if (key === 'feats') { popFeatsCard(); return; }
  if (key === 'notes') { popNotes(); return; }
  const c = bigCard(key);
  if (!c) return;
  if (key === 'features') {
    openDetail('Class', `<div class="build b-big" data-big-pop="features">${c.html || '<p class="hint">No class features yet: choose a class on the Classes tab.</p>'}</div>${classTablesHtml()}`);
    return;
  }
  const more = key === 'hp' ? `${extraHpHtml()}<h3>Maximum hit points</h3>${hpDetailsHtml()}`
    : key === 'init' ? (b => `<h3>What adds up</h3>${detailsTable(b.lines, b.total)}`)(initiativeBreakdown(view.stats, view.haveFeats, view.traits, activeBonuses(view.buffs, view.customAll).filter(x => x.target === 'init')))
    : key === 'ac' ? `<h3>What adds up</h3>${acDetailsHtml()}` : '';
  openDetail(c.title, `<div class="build b-big${more ? ' b-vital-pop' : ''}" data-big-pop="${esc(key)}">${c.html}</div>${more}`);
}

// Feats (the Character tab's Feats button, or its Feats and traits card): your feats and traits as on the card, then
// Look up a feat: type part of a name for every feat that has it (✓ / ✗ / ?); tap one to read it (and choose it for an
// open slot), with Back to feats keeping the search.
function popFeatsCard(search = '') {
  const c = bigCard('feats');
  openDetail('Feats', `<div class="build b-big" data-big-pop="feats">${c?.html || '<p class="hint">No feats or traits yet.</p>'}</div>
    <h3>Look up a feat</h3>
    <input type="search" class="pick-search feat-look" placeholder="Type part of a feat's name" autocomplete="off" aria-label="Look up a feat" value="${esc(search)}">
    <p class="hint feat-pick-count"></p>
    <div class="pick-column"></div>`);
  const body = $('detail-body');
  const draw = () => {
    const q = body.querySelector('.feat-look').value;
    const r = q.trim() ? featPickRows(q, false) : null;
    body.querySelector('.pick-column').innerHTML = r ? r.html || '<p class="hint">No feats match.</p>' : '';
    body.querySelector('.feat-pick-count').textContent = r ? `${r.count} ✓ you qualify · ✗ not yet · ? can't be checked.` : 'Every feat, whether you qualify or not.';
  };
  draw();
  body.querySelector('.feat-look').addEventListener('input', draw);
  body.querySelector('.pick-column').addEventListener('click', e => {
    const b = e.target.closest('[data-feat-result]');
    const q = body.querySelector('.feat-look').value;
    if (b) openFeatForSlots(b.dataset.featResult, { label: '← Back to feats', head: true, run: () => popFeatsCard(q) });
  });
  if (search) body.querySelector('.feat-look').focus();
}

// Notes (the 📝 Notes button at the end of the character's row at the top): a box to write in (saved as you type) and 📝 Log notes beside Close, which saves what's in it
// as a dated entry and empties the box; then the saved notes, newest first: tap one to read it (Back to notes, Delete).
const noteWhen = at => new Date(at).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
function popNotes() {
  const log = state.notesLog;
  openDetail('Notes', `<textarea class="b-notes-big" data-big-notes rows="10" maxlength="${NOTE_MAX}" placeholder="Write a note, then tap Log notes to save it with the date and time">${esc(state.notes || '')}</textarea>
    <p class="hint">What you type is kept as you go. <b>📝 Log notes</b> (at the top) saves it below with the date and time and empties the box.</p>
    <h3>Saved notes${log.length ? ` (${log.length})` : ''}</h3>
    ${log.length ? `<div class="pick-column notes-list">${log.map(n => `<button type="button" data-note-at="${n.at}"><b>${esc(noteTitle(n.text))}</b><small>${esc(noteWhen(n.at))}</small></button>`).join('')}</div>`
      : '<p class="muted">None yet.</p>'}`,
  [{ label: '📝 Log notes', head: true, run: () => {
    if (!state.notes.trim()) { popNotes(); $('detail-body').querySelector('[data-big-notes]').focus(); return; }
    update({ notesLog: logNote(state.notesLog, state.notes), notes: '' });
    popNotes();
  } }]);
  $('detail-body').querySelector('.notes-list')?.addEventListener('click', e => {
    const b = e.target.closest('[data-note-at]');
    if (b) popNote(Number(b.dataset.noteAt));
  });
}
function popNote(at) {
  const n = state.notesLog.find(x => x.at === at);
  if (!n) { popNotes(); return; }
  openDetail(noteWhen(n.at), `<div class="note-text">${esc(n.text)}</div>`,
    [{ label: 'Back to notes', run: popNotes },
     { label: 'Delete this note', run: () => {
       if (confirm(`Delete the note from ${noteWhen(n.at)}?`)) update({ notesLog: removeNote(state.notesLog, n.at) });
       popNotes();
     } }]);
}

// Each of your classes' level tables (base attack bonus, saves, features by level; your levels shaded), for the Class popup.
function classTablesHtml() {
  return view.counts.map(e => `<h3>${esc(e.cls.name)} ${e.level}: level table</h3>${classTableHtml(e.cls, e.level)}`).join('');
}
function classTableHtml(c, mine) {
  const rows = c.progression.map(r => `<tr${r.level <= mine ? ' class="mine"' : ''}><td>${r.level}</td><td>${esc(formatBab(r.bab))}</td>
      <td>+${r.fort}</td><td>+${r.ref}</td><td>+${r.will}</td><td>${esc((r.special || []).join(', '))}</td></tr>`).join('');
  return `<div class="table-scroll"><table class="skill-why class-table"><thead><tr><th>Level</th><th>Base attack</th><th>Fort</th><th>Ref</th><th>Will</th><th>Special</th></tr></thead>
      <tbody>${rows}</tbody></table></div>`;
}

// The portrait: choose a picture (the tablet's photos or camera, or a file), shown cropped to a square; or remove it.
function popPortrait() {
  const pic = state.portrait;
  openDetail('Character portrait', `<div class="portrait-pop">
      ${pic ? `<img src="${pic}" alt="Your character's portrait">` : '<p>No picture yet: the silhouette with your character’s initials shows instead.</p>'}
      <p class="hint">Any picture works: it's cropped to a square from the middle and made small, then saved with this character
        (and goes along when you Export it).</p></div>`,
    [{ label: pic ? 'Choose another picture' : 'Choose a picture', primary: true, run: choosePortrait },
     ...(pic ? [{ label: 'Remove the picture', run: () => update({ portrait: '' }) }] : [])]);
}

function choosePortrait() {
  const input = document.createElement('input');
  input.type = 'file';
  // On a tablet an image-only filter opens just the photo gallery; leave it off there so the full chooser (Files, a
  // cloud drive, the photos or the camera) opens and any picture file can be picked. A file that isn't a picture is
  // turned down when it can't be read.
  if (!(navigator.maxTouchPoints > 0)) input.accept = 'image/*';
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      update({ portrait: await squarePicture(file, 256) });
    } catch {
      alert('That picture couldn’t be read. Try a JPEG or PNG.');
    }
  });
  input.click();
}

// A picture file as a size × size JPEG data URL: the middle square of it, scaled down.
function squarePicture(file, size) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      canvas.getContext('2d').drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unreadable')); };
    img.src = url;
  });
}

// Using a potion or scroll (one fewer; gone at none) or a wand (a charge: a wand has 50; a used-up wand is gone).
// A daily use's check box (data-b-tick-line, data-n): checking box n marks n used, unchecking it n - 1.
// The ? of the row whose name was tapped (Character tab: a spell, potion, piece of gear, weapon, feat or ability), so a
// tap on the name opens the same details; null when the tap wasn't on a name.
function nameDetail(target) {
  if (target.closest('button, input, select, a, label, textarea, [data-roll]')) return null;
  const name = target.closest('.b-feat > span:first-child, .b-item-list li > span:first-child, .b-table td:first-child');
  return name?.closest('.b-feat, li, tr')?.querySelector('[data-b-detail]') || null;
}
function tickDaily(t) {
  const n = Number(t.dataset.n);
  update({ daily: { ...state.daily, [t.dataset.bTickLine]: t.checked ? n : n - 1 } });
}
// One potion or scroll used, or a wand's charge (its last charge uses the wand up). What a used-up one cost stays spent
// (usedUpGold), unless magic items are set to cost nothing.
// usedUp: a wand's charges all used at once (its last box checked).
function useCraftedItem(i, usedUp = false) {
  const e = state.craftedItems[i];
  if (!e) return;
  const gone = usedUp || e.kind !== 'wand' || (e.charges ?? 50) <= 1;
  const items = state.craftedItems.map((x, j) => {
    if (j !== i) return x;
    if (!gone) return { ...x, charges: (x.charges ?? 50) - 1 };
    return x.qty > 1 ? { ...x, qty: x.qty - 1, ...(x.kind === 'wand' ? { charges: 50 } : {}) } : null;
  }).filter(Boolean);
  update({ craftedItems: items, ...(gone && !state.noCharge?.magic ? { gold: usedUpGold(goldNow(app), craftedItemCost(e)) } : {}) });
}
// One of an inventory item used up (an alchemist's fire thrown, an antitoxin drunk); its cost stays spent.
function useGearItem(i) {
  const e = state.inventory[i];
  const item = e && data.gearById?.get(e.id);
  if (!item) return;
  const inventory = state.inventory.map((x, j) => (j !== i ? x : (x.qty || 1) > 1 ? { ...x, qty: x.qty - 1 } : null)).filter(Boolean);
  update({ inventory, ...(!state.noCharge?.gear ? { gold: usedUpGold(goldNow(app), gearPaid(item, e) || 0) } : {}) });
}

// A consumable on the Character tab, in a popup: a box for each one (a wand: each charge; ammunition in groups the size
// it's sold in), checked as they're used, with Use; the spell's numbers and rolls at the item's caster level; then the
// spell's (or the item's) text. arg: "c|index" (a potion, scroll or wand), "g|index" (an inventory item) or
// "a|index" (a weapon's ammunition). from: the larger card it was opened from (Back to it).
function consumableNow(arg) {
  const [k, n] = arg.split('|');
  const i = Number(n);
  if (k === 'c') {
    const e = state.craftedItems[i];
    if (!e) return null;
    const name = `${e.kind[0].toUpperCase()}${e.kind.slice(1)} of ${e.spellName}`;
    if (e.kind === 'wand') {
      const max = e.startCharges && e.qty <= 1 ? e.startCharges : 50;
      const charges = Math.min(max, e.charges ?? max);
      return { k, i, e, name, left: charges, used: max - charges, per: 10, wand: true,
               note: `${charges} charges left${e.qty > 1 ? ` (and ${e.qty - 1} more wand${e.qty > 2 ? 's' : ''})` : ''} · caster level ${e.cl}` };
    }
    return { k, i, e, name, left: e.qty, used: e.used || 0, per: 10, note: `${e.qty} left · caster level ${e.cl}` };
  }
  if (k === 'g') {
    const e = state.inventory[i];
    const item = e && data.gearById?.get(e.id);
    return item ? { k, i, e, item, name: item.name, left: e.qty || 1, used: e.used || 0, per: 10, note: `${e.qty || 1} left` } : null;
  }
  const w = state.weapons[i];
  const ammo = w?.ammo && data.ammo?.find(x => x.id === w.ammo.id);
  return ammo ? { k, i, e: w, ammo, name: `${ammo.name}${w.ammo.enh ? ` +${w.ammo.enh}` : ''}`, left: w.ammo.count, used: w.ammo.used || 0, per: ammo.per || 10,
                  note: `${w.ammo.count} left${(ammo.per || 1) > 1 ? ` (sold in ${ammo.per}s)` : ''}` } : null;
}
// Box n checked or unchecked (Use: the next box): the item's count and used count change, and what a used-up one cost
// stays spent (usedUpGold: gold comes off as one is used, and back as a box is unchecked), unless that kind of gear is set
// to cost nothing. A wand's last charge uses the wand up. Returns false when there are none left (the popup closes).
function consTick(arg, n, on) {
  const c = consumableNow(arg);
  if (!c) return false;
  const r = tickUsed(c.left, c.used, n, on);
  if (!r.delta) return true;
  if (c.k === 'c' && c.wand) {
    if (r.left > 0) { update({ craftedItems: state.craftedItems.map((x, j) => (j === c.i ? { ...x, charges: r.left } : x)) }); return true; }
    useCraftedItem(c.i, true);
    return c.e.qty > 1;
  }
  const gone = r.left <= 0;
  const unit = c.k === 'c' ? (state.noCharge?.magic ? 0 : craftedItemCost(c.e))
    : c.k === 'g' ? (state.noCharge?.gear ? 0 : gearPaid(c.item, c.e) || 0)
    : (state.noCharge?.weapons || c.e.free ? 0 : ammoPiecePrice(c.ammo, c.e.ammo));
  const gold = usedUpGold(goldNow(app), unit * r.delta);
  if (c.k === 'c') update({ gold, craftedItems: state.craftedItems.map((x, j) => (j !== c.i ? x : gone ? null : { ...x, qty: r.left, used: r.used })).filter(Boolean) });
  else if (c.k === 'g') update({ gold, inventory: state.inventory.map((x, j) => (j !== c.i ? x : gone ? null : { ...x, qty: r.left, used: r.used })).filter(Boolean) });
  else update({ gold, weapons: state.weapons.map((x, j) => (j !== c.i ? x : { ...x, ammo: { ...x.ammo, count: r.left, used: gone ? 0 : r.used } })) });
  return !gone;
}
function popConsumable(arg, from = $('detail-dialog').open ? $('detail-body').querySelector('[data-big-pop]')?.dataset.bigPop : null) {
  const c = consumableNow(arg);
  if (!c) { if (from) openBigCard(from); else $('detail-dialog').close(); return; }
  const actions = from ? [{ label: '← Back to the card', head: true, run: () => openBigCard(from) }] : [];
  const total = c.left + c.used;
  let n = 0;
  const boxes = total <= MAX_BOXES ? `<span class="cons-boxes">${boxGroups(total, c.per).map(size => `<span class="cons-group">${Array.from({ length: size }, () => {
    n += 1;
    return `<input type="checkbox" data-cons-n="${n}"${n <= c.used ? ' checked' : ''} aria-label="${esc(c.name)} ${n}">`;
  }).join('')}</span>`).join('')}</span>` : '';
  // After Use or a box: the same popup again, or, with none left, the card (or nothing).
  consUse = n2 => { if (consTick(arg, n2 ?? c.used + 1, true)) popConsumable(arg, from); else if (from) openBigCard(from); else $('detail-dialog').close(); };
  const head = `<div class="cast-pop cons-pop" data-cons-pop="${esc(arg)}" data-from="${esc(from || '')}"><p class="cast-use"><b>${esc(c.note)}</b>
    ${c.left ? ' <button type="button" class="primary" data-cons-use>Use</button>' : ''}${boxes}</p>`;
  if (c.k === 'c') {
    const spell = data.spells?.find(x => x.id === c.e.spellId);
    const cls = data.classes.find(x => spell?.levels?.[x.id] !== undefined);
    openDetail(c.name, `${head}${castSpellNumbers(`item|${c.i}`)}</div>` + (spell ? spellDetails(app, spell, cls || { id: '', name: '' }, false, c.e.cl || null) : ''), actions);
    $('detail-body').querySelectorAll('[data-spell-ref]').forEach(b => b.addEventListener('click', () => popSpell(app, b.dataset.spellRef)));
  } else if (c.k === 'g') openDetail(c.name, `${head}</div>${gearDetails(c.item, false)}`, actions);
  else openDetail(c.name, `${head}</div>${paragraphs(c.ammo.description || '')}`, actions);
}
let consUse = null;

// A spell on the Character tab, in a popup: Use (one of the day's spells of its level checked off, or a prepared copy marked
// cast) with the boxes it checks, its numbers and rolls, then its full text. arg: "class|spell|level", plus "|s" for a
// cleric's or warpriest's spontaneous cure or inflict spell. from: the larger card it was opened from (Back to it).
function popCastSpell(arg, from = $('detail-dialog').open ? $('detail-body').querySelector('[data-big-pop]')?.dataset.bigPop : null) {
  const [cid, id, lvText, spont] = arg.split('|');
  const lv = Number(lvText);
  const c = view.casting.casting.find(x => x.cls.id === cid);
  const spell = data.spells?.find(x => x.id === id);
  if (!c || !spell) return;
  const again = () => popCastSpell(arg, from);
  const actions = [];
  let use = '';
  castUse = null;
  const prep = buildParts().prepared(cid);
  if (spont) use = '<p class="hint">Spontaneous casting: lose a prepared spell of this level or higher to cast it (check that spell’s box).</p>';
  else if (lv === 0) use = '<p class="hint">Cantrips can be cast any number of times a day.</p>';
  else if (prep) {
    // A prepared caster: this spell's copies at this level, each with its cast box.
    const slots = (prep.find(x => x.lv === lv)?.slots || []).map((x, i) => ({ ...x, i })).filter(x => x.id === id);
    const left = slots.filter(x => !x.cast);
    use = `<p class="cast-use"><b>Prepared today:</b> ${slots.map(x => `<input type="checkbox" data-b-cast="${esc(`${cid}|${lv}|${x.i}`)}"${x.cast ? ' checked' : ''} aria-label="Cast">`).join('')}
      <span class="muted">${left.length} of ${slots.length} left</span>${left.length ? ' <button type="button" class="primary" data-cast-use>Use</button>' : ''}</p>`;
    if (left.length) castUse = () => { setCast(cid, lv, left[0].i, true); again(); };
  } else {
    // A spontaneous caster: one of the day's spells of this level.
    const d = dailyUsesFor().find(x => x.name === `${c.cls.name} ${ORDINALS[lv]}-level spells`);
    if (d) {
      const used = Math.min(d.max, state.daily[d.key] || 0);
      use = `<p class="cast-use"><b>${ORDINALS[lv]}-level spells today:</b> <span class="b-ticks-line">${Array.from({ length: Math.min(d.max, 12) }, (_, i) => `<input type="checkbox" data-b-tick-line="${esc(d.key)}" data-n="${i + 1}"${i < used ? ' checked' : ''} aria-label="Use ${i + 1}">`).join('')}</span>
        <span class="muted">${d.max - used} of ${d.max} left</span>${used < d.max ? ' <button type="button" class="primary" data-cast-use>Use</button>' : ''}</p>`;
      if (used < d.max) castUse = () => { spendDaily(d.key); again(); };
    }
  }
  if (from) actions.push({ label: '← Back to the card', head: true, run: () => openBigCard(from) });
  openDetail(spell.name, `<div class="cast-pop" data-cast-pop="${esc(arg)}" data-from="${esc(from || '')}">${use}${castSpellNumbers(`${cid}|${id}`)}</div>${spellDetails(app, spell, c.cls, false)}`, actions);
  // A spell its text names opens in this window.
  $('detail-body').querySelectorAll('[data-spell-ref]').forEach(b => b.addEventListener('click', () => popSpell(app, b.dataset.spellRef)));
}
// The open spell popup's Use: checks the next box.
let castUse = null;
function setCast(cid, lv, i, on) {
  const prep = structuredClone(state.prepared);
  if (prep[cid]?.[lv]?.[i]) prep[cid][lv][i].cast = on;
  update({ prepared: prep });
}

// Next round: the round goes up one and every effect with rounds left counts down; the ones that run out switch off and
// are named on the round bar (roundEnded) until the next round. The spell data gives each effect's duration.
let roundEnded = [];
async function nextRoundNow() {
  if (!data.spells) await loadSpells();
  const r = nextRound(state.buffs, b => buffRounds(b, buffById.get(b.id), data.spells));
  roundEnded = r.ended.map(id => buffById.get(id)?.name || id);
  update({ round: (state.round || 0) + 1, buffs: r.buffs });
}
// New day: a night's rest (rest.js: heals hit points equal to your level, twice that for a full day of bed rest, ends the
// effects shorter than the rest and eases fatigue, ends the fight), or only the daily uses. Either way daily uses, the
// cast boxes of prepared spells and burn start over. Then a window says what changed (Undo takes it all back).
const newDayChanges = () => ({ daily: {}, prepared: newDayPrepared(state.prepared), burn: 0, defenseBurn: 0 });
function popRest() {
  openDetail('New day', `<p>A night's rest heals <b>${view.level}</b> hit point${view.level === 1 ? '' : 's'} (your character level), a full
      day and night of bed rest <b>${2 * view.level}</b>. Effects that last less than the rest run out, fatigue goes away
      (exhaustion eases to fatigue), ability damage heals (1 point of each ability a night, 2 after bed rest), and the fight ends.</p>
    <p>Daily uses, prepared spells' cast boxes and burn start over either way.</p>`, [
    { label: 'Rest 8 hours', primary: true, run: () => restNow(false) },
    { label: 'Full day of bed rest', run: () => restNow(true) },
    { label: 'Only reset daily uses', run: () => { undoName = 'new day'; update(newDayChanges()); } },
  ]);
}
async function restNow(bedRest) {
  if (!data.spells) await loadSpells();
  const r = rest({ hpCurrent: state.hpCurrent, maxHp: view.stats.hp, level: view.level, buffs: state.buffs, bedRest,
    hoursOf: b => { const s = buffSpell(buffById.get(b.id), data.spells); return s ? durationHours(s.duration, b.cl) : null; } });
  roundEnded = [];
  undoName = 'the rest';
  const entry = { id: `${Date.now().toString(36)}rest`, kind: 'heal', amount: r.healed || 0, note: bedRest ? 'Full day of bed rest' : 'Rest 8 hours',
    ...hpDiff({ current: state.hpCurrent, temps: state.tempHp }, { current: r.hpCurrent, temps: state.tempHp }, view.stats.hp) };
  // Ability damage heals too: 1 point of each a night, 2 after bed rest (drain stays).
  const ab = healAbilityDamage(state.abilityHurt, bedRest);
  update({ ...newDayChanges(), hpCurrent: r.hpCurrent, buffs: r.buffs, round: 0, hpLog: logHp(state.hpLog, entry), abilityHurt: ab.hurt });
  const abHealed = Object.entries(ab.healed).map(([a, n]) => `${ABILITY_NAMES[a]} ${n}`);
  const names = ids => ids.map(id => buffById.get(id)?.name || id).join(', ');
  const ended = r.ended.filter(id => id !== 'fatigued' && id !== 'exhausted');
  openDetail(bedRest ? 'Rested a full day' : 'Rested 8 hours', `<ul class="plain-list">
      <li>${r.healed ? `Healed <b>${r.healed}</b> hit point${r.healed === 1 ? '' : 's'}` : 'No hit points to heal'}: ${state.hpCurrent ?? view.stats.hp} of ${view.stats.hp}.</li>
      <li>Daily uses, prepared spells and burn start over.</li>
      ${ended.length ? `<li>Ran out: ${esc(names(ended))}.</li>` : ''}
      ${r.fatigue ? `<li>${esc(r.fatigue[0].toUpperCase() + r.fatigue.slice(1))}.</li>` : ''}
      ${r.kept.length ? `<li>Still on, as they can last longer than the rest: ${esc(names(r.kept))}. Switch off any that have run out.</li>` : ''}
      ${abHealed.length ? `<li>Ability damage healed: ${esc(abHealed.join(', '))}.</li>` : ''}
    </ul>
    <p class="hint">Undo takes the whole rest back.</p>`);
}

// Preview before choosing (preview.js): the numbers the sheet shows (ability scores, hit points, AC, saves, initiative,
// CMB and CMD, speed, skills, each weapon's attack and damage), worked out now...
function numbersNow() {
  const s = view.stats;
  const { cmb, cmd } = combatManeuvers(s, view.size, view.haveFeats);
  const out = [
    ...ABILITIES.map(a => ({ label: ABILITY_NAMES[a], value: s.scores[a] })),
    { label: 'Hit points', value: s.hp }, { label: 'AC', value: s.ac }, { label: 'Touch AC', value: s.touch }, { label: 'Flat-footed AC', value: s.flatFooted },
    { label: 'Fortitude', value: s.fort, signed: true }, { label: 'Reflex', value: s.ref, signed: true }, { label: 'Will', value: s.will, signed: true },
    { label: 'Initiative', value: initiative(s, view.haveFeats, view.traitFx.initiative), signed: true },
    { label: 'CMB', value: cmb, signed: true }, { label: 'CMD', value: cmd }, { label: 'Speed', value: view.speed, unit: ' ft.' },
    ...skillRowNames().filter(n => skillInfo(n)).map(n => ({ label: n, value: skillTotalFor(n).total, signed: true })),
  ];
  for (const w of weaponSummaries(app, view)) if (w) out.push({ label: `${w.name} attack`, value: w.attack }, { label: `${w.name} damage`, value: w.damage });
  return out;
}
// ...and with a choice made (changes: the fields it would set, such as { feats } or { traits }), then put back as it was.
// Returns what would change, in words.
function previewChoice(changes) {
  const before = numbersNow();
  const keepView = view;
  const keep = Object.fromEntries(Object.keys(changes).map(k => [k, state[k]]));
  try {
    Object.assign(state, changes);
    view = computeView();
    return numberChanges(before, numbersNow());
  } catch {
    return null;
  } finally {
    Object.assign(state, keep);
    view = keepView;
    computeView();  // (custom races, skills and the like registered for the character as it is)
  }
}
// The preview as a paragraph for a popup: what would change, or that nothing the app works out would.
// verb: "choose" or "add"; which: the version previewed (an item's +2 of +2, +4 and +6).
function previewHtml(changes, instead = '', verb = 'choose', which = '') {
  const c = previewChoice(changes);
  if (c === null) return '';
  const head = `If you ${verb} it${which ? ` (${esc(which)})` : ''}${instead ? ` (instead of ${esc(instead)})` : ''}`;
  return c.length ? `<div class="preview"><b>${head}:</b><ul class="plain-list">${c.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`
    : `<p class="preview hint"><b>${head}:</b> no change to the numbers the app works out (it's used in play, or needs a choice made first).</p>`;
}

// Party view (party.js): each character on this device that isn't archived, worked out one at a time (the open one as it
// is; the others opened just to read their numbers, then the open one put back exactly as it was, Undo and all).
function partyRow(id) {
  const s = view.stats;
  const temp = (state.tempHp || []).reduce((n, t) => n + t.amount, 0);
  return { id, name: characterLabel(state), level: view.level,
    who: `${view.race?.name || ''} ${view.counts.map(e => `${e.cls.name} ${e.level}`).join(' / ')}`.trim(),
    hp: partyHp(state.hpCurrent, s.hp, temp), ac: s.ac, touch: s.touch, flat: s.flatFooted, saves: partySaves(s),
    init: initiative(s, view.haveFeats, view.traitFx.initiative), perception: skillTotalFor('Perception').total,
    cmd: combatManeuvers(s, view.size, view.haveFeats).cmd, speed: view.speed,
    conditions: state.buffs.filter(x => x.on !== false && ALL_CONDITIONS.includes(x.id)).map(x => buffById.get(x.id).name) };
}
function partyRows() {
  const ids = roster.characters.filter(c => !c.archived).map(c => c.id);
  // The open character first, as it is (before any other is opened).
  const rows = [partyRow(currentId)];
  const keepState = structuredClone(state), keepUndo = undoStack.slice(), keepView = view;
  try {
    for (const id of ids) {
      if (id === currentId) continue;
      const saved = loadCharacter(id);
      if (!saved) continue;
      try { load(saved); view = computeView(); rows.push(partyRow(id)); } catch { /* a character that can't be read is left out */ }
    }
  } finally {
    for (const k of Object.keys(state)) delete state[k];
    Object.assign(state, keepState);
    undoStack.length = 0;
    undoStack.push(...keepUndo);
    view = keepView;
    computeView();
  }
  return partyOrder(rows, currentId);
}
function popParty() {
  const sgn = n => signed(n).replace('-', '−');
  const rows = partyRows();
  openDetail('Party', `<p class="hint">Every character on this device (archived ones aside), the open one first. Tap a name to open
      that character.</p>
    <div class="party-wrap"><table class="party"><thead><tr><th>Character</th><th>HP</th><th>AC</th><th>Saves</th><th>Init</th><th>Perc.</th><th>CMD</th><th>Speed</th></tr></thead>
    <tbody>${rows.map(r => `<tr${r.id === currentId ? ' class="party-open"' : ''}>
      <td><button type="button" class="link" data-party-open="${esc(r.id)}"><b>${esc(r.name || 'No name')}</b></button>${r.who && r.who !== r.name ? `<small class="muted">${esc(r.who)}</small>` : ''}
        ${r.conditions.length ? `<small class="party-cond">${esc(r.conditions.join(', '))}</small>` : ''}</td>
      <td class="num party-hp${r.hp.state ? ` party-hp-${r.hp.state}` : ''}">${esc(r.hp.text)}</td>
      <td class="num"><b>${r.ac}</b><small class="muted">t ${r.touch} · ff ${r.flat}</small></td>
      <td class="num">${esc(r.saves)}</td><td class="num">${sgn(r.init)}</td><td class="num">${sgn(r.perception)}</td>
      <td class="num">${r.cmd}</td><td class="num">${r.speed ? `${r.speed} ft.` : '—'}</td></tr>`).join('')}</tbody></table></div>`);
  $('detail-body').querySelectorAll('[data-party-open]').forEach(b => b.addEventListener('click', () => {
    $('detail-dialog').close();
    if (b.dataset.partyOpen !== currentId) { save(); switchCharacter(b.dataset.partyOpen); }
  }));
}

// The roll history (roll-ui.js): the last 20 rolls on this device, newest first, each with who rolled it and when, its
// lines as the roll panel showed them, and Roll again.
function popRolls() {
  const rolls = rollHistory();
  openDetail('Roll history', rolls.length ? `<p class="hint">The last ${rolls.length === 1 ? 'roll' : `${rolls.length} rolls`} on this device, newest first.</p>
    ${rolls.map(r => `<div class="roll-hist"><div class="roll-hist-head"><b>${esc(r.title)}</b>
      <span class="muted">${r.who ? `${esc(r.who)} · ` : ''}${esc(rollWhen(r.at))}</span>${r.spec ? rollButton(r.spec, 'Roll again') : ''}</div>
      ${rollLinesHtml(r)}</div>`).join('')}
    <div class="line-controls"><button type="button" data-rolls-clear>Clear the history</button></div>`
    : '<p class="muted">No rolls yet. Tap any die to roll; the last 20 rolls are kept here.</p>');
  $('detail-body').querySelector('[data-rolls-clear]')?.addEventListener('click', () => { clearRolls(); popRolls(); });
}

// The turn cheat sheet: this character's moves, full attack, attacks of opportunity and action feats, then what each
// kind of action covers and the numbers that come up in a fight (turn-help.js).
function popTurnHelp() {
  const table = (title, items) => `<h4>${esc(title)}</h4><table class="skill-why turn-help"><tbody>${items.map(([k, v]) =>
    `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>`;
  openDetail('Turn help', table('Yours', yourTurn({ speed: view.speed, bab: view.stats.bab, dex: view.stats.mod.dex, feats: view.haveFeats }))
    + TURN_RULES.map(s => table(s.title, s.items)).join(''));
}

// Timers: every effect that's on with its rounds left, − and + to change them (an effect with no countdown can be given
// one), and Clear to stop counting it.
async function popTimers() {
  if (!data.spells) await loadSpells();
  const on = state.buffs.filter(x => x.on !== false && buffById.has(x.id));
  const set = (id, rounds) => {
    update({ buffs: state.buffs.map(x => (x.id !== id ? x : rounds === null ? (({ rounds: _, ...rest }) => rest)(x) : { ...x, rounds })) });
    popTimers();
  };
  openDetail('Effect timers', `<p class="hint">Rounds left on each effect. <b>Next round</b> counts them down; at 0 the effect switches off.
      A minute is 10 rounds; effects lasting an hour or more don't count down unless you give them rounds here.</p>
    ${on.length ? `<table class="skill-why timers"><tbody>${on.map(x => {
      const r = buffRounds(x, buffById.get(x.id), data.spells);
      return `<tr><td>${esc(buffById.get(x.id).name)}</td><td class="num"><button type="button" data-timer="${esc(x.id)}" data-d="-1" aria-label="One round fewer">−</button>
        <b>${Number.isInteger(r) ? `${r} round${r === 1 ? '' : 's'}` : 'no countdown'}</b>
        <button type="button" data-timer="${esc(x.id)}" data-d="1" aria-label="One round more">+</button>
        ${Number.isInteger(r) ? ` <button type="button" data-timer="${esc(x.id)}" data-d="clear">No countdown</button>` : ''}</td></tr>`;
    }).join('')}</tbody></table>` : '<p class="muted">No effects are on.</p>'}`);
  $('detail-body').querySelectorAll('[data-timer]').forEach(b => b.addEventListener('click', () => {
    const x = state.buffs.find(y => y.id === b.dataset.timer);
    if (!x) return;
    if (b.dataset.d === 'clear') { set(x.id, null); return; }
    const r = buffRounds(x, buffById.get(x.id), data.spells);
    set(x.id, Math.max(1, (Number.isInteger(r) ? r : 0) + Number(b.dataset.d)));
  }));
}

// Every condition in a popup, each a one-tap switch with what it does (its penalties count at once).
function popConditions() {
  const on = new Set(state.buffs.filter(x => x.on !== false).map(x => x.id));
  const what = c => [...c.bonuses(1).map(x => `${x.value > 0 ? '+' : '−'}${Math.abs(x.value)} ${new Map(TARGETS).get(x.target) || x.target}`),
    (c.flags || []).includes('noDexAc') ? 'no Dex bonus to AC' : '', (c.flags || []).includes('halfSpeed') ? 'half speed' : '', c.note || ''].filter(Boolean).join('; ');
  openDetail('Conditions', `<p class="hint">Tap a condition to switch it on or off; its penalties count on every number at once.</p>
    <div class="cond-pop">${ALL_CONDITIONS.map(id => buffById.get(id)).map(c => `<button type="button" class="cond-row${on.has(c.id) ? ' on' : ''}" data-cond-pop="${esc(c.id)}" aria-pressed="${on.has(c.id)}">
      <b>${on.has(c.id) ? '✓ ' : ''}${esc(c.name)}</b><small>${esc(what(c))}</small></button>`).join('')}</div>`);
  $('detail-body').querySelectorAll('[data-cond-pop]').forEach(b => b.addEventListener('click', () => { update({ buffs: toggleCondition(state.buffs, b.dataset.condPop) }); popConditions(); }));
}

function buildDetail(kind, arg) {
  if (kind === 'save') showSaveDetails(arg);
  else if (kind === 'ac') showAcDetails(null);
  else if (kind === 'cmb') showManeuverDetails();
  else if (kind === 'result') showResultDetails(arg);
  else if (kind === 'ability') showAbilityDetails(arg);
  else if (kind === 'skill') showSkillDetails(arg);
  else if (kind === 'init') {
    const b = initiativeBreakdown(view.stats, view.haveFeats, view.traits, activeBonuses(view.buffs, view.customAll).filter(x => x.target === 'init'));
    openDetail(`Initiative ${signed(b.total)}`, detailsTable(b.lines, b.total));
  } else if (kind === 'weapon') showAttackDetails(app, Number(arg));
  else if (kind === 'spell') { if (data.spells) popSpell(app, arg); else loadSpells().then(() => popSpell(app, arg)); }
  else if (kind === 'cast') popCastSpell(arg);
  else if (kind === 'consumable') { if (data.spells) popConsumable(arg); else loadSpells().then(() => popConsumable(arg)); }
  else if (kind === 'item') popSource(app, arg);
  else if (kind === 'armor') { const a = data.armorById?.get(arg); if (a) openDetail(a.name, armorDetails(a)); }
  else if (kind === 'gear') { const it = data.gearById?.get(arg); if (it) openDetail(it.name, gearDetails(it, false)); }
  else if (kind === 'defense') showDefenseWhy(app, arg);
  else if (kind === 'combatswitch') showCombatSwitch(app, arg);
  else if (kind === 'onnow') popOnNow(app);
  else if (kind === 'classattack') {
    // An attack from a class feature (sneak attack, bomb, kinetic blast, claws...): its numbers and rules text.
    const c = allClassAttacks(view.stats)[Number(arg)];
    if (!c) return;
    const text = c.text || classFeatureText(c.name);
    openDetail(c.name, `<p>${c.attack !== null ? `<b>${esc(signed(c.attack))}</b> to hit${c.count > 1 ? ` (${c.count} attacks)` : ''} · ` : ''}${c.dice ? `<b>${esc(c.dice)}</b>${c.attack === null ? ` ${c.word || 'extra damage'}` : ' damage'}` : `<b>${esc(c.dc || '')}</b>`}</p>
      ${c.note ? `<p class="hint">${esc(c.note)}</p>` : ''}${text ? paragraphs(text) : ''}`);
  } else if (kind === 'hero') {
    popHeroPoints();
  } else if (kind === 'classfeat') {
    // Channel energy, lay on hands, smite...: the class feature's rules text.
    const text = classFeatureText(arg);
    openDetail(arg, text ? shortThenFull(firstSentence(text), paragraphs(text)) : '<p class="hint">The class data has no description for this.</p>');
  }
  else if (kind === 'choice') {
    const [cid, i] = arg.split('|');
    const lv = view.counts.find(e => e.cls.id === cid)?.level || 0;
    choiceItems(cid, lv)[Number(i)]?.pop?.();
  } else if (kind === 'daily') {
    // A daily use: how many are left, how the total is worked out, and the rules text.
    const d = dailyUsesFor().find(x => x.key === arg);
    if (!d) return;
    const cls = view.classes.find(c => c.id === d.cls);
    const text = d.text || (cls && d.feature ? featureDescription(cls, d.feature) : '');
    openDetail(d.name, `<p><b>${usesLeft(d, state.daily)}</b> of ${d.max} ${esc(d.unit)} left today${d.note ? ` · ${esc(d.note)}` : ''}</p>
      ${d.how ? `<p class="hint">${esc(d.max)} ${esc(d.unit)} a day: ${esc(d.how)}.</p>` : ''}
      ${text ? shortThenFull(firstSentence(text), paragraphs(text)) : '<p class="hint">The class data has no description for this.</p>'}`,
      [{ label: 'Check off uses', run: () => popDailyUses(app, view, buildParts(), d.key) }]);
  } else if (kind === 'classgear') { const g = classGearNotes()[Number(arg)]; if (g) openDetail(g.name, `<p class="hint">${esc(g.note)}</p>${paragraphs(g.text || '')}`); }
  else if (kind === 'feat') popGrantedFeat(arg);
  else if (kind === 'chosenfeat') {
    const f = data.featsById.get(arg);
    if (f) openDetail(f.name, `${shortThenFull(featShort(f), featDetails(f, checkFeat(f, view.ctx)))}<h4>In the app</h4><p>${esc(featApplied(f.name, { level: view.level, skillFeats: SKILL_FEATS }) || 'Not counted in the numbers automatically: apply it in play.')}</p>`);
  } else if (kind === 'trait') {
    const t = data.traitsById?.get(arg);
    if (t) openDetail(t.name, `<p class="hint">${esc([t.category ? `${t.category} trait` : '', t.source].filter(Boolean).join(' · '))}</p>${shortThenFull(traitShort(t), paragraphs(t.text))}`);
  } else if (kind === 'racial') {
    const t = (view.race?.traits || data.races.find(r => r.id === state.race)?.traits || []).find(x => x.name === arg);
    if (t) openDetail(t.name, shortThenFull(firstSentence(t.text), paragraphs(t.text || '')));
  }
  else if (kind === 'feature') {
    const [cid, ...rest] = arg.split('|');
    const name = rest.join('|');
    const cls = view.classes.find(c => c.id === cid);
    const how = featureHandling(cid, name);
    openDetail(name, `<p class="hint">${esc(cls?.name || '')} · how the builder uses it: ${esc(HANDLING[how])}</p>${(text => (text ? shortThenFull(firstSentence(text), paragraphs(text)) : '<p class="hint">The class data has no description for this entry.</p>'))(featureDescription(cls, name))}`);
  }
}

// The spells the printed spell cards show: the ones chosen, the ones known for free (an oracle's mystery spells, a
// bloodline's...), and the ones prepared today (a cleric or wizard's slots), each once.
function printCardSpells() {
  if (!data.spells) return [];
  const byId = data.spellsById || new Map(data.spells.map(s => [s.id, s]));
  const out = state.spells.map(id => ({ spell: byId.get(id), why: '' }));
  for (const c of view.casting.casting) {
    // (The highest spell level the class casts now: an oracle knows the cure spells only up to that.)
    const table = spellsPerDay({ cls: c.cls, level: c.effectiveLevel, scores: view.stats.scores, extraSlot: extraSlotOn(c.cls.id), knownChange: knownChange(c.cls.id), diminished: diminished(c.cls.id) });
    const max = Math.max(0, ...(table?.rows || []).filter(r => r.canCast).map(r => r.spellLevel));
    for (const f of freeSpellsFor(app, view, c.cls, max).free) out.push({ spell: f.spell, why: f.why ? `free: ${f.why}` : 'free' });
    for (const slots of Object.values(state.prepared[c.cls.id] || {})) for (const x of slots) if (x.id) out.push({ spell: byId.get(x.id), why: 'prepared' });
  }
  return out.filter(e => e.spell);
}

function fillSheet() {
  const skills = [...$('skill-rows').querySelectorAll('tr[data-row-skill]')].map(tr => ({
    name: tr.dataset.rowSkill,
    ranks: Number(tr.querySelector('.value')?.textContent) || 0,
    // Just the number, not the Roll button's text.
    total: tr.querySelector('.total')?.firstChild?.textContent.trim() || '',
  }));
  // The Equipment tab's totals, as text (leaving out their Details buttons).
  const moneyRows = [...$('money-summary').querySelectorAll('dt')].map(dt => [dt.textContent,
    [...(dt.nextElementSibling?.childNodes || [])].filter(n => n.nodeName !== 'BUTTON').map(n => n.textContent).join('').trim()]);
  $('print-sheet').innerHTML = buildSheet({
    app, view, name: characterLabel(state), weapons: weaponSummaries(app, view), skills, moneyRows, extraSlotOn, domainLines, knownChange, diminished,
    cardSpells: printParts === 'sheet' ? [] : printCardSpells(), parts: printParts,
    // Class choices, one line per kind: "Rage powers: Animal Fury (2), Powerful Blow (4)".
    talentLines: (cid, lv) => [...pathLines(cid, lv), ...[...new Set(talentSlots(cid, lv).map(s => s.rule))].map(rule => {
      const picks = classChoiceSlots(cid, lv).slots.filter(s => s.rule === rule && !s.replacedBy && state.talents[s.id])
        .map(s => `${data.talentsById.get(state.talents[s.id])?.name || state.talents[s.id]} (${s.fromFeat ? 'feat' : s.classLevel})`);
      return picks.length ? `${pluralOf(rule)}: ${picks.join(', ')}` : '';
    }).filter(Boolean)],
    featLabel: slot => {
      const f = data.featsById.get(state.feats[slot.id]);
      if (!f) return null;
      const c = view.featChoices.find(x => x.slotId === slot.id);
      return c?.value ? `${f.name} (${choiceLabel(c)})` : f.name;
    },
  });
}

function groupedOptions(items, groups) {
  return groups.map(([cat, label]) => {
    const opts = items.filter(x => x.category === cat)
      .map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('');
    return opts ? `<optgroup label="${label}">${opts}</optgroup>` : '';
  }).join('');
}

// A finished character (a class, and nothing left to do on any tab but Spells) opens on the Character tab when it has no
// saved place. (Spells to choose don't count: they're known only once the spell list loads, and are often picked in play.)
const finished = () => state.classLevels.length > 0 && Object.keys(tabTodo).every(t => t === 'spells');
// What's next: shown while a choice is left; goes to its tab and scrolls to
// the card it's on, below the tab bar; the line under the tabs says what's left there.
function markNextTodo() {
  const n = nextToDo(tabTodo);
  const b = $('next-todo');
  b.hidden = !n;
  b.title = n ? `Next: ${n.why}` : '';
}
function goNextTodo() {
  const n = nextToDo(tabTodo);
  if (!n) return;
  showTab(n.tab);
  const card = n.card && $(n.card);
  const top = card && !card.hidden ? card.getBoundingClientRect().top + scrollY - document.querySelector('.tabs').offsetHeight - 12 : 0;
  scrollTo({ top: Math.max(0, top) });
}

// Colors: Auto (the device's light or dark), Light or Dark, kept on this device (index.html sets it before drawing).
const THEME_KEY = 'pf1e-builder-theme';
const THEMES = { auto: '◐ Auto', light: '☀ Light', dark: '☾ Dark' };
// Text size (text-size.js): A− and A+ step it; the page's base size sets every text size at once. The buttons say the
// size now and gray out at the ends.
function showTextSize(size) {
  document.documentElement.style.fontSize = size === 1 ? '' : `${size * 100}%`;
  if (size >= 1.3) document.documentElement.dataset.text = 'big'; else delete document.documentElement.dataset.text;
  $('text-smaller').disabled = size === TEXT_SIZES[0];
  $('text-bigger').disabled = size === TEXT_SIZES.at(-1);
  for (const id of ['text-smaller', 'text-bigger']) $(id).title = `Text size ${Math.round(size * 100)}%`;
  requestAnimationFrame(() => fitLines());
}
function textSizeNow() {
  try { return tidyTextSize(localStorage.getItem(TEXT_KEY)); } catch { return 1; }
}
function stepText(dir) {
  const size = stepTextSize(textSizeNow(), dir);
  try { if (size === 1) localStorage.removeItem(TEXT_KEY); else localStorage.setItem(TEXT_KEY, String(size)); } catch { /* blocked */ }
  showTextSize(size);
  // The Character tab fits its cards to the room they have: fit them again at the new size.
  if (tab === 'build' && view) drawBuild();
}

function showTheme() {
  let t = 'auto';
  try { t = localStorage.getItem(THEME_KEY) || 'auto'; } catch { /* blocked */ }
  if (!THEMES[t]) t = 'auto';
  if (t === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = t;
  const b = $('theme-toggle');
  b.textContent = THEMES[t];
  b.title = `Colors: ${t === 'auto' ? 'Auto follows the device' : t}. Tap for ${{ auto: 'Light', light: 'Dark', dark: 'Auto' }[t]}.`;
  return t;
}
function nextTheme() {
  const t = { auto: 'light', light: 'dark', dark: 'auto' }[showTheme()];
  try { if (t === 'auto') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, t); } catch { /* blocked */ }
  showTheme();
}

// Tabs. The open tab is in the address (#feats), so reloading or the back button keeps it.
// `how`: 'jump' (Go to Feats..., What's next, a search result, Guide: offers Back), 'tab' (the tab bar: drops Back) or
// 'plain' (swiping, the address, reopening: leaves Back as it is).
// The open tab's button slid into view in the sliding tab bar (without moving the page).
function showTabButton(name) {
  const row = document.querySelector('.tabs-row');
  const b = row?.querySelector(`[data-tab="${name}"]`);
  if (!b || !b.offsetParent) return;
  const left = b.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft, right = left + b.offsetWidth;
  if (left < row.scrollLeft) row.scrollLeft = left - 8;
  else if (right > row.scrollLeft + row.clientWidth) row.scrollLeft = right - row.clientWidth + 8;
}
function showTab(name, how = 'jump') {
  if (!TABS.includes(name)) name = 'character';
  const from = { tab, y: scrollY };
  tab = name;
  if (how === 'jump' && from.tab && from.tab !== name && TABS.includes(from.tab)) backTo = from;
  else if (how === 'tab') backTo = null;
  markBack();
  for (const t of TABS) $(`tab-${t}`).hidden = t !== name;
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
  if (location.hash.slice(1) !== name) history.replaceState(null, '', `#${name}`);
  showTabTodo();
  if (name === 'spells') renderSpellList(app, view);
  if (name === 'magic-items') renderItemsTab(app);
  if (name === 'craft') { renderCrafting(app, 'craft'); renderMundaneCraft(app); }
  if (name === 'equipment') renderEquipmentTab(app);
  if (name === 'weapons') renderWeaponsTab(app);
  if (name === 'build') drawBuild();
  requestAnimationFrame(() => { fitLines(); markJump(); showTabButton(name); });
  rememberPlace();
}

// On this tab: the open tab's cards, by their headings (the Character tab's cards, the Guide's sections), in page order
// (on the Character tab that's the order of use: the left column, then the right). The button shows with three or more.
let jumpList = [];
function jumpTargets() {
  const p = $(`tab-${tab}`);
  if (!p || p.hidden) return [];
  const sel = tab === 'build' ? '.b-card > h3' : tab === 'guide' ? 'details > summary' : '.card > h2, .card > summary > h2';
  return [...p.querySelectorAll(sel)].filter(h => h.getClientRects().length).map(h => {
    const c = h.cloneNode(true);
    c.querySelectorAll('button, .sr-only').forEach(x => x.remove());
    return { el: h, text: c.textContent.replace(/\s+/g, ' ').trim() };
  }).filter(t => t.text);
}
function markJump() {
  const d = $('tab-jump');
  const show = jumpTargets().length >= 3;
  d.hidden = !show;
  if (!show) d.open = false;
}
function fillJump() {
  jumpList = jumpTargets();
  $('tab-jump-list').innerHTML = jumpList.map((t, i) => {
    const [name, ...more] = t.text.split(/(?<=\S) (?=\d|\()/);
    return `<button type="button" role="menuitem" data-jump="${i}">${esc(name)}${more.length ? ` <small>${esc(more.join(' '))}</small>` : ''}</button>`;
  }).join('');
}
function jumpTo(i) {
  const t = jumpList[i];
  $('tab-jump').open = false;
  if (!t || !t.el.isConnected) return;
  const sec = tab === 'guide' ? t.el.parentElement : null;
  if (sec) sec.open = true;
  const card = sec || t.el.closest('.card, .b-card') || t.el;
  const top = card.getBoundingClientRect().top + scrollY - document.querySelector('.tabs').offsetHeight - 12;
  scrollTo({ top: Math.max(0, top) });
  card.classList.remove('jump-flash');
  void card.offsetWidth;
  card.classList.add('jump-flash');
}

// Back after a jump: Go to Feats, What's next, a search result or the Guide button remember the tab and
// scroll spot they left, and a Back button at the bottom right returns there. Choosing a tab in the tab bar, opening
// another character or arriving back there by other means drops it.
let backTo = null;
function markBack() {
  const b = $('back-btn');
  if (!b) return;
  if (backTo && backTo.tab === tab) backTo = null;
  b.hidden = !backTo;
  if (!backTo) return;
  const name = backTo.tab === 'guide' ? 'Guide'
    : document.querySelector(`.tabs [data-tab="${backTo.tab}"]`)?.textContent.trim() || backTo.tab;
  b.textContent = `← Back to ${name}`;
  b.title = `Go back to the ${name} tab, where you were before`;
}
function goBack() {
  const b = backTo;
  if (!b) return;
  backTo = null;
  showTab(b.tab, 'plain');
  requestAnimationFrame(() => scrollTo({ top: b.y }));
}

// Swipe between tabs (swipe.js): one finger, a quick sideways stroke. Not when it starts in a box you type in, a
// popup, the tab bar, or something that scrolls sideways itself (a wide table), nor while text is being selected.
// The new tab slides in a little from the side it came from.
function scrollsSideways(el) {
  for (; el && el !== document.body; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
  }
  return false;
}
function watchSwipes() {
  let start = null;
  document.addEventListener('touchstart', e => {
    const t = e.touches[0];
    start = e.touches.length === 1 && !e.target.closest?.('input, textarea, select, [contenteditable], dialog, .tabs, .slide-row, .no-swipe')
      && !scrollsSideways(e.target) ? { x: t.clientX, y: t.clientY, at: e.timeStamp } : null;
  }, { passive: true });
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) start = null; }, { passive: true });
  document.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (!start || e.touches.length) return;
    const t = e.changedTouches[0];
    const dir = swipeDir({ dx: t.clientX - start.x, dy: t.clientY - start.y, ms: e.timeStamp - start.at });
    start = null;
    if (!dir || String(getSelection()) || document.querySelector('dialog[open]')) return;
    const order = [...document.querySelectorAll('.tabs [data-tab]')].filter(b => !b.hidden && b.offsetParent).map(b => b.dataset.tab);
    const to = tabBeside(order, tab, dir);
    if (!to) return;
    showTab(to, 'plain');
    const panel = $(`tab-${to}`);
    panel.classList.remove('swipe-in-next', 'swipe-in-back');
    void panel.offsetWidth;
    panel.classList.add(dir > 0 ? 'swipe-in-next' : 'swipe-in-back');
    panel.addEventListener('animationend', () => panel.classList.remove('swipe-in-next', 'swipe-in-back'), { once: true });
  }, { passive: true });
}

// Press-and-hold help (hold-help.js): on a touch screen, holding a finger on something with a tooltip (or a button
// whose spoken label says more than its picture) shows that explanation in a bubble beside it, and lifting the finger
// then doesn't press the button. The bubble goes at the next touch, when the page scrolls, or after a few seconds.
// A mouse keeps its own tooltips.
function watchHolds() {
  let timer = 0, start = null, tip = null, swallowUntil = 0, hideTimer = 0;
  const hide = () => { tip?.remove(); tip = null; clearTimeout(hideTimer); };
  const cancel = () => { clearTimeout(timer); timer = 0; start = null; };
  const showTip = (el, text) => {
    hide();
    tip = document.createElement('div');
    tip.className = 'hold-tip';
    tip.setAttribute('role', 'tooltip');
    tip.textContent = text;
    // A popup sits above the page, so a bubble for something in it goes inside it.
    (el.closest('dialog[open]') || document.body).append(tip);
    const p = tipPlace(el.getBoundingClientRect(), { width: tip.offsetWidth, height: tip.offsetHeight }, { width: innerWidth, height: innerHeight });
    tip.style.left = `${p.left}px`;
    tip.style.top = `${p.top}px`;
    hideTimer = setTimeout(hide, 6000);
  };
  document.addEventListener('pointerdown', e => {
    hide();
    cancel();
    if (e.pointerType === 'mouse' || !e.isPrimary) return;
    const el = e.target.closest?.('[title], button[aria-label], a[aria-label], [role="tab"][aria-label]');
    if (!el || el.matches('input, textarea, select') || el.closest('[contenteditable]')) return;
    const text = holdText({ title: el.getAttribute('title'), ariaLabel: el.getAttribute('aria-label'), text: el.textContent });
    if (!text) return;
    start = { x: e.clientX, y: e.clientY };
    timer = setTimeout(() => { timer = 0; showTip(el, text); }, HOLD_MS);
  });
  document.addEventListener('pointermove', e => {
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > HOLD_SLOP) cancel();
  });
  document.addEventListener('pointerup', () => { if (tip && start) swallowUntil = Date.now() + 700; cancel(); });
  document.addEventListener('pointercancel', cancel);
  // The tap that ends a hold isn't a press.
  document.addEventListener('click', e => {
    if (Date.now() < swallowUntil) { e.preventDefault(); e.stopPropagation(); swallowUntil = 0; }
  }, true);
  document.addEventListener('contextmenu', e => { if (tip || timer) e.preventDefault(); });
  addEventListener('scroll', () => { cancel(); hide(); }, { passive: true, capture: true });
}

function buildControls() {
  $('race').innerHTML = groupedOptions(data.races, RACE_GROUPS);
  $('budget').innerHTML = BUDGETS.map(b => `<option value="${b.points}">${b.label}</option>`).join('');

  $('flexible').innerHTML = ABILITIES.map(a => `<option value="${a}">${ABILITY_NAMES[a]}</option>`).join('');
  $('flexible2').innerHTML = $('flexible').innerHTML;

  const abilityOptions = '<option value="">— choose —</option>' +
    ABILITIES.map(a => `<option value="${a}">${ABILITY_NAMES[a]}</option>`).join('');
  $('increase-rows').innerHTML = INCREASE_LEVELS.map((lv, i) => `
    <label class="row" id="increase-row-${i}">Level ${lv}: +1 to
      <select data-increase="${i}">${abilityOptions}</select>
    </label>`).join('');

  $('ability-rows').innerHTML = ABILITIES.map(a => `
    <tr>
      <td>${ABILITY_NAMES[a]}</td>
      <td><span class="base">
        <button type="button" data-ability="${a}" data-step="-1" aria-label="Lower ${ABILITY_NAMES[a]}">−</button>
        <span class="value" id="base-${a}"></span>
        <input type="number" class="base-input" id="base-input-${a}" inputmode="numeric" min="3" max="25" aria-label="${ABILITY_NAMES[a]} score" hidden>
        <button type="button" data-ability="${a}" data-step="1" aria-label="Raise ${ABILITY_NAMES[a]}">+</button>
      </span></td>
      <td id="race-${a}"></td>
      <td id="inc-${a}"></td>
      <td class="score" id="score-${a}"></td>
      <td id="mod-${a}"></td>
      <td><button type="button" class="skill-details q-details" data-ability-details="${a}" aria-label="${ABILITY_NAMES[a]} in a popup" title="Details">?</button></td>
    </tr>`).join('');

  // A saved id that no longer exists in the data falls back to the first option.
  $('race').value = state.race;
  if (!$('race').value) $('race').selectedIndex = 0;
  state.race = $('race').value;

  document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab, 'tab')));
  $('back-btn').addEventListener('click', goBack);
  $('next-todo').addEventListener('click', goNextTodo);
  $('undo-btn').addEventListener('click', undo);
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !e.target.closest?.('input, textarea, select, [contenteditable]')) {
      e.preventDefault();
      undo();
    }
  });
  $('theme-toggle').addEventListener('click', nextTheme);
  $('text-smaller').addEventListener('click', () => stepText(-1));
  $('text-bigger').addEventListener('click', () => stepText(1));
  showTextSize(textSizeNow());
  showTheme();
  window.addEventListener('hashchange', () => showTab(location.hash.slice(1), 'plain'));
  watchSwipes();
  watchHolds();

  // A new race drops the old one's alternate traits (favored class options that don't exist fall back to +1 HP).
  $('race').addEventListener('change', e => update({ race: e.target.value, alternates: [] }));
  // Alignment and deity (renderFaith).
  $('faith').addEventListener('change', e => {
    const k = e.target.dataset.faith;
    if (k === 'alignment') update({ alignment: e.target.value });
    else if (k === 'deity') update({ deity: e.target.value });
  });
  $('faith').addEventListener('click', e => {
    const fix = e.target.closest('[data-faith-fix]');
    if (fix) { update({ alignment: fix.dataset.faithFix }); return; }
    const b = e.target.closest('[data-deity-pop]');
    if (b) popDeity(b.dataset.deityPop);
  });
  // Alternate racial traits: a check box each.
  // Details on an alternate racial trait: what it gives and what it takes away, with Take / Remove.
  $('race-alternates').addEventListener('click', e => {
    const pop = e.target.closest('[data-alt-pop]');
    if (!pop) return;
    e.preventDefault();  // inside the checkbox's label: don't check it
    const race = data.races.find(r => r.id === state.race);
    const a = (race.alternate_traits || []).find(x => x.name === pop.dataset.altPop);
    if (!a) return;
    const taken = state.alternates.includes(a.name);
    const conflict = taken ? '' : alternateConflict(race, a, state.alternates);
    const replaced = replacedTraits(race, a);
    const lost = replaced.map(n => (race.traits || []).find(t => t.name === n)).filter(Boolean);
    openDetail(`${a.name} (${race.name})`, `${paragraphs(a.text)}
      <h3>It replaces</h3>${lost.length ? `<ul class="plain-list arch-pop-features">${lost.map(t => `<li><b>${esc(t.name)}</b>${paragraphs(t.text)}</li>`).join('')}</ul>`
        : replaced.length ? `<p>${esc(replaced.join(', '))}</p>` : '<p class="hint">The text doesn\u2019t name a standard trait the app can match; read it to see what it replaces.</p>'}
      ${conflict ? `<p class="warning">Not available: ${esc(conflict)}.</p>` : taken ? '<p class="hint">You have taken it.</p>' : ''}
      <p class="hint">The app swaps it in everywhere: skills, AC, speed, bonus feats and ability score changes it can read from the text.</p>`,
      taken ? [{ label: 'Remove it', run: () => update({ alternates: state.alternates.filter(n => n !== a.name) }) }]
        : conflict ? [] : [{ label: `Take ${a.name}`, primary: true, run: () => update({ alternates: [...state.alternates, a.name] }) }]);
  });
  $('race-languages').addEventListener('click', e => { if (e.target.closest('[data-race-langs]')) popLanguages(); });
  $('race-feats').addEventListener('change', e => {
    const trait = e.target.dataset.raceFeat;
    if (trait === undefined) return;
    const raceFeats = { ...state.raceFeats };
    if (e.target.value) raceFeats[trait] = e.target.value;
    else delete raceFeats[trait];
    update({ raceFeats });
  });
  $('race-alternates').addEventListener('change', e => {
    const name = e.target.dataset.alternate;
    if (name === undefined) return;
    update({ alternates: e.target.checked ? [...state.alternates, name] : state.alternates.filter(n => n !== name) });
  });
  // Hit point tracker: Damage and Heal ask for the amount (hpAsk); Full resets.
  // Extra hit points' controls, in the HP popup (it's drawn into the shared details dialog).
  $('detail-body').addEventListener('click', e => {
    const box = e.target.closest('.xtra-hp');
    if (!box) return;
    const row = e.target.closest('[data-temp-source]');
    const id = row?.dataset.tempSource;
    const src = TEMP_HP_SOURCES.find(s => s.id === id);
    if (e.target.closest('[data-temp-add]') && src) {
      // Add asks for the amount: a fixed one (divine power, greater heroism) filled in, dice (aid, false life) with Roll.
      const cl = Number(row.querySelector('[data-temp-cl]')?.value) || view.level;
      const formula = src.formula ? String(src.formula(cl, view.level)) : null;
      const dice = !!formula && /d/.test(formula);
      const name = id === 'custom' ? (row.querySelector('[data-temp-name]').value.trim() || 'Other') : src.name;
      askAmount({ title: `${name}: temporary hit points`, label: 'Temporary hit points', ok: 'Add',
        value: formula && !dice ? formula : '', roll: dice ? () => rollDamage(formula).total : null,
        hint: dice ? `${formula}: Roll, or type what you rolled.` : '' }).then(n => {
        if (!n) return;
        update({ tempHp: addTempHp(state.tempHp, { id: id === 'custom' ? `custom-${name.toLowerCase()}` : id, name, amount: n }) });
        showExtraHp();
      });
    } else if (e.target.closest('[data-temp-remove]')) {
      update({ tempHp: state.tempHp.filter(t => t.id !== e.target.closest('[data-temp-remove]').dataset.tempRemove) });
      showExtraHp();
    } else if (e.target.closest('[data-temp-clear]')) {
      update({ tempHp: [] });
      showExtraHp();
    }
  });
  $('detail-body').addEventListener('change', e => {
    if (!e.target.closest('.xtra-hp')) return;
    if (e.target.matches('[data-spirit-on]') || e.target.matches('[data-spirit-level]')) {
      const box = e.target.closest('.xtra-hp');
      const on = box.querySelector('[data-spirit-on]').checked;
      const lv = Math.min(20, Math.max(1, Math.floor(Number(box.querySelector('[data-spirit-level]').value)) || 1));
      update({ spiritBoost: on ? lv : 0 });
    }
  });
  // Details popup for a Spells per day row.
  $('spells-tables').addEventListener('click', e => {
    const b = e.target.closest('[data-spellday]');
    const d = b && spellDayWhy.get(b.dataset.spellday);
    if (!d) return;
    if (d.html) { openDetail(d.title, d.html); return; }
    openDetail(d.title, `<table class="skill-why"><tbody>${d.rows.map(r => `<tr><td>${esc(r.label)}</td><td class="num">${esc(r.text)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td><b>Per day</b></td><td class="num"><b>${esc(d.total)}</b></td></tr></tfoot></table>
      <p class="hint">Ability scores here include active effects (an owl's wisdom, for example).</p>`);
  });
  // Hero points: +/− for GM awards and corrections, a button for each way to spend one, and the antihero choice.
  $('hero-points').addEventListener('click', heroClick);
  $('hero-points').addEventListener('change', e => {
    if (e.target.id === 'antihero') update({ antihero: e.target.checked });
  });
  initDetails();
  $('house-rules').addEventListener('click', e => {
    const key = e.target.closest('[data-house-rule]')?.dataset.houseRule;
    if (key) update({ houseRules: { ...state.houseRules, [key]: !state.houseRules[key] } });
  });
  $('third-party-books').addEventListener('click', e => {
    const id = e.target.closest('[data-book]')?.dataset.book;
    if (id) update({ books: { ...state.books, [id]: !state.books[id] } });
  });
  initTermPopover($('race-info'), () => raceItems);
  initTermPopover($('class-info'), () => classItems);
  initTermPopover($('level-rows'), () => classItems);
  initTermPopover($('class-also'), () => alsoItems);
  initTraits(app);
  initEffects(app);
  initCompanion(app);
  initEidolon(app);
  initBuild();
  // Flaws (house rule): typing in a name or effect saves it when the box loses focus.
  // Drawback: Choose a drawback / Change opens the list; Remove takes it off; ? shows it.
  $('drawback-row').addEventListener('click', e => {
    if (e.target.closest('[data-drawback-choose]')) { popDrawbackPicker(); return; }
    if (e.target.closest('[data-drawback-remove]')) { update({ drawback: '' }); return; }
    const b = e.target.closest('[data-drawback-pop]');
    if (b) popDrawback(b.dataset.drawbackPop);
  });
  // Flaws: Choose a flaw / Change opens the list for that slot; Remove empties it; ? shows the flaw.
  $('flaw-rows').addEventListener('click', e => {
    const c = e.target.closest('[data-flaw-choose]');
    if (c) { popFlawPicker(Number(c.dataset.flawChoose)); return; }
    const r = e.target.closest('[data-flaw-remove]');
    if (r) {
      update({ flaws: [0, 1].map(j => (j === Number(r.dataset.flawRemove) ? { id: '', name: '', effect: '' } : { id: '', name: '', effect: '', ...(state.flaws[j] || {}) })) });
      return;
    }
    const b = e.target.closest('[data-flaw-pop]');
    if (b) popFlaw(b.dataset.flawPop, b.dataset.slot === undefined ? -1 : Number(b.dataset.slot));
  });
  // A flaw's ability choice, or a typed-in flaw's name and penalty (saved when the box loses focus).
  $('flaw-rows').addEventListener('change', e => {
    const i = Number(e.target.dataset.flaw);
    const field = e.target.dataset.flawField;
    if (!field) return;
    const flaws = [0, 1].map(j => ({ id: '', name: '', effect: '', ...(state.flaws[j] || {}) }));
    if (field === 'choice') flaws[i].choice = e.target.value;
    else flaws[i][field] = e.target.value.slice(0, field === 'name' ? 60 : 200);
    update({ flaws });
  });
  // Classes: a class for each level
  $('class-levels').addEventListener('change', e => {
    const f = e.target.dataset.favoredIndex;
    if (f !== undefined) {
      const picks = state.classLevels.map((_, j) => state.favoredPicks[j] || 'hp');
      picks[Number(f)] = e.target.value;
      update({ favoredPicks: picks });
      return;
    }
    // Changing a class line changes every level of that class (it joins the other class's line if there is one).
    const from = e.target.dataset.classChange;
    if (from === undefined || !e.target.value) return;
    update({ classLevels: state.classLevels.map(id => (id === from ? e.target.value : id)) });
  });
  // Details on a class line or a class's section (inside its heading, so it doesn't open or close it).
  for (const box of ['class-levels', 'class-info']) {
    $(box).addEventListener('click', e => {
      const b = e.target.closest('[data-class-pop]');
      if (!b) return;
      e.preventDefault();
      popClass(b.dataset.classPop);
    });
  }
  $('add-level-details').addEventListener('click', () => popClass($('add-level-class').value || state.classLevels.at(-1)));
  $('favored-details').addEventListener('click', () => popFavored());
  $('class-levels').addEventListener('click', e => {
    const more = e.target.closest('[data-class-more]');
    if (more && state.classLevels.length < 20) update({ classLevels: [...state.classLevels, more.dataset.classMore] });
    const less = e.target.closest('[data-class-less]');
    if (less && state.classLevels.length > 0) {
      // That class's highest level goes (with its favored class choice); later levels move down one.
      const i = state.classLevels.lastIndexOf(less.dataset.classLess);
      if (i === 0 && state.classLevels[1] && data.classes.find(c => c.id === state.classLevels[1])?.category === 'prestige') return;
      update({ classLevels: state.classLevels.filter((_, j) => j !== i), favoredPicks: state.favoredPicks.filter((_, j) => j !== i) });
    }
  });
  $('add-level').addEventListener('click', () => {
    const id = $('add-level-class').value;
    if (id && state.classLevels.length < 20) update({ classLevels: [...state.classLevels, id] });
  });
  // Your levels: Remove takes out that level (later ones move down one); a prestige class can't become the 1st level.
  $('level-rows').addEventListener('click', e => {
    const pop = e.target.closest('[data-level-pop]');
    if (pop) { popClass(pop.dataset.levelPop); return; }
    const rm = e.target.closest('[data-level-remove]');
    if (!rm) return;
    const i = Number(rm.dataset.levelRemove);
    if (i === 0 && data.classes.find(c => c.id === state.classLevels[1])?.category === 'prestige') return;
    update({ classLevels: state.classLevels.filter((_, j) => j !== i), favoredPicks: state.favoredPicks.filter((_, j) => j !== i) });
  });
  // Remove all: no classes at all. Choices tied to the old classes (archetypes, class choices) stay saved but don't count
  // unless that class is taken again.
  $('remove-all-levels').addEventListener('click', () => {
    const n = state.classLevels.length;
    if (!n || !confirm(`Remove all ${n} level${n === 1 ? '' : 's'}?`)) return;
    update({ classLevels: [], favoredPicks: [], favoredClass: '' });
  });
  $('favored-class').addEventListener('change', e => update({ favoredClass: e.target.value }));
  // Domains and the druid's Nature Bond (in a class's block).
  $('class-info').addEventListener('change', e => {
    if (e.target.matches('[data-nature-bond]')) update({ natureBond: e.target.value });
    const cid = e.target.dataset.domainAdd;
    if (cid && e.target.value) update({ domains: { ...state.domains, [cid]: [...(state.domains[cid] || []), e.target.value] } });
  });
  // Class choices (rage powers, talents, hexes...): choose, change, details; the oracle's mystery.
  $('class-info').addEventListener('click', e => {
    const ch = e.target.closest('[data-talent-choose]');
    if (ch) openTalentPicker(ch.dataset.talentChoose);
    const tp = e.target.closest('[data-talent-pop]');
    if (tp) popTalent(tp.dataset.talentPop, tp.dataset.slot);
    const cp = e.target.closest('[data-choice-pop]');
    if (cp) popChoice(cp.dataset.choicePop, cp.dataset.slot);
    const tb = e.target.closest('[data-talent-browse]');
    if (tb) popTalent(tb.dataset.talentBrowse, state.talents[tb.dataset.slot] === tb.dataset.talentBrowse ? tb.dataset.slot : null,
                      state.talents[tb.dataset.slot] === tb.dataset.talentBrowse ? null : { slotId: tb.dataset.slot, why: tb.dataset.why, browse: true });
    const mp = e.target.closest('[data-mystery-pop]');
    if (mp) popMystery(mp.dataset.mysteryPop);
    const pp = e.target.closest('[data-path-pop]');
    if (pp) popPath(pp.dataset.pathPop, pp.dataset.pathKey);
  });
  $('class-info').addEventListener('change', e => {
    if (e.target.matches('[data-mystery]')) update({ mystery: e.target.value });
    if (e.target.matches('[data-path]')) {
      const x = { ...state.paths, [e.target.dataset.path]: e.target.value };
      if (!e.target.value) delete x[e.target.dataset.path];
      // A new school starts its opposition schools afresh.
      if (e.target.dataset.path.endsWith('|school')) delete x[e.target.dataset.path.replace('|school', '|opposition')];
      update({ paths: x });
    }
    if (e.target.matches('[data-cross-power]')) {
      const key = `${e.target.dataset.crossPower}|crosspower`;
      const picks = { ...(state.paths[key] || {}) };
      if (e.target.value) picks[e.target.dataset.level] = e.target.value;
      else delete picks[e.target.dataset.level];
      update({ paths: { ...state.paths, [key]: picks } });
    }
    if (e.target.matches('[data-opposition]')) {
      const key = `${e.target.dataset.opposition}|opposition`;
      const opp = [...(state.paths[key] || [])];
      opp[Number(e.target.dataset.index)] = e.target.value;
      update({ paths: { ...state.paths, [key]: opp.filter(Boolean) } });
    }
  });
  // The class option picker lives in the details window.
  $('detail-body').addEventListener('input', e => {
    const box = e.target.closest('.talent-picker');
    if (box && e.target.matches('.talent-search')) {
      const pos = e.target.selectionStart;
      openTalentPicker(box.dataset.slot, e.target.value);
      const again = document.querySelector('#detail-body .talent-search');
      if (again) again.setSelectionRange(pos, pos);
    }
  });
  $('detail-body').addEventListener('click', e => {
    // Details on a picker row: the option on its own, with Choose and Back to the list (keeping the search).
    const det = e.target.closest('[data-talent-detail], [data-choice-detail]');
    const from = det?.closest('.talent-picker');
    if (from) {
      const back = { slotId: from.dataset.slot, search: from.querySelector('.talent-search')?.value || '' };
      if (det.dataset.talentDetail) popTalent(det.dataset.talentDetail, null, { ...back, why: det.dataset.why });
      else popChoice(det.dataset.choiceDetail, null, back);
      return;
    }
    const take = e.target.closest('[data-talent-take]');
    const box = take?.closest('.talent-picker');
    if (!box) return;
    update({ talents: { ...state.talents, [box.dataset.slot]: take.dataset.talentTake } });
    $('detail-dialog').close();
  });
  // Archetype Details (taken ones and the browse list).
  $('class-info').addEventListener('click', e => {
    const pop = e.target.closest('[data-arch-pop]');
    if (pop) popArchetype(pop.dataset.archPop, pop.dataset.cls);
    const dpop = e.target.closest('[data-domain-pop]');
    if (dpop) popDomain(dpop.dataset.domainPop, dpop.dataset.cls);
  });
  $('class-info').addEventListener('click', e => {
    const btn = e.target.closest('[data-domain-remove]');
    if (!btn) return;
    const cid = btn.dataset.cls;
    update({ domains: { ...state.domains, [cid]: (state.domains[cid] || []).filter(id => id !== btn.dataset.domainRemove) } });
  });
  // Deity: chosen in a cleric's, warpriest's or inquisitor's block; Details shows its domains and favored weapon.
  $('class-info').addEventListener('change', e => {
    if (e.target.matches('[data-deity]')) update({ deity: e.target.value });
    // A warpriest's blessings.
    if (e.target.matches('[data-blessing-add]') && e.target.value) update({ blessings: [...state.blessings, e.target.value].slice(0, 2) });
  });
  $('class-info').addEventListener('click', e => {
    const rm = e.target.closest('[data-blessing-remove]');
    if (rm) { update({ blessings: state.blessings.filter(id => id !== rm.dataset.blessingRemove) }); return; }
    const pop = e.target.closest('[data-blessing-pop]');
    if (pop) popBlessing(pop.dataset.blessingPop);
  });
  $('class-info').addEventListener('click', e => {
    const b = e.target.closest('[data-deity-pop]');
    if (b) popDeity(b.dataset.deityPop);
  });
  // Archetypes: add from the list in a class's block, or remove one taken.
  $('class-info').addEventListener('change', e => {
    const cid = e.target.dataset.archetypeAdd;
    if (cid && e.target.value) update({ archetypes: { ...state.archetypes, [cid]: [...(state.archetypes[cid] || []), e.target.value] } });
    // An archetype's weapon choice (kensai, black blade, battered gun...). A weapon a class feature makes is added to
    // your weapons, free (syncClassWeapons).
    const choice = e.target.dataset.archChoice;
    if (choice) {
      const archChoices = { ...state.archChoices, [choice]: e.target.value };
      if (!e.target.value) delete archChoices[choice];
      update({ archChoices });
    }
  });
  $('class-info').addEventListener('click', e => {
    const btn = e.target.closest('[data-archetype-remove]');
    if (!btn) return;
    const cid = btn.dataset.cls;
    update({ archetypes: { ...state.archetypes, [cid]: (state.archetypes[cid] || []).filter(id => id !== btn.dataset.archetypeRemove) } });
  });
  // "Every level": the same favored class bonus at every level.
  $('favored-summary').addEventListener('click', e => {
    const all = e.target.closest('[data-favored-all]')?.dataset.favoredAll;
    if (all) update({ favoredPicks: state.classLevels.map(() => all) });
  });
  $('caster-choices').addEventListener('change', e => {
    const key = e.target.dataset.advance;
    if (key) update({ casterChoices: { ...state.casterChoices, [key]: e.target.value } });
  });
  $('spells-tables').addEventListener('change', e => {
    const id = e.target.dataset.extraSlot;
    if (id) update({ extraSlots: { ...state.extraSlots, [id]: e.target.checked } });
  });
  $('increase-rows').addEventListener('change', e => {
    const i = Number(e.target.dataset.increase);
    update({ increases: state.increases.map((a, j) => (j === i ? e.target.value : a)) });
  });
  $('budget').addEventListener('change', e => {
    const budget = e.target.value === 'custom' ? 'custom' : Number(e.target.value);
    // Back to a point buy: scores entered by hand outside 7-18 come into range.
    const [lo, hi] = scoreRange(budget);
    update({ budget, base: Object.fromEntries(ABILITIES.map(a => [a, Math.min(hi, Math.max(lo, state.base[a]))])) });
  });
  $('flexible').addEventListener('change', e => update({ flexible: e.target.value }));
  $('flexible2').addEventListener('change', e => update({ flexible2: e.target.value }));
  // Custom: a box to type each base score in (rolled or given scores).
  $('ability-rows').addEventListener('change', e => {
    const box = e.target.closest('.base-input');
    if (!box) return;
    const a = box.id.replace('base-input-', '');
    const [lo, hi] = scoreRange(state.budget);
    const n = Math.round(Number(box.value));
    if (box.value !== '' && Number.isFinite(n)) update({ base: { ...state.base, [a]: Math.min(hi, Math.max(lo, n)) } });
    else box.value = state.base[a];
  });
  $('ability-rows').addEventListener('click', e => {
    const why = e.target.closest('[data-ability-details]');
    if (why) { showAbilityDetails(why.dataset.abilityDetails); return; }
    const btn = e.target.closest('button[data-ability]');
    if (!btn) return;
    const a = btn.dataset.ability;
    const next = state.base[a] + Number(btn.dataset.step);
    const [lo, hi] = scoreRange(state.budget);
    if (next >= lo && next <= hi) update({ base: { ...state.base, [a]: next } });
  });

  // Skills
  $('skill-count-details').addEventListener('click', () => showRankDetails());
  $('skill-rows').addEventListener('click', e => {
    const why = e.target.closest('[data-skill-details]');
    if (why) { showSkillDetails(why.dataset.skillDetails); return; }
    const step = e.target.closest('[data-skill-step]');
    if (step) {
      const name = step.dataset.skill;
      const next = (state.skills[name] || 0) + Number(step.dataset.skillStep);
      if (next < 0 || next > state.level) return;
      const { [name]: _, ...rest } = state.skills;
      update({ skills: next ? { ...rest, [name]: next } : rest });
    }
    const open = e.target.closest('[data-open-specialty]');
    if (open) openSpecialtyPicker(open.dataset.openSpecialty);
    const remove = e.target.closest('[data-remove-specialty]');
    if (remove) {
      const name = remove.dataset.removeSpecialty;
      const { [name]: _, ...rest } = state.skills;
      update({ specialties: state.specialties.filter(n => n !== name), skills: rest });
    }
  });
  // The Craft / Perform / Profession popup: tap one from the list, or type your own and press Add (or Enter).
  const addSpecialty = (base, value) => {
    const specialty = String(value || '').trim().replace(/[()]/g, '').toLowerCase();
    const name = `${base} (${specialty})`;
    if (!specialty) return;
    if (!state.specialties.includes(name)) update({ specialties: [...state.specialties, name] });
    $('detail-dialog').close();
  };
  $('detail-body').addEventListener('click', e => {
    const box = e.target.closest('.specialty-picker');
    if (!box) return;
    const pick = e.target.closest('[data-specialty-pick]');
    if (pick) addSpecialty(box.dataset.base, pick.dataset.specialtyPick);
    if (e.target.closest('[data-specialty-add]')) addSpecialty(box.dataset.base, box.querySelector('input').value);
  });
  $('detail-body').addEventListener('keydown', e => {
    const box = e.target.closest('.specialty-picker');
    if (box && e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); addSpecialty(box.dataset.base, e.target.value); }
  });

  // Feats
  const types = [...new Set(data.feats.flatMap(f => f.types || []))].sort();
  $('feat-type').innerHTML = '<option value="">All types</option>' +
    types.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join('');
  // The chosen feats (Details, Change, Remove, the weapon or skill it's for) and the empty slots (Choose).
  for (const box of ['feat-chosen', 'feat-slots']) {
    $(box).addEventListener('click', e => {
      const fd = e.target.closest('[data-feat-details]');
      if (fd) { showFeatSlotDetails(fd.dataset.featDetails); return; }
      const choose = e.target.closest('[data-choose]');
      if (choose) openPicker(choose.dataset.choose);
      const remove = e.target.closest('[data-remove]');
      if (remove) {
        const { [remove.dataset.remove]: _, ...rest } = state.feats;
        update({ feats: rest });
      }
    });
    $(box).addEventListener('change', e => {
      const slotId = e.target.dataset.featChoice;
      if (!slotId) return;
      update({ featChoices: { ...state.featChoices, [slotId]: { feat: state.feats[slotId], value: e.target.value } } });
    });
  }
  $('feat-count-details').addEventListener('click', () => popFeatSlots());
  // A free class feat's name (in the Feats card, or in the slots popup).
  for (const box of ['granted-feats', 'detail-body']) {
    $(box).addEventListener('click', e => {
      const g = e.target.closest('[data-granted-pop]');
      if (g) popGrantedFeat(g.dataset.grantedPop);
    });
  }
  $('feat-list').addEventListener('click', e => {
    // Details: the feat in a popup over the list (prerequisites at this slot's level, what the app counts), with Choose.
    const pop = e.target.closest('[data-feat-pop]');
    if (pop) {
      e.preventDefault();  // it sits in the row's summary: don't open or close the row
      const f = data.featsById.get(pop.dataset.featPop);
      const slot = view.slots.find(s => s.id === pickerSlotId);
      if (!f || !slot) return;
      const check = checkFeat(f, featContextFor(slot), slot);
      const applied = featApplied(f.name, { level: view.level, skillFeats: SKILL_FEATS });
      const was = data.featsById.get(state.feats[slot.id]);
      const preview = was?.id === f.id ? '' : previewHtml({ feats: { ...state.feats, [slot.id]: f.id } }, was?.name);
      openDetail(f.name, `<p class="hint">For: ${esc(slot.label)}</p>${preview}${featDetails(f, check)}
        <h4>In the app</h4><p>${esc(applied || 'Not counted in the numbers automatically: apply it in play (or add it as a custom effect on the Build tab).')}</p>
        ${check.status === 'unmet' ? unmetWarning(check) : ''}
        ${takenElsewhere(slot.id).has(f.id) && !canRepeat(f) ? '<p class="hint">You already have this feat in another slot, and it can only be taken once.</p>' : ''}`,
        takenElsewhere(slot.id).has(f.id) && !canRepeat(f) ? [] : [{ label: `Choose ${f.name}`, primary: check.status !== 'unmet', run: () => {
          update({ feats: { ...state.feats, [pickerSlotId]: f.id } });
          $('feat-picker').close();
        } }]);
      return;
    }
    const pick = e.target.closest('[data-pick]');
    if (!pick) return;
    update({ feats: { ...state.feats, [pickerSlotId]: pick.dataset.pick } });
    $('feat-picker').close();
  });
  // Feat details are filled in only when opened, so the long list stays quick.
  $('feat-list').addEventListener('toggle', e => {
    const item = e.target.closest('details[data-feat]');
    if (!item?.open) return;
    const f = data.featsById.get(item.dataset.feat);
    const slot = view.slots.find(s => s.id === pickerSlotId);
    const was = data.featsById.get(state.feats[slot.id]);
    item.querySelector('.feat-body').innerHTML = (was?.id === f.id ? '' : previewHtml({ feats: { ...state.feats, [slot.id]: f.id } }, was?.name))
      + featDetails(f, checkFeat(f, featContextFor(slot), slot)) +
      (takenElsewhere(slot.id).has(f.id) && !canRepeat(f)
        ? '<p class="hint">You already have this feat in another slot, and it can only be taken once.</p>'
        : `<button type="button" class="primary" data-pick="${esc(f.id)}">Choose ${esc(f.name)}</button>`);
  }, true);
  $('feat-search').addEventListener('input', renderPicker);
  $('feat-type').addEventListener('change', renderPicker);
  $('feat-qualify').addEventListener('change', renderPicker);
  $('picker-close').addEventListener('click', () => $('feat-picker').close());
  $('detail-close').addEventListener('click', () => $('detail-dialog').close());
  // The deity search (popDeityPicker): opened from a Deity button on the Build or Classes tab.
  document.addEventListener('click', e => {
    if (e.target.closest('[data-deity-choose]')) { popDeityPicker(); return; }
    const det = e.target.closest('.deity-pop [data-deity-pop]');
    if (det) {
      const b = $('detail-body');
      e.stopPropagation();
      popDeity(det.dataset.deityPop, { q: b.querySelector('[data-deity-q]').value, align: b.querySelector('[data-deity-align]').value });
      return;
    }
    const set = e.target.closest('.deity-pop [data-deity-set]');
    if (set) { update({ deity: set.dataset.deitySet }); $('detail-dialog').close(); }
  });
  $('detail-body').addEventListener('input', e => {
    if (!e.target.closest('.deity-pop [data-deity-q]')) return;
    const b = $('detail-body');
    b.querySelector('.addfx-list').innerHTML = deityList(e.target.value, b.querySelector('[data-deity-align]').value);
  });
  $('detail-body').addEventListener('change', e => {
    if (!e.target.closest('.deity-pop [data-deity-align]')) return;
    const b = $('detail-body');
    b.querySelector('.addfx-list').innerHTML = deityList(b.querySelector('[data-deity-q]').value, e.target.value);
  });
  // The Build tab's cards: a tap on the card, not on a box, list, button or link, opens it in a window (popCard).
  $('tab-character').addEventListener('click', e => {
    const card = e.target.closest('#tab-character section.card');
    if (!card || e.target.closest('button, a, input, select, textarea, label, summary, [data-roll], .term, [contenteditable]')) return;
    popCard(card);
  });
  // When the window closes (however it's closed): the card goes back to the tab; one put back for a Details popup opens
  // again. (Watched on the window's open attribute, which changes at once, rather than its close event.)
  new MutationObserver(() => {
    if ($('detail-dialog').open) return;
    if (poppedCard) restoreCard();
    const again = resumeCard;
    resumeCard = null;
    // (Not when the close was a button that opened another window.)
    if (again && !$('detail-dialog').open) popCard(again);
  }).observe($('detail-dialog'), { attributes: true, attributeFilter: ['open'] });
  // Any popup window closes when you click or tap outside it (on the dimmed background), as well as with its Close button.
  for (const dlg of document.querySelectorAll('dialog')) {
    dlg.addEventListener('click', e => {
      if (e.target !== dlg) return;  // a click inside the window's content
      const r = dlg.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) dlg.close();
    });
  }

  initArmorTab(app);
  initSpellList(app);
  initItemsTab(app);
  initEquipmentTab(app);
  initWeaponsTab(app);
  initBlast(app);
  initMundaneCraft(app);
  initSearch(app);
  initManeuvers(app);
  initGuide();
  initTabSearches();
}

// Search boxes on the Feats and Armor tabs (Spells, Magic Items and Equipment have theirs in their own modules). Each
// looks only through what its tab covers.
function initTabSearches() {
  const live = (formId, inputId, run) => {
    $(formId).addEventListener('submit', e => { e.preventDefault(); run(); });
    $(inputId).addEventListener('input', run);
  };
  initFeatAdd();
  initSkillFilters();
  initClassAdd();
  initRaceAdd();
}

// A list of results under a tab's search box: items are [{ id, name, detail, icon }].
function resultList(el, query, items, attr, limit = 60) {
  const short = query.trim().length < 2;
  el.hidden = short;
  if (short) return;
  el.innerHTML = items.slice(0, limit).map(r => `
    <li><button type="button" ${attr}="${esc(r.id)}">${r.icon || ''}<span class="result-name">${esc(r.name)}</span>
      <small>${esc(r.detail || '')}</small></button></li>`).join('') || '<li class="hint">Nothing found by that name.</li>';
}

// Feats tab: one Add a feat button opens every feat A to Z (search box, Only feats I qualify for); tap one to read it
// and choose it for an open slot. Make a custom feat opens the Custom feat builder (the Custom feat card).
let featCustomOpen = false;
let featOnlyQualified = true;
let fDraft = null;
const freshFeat = () => ({ id: '', name: '', type: 'General', prereq: '', benefit: '', bonus: null });
function renderFeatAdd() {
  if (!$('feat-add-buttons')) return;
  $('feat-add-buttons').innerHTML = '<button type="button" class="primary" data-feat-choose>Add a feat</button>';
  $('feat-add-card').hidden = !featCustomOpen;
  if (featCustomOpen) renderFeatCustom();
}
// The Add a feat popup's list: the feats whose name has the search words, A to Z (those starting with them first), each
// with ✓ / ✗ / ?, its kinds and prerequisites. At most 150 rows; a line says how many more.
const FEAT_POP_LIMIT = 150;
function featPickRows(q, only = featOnlyQualified) {
  const s = q.trim().toLowerCase();
  let hidden = 0;
  const list = [];
  for (const f of data.feats) {
    if (f.third_party && !bookOn(f.third_party)) continue;
    if (s && !f.name.toLowerCase().includes(s)) continue;
    const st = checkFeat(f, view.ctx).status;
    if (only && st === 'unmet') { hidden++; continue; }
    list.push({ f, st });
  }
  list.sort((a, b) => (s ? b.f.name.toLowerCase().startsWith(s) - a.f.name.toLowerCase().startsWith(s) : 0) || a.f.name.localeCompare(b.f.name));
  const kinds = f => [...(f.types || []), ...(f.custom ? ['Custom'] : [])].join(', ');
  return { count: `${list.length > FEAT_POP_LIMIT ? `Showing ${FEAT_POP_LIMIT} of ${list.length} feats: search to narrow the list.` : `${list.length} feat${list.length === 1 ? '' : 's'}.`}`
      + (hidden ? ` ${hidden} more you don't qualify for yet${only ? ' (uncheck the box to see them)' : ''}.` : ''),
    html: list.slice(0, FEAT_POP_LIMIT).map(({ f, st }) => `<button type="button" data-feat-result="${esc(f.id)}"><b>${esc(f.name)}</b>
      <small>${STATUS_ICON[st]} ${esc([kinds(f), (f.prerequisites_text || '').slice(0, 90)].filter(Boolean).join(' · '))}</small></button>`).join('') };
}
function popFeatPicker() {
  openDetail('Add a feat', `<input type="search" class="pick-search" placeholder="Search feats by name" autocomplete="off" aria-label="Search feats">
    <label class="check-row"><input type="checkbox" class="feat-only"${featOnlyQualified ? ' checked' : ''}> Only feats I qualify for</label>
    <p class="hint feat-pick-count"></p>
    <div class="pick-column"></div>
    <p class="hint">✓ prerequisites met · ✗ not met · ? can't be checked. Tap a feat to read it and choose it for an open slot. Not here? Make your own:</p>`,
  [{ label: 'Make a custom feat', run: () => { fDraft = freshFeat(); featCustomOpen = true; renderFeatAdd(); $('feat-add-card').scrollIntoView({ block: 'start' }); } }]);
  const body = $('detail-body');
  const draw = () => {
    const r = featPickRows(body.querySelector('.pick-search').value);
    body.querySelector('.pick-column').innerHTML = r.html || '<p class="hint">No feats match.</p>';
    body.querySelector('.feat-pick-count').textContent = r.count;
  };
  draw();
  body.querySelector('.pick-search').addEventListener('input', draw);
  body.querySelector('.feat-only').addEventListener('change', e => { featOnlyQualified = e.target.checked; draw(); });
  body.querySelector('.pick-column').addEventListener('click', e => { const b = e.target.closest('[data-feat-result]'); if (b) openFeatForSlots(b.dataset.featResult); });
}
function renderFeatCustom() {
  fDraft ??= freshFeat();
  const d = fDraft;
  const b = d.bonus || { target: 'attack', type: 'untyped', value: 0 };
  const opt = (list, v) => list.map(([k, l]) => `<option value="${esc(String(k))}"${String(k) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('');
  $('feat-custom-wrap').innerHTML = `<div class="custom-builder">
    <div class="custom-grid">
      <label>Name <input type="text" data-cf="name" value="${esc(d.name)}" placeholder="e.g. Blade Dancer" maxlength="60"></label>
      <label>Kind <select data-cf="type">${opt(FEAT_TYPES.map(t => [t, t]), d.type)}</select></label>
      <label>Prerequisites <input type="text" data-cf="prereq" value="${esc(d.prereq)}" placeholder="e.g. Dex 13, base attack bonus +1" maxlength="300"></label>
    </div>
    <label>Benefit <textarea data-cf="benefit" rows="3" maxlength="2000" placeholder="What the feat does">${esc(d.benefit)}</textarea></label>
    <div class="custom-grid">
      <label>A bonus it gives (optional) <select data-cf="btarget">${opt([['', 'none'], ...FEAT_BONUS_TARGETS], d.bonus ? b.target : '')}</select></label>
      ${d.bonus ? `<label>Bonus type <select data-cf="btype">${opt(BONUS_TYPES.map(t => [t, t]), b.type)}</select></label>
        <label>Amount <input type="number" data-cf="bvalue" value="${b.value}" min="-20" max="20" step="1" inputmode="numeric"></label>` : ''}
    </div>
    <p class="hint">${d.id ? 'Changes apply wherever it\u2019s chosen.' : 'Add it, then choose it for an open feat slot.'} Prerequisites in words show as ? (the app can't check them).
      A bonus counts in your numbers while the feat is chosen.</p>
    <div class="line-controls"><button type="button" class="primary" data-cf-save>${d.id ? 'Save changes' : 'Add it'}</button>
      <button type="button" data-cf-clear>${d.id ? 'Stop changing it' : 'Clear'}</button>
      ${d.id ? '<button type="button" data-cf-delete>Delete it</button>' : ''}
      <button type="button" data-cf-cancel>Cancel</button></div></div>`;
}
function initFeatAdd() {
  $('feat-add-buttons').addEventListener('click', e => { if (e.target.closest('[data-feat-choose]')) popFeatPicker(); });
  const box = $('feat-custom-wrap');
  box.addEventListener('input', e => {
    const k = e.target.dataset.cf;
    if (['name', 'prereq', 'benefit'].includes(k)) fDraft[k] = e.target.value;
    else if (k === 'bvalue' && fDraft.bonus) fDraft.bonus.value = Math.max(-20, Math.min(20, Math.trunc(Number(e.target.value)) || 0));
  });
  box.addEventListener('change', e => {
    const k = e.target.dataset.cf;
    if (k === 'type') fDraft.type = e.target.value;
    else if (k === 'btarget') fDraft.bonus = e.target.value ? { target: e.target.value, type: fDraft.bonus?.type || 'untyped', value: fDraft.bonus?.value || 1 } : null;
    else if (k === 'btype' && fDraft.bonus) fDraft.bonus.type = e.target.value;
    else return;
    renderFeatCustom();
  });
  box.addEventListener('click', e => {
    if (e.target.closest('[data-cf-clear]')) { fDraft = freshFeat(); renderFeatCustom(); return; }
    if (e.target.closest('[data-cf-cancel]')) { fDraft = freshFeat(); featCustomOpen = false; renderFeatAdd(); return; }
    if (e.target.closest('[data-cf-delete]')) {
      const id = fDraft.id;
      if (!confirm(`Delete ${fDraft.name || 'this feat'}? It comes out of any feat slot it's in.`)) return;
      update({ customFeats: state.customFeats.filter(x => x.id !== id), feats: Object.fromEntries(Object.entries(state.feats).filter(([, v]) => v !== id)) });
      fDraft = freshFeat(); featCustomOpen = false; renderFeatAdd();
      return;
    }
    if (!e.target.closest('[data-cf-save]')) return;
    const def = { ...fDraft, name: fDraft.name.trim() || 'Custom feat', bonus: fDraft.bonus?.value ? fDraft.bonus : null };
    const isNew = !def.id;
    if (isNew) def.id = `cf-${Date.now().toString(36)}`;
    update({ customFeats: isNew ? [...state.customFeats, def] : state.customFeats.map(x => (x.id === def.id ? def : x)) });
    fDraft = freshFeat(); featCustomOpen = false; renderFeatAdd();
    if (isNew) openFeatForSlots(def.id);
  });
}

// A feat's details with a button for each open slot it can go in.
// back: an action to return to where it was opened from (the Character tab's Feats popup).
function openFeatForSlots(id, back = null) {
  const f = data.featsById.get(id);
  const alreadyHave = view.slots.some(s => state.feats[s.id] === id) && !canRepeat(f);
  const open = view.slots.filter(s => !data.featsById.has(state.feats[s.id]) && slotAccepts(s, f));
  const actions = [...(alreadyHave ? [] : open.map(s => ({
    label: `Choose for ${s.label}`, primary: true,
    run: () => { update({ feats: { ...state.feats, [s.id]: id } }); showTab('feats'); },
  }))), ...(f.custom ? [{ label: 'Change this custom feat', run: () => {
    const d = state.customFeats.find(x => x.id === id);
    if (!d) return;
    fDraft = { ...freshFeat(), ...d, bonus: d.bonus ? { ...d.bonus } : null }; featCustomOpen = true;
    showTab('feats'); renderFeatAdd(); $('feat-add-card').scrollIntoView({ block: 'start' });
  } }] : [])];
  const note = alreadyHave ? '<p class="hint">You already have this feat.</p>'
    : open.length ? '' : '<p class="hint">No open feat slot can take this feat. Remove or change a feat to make room.</p>';
  openDetail(f.name, featDetails(f, checkFeat(f, view.ctx)) + note, back ? [back, ...actions] : actions);
}


function update(changes) {
  const before = { level: state.level, fortune: !!view?.haveFeats.includes("Hero's Fortune") };
  // A ki switch just switched on (an extra attack, +20 ft., +4 dodge AC, iron limb +4): its ki comes off the ki pool.
  if (changes.combat && !changes.daily) {
    const spend = Object.entries(KI_COST).filter(([k]) => changes.combat[k] && !state.combat[k]).reduce((n, [, c]) => n + c, 0);
    const pool = spend && (dailyUsesFor().find(d => d.key === 'ki-pool') || dailyUsesFor().find(d => d.key === 'ki-pool-ninja'));
    if (pool) changes = { ...changes, daily: { ...state.daily, [pool.key]: Math.min(pool.max, (state.daily[pool.key] || 0) + spend) } };
  }
  // An effect switched back on (or added again) starts its full duration: any old count is dropped.
  if (changes.buffs) {
    const wasOn = new Set(state.buffs.filter(x => x.on !== false).map(x => x.id));
    changes = { ...changes, buffs: changes.buffs.map(x => (x.on !== false && !wasOn.has(x.id) && x.rounds !== undefined ? (({ rounds, ...rest }) => rest)(x) : x)) };
  }
  // Smite, judgment, challenge, rage, bardic performance... just switched on in Active effects: a use (or round) is taken.
  if (changes.buffs && !changes.daily) {
    const uses = dailyUsesFor();
    const keys = effectSpends(state.buffs, changes.buffs, uses);
    if (keys.length) {
      const daily = { ...state.daily };
      for (const k of keys) daily[k] = Math.min(uses.find(d => d.key === k).max, (daily[k] || 0) + 1);
      changes = { ...changes, daily };
    }
  }
  keepForUndo(changes);
  Object.assign(state, changes);
  syncDerived();
  render();
  // Hero points (Action Points house rule) earned by this change: levels gained, or Hero's Fortune just taken.
  if (heroPointsOn()) {
    const points = heroPointsAfter(state.heroPoints, {
      levelsGained: state.level - before.level,
      gotFortune: !before.fortune && view.haveFeats.includes("Hero's Fortune"),
      haveFeats: view.haveFeats,
    });
    if (points !== state.heroPoints) {
      state.heroPoints = points;
      render();
    }
  }
  save();
}

// Undo: a copy of the character before each change (up to UNDO_MAX), and the Undo button (bottom left, every tab)
// that puts the last one back; Ctrl+Z (Cmd+Z) on a laptop, when not typing. Typing a name or notes is one change.
const undoStack = [];  // [{ state, keys, what, at }]
let undoName = '';  // what the next change is called on the Undo button, when it's one action (the rest), not its parts
function keepForUndo(changes) {
  const name = undoName;
  undoName = '';
  const keys = changedKeys(state, changes);
  if (!keys.length) return;
  const now = Date.now();
  const last = undoStack[undoStack.length - 1];
  if (joinsLast(last, keys, now)) { last.at = now; return; }
  undoStack.push({ state: structuredClone(state), keys, what: name || undoWords(keys), at: now });
  if (undoStack.length > UNDO_MAX) undoStack.shift();
}
function undo() {
  const last = undoStack.pop();
  if (!last) return;
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, last.state);
  syncDerived();
  render();
  save();
}
// The button shows for 10 seconds after each change (or after an undo, for the one before); Ctrl+Z works any time.
const UNDO_SHOW_MS = 10000;
let undoShown = null;
let undoTimer = null;
function markUndo() {
  const b = $('undo-btn');
  const last = undoStack[undoStack.length - 1];
  const key = last ? `${undoStack.length}|${last.at}` : null;
  if (key !== undoShown) {
    undoShown = key;
    clearTimeout(undoTimer);
    b.hidden = !last;
    if (last) undoTimer = setTimeout(() => { b.hidden = true; }, UNDO_SHOW_MS);
  }
  if (last) { b.textContent = `↶ Undo ${last.what}`; b.title = `Undo the last change (${last.what})`; }
}

// Hero points count while the Action Points house rule is on, unless the character is an antihero.
function heroPointsOn() {
  return !!state.houseRules.actionPoints && !state.antihero;
}

// Last hero point spent (what it does), shown under the buttons until another hero point button is pressed.
let heroNote = '';

// Total weight carried (for the Encumbrance house rule): worn armor and shield, weapons, equipment and magic items.
// Returns null while data it needs is still loading (it starts the loads and draws again when they're done).
function carriedWeight(armorGear, size) {
  const need = [];
  if (state.inventory.length && !data.gearById) need.push(loadGear());
  if (state.weapons.length && !data.weaponsById) need.push(loadWeapons());
  if (state.magicItems.length && !data.itemsById) need.push(loadItems());
  if (need.length) {
    Promise.all(need).then(() => render());
    return null;
  }
  const worn = equipmentTotals(state.inventory, data.gearById || new Map(),
                               { armor: armorGear.armor, shield: armorGear.shield, size });
  const weapons = state.weapons.reduce((n, e) => { const w = data.weaponsById?.get(e.id); return n + (w ? weaponWeight(w, e, size) : 0); }, 0);
  const magic = data.itemsById ? magicItemTotals(state.magicItems, data.itemsById).weight : 0;
  return Math.round((worn.weight + weapons + magic + customGearWeight(state.customGear)) * 100) / 100;
}

// "Medium (95 lbs.; light up to 76, medium 153, heavy 230)"
function loadText(load) {
  const name = load.load[0].toUpperCase() + load.load.slice(1);
  return `${name} (${load.weight} lbs.; light up to ${load.capacity.light}, medium ${load.capacity.medium}, heavy ${load.capacity.heavy})`;
}

// Ki powers the unchained monk gives up for monk archetypes (none for other classes).
function kiTradesFor(cls) {
  const original = UNCHAINED_FROM[cls.id] && data.classes.find(c => c.id === UNCHAINED_FROM[cls.id]);
  return original ? kiPowerTrades(original, cls, chosenArchetypes(cls.id)).trades : [];
}

// The feats skill totals count: chosen ones, free ones from a class or archetype (the black blade's Alertness), and
// Skill Focus-style picks as "Skill Focus (Perception)".
function skillFeatNames() {
  return [...new Set([...view.chosen.map(f => f.name), ...view.granted,
    ...view.featChoices.filter(c => c.kind === 'skill' && c.value).map(c => `${c.feat} (${c.value})`)])];
}

// A skill's total as the Skills tab shows it (used for the Spellcraft check when crafting magic items).
// A custom skill marked as a class skill.
const customClassSkill = name => (state.customSkills || []).some(d => d.classSkill && d.name === name);
function skillTotalFor(name) {
  const isClassSkill = view.allClassSkills || classSkillTest([...view.classes, pathSkills()])(name) || view.traitFx.classSkills.has(name) || customClassSkill(name);
  const featNames = skillFeatNames();
  return skillTotal({ name, ranks: state.skills[name] || 0, scores: view.stats.scores, isClassSkill,
                      racialBonuses: racialSkillBonuses(view.race), featNames, checkPenalty: view.gear.checkPenalty,
                      traitBonuses: view.traitFx.skills, effectBonus: view.stats.fx.skills + oneSkillFx(name) + flawSkill(name), size: view.size, damage: view.stats.damage });
}

// A flaw's penalty on a skill: Feeble (Str, Dex and Con skills) and Inattentive (Perception).
function flawSkill(name) {
  const f = view.flawFx;
  return (f.skillsByAbility[skillInfo(name)?.ability] || 0) + (f.skills[splitSkill(name).base] || f.skills[name] || 0);
}

// What each ability score is used for (Core Rulebook chapter 1), shown in its Details.
const ABILITY_USES = {
  str: 'Melee attack and damage rolls (and thrown weapons and composite bows), CMB and CMD, Strength checks such as breaking doors, and how much you can carry.',
  dex: 'AC (and CMD), Reflex saves, initiative, ranged attack rolls, and attack rolls with finesse weapons if you have Weapon Finesse.',
  con: 'Hit points at every level, Fortitude saves, and concentration to keep holding your breath, running or raging.',
  int: 'Skill ranks per level and bonus languages; spells for wizards, magi, witches, alchemists, arcanists, investigators and psychics.',
  wis: 'Will saves; spells for clerics, druids, rangers, inquisitors, hunters, warpriests, shamans and mediums (and some class abilities such as a monk\u2019s AC).',
  cha: 'Spells for sorcerers, bards, oracles, paladins, summoners, bloodragers, skalds and mesmerists; channel energy and lay on hands uses; bonus spells for those classes.',
};

// An ability score in a popup: base (with its point cost), race, level increases and each active effect (and whether
// it counts next to the others), then the score and modifier, the ability check with a Roll button, and what it's used for.
function showAbilityDetails(a) {
  const stats = view.stats;
  const race = data.races.find(r => r.id === state.race);
  const racial = racialAdjustments(race, view.flexibleChoice)[a] || 0;
  const incLevels = INCREASE_LEVELS.filter((lv, i) => state.level >= lv && state.increases[i] === a);
  const fx = countedBonuses(activeBonuses(view.buffs, view.customAll).filter(x => x.target === a));
  const rows = [
    [state.budget === 'custom' ? 'Base (entered by hand)'
      : `Base (point buy, costs ${POINT_COSTS[state.base[a]]} point${Math.abs(POINT_COSTS[state.base[a]]) === 1 ? '' : 's'})`, String(state.base[a])],
    ...(racial ? [[`${race.name}${race.flexible_ability_bonus ? ' (your choice of ability)' : ''}`, signed(racial)]] : []),
    ...(incLevels.length ? [[`Ability increase${incLevels.length > 1 ? 's' : ''} at level ${incLevels.join(', ')}`, signed(incLevels.length)]] : []),
    ...fx.map(x => [`${x.source} (${x.type})${x.counts ? '' : ': doesn\u2019t count, a bigger bonus of this type is on'}`, x.counts ? signed(x.value) : `(${signed(x.value)})`]),
    ...(stats.drain[a] ? [['Ability drain (Abilities on the Character tab)', signed(-stats.drain[a])]] : []),
  ];
  const dmg = stats.damage[a] || 0;
  const checkFx = stats.fx.checks + (view.flawFx.checks[a] || 0);
  const check = stats.mod[a] + checkFx;
  const skills = SKILLS.filter(s => s.ability === a).map(s => s.name);
  openDetail(`${ABILITY_NAMES[a]} ${stats.scores[a]} (${signed(stats.mod[a])})`, `
    <table class="skill-why"><tbody>${rows.map(([l, v]) => `<tr><td>${esc(l)}</td><td class="num">${esc(v)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td><b>Score</b></td><td class="num"><b>${stats.scores[a]}</b></td></tr>
        <tr><td><b>Modifier</b> (score − 10, halved, rounded down${dmg ? `; ${dmg} ability damage: ${signed(-Math.floor(dmg / 2))}` : ''})</td><td class="num"><b>${esc(signed(stats.mod[a]))}</b></td></tr></tfoot></table>
    <p><b>${esc(ABILITY_NAMES[a])} check:</b> d20 ${esc(signed(check))}${checkFx ? ` (modifier ${esc(signed(stats.mod[a]))}, ${esc(signed(checkFx))} from effects and flaws)` : ''}
      ${rollButton({ title: `${ABILITY_NAMES[a]} check`, check: ABILITY_NAMES[a], plain: true, groups: [{ attacks: [check] }] })}</p>
    <h3>What it's used for</h3>
    <p>${esc(ABILITY_USES[a])}</p>
    ${skills.length ? `<p><b>Skills:</b> ${esc(skills.join(', '))}.</p>` : ''}
    <p class="hint">Change the base with − / + in its row; spells and items that raise it go in Active effects on the Build tab.</p>`);
}

// Effects on one skill ("skill:Stealth"; Craft, Perform and Profession count for every specialty): what they add on top of
// the effects on all skills.
const oneSkillKey = name => (view.stats.fx[`skill:${name}`] !== undefined ? `skill:${name}` : `skill:${splitSkill(name).base}`);
const oneSkillFx = name => view.stats.fx[oneSkillKey(name)] || 0;

// The archetypes chosen for a class, as records.
function chosenArchetypes(classId) {
  return (state.archetypes[classId] || []).map(id => data.archetypesById.get(id)).filter(Boolean);
}

// A class's choice slots up to a class level, each with replacedBy (the archetype that replaces that pick, or ''),
// and the archetypes' other notes on them by rule key.
// Feats such as Extra Rage Power add picks (one per feat taken), listed after the class's own.
function classChoiceSlots(classId, classLevel) {
  const fx = archetypeEffects(classId, chosenArchetypes(classId));
  return { notes: fx.notes,
           slots: [...talentSlots(classId, classLevel).map(s => ({ ...s, replacedBy: fx.replaced[s.rule.key]?.[s.classLevel] || '' })),
                   ...extraFeatSlots().filter(s => s.classId === classId && s.classLevel <= classLevel).map(s => ({ ...s, replacedBy: '' }))] };
}

// The class choice picks the character's Extra ... feats give.
function extraFeatSlots() {
  const feats = view.slots.map(s => ({ slotId: s.id, name: data.featsById.get(state.feats[s.id])?.name, charLevel: s.charLevel })).filter(f => f.name);
  return featTalentSlots(feats, view.classLevels.map(c => c.id));
}

// The racial +2 choice: one ability, or two with Dual Talent (a human alternate trait).
function flexibleFor(race) {
  return race.dual_talent ? [state.flexible, state.flexible2] : state.flexible;
}

// A crossblooded sorcerer knows one fewer spell of each level (cantrips too).
const knownChange = cid => (cid === 'sorcerer' && isCrossblooded(cid) ? -1 : 0);
// Diminished Spellcasting (kensai...): one fewer spell per day of each level.
const diminished = cid => diminishedSpellcasting(chosenArchetypes(cid));

// A crossblooded archetype's -2 on Will saves.
const crossWill = () => (Object.keys(CROSSBLOODED).some(isCrossblooded) ? -2 : 0);
const withCrossblooded = fb => ({ ...fb, will: (fb.will || 0) + crossWill() });

// Trait save bonuses added to the feat bonuses characterStats takes.
function withTraitSaves(fb, traitFx) {
  return { ...fb, fort: (fb.fort || 0) + traitFx.saves.fort, ref: (fb.ref || 0) + traitFx.saves.ref, will: (fb.will || 0) + traitFx.saves.will };
}

// Everything derived from the character, computed once per change and shared by all tabs.
// Custom weapons go into the weapon data (weaponsById and the list) like the list's own, so every weapon rule works on
// them; ones no longer defined are taken out.
function syncCustomWeapons() {
  if (!data.weaponsById || !Array.isArray(data.weapons)) return;
  const defs = state.customWeapons || [];
  for (const id of [...data.weaponsById.keys()]) if (id.startsWith('cw-') && !defs.some(d => d.id === id)) data.weaponsById.delete(id);
  for (let i = data.weapons.length - 1; i >= 0; i--) if (data.weapons[i].custom) data.weapons.splice(i, 1);
  for (const d of defs) { const r = customWeaponRecord(d); data.weaponsById.set(d.id, r); data.weapons.push(r); }
}

// Custom spells go into the spell data too, on the lists of the character's casting classes.
function syncCustomSpells() {
  if (!data.spellsById || !Array.isArray(data.spells)) return;
  const defs = state.customSpells || [];
  const classIds = [...new Set(state.classLevels)].filter(id => CASTING_ABILITY[id]);
  for (const id of [...data.spellsById.keys()]) if (id.startsWith('cs-') && !defs.some(d => d.id === id)) data.spellsById.delete(id);
  for (let i = data.spells.length - 1; i >= 0; i--) if (data.spells[i].custom) data.spells.splice(i, 1);
  for (const d of defs) { const r = customSpellRecord(d, classIds); data.spellsById.set(d.id, r); data.spells.push(r); }
}

// Custom armor and shields go into the armor data too.
function syncCustomArmor() {
  if (!data.armorById || !Array.isArray(data.armor)) return;
  const defs = state.customArmor || [];
  for (const id of [...data.armorById.keys()]) if (id.startsWith('ca-') && !defs.some(d => d.id === id)) data.armorById.delete(id);
  for (let i = data.armor.length - 1; i >= 0; i--) if (data.armor[i].custom) data.armor.splice(i, 1);
  for (const d of defs) { const r = customArmorRecord(d); data.armorById.set(d.id, r); data.armor.push(r); }
}

// Custom feats go into the feat data too (they're chosen in feat slots like any other).
function syncCustomFeats() {
  if (!data.featsById || !Array.isArray(data.feats)) return;
  const defs = state.customFeats || [];
  for (const id of [...data.featsById.keys()]) if (id.startsWith('cf-') && !defs.some(d => d.id === id)) data.featsById.delete(id);
  for (let i = data.feats.length - 1; i >= 0; i--) if (data.feats[i].custom) data.feats.splice(i, 1);
  for (const d of defs) { const r = customFeatRecord(d); data.featsById.set(d.id, r); data.feats.push(r); }
}
// Custom traits go into the trait data too (they're chosen in trait slots like any other).
function syncCustomTraits() {
  if (!data.traitsById || !Array.isArray(data.traits)) return;
  for (const id of [...data.traitsById.keys()]) if (id.startsWith('ct-')) data.traitsById.delete(id);
  for (let i = data.traits.length - 1; i >= 0; i--) if (data.traits[i].custom) data.traits.splice(i, 1);
  for (const d of state.customTraits || []) { const r = customTraitRecord(d); data.traitsById.set(d.id, r); data.traits.push(r); }
}
// What a custom feat's bonus can be on: the custom effect targets and each skill.
const FEAT_BONUS_TARGETS = TARGETS;

// Custom races go into the race data.
function syncCustomRaces() {
  if (!Array.isArray(data.races)) return;
  for (let i = data.races.length - 1; i >= 0; i--) if (data.races[i].custom) data.races.splice(i, 1);
  for (const d of state.customRaces || []) data.races.push(customRaceRecord(d));
}

// Custom classes go into the class data too.
function syncCustomClasses() {
  if (!Array.isArray(data.classes)) return;
  for (let i = data.classes.length - 1; i >= 0; i--) if (data.classes[i].custom) data.classes.splice(i, 1);
  for (const d of state.customClasses || []) data.classes.push(customClassRecord(d));
}

function computeView() {
  syncCustomRaces();
  syncCustomClasses();
  setCustomSkills(state.customSkills || []);
  syncCustomWeapons();
  syncCustomSpells();
  syncCustomArmor();
  syncCustomFeats();
  syncCustomTraits();
  // The race with its chosen alternate racial traits swapped in (everything below reads this one).
  const race = raceWithAlternates(data.races.find(r => r.id === state.race), state.alternates);
  // Each class with its chosen archetypes applied (features replaced, class skills and proficiencies changed).
  const byId = new Map(data.classes.map(c => [c.id, classWithArchetypes(c, chosenArchetypes(c.id), kiTradesFor(c))]));
  const classLevels = state.classLevels.map(id => byId.get(id));
  const counts = classCounts(classLevels);
  const classes = counts.map(e => e.cls);
  const cls = classLevels[0];
  // The favored class must be one the character has (and not a prestige class); otherwise the first class.
  const favoredClassId = classes.some(c => c.id === state.favoredClass && c.category !== 'prestige') ? state.favoredClass : cls?.id || '';
  const favoredPicks = favoredChoices(race, classLevels, favoredClassId, state.favoredPicks);
  const flexibleChoice = flexibleFor(race);
  const casting = castingClasses(counts, state.casterChoices);
  // Feats the character has: chosen ones (only slots reached at this level), free ones from each
  // class, and armor/shield proficiencies. Feats don't change ability scores or BAB, so the
  // prerequisite context can use the same stats that include feat bonuses.
  const slots = featSlots({ race, classLevels, flaws: state.houseRules.flaws ? state.flaws : [],
                           antihero: !!state.houseRules.actionPoints && state.antihero });
  const chosen = slots.map(s => data.featsById.get(state.feats[s.id])).filter(Boolean);
  // What each weapon/skill/school feat was taken for (a choice made for a feat since swapped out doesn't count).
  const featChoices = slots.filter(s => CHOICE_FEATS[data.featsById.get(state.feats[s.id])?.name]).map(s => {
    const f = data.featsById.get(state.feats[s.id]);
    const saved = state.featChoices[s.id];
    return { slotId: s.id, feat: f.name, kind: CHOICE_FEATS[f.name], value: saved?.feat === f.id ? saved.value : '' };
  });
  // Archetype choices: the kensai's Weapon Focus with the chosen weapon, the black blade's Alertness.
  const archFx = archetypeChoiceEffects(counts, state.archetypes, state.archChoices, state.talents);
  // Racial bonus feats: a half-elf's Skill Focus (Adaptability), Ancestral Arms' weapon proficiency.
  const raceFeats = raceBonusFeats(race, state.raceFeats, data.weaponsById);
  // Talented monk (third-party): its chosen edges and talents, its level, and its specialty attack bonus (Table 1) as a
  // total with the other classes' base attack bonus.
  const tmEntry = counts.find(c => c.cls.id === TALENTED_MONK);
  const tmPicks = tmEntry ? talentedMonkPicks(state.talents, data.talentsById) : [];
  const tmRow = tmEntry ? tmEntry.cls.progression[tmEntry.level - 1] : null;
  const tmSpecialty = tmRow ? (tmRow.specialty_bab?.[0] ?? tmRow.bab[0]) - tmRow.bab[0] : 0;
  const granted = [...new Set([...grantedFeatsFor(counts, data.feats.map(f => f.name)), ...archFx.feats.map(f => f.name), ...raceFeats.map(f => f.feat),
                               ...talentedMonkFeats(tmPicks), ...martialFeats(initiatorClasses(counts))])];
  featChoices.push(...archFx.feats.filter(f => f.weapon).map(f => ({ slotId: `arch:${f.from}`, feat: f.name, kind: 'weapon', value: f.weapon, from: f.from })));
  featChoices.push(...raceFeats.filter(f => f.value).map(f => ({ slotId: `race:${f.trait}`, feat: f.feat, kind: f.kind, value: f.value, from: f.trait })));
  const haveFeats = [...chosen.map(f => f.name), ...granted, ...proficiencyFeatsFor(classes)];
  // Instant armor switched on (Defense card): the armor it makes is worn in place of your own while it lasts.
  const instant = state.combat.conjured === 'instant-armor' ? instantArmorFor(counts) : null;
  const armorArgs = {
    // (A drow in a spider-silk bodysuit: +2 max Dex.)
    armor: instant ? withRacialMaxDex(instant.armor, race) : withRacialMaxDex(withMaterial(data.armorById.get(state.armorId), state.armorMaterial), race) || null,
    armorEnh: instant ? 0 : state.armorEnh, armorMw: instant ? false : state.armorMw,
    shield: withMaterial(data.armorById.get(state.shieldId), state.shieldMaterial) || null, shieldEnh: state.shieldEnh, shieldMw: state.shieldMw,
    // A fighter's armor training lowers the check penalty, raises the max Dex and lets him move normally in armor.
    training: armorTrainingStage(counts),
  };
  // The shield put away (defense switch): still on the Armor tab, but no shield bonus, check penalty or spell failure.
  const armorGear = state.combat.shieldOff && armorArgs.shield
    ? { ...armorEffects({ ...armorArgs, shield: null, shieldEnh: 0, shieldMw: false }), shield: armorArgs.shield, shieldEnh: state.shieldEnh, shieldMw: state.shieldMw, shieldOff: true }
    : armorEffects(armorArgs);
  // Chosen traits (only as many as there are slots) and what they add.
  const chosenTraits = state.traits.slice(0, traitSlotCount(state.houseRules, state.drawback)).map(id => data.traitsById.get(id)).filter(Boolean);
  const traitFx = traitEffects(chosenTraits);
  // Their attack, damage, AC, CMB and CMD bonuses: switches in Active effects, counted like custom effects while on.
  const traitSwitches = traitCombat(chosenTraits, state.traitOn);
  // Active effects (spells and custom bonuses) and the size they leave the character at (enlarge person...).
  // Flaws (house rule) count like effects: their penalties are untyped, so they add up with everything else.
  const flawFx = flawEffects(state.houseRules.flaws ? state.flaws : []);
  // (Custom magic items that are worn give their bonuses like custom effects, and chosen custom feats theirs.)
  const customAll = [...state.customEffects, ...customItemEffects(state.customItems), ...customFeatEffects(state.customFeats, chosen.map(f => f.id)), ...flawFx.effects, ...traitSwitches.filter(s => s.on).map(s => s.effect),
    ...(flawFx.hpPerLevel ? [{ name: 'Frail (flaw)', target: 'hp', type: 'untyped', value: flawFx.hpPerLevel * classLevels.length, on: true }] : [])];
  // Effects that use an ability modifier (smite evil's Charisma) use the scores without effects.
  const plainMods = Object.fromEntries(Object.entries(finalScores(state.base, race, flexibleChoice))
    .map(([a, v]) => [a, abilityModifier(v + (levelIncreases(classLevels.length, state.increases)[a] || 0))]));
  setEffectMods(plainMods);
  // Bloodline feat slots take only the chosen bloodline's bonus feats.
  setStyleFeats(Object.fromEntries(['ranger'].map(cid => [cid, pathOf(cid, 'combat-style')?.style_feats]).filter(([, f]) => f)));
  setBloodlineFeats(Object.fromEntries(Object.keys(PATH_RULES).map(cid => [cid, pathOf(cid, 'bloodline')?.bonus_feats
    && [...pathOf(cid, 'bloodline').bonus_feats, ...(isCrossblooded(cid) ? pathOf(cid, 'bloodline2')?.bonus_feats || [] : [])]]).filter(([, f]) => f)));
  // The effects switched on, and the ones your magic items give (item-effects.js; an effect you also switched on yourself
  // counts once).
  // A deity's favored weapon needs the weapons list (loaded on first need, then the page is drawn again).
  if (state.deity && state.deity !== NO_DEITY && !data.weaponsById && counts.some(c => DEITY_CLASSES.includes(c.cls.id))) loadWeapons().then(() => render());
  // (The magic items data loads on first need; the page is drawn again once it's here.)
  if (state.magicItems.length && !data.itemsById) loadItems().then(() => render());
  const mine = new Set(state.buffs.filter(x => x.on !== false).map(x => x.id));
  // (Special abilities on worn armor, a shield and weapons count like items: shadow armor's Stealth bonus...)
  if (!data.itemsById && [state.armorAbilities, state.shieldAbilities, ...state.weapons.map(w => w.abilities || [])].some(l => l.length)) loadItems().then(() => render());
  if (!data.weaponsById && state.weapons.some(w => (w.abilities || []).length)) loadWeapons().then(() => render());
  const fromItems = itemBuffs([...state.magicItems, ...abilityEntries(state, data.weaponsById)], data.itemsById).filter(x => !mine.has(x.id));
  const allBuffs = [...state.buffs.filter(x => x.on !== false), ...fromItems];
  let fx = effectTotals(allBuffs, customAll);
  // A polymorph sets your size; enlarge or reduce person moves it a step.
  const size = shiftSize(fx.setSize || race.size, fx.size);
  const statsWith = (gearNow, effects = fx) => characterStats({
    race, classLevels, favoredClassId, baseScores: state.base, flexibleChoice,
    increases: state.increases, favoredPicks,
    featBonuses: withCrossblooded(withTraitSaves(featEffects(chosen.map(f => f.name), classLevels.length), traitFx)), gear: gearNow,
    effects, size, uncanny: uncannyDodge(counts), maxHp: !!state.houseRules.maxHp, abilityHurt: state.abilityHurt,
  });
  // Encumbrance house rule: the load from everything carried limits Dex and adds a check penalty like armor does
  // (the worse of the two counts, they don't add up). Strength doesn't depend on gear, so it comes from a first pass.
  let gear = armorGear;
  let load = null;
  if (state.houseRules.encumbrance) {
    const weight = carriedWeight(armorGear, race.size);
    if (weight !== null) {
      const capacity = carryingCapacity(statsWith(armorGear).scores.str, race.size);
      const enc = encumbrance(weight, capacity);
      load = { ...enc, weight, capacity };
      const caps = [armorGear.maxDex, enc.maxDex].filter(v => v !== null && v !== undefined);
      gear = { ...armorGear, maxDex: caps.length ? Math.min(...caps) : null,
               checkPenalty: Math.min(armorGear.checkPenalty, enc.checkPenalty) };
    }
  }
  // Class features that are always on (class-features.js: divine grace, bardic knowledge, nimble...), as effects so they
  // follow the stacking rules and show in every Details. They use the ability scores with effects (a Cha buff raises
  // divine grace), which they don't change themselves.
  // Skills usable untrained / all class skills (jack-of-all-trades...).
  const access = skillAccess(counts);
  setUntrainedOk(access.untrained);
  const element = (kineticElements()[0]?.name || '').toLowerCase();
  const classFx = classFeatureEffects(counts, { mod: statsWith(gear).mod, armorCategory: gear.armor ? gear.armor.move_category || gear.armor.category : null,
                                                shield: !!gear.shield, load: load?.load || 'light', element, defenseBurn: defenseBurnNow() });
  // Kensai: iaijutsu (Int on initiative) and canny defense (Int to AC with no armor or shield).
  classFx.push(...kensaiEffects(counts, state.archetypes, { mod: statsWith(gear).mod, armor: !!gear.armor, shield: !!gear.shield && !gear.shieldOff }));
  // Steady bonuses archetype features give, read from their text (archetype-bonuses.js): +2 on Will saves, +1 dodge AC...
  classFx.push(...archetypeBonusEffects(counts, statsWith(gear).mod));
  // Talented monk edges and talents that are always on (unfettered kata, fast movement, iron monk...).
  classFx.push(...talentedMonkEffects(tmPicks, tmEntry?.level || 0, { mod: statsWith(gear).mod, armorCategory: gear.armor ? gear.armor.category : null,
                                                                    shield: !!gear.shield, load: load?.load || 'light', specialty: tmSpecialty }));
  // Path of War: each martial disciple class's initiator level, maneuver slots and choices (maneuvers.js), its always-on
  // features and the stance in use.
  const studyArts = Object.entries(state.talents).filter(([k]) => k.startsWith('stalker|')).map(([, id]) => data.talentsById.get(id)?.name).filter(Boolean);
  const featCounts = maneuverFeatCounts([...haveFeats, ...studyArts]);
  const initiators = initiatorClasses(counts).map((e, i) => {
    const il = initiatorLevel(counts, e.cls.id);
    const slots = maneuverSlots(e.cls, e.level, i === 0 ? featCounts : {});
    const choice = tidyChoices(state.maneuvers[e.cls.id], slots, data.maneuversById);
    if (!(e.cls.initiator.choose || []).includes(choice.discipline)) choice.discipline = '';
    return { cls: e.cls, level: e.level, il, maxLevel: maxManeuverLevel(il), slots, choice, disciplines: disciplinesFor(e.cls, choice.discipline),
             initMod: initiationModifier(e.cls, statsWith(gear).mod) };
  });
  const allKnown = initiators.flatMap(x => [...x.choice.known, ...x.choice.stances]);
  for (const x of initiators) {
    x.problems = choiceProblems(x.choice, { disciplines: x.disciplines, il: x.il, known: allKnown, byId: data.maneuversById });
    classFx.push(...stanceEffects(data.maneuversById.get(x.choice.stance), x.il, { shield: !!gear.shield && !gear.shieldOff }));
  }
  classFx.push(...martialClassEffects(initiators));
  // Monk switches (defense.js): a talented monk's ki pool, exploit weakness, iron limb defense and flowing dodge; a
  // Core Rulebook monk's ki pool from 4th level, an unchained monk's from 3rd; a ninja's from 2nd (ninja option).
  const tmHas = name => tmPicks.some(p => p.name === name);
  const coreMonk = counts.find(e => e.cls.id === 'monk')?.level || 0;
  const unMonk = counts.find(e => e.cls.id === 'monk-unchained')?.level || 0;
  const monkOpts = { kiPool: tmHas('Ki Pool') || coreMonk >= 4 || unMonk >= 3, exploit: tmHas('Exploit Weakness'), ironLimb: tmHas('Iron Limb Defense'),
                     flowingDodge: tmHas('Flowing Dodge') ? Math.max(1, statsWith(gear).mod.wis || 0) : 0, level: tmEntry?.level || coreMonk || unMonk };
  // Defensive switches (defense.js): Combat Expertise, fighting defensively, total defense, conjured armor.
  const defenseOpts = { bab: statsWith(gear).bab[0], haveFeats, acrobatics: state.skills.Acrobatics || 0,
                        shield: gear.shield?.name || '', conjured: conjuredArmors(counts),
                        // Spell combat (magus, its archetypes, phantom blade: spell-strike.js), as a level for improved (8) and greater (14).
                        magus: (sc => (!sc ? 0 : sc.greater ? 14 : sc.improved ? 8 : 1))(spellStrikeRules(counts, state.archetypes || {})?.combat), cavalier: counts.find(e => e.cls.id === 'cavalier')?.level || 0,
                        monk: monkOpts, ninja: (counts.find(e => e.cls.id === 'ninja')?.level || 0) >= 2,
                        arcaneCL: Math.max(0, ...casting.casting.filter(c => ARCANE.has(c.cls.id)).map(c => casterLevelOf(c.cls, c.effectiveLevel))) };
  classFx.push(...defenseEffects(state.combat, defenseOpts));
  // A familiar's master bonus (wizard's arcane bond or a witch's familiar).
  const familiarNow = ['wizard', 'witch', 'sorcerer'].map(cid => classLevels.some(c => c.id === cid) && pathOf(cid, 'arcane-bond') || (cid === 'witch' && pathOf(cid, 'familiar')))
    .find(p => p?.kind === 'familiar');
  const familiar = familiarNow?.master_bonus?.length ? familiarNow : null;
  if (familiar) {
    const [first, ...more] = familiar.master_bonus;
    classFx.push({ name: `Familiar: ${familiar.name}`, ...first, ...(more.length ? { more } : {}), on: true, classFeature: true });
  }
  if (classFx.length) {
    customAll.push(...classFx);
    fx = effectTotals(allBuffs, customAll);
  }
  const stats = statsWith(gear);
  stats.channelFrom = channelGrants(counts);
  // The magic items worn (not unchecked), for the ones that change channel energy (rules.js channelEnergy).
  stats.channelItems = state.magicItems.filter(e => !e.off).map(e => e.id);
  // Feat prerequisites use the scores without temporary effects.
  const plainScores = statsWith(gear, null).scores;
  const skillRanks = Object.fromEntries(skillRowNames().filter(n => state.skills[n]).map(n => [n, state.skills[n]]));
  // For class feature prerequisites: archetypes, class choice picks and chosen options.
  const cfArgs = {
    archetypes: Object.fromEntries(Object.keys(state.archetypes).map(cid => [cid, chosenArchetypes(cid)])),
    choices: [...Object.entries(state.talents).map(([slot, v]) => ({ label: ruleOf(slot)?.label || '', value: data.talentsById.get(v)?.name || v })),
              ...Object.entries(state.paths).filter(([k]) => !k.endsWith('|opposition'))
                .filter(([k]) => !k.endsWith('|crosspower'))
                .map(([k, id]) => ({ label: rulesFor(k.split('|')[0]).find(r => slotOf(r) === k.split('|')[1])?.label || '', value: data.pathsById.get(id)?.name || '' }))],
    // Chosen talents (rage powers, revelations...) and the powers of chosen bloodlines, spirits, schools... reached so far.
    talentNames: [...Object.values(state.talents).map(v => data.talentsById.get(v)?.name).filter(Boolean),
      ...counts.flatMap(({ cls, level }) => pathsFor(cls.id).flatMap(({ path }) => (path?.powers || []).filter(p => (p.level || 1) <= level).map(p => p.name)))],
    featureWords: data.featureWords ??= featureIndex(data.classes, data.archetypes, data.talents),
    classNames: data.classNames ??= new Set(data.classes.flatMap(c => [c.id, c.name.toLowerCase()])),
  };
  // The animal companion's effective druid level for a set of class levels (domains with the Animal Companion power count).
  const companionFor = cs => companionLevel(cs, { natureBond: state.natureBond, animalDomain: cid => (state.domains[cid] || [])
    .some(id => { const d = data.domainsById.get(id); return d && domainGrants(d, data.domainsById).powers.some(p => p.name === 'Animal Companion'); }) });
  const ctx = featContext({ race, counts, casting: casting.casting, scores: plainScores, bab: stats.bab[0], haveFeats, skillRanks, ...cfArgs,
                           companion: companionFor(counts).level, channels: channelEnergy(stats).map(c => c.energy) });

  // The character as it was at an earlier level, for feats taken then and for prestige class requirements:
  // BAB, saves, spellcasting and ability increases from those levels, feats from slots reached by then (and free
  // class feats), and skill ranks capped at that level (the app doesn't record which level each rank was bought at).
  for (const s of slots) s.charLevel = slotCharacterLevel(s, classLevels);
  // `except` leaves out the feat in one slot (the one being chosen), so it can't count toward its own replacement.
  const contexts = new Map();
  const contextAt = (lv, except = null) => {
    const key = `${lv}|${except}`;
    if (!contexts.has(key)) {
      const before = classLevels.slice(0, lv);
      const beforeCounts = classCounts(before);
      const beforeStats = characterStats({ race, classLevels: before, baseScores: state.base, flexibleChoice,
                                           increases: state.increases, maxHp: !!state.houseRules.maxHp });
      const feats = [
        ...slots.filter(s => s.charLevel <= lv && s.id !== except).map(s => data.featsById.get(state.feats[s.id])?.name).filter(Boolean),
        ...grantedFeatsFor(beforeCounts, data.feats.map(f => f.name)), ...proficiencyFeatsFor(beforeCounts.map(e => e.cls)),
        ...raceFeats.map(f => f.feat),
        // The talented monk's feats from edges and talents picked by then (slot "talented-monk|edge|3-2": class level 3).
        ...talentedMonkFeats(talentedMonkPicks(Object.fromEntries(Object.entries(state.talents)
          .filter(([slot]) => parseInt(slot.split('|')[2], 10) <= (beforeCounts.find(c => c.cls.id === TALENTED_MONK)?.level || 0))), data.talentsById)),
      ];
      const ranks = Object.fromEntries(Object.entries(skillRanks).map(([n, r]) => [n, Math.min(r, lv)]));
      contexts.set(key, featContext({ race, counts: beforeCounts, casting: castingClasses(beforeCounts, state.casterChoices).casting,
                                     scores: beforeStats.scores, bab: beforeStats.bab[0], haveFeats: feats, skillRanks: ranks, ...cfArgs,
                                     companion: companionFor(beforeCounts).level }));
    }
    return contexts.get(key);
  };

  // Prestige class requirements, checked against the levels before the first level of each one.
  const requirements = new Map();
  for (const e of counts.filter(x => x.cls.category === 'prestige')) {
    const before = classLevels.slice(0, classLevels.findIndex(c => c.id === e.cls.id));
    requirements.set(e.cls.id, prestigeCheck(e.cls, before, race, before.length ? contextAt(before.length) : null));
  }
  // Fast movement (barbarian, bloodrager, monk) adds to the base speed before armor or load slow it.
  const fastMove = race.base_speed ? fastMovement(counts, { armorCategory: gear.armor ? gear.armor.move_category || gear.armor.category : null,
                                                           load: load?.load || 'light' }) : [];
  const raceSpeed = flawFx.halfSpeed && race.base_speed ? Math.floor(race.base_speed / 2 / 5) * 5 : race.base_speed;
  const baseSpeed = raceSpeed && raceSpeed + fastMove.reduce((n, x) => n + x.value, 0);
  let speed = speedInArmor(baseSpeed, gear, race);
  // A medium or heavy load slows like medium or heavy armor (not both); dwarves' Slow and Steady ignores it.
  if (load?.slows && !(race.traits || []).some(t => t.name === 'Slow and Steady')) {
    speed = Math.min(speed ?? Infinity, slowedSpeed(baseSpeed));
  }
  // Bonuses to speed from effects (haste, at most doubling it; longstrider...).
  const beforeFx = speed;
  if (speed !== null && speed !== undefined && fx.speed) speed = speedWithEffects(speed, allBuffs, customAll);
  const speedFx = speed && beforeFx ? speed - beforeFx : 0;
  // Entangled or exhausted: half speed.
  if (speed && fx.flags?.includes('halfSpeed')) speed = Math.max(5, Math.floor(speed / 2 / 5) * 5);
  return {
    race, cls, classLevels, counts, classes, favoredClassId, favoredPicks, flexibleChoice, casting, level: classLevels.length,
    // Languages: the race's, bonus ones for Intelligence (without temporary effects) and Linguistics ranks.
    // Spells cast intensified (Intensified Spell; checked on the Character tab).
    intensified: new Set(haveFeats.includes('Intensified Spell') ? Object.keys(state.metamagic).filter(id => state.metamagic[id]?.intensified) : []),
    // The spell Magical Lineage was taken for (metamagic on it uses a slot one level lower).
    lineageSpell: state.traits.includes('magical-lineage') ? state.traitPicks['magical-lineage']?.spell || '' : '',
    languages: languageState({ race, classIds: counts.map(e => e.cls.id), intMod: Math.floor((plainScores.int - 10) / 2),
      linguistics: state.skills.Linguistics || 0, chosen: state.languages, all: data.languageNames }),
    bonds: bondsFor(counts, state.alignment), slots, chosen, granted, raceFeats, haveFeats, featChoices, initiators, gear, stats, ctx, contextAt, speed, requirements, traits: chosenTraits, traitFx, traitSwitches, archFx, defenseOpts,
    schoolBonus: intenseSpells(counts),
    load, fx, size, flawFx, customAll, fastMove, baseSpeed, speedFx, buffs: allBuffs, fromItems,
    // Talented monk: level, chosen edges and talents, and how much higher its specialty attack bonus is than its BAB.
    tm: tmEntry ? { level: tmEntry.level, picks: tmPicks, specialty: tmSpecialty } : null,
    // Enhancement bonuses and plain special abilities on worn armor, shield and weapons (Active effects card).
    gearMagic: gearMagic(state, { armor: gear.armor, shield: gear.shield, weaponsById: data.weaponsById, itemsById: data.itemsById }),
    allClassSkills: access.allClass,
    // A cleric's, warpriest's or inquisitor's proficiency with the deity's favored weapon.
    deityWeapons: counts.some(c => DEITY_CLASSES.includes(c.cls.id)) && data.weaponsById ? favoredWeaponIds(data.deitiesById.get(state.deity), [...data.weaponsById.values()]) : [],
    // The familiar (if any) and its master's numbers for its statistics (familiar.js).
    // The summoner's eidolon: the summoner level, base form and (unchained) subtype chosen on the Classes tab.
    eidolon: (cid => (cid ? { cls: cid, level: counts.find(c => c.cls.id === cid).level, form: pathOf(cid, 'base-form'),
      subtype: cid === 'summoner-unchained' ? pathOf(cid, 'eidolon-subtype') : null } : null))(
      ['summoner', 'summoner-unchained'].find(id => counts.some(c => c.cls.id === id))),
    familiar: familiarNow ? { path: familiarNow, master: {
      // Levels in classes that give a familiar stack (wizard with a familiar bond, witch, Arcane bloodline sorcerer).
      familiarLevel: (fl => (haveFeats.includes('Boon Companion') && !companionFor(counts).level ? Math.min(classLevels.length, fl + 4) : fl))(
        counts.filter(e => ['wizard', 'witch'].includes(e.cls.id) || (e.cls.id === 'sorcerer' && arcaneSorcerer())).reduce((n, e) => n + e.level, 0)),
      level: classLevels.length, hp: stats.hp, bab: stats.bab[0], skillRanks: state.skills,
      baseSaves: Object.fromEntries(['fort', 'ref', 'will'].map(sv => [sv, counts.reduce((n, e) => n + (e.cls.progression[e.level - 1][sv] || 0), 0)])),
      casterLevel: Math.max(0, ...casting.casting.filter(c => ['wizard', 'witch', 'sorcerer', 'arcanist', 'magus', 'bard', 'summoner'].includes(c.cls.id)).map(c => c.effectiveLevel)) } } : null,
    // Damage reduction from class levels, and bonuses that only apply in some situations (shown as notes).
    classDr: classDamageReduction(counts, { armor: gear.armor, shield: gear.shield, element, defenseBurn: defenseBurnNow() }),
    senses: classSenses(counts, race?.senses || []), sr: spellResistance(race, counts, classLevels.length), classNumbers: classNumbers(counts),
    situational: (n => ({ ...n, ac: [...n.ac, ...customItemNotes(state.customItems)] }))((n => (instant ? { ...n, ac: [...n.ac, `Instant armor (force): its +${instant.armor.bonus} armor bonus also counts against incorporeal touch attacks (AC ${stats.touch + instant.armor.bonus} against them: touch ${stats.touch} + ${instant.armor.bonus}).`] } : n))(
      withFamiliarNotes(situationalBonuses(counts, stats.mod, { element, defenseBurn: defenseBurnNow(), charLevel: classLevels.length }), familiarNow))),
    // Animal companion's effective druid level (0 = none). A domain with the Animal Companion power counts (cleric, or
    // a druid whose Nature Bond is the Animal domain).
    // Boon Companion: the companion's level 4 higher (at most the character level).
    companion: companionLevel(counts, { natureBond: state.natureBond, boon: haveFeats.includes('Boon Companion'), characterLevel: classLevels.length,
      animalDomain: cid => (state.domains[cid] || []).some(id => { const d = data.domainsById.get(id); return d && domainGrants(d, data.domainsById).powers.some(p => p.name === 'Animal Companion'); }) }),
  };
}

// A prestige class's requirements for the character as it was before taking it (ctx from view.contextAt).
// A prestige class's requirements: as they were when it was first taken, or, not taken yet, as the character is now.
function prestigeNow(c) {
  if (c.category !== 'prestige') return null;
  if (view.requirements.has(c.id)) return view.requirements.get(c.id);
  const lv = view.classLevels;
  return prestigeCheck(c, lv, view.race, lv.length ? view.contextAt(lv.length) : null);
}
function prestigeCheck(prestige, before, race, ctx) {
  const counts = classCounts(before);
  if (!counts.length) return { status: 'unmet', parts: [{ status: 'unmet', why: 'Needs a level in another class first' }] };
  const casting = castingClasses(counts, state.casterChoices).casting;
  const scores = ctx.scores;
  const martial = proficiencyTest(counts.map(e => e.cls), race)({ name: 'any martial weapon', proficiency: 'martial' });
  return checkRequirements(prestige, ctx, castingByTradition(casting, scores), martial);
}

const STATUS_WORD = { met: 'met', unmet: 'not met', unknown: 'some can\'t be checked' };

// Alternate racial traits (Race card): a check box for each, what it replaces, and its text. One that replaces a
// trait another chosen alternate already replaces can't be checked. Redrawn only when the race or the choices change,
// keeping the list open or closed as it was.
// Racial bonus feats that need a choice (race-options.js RACE_FEATS): a list for each, under the alternate traits.
function renderRaceFeats() {
  const box = $('race-feats');
  // (A set feat, kind 'fixed', has nothing to choose: it's simply granted.)
  const picks = view.raceFeats.filter(f => f.kind !== 'fixed');
  if (!picks.length) { box.innerHTML = ''; return; }
  const weapons = picks.some(f => f.kind === 'weapon');
  if (weapons && !data.weaponsById) { loadWeapons().then(render); box.innerHTML = '<p class="hint">Loading weapons…</p>'; return; }
  box.innerHTML = picks.map(f => {
    const opts = f.kind === 'weapon'
      ? [...data.weaponsById.values()].filter(w => w.id !== 'unarmed-strike' && ['martial', 'exotic'].includes(w.proficiency))
        .sort((a, b) => a.name.localeCompare(b.name)).map(w => [w.id, `${w.name}${w.proficiency === 'exotic' ? ' (exotic)' : ''}`])
      : skillRowNames().map(n => [n, n]);
    return `<label class="row-label race-feat"><span><b>${esc(f.trait)}</b>: free ${esc(f.feat)}. ${esc(f.label)}</span>
      <select data-race-feat="${esc(f.trait)}"><option value="">Choose…</option>${opts.map(([v, n]) =>
        `<option value="${esc(v)}"${v === f.value ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
  }).join('');
}

// Languages (Race card): the ones the character speaks, how many more there's room for (Intelligence bonus and
// Linguistics ranks), and Choose, which opens the Languages popup (also on the Character tab's banner).
function renderRaceLanguages() {
  const L = view.languages;
  const box = $('race-languages');
  if (!L || !state.race) { box.innerHTML = ''; return; }
  const more = L.slots - L.picks.length;
  box.innerHTML = `<p class="race-langs"><b>Languages:</b> ${esc(L.known.join(', ') || 'none listed')}
    ${more > 0 ? `<small class="muted">(${more} more to choose: ${L.intCount} for Intelligence, ${L.linguistics} for Linguistics ranks)</small>` : ''}
    ${L.problems.length ? '<small class="warning">⚠ too many chosen</small>' : ''}
    <button type="button" data-race-langs>Choose languages</button></p>`;
}

function renderAlternates(baseRace) {
  const box = $('race-alternates');
  const alts = baseRace.alternate_traits || [];
  const key = `${baseRace.id}|${state.alternates.join('|')}`;
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  if (!alts.length) {
    box.innerHTML = '';
    return;
  }
  const wasOpen = box.querySelector('details')?.open || false;
  box.innerHTML = `<details${wasOpen ? ' open' : ''}><summary>Alternate racial traits
      <span class="count">${state.alternates.length ? `${state.alternates.length} taken` : `${alts.length} to choose from`}</span></summary>
    <p class="hint">Each one replaces the standard traits it names. Two that replace the same trait can't both be taken.</p>
    <ul class="alt-list">${alts.map(a => {
      const taken = state.alternates.includes(a.name);
      const conflict = taken ? '' : alternateConflict(baseRace, a, state.alternates);
      const replaces = replacedTraits(baseRace, a);
      return `<li class="${taken ? 'taken' : ''}"><label class="check-row"><input type="checkbox" data-alternate="${esc(a.name)}"
          ${taken ? 'checked' : ''}${conflict ? ' disabled' : ''}> <b>${esc(a.name)}</b>
          <small class="muted">${replaces.length ? `replaces ${esc(replaces.join(', '))}` : 'see text for what it replaces'}</small>
          <button type="button" class="skill-details q-details" data-alt-pop="${esc(a.name)}" aria-label="${esc(a.name)} in a popup" title="Details">?</button></label>
        ${conflict ? `<p class="hint">Not available: ${esc(conflict)}.</p>` : ''}
        <p class="alt-text">${esc(a.text)}</p></li>`;
    }).join('')}</ul></details>`;
}

// Favored class bonuses: how many levels went to each choice, the race's option for the favored class (with its
// total when the text starts with a number), and buttons to set every level at once.
function renderFavoredSummary(view) {
  const picks = view.favoredPicks.filter(Boolean);
  const fav = view.classes.find(c => c.id === view.favoredClassId);
  if (!fav) { $('favored-summary').innerHTML = '<p class="hint">Your favored class is chosen once you have a class.</p>'; return; }
  const option = favoredOption(view.race, fav);
  const n = k => picks.filter(p => p === k).length;
  const parts = [n('hp') && `+${n('hp')} hit point${n('hp') === 1 ? '' : 's'}`,
                 n('skill') && `+${n('skill')} skill rank${n('skill') === 1 ? '' : 's'}`,
                 n('option') && `racial option ×${n('option')}${favoredOptionTotal(option, n('option')) ? ` (${favoredOptionTotal(option, n('option'))} in all)` : ''}`]
    .filter(Boolean);
  $('favored-summary').innerHTML = `<p><b>Favored class bonus</b> (one for each ${esc(fav.name)} level, chosen beside
      each level above): ${esc(parts.join(', ') || 'none')}.</p>
    ${option ? `<p class="hint"><b>${esc(view.race.name)} option for ${esc(fav.name)}:</b> ${esc(option.text)}</p>`
      : `<p class="hint">${esc(view.race.name)} has no favored class option for ${esc(fav.name)}.</p>`}
    <div class="slot-buttons"><span class="muted">Every level:</span>
      <button type="button" data-favored-all="hp">+1 hit point</button>
      <button type="button" data-favored-all="skill">+1 skill rank</button>
      ${option ? '<button type="button" data-favored-all="option">Racial option</button>' : ''}</div>`;
}

// A class in a popup: book, hit die, skill ranks, alignment, starting wealth, class skills, a prestige class's
// requirements, and its level table (base attack bonus, saves, features) with the levels you have marked.
function popClass(id) {
  const c = data.classes.find(x => x.id === id);
  if (!c) return;
  const mine = view.counts.find(e => e.cls.id === id)?.level || 0;
  const req = prestigeNow(c);
  const reqHtml = req ? `<h3>Requirements ${STATUS_ICON[req.status]} ${esc(STATUS_WORD[req.status])}</h3>
      <ul class="prereqs">${req.parts.map(x => `<li>${STATUS_ICON[x.status]} ${esc(x.why)}</li>`).join('')}</ul>`
    : c.category === 'prestige' && c.requirements ? `<h3>Requirements</h3>${paragraphs(Array.isArray(c.requirements) ? c.requirements.map(r => r.text || r).join('\n\n') : String(c.requirements))}` : '';
  const total = state.classLevels.length;
  openDetail(c.name, `<p class="hint">${esc(c.category)} class · ${esc(sourceText(c))}${mine ? ` · you have ${mine} level${mine === 1 ? '' : 's'}` : ''}</p>
    ${paragraphs(c.summary || c.role || '')}
    ${facts([['Hit die', c.hit_die], ['Skill ranks per level', `${c.skill_ranks_per_level} + Int modifier`], ['Alignment', c.alignment || null],
             ['Starting wealth', c.starting_wealth?.dice ? `${c.starting_wealth.dice} (average ${c.starting_wealth.average_gp} gp${startingGold(c, data.classes, true) !== c.starting_wealth.average_gp ? `, most ${startingGold(c, data.classes, true)} gp` : ''})` : null],
             ['Class skills', (c.class_skills || []).map(s => s.skill).join(', ') || null]])}
    ${c.starting_wealth?.dice ? `<label class="check-row"><input type="checkbox" data-max-gold="${esc(c.id)}"${state.houseRules.maxGold ? ' checked' : ''}> Max starting gold for this character
      (the Max Starting Gold house rule: the most the roll gives)</label>` : ''}
    ${reqHtml}
    <h3>Level table</h3>
    ${classTableHtml(c, mine)}
    ${mine ? '<p class="hint">Your levels are shaded. Tap a feature in the class\u2019s section to read it.</p>' : ''}
    ${c.custom && c.features.length ? `<h3>Features</h3>${c.features.map(f => `<p><b>${esc(f.name)}</b> (level ${c.progression.find(r => r.special.includes(f.name))?.level || '?'}) ${esc(f.text === f.name ? '' : f.text)}</p>`).join('')}` : ''}`,
    [...(total < 20 ? [{ label: `Add a level of ${c.name}`, primary: true, run: () => update({ classLevels: [...state.classLevels, id] }) }] : []),
     ...(mine && total > 1 ? [{ label: `Remove a ${c.name} level`, run: () => {
       const i = state.classLevels.lastIndexOf(id);
       update({ classLevels: state.classLevels.filter((_, j) => j !== i), favoredPicks: state.favoredPicks.filter((_, j) => j !== i) });
     } }] : []),
     ...(c.custom ? [{ label: 'Change it', run: () => {
       const d = state.customClasses.find(x => x.id === id);
       if (!d) return;
       ccDraft = structuredClone(d); classCustomOpen = true; showTab('classes'); render();
       $('class-add-buttons').scrollIntoView({ block: 'start' });
     } }] : [])]);
}

// Favored class bonuses in a popup: what's chosen at each favored class level, what it all adds up to, and every
// favored class option the race has.
function popFavored() {
  const fav = view.classes.find(c => c.id === view.favoredClassId);
  if (!fav) return;
  const picks = view.favoredPicks.map((p, i) => [i + 1, p]).filter(([, p]) => p);
  const option = favoredOption(view.race, fav);
  const n = k => picks.filter(([, p]) => p === k).length;
  const label = { hp: '+1 hit point', skill: '+1 skill rank', option: 'racial option' };
  const optTotal = option && n('option') ? favoredOptionTotal(option, n('option')) : '';
  openDetail(`Favored class: ${fav.name}`, `
    <p>Each level you take in your favored class gives one extra: +1 hit point, +1 skill rank, or your race's option for
      that class. Other classes' levels give none.</p>
    <table class="skill-why"><tbody>${picks.map(([lv, p]) => `<tr><td>Level ${lv}</td><td>${esc(label[p])}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td><b>In all</b></td><td><b>${esc([n('hp') && `+${n('hp')} hit points`, n('skill') && `+${n('skill')} skill ranks`,
        n('option') && `racial option ×${n('option')}${optTotal ? ` (${optTotal})` : ''}`].filter(Boolean).join(', ') || 'none yet')}</b></td></tr></tfoot></table>
    ${option ? `<p><b>${esc(view.race.name)} option for ${esc(fav.name)}:</b> ${esc(option.text)}</p>`
      : `<p class="hint">${esc(view.race.name)} has no favored class option for ${esc(fav.name)}.</p>`}
    <details class="rules"><summary>Every ${esc(view.race.name)} favored class option (${(view.race.favored_class_options || []).length})</summary>
      <ul class="plain-list">${(view.race.favored_class_options || []).map(o => `<li><b>${esc(o.class)}:</b> ${esc(o.text)}</li>`).join('')}</ul></details>`);
}

// The domains a class has, one line each for the printed sheet: powers (with the level they start at) and spells.
function domainLines(clsId) {
  if (clsId === 'druid' && state.natureBond !== 'domain') return ['Nature bond: animal companion'];
  return (state.domains[clsId] || []).map(id => data.domainsById.get(id)).filter(Boolean).map(d => {
    const g = domainGrants(d, data.domainsById);
    const powers = g.powers.map(p => p.level ? `${p.name} (${ordinal(p.level)})` : p.name).join(', ');
    const spells = clsId === 'inquisitor' ? '' : Object.entries(g.spells).sort((a, b) => a[0] - b[0]).map(([lv, n]) => `${lv}: ${n}`).join(', ');
    return `${d.name}${d.kind === 'inquisition' ? ' inquisition' : ' domain'}: ${powers}${spells ? `. Spells ${spells}` : ''}`;
  });
}

// One-time choices that shape a class (data/class-paths.json, and bloodlines.json made to look the same at load): a
// sorcerer's or bloodrager's bloodline, a wizard's arcane school, a witch's patron, a shaman's spirit, a cavalier's or
// samurai's order, a summoner's eidolon. state.paths holds them by "class|kind" ("wizard|school" -> record id), and a
// wizard's opposition schools as "wizard|opposition" -> [school names].
const PATH_RULES = {
  sorcerer: [{ kind: 'bloodline', label: 'Bloodline', plural: 'bloodlines' }],
  bloodrager: [{ kind: 'bloodline', label: 'Bloodline', plural: 'bloodlines' }],
  wizard: [{ kind: 'school', label: 'Arcane school', plural: 'arcane schools' }],
  witch: [{ kind: 'patron', label: 'Patron', plural: 'patrons' }],
  shaman: [{ kind: 'spirit', label: 'Spirit', plural: 'spirits' }],
  cavalier: [{ kind: 'order', label: 'Order', plural: 'orders' }],
  samurai: [{ kind: 'order', label: 'Order', plural: 'orders' }],
  summoner: [{ kind: 'base-form', label: 'Eidolon base form', plural: 'base forms' }],
  'summoner-unchained': [{ kind: 'eidolon-subtype', label: 'Eidolon subtype', plural: 'eidolon subtypes' },
                         { kind: 'base-form', label: 'Eidolon base form', plural: 'base forms' }],
};
// Variant channeling: an optional choice (standard channel energy otherwise) for the classes whose channeling serves a deity.
const VARIANT_CHANNELING = { kind: 'variant-channeling', label: 'Variant channeling', plural: 'variant channelings', optional: true, none: 'Standard channel energy',
  note: 'Optional (Ultimate Magic): chosen once, after one part of your deity’s portfolio. Healing heals half as much but adds the effect; harming deals half damage but adds the effect (a save negates the effect only). A channel bonus or penalty is 1, 2 at 5th level and +1 every 5 levels after (5 at most). Paladins and warpriests can use it if they serve a deity, oracles with the Life mystery.' };
for (const cid of ['cleric', 'warpriest', 'paladin', 'oracle']) PATH_RULES[cid] = [...(PATH_RULES[cid] || []), VARIANT_CHANNELING];
// Arcane bond (wizard): a bonded object or a familiar (data/familiars.json); a witch's familiar. A familiar's master bonus
// (a cat's +3 Stealth...) is counted while it's within a mile, which the app assumes.
PATH_RULES.wizard = [{ kind: 'arcane-bond', kinds: ['arcane-bond', 'familiar'], label: 'Arcane bond', plural: 'arcane bonds',
  note: 'A bonded object (cast one spell a day from your spellbook through it) or a familiar (it gives you its master bonus while within a mile).' },
  ...PATH_RULES.wizard];
PATH_RULES.witch = [{ kind: 'familiar', label: 'Familiar', plural: 'familiars', note: 'Your familiar stores your spells; it also gives you its master bonus while within a mile.' },
  ...PATH_RULES.witch];
// A ranger's combat style (chosen at 2nd level): its feats are the ones his combat style feat slots take.
PATH_RULES.ranger = [{ kind: 'combat-style', label: 'Combat style', plural: 'combat styles', fromLevel: 2,
  note: 'Chosen at 2nd level. Combat style feats (2nd, 6th, 10th, 14th and 18th level) come from its list, without their prerequisites; the list grows at 6th and 10th level.' }];
// The kineticist's elements (data/kineticist-elements.json): the elemental focus at 1st level, an expanded element at 7th
// and 15th (the same one again for its composite blasts, or a new one).
PATH_RULES.kineticist = [
  { kind: 'element', label: 'Elemental focus', plural: 'elements',
    note: 'Your primary element: its simple blast(s), its defense at 2nd level, its class skills and its wild talents.' },
  { kind: 'element', slot: 'element2', label: 'Expanded element', plural: 'elements', fromLevel: 7,
    note: '7th level: a new element (its blasts and wild talents), or your primary element again (its composite blasts).' },
  { kind: 'element', slot: 'element3', label: 'Second expanded element', plural: 'elements', fromLevel: 15,
    note: '15th level: another element, or one you have again for its composite blasts.' }];
// The kineticist's chosen elements, primary first ([] for others).
const kineticElements = () => ['element', 'element2', 'element3'].map(s => pathOf('kineticist', s)).filter(Boolean);

// The class table entries a choice fills in: with its name, its power(s) at that level, or its spell at that level.
const PATH_ENTRIES = {
  bloodline: { bloodline: 'name', 'bloodline power': 'powers', 'bloodline spell': 'spell' },
  school: { 'arcane school': 'name' },
  spirit: { spirit: 'powers', 'spirit (greater)': 'powers', 'spirit (true)': 'powers', manifestation: 'powers' },
  order: { order: 'name', 'order ability': 'powers' },
  'arcane-bond': { 'arcane bond': 'name' },
  familiar: { "witch's familiar": 'name' },
  'eidolon-subtype': { eidolon: 'name' },
};
// What a choice's bonus spells are called, and when they come: [title, note].
const PATH_SPELLS = {
  bloodline: (x, cls) => [`${x.name} bloodline spells`, `added to your spells known at these ${cls.name.toLowerCase()} levels`],
  patron: (x, cls) => [`${x.name} patron spells`, `added to your spells known at these ${cls.name.toLowerCase()} levels`],
  spirit: x => [`${x.name} spirit magic spells`, 'one spirit magic slot of each spell level, for these spells'],
};
// The eight schools a specialist wizard picks two opposition schools from.
const CLASSIC_SCHOOLS = ['Abjuration', 'Conjuration', 'Divination', 'Enchantment', 'Evocation', 'Illusion', 'Necromancy', 'Transmutation'];
// Crossblooded archetypes (sorcerer, bloodrager): a second bloodline, a choice of power at each power level, both
// bloodlines' class skills, arcana and bonus feats, -2 on Will saves (the sorcerer also knows one fewer spell a level).
const CROSSBLOODED = { sorcerer: 'sorcerer-crossblooded', bloodrager: 'bloodrager-crossblooded-rager' };
const isCrossblooded = cid => !!CROSSBLOODED[cid] && (state.archetypes[cid] || []).includes(CROSSBLOODED[cid]);
// A class's one-time choices, each kept under "class|slot" (the slot is the kind, or "bloodline2" for the second bloodline).
const rulesFor = cid => [...(PATH_RULES[cid] || []),
  ...(isCrossblooded(cid) ? [{ kind: 'bloodline', slot: 'bloodline2', label: 'Second bloodline', plural: 'bloodlines' }] : []),
  ...(cid === 'sorcerer' && arcaneSorcerer() ? [SORCERER_BOND] : [])];
// A sorcerer of the Arcane bloodline gets an arcane bond at 1st level, as a wizard (Core Rulebook, Arcane bloodline).
const SORCERER_BOND = { kind: 'arcane-bond', kinds: ['arcane-bond', 'familiar'], label: 'Arcane bond', plural: 'arcane bonds',
  note: 'Arcane bloodline: an arcane bond as a wizard of your sorcerer level (your sorcerer and wizard levels stack for it).' };
const arcaneSorcerer = () => ['sorcerer|bloodline', 'sorcerer|bloodline2'].some(k => state.paths[k] === 'sorcerer-arcane');
const slotOf = rule => rule.slot || rule.kind;
const pathOf = (cid, slot) => data.pathsById.get(state.paths[`${cid}|${slot}`]) || null;
const pathsFor = cid => rulesFor(cid).map(rule => ({ rule, path: pathOf(cid, slotOf(rule)) }));

// A crossblooded character's power levels (both bloodlines') and the powers open at one: the new ones and earlier ones
// not taken at another level. Picks: state.paths["class|crosspower"] = { level: "bloodline id|power name" }.
function crossPowerLevels(cid) {
  const both = [pathOf(cid, 'bloodline'), pathOf(cid, 'bloodline2')];
  return both.every(Boolean) ? [...new Set(both.flatMap(b => b.powers.map(p => p.level)))].sort((a, b) => a - b) : [];
}
const crossPicks = cid => state.paths[`${cid}|crosspower`] || {};
function crossPowerOptions(cid, level) {
  const picks = crossPicks(cid);
  const takenElsewhere = new Set(Object.entries(picks).filter(([lv]) => Number(lv) !== level).map(([, v]) => v));
  return [pathOf(cid, 'bloodline'), pathOf(cid, 'bloodline2')].flatMap(b => b.powers.filter(p => p.level <= level)
    .map(p => ({ value: `${b.id}|${p.name}`, bloodline: b, power: p, isNew: p.level === level })))
    .filter(o => !takenElsewhere.has(o.value));
}
const crossPower = value => {
  const [id, name] = String(value || '').split('|');
  const b = data.pathsById.get(id);
  const p = b?.powers.find(x => x.name === name);
  return p ? { bloodline: b, power: p } : null;
};
// A specialist's own classic school (a focused school's is its school's); null for universalists and elemental schools.
const classicSchool = path => [path?.name, path?.parent].find(n => CLASSIC_SCHOOLS.includes(n)) || null;
// Thassilonian specialist (wizard archetype, Inner Sea Magic): the seven sin schools, each a classic school with two
// prohibited schools fixed by it (their spells can't be prepared); two extra spell slots a level for the school's spells.
const THASSILONIAN = { Abjuration: ['Envy', ['Evocation', 'Necromancy']], Necromancy: ['Gluttony', ['Abjuration', 'Enchantment']],
  Transmutation: ['Greed', ['Enchantment', 'Illusion']], Enchantment: ['Lust', ['Necromancy', 'Transmutation']],
  Illusion: ['Pride', ['Conjuration', 'Transmutation']], Conjuration: ['Sloth', ['Evocation', 'Illusion']],
  Evocation: ['Wrath', ['Abjuration', 'Conjuration']] };
const isThassilonian = cid => cid === 'wizard' && (state.archetypes.wizard || []).includes('wizard-thassilonian-specialist');
// A wizard's opposition schools: chosen, or a Thassilonian specialist's prohibited schools.
const oppositionOf = cid => (isThassilonian(cid) ? THASSILONIAN[pathOf(cid, 'school')?.name]?.[1] || [] : state.paths[`${cid}|opposition`] || []);

// The chosen choices' class skills (bloodlines, orders), as a class record for classSkillTest. "Knowledge (any one)"
// isn't counted (the player picks it; the Details says so).
function pathSkills() {
  // (A martial disciple's disciplines make their associated skills class skills.)
  const discSkills = (view.initiators || []).flatMap(x => x.disciplines.flatMap(d => data.disciplines.find(y => y.name === d)?.skills || []));
  const skills = [...view.classes.flatMap(c => pathsFor(c.id).flatMap(({ path }) => path?.class_skills || [])), ...discSkills]
    .filter(s => !/any one/i.test(s)).map(s => s.replace(/\((\w)/, (m, c) => `(${c.toLowerCase()}`));
  return { id: 'class-paths', class_skills: skills.map(skill => ({ skill })) };
}

// A class table entry a choice fills in ("Bloodline power" at 3rd: that level's power; "Order ability": the order's;
// "arcane school": the school). { name, text } or null.
function pathEntry(cid, level, entry) {
  const e = entry.toLowerCase();
  if (isCrossblooded(cid) && crossPowerLevels(cid).length && ['bloodline power', 'bloodline spell'].includes(e)) {
    const both = [pathOf(cid, 'bloodline'), pathOf(cid, 'bloodline2')];
    if (e === 'bloodline spell') {
      const sp = both.map(b => b.spells.find(x => x.level === level)).filter(Boolean);
      return sp.length ? { name: sp.map(x => x.name).join(' or '), text: `A crossblooded character learns one of these at ${ordinal(level)} level: ${sp.map(x => x.name).join(' or ')} (or a lower-level bonus spell not yet chosen).` } : null;
    }
    const pick = crossPower(crossPicks(cid)[level]);
    if (pick) return { name: pick.power.name, text: `${pick.power.name} (${pick.bloodline.name}): ${pick.power.text}` };
    const ps = both.flatMap(b => b.powers.filter(x => x.level === level));
    return ps.length ? { name: `${ps.map(x => x.name).join(' or ')} (not chosen)`, text: ps.map(x => `${x.name}: ${x.text}`).join('\n\n') } : null;
  }
  for (const { rule, path } of pathsFor(cid)) {
    const how = path && PATH_ENTRIES[rule.kind]?.[e];
    if (how === 'name') return { name: path.name, text: path.text || `${rule.label}: ${path.name}.` };
    if (how === 'powers') {
      const ps = path.powers.filter(x => x.level === level);
      if (ps.length) return { name: ps.map(x => x.name).join(', '), text: ps.map(x => `${x.name}: ${x.text}`).join('\n\n') };
    }
    if (how === 'spell') {
      const sp = path.spells.find(x => x.level === level);
      if (sp) return { name: sp.name, text: `Your ${path.name} ${rule.label.toLowerCase()} adds ${sp.name} to your spells known at ${ordinal(level)} level.` };
    }
  }
  return null;
}

// How many choices a class still has to make at its level: its bloodline, school (and opposition schools), patron,
// spirit, order or eidolon, its mystery, and empty class choice picks.
function choicesLeft(cls, level) {
  const { slots } = classChoiceSlots(cls.id, level);
  let n = slots.filter(s => !s.replacedBy && !state.talents[s.id]).length;
  for (const { rule, path } of pathsFor(cls.id)) if (!path && !rule.optional && !(rule.fromLevel > level)) n++;
  if (classicSchool(pathOf(cls.id, 'school')) && !isThassilonian(cls.id) && (state.paths[`${cls.id}|opposition`] || []).length < 2) n++;
  if (isThassilonian(cls.id) && !THASSILONIAN[pathOf(cls.id, 'school')?.name]) n++;
  if (isCrossblooded(cls.id)) n += crossPowerLevels(cls.id).filter(lv => lv <= level && !crossPower(crossPicks(cls.id)[lv])).length;
  if (slots.some(s => s.rule.needs === 'mystery') && !state.mystery) n++;
  // Domains not chosen yet (a druid's only with a domain nature bond), and a deity.
  const dom = DOMAIN_CLASSES[cls.id];
  if (dom && !(dom.natureBond && state.natureBond !== 'domain')) n += Math.max(0, dom.count - (state.domains[cls.id] || []).filter(id => data.domainsById.has(id)).length);
  if (DEITY_CLASSES.includes(cls.id) && !state.deity) n++;
  if (cls.id === 'warpriest') n += Math.max(0, 2 - state.blessings.length);
  return n;
}

// A class's one-time choices (Classes card): a list for each, Details for the chosen one, its powers by level (the ones
// not reached yet grayed), every option with its own Details, and a specialist wizard's two opposition schools.
function pathPicker(cls, level, openFeatures) {
  const cross = isCrossblooded(cls.id);
  return pathsFor(cls.id).map(({ rule, path }) => {
    const key = `${cls.id}|${slotOf(rule)}`;
    const thass = rule.kind === 'school' && isThassilonian(cls.id);
    const all = data.paths.filter(x => (rule.kinds || [rule.kind]).includes(x.kind) && x.classes.includes(cls.id)
      && (!x.improved || view.haveFeats.includes('Improved Familiar') || state.paths[`${cls.id}|${slotOf(rule)}`] === x.id)
      && (!thass || (!x.parent && THASSILONIAN[x.name])));
    const label = x => (thass ? `${THASSILONIAN[x.name][0]} (${x.name})`
      : x.parent ? `${x.name} (${x.parent})` : x.improved ? `${x.name} (improved familiar, caster level ${x.min_level})` : x.name);
    const browseKey = `pbrowse-${key}`;
    const own = classicSchool(path);
    const opp = state.paths[`${cls.id}|opposition`] || [];
    const oppPick = rule.kind !== 'school' || !path ? ''
      : thass ? (THASSILONIAN[path.name] && !path.parent
        ? `<p class="hint"><b>${esc(THASSILONIAN[path.name][0])}</b>: prohibited schools ${esc(THASSILONIAN[path.name][1].join(' and '))} (you can't prepare
            their spells). Two extra spell slots of each level, both for the same ${esc(path.name.toLowerCase())} spell.</p>`
        : '<p class="warning">A Thassilonian specialist needs one of the seven sin schools: choose it above.</p>')
      : own ? `<div class="mystery-pick">${[0, 1].map(i => `<label class="row-label">Opposition school ${i + 1}
          <select data-opposition="${esc(cls.id)}" data-index="${i}"><option value="">Choose…</option>${CLASSIC_SCHOOLS.filter(n => n !== own && (n === opp[i] || !opp.includes(n)))
            .map(n => `<option${n === opp[i] ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`).join('')}</div>
          <p class="hint">Preparing a spell from an opposition school uses two spell slots of that level.</p>`
      : `<p class="hint">${path.name === 'Universalist' || path.parent === 'Universalist' ? 'A universalist has no opposition schools.'
          : 'An elemental school has its opposed element as its opposition school (see Details).'}</p>`;
    return `<div class="talents"><h4>${esc(rule.label)}</h4><div class="mystery-pick"><label class="row-label">${esc(rule.label)} <select data-path="${esc(key)}">
        <option value="">${esc(rule.none || `Choose your ${rule.label.toLowerCase()}…`)}</option>${all.map(x => `<option value="${esc(x.id)}"${path?.id === x.id ? ' selected' : ''}>${esc(label(x))}</option>`).join('')}</select></label>
        ${path ? `<button type="button" class="skill-details q-details" data-path-pop="${esc(path.id)}" data-path-key="${esc(key)}" title="Details" aria-label="Details">?</button>` : ''}</div>
      ${rule.note ? `<p class="hint">${esc(rule.note)}</p>` : ''}
      ${oppPick}
      ${path?.powers.length && !(cross && rule.kind === 'bloodline') ? `<ul class="talent-slots">${path.powers.map(x => `<li${x.level > level ? ' class="replaced"' : ''}><span class="muted">${esc(ordinal(x.level))}</span>
          ${x.level <= level ? `<b>${esc(x.name)}</b>` : `<span class="muted">${esc(x.name)}</span>`}</li>`).join('')}</ul>` : ''}
      ${cross && rule.slot === 'bloodline2' ? crossPowerPicker(cls, level) : ''}
      <details class="arch-feature arch-browse" data-key="${esc(browseKey)}"${openFeatures?.has(browseKey) ? ' open' : ''}>
        <summary>Browse all ${all.length} ${esc(rule.plural)}</summary>
        <ul class="pick-list">${all.map(x => {
          const mine = x.id === path?.id;
          return `<li class="with-details"><button type="button" data-path-pop="${esc(x.id)}" data-path-key="${esc(key)}"${mine ? ' class="mine"' : ''}>${mine ? '<span class="status met">✓</span>' : ''}${esc(label(x))}
              <small>${esc(x.source)}</small></button>
            <button type="button" class="skill-details q-details" data-path-pop="${esc(x.id)}" data-path-key="${esc(key)}" aria-label="${esc(x.name)} in a popup" title="Details">?</button></li>`;
        }).join('')}</ul></details></div>`;
  }).join('');
}

// A crossblooded character's bloodline powers: at each power level reached, one of the two new powers or an earlier one
// not taken yet; later levels show the two to come.
function crossPowerPicker(cls, level) {
  const levels = crossPowerLevels(cls.id);
  if (!levels.length) return '<p class="hint">Crossblooded: choose both bloodlines, then a bloodline power at each power level.</p>';
  const picks = crossPicks(cls.id);
  return `<h4>Bloodline powers (crossblooded: one at each power level)</h4><ul class="talent-slots">${levels.map(lv => {
    if (lv > level) {
      const both = [pathOf(cls.id, 'bloodline'), pathOf(cls.id, 'bloodline2')].flatMap(b => b.powers.filter(p => p.level === lv).map(p => p.name));
      return `<li class="replaced"><span class="muted">${esc(ordinal(lv))}</span> <span class="muted">${esc(both.join(' or '))}</span></li>`;
    }
    const opts = crossPowerOptions(cls.id, lv);
    return `<li><span class="muted">${esc(ordinal(lv))}</span> <select data-cross-power="${esc(cls.id)}" data-level="${lv}" aria-label="Bloodline power at ${esc(ordinal(lv))} level">
      <option value="">Choose a power…</option>${opts.map(o => `<option value="${esc(o.value)}"${picks[lv] === o.value ? ' selected' : ''}>${esc(o.power.name)} (${esc(o.bloodline.name)}${o.isNew ? '' : `, ${ordinal(o.power.level)} level`})</option>`).join('')}</select></li>`;
  }).join('')}</ul>
  <p class="hint">Bonus spells: at each bonus spell level you learn one of the two bloodlines' spells (or a lower-level one not yet chosen). Both
    bloodlines' arcana and class skills count, and bloodline feats come from both lists.</p>`;
}

// One option in a popup: book, text, class skills, bonus spells, hexes, its other facts and each power (by level), with
// Choose or Remove for the class it was opened from (`key` "cavalier|order").
function popPath(id, key) {
  const b = data.pathsById.get(id);
  if (!b) return;
  const [cid, slot] = key.split('|');
  const rule = rulesFor(cid).find(r => slotOf(r) === slot);
  const kind = rule?.kind || slot;
  const cls = data.classes.find(c => c.id === cid);
  const mine = state.paths[key] === b.id;
  const spells = b.spells.map(x => `${x.name} (${ordinal(x.level)})`).join(', ');
  const remove = () => {
    const x = { ...state.paths };
    delete x[key];
    if (kind === 'school') delete x[`${cid}|opposition`];
    update({ paths: x });
  };
  openDetail(`${b.name}${rule ? ` ${rule.label.toLowerCase().replace(/^eidolon /, '')}` : ''}`, `<p class="hint">${esc(cls?.name || cid)} ${esc(rule?.label.toLowerCase() || kind)} · ${esc(b.source)}${b.parent ? ` · focused school of ${esc(b.parent)}` : ''}${mine ? ` · your ${esc(rule?.label.toLowerCase() || kind)}` : ''}</p>
    ${paragraphs(b.text || '')}
    ${rule?.note ? `<p class="hint">${esc(rule.note)}</p>` : ''}
    ${facts([['Class skills', b.class_skills.join(', ') || null],
             [b.spells_by === 'spell' ? 'Spells (by spell level)' : 'Bonus spells (by class level)', spells || null],
             ['Hexes', b.hexes.join(', ') || null], ...b.facts])}
    ${b.class_skills.some(x => /any one/i.test(x)) ? '<p class="hint">Pick the Knowledge skill yourself: the app doesn\u2019t count it as a class skill.</p>' : ''}
    ${b.powers.length ? `<h3>Powers</h3>
    <ul class="plain-list">${b.powers.map(x => `<li><details><summary><b>${esc(x.name)}</b> <small class="muted">${esc(ordinal(x.level))} level</small></summary>
      ${paragraphs(x.text)}</details></li>`).join('')}</ul>` : ''}`,
    mine ? [{ label: 'Remove it', run: remove }]
         : [{ label: `Choose ${b.name}`, primary: true, run: () => update({ paths: { ...state.paths, [key]: b.id } }) }]);
}

function popBlessing(id) {
  const b = data.blessingsById.get(id);
  if (b) openDetail(`${b.name} blessing`, `<p class="hint">${esc(b.source)} · deities: ${esc(b.deities || '—')}</p>
    ${b.minor ? `<h3>${esc(b.minor.name)} (minor, 1st level)</h3>${paragraphs(b.minor.text)}` : ''}
    ${b.major ? `<h3>${esc(b.major.name)} (major, 10th level)</h3>${paragraphs(b.major.text)}` : ''}`);
}

// The deity, as a button that opens the deity search (popDeityPicker): "Deity: Iomedae (LG)" or "Choose a deity".
function deityButton() {
  const g = data.deitiesById.get(state.deity);
  const now = g ? `${g.name} (${g.alignment})` : state.deity === NO_DEITY ? 'No deity: an ideal' : '';
  return `<span class="row-label">Deity <button type="button" class="deity-choose" data-deity-choose>${now ? esc(now) : 'Choose a deity…'}</button></span>`;
}

// Search the deities: by name, title, areas of concern, domains, favored weapon or pantheon, and by alignment; each with
// Choose and Details. Also "No deity" (an ideal or philosophy) and, when one is chosen, None.
function popDeityPicker(q = '', align = '') {
  openDetail('Choose a deity', `<div class="addfx-pop deity-pop">
    <div class="addfx-find"><input type="search" data-deity-q value="${esc(q)}" placeholder="Search: Iomedae, sun, healing, longsword…" aria-label="Search deities">
      <select data-deity-align aria-label="Alignment"><option value="">Any alignment</option>
        ${[...ALIGNMENTS.map(([a, n]) => [a, n]), ['Unaligned', 'Unaligned']].map(([a, n]) => `<option value="${a}"${a === align ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div>
    <ul class="addfx-list">${deityList(q, align)}</ul>
    <p><button type="button" data-deity-set="${NO_DEITY}">No deity: an ideal or philosophy</button>
      ${state.deity ? ' <button type="button" data-deity-set="">No deity chosen</button>' : ''}</p></div>`, []);
  setTimeout(() => $('detail-body').querySelector('[data-deity-q]')?.focus(), 0);
}
function deityList(q, align) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const list = data.deities.filter(g => (!align || g.alignment === align) && words.every(w =>
    [g.name, g.title, g.concerns, g.pantheon, g.weapon, ...(g.domains || []), ...(g.subdomains || [])].join(' ').toLowerCase().includes(w)));
  const shown = list.slice(0, 150);
  return shown.map(g => `<li><span><b>${esc(g.name)}</b> <small class="muted">${esc([g.alignment, g.title, g.concerns].filter(Boolean).join(' · '))}</small></span>
      ${g.id === state.deity ? '<span class="muted">chosen ✓</span>' : `<button type="button" data-deity-set="${esc(g.id)}">Choose</button>`}
      <button type="button" class="skill-details q-details" data-deity-pop="${esc(g.id)}" aria-label="${esc(g.name)}: details" title="Details">?</button></li>`).join('')
    + (list.length > shown.length ? `<li class="hint">${list.length - shown.length} more: type to narrow the list.</li>` : '')
    + (list.length ? '' : '<li class="hint">No deity matches: try another word.</li>');
}

// Alignment and deity (Build tab, under the race): for every character; the classes' alignment rules (a paladin is
// lawful good, a monk lawful, a cleric within one step of her deity) with a button to fix it when only one will do.
// The deity is the same one the Classes tab's picker sets for a cleric, warpriest or inquisitor.
// Build tab, Character card: race and class at a glance (buttons to their places) and the details. Player, campaign and
// homeland are remembered for the next character (this device only); gender is a choice; height and weight are wheels,
// with Roll on Paizo's Random Height & Weight table for the race (and the male or female row). A text box saves when you
// leave it, so the page isn't redrawn while you type.
const TEXT_DETAILS = [['player', 'Player'], ['campaign', 'Campaign'], ['homeland', 'Homeland'], ['age', 'Age'], ['hair', 'Hair'], ['eyes', 'Eyes'], ['skin', 'Skin']];
const REMEMBERED = ['player', 'campaign', 'homeland'];
const REMEMBER_KEY = 'pf1e-builder-details';
function remembered() {
  try { const r = JSON.parse(localStorage.getItem(REMEMBER_KEY) || '{}'); return r && typeof r === 'object' ? r : {}; } catch { return {}; }
}
function remember(details) {
  try {
    const r = remembered();
    for (const k of REMEMBERED) if (details[k]) r[k] = details[k];
    localStorage.setItem(REMEMBER_KEY, JSON.stringify(r));
  } catch { /* private window: nothing remembered */ }
}
function tidyDetails(saved) {
  const d = saved && typeof saved === 'object' ? saved : {};
  const out = {};
  for (const [k] of TEXT_DETAILS) if (typeof d[k] === 'string' && d[k].trim()) out[k] = d[k].slice(0, 80);
  if (GENDERS.some(([g]) => g === d.gender)) out.gender = d.gender;
  // Older saves typed gender: Male/Female become the choice, anything else is Other with its words.
  else if (typeof d.gender === 'string' && d.gender.trim()) {
    const g = d.gender.trim().toLowerCase();
    if (['male', 'm', 'man'].includes(g)) out.gender = 'male';
    else if (['female', 'f', 'woman'].includes(g)) out.gender = 'female';
    else { out.gender = 'other'; out.genderText = d.gender.trim().slice(0, 40); }
  }
  if (out.gender === 'other' && typeof d.genderText === 'string' && d.genderText.trim()) out.genderText = d.genderText.slice(0, 40);
  if (['male', 'female'].includes(d.table)) out.table = d.table;
  if (AGE_GROUPS.some(([g]) => g === d.ageGroup)) out.ageGroup = d.ageGroup;
  // Height in inches and weight in pounds (older saves typed them).
  const h = Number.isInteger(d.heightIn) ? d.heightIn : parseHeight(d.height);
  if (h && h >= 12 && h <= 131) out.heightIn = h;
  const w = Number.isInteger(d.weightLb) ? d.weightLb : parseWeight(d.weight);
  if (w && w >= 1 && w <= 2000) out.weightLb = w;
  if (typeof d.story === 'string' && d.story.trim()) out.story = d.story.slice(0, 5000);
  return out;
}
// Fills an empty player, campaign or homeland from the remembered ones.
function withRemembered(details) {
  const r = remembered();
  const out = { ...details };
  for (const k of REMEMBERED) if (!out[k] && typeof r[k] === 'string' && r[k].trim()) out[k] = r[k].slice(0, 80);
  return out;
}
// The table row to roll on: the gender's, or for nonbinary and other the row chosen beside Roll.
function detailsRow() {
  const d = state.details || {};
  const g = ['male', 'female'].includes(d.gender) ? d.gender : d.table || 'female';
  return heightRow(data.heights, state.race, g);
}
// Random starting age: the race's row and the first class's group (a class the table doesn't name rolls as the group
// chosen under the details, Self-Taught until one is). null without a table for the race.
function ageRoll() {
  const row = ageRow(data.ages, state.race);
  if (!row) return null;
  const cls = view.counts[0]?.cls || null;
  const official = cls ? ageGroup(data.ages, cls.id) : null;
  return { row, cls, official, group: official || state.details?.ageGroup || 'self_taught' };
}
function renderDetails() {
  const race = data.races.find(r => r.id === state.race);
  const cls = view.counts.map(e => `${e.cls.name} ${e.level}`).join(' / ');
  $('details-who').innerHTML = `<b>${esc(state.name || 'No name yet')}</b>
    <span>${esc(race?.name || '')} ${cls ? esc(cls) : '<span class="muted">no class yet</span>'}</span>
    <button type="button" data-details-go="classes">${cls ? 'Classes' : 'Choose a class'}</button>
    <button type="button" data-details-go="abilities">Ability scores</button>`;
  const box = $('char-details');
  // Redrawn only when something in it changed (not while typing, and not under a wheel being turned).
  const key = JSON.stringify([state.details, state.race, view.counts[0]?.cls.id || '']);
  if (box.dataset.key === key || document.activeElement?.closest?.('#char-details input, #char-details textarea')) return;
  box.dataset.key = key;
  const d = state.details || {};
  const row = detailsRow();
  const range = row && heightRange(row);
  const age = ageRoll();
  // Age, hair, eyes and skin end with a dice button: a random age from the table, a random color.
  const dice = k => k === 'age' ? (age ? 'Roll a starting age' : '') : k === 'hair' ? 'Random hair color' : k === 'eyes' ? 'Random eye color'
    : k === 'skin' ? 'Random skin tone' : '';
  const text = ([k, l]) => `<label>${l}<span class="detail-input"><input type="text" data-detail="${k}" value="${esc(d[k] || '')}" maxlength="80" autocomplete="off"
      ${REMEMBERED.includes(k) ? 'placeholder="Remembered" title="Remembered for your next character"' : ''}>${dice(k)
      ? `<button type="button" class="detail-dice" data-detail-random="${k}" title="${dice(k)}" aria-label="${dice(k)}">🎲</button>` : ''}</span></label>`;
  const ageCls = age?.cls ? esc(age.cls.name) : 'No class yet';
  const ageHint = age ? `<p class="hint">Age: ${esc(race.name)} adulthood ${age.row.adulthood} years, plus ${esc(age.row[age.group])}
      (${AGE_GROUPS.find(([g]) => g === age.group)[1]}${age.official ? `, as ${esc(age.cls.name)}` : ''}).</p>` : '';
  const ageChoice = age && !age.official ? `<label class="age-group">${ageCls}${age.cls ? " isn't in Paizo's age table" : ''}: roll age as
      <select data-detail="ageGroup">${AGE_GROUPS.map(([g, l]) => `<option value="${g}"${age.group === g ? ' selected' : ''}>${l}</option>`).join('')}</select></label>` : '';
  // Wheels: feet and inches, and pounds (a "—" at the top for not chosen).
  const h = d.heightIn;
  const ftVals = [['', '—'], ...Array.from({ length: 10 }, (_, i) => [i + 1, `${i + 1} ft.`])];
  const inVals = [['', '—'], ...Array.from({ length: 12 }, (_, i) => [i, `${i} in.`])];
  const wMax = race?.size === 'Large' ? 1500 : race?.size === 'Small' ? 250 : 600;
  const lbVals = [['', '—'], ...Array.from({ length: wMax / 5 }, (_, i) => [(i + 1) * 5, `${(i + 1) * 5} lbs.`])];
  // A rolled weight that isn't a multiple of 5 gets its own place in the list.
  if (d.weightLb && d.weightLb % 5) lbVals.splice(lbVals.findIndex(([v]) => v > d.weightLb), 0, [d.weightLb, `${d.weightLb} lbs.`]);
  box.innerHTML = `<div class="details-grid">
      ${TEXT_DETAILS.slice(0, 3).map(text).join('')}
      <label>Gender <select data-detail="gender"><option value="">—</option>${GENDERS.map(([g, l]) => `<option value="${g}"${d.gender === g ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      ${d.gender === 'other' ? `<label>Gender, in your words <input type="text" data-detail="genderText" value="${esc(d.genderText || '')}" maxlength="40" autocomplete="off"></label>` : ''}
      ${TEXT_DETAILS.slice(3).map(text).join('')}
    </div>
    ${d.ageRolled ? `<p class="hint">${esc(d.ageRolled)}</p>` : ageHint}${ageChoice}
    <div class="details-body">
      ${wheelHtml('heightFt', 'Height', ftVals, h ? Math.floor(h / 12) : '')}
      ${wheelHtml('heightIn', '&nbsp;', inVals, h ? h % 12 : '')}
      ${wheelHtml('weightLb', 'Weight', lbVals, d.weightLb ?? '')}
      <div class="details-roll">
        ${row ? `${!['male', 'female'].includes(d.gender) ? `<label>Roll on the <select data-detail="table">
            <option value="female"${(d.table || 'female') === 'female' ? ' selected' : ''}>female</option>
            <option value="male"${d.table === 'male' ? ' selected' : ''}>male</option></select> row</label>` : ''}
          <button type="button" class="primary" data-details-roll>Roll height and weight</button>
          <p class="hint">${esc(race.name)}${['male', 'female'].includes(row.gender) ? `, ${row.gender}` : ''}: ${esc(formatHeight(row.base_height))} + ${esc(row.dice)} in.;
            ${row.base_weight} lbs. + that roll × ${row.weight_multiplier} lbs. (${esc(formatHeight(range.height[0]))} to ${esc(formatHeight(range.height[1]))},
            ${range.weight[0]} to ${range.weight[1]} lbs.)</p>
          ${d.rolled ? `<p class="hint">${esc(d.rolled)}</p>` : ''}`
        : `<p class="hint">${race?.custom ? 'A custom race' : esc(race?.name || 'This race')} has no height and weight table: turn the wheels.</p>`}
      </div>
    </div>
    <label>Appearance and backstory <textarea data-detail="story" rows="4" maxlength="5000" placeholder="What they look like, where they come from, what they want">${esc(d.story || '')}</textarea></label>
    <p class="hint">These show on the Character tab.</p>`;
  startWheels(box, (k, v) => {
    const cur = state.details || {};
    const n = v === '' ? null : Number(v);
    let next = { ...cur, rolled: undefined };
    if (k === 'weightLb') next.weightLb = n ?? undefined;
    else {
      const ft = k === 'heightFt' ? n : cur.heightIn ? Math.floor(cur.heightIn / 12) : null;
      const inch = k === 'heightIn' ? n : cur.heightIn ? cur.heightIn % 12 : 0;
      next.heightIn = ft ? ft * 12 + (inch || 0) : undefined;
    }
    update({ details: { ...tidyDetails(next), ...(next.rolled ? { rolled: next.rolled } : {}) } });
  });
}
function initDetails() {
  $('details-who').addEventListener('click', e => { const b = e.target.closest('[data-details-go]'); if (b) showTab(b.dataset.detailsGo); });
  $('char-details').addEventListener('change', e => {
    const k = e.target.dataset.detail;
    if (!k) return;
    const details = tidyDetails({ ...state.details, [k]: e.target.value });
    if (REMEMBERED.includes(k)) remember(details);
    update({ details });
  });
  $('char-details').addEventListener('click', e => {
    const rnd = e.target.closest('[data-detail-random]')?.dataset.detailRandom;
    if (rnd === 'age') {
      const a = ageRoll();
      if (!a) return;
      const r = rollAge(a.row, a.group);
      update({ details: { ...tidyDetails({ ...state.details, age: String(r.age) }),
        ageRolled: `Rolled ${r.dice}: ${r.rolls.join(' + ')} = ${r.age - a.row.adulthood}, plus adulthood ${a.row.adulthood}, so ${r.age} years.` } });
      return;
    }
    if (rnd === 'hair' || rnd === 'eyes' || rnd === 'skin') {
      const list = rnd === 'hair' ? HAIR : rnd === 'eyes' ? EYES : SKIN;
      // Never the same color twice in a row.
      const pick = pickOne(list.filter(x => x !== state.details?.[rnd]));
      const { ageRolled, rolled } = state.details || {};
      update({ details: { ...tidyDetails({ ...state.details, [rnd]: pick }), ...(ageRolled ? { ageRolled } : {}), ...(rolled ? { rolled } : {}) } });
      return;
    }
    if (!e.target.closest('[data-details-roll]')) return;
    const row = detailsRow();
    if (!row) return;
    const r = rollHeightWeight(row);
    update({ details: { ...tidyDetails({ ...state.details, heightIn: r.height, weightLb: r.weight }),
      rolled: `Rolled ${row.dice}: ${r.dice.join(' + ')} = ${r.roll}, so ${formatHeight(r.height)} and ${r.weight} lbs.` } });
  });
}

function renderFaith() {
  const deity = data.deitiesById.get(state.deity) || null;
  const problems = alignmentProblems(state.alignment, view.counts.map(e => ({ id: e.cls.id, name: e.cls.name, alignment: e.cls.alignment })), deity);
  const focused = document.activeElement?.closest?.('#faith') ? document.activeElement.dataset.faith : null;
  $('faith').innerHTML = `<div class="faith-row">
      <label class="row-label">Alignment <select data-faith="alignment"><option value="">Choose…</option>
        ${ALIGNMENTS.map(([a, n]) => `<option value="${a}"${a === state.alignment ? ' selected' : ''}>${esc(n)} (${a})</option>`).join('')}</select></label>
      ${deityButton()}
      ${deity ? `<button type="button" class="skill-details q-details" data-deity-pop="${esc(deity.id)}" title="Details" aria-label="Details: ${esc(deity.name)}">?</button>` : ''}</div>
    ${problems.map(p => `<p class="warning">⚠ ${esc(p.text)}${p.fix ? ` <button type="button" data-faith-fix="${p.fix}">Make it ${esc(ALIGNMENT_NAMES[p.fix].toLowerCase())}</button>` : ''}</p>`).join('')}
    ${deity ? `<p class="hint">${esc(deity.name)}: ${esc(deity.alignment)}${deity.concerns ? ` · ${esc(deity.concerns)}` : ''}.</p>` : ''}`;
  if (focused) $('faith').querySelector(`[data-faith="${focused}"]`)?.focus();
}

// A deity's Details; from the deity search (back: the search to return to), with Choose and Back to the list.
function popDeity(id, back = null) {
  const g = data.deitiesById.get(id);
  if (g) openDetail(`${g.name}${g.title ? `, ${g.title}` : ''}`, `<p class="hint">${esc(g.source)}${g.pantheon ? ` · ${esc(g.pantheon)}` : ''}</p>
    ${facts([['Alignment', g.alignment], ['Areas of concern', g.concerns], ['Domains', g.domains.join(', ')], ['Subdomains', g.subdomains.join(', ')],
             ['Favored weapon', g.weapon], ['Symbol', g.symbol]])}`,
    back ? [...(g.id === state.deity ? [] : [{ label: `Choose ${g.name}`, primary: true, run: () => update({ deity: g.id }) }]),
            { label: 'Back to the list', run: () => popDeityPicker(back.q, back.align) }] : []);
}

// A class's choices for the Build tab, one row each with what its ? opens: [{ label, name, note, pop }] (pop: null for
// no popup). Archetypes, deity, mystery, bloodline / school / order... (with the powers reached), opposition schools,
// crossblooded powers, domains, blessings, each rage power, discovery, revelation... and archetype weapon choices.
function choiceItems(cid, level) {
  const out = [];
  const add = (label, name, pop = null, note = '') => out.push({ label, name, pop, note });
  for (const a of chosenArchetypes(cid)) add('Archetype', a.name, () => popArchetype(a.id, cid));
  if (DEITY_CLASSES.includes(cid) && state.deity) {
    const g = data.deitiesById.get(state.deity);
    add('Deity', g ? g.name : state.deity === NO_DEITY ? 'none (an ideal)' : state.deity, g ? () => popDeity(g.id) : null);
  }
  if (talentSlots(cid, level).some(s => s.rule.needs === 'mystery') && state.mystery) add('Mystery', state.mystery, () => popMystery(state.mystery));
  const cross = isCrossblooded(cid);
  const shownBasic = new Set();
  for (const { rule, path } of pathsFor(cid)) {
    if (!path) continue;
    const ps = cross && rule.kind === 'bloodline' ? [] : (path.powers || []).filter(x => x.level <= level).map(x => x.name);
    add(rule.label, path.name, () => popPath(path.id, `${cid}|${slotOf(rule)}`), ps.join(', '));
    // A kineticist element's basic wild talent: its own line, as the other wild talents have.
    for (const p of (path.powers || []).filter(x => x.talentId && x.level <= level)) {
      const t = data.talentsById.get(p.talentId);
      if (t && !shownBasic.has(t.id) && shownBasic.add(t.id)) add('Bonus wild talent', t.name, () => openDetail(t.name, paragraphs(t.text || '')), `from ${path.name}`);
    }
  }
  const opp = oppositionOf(cid);
  if (opp?.length) add(`${isThassilonian(cid) ? 'Prohibited' : 'Opposition'} schools`, opp.join(', '));
  if (cross) {
    for (const [lv, v] of Object.entries(crossPicks(cid)).map(([lv, v]) => [Number(lv), crossPower(v)]).filter(([lv, p]) => p && lv <= level).sort((a, b) => a[0] - b[0])) {
      add(`Bloodline power (${ordinal(lv)})`, v.power.name, () => openDetail(v.power.name, paragraphs(v.power.text || '')));
    }
  }
  if (cid === 'druid' && state.natureBond !== 'domain') add('Nature bond', 'animal companion');
  else for (const d of (state.domains[cid] || []).map(id => data.domainsById.get(id)).filter(Boolean)) {
    add(d.kind === 'inquisition' ? 'Inquisition' : d.kind === 'subdomain' ? 'Subdomain' : 'Domain', d.name, () => popDomain(d.id, cid),
      domainGrants(d, data.domainsById).powers.filter(p => !p.level || p.level <= level).map(p => p.name).join(', '));
  }
  if (cid === 'warpriest') for (const id of state.blessings) add('Blessing', data.blessingsById.get(id)?.name || id, () => popBlessing(id));
  for (const s of classChoiceSlots(cid, level).slots.filter(x => !x.replacedBy && state.talents[x.id])) {
    const v = state.talents[s.id];
    const t = data.talentsById.get(v);
    add(s.rule.label, t?.name || v, () => (s.rule.choices ? popChoice(v, s.id) : popTalent(v, s.id)));
  }
  for (const c of choiceSources(cid, state.archetypes, state.talents).flatMap(src => archetypeChoices([src], level))) {
    const w = state.archChoices[c.id] && data.weaponsById?.get(state.archChoices[c.id]);
    if (w) add(c.label, w.name, () => openDetail(`${c.label}: ${w.name}`, `<p>${esc(c.hint)}</p>`));
  }
  return out;
}

// A class's one-time choices, one line each for the printed sheet: "Bloodline: Aberrant (Acidic Ray 1st, Long Limbs 3rd)".
function pathLines(cid, level) {
  const cross = isCrossblooded(cid);
  const lines = pathsFor(cid).filter(({ path }) => path).map(({ rule, path }) => {
    const ps = cross && rule.kind === 'bloodline' ? [] : path.powers.filter(x => x.level <= level).map(x => `${x.name} ${ordinal(x.level)}`);
    return `${rule.label}: ${path.name}${ps.length ? ` (${ps.join(', ')})` : ''}`;
  });
  const opp = oppositionOf(cid);
  if (opp?.length) lines.push(`${isThassilonian(cid) ? 'Prohibited' : 'Opposition'} schools: ${opp.join(', ')}`);
  if (cross) {
    const ps = Object.entries(crossPicks(cid)).map(([lv, v]) => [Number(lv), crossPower(v)]).filter(([lv, p]) => p && lv <= level)
      .sort((a, b) => a[0] - b[0]).map(([lv, p]) => `${p.power.name} ${ordinal(lv)}`);
    if (ps.length) lines.push(`Bloodline powers: ${ps.join(', ')}`);
  }
  if (talentSlots(cid, level).some(s => s.rule.needs === 'mystery') && state.mystery) lines.unshift(`Mystery: ${state.mystery}`);
  return lines;
}

// Class choices for one class (Classes card): a list per kind (rage powers...) with a line per pick slot: the choice and
// its Details, or Choose. An oracle chooses a mystery first, which decides the revelations offered.
function talentPicker(cls, level, openFeatures) {
  const { slots, notes } = classChoiceSlots(cls.id, level);
  // None yet (an alchemist's first discovery is at 2nd level): say when each kind of choice starts.
  const firstLater = rule => Math.min(...classChoiceSlots(cls.id, 20).slots.filter(s => s.rule === rule && !s.fromFeat).map(s => s.classLevel));
  const later = [...new Set(classChoiceSlots(cls.id, 20).slots.filter(s => !s.fromFeat).map(s => s.rule))]
    .filter(rule => !slots.some(s => s.rule === rule) && Number.isFinite(firstLater(rule)));
  const laterNote = later.length ? `<p class="hint">${later.map(rule => `${esc(pluralOf(rule))}: the first at ${ordinal(firstLater(rule))} level`).join(' · ')}.</p>` : '';
  if (!slots.length) return laterNote;
  const groups = [...new Set(slots.map(s => s.rule))];
  // The oracle's mystery: a list, Details for the chosen one, and every mystery with its own Details.
  const mysteryPick = groups.some(r => r.needs === 'mystery') ? `<div class="mystery-pick"><label class="row-label">Mystery <select data-mystery>
      <option value="">Choose your mystery…</option>${data.mysteries.map(m => `<option${m.name === state.mystery ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>
      ${state.mystery ? `<button type="button" class="skill-details q-details" data-mystery-pop="${esc(state.mystery)}" title="Details" aria-label="Details">?</button>` : ''}</div>
    <details class="arch-feature arch-browse" data-key="mbrowse-${esc(cls.id)}"${openFeatures?.has(`mbrowse-${cls.id}`) ? ' open' : ''}>
      <summary>Browse all ${data.mysteries.length} mysteries</summary>
      <ul class="pick-list">${data.mysteries.map(m => {
        const mine = m.name === state.mystery;
        return `<li class="with-details"><button type="button" data-mystery-pop="${esc(m.name)}"${mine ? ' class="mine"' : ''}>${mine ? '<span class="status met">✓</span>' : ''}${esc(m.name)}
            <small>${esc(m.source)}</small></button>
          <button type="button" class="skill-details q-details" data-mystery-pop="${esc(m.name)}" aria-label="${esc(m.name)} in a popup" title="Details">?</button></li>`;
      }).join('')}</ul></details>` : '';
  return `<div class="talents">${laterNote}${mysteryPick}${groups.map(rule => {
    const mine = slots.filter(s => s.rule === rule);
    const open = mine.filter(s => !s.replacedBy);
    const chosen = open.filter(s => state.talents[s.id]).length;
    const said = notes[rule.key] || [];
    // An archetype's changes that aren't whole picks ("can take X in place of a rage power"): the sentences, to apply.
    const noteList = said.length ? `<details class="talent-notes"><summary>Your archetype changes these (${said.length})</summary>
        <ul>${said.map(n => `<li><b>${esc(n.name)}:</b> ${esc(n.text)}</li>`).join('')}</ul></details>` : '';
    return `<h4>${esc(pluralOf(rule))} <span class="count">${chosen} of ${open.length} chosen</span></h4>${noteList}
      <ul class="talent-slots">${mine.map(s => {
        if (s.replacedBy) return `<li class="replaced"><span class="muted">${esc(ordinal(s.classLevel))}</span> <span class="hint">replaced by ${esc(s.replacedBy)}</span></li>`;
        const v = state.talents[s.id];
        const t = data.talentsById.get(v);
        const name = t ? t.name : v || '';
        return `<li><span class="muted">${s.fromFeat ? `${esc(s.fromFeat)} (feat at ${esc(ordinal(s.classLevel))} level)` : esc(ordinal(s.classLevel))}</span> ${name ? `<b>${esc(name)}</b>` : '<span class="hint">not chosen</span>'}
          ${!t && v && rule.choices?.[v] ? `<small class="muted">${esc(rule.choices[v])}</small>` : ''}
          <span class="talent-buttons">${t ? `<button type="button" class="skill-details q-details" data-talent-pop="${esc(t.id)}" data-slot="${esc(s.id)}" title="Details" aria-label="Details">?</button>`
            : v && rule.choices?.[v] ? `<button type="button" class="skill-details q-details" data-choice-pop="${esc(v)}" data-slot="${esc(s.id)}" title="Details" aria-label="Details">?</button>` : ''}
          <button type="button" data-talent-choose="${esc(s.id)}">${name ? 'Change' : 'Choose'}</button></span></li>`;
      }).join('')}</ul>${rule.browse && open.length ? browseTalents(cls, rule, open, openFeatures) : ''}`;
  }).join('')}</div>`;
}

// Every option of a rule (the oracle's curse, revelations) as a list, each with Details. Choose in the popup fills the
// first empty pick it fits (its level); a chosen one is checked, and its popup has Change and Remove.
function browseTalents(cls, rule, slots, openFeatures) {
  const last = slots[slots.length - 1];
  const mysteryList = rule.needs === 'mystery' ? data.mysteryByName.get(state.mystery) : null;
  const elsewhere = Object.entries(state.talents).filter(([k]) => !slots.some(s => s.id === k)).map(([, v]) => v);
  const opts = talentOptions(last, data.talents, { taken: elsewhere, mystery: state.mystery, revelationNames: mysteryList?.revelations })
    .sort((a, b) => a.talent.name.localeCompare(b.talent.name))
    .map(({ talent: t, why }) => {
      const mineSlot = slots.find(s => state.talents[s.id] === t.id);
      const target = slots.find(s => !state.talents[s.id] && (!t.level || t.level <= s.classLevel));
      const full = slots.every(s => state.talents[s.id]);
      return { t, slot: mineSlot || target, why: mineSlot ? '' : why || (full ? 'every pick is chosen' : !target ? `needs ${ordinal(t.level)} level` : '') };
    });
  const key = `tbrowse-${cls.id}-${rule.key}`;
  const what = rule.plural || `${rule.label}s`;
  return `<details class="arch-feature arch-browse" data-key="${esc(key)}"${openFeatures?.has(key) ? ' open' : ''}>
      <summary>Browse all ${opts.length} ${esc(what === rule.label ? `${what.toLowerCase()}s` : what.toLowerCase())}${mysteryList ? ` (${esc(mysteryList.name)} mystery)` : ''}</summary>
      ${rule.needs === 'mystery' && !mysteryList ? '<p class="hint">Choose your mystery to see only its revelations.</p>' : ''}
      <ul class="pick-list">${opts.map(({ t, slot, why }) => {
        const mine = slot && state.talents[slot.id] === t.id;
        const attrs = `data-talent-browse="${esc(t.id)}" data-slot="${esc(slot?.id || '')}" data-why="${esc(why)}"`;
        return `<li class="with-details"><button type="button" ${attrs}${mine ? ' class="mine"' : ''}>${mine ? '<span class="status met">✓</span>' : ''}${esc(t.name)}
            <small>${esc(mine ? `chosen at ${ordinal(slot.classLevel)} level` : why || `${t.source}${t.level ? ` · ${ordinal(t.level)} level` : ''}`)}</small></button>
          <button type="button" class="skill-details q-details" ${attrs} aria-label="${esc(t.name)} in a popup" title="Details">?</button></li>`;
      }).join('')}</ul></details>`;
}

// The list to choose a class option for one slot, in the details window: a search box, then every option that fits
// (ones that can't be taken yet are grayed out with the reason); each has its text in a fold-out and a Choose button.
function openTalentPicker(slotId, search = '') {
  const [cid, key, lv] = slotId.split('|');
  const cls = view.classes.find(c => c.id === cid);
  const slot = classChoiceSlots(cid, 20).slots.find(s => s.id === slotId);
  if (!cls || !slot) return;
  const q = search.trim().toLowerCase();
  let list;
  if (slot.rule.choices) {
    // A fixed list (Perform types, favored enemies, weapon groups...): each can be chosen once per class and rule.
    const taken = Object.entries(state.talents).filter(([k]) => k !== slotId && k.startsWith(`${cid}|${key}|`)).map(([, v]) => v);
    list = Object.entries(slot.rule.choices).filter(([p]) => !taken.includes(p)).map(([p, what]) => `<li class="talent-option">
        <div><b>${esc(p)}</b> <small class="muted">${esc(what)}</small></div>
        <span class="talent-buttons"><button type="button" class="skill-details q-details" data-choice-detail="${esc(p)}" title="Details" aria-label="Details">?</button>
        <button type="button" class="primary" data-talent-take="${esc(p)}">Choose</button></span></li>`).join('');
  } else {
    // A kineticist already has each element's basic wild talent as a bonus talent.
    const taken = [...Object.entries(state.talents).filter(([k]) => k !== slotId).map(([, v]) => v),
      ...(cid === 'kineticist' ? kineticElements().flatMap(e => e.powers.map(p => p.talentId).filter(Boolean)) : [])];
    const opts = talentOptions(slot, data.talents, { taken, mystery: state.mystery, revelationNames: data.mysteryByName.get(state.mystery)?.revelations,
      elements: cid === 'kineticist' ? kineticElements().map(e => e.name.toLowerCase()) : null,
      invocation: cid === 'kineticist' && view.haveFeats.includes('Kinetic Invocation') })
      .filter(o => !q || o.talent.name.toLowerCase().includes(q) || o.talent.text.toLowerCase().includes(q))
      .sort((a, b) => (!!a.why - !!b.why) || a.talent.name.localeCompare(b.talent.name));
    list = opts.map(({ talent: t, why }) => `<li class="talent-option${why ? ' unavailable' : ''}">
        <details><summary><b>${esc(t.name)}</b> <small class="muted">${esc(t.source)}${t.level ? ` · ${ordinal(t.level)} level` : ''}${t.repeatable ? ' · can be taken again' : ''}${why ? ` · ${why}` : ''}</small></summary>
          ${paragraphs(t.text)}</details>
        <span class="talent-buttons"><button type="button" class="skill-details q-details" data-talent-detail="${esc(t.id)}" data-why="${esc(why)}" title="Details" aria-label="Details">?</button>
        ${why ? '' : `<button type="button" class="primary" data-talent-take="${esc(t.id)}">Choose</button>`}</span></li>`).join('') || '<li class="hint">Nothing matches.</li>';
  }
  const mysteryNote = slot.rule.needs === 'mystery' && !state.mystery ? '<p class="warning">Choose your mystery first (above the revelations) to see only its revelations.</p>' : '';
  // A feat's pick is chosen as of the class level when the feat was taken (options needing a higher level can't be taken).
  const featNote = slot.fromFeat ? `<p class="hint">You took ${esc(slot.fromFeat)} at character level ${slot.charLevel}, as a ${esc(ordinal(slot.classLevel))}-level
      ${esc(cls.name.toLowerCase())}, so this pick counts as ${esc(ordinal(slot.classLevel))} level. To take an option that needs a higher level, take the
      feat in a later feat slot (Feats tab).</p>` : '';
  openDetail(slot.fromFeat ? `${slot.rule.label}: from ${slot.fromFeat} (${ordinal(slot.classLevel)} level)` : `${slot.rule.label}: ${cls.name} ${ordinal(slot.classLevel)} level`, `<div class="talent-picker" data-slot="${esc(slotId)}">
      ${featNote}
      ${slot.rule.choices ? '' : `<input type="search" class="talent-search" placeholder="Search by name or text" value="${esc(search)}" aria-label="Search">`}
      ${mysteryNote}<ul class="plain-list talent-list">${list}</ul></div>`,
    state.talents[slotId] ? [{ label: 'Clear this choice', run: () => { const t = { ...state.talents }; delete t[slotId]; update({ talents: t }); } }] : []);
  document.querySelector('#detail-body .talent-search')?.focus();
}

// A chosen class option in a popup: its text, book and level, and Change / Remove.
// An oracle mystery in a popup: book, deities, class skills, bonus spells, its revelations (each with its text in a
// fold-out, from the class choices data) and the final revelation, with Choose or Remove.
function popMystery(name) {
  const m = data.mysteryByName.get(name);
  if (!m) return;
  const slot = { rule: { kinds: ['revelation'], needs: 'mystery' }, classLevel: 20 };
  const revs = talentOptions(slot, data.talents, { mystery: m.name, revelationNames: m.revelations }).map(o => o.talent);
  const letters = n => n.replace(/\s*\(.*\)$/, '').toLowerCase().replace(/[^a-z]/g, '');
  const missing = m.revelations.filter(n => !revs.some(t => letters(t.name) === letters(n)));
  const mine = state.mystery === m.name;
  openDetail(`${m.name} mystery`, `<p class="hint">Oracle mystery · ${esc(m.source)}${mine ? ' · your mystery' : ''}</p>
    ${facts([['Deities', m.deities || null], ['Class skills', m.class_skills.replace(/^An oracle with [^.]*? adds /i, '').replace(/ to her list of class skills\.?$/i, '') || null],
             ['Bonus spells', m.bonus_spells || null]])}
    <h3>Revelations (${m.revelations.length})</h3>
    <ul class="plain-list">${revs.sort((a, b) => a.name.localeCompare(b.name)).map(t => `<li><details><summary><b>${esc(t.name)}</b>
      <small class="muted">${esc(t.source)}${t.level ? ` · ${ordinal(t.level)} level` : ''}</small></summary>${paragraphs(t.text)}</details></li>`).join('')}
      ${missing.map(n => `<li><b>${esc(n)}</b> <small class="muted">text not in the data</small></li>`).join('')}</ul>
    ${m.final_revelation ? `<h3>Final revelation (20th level)</h3>${paragraphs(m.final_revelation)}` : ''}`,
    mine ? [{ label: 'Remove it', run: () => update({ mystery: '' }) }]
         : [{ label: `Choose ${m.name}`, primary: true, run: () => update({ mystery: m.name }) }]);
}

// From the picker (preview = { slotId, search, why }): Choose (unless it can't be taken yet) and Back to the list.
function popTalent(id, slotId, preview = null) {
  const t = data.talentsById.get(id);
  if (!t) return;
  const classNames = (t.classes || []).map(c => data.classes.find(x => x.id === c)?.name).filter(Boolean);
  openDetail(t.name, `<p class="hint">${esc(t.kind.replace(/-/g, ' '))} · ${esc(t.source)}${t.level ? ` · from ${ordinal(t.level)} level` : ''}${t.mystery ? ` · ${esc(t.mystery)} mystery` : ''}${t.school ? ` · ${esc(t.school)} implements` : ''}${t.repeatable ? ' · can be taken more than once' : ''}</p>
    ${preview?.why ? `<p class="warning">You can't take it here: ${esc(preview.why)}.</p>` : ''}
    ${paragraphs(t.text)}
    ${classNames.length ? `<p class="hint">Listed for: ${esc(classNames.join(', '))}.</p>` : ''}
    <p class="hint">Not counted in the numbers automatically: apply it in play, or add a custom effect on the Build tab when it applies.</p>`,
    // A Kinetic Invocation spell: a button for the spell's own text.
    [...(t.spellId ? [{ label: 'Read the spell', run: () => setTimeout(() => buildDetail('spell', t.spellId), 0) }] : []),
     ...(preview ? talentPreviewActions(id, preview)
      : slotId ? [{ label: 'Change it', run: () => setTimeout(() => openTalentPicker(slotId), 0) },
                  { label: 'Remove it', run: () => { const x = { ...state.talents }; delete x[slotId]; update({ talents: x }); } }] : [])]);
}

function talentPreviewActions(value, { slotId, search, why, browse }) {
  return [...(why ? [] : [{ label: 'Choose', primary: true, run: () => update({ talents: { ...state.talents, [slotId]: value } }) }]),
          ...(browse ? [] : [{ label: 'Back to the list', run: () => setTimeout(() => openTalentPicker(slotId, search), 0) }])];
}

// One entry of a fixed list (a Perform type, favored enemy, weapon group...): what it gives, and the same buttons.
function popChoice(value, slotId, preview = null) {
  const rule = ruleOf(slotId || preview?.slotId);
  const what = rule?.choices?.[value];
  if (!what) return;
  const sid = slotId || preview.slotId;
  const cls = data.classes.find(c => c.id === sid.split('|')[0]);
  openDetail(value, `<p class="hint">${esc(rule.label)} · ${esc(cls?.name || '')}</p>
    <p>${esc(what[0].toUpperCase() + what.slice(1))}.</p>
    <p class="hint">See the ${esc(cls?.name || 'class')} class feature for the full rule. Not counted in the numbers automatically.</p>`,
    preview ? talentPreviewActions(value, preview)
      : [{ label: 'Change it', run: () => setTimeout(() => openTalentPicker(slotId), 0) },
         { label: 'Remove it', run: () => { const x = { ...state.talents }; delete x[slotId]; update({ talents: x }); } }]);
}

// Domains for a cleric, inquisitor or druid (inside its block on the Classes card): the druid's Nature Bond choice,
// the chosen domains with their powers (each in a fold-out, with the level it starts at) and domain spells, and a
// list to choose another. A subdomain shows its domain's powers and spells with its own swapped in.
// A cleric's, warpriest's or inquisitor's deity: a list of every deity (with alignment and title), or an ideal; Details
// with its domains, subdomains and favored weapon.
function deityPicker(cls) {
  if (!DEITY_CLASSES.includes(cls.id)) return '';
  const deity = data.deitiesById.get(state.deity);
  return `<div class="domains"><h4>Deity</h4><div class="mystery-pick">${deityButton()}
      ${deity ? `<button type="button" class="skill-details q-details" data-deity-pop="${esc(deity.id)}" title="Details" aria-label="Details">?</button>` : ''}</div>
    ${deity ? `<p class="hint">${esc(deity.alignment)} · ${esc(deity.concerns)}. Domains: ${esc(deity.domains.join(', ') || '—')}. Favored weapon: ${esc(deity.weapon || '—')} (you are proficient with it).
        Your alignment must be within one step of your deity's.</p>`
      : state.deity === NO_DEITY ? '<p class="hint">Serving an ideal: choose any two domains that fit it (no favored weapon).</p>'
      : `<p class="hint">Your deity decides which domains you can choose${cls.id === 'warpriest' ? ' (and its blessings)' : ''} and gives you proficiency with its favored weapon.</p>`}</div>`;
}

// A warpriest's two blessings: each with its minor power (1st level) and major power (10th), the uses a day, and a list
// of the others (grayed when they aren't the deity's), each with Details.
function blessingPicker(cls, level, openFeatures) {
  if (cls.id !== 'warpriest') return '';
  const deity = data.deitiesById.get(state.deity) || null;
  const chosen = state.blessings.map(id => data.blessingsById.get(id)).filter(Boolean);
  const power = (b, kind, from) => {
    const p = b[kind];
    if (!p) return '';
    const key = `bless-${b.id}-${kind}`;
    return `<details class="arch-feature" data-key="${esc(key)}"${openFeatures.has(key) ? ' open' : ''}><summary>${esc(p.name)} <small class="muted">(${kind}, ${ordinal(from)} level${level < from ? ', not yet' : ''})</small></summary>${paragraphs(p.text)}</details>`;
  };
  const taken = chosen.map(b => `<li class="arch-taken"><div class="arch-head"><b>${esc(b.name)}</b> <small class="muted">${esc(b.source)}</small>
      <button type="button" class="skill-details q-details" data-blessing-pop="${esc(b.id)}" title="Details" aria-label="Details">?</button>
      <button type="button" data-blessing-remove="${esc(b.id)}">Remove</button></div>${power(b, 'minor', 1)}${power(b, 'major', 10)}</li>`).join('');
  const opts = data.blessings.filter(b => !chosen.includes(b)).map(b => {
    const why = blessingWhy(b, deity);
    return `<option value="${esc(b.id)}"${why ? ' disabled' : ''}>${esc(b.name)}${why ? ` — ${esc(why)}` : ''}</option>`;
  }).join('');
  const left = 2 - chosen.length;
  return `<div class="domains"><h4>Blessings <span class="count">${chosen.length} of 2 chosen · ${blessingUses(level)} a day</span></h4>
    ${taken ? `<ul class="arch-list">${taken}</ul>` : ''}
    ${left > 0 ? `<select data-blessing-add aria-label="Choose a blessing"><option value="">Choose a blessing (${left} left)…</option>${opts}</select>` : ''}
    <p class="hint">Two blessings from your deity's domains: each gives a minor power (1st level) and a major power (10th). Using one is a
      standard action, ${blessingUses(level)} times a day in all (3 + half your warpriest level).</p></div>`;
}

function domainPicker(cls, level, openFeatures) {
  const rule = DOMAIN_CLASSES[cls.id];
  if (!rule) return '';
  const bond = rule.natureBond ? `<select data-nature-bond aria-label="Nature bond">
      <option value="companion"${state.natureBond !== 'domain' ? ' selected' : ''}>Animal companion</option>
      <option value="domain"${state.natureBond === 'domain' ? ' selected' : ''}>A domain</option></select>` : '';
  if (rule.natureBond && state.natureBond !== 'domain') {
    return `<div class="domains"><h4>Nature bond</h4>${bond}<p class="hint">An animal companion: choose it on the Animal companion card below.</p></div>`;
  }
  const chosen = (state.domains[cls.id] || []).map(id => data.domainsById.get(id)).filter(Boolean);
  const kindName = { domain: 'domain', subdomain: 'subdomain', druid: 'druid domain', inquisition: 'inquisition' };
  const taken = chosen.map(d => {
    const g = domainGrants(d, data.domainsById);
    const powers = g.powers.map((p, i) => {
      const key = `dom-${d.id}#${i}`;
      const later = p.level && p.level > level ? ` <small class="muted">(at ${ordinal(p.level)} level)</small>` : p.level ? ` <small class="muted">(${ordinal(p.level)} level)</small>` : '';
      return `<details class="arch-feature" data-key="${esc(key)}"${openFeatures.has(key) ? ' open' : ''}><summary>${esc(p.name)}${later}</summary>${paragraphs(p.text)}</details>`;
    }).join('');
    const spells = Object.entries(g.spells).sort((a, b) => a[0] - b[0]).map(([lv, n]) => `${ordinal(Number(lv))}: ${n}`).join(' · ');
    return `<li class="arch-taken"><div class="arch-head"><b>${esc(d.name)}</b> <small class="muted">${esc(kindName[d.kind])}${g.parent ? ` of ${esc(g.parent.name)}` : ''} · ${esc(d.source)}</small>
        <button type="button" class="skill-details q-details" data-domain-pop="${esc(d.id)}" data-cls="${esc(cls.id)}" title="Details" aria-label="Details">?</button>
        <button type="button" data-domain-remove="${esc(d.id)}" data-cls="${esc(cls.id)}">Remove</button></div>
      ${d.description ? `<p class="hint">${esc(d.description)}</p>` : ''}${powers}
      ${spells && cls.id !== 'inquisitor' ? `<p class="small"><b>Domain spells</b> ${esc(spells)}</p>` : ''}</li>`;
  }).join('');
  const left = rule.count - chosen.length;
  const choices = domainChoices(cls.id, data.domains);
  const deity = data.deitiesById.get(state.deity) || null;
  const group = kind => choices.filter(d => d.kind === kind && !chosen.includes(d)).map(d => {
    const why = domainConflict(d, chosen) || deityDomainWhy(deity, d);
    return `<option value="${esc(d.id)}"${why ? ' disabled' : ''}>${esc(d.name)}${d.kind === 'subdomain' ? ` (${esc((d.parents || []).map(p => data.domainsById.get(p)?.name || p).join(' or '))})` : ''}${why ? ` — ${esc(why)}` : ''}</option>`;
  }).join('');
  const groups = [['domain', 'Domains'], ['druid', 'Druid domains'], ['subdomain', 'Subdomains'], ['inquisition', 'Inquisitions']]
    .filter(([k]) => rule.kinds.includes(k)).map(([k, label]) => { const o = group(k); return o ? `<optgroup label="${label}">${o}</optgroup>` : ''; }).join('');
  const add = left > 0 ? `<select data-domain-add="${esc(cls.id)}" aria-label="Choose a domain"><option value="">Choose ${rule.count > 1 ? `a domain (${left} left)` : 'one'}…</option>${groups}</select>` : '';
  // Every domain this class can choose, with why one can't be taken now, each with a Details button.
  const kindLabel = { domain: 'domain', druid: 'druid domain', subdomain: 'subdomain', inquisition: 'inquisition' };
  const browse = `<details class="arch-feature arch-browse" data-key="dbrowse-${esc(cls.id)}"${openFeatures.has(`dbrowse-${cls.id}`) ? ' open' : ''}>
      <summary>Browse all ${choices.length} ${esc(rule.count > 1 || !rule.natureBond ? 'choices' : 'domains')}</summary>
      <ul class="pick-list">${choices.map(d => {
        const mine = chosen.includes(d);
        const why = mine ? 'taken' : left <= 0 ? 'no choice left' : domainConflict(d, chosen) || deityDomainWhy(deity, d);
        return `<li class="with-details"><button type="button" data-domain-pop="${esc(d.id)}" data-cls="${esc(cls.id)}"${mine ? ' class="mine"' : ''}>${mine ? '<span class="status met">✓</span>' : ''}${esc(d.name)}
            <small>${esc(why || `${kindLabel[d.kind]}${d.kind === 'subdomain' ? ` of ${(d.parents || []).map(p => data.domainsById.get(p)?.name || p).join(' or ')}` : ''}`)}</small></button>
          <button type="button" class="skill-details q-details" data-domain-pop="${esc(d.id)}" data-cls="${esc(cls.id)}" aria-label="${esc(d.name)} in a popup" title="Details">?</button></li>`;
      }).join('')}</ul></details>`;
  return `<div class="domains"><h4>${esc(rule.natureBond ? 'Nature bond' : rule.label)}</h4>${bond}
    ${taken ? `<ul class="arch-list">${taken}</ul>` : ''}${add}${browse}</div>`;
}

// A domain in a popup (Classes card): its description, the powers it grants (a subdomain's with its domain's, minus the
// one it replaces) with the level each starts at, its domain spells, and Choose / Remove.
function popDomain(id, clsId) {
  const d = data.domainsById.get(id);
  const rule = DOMAIN_CLASSES[clsId];
  const cls = view.classes.find(c => c.id === clsId);
  if (!d || !rule || !cls) return;
  const chosen = (state.domains[clsId] || []).map(x => data.domainsById.get(x)).filter(Boolean);
  const mine = chosen.includes(d);
  const left = rule.count - chosen.length;
  const why = mine ? '' : left <= 0 ? `you already have ${rule.count === 1 ? 'one' : rule.count}` : domainConflict(d, chosen);
  const g = domainGrants(d, data.domainsById);
  const level = view.counts.find(e => e.cls.id === clsId)?.level || 1;
  const powers = g.powers.map(p => `<li><b>${esc(p.name)}</b>${p.level ? ` <small class="muted">(${p.level > level ? 'at ' : ''}${esc(ordinal(p.level))} level)</small>` : ''}${paragraphs(p.text)}</li>`).join('');
  const spells = Object.entries(g.spells).sort((a, b) => a[0] - b[0]).map(([lv, n]) => `<li>${esc(ordinal(Number(lv)))}: ${esc(n)}</li>`).join('');
  const kind = { domain: 'Domain', druid: 'Druid domain', subdomain: 'Subdomain', inquisition: 'Inquisition' }[d.kind];
  const actions = mine
    ? [{ label: 'Remove it', run: () => update({ domains: { ...state.domains, [clsId]: (state.domains[clsId] || []).filter(x => x !== id) } }) }]
    : why ? [] : [{ label: `Choose ${d.name}`, primary: true, run: () => update({ domains: { ...state.domains, [clsId]: [...(state.domains[clsId] || []), id] } }) }];
  openDetail(`${d.name} (${cls.name})`, `<p class="hint">${esc(kind)}${g.parent ? ` of ${esc(g.parent.name)}` : ''} · ${esc(d.source)}</p>
    ${d.description ? paragraphs(d.description) : ''}
    ${d.kind === 'subdomain' && d.replaces ? `<p class="hint">Replaces the ${esc(d.replaces)} power of its domain, and some of its spells.</p>` : ''}
    ${why ? `<p class="warning">Can't choose it now: ${esc(why)}.</p>` : mine ? '<p class="hint">You have chosen it.</p>' : ''}
    <h3>Granted powers</h3><ul class="plain-list arch-pop-features">${powers || '<li class="hint">None listed.</li>'}</ul>
    ${spells && clsId !== 'inquisitor' ? `<h3>Domain spells</h3><ul class="plain-list">${spells}</ul>` : ''}
    ${clsId === 'inquisitor' ? '<p class="hint">Inquisitors get a domain\u2019s powers, not its domain spells.</p>' : ''}`, actions);
}

// An archetype in a popup (Classes card): what it's about, each feature with the level it comes at and what it
// replaces, whether it can be taken, and Take / Remove.
function popArchetype(id, clsId) {
  const a = data.archetypesById.get(id);
  const cls = view.classes.find(c => c.id === clsId);
  if (!a || !cls) return;
  const base = data.classes.find(c => c.id === clsId);
  const chosen = chosenArchetypes(clsId);
  const taken = chosen.includes(a);
  const raceName = data.races.find(r => r.id === state.race)?.name;
  const original = UNCHAINED_FROM[clsId] && data.classes.find(c => c.id === UNCHAINED_FROM[clsId]);
  const unfit = a.class !== clsId && original ? unchainedFit(original, base, a, chosen).why : '';
  const why = taken ? '' : a.race && a.race !== raceName ? `${a.race} only` : unfit || archetypeConflict(base, a, chosen);
  const list = v => (Array.isArray(v) ? v : String(v || '').replace(/^\[|\]$/g, '').split(/',\s*'|", "/).map(x => x.replace(/^['"]|['"]$/g, '')).filter(Boolean));
  const feats = a.features.map(f => `<li><b>${esc(f.name)}</b>${f.level ? ` <small class="muted">(${esc(ordinal(Number(f.level)))} level)</small>` : ''}
      ${list(f.replaces).length ? `<div class="hint">Replaces: ${esc(list(f.replaces).join(', '))}</div>` : ''}${paragraphs(f.text)}</li>`).join('');
  const actions = taken
    ? [{ label: 'Remove it', run: () => update({ archetypes: { ...state.archetypes, [clsId]: (state.archetypes[clsId] || []).filter(x => x !== id) } }) }]
    : why ? [] : [{ label: `Take ${a.name}`, primary: true, run: () => update({ archetypes: { ...state.archetypes, [clsId]: [...(state.archetypes[clsId] || []), id] } }) }];
  openDetail(`${a.name} (${cls.name})`, `<p class="hint">${esc(a.source)}${a.race ? ` · ${esc(a.race)} only` : ''}${a.class !== clsId && original ? ` · ${esc(original.name)} archetype` : ''}</p>
    ${a.description ? paragraphs(a.description) : ''}
    ${why ? `<p class="warning">Can't take it now: ${esc(why)}.</p>` : taken ? '<p class="hint">You have taken it.</p>' : ''}
    <h3>Features</h3><ul class="plain-list arch-pop-features">${feats}</ul>`, actions);
}

// A taken archetype's choices (archetype-choices.js): a weapon list for each, once the class is high enough.
function archChoiceHtml(archetype, level) {
  const list = archetypeChoices([archetype.id], level);
  const later = archetypeChoices([archetype.id], 20).filter(c => !list.some(x => x.id === c.id));
  if (!list.length) return later.map(c => `<p class="hint">${esc(c.label)}: chosen at ${ordinal(c.fromLevel)} level.</p>`).join('');
  if (!data.weaponsById) { loadWeapons().then(() => render()); return '<p class="hint">Loading weapons…</p>'; }
  return list.map(c => {
    const value = state.archChoices[c.id] || '';
    const weapons = [...data.weaponsById.values()].filter(c.weapons).sort((x, y) => x.name.localeCompare(y.name));
    const blade = c.key === 'blade' && value && blackBlade(level);
    return `<div class="arch-choice"><label><b>${esc(c.label)}</b>
        <select data-arch-choice="${esc(c.id)}"><option value="">Choose…</option>${weapons.map(w =>
          `<option value="${esc(w.id)}"${w.id === value ? ' selected' : ''}>${esc(w.name)}</option>`).join('')}</select></label>
      <p class="hint">${esc(c.hint)}${!value ? ' <b>Not chosen yet.</b>' : ''}</p>
      ${blade ? `<p class="hint">At magus level ${level}: +${blade.enh} enhancement bonus, Int ${blade.int}, Wis and Cha ${blade.wisCha}, Ego ${blade.ego}.</p>` : ''}</div>`;
  }).join('');
}

// Archetypes for one class (inside its block on the Classes card): the ones taken, with their features (each one's
// text in a fold-out), and a list to add another. Archetypes that clash with one already taken, or that belong to
// another race, can't be picked.
function archetypePicker(cls, level, openFeatures) {
  const base = data.classes.find(c => c.id === cls.id);
  const all = archetypesFor(cls.id, data.archetypes);
  if (!all.length) return '';
  const original = UNCHAINED_FROM[cls.id] && data.classes.find(c => c.id === UNCHAINED_FROM[cls.id]);
  // An original-class archetype on an unchained class: "Rogue archetype", and why it doesn't fit, if it doesn't.
  const from = a => (a.class !== cls.id ? ` · ${original.name} archetype` : '');
  const fit = a => (a.class !== cls.id ? unchainedFit(original, base, a, chosen) : { why: '', kiPowers: 0 });
  const cost = n => (n ? ` · trades ${n} ki power${n === 1 ? '' : 's'}` : '');
  const chosen = chosenArchetypes(cls.id);
  const raceName = data.races.find(r => r.id === state.race)?.name;
  const trades = original ? kiPowerTrades(original, base, chosen).trades : [];
  const taken = chosen.map(a => {
    const mine = trades.filter(t => t.archetype === a.name);
    const traded = mine.length ? `<p class="hint">Gives up the ki power${mine.length === 1 ? '' : 's'} gained at ${mine.map(t => ordinal(t.level)).join(', ')} level for ${esc(mine.map(t => t.feature).join(', '))}, which the ${esc(cls.name)} doesn't have.</p>` : '';
    const feats = a.features.map((f, i) => {
      const key = `${a.id}#${i}`;
      return `<details class="arch-feature" data-key="${esc(key)}"${openFeatures.has(key) ? ' open' : ''}>
        <summary>${esc(f.name)}</summary>${paragraphs(f.text)}</details>`;
    }).join('');
    return `<li class="arch-taken"><div class="arch-head"><b>${esc(a.name)}</b> <small class="muted">${esc(a.source)}${esc(from(a))}${a.race ? ` · ${esc(a.race)} only` : ''}</small>
        <button type="button" class="skill-details q-details" data-arch-pop="${esc(a.id)}" data-cls="${esc(cls.id)}" title="Details" aria-label="Details">?</button>
        <button type="button" data-archetype-remove="${esc(a.id)}" data-cls="${esc(cls.id)}">Remove</button></div>${traded}
      ${archChoiceHtml(a, level)}
      ${a.description ? `<details class="arch-feature" data-key="${esc(a.id)}#d"${openFeatures.has(`${a.id}#d`) ? ' open' : ''}><summary>About</summary>${paragraphs(a.description)}</details>` : ''}
      ${feats}</li>`;
  }).join('');
  const options = all.filter(a => !chosen.includes(a)).map(a => {
    const { why: unfit, kiPowers } = fit(a);
    const why = a.race && a.race !== raceName ? `${a.race} only` : unfit || archetypeConflict(base, a, chosen);
    const label = `${a.name}${a.race ? ` (${a.race})` : ''}${from(a) ? ` (${original.name})` : ''}${why ? ` — ${why}` : cost(kiPowers)}`;
    return `<option value="${esc(a.id)}"${why ? ' disabled' : ''}>${esc(label)}</option>`;
  }).join('');
  return `<div class="archetypes"><h4>Archetypes</h4>
    ${taken ? `<ul class="arch-list">${taken}</ul>` : '<p class="hint">None taken. An archetype swaps some class features for its own.</p>'}
    <select data-archetype-add="${esc(cls.id)}" aria-label="Add a ${esc(cls.name)} archetype">
      <option value="">Add a ${esc(cls.name)} archetype…</option>${options}</select>
    <details class="arch-feature arch-browse" data-key="browse-${esc(cls.id)}"${openFeatures.has(`browse-${cls.id}`) ? ' open' : ''}>
      <summary>Browse all ${all.length} ${esc(cls.name)} archetypes</summary>
      <ul class="pick-list">${all.map(a => {
        const { why: unfit } = fit(a);
        const why = chosen.includes(a) ? 'taken' : a.race && a.race !== raceName ? `${a.race} only` : unfit || archetypeConflict(base, a, chosen);
        return `<li class="with-details"><button type="button" data-arch-pop="${esc(a.id)}" data-cls="${esc(cls.id)}"${chosen.includes(a) ? ' class="mine"' : ''}>${chosen.includes(a) ? '<span class="status met">✓</span>' : ''}${esc(a.name)}
            <small>${esc(why || a.source)}</small></button>
          <button type="button" class="skill-details q-details" data-arch-pop="${esc(a.id)}" data-cls="${esc(cls.id)}" aria-label="${esc(a.name)} in a popup" title="Details">?</button></li>`;
      }).join('')}</ul></details></div>`;
}

// A third-party book counts when the 3rd Party house rule is on and the book is checked in the Third-party books card.
const bookOn = id => !!state.houseRules.thirdParty && !!state.books[id];

// The races the race picker offers: a third-party race only when its book is checked, or when it's the character's.
function offeredRaces() {
  return data.races.filter(r => !r.third_party || bookOn(r.third_party) || r.id === state.race);
}

// The classes the class pickers offer: a third-party class only when its book is checked (Third-party books, Build tab)
// or the character already has levels in it.
function offeredClasses(classLevels = []) {
  return data.classes.filter(c => !c.third_party || bookOn(c.third_party) || classLevels.some(x => x.id === c.id));
}

// The Classes card: a class for each level, favored class, where prestige spellcasting goes, and each
// class's features (and requirements, for prestige classes).
function renderClasses(view) {
  const { counts, classLevels } = view;
  $('class-summary').textContent = classLevels.length ? `${counts.map(e => `${e.cls.name} ${e.level}`).join(' / ')} (level ${classLevels.length})` : 'no class yet';
  const offered = offeredClasses(classLevels);
  const baseOptions = groupedOptions(offered.filter(c => c.category !== 'prestige'), CLASS_GROUPS);
  const allOptions = groupedOptions(offered, CLASS_GROUPS);
  // One line per class (in the order first taken): how many levels and which character levels; opened, the choices
  // made at each of its levels (favored class bonus, feats, traits, ability increases) and buttons to add, remove or
  // change it.
  const openLines = new Set([...$('class-levels').querySelectorAll('details[data-class-line][open]')].map(d => d.dataset.classLine));
  const order = [...new Set(classLevels.map(c => c.id))];
  const ranges = nums => nums.reduce((out, n) => {
    const last = out.at(-1);
    if (last && n === last[1] + 1) last[1] = n; else out.push([n, n]);
    return out;
  }, []).map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(', ');
  const traitNames = state.traits.slice(0, traitSlotCount(state.houseRules, state.drawback)).map(id => data.traitsById.get(id)?.name).filter(Boolean);
  const choicesAt = lv => {
    const out = [];
    for (const s of view.slots.filter(x => x.charLevel === lv)) {
      const f = data.featsById.get(state.feats[s.id]);
      const c = view.featChoices.find(x => x.slotId === s.id);
      const what = /^L\d+$/.test(s.id) ? 'Feat' : s.label.replace(/\s*\(level \d+\)$/, '');
      out.push(f ? `${what}: ${f.name}${c?.value ? ` (${choiceLabel(c)})` : ''}` : `${what}: not chosen yet`);
    }
    if (lv === 1) out.push(...(traitNames.length ? traitNames.map(t => `Trait: ${t}`) : ['Traits: not chosen yet']));
    // Class choices: the k-th level in a class is a character level; a pick at class level k shows here.
    const c = classLevels[lv - 1];
    const k = classLevels.slice(0, lv).filter(x => x.id === c.id).length;
    for (const s of extraFeatSlots().filter(x => x.charLevel === lv)) {
      const v = state.talents[s.id];
      out.push(`${s.rule.label} (${s.fromFeat}): ${data.talentsById.get(v)?.name || 'not chosen yet'}`);
    }
    for (const s of classChoiceSlots(c.id, k).slots.filter(x => !x.fromFeat && x.classLevel === k)) {
      const v = state.talents[s.id];
      out.push(`${s.rule.label}: ${s.replacedBy ? `replaced by ${s.replacedBy}` : data.talentsById.get(v)?.name || v || 'not chosen yet'}`);
    }
    const inc = INCREASE_LEVELS.indexOf(lv);
    if (inc >= 0) out.push(state.increases[inc] ? `Ability increase: +1 ${ABILITY_NAMES[state.increases[inc]]}` : 'Ability increase: not chosen yet');
    return out;
  };
  $('class-levels').innerHTML = order.map(id => {
    const levels = classLevels.map((c, i) => (c.id === id ? i : -1)).filter(i => i >= 0);
    const c = classLevels[levels[0]];
    const req = c.category === 'prestige' && view.requirements.get(c.id);
    const rows = levels.map((i, k) => `<li><b>Level ${i + 1}</b> <span class="muted">(${esc(c.name)} ${k + 1})</span>
        ${view.favoredPicks[i] ? `<label class="favored-pick">Favored class bonus <select data-favored-index="${i}" aria-label="Favored class bonus at level ${i + 1}">
          <option value="hp">+1 hit point</option><option value="skill">+1 skill rank</option>
          ${favoredOption(view.race, c) ? '<option value="option">Racial option</option>' : ''}</select></label>` : ''}
        ${choicesAt(i + 1).map(t => `<div class="level-choice">${esc(t)}</div>`).join('')}</li>`).join('');
    return `<li><details class="class-line" data-class-line="${esc(id)}"${openLines.has(id) ? ' open' : ''}>
      <summary><b>${esc(c.name)}</b> <span class="count">${levels.length} level${levels.length === 1 ? '' : 's'}</span>
        <small class="muted">(level${levels.length === 1 ? '' : 's'} ${ranges(levels.map(i => i + 1))})</small> ${req ? STATUS_ICON[req.status] : ''}
        <button type="button" class="skill-details q-details" data-class-pop="${esc(id)}" aria-label="${esc(c.name)} in a popup" title="Details">?</button></summary>
      <div class="class-line-body">
        <div class="slot-buttons">
          <button type="button" data-class-more="${esc(id)}"${classLevels.length >= 20 ? ' disabled' : ''}>+ Add a ${esc(c.name)} level</button>
          <button type="button" data-class-less="${esc(id)}">− Remove a ${esc(c.name)} level</button>
          <label>Change to <select data-class-change="${esc(id)}">${levels.includes(0) ? baseOptions : allOptions}</select></label>
        </div>
        <ol class="level-choices">${rows}</ol>
      </div></details></li>`;
  }).join('');
  $('class-levels').querySelectorAll('select[data-class-change]').forEach(sel => { sel.value = sel.dataset.classChange; });
  $('class-levels').querySelectorAll('select[data-favored-index]').forEach(sel => {
    sel.value = view.favoredPicks[Number(sel.dataset.favoredIndex)];
  });
  $('remove-all-levels').disabled = !classLevels.length;
  renderClassAdd(offered, classLevels);
  // Add a level of: any class, or only ones that can be taken at 1st level when there are none yet.
  const addSel = $('add-level-class');
  const keep = addSel.value || classLevels.at(-1)?.id || '';
  addSel.innerHTML = (classLevels.length ? '' : '<option value="">Choose a class…</option>') + (classLevels.length ? allOptions : baseOptions);
  addSel.value = [...addSel.options].some(o => o.value === keep) ? keep : addSel.options[0]?.value || '';
  $('add-level').disabled = classLevels.length >= 20;

  const favoredChoices = view.classes.filter(c => c.category !== 'prestige');
  $('favored-row').hidden = !favoredChoices.length;
  $('favored-class').innerHTML = favoredChoices.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  $('favored-class').value = view.favoredClassId;
  renderFavoredSummary(view);

  $('caster-choices').innerHTML = view.casting.slots.map(slot => {
    const kind = slot.kind === 'any' ? 'spellcasting' : slot.kind === 'alchemist' ? 'alchemist extracts' : `${slot.kind} spellcasting`;
    if (!slot.target) {
      return `<p class="warning">${esc(slot.prestige.name)} adds a level of ${esc(kind)}, but you have no class it can go to.</p>`;
    }
    if (slot.targets.length < 2) {
      return `<p class="hint">${esc(slot.prestige.name)} adds ${slot.levels} level${slot.levels === 1 ? '' : 's'} of ${esc(kind)} to ${esc(slot.target.name)}.</p>`;
    }
    return `<label class="row">${esc(slot.prestige.name)} adds ${esc(kind)} to
      <select data-advance="${esc(slot.key)}">${slot.targets.map(t =>
        `<option value="${esc(t.id)}"${t.id === slot.target.id ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>`;
  }).join('');

  // Each class's section stays open (its deity, domains, archetypes and other choices in view) unless you fold it shut.
  const closed = new Set([...$('class-info').querySelectorAll('details.class-block:not([open])')].map(d => d.dataset.cls));
  classItems = [];
  const featuresAt = new Map();  // "class id|class level" -> that level's feature buttons, shown in Your levels
  const alsoRows = [];           // each class's features the level table doesn't name, shown above Your levels
  const openFeatures = new Set([...$('class-info').querySelectorAll('details.arch-feature[open]')].map(d => d.dataset.key));
  $('class-info').innerHTML = counts.map(e => {
    // Each level: the class's own features (ones an archetype replaced struck out) and the archetypes' features.
    // Each entry is a button whose popup explains it: the class feature's rules text, what replaced it, or the
    // archetype feature's own text.
    const baseCls = data.classes.find(c => c.id === e.cls.id);
    const replacedBy = new Map();  // "level|entry" -> "Feature (Archetype)"
    for (const a of chosenArchetypes(e.cls.id)) {
      for (const f of a.features) {
        for (const x of replacedEntries(baseCls, { features: [f] })) replacedBy.set(`${x.level}|${x.name}`, `${f.name} (${a.name})`);
      }
    }
    // How the builder handles a feature (feature-coverage.js): a colored dot on it, and a line at the top of its text.
    const howOf = s => featureHandling(e.cls.id, String(s).replace(/\s*\(.*?\)\s*$/, '').replace(/[\s+\-]*\d.*$/, '').trim() || s);
    const term = (label, title, text, cls = '', how = null) => {
      classItems.push({ title, text: [...(how ? [`How the builder uses it: ${HANDLING[how]}.`] : []), ...String(text || '').split(/\n{2,}/).filter(Boolean)] });
      return `<button type="button" class="term${cls}" data-term="${classItems.length - 1}" aria-expanded="false">${label}${how ? `<span class="how how-${how}" title="${esc(HANDLING[how])}"></span>` : ''}</button>`;
    };
    const described = s => featureDescription(e.cls, s) || 'The class data has no description for this entry.';
    for (const r of e.cls.progression.slice(0, e.level)) {
      const own = (r.special || []).map(s => {
        const b = pathEntry(e.cls.id, r.level, s);
        return b ? term(`${esc(s)}: ${esc(b.name)}`, `${b.name} (${s})`, b.text, '', howOf(s)) : term(esc(s), s, described(s), '', howOf(s));
      });
      const gone = (r.replaced || []).map(s => {
        const ki = s.match(/^ki power \(traded for (.+)\)$/);
        const why = ki ? `Given up so an archetype can replace ${ki[1]}, which this class doesn't have.`
          : `Replaced by ${replacedBy.get(`${r.level}|${s}`) || 'an archetype'}.`;
        return term(`<s>${esc(s)}</s>`, `${s} (replaced)`, `${why}\n\n${ki ? '' : described(s)}`, ' term-gone');
      });
      // An archetype feature's dot: a daily counter when its text gives a daily limit, an attack row when it gives a
      // natural attack; none otherwise (rules text, or changes the archetype rules count elsewhere).
      const archRoll = f => { const a = archetypeAttacks([{ cls: { progression: [{ archetype_features: [f] }] }, level: e.level }], { mod: view.stats.mod }); return a.rows.length || a.sneak.length; };
      const archCounted = f => archetypeBonusEffects([{ cls: { progression: [{ archetype_features: [f] }] }, level: e.level }], view.stats.mod).length;
      const archHow = f => ((powerUses(f.text, e.level, view.stats.mod)?.max || 0) > 0 ? 'daily' : naturalAttacks(f.text, e.level).length || archRoll(f) ? 'roll' : archCounted(f) ? 'counted' : archNamed(f));
      // Otherwise the dot a class feature of that name has (an archetype's canny defense, diminished spellcasting...).
      function archNamed(f) { const h = featureHandling(e.cls.id, String(f.name).replace(/\s*\((?:Ex|Su|Sp)[^)]*\)\s*$/i, '')); return h === 'text' ? null : h; }
      const added = (r.archetype_features || []).map(f => term(esc(f.name), `${f.name} (${f.archetype})`, f.text, ' term-arch', archHow(f)));
      featuresAt.set(`${e.cls.id}|${r.level}`, [...own, ...gone, ...added].join(''));
    }
    // Class features the level table doesn't list (spontaneous casting, bonus languages, proficiencies...), each with its text.
    const offTable = offTableFeatures(e.cls);
    if (offTable.length) {
      alsoRows.push(`<li class="level-row level-also"><span class="level-num" title="Not on the level table">Also</span><b>${esc(e.cls.name)}</b>
        <span class="terms">${offTable.map(f => term(esc(f.name), f.name, f.text, '', howOf(f.name))).join('')}</span></li>`);
    }
    const req = view.requirements.get(e.cls.id);
    const reqHtml = req ? `<p>${STATUS_ICON[req.status]} Requirements ${STATUS_WORD[req.status]}</p>
      <ul class="prereqs">${req.parts.map(x => `<li>${STATUS_ICON[x.status]} ${esc(x.why)}</li>`).join('')}</ul>` : '';
    // Choices still to make (bloodline, school, order, mystery, rage powers...) keep the section open and are counted on its line.
    const left = choicesLeft(e.cls, e.level);
    const isOpen = !closed.has(e.cls.id) || (req && req.status !== 'met') || left > 0;
    const names = e.cls.archetypes?.length ? ` · ${esc(e.cls.archetypes.join(', '))}` : '';
    return `<details class="class-block" data-cls="${esc(e.cls.id)}"${isOpen ? ' open' : ''}>
      <summary>${esc(e.cls.name)} ${e.level}${names} · hit die ${esc(e.cls.hit_die)} · ${e.cls.skill_ranks_per_level} + Int skill ranks per level
        ${left ? `<span class="tag">${left} choice${left === 1 ? '' : 's'} to make</span>` : ''}
        <button type="button" class="skill-details q-details" data-class-pop="${esc(e.cls.id)}" aria-label="${esc(e.cls.name)} in a popup" title="Details">?</button></summary>
      ${reqHtml}
      ${deityPicker(e.cls)}
      ${blessingPicker(e.cls, e.level, openFeatures)}
      ${domainPicker(e.cls, e.level, openFeatures)}
      ${pathPicker(e.cls, e.level, openFeatures)}
      ${talentPicker(e.cls, e.level, openFeatures)}
      ${archChoiceHtml({ id: e.cls.id }, e.level)}
      ${choiceSources(e.cls.id, {}, state.talents).slice(1).map(id => archChoiceHtml({ id }, e.level)).join('')}
      ${archetypePicker(e.cls, e.level, openFeatures)}
    </details>`;
  }).join('');

  // Your levels: one row a level, in order, with its class, the class features gained at that level (each a button
  // with its text), and Remove (not for a 1st level a prestige class would replace).
  $('level-rows').innerHTML = alsoRows.join('') + classLevels.map((c, i) => {
    const k = classLevels.slice(0, i + 1).filter(x => x.id === c.id).length;
    const stuck = i === 0 && classLevels[1]?.category === 'prestige';
    return `<li class="level-row"><span class="level-num">Level ${i + 1}</span><b>${esc(c.name)} ${k}</b>
      <span class="terms">${featuresAt.get(`${c.id}|${k}`) || '<span class="muted">—</span>'}</span>
      <button type="button" class="skill-details q-details" data-level-pop="${esc(c.id)}" aria-label="${esc(c.name)} in a popup" title="Details">?</button>
      <button type="button" data-level-remove="${i}"${stuck ? ` disabled title="Level 2 is a prestige class, which can't be your 1st level"` : ''}>Remove</button></li>`;
  }).join('') || '<li class="hint">No class yet: choose one below and press Add.</li>';
  $('level-legend').innerHTML = classLevels.length
    ? `${['counted', 'roll', 'effect', 'daily', 'note', 'choice', 'feat', 'spells', 'card'].map(k => `<span class="how how-${k}"></span> ${esc(HANDLING[k])}`).join(' · ')} · no dot: ${esc(HANDLING.text)}.` : '';
}

// The Guide: a Details button on each section's heading opens the section in a popup, with a button to go to the tab it's
// about (the heading names it: "Weapons tab", "Magic Items tab", "Search ...").
function initGuide() {
  // (The first tab, id "character", is called Build; the last, id "build", Character.)
  const toTab = { build: 'character', character: 'build', abilities: 'abilities', classes: 'classes', skills: 'skills', feats: 'feats', armor: 'armor',
                  weapons: 'weapons', spells: 'spells', 'magic items': 'magic-items', craft: 'craft', equipment: 'equipment' };
  for (const d of document.querySelectorAll('#tab-guide details')) {
    const summary = d.querySelector('summary');
    if (!summary || summary.querySelector('.skill-details')) continue;
    const title = summary.textContent.trim();
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'skill-details q-details';
    b.textContent = '?';
    b.title = 'Details';
    b.setAttribute('aria-label', `${title} in a popup`);
    b.addEventListener('click', e => {
      e.preventDefault();  // in the heading: don't open or close the section
      const m = title.toLowerCase().match(/^(build|character|abilities|classes|skills|feats|armor|weapons|spells|magic items|craft|equipment) tab/);
      const body = [...d.children].filter(x => x !== summary).map(x => x.outerHTML).join('');
      openDetail(title, `<div class="guide-pop">${body}</div>`,
        m ? [{ label: `Go to the ${m[1].replace(/\b\w/g, c => c.toUpperCase())} tab`, primary: true, run: () => showTab(toTab[m[1]]) }]
          : /search/i.test(title) ? [{ label: 'Open Search', primary: true, run: () => $('char-search').click() }] : []);
    });
    summary.appendChild(b);
  }
}

// A one-line summary's Details: opens or closes the rest of it (.line-more in the same .line-card), remembered by key.
document.addEventListener('click', e => {
  const b = e.target.closest('[data-line-more]');
  if (!b) return;
  e.preventDefault();
  const more = b.closest('.line-card')?.querySelector('.line-more');
  if (!more) return;
  more.hidden = !more.hidden;
  if (more.hidden) openLines.delete(b.dataset.lineMore); else openLines.add(b.dataset.lineMore);
  b.classList.toggle('on', !more.hidden);
  b.setAttribute('aria-expanded', String(!more.hidden));
});
window.addEventListener('resize', () => fitLines());

function render() {
  requestAnimationFrame(markJump);
  view = computeView();
  showBackupNote();
  const { race, cls, stats } = view;
  // The Craft tab only for a character who can make things (crafting.js craftingAvailable).
  const crafter = craftingAvailable({ specialties: state.specialties, skills: state.skills, haveFeats: view.haveFeats,
    itemCreationFeats: data.feats.filter(f => (f.types || []).includes('Item Creation')).map(f => f.name),
    archetypes: Object.values(state.archetypes || {}).flat(), classIds: [...new Set(state.classLevels)], projects: state.craftProjects || [] });
  document.querySelector('.tabs [data-tab="craft"]').hidden = !crafter;
  if (!crafter && tab === 'craft') showTab('character', 'plain');

  // Controls changed from elsewhere (e.g. "Make my character a dwarf" in search) show their new value.
  $('race').value = state.race;
  $('budget').value = state.budget;
  $('flexible').value = state.flexible;
  $('flexible2').value = state.flexible2;
  INCREASE_LEVELS.forEach((_, i) => { document.querySelector(`[data-increase="${i}"]`).value = state.increases[i]; });

  // Race info: each item opens a popup explaining it. Redrawn only when the race changes, so an open
  // popup isn't left pointing at a button that no longer exists.
  const raceKey = `${race.id}|${(race.alternates || []).join('|')}${race.custom ? JSON.stringify(state.customRaces.find(d => d.id === race.id)) : ''}`;
  if ($('race-info').dataset.race !== raceKey) {
    raceItems = raceTerms(race);
    $('race-info').dataset.race = raceKey;
    $('race-info').innerHTML = `
      ${race.incomplete ? '<p class="warning">Some of this race\'s traits are missing from the source data.</p>' : ''}
      ${termButtons(raceItems)}`;
  }

  renderRaceAdd();
  renderAlternates(data.races.find(r => r.id === state.race));
  renderRaceFeats();
  renderRaceLanguages();
  renderFaith();
  renderDetails();
  renderClasses(view);
  renderCharacterBar();

  // Point buy
  const custom = state.budget === 'custom';
  if (custom) {
    $('points').textContent = 'Scores entered by hand (rolled or given), 3 to 25: no points counted.';
    $('points').classList.remove('over');
  } else {
    const spent = pointsSpent(state.base);
    const left = state.budget - spent;
    $('points').textContent = left >= 0 ? `${spent} spent, ${left} left` : `${spent} spent, ${-left} over budget`;
    $('points').classList.toggle('over', left < 0);
  }

  // Ability rows
  $('flexible-row').hidden = !race.flexible_ability_bonus;
  $('flexible2-row').hidden = !race.dual_talent;
  const adj = racialAdjustments(race, view.flexibleChoice);
  for (const a of ABILITIES) {
    $(`base-${a}`).textContent = state.base[a];
    $(`base-${a}`).title = custom ? 'Entered by hand' : `Costs ${POINT_COSTS[state.base[a]]} points`;
    $(`base-${a}`).hidden = custom;
    $(`base-input-${a}`).hidden = !custom;
    if (document.activeElement !== $(`base-input-${a}`)) $(`base-input-${a}`).value = state.base[a];
    $(`race-${a}`).textContent = adj[a] ? signed(adj[a]) : '';
    $(`inc-${a}`).textContent = stats.increases[a] ? signed(stats.increases[a]) : '';
    $(`score-${a}`).textContent = stats.scores[a];
  }

  // Ability increases: only the levels reached so far are shown
  const reached = INCREASE_LEVELS.filter(lv => state.level >= lv).length;
  INCREASE_LEVELS.forEach((_, i) => { $(`increase-row-${i}`).hidden = i >= reached; });
  $('increases').hidden = reached === 0;
  const unchosen = state.increases.slice(0, reached).filter(a => !a).length;
  $('increase-note').textContent = unchosen ? `${unchosen} increase${unchosen > 1 ? 's' : ''} still to choose.` : '';

  // House rules: a Y/N button for each, and what the ones switched on do.
  $('house-rules').innerHTML = HOUSE_RULES.map(([key, label]) => {
    const on = !!state.houseRules[key];
    return `<button type="button" class="house-rule${on ? ' on' : ''}" data-house-rule="${key}" aria-pressed="${on}">${esc(label)}
      <span class="yn">${on ? 'Y' : 'N'}</span></button>`;
  }).join('');
  $('house-rules-note').textContent = HOUSE_RULES.filter(([k]) => state.houseRules[k]).map(([, , note]) => note).join(' ');
  // Third-party books: a Y/N button for each; checked, its classes join the class lists.
  const tpBooks = data.thirdParty?.books || [];
  $('third-party-card').hidden = !tpBooks.length || !state.houseRules.thirdParty;
  $('third-party-books').innerHTML = tpBooks.map(b => {
    const on = !!state.books[b.id];
    return `<button type="button" class="house-rule${on ? ' on' : ''}" data-book="${esc(b.id)}" aria-pressed="${on}"
      title="${esc(`${b.publisher}${b.author ? `, by ${b.author}` : ''}: ${b.sources.join(' and ')}`)}">${esc(b.name)} <small>(${esc(b.publisher)})</small>
      <span class="yn">${on ? 'Y' : 'N'}</span></button>`;
  }).join('');
  $('third-party-note').textContent = tpBooks.filter(b => state.books[b.id]).map(b => b.note).join(' ');
  // House rules (folded): what's switched on, in one line.
  const rulesOn = HOUSE_RULES.filter(([k]) => state.houseRules[k]).map(([, l]) => l);
  const booksOn = tpBooks.filter(b => state.houseRules.thirdParty && state.books[b.id]).map(b => b.name || b.title || b.id);
  $('game-options-summary').textContent = [rulesOn.length ? `House rules: ${rulesOn.join(', ')}` : 'No house rules on', ...(booksOn.length ? [`Books: ${booksOn.join(', ')}`] : [])].join(' · ');
  setRollOptions({ maxHealing: !!state.houseRules.maxHealing, autoCrit: !!state.houseRules.autoCrit });


  // Armor Class and saving throws, in the Race card; each save has a Roll button.
  const rollRow = (name, value, spec, cls = 'defense-row') => `<div class="${cls}"><span>${esc(name)}</span><b>${esc(signed(value))}</b>
    ${rollButton(spec)}</div>`;
  const saveRow = (name, value) => rollRow(name, value, { title: `${name} save`, check: `${name} save`, groups: [{ attacks: [value] }] })
    .replace(/<\/div>$/, `<button type="button" class="skill-details q-details" data-save-details="${name}" aria-label="What adds to ${name}" title="Details">?</button></div>`);
  // Ability checks: d20 + modifier, a Roll button beside each modifier.
  for (const a of ABILITIES) {
    // An ability check: the modifier plus active effects' bonus on ability checks (good hope...).
    const check = stats.mod[a] + stats.fx.checks + (view.flawFx.checks[a] || 0);
    $(`mod-${a}`).innerHTML = `${esc(signed(stats.mod[a]))}${rollButton({ title: `${ABILITY_NAMES[a]} check${stats.fx.checks ? ` (${signed(stats.fx.checks)} from effects)` : ''}`,
      check: ABILITY_NAMES[a], plain: true, groups: [{ attacks: [check] }] })}`;
  }

  renderSkills(race, view.classes, stats.scores, skillFeatNames());
  renderFeats(view.slots, view.granted, view.ctx);
  renderTraits(app);

  renderCompanion(app, view);
  renderFamiliar(app, view);
  renderManeuvers(app, view);
  renderEidolon(app, view);
  drawBuild();
  renderFlaws();
  renderDrawback();
  renderHeroPoints();
  renderSpells(view);
  renderArmorTab(app, view);
  if (tab === 'spells') renderSpellList(app, view);
  if (tab === 'equipment') renderEquipment(app, view);
  if (tab === 'magic-items') renderMyItems(app);
  if (tab === 'craft') { renderCrafting(app, 'craft'); renderMundaneCraft(app); }
  if (tab === 'weapons') renderMyWeapons(app, view);
  renderTabTodo();
  requestAnimationFrame(() => fitLines());
}

let tabTodo = {};  // { tabId: what's left } from the last render
// The line under the tabs: what the open tab still needs (hidden when nothing).
function showTabTodo() {
  const why = tabTodo[tab];
  $('tab-todo-note').hidden = !why;
  $('tab-todo-note').textContent = why ? `Still to do here: ${why}.` : '';
}

// Tabs with something still to finish (points, ranks, feats, choices...) are tinted light red; the tooltip says what.
function renderTabTodo() {
  const race = data.races.find(r => r.id === state.race);
  const reached = INCREASE_LEVELS.filter(lv => state.level >= lv).length;
  const traitSlots = traitSlotCount(state.houseRules, state.drawback);
  const todo = tabsToDo({
    noRace: !race,
    raceFeatsLeft: view.raceFeats.filter(f => !f.value).length,
    languagesLeft: view.languages ? Math.max(0, view.languages.slots - view.languages.picks.length) : 0,
    pointsLeft: state.budget === 'custom' ? 0 : state.budget - pointsSpent(state.base),
    increasesLeft: state.increases.slice(0, reached).filter(a => !a).length,
    flexibleLeft: (race?.flexible_ability_bonus && !ABILITIES.includes(state.flexible) ? 1 : 0)
      + (race?.dual_talent && !ABILITIES.includes(state.flexible2) ? 1 : 0),
    noClass: !state.classLevels.length,
    classChoicesLeft: view.counts.reduce((n, e) => n + choicesLeft(e.cls, e.level), 0),
    ranksLeft: ranksToDo,
    featsLeft: view.slots.filter(s => !data.featsById.has(state.feats[s.id])).length,
    traitsLeft: state.traits.slice(0, traitSlots).filter(id => data.traitsById.has(id)).length < traitSlots
      ? traitSlots - state.traits.slice(0, traitSlots).filter(id => data.traitsById.has(id)).length : 0,
    ...spellsLeftToChoose(app, view),
    // XP entered that reaches a level the character hasn't taken yet.
    ...(state.xp !== null && state.classLevels.length ? (p => ({ levelsBehind: Math.max(0, p.reached - state.level), xpLevel: p.reached }))(xpProgress(state.xp, state.level, state.xpTrack)) : {}),
  }, {
    feats: view.slots.filter(s => !data.featsById.has(state.feats[s.id])).map(s => s.label),
    raceFeats: view.raceFeats.filter(f => !f.value).map(f => f.trait),
  });
  tabTodo = todo;
  showTabTodo();
  markNextTodo();
  markUndo();
  for (const b of document.querySelectorAll('.tabs [data-tab]')) {
    const why = todo[b.dataset.tab];
    b.classList.toggle('todo', !!why);
    if (why) b.title = `Still to do: ${why}`;
    else b.removeAttribute('title');
  }
}

// A Details popup's table: one row per thing that adds, then the total.
function detailsTable(lines, total, totalText = signed(total)) {
  const rows = lines.map(l => `<tr><td>${esc(l.label)}${l.note ? ` <small class="muted">(${esc(l.note)})</small>` : ''}</td>
    <td class="num">${esc(l.text ?? signed(l.value))}</td></tr>`).join('');
  return `<table class="skill-why"><tbody>${rows}</tbody>
    <tfoot><tr><td><b>Total</b></td><td class="num"><b>${esc(totalText)}</b></td></tr></tfoot></table>`;
}

// Details popup for a saving throw (Race card).
function showSaveDetails(name) {
  const save = { Fortitude: 'fort', Reflex: 'ref', Will: 'will' }[name];
  const b = saveBreakdown({ save, counts: view.counts, mod: view.stats.mod, featNames: view.haveFeats, traits: view.traits,
    effects: activeBonuses(view.buffs, view.customAll).filter(x => x.target === save || x.target === 'saves'), effectTotal: view.stats.fx[save],
    extra: save === 'will' && crossWill() ? [{ label: 'Crossblooded (archetype)', value: crossWill() }] : [] });
  openDetail(`${name} save ${signed(view.stats[save])}`, detailsTable(b.lines, b.total)
    + (b.total !== view.stats[save] ? `<p class="warning">Something else changes this save: the total shown on the card is ${esc(signed(view.stats[save]))}.</p>` : '')
    + situationalHtml(view.situational?.[save]));
}

// A familiar within arm's reach gives its master the Alertness feat (+2 Perception and Sense Motive; +4 from 10 ranks).
function withFamiliarNotes(notes, familiar) {
  if (!familiar) return notes;
  for (const k of ['Perception', 'Sense Motive']) (notes.skills[k] ??= []).push(`Familiar (${familiar.name}) within arm's reach: the Alertness feat, +2 (+4 with 10 or more ranks).`);
  return notes;
}

// Class features that only count in some situations (bravery against fear, trap sense...), under a Details table.
function situationalHtml(notes) {
  return notes?.length ? `<h3>In some situations</h3><ul class="plain-list">${notes.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
}

// Details popup for AC, touch and flat-footed AC (Race card).
// column: 'touch' or 'flat' shows only what counts for touch or flat-footed AC (and what's left out); otherwise all three.
function showAcDetails(column = null) {
  const { stats, gear } = view;
  const armorName = gear.armor && [gear.armor.name, state.armorEnh ? `+${state.armorEnh}` : ''].filter(Boolean).join(' ');
  const shieldName = gear.shield && [gear.shield.name, state.shieldEnh ? `+${state.shieldEnh}` : ''].filter(Boolean).join(' ');
  const monk = view.counts.find(e => MONK_IDS.includes(e.cls.id));
  const b = acBreakdown(stats, { armor: armorName, shield: shieldName, race: view.race.name, monk: monk?.cls.name },
    activeBonuses(view.buffs, view.customAll).filter(x => x.target === 'ac'));
  const cell = v => (v === null ? '<td class="num muted">—</td>' : `<td class="num">${esc(signed(v))}</td>`);
  if (column) {
    const name = column === 'touch' ? 'Touch AC' : 'Flat-footed AC';
    const total = column === 'touch' ? b.totals.touch : b.totals.flat;
    const counted = b.rows.filter(r => r[column] !== null && (r[column] !== 0 || r.label === 'Base'));
    const left = b.rows.filter(r => r[column] === null && r.ac);
    openDetail(`${name} ${total}`, `<table class="skill-why"><tbody>${counted.map(r => `<tr><td>${esc(r.label)}${r.note ? ` <small class="muted">(${esc(r.note)})</small>` : ''}</td>
        <td class="num">${r.label === 'Base' ? '10' : esc(signed(r[column]))}</td></tr>`).join('')}</tbody>
        <tfoot><tr><td><b>Total</b></td><td class="num"><b>${total}</b></td></tr></tfoot></table>
      ${left.length ? `<h3>Left out</h3><ul class="plain-list">${left.map(r => `<li>${esc(r.label)} (${esc(signed(r.ac))})</li>`).join('')}</ul>` : ''}
      <p class="hint">${column === 'touch' ? 'Touch attacks (rays, touch spells) ignore armor, shields and natural armor.'
        : 'Flat-footed (before you act in combat, or caught unaware), you lose your Dex bonus and dodge bonuses; a Dex penalty still counts.'}</p>`);
    return;
  }
  openDetail(`Armor Class ${stats.ac}`, acDetailsHtml());
}
// What makes up AC, touch and flat-footed AC, with miss chance and situational bonuses (the AC Details and the AC popup).
function acDetailsHtml() {
  const { stats, gear } = view;
  const armorName = gear.armor && [gear.armor.name, state.armorEnh ? `+${state.armorEnh}` : ''].filter(Boolean).join(' ');
  const shieldName = gear.shield && [gear.shield.name, state.shieldEnh ? `+${state.shieldEnh}` : ''].filter(Boolean).join(' ');
  const monk = view.counts.find(e => MONK_IDS.includes(e.cls.id));
  const b = acBreakdown(stats, { armor: armorName, shield: shieldName, race: view.race.name, monk: monk?.cls.name },
    activeBonuses(view.buffs, view.customAll).filter(x => x.target === 'ac'));
  const cell = v => (v === null ? '<td class="num muted">—</td>' : `<td class="num">${esc(signed(v))}</td>`);
  const rows = b.rows.map(r => `<tr><td>${esc(r.label)}${r.note ? ` <small class="muted">(${esc(r.note)})</small>` : ''}</td>
    ${r.label === 'Base' ? `<td class="num">10</td><td class="num">10</td><td class="num">10</td>` : cell(r.ac) + cell(r.touch) + cell(r.flat)}</tr>`).join('');
  return `<table class="skill-why"><thead><tr><th></th><th class="num">AC</th><th class="num">Touch</th>
      <th class="num">Flat-footed</th></tr></thead><tbody>${rows}</tbody>
      <tfoot><tr><td><b>Total</b></td><td class="num"><b>${b.totals.ac}</b></td><td class="num"><b>${b.totals.touch}</b></td>
      <td class="num"><b>${b.totals.flat}</b></td></tr></tfoot></table>
    <p class="hint">Touch attacks ignore armor, shields and natural armor. Flat-footed, you lose your Dex bonus and dodge bonuses.</p>
    ${(m => (m ? `<h3>Miss chance</h3><p>${m.chance}% from ${esc(m.from.join(', '))}: an attack that hits you still misses on a d100 roll of ${m.chance} or less.</p>` : ''))(missChance(view.buffs))}
    ${situationalHtml(view.situational?.ac)}`;
}

// Details popup for CMB and CMD (Race card).
function showManeuverDetails() {
  const b = maneuverBreakdown(view.stats, view.size, view.haveFeats, activeBonuses(view.buffs, view.customAll));
  openDetail(`CMB ${signed(b.cmb)} · CMD ${b.cmd}`, `<h3>Combat Maneuver Bonus</h3>${detailsTable(b.cmbRows, b.cmb)}
    <h3>Combat Maneuver Defense</h3>${detailsTable(b.cmdRows, b.cmd, String(b.cmd))}`);
}

// What makes up maximum hit points (the HP Details and the HP popup).
function hpDetailsHtml() {
  const stats = view.stats;
  const levels = view.classLevels;
  if (!levels.length) return '<p>No class yet: hit points come from your class levels (Classes tab).</p>';
  const table = (rows, total) => `<table class="skill-why"><tbody>${rows.map(r => `<tr><td>${esc(r.label)}</td><td class="num">${esc(r.text)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><td><b>Total</b></td><td class="num"><b>${esc(total)}</b></td></tr></tfoot></table>`;
  // 1st level: the full hit die; later levels: the die's average (half + 1); Con at every level (at least 1 a level).
  const con = stats.mod.con;
  const maxHp = !!state.houseRules.maxHp;
  const rows = [{ label: `${levels[0].name} at 1st level: full hit die (${levels[0].hit_die})`, text: String(hitDieSize(levels[0])) }];
  for (const e of classCounts(levels.slice(1))) {
    const each = hpForLevel(e.cls, 1, maxHp);
    rows.push({ label: `${e.cls.name} × ${e.level} more level${e.level === 1 ? '' : 's'}: ${maxHp ? `full hit die ${each} each (Max HP house rule)` : `average ${each} each (${e.cls.hit_die} ÷ 2 + 1)`}`,
                text: String(each * e.level) });
  }
  const dice = levels.reduce((n, c, i) => n + hpForLevel(c, i, maxHp), 0);
  const withCon = levels.reduce((n, c, i) => n + Math.max(1, hpForLevel(c, i, maxHp) + con), 0);
  rows.push({ label: `Constitution modifier (${signed(con)}) × ${levels.length} level${levels.length === 1 ? '' : 's'}${withCon - dice !== con * levels.length ? ' (at least 1 hit point a level)' : ''}`,
              text: signed(withCon - dice) });
  const favoredHp = view.favoredPicks.filter(p => p === 'hp').length;
  if (favoredHp) rows.push({ label: `Favored class bonus: +1 hit point × ${favoredHp}`, text: `+${favoredHp}` });
  if (view.haveFeats.includes('Toughness')) rows.push({ label: 'Feat: Toughness', text: `+${Math.max(3, levels.length)}` });
  // Effects on hit points, each named (a toad familiar, false life...); what the stacking rules leave out as one line.
  if (stats.fx.hp) {
    const hpFx = activeBonuses(view.buffs, view.customAll).filter(x => x.target === 'hp');
    for (const x of hpFx) rows.push({ label: `Effect: ${x.source}`, text: signed(x.value) });
    const listed = hpFx.reduce((n, x) => n + x.value, 0);
    if (listed !== stats.fx.hp) rows.push({ label: 'Effects of the same type do not stack', text: signed(stats.fx.hp - listed) });
  }
  const listed = withCon + favoredHp + (view.haveFeats.includes('Toughness') ? Math.max(3, levels.length) : 0) + stats.fx.hp;
  if (listed !== stats.hp) rows.push({ label: 'Other', text: signed(stats.hp - listed) });
  return table(rows, String(stats.hp))
    + '<p class="hint">Each level after 1st gives the average of its hit die, rounded up (half the die + 1, e.g. d8 = 5). Temporary hit points are on top of this (add them above).</p>';
}

// Details popups for the Results card: maximum hit points, base attack bonus, speed, what's worn, and load.
function showResultDetails(key) {
  const { stats, gear } = view;
  const table = (rows, total) => `<table class="skill-why"><tbody>${rows.map(r => `<tr><td>${esc(r.label)}</td><td class="num">${esc(r.text)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><td><b>Total</b></td><td class="num"><b>${esc(total)}</b></td></tr></tfoot></table>`;
  if (key === 'speed') { showArmorWhy(app, 'speed'); return; }
  if (key === 'hp') {
    openDetail(view.classLevels.length ? `Maximum hit points ${stats.hp}` : 'Hit points', hpDetailsHtml());
    return;
  }
  if (key === 'bab') {
    const rows = view.counts.map(e => ({ label: `${e.cls.name} ${e.level}`, text: signed(e.cls.progression[e.level - 1].bab[0]) }));
    openDetail(`Base attack bonus ${formatBab(stats.bab)}`, table(rows, signed(stats.bab[0]))
      + `<p class="hint">Each class adds its own table's base attack bonus. At +6, +11 and +16 you get another attack, 5 lower each time: ${esc(formatBab(stats.bab))}.</p>`);
    return;
  }
  if (key === 'worn') {
    const items = [[gear.armor, state.armorEnh, 'armor'], [gear.shield, state.shieldEnh, 'shield']].filter(([a]) => a);
    const rows = items.flatMap(([a, enh, k]) => [
      { label: `${a.name}${enh ? ` +${enh}` : ''}${state[`${k}Abilities`]?.length ? ` (${state[`${k}Abilities`].map(x => x.name).join(', ')})` : ''}`,
        text: `${k === 'shield' ? 'shield' : 'armor'} +${a.bonus + (enh || 0)}` },
    ]);
    openDetail('What you wear', rows.length ? `<table class="skill-why"><tbody>${rows.map(r => `<tr><td>${esc(r.label)}</td><td class="num">${esc(r.text)}</td></tr>`).join('')}</tbody></table>
      <dl class="facts"><dt>Max Dex bonus</dt><dd>${gear.maxDex === null ? 'no limit' : esc(signed(gear.maxDex))}</dd>
        <dt>Armor check penalty</dt><dd>${gear.checkPenalty || 'none'}</dd><dt>Arcane spell failure</dt><dd>${gear.spellFailure}%</dd></dl>
      <p class="hint">Change it, and see the Details for each of these, on the Armor tab.</p>` : '<p>No armor or shield. Choose them on the Armor tab.</p>');
    return;
  }
  if (key === 'load' && view.load) {
    const l = view.load;
    openDetail(`Load: ${l.load}`, table([
      { label: `Carrying capacity for Strength ${stats.scores.str}${view.race.size !== 'Medium' ? ` (${view.race.size})` : ''}`,
        text: `light ≤ ${l.capacity.light}, medium ≤ ${l.capacity.medium}, heavy ≤ ${l.capacity.heavy} lbs.` },
      { label: 'Weight carried (armor, weapons, gear and magic items; not coins)', text: `${l.weight} lbs.` },
      ...(l.load === 'light' ? [] : [{ label: 'A medium or heavy load caps your Dex bonus and adds a check penalty (the worse of armor and load counts)',
        text: `Dex at most ${signed(l.maxDex)}, ${l.checkPenalty}` }, { label: 'It also slows you like medium or heavy armor', text: `${view.speed ?? '—'} ft.` }]),
    ], l.load) + '<p class="hint">The Equipment tab\'s Weight carried Details lists every item.</p>');
  }
}

// Extra hit points, in the HP popup (openBigCard('hp')): every way to have hit points above the maximum. The temporary
// hit points you have now; Add temporary hit points (each source rolls or asks for the amount); Spirit Boost, for an
// oracle or when on (healing past the maximum becomes temporary hit points).
const showExtraHp = () => openBigCard('hp');
function extraHpHtml() {
  const oracle = view.counts.find(e => e.cls.id === 'oracle');
  const level = state.spiritBoost || oracle?.level || view.level;
  const temps = state.tempHp.length ? `<table class="skill-why"><tbody>${state.tempHp.map(t => `<tr><td>${esc(t.name)}</td>
      <td class="num">${t.amount}</td><td><button type="button" class="link" data-temp-remove="${esc(t.id)}">remove</button></td></tr>`).join('')}</tbody>
      <tfoot><tr><td><b>Temporary hit points</b></td><td class="num"><b>${state.tempHp.reduce((n, t) => n + t.amount, 0)}</b></td>
      <td><button type="button" class="link" data-temp-clear>clear all</button></td></tr></tfoot></table>`
    : '<p class="hint">None right now.</p>';
  const rows = TEMP_HP_SOURCES.map(s => `<li data-temp-source="${s.id}">
      <div><b>${esc(s.name)}</b> <small class="muted">${esc(s.kind)}</small></div>
      <p class="hint">${esc(s.text)}</p>
      <div class="xtra-row">
        ${s.id === 'custom' ? '<input type="text" data-temp-name placeholder="Source" aria-label="Source of the temporary hit points">' : ''}
        ${s.usesCl ? `<label>Caster level <input type="number" min="1" max="20" value="${view.level}" data-temp-cl></label>` : ''}
        <button type="button" class="primary" data-temp-add>Add</button>
      </div></li>`).join('');
  return `<div class="xtra-hp">
    <h3>Temporary hit points</h3>${temps}
    <p class="hint">Lost first when you take damage, and healing doesn't restore them. From the same source they don't stack
      (the higher counts); from different sources they add up.</p>
    <details class="xtra-add"${state.tempHp.length ? '' : ' open'}><summary>Add temporary hit points</summary><ul class="xtra-list">${rows}</ul></details>
    ${oracle || state.spiritBoost ? `<h3>Spirit Boost (oracle, Life mystery)</h3>
    <label class="check-row"><input type="checkbox" data-spirit-on${state.spiritBoost ? ' checked' : ''}> Healing past my maximum becomes temporary hit points</label>
    <label class="xtra-row">Oracle's level (the most it can give) <input type="number" min="1" max="20" value="${level}" data-spirit-level></label>
    <p class="hint">When the oracle's healing spells heal a target past its maximum, the extra becomes temporary hit points (up to the
      oracle's level) for 1 round per oracle level. With it on, Heal does this for you.</p>` : ''}</div>`;
}

// Perform types (Core Rulebook) and the Core Rulebook's example professions, offered when adding one.
const PERFORM_TYPES = ['act', 'comedy', 'dance', 'keyboard instruments', 'oratory', 'percussion instruments', 'sing', 'string instruments', 'wind instruments'];
const PROFESSIONS = ['architect', 'baker', 'barrister', 'brewer', 'butcher', 'clerk', 'cook', 'courtesan', 'driver', 'engineer',
  'farmer', 'fisherman', 'gambler', 'gardener', 'herbalist', 'innkeeper', 'librarian', 'merchant', 'midwife', 'miller', 'miner',
  'porter', 'sailor', 'scribe', 'shepherd', 'soldier', 'stable master', 'tanner', 'trapper', 'woodcutter'];

// Adding a Craft, Perform or Profession skill, in a popup: the usual ones to tap (ones you have are left out), and a box
// to type any other.
function openSpecialtyPicker(base) {
  const list = { Craft: CRAFTS, Perform: PERFORM_TYPES, Profession: PROFESSIONS }[base] || [];
  const left = list.filter(c => !state.specialties.includes(`${base} (${c})`));
  const what = base === 'Craft' ? 'craft' : base === 'Perform' ? 'type of performance' : 'profession';
  openDetail(`Add a ${what}`, `<div class="specialty-picker" data-base="${esc(base)}">
      <ul class="pick-list specialty-list">${left.map(c => `<li><button type="button" data-specialty-pick="${esc(c)}">${esc(c[0].toUpperCase() + c.slice(1))}</button></li>`).join('')}</ul>
      <div class="add-specialty">
        <input type="text" placeholder="Or type another ${esc(what)}" aria-label="Another ${esc(what)}">
        <button type="button" class="primary" data-specialty-add>Add</button>
      </div>
      <p class="hint">It becomes its own skill row (${esc(base)} (…)) where you put ranks.${base === 'Perform' ? ' A bard\u2019s versatile performance uses these.' : ''}</p>
    </div>`);
}

// What a skill does, as the SRD gives it (data/skills.json, Core Rulebook): its description, then each section (Check,
// Action, Try Again, Special, Untrained...) with its tables. "Knowledge (arcana)", "Craft (bows)": the skill's own entry.
function skillTextHtml(name) {
  const custom = (state.customSkills || []).find(d => d.name === name);
  if (custom) return custom.description ? `<h3>${esc(name)}</h3>${paragraphs(custom.description)}` : '';
  const base = splitSkill(name).base || name;
  const s = data.skillTextByName?.get(base) || data.skillTextByName?.get(name);
  if (!s) return '';
  const blocks = list => list.map(x => (x.table !== undefined
    ? `<div class="table-scroll"><table class="skill-why srd-table">${x.table && x.table !== x.rows[0]?.[0] ? `<caption>${esc(x.table)}</caption>` : ''}
        ${x.rows.map((r, i) => `<tr>${r.map(c => (i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`)).join('')}</tr>`).join('')}</table></div>`
    : paragraphs(x.text))).join('');
  return `<div class="skill-text"><h3>What ${esc(base)} does</h3><p>${esc(s.description)}</p>
    ${s.sections.map(sec => `${sec.name ? `<h4>${esc(sec.name)}</h4>` : ''}${blocks(sec.blocks)}`).join('')}
    <p class="hint">${esc(s.source)}, ${esc(base)} skill.</p></div>`;
}

// The Skills tab's Details popup for one skill, and the one for skill ranks (set by renderSkills, which has what they need).
let showSkillDetails = () => {};
let showRankDetails = () => {};

let ranksToDo = 0;  // skill ranks left to spend (negative: too many), for the Skills tab's tint

function renderSkills(race, classes, scores, featNames) {
  // Class skills from the classes, plus any a chosen trait makes a class skill.
  const byClass = classSkillTest([...classes, pathSkills()]);
  const isClassSkill = name => view.allClassSkills || byClass(name) || view.traitFx.classSkills.has(name) || customClassSkill(name);
  const racial = racialSkillBonuses(race);
  const byLevel = skillRanksByLevel({
    race, classLevels: view.classLevels, favoredClassId: view.favoredClassId, baseScores: state.base,
    flexibleChoice: view.flexibleChoice, increases: state.increases, favoredPicks: view.favoredPicks,
  });
  const available = byLevel.reduce((n, r) => n + r.total, 0);
  const names = skillRowNames();
  const used = names.reduce((sum, n) => sum + (state.skills[n] || 0), 0);
  ranksToDo = available - used;
  // Skill ranks in a popup: what each level gives (class ranks + Int, Skilled, favored class) and where they went.
  showRankDetails = () => {
    const spent = names.filter(n => state.skills[n]).map(n => [n, state.skills[n]]);
    const skilledCol = byLevel.some(r => r.skilled), favCol = byLevel.some(r => r.favored);
    openDetail(`Skill ranks: ${used} of ${available} used`, `
      <table class="skill-why"><thead><tr><th>Level</th><th>Class</th><th class="num">Class + Int</th>
        ${skilledCol ? `<th class="num">${esc(race.name)} (Skilled)</th>` : ''}${favCol ? '<th class="num">Favored class</th>' : ''}<th class="num">Ranks</th></tr></thead>
        <tbody>${byLevel.map(r => `<tr><td>${r.level}</td><td>${esc(r.cls.name)}</td>
          <td class="num">${r.perLevel} ${esc(signed(r.intMod))}${r.perLevel + r.intMod < 1 ? ' (at least 1)' : ''} = ${r.fromClass}</td>
          ${skilledCol ? `<td class="num">${r.skilled ? '+1' : ''}</td>` : ''}${favCol ? `<td class="num">${r.favored ? '+1' : ''}</td>` : ''}
          <td class="num"><b>${r.total}</b></td></tr>`).join('')}</tbody>
        <tfoot><tr><td colspan="${3 + skilledCol + favCol}"><b>Ranks in all</b></td><td class="num"><b>${available}</b></td></tr></tfoot></table>
      <p class="hint">Int counts as it was at each level (with that level's ability increases). Choose +1 skill rank as a
        favored class bonus on the Classes tab.</p>
      <h3>Where they went (${used})</h3>
      ${spent.length ? `<table class="skill-why"><tbody>${spent.map(([n, k]) => `<tr><td>${esc(n)}${isClassSkill(n) ? ' <small class="muted">class skill, +3</small>' : ''}</td>
        <td class="num">${k}</td></tr>`).join('')}</tbody></table>` : '<p class="hint">No ranks spent yet.</p>'}
      <p>${used > available ? `<b class="warning">${used - available} more than you have.</b>` : `<b>${available - used} left.</b>`}
        At most ${state.level} rank${state.level === 1 ? '' : 's'} in one skill (your level).</p>`);
  };
  // The filter buttons (all, class skills, with ranks, by ability, trained only) and Custom.
  renderSkillFilters();
  const match = name => {
    const info = skillInfo(name);
    if (skillFilter === 'class') return isClassSkill(name);
    if (skillFilter === 'ranks') return (state.skills[name] || 0) > 0;
    if (skillFilter === 'trained') return !!info?.trained;
    if (skillFilter === 'custom') return !!info?.custom;
    if (skillFilter) return info?.ability === skillFilter;
    return true;
  };
  const shownNames = names.filter(match);
  $('skill-count').textContent = `${used} of ${available} ranks used`;
  $('skill-count').classList.toggle('over', used > available);

  const checkPenalty = view.gear.checkPenalty;
  $('skills-hint').innerHTML = esc(
    `At most ${state.level} rank${state.level === 1 ? '' : 's'} in each skill. Class skills get +3 once they have a rank.` +
    (checkPenalty ? ` Your armor's check penalty (${checkPenalty}) applies to Str and Dex skills.` : ''))
    + ' Details explains what a trained-only skill allows without ranks.';

  // Everything that adds to a skill, by name, in a popup.
  showSkillDetails = name => {
    const ranks = state.skills[name] || 0;
    const b = skillBreakdown({ name, ranks, scores, isClassSkill: isClassSkill(name), racialBonuses: racial, raceName: race.name,
      featNames, checkPenalty, traits: view.traits, effects: activeBonuses(view.buffs, view.customAll).filter(x => x.target === 'skills' || x.target === oneSkillKey(name)),
      effectTotal: view.stats.fx.skills + oneSkillFx(name), size: view.size, damage: view.stats.damage });
    if (flawSkill(name)) { b.lines.push({ label: 'Flaw (Feeble or Inattentive)', value: flawSkill(name) }); b.total += flawSkill(name); }
    const info = skillInfo(name);
    openDetail(`${name} ${signed(b.total)}`, `
      ${detailsTable(b.lines, b.total)}
      ${b.usable ? '' : '<p class="warning">Trained only: the Core Rulebook allows no use of this skill without at least 1 rank. The Roll button is there in case your group allows it.</p>'}
      ${b.limited ? `<p class="hint">${esc(b.limited)}</p>` : ''}
      ${info.acp && !checkPenalty ? '<p class="hint">Armor check penalties would apply to this skill.</p>' : ''}
      ${b.lines.length <= 2 && b.usable ? '<p class="hint">With no ranks, a skill uses just its ability modifier (and any bonuses).</p>' : ''}
      ${situationalHtml(view.situational?.skills[splitSkill(name).base] || view.situational?.skills[name])}
      ${skillTextHtml(name)}`);
  };
  const details = name => `<button type="button" class="skill-details q-details" data-skill-details="${esc(name)}" aria-label="What adds to ${esc(name)}" title="Details">?</button>`;
  $('skill-rows').innerHTML =
    shownNames.map(name => {
    const info = skillInfo(name);
    // Only Craft/Perform/Profession have player-added specialties; "Knowledge (arcana)" is a skill of its own.
    const specialty = info.family ? splitSkill(name).specialty : null;
    const classSkill = isClassSkill(name);
    const tags = [classSkill ? '<span class="tag">class</span>' : '', info.trained ? '<span class="tag muted">trained only</span>' : ''].join(' ');

    // A family row (plain "Craft") holds the box for adding specialties; ranks go on the specialties.
    if (info.family && !specialty) {
      const untrained = skillTotal({ name, ranks: 0, scores, isClassSkill: false, checkPenalty, effectBonus: view.stats.fx.skills + oneSkillFx(name) + flawSkill(name), size: view.size, damage: view.stats.damage });
      return `<tr class="family" data-row-skill="${esc(name)}">
        <td><div class="skill-name">${esc(name)} ${tags}
          <button type="button" class="add-specialty-button" data-open-specialty="${esc(name)}">+ Add a ${esc(name === 'Craft' ? 'craft' : name === 'Perform' ? 'type of performance' : 'profession')}</button></div></td>
        <td></td>
        <td class="total">${signed(untrained.total)}${rollButton({ title: `${name} check (untrained)`, check: name, plain: true, groups: [{ attacks: [untrained.total] }] })}${details(name)}</td>
      </tr>`;
    }

    const ranks = state.skills[name] || 0;
    const t = skillTotal({ name, ranks, scores, isClassSkill: classSkill, racialBonuses: racial, featNames, checkPenalty,
                            traitBonuses: view.traitFx.skills, effectBonus: view.stats.fx.skills + oneSkillFx(name) + flawSkill(name), size: view.size, damage: view.stats.damage });
    return `<tr${specialty ? ' class="specialty"' : ''} data-row-skill="${esc(name)}">
      <td><div class="skill-name">${esc(name)} ${tags}
          ${specialty ? `<button type="button" class="link" data-remove-specialty="${esc(name)}" aria-label="Remove ${esc(name)}">remove</button>` : ''}
          ${info.custom ? `<span class="tag muted">custom</span> <button type="button" class="link" data-csk-edit="${esc(name)}">change</button>` : ''}</div>
        ${ranks > state.level ? `<div class="warning">More than ${state.level} ranks</div>` : ''}</td>
      <td><span class="base">
        <button type="button" data-skill="${esc(name)}" data-skill-step="-1" aria-label="Fewer ranks in ${esc(name)}">−</button>
        <span class="value">${ranks}</span>
        <button type="button" data-skill="${esc(name)}" data-skill-step="1" aria-label="More ranks in ${esc(name)}">+</button>
      </span></td>
      <td class="total">${signed(t.total)}${rollButton({ title: `${name} check${t.usable ? '' : ' (untrained)'}`, check: name, plain: true, groups: [{ attacks: [t.total] }] })}${details(name)}</td>
    </tr>`;
  }).join('');
}

// Build tab, Race card: one Choose a race button opens every race A to Z (with a search box; players needn't know
// which book or kind a race is), and Make a custom race opens the Custom race builder in the card.
let raceCustomOpen = false;
let crDraft = null;
const freshRace = () => ({ id: '', name: '', size: 'Medium', type: 'humanoid', speed: 30, flexible: true,
  mods: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 }, lowLight: false, darkvision: false, bonusFeat: false, skilled: false,
  languages: ['Common'], bonusLanguages: [], traits: [], summary: '' });
function renderRaceAdd() {
  const cur = data.races.find(r => r.id === state.race);
  // The hidden list keeps every race (custom ones too) so code that reads it sees the race.
  const opts = groupedOptions(data.races, RACE_GROUPS);
  if ($('race').dataset.opts !== String(data.races.length) + (state.customRaces || []).map(d => d.id + d.name).join()) {
    $('race').innerHTML = opts;
    $('race').dataset.opts = String(data.races.length) + (state.customRaces || []).map(d => d.id + d.name).join();
  }
  $('race').value = state.race;
  $('race-current').textContent = cur ? cur.name : '';
  $('race-add-buttons').innerHTML = `<button type="button" class="primary" data-race-choose>${cur ? `Choose a race <small>(now ${esc(cur.name)})</small>` : 'Choose a race'}</button>`
    + (cur?.custom ? `<button type="button" data-race-change>Change ${esc(cur.name)}</button>` : '');
  $('race-custom-wrap').hidden = !raceCustomOpen;
  if (raceCustomOpen) renderRaceCustom();
}
function renderRaceCustom() {
  crDraft ??= freshRace();
  const d = crDraft;
  const opt = (list, v) => list.map(([k, l]) => `<option value="${esc(String(k))}"${String(k) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('');
  const modOpts = [[-4, '−4'], [-2, '−2'], [0, '0'], [2, '+2'], [4, '+4']];
  $('race-custom-wrap').innerHTML = `<div class="custom-builder">
    <div class="custom-grid">
      <label>Name <input type="text" data-cr="name" value="${esc(d.name)}" placeholder="e.g. Sky folk" maxlength="40"></label>
      <label>Size <select data-cr="size">${opt(RACE_SIZES.map(s => [s, s]), d.size)}</select></label>
      <label>Type <select data-cr="type">${opt(RACE_TYPES.map(s => [s, s[0].toUpperCase() + s.slice(1)]), d.type)}</select></label>
      <label>Base speed <select data-cr="speed">${opt(RACE_SPEEDS.map(s => [s, `${s} ft.`]), d.speed)}</select></label>
    </div>
    <h3>Ability scores</h3>
    <label class="check-row"><input type="checkbox" data-cr="flexible"${d.flexible ? ' checked' : ''}> +2 to one ability of my choice (like a human)</label>
    ${d.flexible ? '' : `<div class="custom-grid">${ABILITIES.map(a => `<label>${ABILITY_NAMES[a]} <select data-cr-mod="${a}">${opt(modOpts, d.mods[a])}</select></label>`).join('')}</div>`}
    <h3>Traits</h3>
    <div class="custom-grid">
      <label class="check-row"><input type="checkbox" data-cr="bonusFeat"${d.bonusFeat ? ' checked' : ''}> Bonus feat at 1st level</label>
      <label class="check-row"><input type="checkbox" data-cr="skilled"${d.skilled ? ' checked' : ''}> Skilled (+1 skill rank a level)</label>
      <label class="check-row"><input type="checkbox" data-cr="darkvision"${d.darkvision ? ' checked' : ''}> Darkvision 60 ft.</label>
      <label class="check-row"><input type="checkbox" data-cr="lowLight"${d.lowLight ? ' checked' : ''}> Low-light vision</label>
    </div>
    ${d.traits.length ? `<ul class="plain-list custom-powers">${d.traits.map((t, i) => `<li><span><b>${esc(t.name)}</b>${t.text ? ` <small class="muted">${esc(t.text.slice(0, 80))}</small>` : ''}</span>
      <button type="button" class="link" data-cr-trait-remove="${i}">remove</button></li>`).join('')}</ul>` : ''}
    <div class="custom-add custom-grid">
      <label>Other trait <input type="text" id="cr-t-name" placeholder="e.g. Glide" maxlength="60"></label>
      <label>What it does <input type="text" id="cr-t-text" placeholder="Short rules text" maxlength="1000"></label>
      <button type="button" data-cr-trait-add>Add this trait</button></div>
    <div class="custom-grid">
      <label>Languages <input type="text" data-cr-langs="languages" value="${esc(d.languages.join(', '))}" placeholder="Common"></label>
      <label>Bonus languages <input type="text" data-cr-langs="bonusLanguages" value="${esc(d.bonusLanguages.join(', '))}" placeholder="e.g. Elven, Sylvan"></label>
    </div>
    <label>About the race <textarea data-cr="summary" rows="2" maxlength="1000">${esc(d.summary)}</textarea></label>
    <p class="hint">Its ability scores, size, speed, senses, languages, bonus feat and Skilled count like any race's; other traits are listed with their text.</p>
    <div class="line-controls"><button type="button" class="primary" data-cr-save>${d.id ? 'Save changes' : 'Add it and use it'}</button>
      <button type="button" data-cr-clear>${d.id ? 'Stop changing it' : 'Clear'}</button>
      ${d.id ? '<button type="button" data-cr-delete>Delete it</button>' : ''}
      <button type="button" data-cr-cancel>Cancel</button></div></div>`;
}
// One line under a race's name in the Choose a race list: size, ability changes and its kind.
const RACE_KINDS = Object.fromEntries(RACE_GROUPS.map(([g, l]) => [g, l === 'My custom races' ? 'Custom' : l]));
function raceLine(r) {
  const mods = ABILITIES.map(a => [a, r.ability_modifiers?.[a]]).filter(([, v]) => v).map(([a, v]) => `${v > 0 ? '+' : '−'}${Math.abs(v)} ${ABILITY_NAMES[a].slice(0, 3)}`);
  return [r.size, r.flexible_ability_bonus ? '+2 to one ability' : mods.join(', '), RACE_KINDS[r.category] || ''].filter(Boolean).join(' · ');
}
// The Choose a race popup: a search box, every race A to Z (custom ones marked), and Make a custom race.
function popRacePicker() {
  const races = offeredRaces().sort((a, b) => a.name.localeCompare(b.name));
  openDetail('Choose a race', `<input type="search" class="pick-search" placeholder="Search races by name" autocomplete="off" aria-label="Search races">
    <div class="pick-column">${races.map(r => `<button type="button" data-race-pick="${esc(r.id)}" data-name="${esc(r.name.toLowerCase())}"
      aria-pressed="${r.id === state.race}"><b>${esc(r.name)}</b><small>${esc(raceLine(r))}</small></button>`).join('')}</div>
    <p class="hint pick-none" hidden>No race by that name.</p>
    <p class="hint">Tap a race to become it; its traits show in the Race card. Not here? Make your own:</p>`,
  [{ label: 'Make a custom race', run: () => { crDraft = freshRace(); raceCustomOpen = true; render(); $('race-custom-wrap').scrollIntoView({ block: 'start' }); } }]);
  const body = $('detail-body');
  body.querySelector('.pick-search').addEventListener('input', e => filterPicks(body, e.target.value));
  body.querySelector('.pick-column').addEventListener('click', e => {
    const p = e.target.closest('[data-race-pick]');
    if (!p) return;
    $('detail-dialog').close();
    raceCustomOpen = false;
    if (p.dataset.racePick !== state.race) update({ race: p.dataset.racePick, alternates: [] });
    else render();
  });
}
function initRaceAdd() {
  $('race-add-buttons').addEventListener('click', e => {
    if (e.target.closest('[data-race-choose]')) { popRacePicker(); return; }
    if (e.target.closest('[data-race-change]')) {
      const d = state.customRaces.find(x => x.id === state.race);
      if (d) { crDraft = structuredClone(d); raceCustomOpen = true; render(); }
    }
  });
  const box = $('race-custom-wrap');
  const splitNames = v => v.split(',').map(x => x.trim()).filter(Boolean);
  box.addEventListener('input', e => {
    const k = e.target.dataset.cr;
    if (k === 'name' || k === 'summary') crDraft[k] = e.target.value;
    else if (e.target.dataset.crLangs) crDraft[e.target.dataset.crLangs] = splitNames(e.target.value);
  });
  box.addEventListener('change', e => {
    const k = e.target.dataset.cr;
    if (k === 'speed') crDraft.speed = Number(e.target.value);
    else if (k === 'size' || k === 'type') crDraft[k] = e.target.value;
    else if (k === 'flexible') { crDraft.flexible = e.target.checked; renderRaceCustom(); }
    else if (['bonusFeat', 'skilled', 'darkvision', 'lowLight'].includes(k)) crDraft[k] = e.target.checked;
    else if (e.target.dataset.crMod) crDraft.mods[e.target.dataset.crMod] = Number(e.target.value);
  });
  box.addEventListener('click', e => {
    if (e.target.closest('[data-cr-trait-add]')) {
      const name = box.querySelector('#cr-t-name').value.trim();
      if (!name) return;
      crDraft.traits.push({ name, text: box.querySelector('#cr-t-text').value.trim() });
      renderRaceCustom();
      return;
    }
    const tr = e.target.closest('[data-cr-trait-remove]');
    if (tr) { crDraft.traits.splice(Number(tr.dataset.crTraitRemove), 1); renderRaceCustom(); return; }
    if (e.target.closest('[data-cr-clear]')) { crDraft = freshRace(); renderRaceCustom(); return; }
    if (e.target.closest('[data-cr-cancel]')) { crDraft = freshRace(); raceCustomOpen = false; render(); return; }
    if (e.target.closest('[data-cr-delete]')) {
      const id = crDraft.id;
      if (!confirm(`Delete ${crDraft.name || 'this race'}?${state.race === id ? ' Your character goes back to human.' : ''}`)) return;
      update({ customRaces: state.customRaces.filter(x => x.id !== id), ...(state.race === id ? { race: DEFAULTS.race, alternates: [] } : {}) });
      crDraft = freshRace(); raceCustomOpen = false; render();
      return;
    }
    if (!e.target.closest('[data-cr-save]')) return;
    const def = { ...crDraft, name: crDraft.name.trim() || 'Custom race' };
    const isNew = !def.id;
    if (isNew) def.id = `cr-${Date.now().toString(36)}`;
    const list = isNew ? [...state.customRaces, def] : state.customRaces.map(x => (x.id === def.id ? def : x));
    state.customRaces = list;
    syncCustomRaces();
    update({ customRaces: list, ...(isNew || state.race === def.id ? { race: def.id, alternates: [] } : {}) });
    crDraft = freshRace(); raceCustomOpen = false; render();
  });
}

// Classes tab: one Add a level button opens every class A to Z (with a search box; players needn't know which kind a
// class is); tap one to read it and add a level. Make a custom class opens the Custom class builder.
let classCustomOpen = false;
let classOffer = { offered: [], classLevels: [] };
let ccDraft = null;
const freshClass = () => ({ id: '', name: '', hitDie: 8, bab: 'medium', fort: true, ref: false, will: false, skillRanks: 4, classSkills: [], features: [], summary: '' });
function renderClassAdd(offered, classLevels) {
  classOffer = { offered, classLevels };
  $('class-add-buttons').innerHTML = classLevels.length >= 20 ? '<p class="hint">You have all 20 levels.</p>'
    : `<button type="button" class="primary" data-class-choose>${classLevels.length ? `Add a level <small>(level ${classLevels.length + 1})</small>` : 'Choose a class'}</button>`;
  $('class-custom-wrap').hidden = !classCustomOpen;
  if (classCustomOpen) renderClassCustom();
}
// One line under a class's name in the Add a level list: hit die, skill ranks, its kind, levels you have, and for a
// prestige class whether you meet its requirements. HTML (the ✓ or ✗ mark).
const CLASS_KINDS = Object.fromEntries(CLASS_GROUPS.map(([g, l]) => [g, l === 'My custom classes' ? 'Custom' : l]));
function classLine(c, classLevels) {
  const have = classLevels.filter(x => (x?.id ?? x) === c.id).length;
  const req = prestigeNow(c);
  const ranks = parseInt(c.skill_ranks_per_level, 10);
  return [c.hit_die ? `${c.hit_die} hit die` : '', ranks ? `${ranks} + Int skill ranks` : '',
    CLASS_KINDS[c.category || 'base'] || '', have ? `you have ${have} level${have > 1 ? 's' : ''}` : ''].filter(Boolean).map(esc).join(' · ')
    + (req ? ` · ${STATUS_ICON[req.status]} ${req.status === 'met' ? 'requirements met' : !classLevels.length ? 'not at 1st level' : req.status === 'unknown' ? 'some requirements can’t be checked' : 'requirements not met'}` : '');
}
// The Add a level popup: a search box, the classes you have first (in the order taken), then every other class you can
// take A to Z, and Make a custom class.
function popClassPicker() {
  const { offered, classLevels } = classOffer;
  const mine = [...new Set(classLevels.map(x => x?.id ?? x))].map(id => offered.find(c => c.id === id)).filter(Boolean);
  const rest = offered.filter(c => !mine.includes(c)).sort((a, b) => a.name.localeCompare(b.name));
  const row = c => `<button type="button" data-class-open="${esc(c.id)}" data-name="${esc(c.name.toLowerCase())}"
      ${(!classLevels.length && c.category === 'prestige') ? ' class="muted"' : ''}><b>${esc(c.name)}</b><small>${classLine(c, classLevels)}</small></button>`;
  openDetail(classLevels.length ? `Add level ${classLevels.length + 1}` : 'Choose a class', `<input type="search" class="pick-search" placeholder="Search classes by name" autocomplete="off" aria-label="Search classes">
    ${mine.length ? `<h3 class="pick-heading">Your class${mine.length > 1 ? 'es' : ''}</h3><div class="pick-column">${mine.map(row).join('')}</div>
      <h3 class="pick-heading">All classes</h3>` : ''}<div class="pick-column">${rest.map(row).join('')}</div>
    <p class="hint pick-none" hidden>No class by that name.</p>
    <p class="hint">Tap a class to read it and add a level. Not here? Make your own:</p>`,
  [{ label: 'Make a custom class', run: () => { ccDraft = freshClass(); classCustomOpen = true; render(); $('class-custom-wrap').scrollIntoView({ block: 'start' }); } }]);
  const body = $('detail-body');
  body.querySelector('.pick-search').addEventListener('input', e => filterPicks(body, e.target.value));
  for (const col of body.querySelectorAll('.pick-column')) col.addEventListener('click', e => { const b = e.target.closest('[data-class-open]'); if (b) popClass(b.dataset.classOpen); });
}
// Hides the rows of a popup's pick list whose name doesn't contain the search words.
function filterPicks(body, text) {
  const q = text.trim().toLowerCase();
  let shown = 0;
  for (const b of body.querySelectorAll('.pick-column [data-name]')) { b.hidden = !!q && !b.dataset.name.includes(q); shown += !b.hidden; }
  body.querySelector('.pick-none').hidden = shown > 0;
  // A heading goes with the list after it: hidden when none of that list's rows are shown.
  for (const h of body.querySelectorAll('.pick-heading')) h.hidden = ![...h.nextElementSibling.children].some(b => !b.hidden);
}
function renderClassCustom() {
  ccDraft ??= freshClass();
  const d = ccDraft;
  const opt = (list, v) => list.map(([k, l]) => `<option value="${esc(String(k))}"${String(k) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('');
  const skillNames = SKILLS.filter(s => !s.book || bookOn(s.book)).map(s => s.name);
  $('class-custom-wrap').innerHTML = `<div class="custom-builder">
    <div class="custom-grid">
      <label>Name <input type="text" data-cc="name" value="${esc(d.name)}" placeholder="e.g. Spellblade" maxlength="40"></label>
      <label>Hit die <select data-cc="hitDie">${opt([[6, 'd6'], [8, 'd8'], [10, 'd10'], [12, 'd12']], d.hitDie)}</select></label>
      <label>Base attack <select data-cc="bab">${opt(BAB_KINDS, d.bab)}</select></label>
      <label>Skill ranks a level <select data-cc="skillRanks">${opt([[2, '2'], [4, '4'], [6, '6'], [8, '8']], d.skillRanks)} </select></label>
    </div>
    <div class="custom-grid"><span>Good saves:</span>
      ${['fort', 'ref', 'will'].map(k => `<label class="check-row"><input type="checkbox" data-cc="${k}"${d[k] ? ' checked' : ''}> ${{ fort: 'Fortitude', ref: 'Reflex', will: 'Will' }[k]}</label>`).join('')}</div>
    <details><summary>Class skills (${d.classSkills.length})</summary><div class="lang-list">${skillNames.map(n => `<label class="check-row"><input type="checkbox" data-cc-skill="${esc(n)}"${d.classSkills.includes(n) ? ' checked' : ''}> ${esc(n)}</label>`).join('')}</div></details>
    <h3>Class features</h3>
    ${d.features.length ? `<ul class="plain-list custom-powers">${d.features.map((f, i) => `<li><span>Level ${f.level}: <b>${esc(f.name)}</b>${f.text ? ` <small class="muted">${esc(f.text.slice(0, 80))}</small>` : ''}</span>
      <button type="button" class="link" data-cc-feature-remove="${i}">remove</button></li>`).join('')}</ul>` : '<p class="hint">None yet.</p>'}
    <div class="custom-add custom-grid">
      <label>Level <select id="cc-f-level">${opt(Array.from({ length: 20 }, (_, i) => [i + 1, String(i + 1)]), 1)}</select></label>
      <label>Feature <input type="text" id="cc-f-name" placeholder="e.g. Arcane strike" maxlength="60"></label>
      <label>What it does <input type="text" id="cc-f-text" placeholder="Short rules text" maxlength="1000"></label>
      <button type="button" data-cc-feature-add>Add this feature</button></div>
    <label>About the class <textarea data-cc="summary" rows="2" maxlength="1000">${esc(d.summary)}</textarea></label>
    <p class="hint">It takes levels like any class (hit points, base attack, saves, skill ranks, class skills); its features are listed at their levels with their text. No spellcasting.</p>
    <div class="line-controls"><button type="button" class="primary" data-cc-save>${d.id ? 'Save changes' : 'Add it'}</button>
      <button type="button" data-cc-clear>${d.id ? 'Stop changing it' : 'Clear'}</button>
      ${d.id ? '<button type="button" data-cc-delete>Delete it</button>' : ''}
      <button type="button" data-cc-cancel>Cancel</button></div></div>`;
}
function initClassAdd() {
  $('class-add-buttons').addEventListener('click', e => { if (e.target.closest('[data-class-choose]')) popClassPicker(); });
  const box = $('class-custom-wrap');
  box.addEventListener('input', e => { const k = e.target.dataset.cc; if (k === 'name' || k === 'summary') ccDraft[k] = e.target.value; });
  box.addEventListener('change', e => {
    const k = e.target.dataset.cc;
    if (['hitDie', 'skillRanks'].includes(k)) ccDraft[k] = Number(e.target.value);
    else if (k === 'bab') ccDraft.bab = e.target.value;
    else if (['fort', 'ref', 'will'].includes(k)) ccDraft[k] = e.target.checked;
    else if (e.target.dataset.ccSkill) {
      const n = e.target.dataset.ccSkill;
      ccDraft.classSkills = e.target.checked ? [...new Set([...ccDraft.classSkills, n])] : ccDraft.classSkills.filter(x => x !== n);
      const sum = box.querySelector('details summary'); if (sum) sum.textContent = `Class skills (${ccDraft.classSkills.length})`;
    }
  });
  box.addEventListener('click', e => {
    if (e.target.closest('[data-cc-feature-add]')) {
      const name = box.querySelector('#cc-f-name').value.trim();
      if (!name) return;
      ccDraft.features.push({ level: Number(box.querySelector('#cc-f-level').value), name, text: box.querySelector('#cc-f-text').value.trim() });
      ccDraft.features.sort((a, b) => a.level - b.level);
      renderClassCustom();
      return;
    }
    const fr = e.target.closest('[data-cc-feature-remove]');
    if (fr) { ccDraft.features.splice(Number(fr.dataset.ccFeatureRemove), 1); renderClassCustom(); return; }
    if (e.target.closest('[data-cc-clear]')) { ccDraft = freshClass(); renderClassCustom(); return; }
    if (e.target.closest('[data-cc-cancel]')) { ccDraft = freshClass(); classCustomOpen = false; render(); return; }
    if (e.target.closest('[data-cc-delete]')) {
      const id = ccDraft.id;
      const n = state.classLevels.filter(x => x === id).length;
      if (!confirm(`Delete ${ccDraft.name || 'this class'}${n ? ` (and your ${n} level${n === 1 ? '' : 's'} of it)` : ''}?`)) return;
      const keep = state.classLevels.map((x, i) => [x, i]).filter(([x]) => x !== id);
      update({ customClasses: state.customClasses.filter(x => x.id !== id), classLevels: keep.map(([x]) => x), favoredPicks: keep.map(([, i]) => state.favoredPicks[i]).filter(Boolean) });
      ccDraft = freshClass(); classCustomOpen = false; render();
      return;
    }
    if (!e.target.closest('[data-cc-save]')) return;
    const def = { ...ccDraft, name: ccDraft.name.trim() || 'Custom class' };
    const isNew = !def.id;
    if (isNew) def.id = `cc-${Date.now().toString(36)}`;
    update({ customClasses: isNew ? [...state.customClasses, def] : state.customClasses.map(x => (x.id === def.id ? def : x)) });
    ccDraft = freshClass(); classCustomOpen = false; render();
    if (isNew) popClass(def.id);
  });
}

// Skills tab: filter buttons and the Custom skill builder.
let skillFilter = '';
let skillCustomOpen = false;
let skDraft = null;
const freshSkill = () => ({ id: '', name: '', ability: 'int', trained: false, acp: false, classSkill: false, description: '' });
const SKILL_FILTERS = [['', 'All'], ['class', 'Class skills'], ['ranks', 'With ranks'], ['str', 'Str'], ['dex', 'Dex'], ['con', 'Con'],
  ['int', 'Int'], ['wis', 'Wis'], ['cha', 'Cha'], ['trained', 'Trained only']];
function renderSkillFilters() {
  const list = [...SKILL_FILTERS, ...(state.customSkills.length ? [['custom', 'My custom skills']] : [])];
  $('skill-filter-buttons').innerHTML = list.map(([k, l]) => `<button type="button" data-skill-filter="${k}" aria-pressed="${!skillCustomOpen && skillFilter === k}">${esc(l)}</button>`).join('')
    + `<button type="button" class="add-custom" data-skill-custom aria-pressed="${skillCustomOpen}">Custom</button>`;
  $('skill-custom-wrap').hidden = !skillCustomOpen;
  if (skillCustomOpen) renderSkillCustom();
}
function renderSkillCustom() {
  skDraft ??= freshSkill();
  const d = skDraft;
  const opt = (list, v) => list.map(([k, l]) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(l)}</option>`).join('');
  $('skill-custom-wrap').innerHTML = `<div class="custom-builder">
    <div class="custom-grid">
      <label>Name <input type="text" data-csk="name" value="${esc(d.name)}" placeholder="e.g. Sailing" maxlength="40"></label>
      <label>Key ability <select data-csk="ability">${opt([['str', 'Strength'], ['dex', 'Dexterity'], ['con', 'Constitution'], ['int', 'Intelligence'], ['wis', 'Wisdom'], ['cha', 'Charisma']], d.ability)}</select></label>
      <label class="check-row"><input type="checkbox" data-csk="trained"${d.trained ? ' checked' : ''}> Trained only</label>
      <label class="check-row"><input type="checkbox" data-csk="acp"${d.acp ? ' checked' : ''}> Armor check penalty applies</label>
      <label class="check-row"><input type="checkbox" data-csk="classSkill"${d.classSkill ? ' checked' : ''}> A class skill for me (+3 with a rank)</label>
    </div>
    <label>What it does <textarea data-csk="description" rows="2" maxlength="1000" placeholder="How the skill is used">${esc(d.description)}</textarea></label>
    <p class="hint">It joins your skills: put ranks in it like any other; it shows on the Character tab with its roll.</p>
    <div class="line-controls"><button type="button" class="primary" data-csk-save>${d.id ? 'Save changes' : 'Add it'}</button>
      <button type="button" data-csk-clear>${d.id ? 'Stop changing it' : 'Clear'}</button>
      ${d.id ? '<button type="button" data-csk-delete>Delete it</button>' : ''}
      <button type="button" data-csk-cancel>Cancel</button></div></div>`;
}
function initSkillFilters() {
  $('skill-filter-buttons').addEventListener('click', e => {
    const b = e.target.closest('[data-skill-filter], [data-skill-custom]');
    if (!b) return;
    if (b.hasAttribute('data-skill-custom')) { skillCustomOpen = !skillCustomOpen; render(); return; }
    skillCustomOpen = false;
    skillFilter = b.dataset.skillFilter;
    render();
  });
  $('skill-rows').addEventListener('click', e => {
    const ed = e.target.closest('[data-csk-edit]');
    if (!ed) return;
    const d = state.customSkills.find(x => x.name === ed.dataset.cskEdit);
    if (d) { skDraft = { ...d }; skillCustomOpen = true; render(); $('skills-card').scrollIntoView({ block: 'start' }); }
  });
  const box = $('skill-custom-wrap');
  box.addEventListener('input', e => { const k = e.target.dataset.csk; if (k === 'name' || k === 'description') skDraft[k] = e.target.value; });
  box.addEventListener('change', e => {
    const k = e.target.dataset.csk;
    if (k === 'ability') skDraft.ability = e.target.value;
    else if (['trained', 'acp', 'classSkill'].includes(k)) skDraft[k] = e.target.checked;
  });
  box.addEventListener('click', e => {
    if (e.target.closest('[data-csk-clear]')) { skDraft = freshSkill(); renderSkillCustom(); return; }
    if (e.target.closest('[data-csk-cancel]')) { skDraft = freshSkill(); skillCustomOpen = false; render(); return; }
    if (e.target.closest('[data-csk-delete]')) {
      const d = skDraft;
      if (!confirm(`Delete the ${d.name} skill? Its ranks come back to you.`)) return;
      const { [state.customSkills.find(x => x.id === d.id)?.name]: _, ...skills } = state.skills;
      update({ customSkills: state.customSkills.filter(x => x.id !== d.id), skills });
      skDraft = freshSkill(); skillCustomOpen = false; render();
      return;
    }
    if (!e.target.closest('[data-csk-save]')) return;
    const name = skDraft.name.trim();
    const taken = SKILLS.filter(s => !(s.custom && state.customSkills.find(x => x.id === skDraft.id)?.name === s.name)).map(s => s.name.toLowerCase());
    if (!name) { alert('Give the skill a name.'); return; }
    if (taken.includes(name.toLowerCase())) { alert(`There's already a skill called ${name}.`); return; }
    const def = { ...skDraft, name };
    const old = state.customSkills.find(x => x.id === def.id);
    let skills = state.skills;
    if (old && old.name !== name && skills[old.name] !== undefined) { const { [old.name]: r, ...rest } = skills; skills = { ...rest, [name]: r }; }
    if (!def.id) def.id = `csk-${Date.now().toString(36)}`;
    const list = old ? state.customSkills.map(x => (x.id === def.id ? def : x)) : [...state.customSkills, def];
    setCustomSkills(list);
    update({ customSkills: list, skills });
    skDraft = freshSkill(); skillCustomOpen = false; skillFilter = 'custom'; render();
  });
}

const STATUS_ICON = {
  met: '<span class="status met" title="Prerequisites met">✓</span>',
  unmet: '<span class="status unmet" title="Prerequisites not met">✗</span>',
  unknown: '<span class="status unknown" title="Some prerequisites can\'t be checked">?</span>',
};

// Prerequisites (each marked ✓/✗/?) and rules text for one feat.
// Details popup for a feat slot: where the slot comes from, the level the feat is checked at, each prerequisite, and
// what the app counts for the feat.
function showFeatSlotDetails(slotId) {
  const slot = view.slots.find(s => s.id === slotId);
  if (!slot) return;
  const f = data.featsById.get(state.feats[slot.id]);
  const why = slot.kind === 'class'
    ? `A ${slot.label.replace(/\s*\(level \d+\)$/, '')} from the ${view.classes.find(c => c.id === slot.clsId)?.name || 'class'} table.`
      + (BONUS_FEAT_RULES[slot.ruleId]?.note ? ` ${BONUS_FEAT_RULES[slot.ruleId].note}` : '')
    : slot.kind === 'race' ? `From your race's Bonus Feat trait (${view.race.name}).`
    : slot.id.startsWith('flaw-') ? 'From a flaw (Flaws house rule): any feat you qualify for.'
    : slot.id === 'antihero' ? 'For playing an antihero (no hero points): any feat you qualify for.'
    : `Every character gets a feat at 1st level and every odd level (3rd, 5th, 7th...). This is the one for character level ${slot.level}.`;
  let html = `<h3>This slot</h3><p>${esc(why)}</p>
    <p class="hint">Prerequisites are checked against your character as it is now (at level ${view.level}).</p>`;
  if (f) {
    const check = checkFeat(f, featContextFor(slot), slot);
    const choice = view.featChoices.find(c => c.slotId === slot.id);
    const applied = featApplied(f.name, { level: view.level, choice: choice?.value ? choiceLabel(choice) : '', skillFeats: SKILL_FEATS });
    html += `<h3>Prerequisites for ${esc(f.name)}</h3>${check.waived ? '<p class="hint">Waived for this bonus feat.</p>'
      : check.parts.length ? `<ul class="prereqs">${check.parts.map(x => `<li>${STATUS_ICON[x.status]} ${esc(x.why)}</li>`).join('')}</ul>`
      : '<p class="hint">None.</p>'}
      ${check.parts.some(x => x.status === 'unknown') ? '<p class="hint">? = the app can\'t check this one; check it yourself.</p>' : ''}
      <h3>In the app</h3><p>${esc(applied || 'Not counted in the numbers automatically: read its Benefit and apply it in play (or add it as a custom effect on the Build tab).')}</p>`;
  } else {
    html += '<p class="hint">No feat chosen yet: press Choose a feat.</p>';
  }
  openDetail(f ? f.name : slot.label, html);
}

function featDetails(f, check) {
  const prereqs = check.waived
    ? '<p class="hint">Prerequisites are waived for this bonus feat.</p>'
    : check.parts.length
      ? `<ul class="prereqs">${check.parts.map(x => `<li>${STATUS_ICON[x.status]} ${esc(x.why)}</li>`).join('')}</ul>`
      : '<p class="hint">No prerequisites.</p>';
  const section = (label, text) => (text ? `<h4>${label}</h4>${paragraphs(text)}` : '');
  return `<p class="hint">${esc((f.types || []).join(', ') || 'General')} · ${esc(f.source)}</p>
    <h4>Prerequisites</h4>${prereqs}
    ${section('Benefit', f.benefit || f.description)}
    ${section('Goal', f.goal)}
    ${section('Completion benefit', f.completion_benefit)}
    ${section('Normal', f.normal)}
    ${section('Special', f.special)}`;
}

// Weapon, skill or school a feat was taken for.
function choiceLabel(c) {
  if (c.kind === 'weapon') return data.weaponsById?.get(c.value)?.name.toLowerCase() || c.value;
  return c.value;
}

function choiceSelect(c) {
  const word = { weapon: 'weapon', skill: 'skill', school: 'school of magic' }[c.kind];
  let options;
  if (c.kind === 'weapon') {
    if (!data.weapons) {
      app.loadWeapons().then(() => render());
      return '<p class="hint">Loading weapons…</p>';
    }
    options = data.weapons.map(w => [w.id, w.name]);
  } else if (c.kind === 'skill') {
    options = skillRowNames().map(n => [n, n]);
  } else {
    options = SPELL_SCHOOLS.map(s => [s, s[0].toUpperCase() + s.slice(1)]);
  }
  return `<label class="row feat-choice">For which ${word}?
      <select data-feat-choice="${esc(c.slotId)}"><option value="">Choose…</option>${options.map(([v, t]) =>
        `<option value="${esc(v)}"${v === c.value ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
    ${c.value ? '' : `<p class="hint">Choose a ${word} so the feat's bonus can be counted.</p>`}`;
}

// Flaws card (Flaws house rule): two lines to type a flaw and its penalty; each named flaw adds a bonus feat slot.
// Hero points (Action Points house rule), in the Build tab's House rules: how many, and the antihero choice.
function renderHeroPoints() {
  const box = $('hero-points');
  box.hidden = !state.houseRules.actionPoints;
  if (box.hidden) return;
  const antihero = `<label class="check-row"><input type="checkbox" id="antihero"${state.antihero ? ' checked' : ''}>
    Antihero: no hero points, a bonus feat at 1st level instead (Feats tab)</label>`;
  if (state.antihero) {
    box.innerHTML = `<h3>Hero points</h3>${antihero}`;
    return;
  }
  box.innerHTML = `<h3>Hero points</h3><p class="hint">You have ${state.heroPoints ?? 1}: spend them from the Character tab.</p>${antihero}`;
}
// The hero points count with − and +, a button for each way to spend one, and what each does: in
// the Character tab's Hero points popup.
function heroPanel() {
  const points = state.heroPoints ?? 1;
  const max = heroPointMax(view.haveFeats);
  return `<div class="hero-count"><b>${points}</b><span class="muted">of ${max} at most</span>
      <span class="base"><button type="button" data-hero-add="-1" aria-label="One fewer hero point">−</button>
        <button type="button" data-hero-add="1" aria-label="One more hero point (awarded by the GM)">+</button></span></div>
    <p class="hint">Spend one (no action; at most 1 a round, cheating death takes 2). + is for points the GM awards; each
      level gained adds ${view.haveFeats.includes('Blood of Heroes') ? 2 : 1} by itself.</p>
    <div class="hero-uses">${HERO_POINT_USES.map(u => `<button type="button" data-hero-use="${u.id}" title="${esc(u.text)}"
      ${points < u.cost ? 'disabled' : ''}>${esc(u.label)}${u.cost > 1 ? ` (${u.cost})` : ''}</button>`).join('')}</div>
    <p id="hero-note" class="hero-note">${esc(heroNote)}</p>
    <details><summary>What each use does</summary><ul>${HERO_POINT_USES.map(u =>
      `<li><b>${esc(u.label)}${u.cost > 1 ? ` (${u.cost} points)` : ''}:</b> ${esc(u.text)}</li>`).join('')}</ul></details>`;
}
// A click on the hero points panel: + / − or a way to spend one. True when it was one of those.
function heroClick(e) {
  const add = e.target.closest('[data-hero-add]');
  if (add) {
    heroNote = '';
    update({ heroPoints: clampHeroPoints((state.heroPoints ?? 1) + Number(add.dataset.heroAdd), view.haveFeats) });
    return true;
  }
  const use = e.target.closest('[data-hero-use]');
  if (use) {
    const luck = HERO_POINT_USES.find(u => u.id === use.dataset.heroUse)?.luck && view.haveFeats.includes('Luck of Heroes');
    const r = spendHeroPoint(state.heroPoints ?? 1, use.dataset.heroUse, { haveFeats: view.haveFeats, d20: luck ? randomDie(20) : null });
    heroNote = r.note;
    update({ heroPoints: r.points });
    return true;
  }
  return false;
}
const popHeroPoints = () => openDetail('Hero points', `<div class="hero-pop">${heroPanel()}</div>`);

// The Negative levels popup (Negative levels on the Character tab's banner): − / + and what they do. They're the
// Energy drained effect (effects.js setNegativeLevels), so they count wherever effects do.
function popNegLevels() {
  const n = negativeLevels(state.buffs);
  const level = view.level;
  openDetail('Negative levels', `<div class="neg-pop">
    <div class="neg-count"><button type="button" data-neg="-1"${n ? '' : ' disabled'} aria-label="One fewer">−</button>
      <b>${n}</b><button type="button" data-neg="1" aria-label="One more">+</button></div>
    ${level && n >= level ? `<p class="warning">⚠ As many negative levels as your character level (${level}): your character dies.</p>` : ''}
    <p>Each negative level (energy drain from undead, enervation...) gives, and these are counted on your numbers:</p>
    <ul class="plain-list"><li>−1 on attack rolls, saving throws, skill checks and ability checks, and on CMB and CMD;</li>
      <li>−5 hit points;</li><li>−1 caster level (spell numbers, concentration).</li></ul>
    <p class="hint">Also −1 effective level wherever your level sets a number (a class feature's dice, uses or DC): take that off
      yourself. A day after a temporary negative level, make a Fortitude save for each (DC 10 + half the attacker's Hit Dice + its
      Charisma modifier): success removes it, failure makes it permanent. Restoration spells remove them.</p></div>`);
  $('detail-body').querySelectorAll('[data-neg]').forEach(b => b.addEventListener('click', () => {
    update({ buffs: setNegativeLevels(state.buffs, n + Number(b.dataset.neg)) });
    popNegLevels();
  }));
}

// The XP popup (XP on the Character tab's banner): add or take off experience, or set the total; the track; the table.
function popXp() {
  const p = xpProgress(state.xp, state.level, state.xpTrack);
  const t = XP_TABLE[state.xpTrack];
  const n = x => x.toLocaleString('en-US');
  openDetail('Experience', `<div class="xp-pop">
    <p><b>${n(p.xp)} XP</b> · level ${state.level}${p.next === null ? ' (the highest)' : ` · ${ORD_WORD(state.level + 1)} level at ${n(p.next)} (${p.toGo ? `${n(p.toGo)} to go` : 'reached'})`}</p>
    ${p.ready ? `<p class="b-ready">Enough for ${ORD_WORD(p.reached)} level: add ${p.reached - state.level > 1 ? `${p.reached - state.level} levels` : 'the level'} here or on the Classes tab.
      Its new choices (feats, skill ranks, ability increase, class features, spells) then show in red on their tabs.</p>
      <div class="line-controls">${[...new Set(state.classLevels)].map(id => data.classes.find(c => c.id === id)).filter(Boolean)
        .map(c => `<button type="button" class="primary" data-xp-addlevel="${esc(c.id)}">+ Add a ${esc(c.name)} level</button>`).join('')}</div>` : ''}
    <div class="line-controls"><button type="button" class="primary" data-xp="add">Add XP</button><button type="button" data-xp="sub">Take off</button>
      <button type="button" data-xp="set">Set total</button></div>
    <label>Track <select id="xp-track">${['slow', 'medium', 'fast'].map(k => `<option value="${k}"${k === state.xpTrack ? ' selected' : ''}>${k}</option>`).join('')}</select></label>
    <p class="hint">Tap a level to set your XP to the start of it.</p>
    <div class="xp-levels">${t.map((x, i) => `<button type="button" data-xp-level="${i + 1}" class="${[i + 1 === state.level ? 'mine' : '', p.xp >= x && (i === 19 || p.xp < t[i + 1]) ? 'xp-here' : ''].filter(Boolean).join(' ')}">
      <span>Level ${i + 1}${i + 1 === state.level ? ' (you)' : ''}</span><b>${n(x)}</b></button>`).join('')}</div>
    <p class="hint">Core Rulebook, Table 3-1 (${esc(state.xpTrack)} track). Until you enter XP, it counts as the start of your level.</p></div>`);
}
const ORD_WORD = n => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;

// The Wealth popup (Wealth on the banner): gold left, add or spend gold (or set what's left), and where it went.
async function popWealth() {
  if (!data.gear) { await loadGear(); }
  const m = moneyNow(app, view);
  if (!m) return;
  const lvWealth = WEALTH_BY_LEVEL[state.level];
  const row = (label, v, b = false) => `<tr><td>${b ? `<b>${label}</b>` : label}</td><td class="num">${b ? `<b>${esc(formatGp(v))}</b>` : esc(formatGp(v))}</td></tr>`;
  openDetail('Wealth', `<div class="wealth-pop">
    <p><b>${esc(formatGp(m.left))} left</b> to spend${m.left < 0 ? ' <span class="warning">(more spent than you have)</span>' : ''}</p>
    <div class="line-controls"><button type="button" class="primary" data-gold="add">Add gold</button><button type="button" data-gold="sub">Spend</button>
      <button type="button" data-gold="set">Set gold left</button></div>
    <p class="hint">Add gold for treasure, a reward or a sale; Spend for anything not on your lists (an inn, a bribe, a spell bought). Gear you add on the Equipment, Armor, Weapons and Magic Items tabs comes off by itself.</p>
    <table class="skill-why"><tbody>
      ${row(state.gold === null ? 'Gold (starting gold)' : 'Gold', m.gold)}
      ${[['armor', 'Armor and shield', m.armorSpend], ['gear', 'Equipment', m.gearSpend], ['weapons', 'Weapons', m.weaponSpend], ['magic', 'Magic items', m.magic.cost]]
        .map(([k, label, v]) => (m.noCharge[k] ? `<tr><td>${label}</td><td class="num">not charged</td></tr>` : row(label, -v))).join('')}
      ${m.adjust ? `<tr><td>Adjustments</td><td class="num">${m.adjust > 0 ? '+' : '−'} ${esc(formatGp(Math.abs(m.adjust)))}</td></tr>` : ''}
      ${row('Left', m.left, true)}
      ${row('Wealth (gear bought and gold left)', m.gold, true)}</tbody></table>
    ${costRulesHtml(m)}
    ${startingWealthHtml(m)}
    ${lvWealth ? `<h3>Wealth by level</h3><p>A new character made at level ${state.level} (Core Rulebook): ${esc(formatGp(lvWealth))}.</p>
      <div class="line-controls"><button type="button" data-wealth-use="level">Use wealth for level ${state.level} (${esc(formatGp(lvWealth))})</button></div>` : ''}
    <div class="line-controls"><button type="button" data-wealth-equipment>Open the Equipment tab</button></div></div>`);
}

// What's charged (the Wealth popup): a box for each kind of purchase to cost nothing, and gold adjustments by hand.
function costRulesHtml(m) {
  const kinds = [['armor', 'Armor and shield'], ['gear', 'Equipment'], ['weapons', 'Weapons'], ['magic', 'Magic items']];
  void kinds;
  return `<h3>Costs and adjustments</h3>
    <p class="hint">Something given to you? Check its own <b>Free</b> box (under its ? on its tab), or <b>Buy for free</b> when adding it.
      Gold you didn't really spend, or spent on something not on your lists, goes here:</p>
    ${state.costAdjust.length ? `<table class="skill-why"><tbody>${state.costAdjust.map((a, i) => `<tr><td>${esc(a.note || (a.gp > 0 ? 'Gold back' : 'Extra cost'))}</td>
      <td class="num">${a.gp > 0 ? '+' : '−'} ${esc(formatGp(Math.abs(a.gp)))}</td><td><button type="button" class="link" data-adjust-remove="${i}">remove</button></td></tr>`).join('')}</tbody></table>` : ''}
    <div class="line-controls"><button type="button" data-adjust="back">+ Gold back (not spent)</button><button type="button" data-adjust="more">+ Extra cost</button></div>`;
}

// Starting wealth (the Wealth popup): the first class's starting gold roll, average or maximum (the Max Starting Gold
// box, the house rule), traits that change it (Rich Parents...), and a button to use it. m: moneyNow(...).
function startingWealthHtml(m) {
  const sw = view.cls?.starting_wealth;
  const avg = startingGold(view.cls, data.classes, false);
  const max = startingGold(view.cls, data.classes, true);
  const on = !!state.houseRules.maxGold;
  return `<h3>Starting wealth (1st level)</h3>
    ${m.classStart ? `<table class="skill-why"><tbody>
      <tr><td>${esc(view.cls.name)}${sw?.dice ? ` (${esc(sw.dice)})` : ''}: ${on ? 'maximum' : 'average'}</td><td class="num">${esc(formatGp(m.classStart))}</td></tr>
      ${m.traitGold.lines.map(l => `<tr><td>Trait: ${esc(l.name)}</td><td class="num">${esc(l.text)}</td></tr>`).join('')}
      <tr><td><b>Starting gold</b></td><td class="num"><b>${esc(formatGp(m.start))}</b></td></tr></tbody></table>
      <label class="check-row"><input type="checkbox" data-max-gold${on ? ' checked' : ''}> Max starting gold: the most the roll gives (${esc(formatGp(max))} instead of the average ${esc(formatGp(avg))})</label>
      <p class="hint">${m.traitGold.lines.length ? '' : 'No trait of yours changes it (Rich Parents and Lesser Noble do); no feat does. '}${state.gold === null
        ? 'Your gold is your starting gold until you set it.' : `Your gold is set to ${esc(formatGp(m.gold))}.`}</p>
      ${state.gold !== null ? `<div class="line-controls"><button type="button" data-wealth-use="start">Use starting gold (${esc(formatGp(m.start))})</button></div>` : ''}`
      : '<p class="hint">Your class lists no starting gold.</p>'}`;
}

// The Languages popup (tap Languages on the Character tab's banner): the ones you start with, then a box for each
// language to choose (your race's bonus languages first), with how many you have room for.
function popLanguages() {
  const L = view.languages;
  const box = l => `<label class="check-row"><input type="checkbox" data-lang="${esc(l)}"${L.picks.includes(l) ? ' checked' : ''}> ${esc(l)}</label>`;
  const rest = data.languageNames.filter(l => !L.free.includes(l));
  const onList = L.anyRace ? [] : rest.filter(l => L.raceList.includes(l));
  const others = rest.filter(l => !onList.includes(l));
  openDetail('Languages', `<div class="lang-pop">
    <p><b>You speak:</b> ${esc(L.free.join(', ') || 'none listed for your race')}</p>
    <p class="hint">Room for ${L.slots} more: ${L.intCount} for your Intelligence bonus${L.anyRace ? ' (any language but a secret one)' : ' (from your race’s list)'}
      and ${L.linguistics} for your ranks of Linguistics (any language but a secret one). ${L.picks.length} chosen.</p>
    ${L.problems.map(x => `<p class="warning">${esc(x)}</p>`).join('')}
    ${onList.length ? `<h3>Your race’s bonus languages</h3><div class="lang-list">${onList.map(box).join('')}</div>` : ''}
    <h3>${onList.length ? 'Other languages (a rank of Linguistics each)' : 'Languages'}</h3><div class="lang-list">${others.map(box).join('')}</div></div>`);
}

// A drawback's details: its text, what it gives (an extra trait slot, and the trait in it), and Take / Remove.
function popDrawback(id) {
  const d = data.drawbacksById.get(id);
  if (!d) return;
  const mine = state.drawback === d.id;
  const slot = traitSlotCount(state.houseRules, d.id) - 1;
  const trait = mine ? data.traitsById.get(state.traits[slot]) : null;
  openDetail(d.name, `<p class="hint">Drawback · ${esc(d.source)}</p>${paragraphs(d.text)}
    <h3>In the app</h3><p>It gives you an extra trait slot${mine ? `: ${trait ? `you chose ${esc(trait.name)}` : 'not filled yet (Traits card above)'}` : ''}.
      Its penalty isn't counted automatically, since most apply only in some situations: apply it in play, or add a custom
      effect on the Build tab when it applies.</p>
    ${!mine && state.drawback ? `<p class="hint">Taking it replaces ${esc(data.drawbacksById.get(state.drawback)?.name || 'your drawback')} (only one drawback).</p>` : ''}`,
    mine ? [{ label: 'Remove it', run: () => update({ drawback: '' }) }] : [{ label: `Take ${d.name}`, primary: true, run: () => update({ drawback: d.id }) }]);
}
// A flaw's details: its full text, exactly what the app changes, the bonus feat it gives, and Take (into slot, or the
// first free one) / Remove.
function popFlaw(id, slot = -1) {
  const f = flawById.get(id);
  if (!f) return;
  const at = state.flaws.findIndex(x => x?.id === f.id);
  const mine = at >= 0;
  const fx = flawEffects([{ id: f.id, choice: mine ? state.flaws[at].choice : 'str' }]);
  const applied = [
    ...fx.effects.map(x => `${TARGETS.find(([t]) => t === x.target)?.[1] || x.target} ${x.value}`),
    ...Object.entries(fx.checks).map(([a, v]) => `${ABILITY_NAMES[a]} checks and ${ABILITY_NAMES[a]}-based skills ${v}`),
    ...Object.entries(fx.skills).map(([n, v]) => `${n} ${v}`),
    ...(fx.melee ? [`melee attack rolls ${fx.melee}`] : []), ...(fx.ranged ? [`ranged attack rolls ${fx.ranged}`] : []),
    ...(fx.hpPerLevel ? [`${fx.hpPerLevel} hit point per level`] : []), ...(fx.halfSpeed ? ['base land speed halved'] : []),
  ];
  const featSlot = mine ? view.slots.find(s => s.id === `flaw-${at + 1}`) : null;
  const feat = featSlot && data.featsById.get(state.feats[featSlot.id]);
  const free = slot >= 0 ? slot : [0, 1].find(j => !state.flaws[j]?.id);
  openDetail(f.name, `<p class="hint">Flaw · Unearthed Arcana (d20 SRD)</p><p class="flavor">${esc(f.flavor)}</p>
    <p><b>Effect:</b> ${esc(f.effect)}</p>${f.special ? `<p><b>Special:</b> ${esc(f.special)}</p>` : ''}
    <h3>In the app</h3>${applied.length ? `<ul class="plain-list">${applied.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <p class="hint">Counted in your numbers and rolls (each Details popup lists it).</p>` : '<p>Not counted automatically: roll the miss chance twice in play.</p>'}
    <p>It gives a bonus feat at 1st level${mine ? `: ${feat ? `you chose ${esc(feat.name)}` : 'not chosen yet (Feats card below)'}` : ''}.</p>
    ${f.choice && !mine ? '<p class="hint">After taking it, choose which ability it lowers on the Flaws card.</p>' : ''}
    ${!mine && free === undefined ? '<p class="warning">You already have two flaws: change one of them on the Flaws card.</p>' : ''}
    ${!mine && slot >= 0 && state.flaws[slot]?.id ? `<p class="hint">Taking it replaces ${esc(flawById.get(state.flaws[slot].id)?.name || 'that flaw')}.</p>` : ''}`,
    mine ? [{ label: 'Remove it', run: () => update({ flaws: state.flaws.map((x, j) => (j === at ? { id: '', name: '', effect: '' } : x)) }) }]
      : free === undefined ? [] : [{ label: `Take ${f.name}`, primary: true, run: () => {
        const flaws = [0, 1].map(j => ({ id: '', name: '', effect: '', ...(state.flaws[j] || {}) }));
        flaws[free] = { id: f.id, name: f.name, effect: '', ...(f.choice ? { choice: 'str' } : {}) };
        update({ flaws });
      } }]);
}

// Drawbacks card (Drawbacks house rule): pick one drawback from the list; its full text shows, and it adds a trait slot.
function renderDrawback() {
  $('drawback-card').hidden = !state.houseRules.drawbacks;
  if ($('drawback-card').hidden) return;
  const d = data.drawbacksById.get(state.drawback);
  $('drawback-row').innerHTML = `<div class="slot-buttons">${d ? `<b>${esc(d.name)}</b>
      <button type="button" data-drawback-choose>Change</button><button type="button" data-drawback-remove>Remove</button>
      <button type="button" class="skill-details q-details" data-drawback-pop="${esc(d.id)}" title="Details" aria-label="Details">?</button>`
      : '<button type="button" class="primary" data-drawback-choose>Choose a drawback</button>'}</div>
    ${d ? `<div class="flaw-details"><p class="hint">${esc(d.source)}</p>${paragraphs(d.text)}
      <p class="hint">It gives you an extra trait slot (in the Traits card above). Its penalty isn't counted automatically: most
        apply only in some situations, so apply it in play (or add a custom effect on the Build tab).</p></div>` : ''}`;
}

function renderFlaws() {
  $('flaws-card').hidden = !state.houseRules.flaws;
  if ($('flaws-card').hidden) return;
  const active = document.activeElement?.dataset?.flawField ? document.activeElement : null;
  if (active && active.tagName === 'INPUT' && $('flaw-rows').contains(active)) return;  // don't redraw while typing
  $('flaw-rows').innerHTML = [0, 1].map(i => {
    const f = state.flaws[i] || { id: '', name: '', effect: '' };
    const known = flawById.get(f.id);
    const choice = known?.choice ? `<label>Ability <select data-flaw="${i}" data-flaw-field="choice">${ABILITIES.map(a =>
      `<option value="${a}"${f.choice === a ? ' selected' : ''}>${ABILITY_NAMES[a]}</option>`).join('')}</select></label>` : '';
    const details = known ? `<div class="flaw-details"><p class="flavor">${esc(known.flavor)}</p><p><b>Effect:</b> ${esc(known.effect)}</p>
        ${known.special ? `<p><b>Special:</b> ${esc(known.special)}</p>` : ''}
        <p class="hint">${known.id === 'murky-eyed' ? 'Not counted automatically: roll the miss chance twice in play.' : 'Applied to your numbers and rolls.'}</p></div>`
      : f.id === 'other' ? `<label>Name <input type="text" data-flaw="${i}" data-flaw-field="name" maxlength="60" value="${esc(f.name)}" placeholder="Flaw name"></label>
        <label>Penalty <input type="text" data-flaw="${i}" data-flaw-field="effect" maxlength="200" value="${esc(f.effect)}" placeholder="e.g. -2 on Strength-based checks"></label>
        <p class="hint">A typed-in flaw's penalty isn't applied: add it as a custom effect on the Build tab.</p>` : '';
    const name = known ? known.name : f.id === 'other' ? 'Other (typed in)' : '';
    return `<div class="flaw-row"><div class="slot-buttons"><span class="slot-label">Flaw ${i + 1}</span>
        ${f.id ? `<b>${esc(name)}</b><button type="button" data-flaw-choose="${i}">Change</button><button type="button" data-flaw-remove="${i}">Remove</button>`
          : `<button type="button" class="primary" data-flaw-choose="${i}">Choose a flaw</button>`}
        ${known ? `<button type="button" class="skill-details q-details" data-flaw-pop="${known.id}" data-slot="${i}" title="Details" aria-label="Details">?</button>` : ''}</div>
      ${choice}${details}</div>`;
  }).join('');
}
// Choose a drawback / Choose a flaw: every one A to Z in one column with a search box; tap one to read it and take it.
function popPickList(title, placeholder, rows, open, actions = []) {
  openDetail(title, `<input type="search" class="pick-search" placeholder="${esc(placeholder)}" autocomplete="off" aria-label="${esc(placeholder)}">
    <div class="pick-column">${rows.map(r => `<button type="button" data-pick-id="${esc(r.id)}" data-name="${esc(r.name.toLowerCase())}"${r.mine ? ' aria-pressed="true"' : ''}${r.muted ? ' class="muted"' : ''}>
      <b>${esc(r.name)}</b><small>${esc(r.line)}</small></button>`).join('')}</div>
    <p class="hint pick-none" hidden>None by that name.</p>`, actions);
  const body = $('detail-body');
  body.querySelector('.pick-search').addEventListener('input', e => filterPicks(body, e.target.value));
  body.querySelector('.pick-column').addEventListener('click', e => { const b = e.target.closest('[data-pick-id]'); if (b) open(b.dataset.pickId); });
}
function popDrawbackPicker() {
  popPickList('Choose a drawback', 'Search drawbacks by name', [...data.drawbacks].sort((a, b) => a.name.localeCompare(b.name)).map(x => ({
    id: x.id, name: x.name, mine: x.id === state.drawback,
    line: `${x.source} · ${String(x.text || '').replace(/\s+/g, ' ').slice(0, 90)}${String(x.text || '').length > 90 ? '…' : ''}` })), popDrawback);
}
function popFlawPicker(slot) {
  const taken = state.flaws.filter((f, j) => j !== slot && f?.id).map(f => f.id);
  popPickList(`Flaw ${slot + 1}`, 'Search flaws by name', [...FLAWS].sort((a, b) => a.name.localeCompare(b.name)).map(x => ({
    id: x.id, name: x.name, mine: state.flaws[slot]?.id === x.id, muted: taken.includes(x.id),
    line: (taken.includes(x.id) ? 'your other flaw · ' : '') + (x.effect.length > 90 ? `${x.effect.slice(0, 87)}…` : x.effect) })), id => popFlaw(id, slot),
  [{ label: 'Other (type it in)', run: () => {
    const flaws = [0, 1].map(j => ({ id: '', name: '', effect: '', ...(state.flaws[j] || {}) }));
    flaws[slot] = { id: 'other', name: '', effect: '' };
    update({ flaws });
  } }]);
}

// Which prerequisites aren't met by the character as it is now.
function unmetWarning(check) {
  const unmet = check.parts.filter(x => x.status === 'unmet').map(x => x.why);
  return `<p class="warning">Not met: ${esc(unmet.join('; '))}.</p>`;
}

// What a feat in a slot is checked against: the character as it is now (every level taken so far), without the feat in
// that slot itself, so a feat can't count toward its own prerequisites.
const featContextFor = slot => view.contextAt(view.level, slot.id);

const featByName = name =>data.feats.find(f => f.name.toLowerCase() === String(name).toLowerCase());

// Every feat slot in a popup: the level it comes at, where it comes from, the feat in it (✓ / ✗ / ?), and the free class
// feats, with how slots are earned.
function popFeatSlots() {
  const rows = view.slots.slice().sort((a, b) => a.charLevel - b.charLevel).map(s => {
    const f = data.featsById.get(state.feats[s.id]);
    const st = f ? checkFeat(f, featContextFor(s), s).status : null;
    return `<tr><td>${s.charLevel}</td><td>${esc(s.label)}</td><td>${f ? `${STATUS_ICON[st]} ${esc(f.name)}` : '<span class="hint">not chosen</span>'}</td></tr>`;
  }).join('');
  const filled = view.slots.filter(s => data.featsById.has(state.feats[s.id])).length;
  openDetail(`Feats: ${filled} of ${view.slots.length} chosen`, `
    <table class="skill-why"><thead><tr><th>Level</th><th>Slot</th><th>Feat</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="hint">Everyone gets a feat at 1st level and every odd level (3rd, 5th...). Humans get a bonus feat at 1st level, and
      fighters, monks, wizards and some other classes get bonus feats from their own lists; flaws (a house rule) give one each.
      ✓ prerequisites met · ✗ not met · ? can't be checked.</p>
    ${view.granted.length ? `<h3>Free from your class${view.classes.length > 1 ? 'es' : ''}</h3>
      <ul class="plain-list">${view.granted.map(n => { const f = featByName(n);
        return `<li>${esc(n)}${f ? ` <button type="button" class="skill-details q-details" data-granted-pop="${esc(f.id)}" title="Details" aria-label="Details">?</button>` : ''}</li>`; }).join('')}</ul>` : ''}`);
}

// A feat the class gives for free, in a popup.
function popGrantedFeat(id) {
  const f = data.featsById.get(id);
  if (!f) return;
  const applied = featApplied(f.name, { level: view.level, skillFeats: SKILL_FEATS });
  openDetail(f.name, `<p class="hint">Free from your class: you have it without using a feat slot (its prerequisites don't
    need to be met).</p>${shortThenFull(featShort(f), featDetails(f, checkFeat(f, view.ctx)))}
    <h4>In the app</h4><p>${esc(applied || 'Not counted in the numbers automatically: apply it in play.')}</p>`);
}

function renderFeats(slots, granted, ctx) {
  renderFeatAdd();
  // Class features the level table doesn't name (weapon and armor proficiency, bonus languages...), each opening its text.
  alsoItems = [];
  const alsoRows = view.counts.map(e => {
    const fs = offTableFeatures(e.cls);
    if (!fs.length) return '';
    const btns = fs.map(f => {
      alsoItems.push({ title: `${f.name} (${e.cls.name})`, text: String(f.text || 'The class data has no description for this entry.').split(/\n{2,}/).filter(Boolean) });
      return `<button type="button" class="term" data-term="${alsoItems.length - 1}" aria-expanded="false">${esc(f.name)}</button>`;
    }).join('');
    return `<div class="class-also-row">${view.counts.length > 1 ? `<b>${esc(e.cls.name)}</b> ` : ''}<span class="terms">${btns}</span></div>`;
  }).join('');
  $('class-also').innerHTML = alsoRows;
  $('class-also-card').hidden = !alsoRows;
  const filled = slots.filter(s => data.featsById.has(state.feats[s.id])).length;
  $('feat-count').textContent = `${filled} of ${slots.length} chosen`;
  // Free feats from the classes: each name opens the feat.
  // Bonus feats the class table gives (a ranger's Endurance, a wizard's Scribe Scroll): they need no slot.
  $('granted-feats').innerHTML = granted.length ? `<b>Bonus feats from your class${view.classes.length > 1 ? 'es' : ''}${view.raceFeats.length ? ' and race' : ''}</b> (no slot needed; they count for
    prerequisites and numbers): ${granted.map(n => {
    const f = featByName(n);
    // From an archetype choice: "Weapon Focus (Katana; Kensai)".
    const arch = (view.archFx?.feats || []).find(x => x.name === n);
    // From a racial trait: "Martial Weapon Proficiency (Longbow; Ancestral Arms)".
    const rf = view.raceFeats.find(x => x.feat === n);
    const what = arch ? ` (${[arch.weapon && data.weaponsById?.get(arch.weapon)?.name, arch.from].filter(Boolean).join('; ')})`
      : rf ? ` (${[rf.kind === 'weapon' ? data.weaponsById?.get(rf.value)?.name : rf.value, rf.trait].filter(Boolean).join('; ')})` : '';
    return f ? `<button type="button" class="link" data-granted-pop="${esc(f.id)}">${esc(n)}</button>${esc(what)}` : esc(n + what);
  }).join(', ')}.` : '';
  // They sit in the From your class card, shown when it has class features or bonus feats.
  $('class-also-card').hidden = !$('class-also').innerHTML.trim() && !granted.length;

  // The chosen feats, one line each, above the search.
  const chosenLines = slots.filter(s => data.featsById.has(state.feats[s.id])).sort((a, b) => a.charLevel - b.charLevel).map(slot => {
    const f = data.featsById.get(state.feats[slot.id]);
    const check = checkFeat(f, featContextFor(slot), slot);
    const choice = view.featChoices.find(c => c.slotId === slot.id);
    // Each chosen feat on one line with its slot, Details, Change and Remove; under it the weapon (skill, school) it's
    // for and any warning. (Its slot isn't listed again below.)
    return `<li><div class="feat-chosen-line">${STATUS_ICON[check.status]} <button type="button" class="link item-link feat-name" data-feat-details="${slot.id}">${esc(f.name)}</button>${choice?.value ? ` (${esc(choiceLabel(choice))})` : ''}
      <small class="muted">${esc(slot.label)}</small>
      <button type="button" class="skill-details q-details" data-feat-details="${slot.id}" aria-label="${esc(f.name)}: about this feat" title="Details">?</button>
      <span class="feat-chosen-buttons"><button type="button" data-choose="${slot.id}">Change</button>
      <button type="button" data-remove="${slot.id}">Remove</button></span></div>
      ${choice ? choiceSelect(choice) : ''}
      ${!slotAccepts(slot, f) ? '<p class="warning">This feat isn’t allowed in this slot.</p>' : ''}
      ${check.status === 'unmet' ? unmetWarning(check) : ''}</li>`;
  });
  $('feat-chosen').innerHTML = chosenLines.join('');
  $('feat-chosen').hidden = !chosenLines.length;

  // The slots still to fill (the chosen ones are listed above).
  $('feat-slots').innerHTML = slots.filter(slot => !data.featsById.has(state.feats[slot.id])).map(slot => {
    const f = data.featsById.get(state.feats[slot.id]);
    const rule = slot.kind === 'class' ? BONUS_FEAT_RULES[slot.ruleId].note : '';
    let body;
    if (f) {
      const check = checkFeat(f, featContextFor(slot), slot);
      const wrongSlot = !slotAccepts(slot, f);
      const choice = view.featChoices.find(c => c.slotId === slot.id);
      body = `
        <details class="chosen">
          <summary>${STATUS_ICON[check.status]} ${esc(f.name)}${choice?.value ? ` (${esc(choiceLabel(choice))})` : ''}</summary>
          ${featDetails(f, check)}
        </details>
        ${choice ? choiceSelect(choice) : ''}
        ${wrongSlot ? '<p class="warning">This feat isn\'t allowed in this slot.</p>' : ''}
        ${check.status === 'unmet' ? unmetWarning(check) : ''}
        <div class="slot-buttons">
          <button type="button" data-choose="${slot.id}">Change</button>
          <button type="button" data-remove="${slot.id}">Remove</button>
          <button type="button" class="skill-details q-details" data-feat-details="${slot.id}" aria-label="About this feat slot and what the feat does here" title="Details">?</button>
        </div>`;
    } else {
      body = `<div class="slot-buttons"><button type="button" class="primary" data-choose="${slot.id}">Choose a feat</button>
        <button type="button" class="skill-details q-details" data-feat-details="${slot.id}" aria-label="About this feat slot" title="Details">?</button></div>`;
    }
    return `<li class="slot">
      <div class="slot-label">${esc(slot.label)}</div>
      ${rule ? `<p class="hint">${esc(rule)}</p>` : ''}
      ${body}
    </li>`;
  }).join('');
}

const PICKER_LIMIT = 150;

function openPicker(slotId) {
  pickerSlotId = slotId;
  const slot = view.slots.find(s => s.id === slotId);
  $('picker-title').textContent = slot.label;
  $('picker-rule').textContent = slot.kind === 'class' ? BONUS_FEAT_RULES[slot.ruleId].note : '';
  $('feat-search').value = '';
  renderPicker();
  $('feat-picker').showModal();
}

// Whether a feat can be taken more than once: its rules say so, or Extra Channel with that house rule.
const canRepeat = f => repeatable(f) || (!!state.houseRules.extraChannel && f.name === 'Extra Channel');

// The feats chosen in every slot but this one.
const takenElsewhere = slotId => new Set(view.slots.filter(s => s.id !== slotId).map(s => state.feats[s.id]));

function renderPicker() {
  const slot = view.slots.find(s => s.id === pickerSlotId);
  if (!slot) return;
  const search = $('feat-search').value.trim().toLowerCase();
  const type = $('feat-type').value;
  const hideUnmet = $('feat-qualify').checked;
  // Feats already chosen in another slot stay listed, marked, unless they can be taken more than once.
  const taken = takenElsewhere(slot.id);

  const matches = [];
  let hidden = 0;  // matching feats left out because you don't qualify yet
  for (const f of data.feats) {
    if (f.third_party && !bookOn(f.third_party)) continue;
    if (!slotAccepts(slot, f)) continue;
    const already = taken.has(f.id) && !canRepeat(f);
    if (type && !(f.types || []).includes(type)) continue;
    if (search && !f.name.toLowerCase().includes(search)) continue;
    const check = checkFeat(f, featContextFor(slot), slot);
    if (hideUnmet && check.status === 'unmet' && !already) { hidden++; continue; }
    matches.push({ f, check, already });
  }

  $('picker-count').textContent = matches.length > PICKER_LIMIT
    ? `Showing ${PICKER_LIMIT} of ${matches.length} feats. Search to narrow the list.`
    : `${matches.length} feat${matches.length === 1 ? '' : 's'}`
      + (hidden && search ? ` · ${hidden} more match${hidden === 1 ? 'es' : ''} that you don't qualify for yet: uncheck "Hide feats I don't qualify for" to see ${hidden === 1 ? 'it' : 'them'}.` : '');
  $('feat-list').innerHTML = matches.slice(0, PICKER_LIMIT).map(({ f, check, already }) => `
    <details class="feat-item${already ? ' feat-taken' : ''}" data-feat="${esc(f.id)}">
      <summary>${STATUS_ICON[check.status]} <span class="feat-name">${esc(f.name)}</span>
        <small>${esc((f.types || []).join(', '))}</small>${already ? ' <small class="tag">already taken: only once</small>' : ''}
        <button type="button" class="skill-details q-details" data-feat-pop="${esc(f.id)}" aria-label="${esc(f.name)} in a popup" title="Details">?</button></summary>
      <div class="feat-body"></div>
    </details>`).join('') || `<p class="hint">No feats match${hidden ? ' that you qualify for' : ''}.</p>`;
}

const ORDINALS = ['0', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];

function renderSpells(view) {
  const tables = view.casting.casting.map(c => ({
    c, spells: spellsPerDay({ cls: c.cls, level: c.effectiveLevel, scores: view.stats.scores, extraSlot: extraSlotOn(c.cls.id), knownChange: knownChange(c.cls.id), diminished: diminished(c.cls.id) }),
  }));
  $('spells-card').hidden = !tables.length;
  $('no-spells').hidden = tables.length > 0;
  $('no-spells-text').textContent = tables.length ? ''
    : !view.classes.length ? 'No class yet: add one on the Classes tab.' : view.classes.length > 1 ? 'None of your classes cast spells.' : `${view.cls.name}s don't cast spells.`;
  spellDayWhy.clear();
  $('spells-tables').innerHTML = tables.map(({ c, spells }) => spellTable(c, spells)).join('');
}

// Spells per day for one casting class (at its effective level, which prestige classes can raise).
// How each Spells per day row is worked out, by "class|spell level", for its Details popup.
const spellDayWhy = new Map();

function spellTable(c, spells) {
  const { cls } = c;
  const abilityName = ABILITY_NAMES[spells.ability];
  const raised = c.effectiveLevel !== c.classLevel
    ? ` Casts as a level ${c.effectiveLevel} ${cls.name.toLowerCase()} (${c.classLevel} ${cls.name.toLowerCase()} + ${c.effectiveLevel - c.classLevel} from prestige classes).` : '';
  const slot = EXTRA_SLOTS[cls.id];
  const extraBox = slot?.optional && cls.id !== 'druid' ? `<label class="check-row"><input type="checkbox" data-extra-slot="${esc(cls.id)}"
      ${extraSlotOn(cls.id) ? 'checked' : ''}> ${esc(slot.label)}</label>` : '';
  // Domain spells (clerics, and druids with a Nature Bond domain): one a day in the domain slot of each level.
  const doms = (cls.id === 'cleric' || (cls.id === 'druid' && state.natureBond === 'domain')) ? (state.domains[cls.id] || []) : [];
  const domainLine = doms.map(id => data.domainsById.get(id)).filter(Boolean).map(d => {
    const g = domainGrants(d, data.domainsById);
    return `<p class="hint"><b>${esc(d.name)} domain spells:</b> ${esc(Object.entries(g.spells).sort((a, b) => a[0] - b[0]).map(([lv, n]) => `${ordinal(Number(lv))} ${n}`).join(', '))}</p>`;
  }).join('');
  // A bloodline's, patron's or spirit's spells.
  const bloodLine = pathsFor(cls.id).filter(({ rule, path }) => path?.spells.length && PATH_SPELLS[rule.kind]).map(({ rule, path }) =>
    `<p class="hint"><b>${esc(PATH_SPELLS[rule.kind](path, cls)[0])}</b> (${esc(PATH_SPELLS[rule.kind](path, cls)[1])}):
      ${esc(path.spells.map(x => `${ordinal(x.level)} ${x.name}`).join(', '))}</p>`).join('');
  // Caster level, concentration, save DC and spell resistance check, with a Details popup of how each is worked out.
  const sc = spellContext({ cls, effectiveLevel: c.effectiveLevel, stats: view.stats, size: view.size, featChoices: view.featChoices, haveFeats: view.haveFeats, schoolBonus: view.schoolBonus });
  const castKey = `${cls.id}|cast`;
  if (spells.rows.length) {
    const lateCaster = sc.cl !== c.effectiveLevel;
    const focusRows = Object.entries(sc.focus).map(([school, n]) => `<tr><td>Spell Focus (${esc(school)})${n > 1 ? ' and Greater Spell Focus' : ''}</td><td class="num">+${n} on that school's DCs</td></tr>`).join('');
    spellDayWhy.set(castKey, { title: `${cls.name}: casting`, html: `
      <h3>Caster level ${sc.cl}</h3>
      <table class="skill-why"><tbody><tr><td>${esc(cls.name)} level${c.effectiveLevel !== c.classLevel ? ` (${c.classLevel} + ${c.effectiveLevel - c.classLevel} from prestige classes)` : ''}</td><td class="num">${c.effectiveLevel}</td></tr>
        ${lateCaster ? `<tr><td>${esc(cls.name)}s start casting at 4th level: caster level is class level − 3</td><td class="num">−3</td></tr>` : ''}</tbody></table>
      <h3>Concentration: d20 ${signed(sc.cl + sc.castMod)}</h3>
      <table class="skill-why"><tbody><tr><td>Caster level</td><td class="num">${sc.cl}</td></tr><tr><td>${esc(abilityName)} modifier</td><td class="num">${signed(sc.castMod)}</td></tr></tbody></table>
      <p class="hint">Rolled to cast while hurt, grappled, on the defensive (DC 15 + double the spell level; Combat Casting adds +4) and so on.</p>
      <h3>Save DC: 10 + spell level ${signed(sc.castMod)}</h3>
      <table class="skill-why"><tbody><tr><td>Base</td><td class="num">10</td></tr><tr><td>Spell level</td><td class="num">+ level</td></tr>
        <tr><td>${esc(abilityName)} modifier</td><td class="num">${signed(sc.castMod)}</td></tr>${focusRows}</tbody></table>
      <h3>Spell resistance check: d20 ${signed(sc.cl + sc.penetration)}</h3>
      <table class="skill-why"><tbody><tr><td>Caster level</td><td class="num">${sc.cl}</td></tr>
        ${sc.penetration ? `<tr><td>Spell Penetration${sc.penetration > 2 ? ' and Greater Spell Penetration' : ''}</td><td class="num">+${sc.penetration}</td></tr>` : ''}</tbody></table>
      <p class="hint">Ability scores here include active effects (an owl's wisdom, for example). Each spell's own DC and numbers are in My spells.</p>` });
  }
  const castLine = spells.rows.length ? `<p class="cast-line">Caster level <b>${sc.cl}</b> · Concentration <b>${signed(sc.cl + sc.castMod)}</b>
      ${rollButton({ title: `${cls.name} concentration`, check: 'Concentration', plain: true, groups: [{ attacks: [sc.cl + sc.castMod] }] })}
      · Save DC <b>${10 + sc.castMod} + spell level</b> · Spell resistance check <b>${signed(sc.cl + sc.penetration)}</b>
      ${rollButton({ title: `${cls.name} caster level check (spell resistance)`, check: 'Caster level check', plain: true, groups: [{ attacks: [sc.cl + sc.penetration] }] })}
      <button type="button" class="skill-details q-details" data-spellday="${esc(castKey)}" aria-label="How these are worked out" title="Details">?</button></p>` : '';
  const head = `<h3 class="spell-class">${esc(cls.name)}</h3>
    <p class="hint">Casts with ${esc(abilityName)} (${spells.score}).${esc(raised)}</p>${castLine}${extraBox}${domainLine}${bloodLine}`;
  if (spells.rows.length === 0) {
    return `${head}<p class="hint">${esc(cls.name)}s start casting spells at level ${spells.firstLevel}.</p>`;
  }
  const showKnown = spells.rows.some(r => r.known !== null);
  const showPrepared = spells.rows.some(r => r.prepared !== null);
  const extraName = spells.extraSlotName;
  const dash = v => (v === null ? '—' : v);
  const rows = spells.rows.map(r => {
    // Level 0 spells (cantrips/orisons) are cast at will.
    let total = r.spellLevel === 0 ? (r.base === null ? 'At will' : `${r.base} prepared`) : dash(r.total);
    if (!r.canCast) total = `<span class="warning">Needs ${abilityName.slice(0, 3)} ${10 + r.spellLevel}</span>`;
    // The pieces of this row, for its Details popup.
    const key = `${cls.id}|${r.spellLevel}`;
    const mod = Math.floor((spells.score - 10) / 2);
    const tableLevel = c.effectiveLevel !== c.classLevel ? `level ${c.effectiveLevel} (${c.classLevel} ${cls.name.toLowerCase()} + ${c.effectiveLevel - c.classLevel} from prestige classes)` : `level ${c.classLevel}`;
    spellDayWhy.set(key, { title: `${cls.name}: ${ORDINALS[r.spellLevel]}-level spells`, rows: [
      { label: `${cls.name} table at ${tableLevel}`, text: r.base === null ? 'none (known only)' : String(r.base) },
      ...(r.spellLevel > 0 && r.base !== null ? [{ label: `Bonus spells from ${abilityName} ${spells.score} (modifier ${signed(mod)}): 1 if the modifier is at least the spell level, plus 1 for every 4 points above it`,
                                                 text: r.bonus ? `+${r.bonus}` : '+0' }] : []),
      ...(extraName && r.spellLevel > 0 && r.base !== null ? [{ label: `${extraName} slot (one ${extraName.toLowerCase()} spell a day)`, text: r.extra ? '+1' : '+0' }] : []),
      { label: `Needs ${abilityName} ${10 + r.spellLevel} to cast ${ORDINALS[r.spellLevel]}-level spells`, text: r.canCast ? `you have ${spells.score} ✓` : `you have ${spells.score} ✗` },
      ...(r.known !== null ? [{ label: 'Spells known (class table)', text: String(r.known) }] : []),
      ...(r.prepared !== null ? [{ label: 'Spells prepared each day', text: String(r.prepared) }] : []),
    ], total: r.spellLevel === 0 ? (r.base === null ? 'at will' : `${r.base} prepared, cast at will`) : r.canCast ? String(r.total ?? '—') : '0 (score too low)' });
    return `<tr${r.canCast ? '' : ' class="cannot"'}>
      <td>${ORDINALS[r.spellLevel]}</td>
      <td>${dash(r.base)}</td>
      <td>${r.bonus ? `+${r.bonus}` : ''}</td>
      ${extraName ? `<td>${r.extra ? `+${r.extra}` : ''}</td>` : ''}
      <td class="total">${total} <button type="button" class="skill-details q-details" data-spellday="${esc(key)}" aria-label="How this is worked out" title="Details">?</button></td>
      ${showKnown ? `<td>${dash(r.known)}</td>` : ''}
      ${showPrepared ? `<td>${dash(r.prepared)}</td>` : ''}
    </tr>`;
  }).join('');
  const notes = [];
  if (spells.rows[0].spellLevel === 0) notes.push('Level 0 spells (cantrips and orisons) can be cast any number of times.');
  if (showPrepared) notes.push('Prepared: how many spells of each level you prepare each day from your spellbook; you cast them with your spells per day.');
  return `${head}
    <table class="spells">
      <thead><tr><th>Spell level</th><th>Class</th><th>${esc(abilityName.slice(0, 3))}</th>${extraName ? `<th>${esc(extraName)}</th>` : ''}<th>Per day</th>${showKnown ? '<th>Known</th>' : ''}${showPrepared ? '<th>Prepared</th>' : ''}</tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="hint">${esc(notes.join(' '))}</p>`;
}

// A details window with action buttons: actions are [{ label, primary, run }].
function openDetail(title, bodyHtml, actions = []) {
  // A Build tab card in the window goes back to its place first (and comes back when this popup closes).
  if (poppedCard) { resumeCard = poppedCard; restoreCard(); }
  $('detail-title').textContent = title;
  $('detail-body').innerHTML = bodyHtml;
  // Its choices at the bottom; the one way out is Close at the top (it stays in view as the window scrolls).
  // (Every Back to… action (or one marked `head`) sits in the top line, beside Close, with a ← in front.)
  actions = actions.map(a => (/^(← )?Back to\b/.test(a.label) ? { ...a, head: true, primary: false, label: a.label.startsWith('←') ? a.label : `← ${a.label}` } : a));
  const button = (a, i) => `<button type="button" data-action="${i}"${a.primary ? ' class="primary"' : ''}>${esc(a.label)}</button>`;
  $('detail-actions').innerHTML = actions.map((a, i) => (a.head ? '' : button(a, i))).join('');
  $('detail-actions').hidden = !actions.some(a => !a.head);
  $('detail-head-actions').innerHTML = actions.map((a, i) => (a.head ? button(a, i) : '')).join('');
  $('detail-actions').onclick = $('detail-head-actions').onclick = e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    $('detail-dialog').close();
    actions[Number(btn.dataset.action)].run();
  };
  if (!$('detail-dialog').open) $('detail-dialog').showModal();
}

// What happens when a search result is chosen: go to its tab, or show it with a way to use it.
function openResult(type, id) {
  if (type === 'race') {
    const r = data.races.find(x => x.id === id);
    const traits = (r.traits || []).map(t => `<li><b>${esc(t.name)}</b> ${esc(t.text)}</li>`).join('');
    openDetail(r.name, `<p class="hint">${esc(r.category)} race · ${esc(sourceText(r))}</p>
      ${paragraphs(r.summary || '')}<ul class="plain-list">${traits}</ul>`,
    [{ label: `Make my character ${/^[aeiou]/i.test(r.name) ? 'an' : 'a'} ${r.name}`, primary: true,
       run: () => { update({ race: id }); showTab('character'); } }]);
  } else if (type === 'class') {
    const c = data.classes.find(x => x.id === id);
    const featureNames = [...new Set((c.features || []).map(f => f.name))].join(', ');
    openDetail(c.name, `<p class="hint">${esc(c.category)} class · ${esc(sourceText(c))}</p>
      ${paragraphs(c.summary || '')}
      ${facts([['Hit die', c.hit_die], ['Skill ranks per level', c.skill_ranks_per_level], ['Alignment', c.alignment]])}
      ${featureNames ? `<h4>Class features</h4><p>${esc(featureNames)}</p>` : ''}`,
    [
      ...(state.classLevels.length < 20 ? [{ label: `Add a level of ${c.name}`, primary: true,
        run: () => { update({ classLevels: [...state.classLevels, id] }); showTab('classes'); } }] : []),
      ...(c.category !== 'prestige' ? [{ label: `Make every level ${c.name}`,
        run: () => { update({ classLevels: state.classLevels.map(() => id) }); showTab('classes'); } }] : []),
    ]);
  } else if (type === 'archetype') {
    const a = data.archetypesById.get(id);
    // The class that takes it: the archetype's own, or the unchained version of it the character has.
    const target = state.classLevels.includes(a.class) ? a.class
      : Object.keys(UNCHAINED_FROM).find(u => UNCHAINED_FROM[u] === a.class && state.classLevels.includes(u)) || a.class;
    const cls = data.classes.find(c => c.id === a.class);
    const targetCls = data.classes.find(c => c.id === target);
    const has = state.classLevels.includes(target);
    const taken = (state.archetypes[target] || []).includes(id);
    const { why: unfit, kiPowers } = target !== a.class ? unchainedFit(cls, targetCls, a, chosenArchetypes(target)) : { why: '', kiPowers: 0 };
    const why = a.race && a.race !== data.races.find(r => r.id === state.race)?.name ? `${a.race} only`
      : unfit ? `it ${unfit}` : archetypeConflict(targetCls, a, chosenArchetypes(target));
    const feats = a.features.map(f => `<li><b>${esc(f.name)}</b> ${esc(f.text)}</li>`).join('');
    openDetail(a.name, `<p class="hint">${esc(cls.name)} archetype · ${esc(a.source)}${a.race ? ` · ${esc(a.race)} only` : ''}</p>
      ${paragraphs(a.description || '')}<ul class="plain-list">${feats}</ul>
      ${!taken && has && why ? `<p class="warning">Can't be taken now: ${esc(why)}.</p>` : ''}
      ${!taken && has && !why && kiPowers ? `<p class="hint">Taking it gives up ${kiPowers} ki power${kiPowers === 1 ? '' : 's'} for the monk abilities it replaces that the ${esc(targetCls.name)} doesn't have.</p>` : ''}`,
    taken ? [{ label: 'Go to Classes', primary: true, run: () => showTab('classes') }]
      : has ? (why ? [] : [{ label: `Take ${a.name}`, primary: true, run: () => {
        update({ archetypes: { ...state.archetypes, [target]: [...(state.archetypes[target] || []), id] } });
        showTab('classes');
      } }])
      : [{ label: `Add a level of ${cls.name}`, primary: true, run: () => {
        if (state.classLevels.length < 20) update({ classLevels: [...state.classLevels, a.class] });
        showTab('classes');
      } }]);
  } else if (type === 'trait') {
    const t = data.traitsById.get(id);
    // "Take this trait" puts it in the first empty trait slot (2, or 3 with the Extra Campaign Trait house rule).
    const count = traitSlotCount(state.houseRules, state.drawback);
    const taken = state.traits.slice(0, count).includes(id);
    const empty = Array.from({ length: count }, (_, i) => i).find(i => !state.traits[i]);
    const note = taken ? `<p class="hint">You have this trait.</p>`
      : empty === undefined ? `<p class="warning">All ${count} trait slots are full. Remove one on the Feats tab to take this one.</p>` : '';
    openDetail(t.name, `<p class="hint">${esc(t.category)} trait${t.requirement ? ` (${esc(t.requirement)})` : ''} · ${esc(t.source)}</p>
      ${paragraphs(t.text)}${note}`, [
      ...(!taken && empty !== undefined ? [{ label: 'Take this trait', primary: true, run: () => {
        const traits = [...state.traits];
        traits[empty] = id;
        update({ traits });
        showTab('feats');
      } }] : []),
      { label: 'Go to Feats (traits)', primary: taken || empty === undefined, run: () => showTab('feats') },
    ]);
  } else if (type === 'feat') {
    const f = data.featsById.get(id);
    openDetail(f.name, featDetails(f, checkFeat(f, view.ctx)),
      [{ label: 'Go to Feats', primary: true, run: () => showTab('feats') }]);
  } else if (type === 'skill') {
    showTab('skills');
    const row = document.querySelector(`[data-row-skill="${CSS.escape(id)}"]`);
    if (row) {
      row.scrollIntoView({ block: 'center' });
      row.classList.remove('flash');
      void row.offsetWidth;  // restart the highlight animation
      row.classList.add('flash');
    }
  } else if (type === 'spell') {
    showTab('spells');
    showSpell(app, id);
  } else if (type === 'magic-item') {
    showTab('magic-items');
    showItem(app, id);
  } else if (type === 'equipment') {
    showTab('equipment');
    showGear(app, id);
  } else if (type === 'weapon') {
    showTab('weapons');
    showWeapon(app, id);
  } else if (type === 'armor') {
    popArmor(app, id);
  }
}

async function start() {
  try {
    [data.races, data.classes, data.feats, data.armor, data.traits, data.archetypes, data.domains, data.companions, data.drawbacks, data.talents, data.mysteries, data.skillTexts, data.bloodlines, data.classPaths, data.familiars, data.kineticElements, data.eidolons, data.deities, data.blessings, data.languages, data.heights, data.ages] = await Promise.all([
      fetch('data/races.json').then(r => r.json()),
      fetch('data/classes.json').then(r => r.json()),
      fetch('data/feats.json').then(r => r.json()),
      fetch('data/armor.json').then(r => r.json()),
      fetch('data/traits.json').then(r => r.json()),
      fetch('data/archetypes.json').then(r => r.json()),
      fetch('data/domains.json').then(r => r.json()),
      fetch('data/companions.json').then(r => r.json()),
      fetch('data/drawbacks.json').then(r => r.json()),
      fetch('data/talents.json').then(r => r.json()),
      fetch('data/mysteries.json').then(r => r.json()),
      fetch('data/skills.json').then(r => r.json()),
      fetch('data/bloodlines.json').then(r => r.json()),
      fetch('data/class-paths.json').then(r => r.json()),
      fetch('data/familiars.json').then(r => r.json()),
      fetch('data/kineticist-elements.json').then(r => r.json()),
      fetch('data/eidolons.json').then(r => r.json()),
      fetch('data/deities.json').then(r => r.json()),
      fetch('data/blessings.json').then(r => r.json()),
      // Languages (build_languages.py); a missing file falls back to the short list in languages.js.
      fetch('data/languages.json').then(r => r.json()).catch(() => []),
      // Random height and weight (build_heights.py); without it, the wheels have no Roll.
      fetch('data/heights.json').then(r => r.json()).catch(() => []),
      // Random starting ages (build_ages.py); without it, Age has no dice button.
      fetch('data/ages.json').then(r => r.json()).catch(() => null),
    ]);
    // Third-party books (only offered on a character that checks the book). A missing file just means none.
    data.thirdParty = await fetch('data/third-party.json').then(r => r.json()).catch(() => ({ books: [], classes: [], talents: [] }));
    data.classes.push(...data.thirdParty.classes);
    data.talents.push(...data.thirdParty.talents);
    // Path of War: its feats join the feat list (offered only with the book checked), its maneuvers and disciplines.
    data.feats.push(...(data.thirdParty.feats || []));
    data.races.push(...(data.thirdParty.races || []));
    // Their height and weight tables and starting ages (Freeport's azhar).
    data.heights.push(...(data.thirdParty.heights || []));
    if (data.ages) data.ages.races.push(...(data.thirdParty.ages || []));
    data.maneuvers = data.thirdParty.maneuvers || [];
    data.disciplines = data.thirdParty.disciplines || [];
  } catch (err) {
    $('loading').textContent = 'Could not load the rules data. If you opened this file directly, ' +
      'start the local server (python -m http.server 8000) and open http://localhost:8000/ instead.';
    return;
  }
  // NPC classes (adept, aristocrat, commoner, expert, warrior) aren't offered. Prestige classes are, but not
  // at 1st level.
  data.classes = data.classes.filter(c => c.category !== 'npc');
  // Mythic feats need mythic tiers, which the builder doesn't support.
  data.feats = data.feats.filter(f => !(f.types || []).includes('Mythic'));
  data.featsById = new Map(data.feats.map(f => [f.id, f]));
  data.maneuversById = new Map((data.maneuvers || []).map(m => [m.id, m]));
  data.armorById = new Map(data.armor.map(a => [a.id, a]));
  data.traitsById = new Map(data.traits.map(t => [t.id, t]));
  data.archetypesById = new Map(data.archetypes.map(a => [a.id, a]));
  data.domainsById = new Map(data.domains.map(d => [d.id, d]));
  data.drawbacksById = new Map(data.drawbacks.map(d => [d.id, d]));
  // Kinetic Invocation's spells, as utility wild talents (offered only with the feat).
  data.talents.push(...invocationTalents(data.feats.find(f => f.name === 'Kinetic Invocation')?.benefit));
  data.talentsById = new Map(data.talents.map(t => [t.id, t]));
  data.mysteryByName = new Map(data.mysteries.map(m => [m.name, m]));
  // Bloodlines in the shape of the other one-time class choices.
  // Each kineticist element lists its basic wild talent (a bonus talent) among its powers.
  data.kineticElements = data.kineticElements.map(e => withBasicTalent(e, data.talents));
  data.languageNames = allLanguages(data.races, data.languages);
  data.paths = [...data.classPaths, ...data.familiars, ...data.kineticElements, ...data.bloodlines.map(b => ({
    id: b.id, kind: 'bloodline', classes: [b.cls], name: b.name, source: b.source, text: b.text, parent: null,
    facts: [['Bonus feats', b.bonus_feats.join(', ')], ['Bloodline arcana', b.arcana]].filter(f => f[1]),
    class_skills: b.class_skill ? [b.class_skill] : [], spells: b.bonus_spells, spells_by: 'class', powers: b.powers, hexes: [],
    bonus_feats: b.bonus_feats }))];
  data.pathsById = new Map(data.paths.map(x => [x.id, x]));
  data.deitiesById = new Map(data.deities.map(x => [x.id, x]));
  data.blessingsById = new Map(data.blessings.map(x => [x.id, x]));
  data.skillTextByName = new Map(data.skillTexts.map(s => [s.name, s]));
  roster = openRoster();
  currentId = roster.current;
  // Older copies of a name go to Archived; if the one last open was one, its newest copy opens.
  if (archiveOlderCopies(true).includes(currentId)) {
    const newer = copiesOf(rosterEntries(true), currentId).find(c => !c.archived);
    if (newer) { currentId = newer.id; roster.current = newer.id; saveRoster(roster); }
  }
  load(loadCharacter(currentId));
  save(false);
  buildControls();
  initCharacterBar();
  initRolls();
  setRollWho(() => characterLabel(state));
  closePopupsOnOutsideClick();
  // A Character tab card opened larger (or On now): a tap on empty space in the window, not on text, a button or a box,
  // closes it.
  $('detail-dialog').addEventListener('click', e => {
    const t = e.target;
    if (!$('detail-body').querySelector('.b-big, .onnow-pop, .popped-card')) return;
    // (Not inside Extra hit points' controls in the HP popup.)
    if (t.closest('.xtra-hp')) return;
    if (t.closest('button, a, input, select, textarea, label, [data-roll], summary')) return;
    if (t === $('detail-dialog') || t.matches('#detail-body, .b-big, .onnow-pop, .popped-card, div, ul, ol, li, section') && !directText(t)) $('detail-dialog').close();
  });
  // Inside a Character tab card opened larger: a ? opens its Details; a switch (Power Attack...) changes at once and
  // the card is drawn again with the new numbers.
  $('detail-body').addEventListener('click', e => {
    if (e.target.closest('[data-cast-pop] [data-cast-use]')) { castUse?.(); return; }
    if (e.target.closest('.cons-pop [data-cons-use]')) { consUse?.(); return; }
    // A name tapped in the larger card: its details, as its ? opens them.
    if (e.target.closest('.b-big')) { const nd = nameDetail(e.target); if (nd) { nd.click(); return; } }
    const d = e.target.closest('.b-big [data-b-detail]');
    if (d) { buildDetail(d.dataset.bDetail, d.dataset.arg); return; }
    const ud = e.target.closest('.b-big [data-b-use-daily]');
    if (ud) { spendDaily(ud.dataset.bUseDaily); openBigCard(ud.closest('[data-big-pop]').dataset.bigPop); return; }
    const inf = e.target.closest('.b-big [data-b-infuse]');
    if (inf) { popBlast(app, inf.dataset.bInfuse); return; }
    // Arcane pool, divine bond... and ki weapons: Choose opens their popup (with Back to the card); Switch off at once.
    const bigKey = e.target.closest('[data-big-pop]')?.dataset.bigPop;
    const backTo = bigKey ? () => openBigCard(bigKey) : null;
    const bond = e.target.closest('.b-big [data-b-bond]');
    if (bond) { popBond(app, bond.dataset.bBond, backTo); return; }
    const bondOff = e.target.closest('.b-big [data-b-bond-off]');
    if (bondOff) { const id = bondOff.dataset.bBondOff; update({ weaponBonds: { ...state.weaponBonds, [id]: { ...state.weaponBonds[id], on: false } } }); openBigCard(bigKey); return; }
    if (e.target.closest('.b-big [data-b-kiw]')) { popKiWeapons(app, backTo); return; }
    if (e.target.closest('.b-big [data-b-sc-spell]')) { popSpellstrike(app, backTo); return; }
    if (e.target.closest('.b-big [data-b-kiw-off]')) { update({ kiWeapons: { ...state.kiWeapons, on: false } }); openBigCard(bigKey); return; }
    if (e.target.closest('.b-big [data-b-toggle="bladeStrike"]')) { toggleBladeStrike(); openBigCard(e.target.closest('[data-big-pop]').dataset.bigPop); return; }
    // HP opened larger: Damage and Heal ask for the amount, Full heals and shows it again, Log lists the changes.
    const bhp = e.target.closest('.b-big [data-b-hp]');
    if (bhp) {
      const k = bhp.dataset.bHp;
      if (k === 'full') { hpChange({ current: null, temps: state.tempHp }, 'heal', view.stats.hp - (state.hpCurrent ?? view.stats.hp), 'Full'); openBigCard('hp'); }
      else if (k === 'log') popHpLog();
      else hpAsk(k);
      return;
    }
    // Ability damage or drain, − / + in the larger Abilities card.
    const hurt = e.target.closest('.b-big [data-b-hurt]');
    if (hurt) {
      const [a, kind, d] = hurt.dataset.bHurt.split('|');
      update({ abilityHurt: changeAbilityHurt(state.abilityHurt, a, kind, Number(d)) });
      openBigCard('abilities');
      return;
    }
    const bn = e.target.closest('.b-big [data-b-burn]');
    if (bn) { changeBurn(bn.dataset.bBurn); openBigCard(bn.closest('[data-big-pop]').dataset.bigPop); return; }
    const bb = e.target.closest('.b-big [data-b-buffer]');
    if (bb) { changeBuffer(bb.dataset.bBuffer); openBigCard(bb.closest('[data-big-pop]').dataset.bigPop); return; }
    // The Hero points popup (Character tab): spend one or change the count, and it shows the new count.
    if (e.target.closest('.hero-pop') && heroClick(e)) { popHeroPoints(); return; }
    const uo = e.target.closest('.b-big [data-b-uses]');
    if (uo) { popDailyUses(app, view, buildParts(), uo.dataset.bUses); return; }
    const use = e.target.closest('.b-big [data-b-use-item]');
    if (use) { useCraftedItem(Number(use.dataset.bUseItem)); openBigCard(use.closest('[data-big-pop]').dataset.bigPop); return; }
    if (e.target.closest('.b-big')) itemRowClick(app, e);
  });
  $('detail-body').addEventListener('change', e => {
    // A consumable's popup: a box checked uses one (unchecked puts it back).
    const cb = e.target.closest('[data-cons-pop] [data-cons-n]');
    if (cb) {
      const pop = cb.closest('[data-cons-pop]');
      const still = consTick(pop.dataset.consPop, Number(cb.dataset.consN), cb.checked);
      if (still) popConsumable(pop.dataset.consPop, pop.dataset.from || null);
      else if (pop.dataset.from) openBigCard(pop.dataset.from); else $('detail-dialog').close();
      return;
    }
    // A spell's popup (Character tab): its check boxes, cast boxes and Intensified switch change at once.
    const cp = e.target.closest('[data-cast-pop]');
    if (cp) {
      const t = e.target;
      if (t.dataset.bTickLine !== undefined) tickDaily(t);
      else if (t.dataset.bCast) { const [cid, lv, i] = t.dataset.bCast.split('|'); setCast(cid, lv, Number(i), t.checked); }
      else if (t.dataset.bIntensify) {
        const { [t.dataset.bIntensify]: _, ...rest } = state.metamagic;
        update({ metamagic: t.checked ? { ...state.metamagic, [t.dataset.bIntensify]: { intensified: true } } : rest });
      }
      popCastSpell(cp.dataset.castPop, cp.dataset.from || null);
      return;
    }
    const pop = e.target.closest('[data-big-pop]');
    if (pop && itemRowChange(app, e.target)) { openBigCard(pop.dataset.bigPop); return; }
    if (pop && e.target.dataset.bTickLine !== undefined) { tickDaily(e.target); openBigCard(pop.dataset.bigPop); return; }
    const t = e.target.closest('.b-big [data-b-combat], .b-big [data-b-cast]');
    if (!t) return;
    if (t.dataset.bCombat) update({ combat: setCombatSwitch(state.combat, t.dataset.bCombat, switchValue(t)) });
    else {
      // A prepared spell's cast box.
      const [cid, lv, i] = t.dataset.bCast.split('|');
      const prep = structuredClone(state.prepared);
      if (prep[cid]?.[lv]?.[Number(i)]) prep[cid][lv][Number(i)].cast = t.checked;
      update({ prepared: prep });
    }
    openBigCard(t.closest('[data-big-pop]').dataset.bigPop);
  });
  // The Notes popup's box: saved as you type.
  $('detail-body').addEventListener('input', e => {
    if (e.target.dataset.bigNotes === undefined) return;
    state.notes = e.target.value.slice(0, 5000);
    save();
  });
  // Guide buttons: Export / Import (the same as the header's), and Copy for a browser settings address.
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-guide-click]');
    if (g) { $(g.dataset.guideClick)?.click(); return; }
    const c = e.target.closest('[data-copy]');
    if (c) navigator.clipboard?.writeText(c.dataset.copy).then(() => { c.textContent = 'Copied'; setTimeout(() => { c.textContent = 'Copy'; }, 1500); }, () => {});
  });
  $('loading').hidden = true;
  $('app').hidden = false;
  $('char-buttons').hidden = false;
  $('char-save').hidden = false;
  $('char-search').hidden = false;
  $('char-guide').hidden = false;
  render();
  // Where this character was left (place.js); else a finished character opens on the Character tab (unless the Guide was
  // open), and others on the tab in the address.
  try { places = tidyPlaces(JSON.parse(localStorage.getItem(PLACE_KEY)), roster.characters.map(c => c.id), TABS); } catch { places = {}; }
  goToPlace(location.hash.slice(1));
  // Kept as it changes: scrolling (a moment after it stops), and when the app is put away.
  let scrollWait = null;
  addEventListener('scroll', () => { clearTimeout(scrollWait); scrollWait = setTimeout(rememberPlace, 300); }, { passive: true });
  addEventListener('pagehide', rememberPlace);
  document.addEventListener('visibilitychange', () => { if (document.hidden) rememberPlace(); });
}

start();

// The offline helper (sw.js): keeps a copy of the app and its data so it works with no internet once installed.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
// The update-ready banner: Reload gets the new version (characters are saved as they change); Later hides it until the
// app is opened again.
watchForUpdates(() => { $('update-note').hidden = false; });
// The Guide's App version line: when this copy of the page was put on the site.
{
  const version = versionText(document.lastModified, performance.timeOrigin);
  $('app-version').innerHTML = `<b>App version:</b> ${version}`;
  $('app-version').hidden = !version;
}
$('update-reload').addEventListener('click', () => { save(); location.reload(); });
$('update-later').addEventListener('click', () => { $('update-note').hidden = true; });
