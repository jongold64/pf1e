"""Rebuild everything:  python build_all.py [path-to-PSRD-Data] [path-to-foundryvtt-pathfinder1]
Needs Python 3.9+ and:  pip install beautifulsoup4 pyyaml
Get PSRD-Data with:     git clone --depth 1 https://github.com/devonjones/PSRD-Data.git
Get the Foundry data:   git clone --depth 1 --filter=blob:none --sparse https://gitlab.com/foundryvtt_pathfinder1e/foundryvtt-pathfinder1.git
                        (books after 2015; see foundry.py)
"""
import os, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__))
if len(sys.argv) > 1:
    os.environ['PSRD'] = os.path.abspath(sys.argv[1])
if len(sys.argv) > 2:
    os.environ['FOUNDRY'] = os.path.abspath(sys.argv[2])
data = os.path.join(here, '..', 'data')
os.makedirs(data, exist_ok=True)
for script, out in [('build_races.py', 'data/races.json'),
                    # Adds races from later Paizo books after the PSRD ones.
                    ('build_foundry_races.py', 'data/races.json'),
                    # Alternate racial traits and favored class options for those races, from cached d20pfsrd pages.
                    *([('build_d20_races.py', 'data/races.json')]
                      if os.path.isdir(os.path.join(here, '..', '..', 'd20pfsrd-races')) else []),
                    # Alternate racial traits and favored class options from later books (Player Companions...), AoN pages.
                    ('build_aon_race_traits.py', 'data/races.json'),
                    # The kineticist's elements (blasts, defenses, class skills, talents by level), from AoN pages.
                    ('build_aon_kineticist.py', 'data/kineticist-elements.json'),
                    # Languages: Foundry's list of Golarion languages and the ones PSRD stat blocks add.
                    ('build_languages.py', 'data/languages.json'),
                    # Random height and weight by race and gender (Advanced Race Guide, Appendix 2).
                    ('build_heights.py', 'data/heights.json'),
                    # The eidolon's base statistics and evolutions (summoner, unchained summoner), from AoN pages.
                    ('build_aon_eidolon.py', 'data/eidolons.json'),
                    # Deities (alignment, domains, subdomains, favored weapon) for clerics, warpriests and inquisitors.
                    ('build_aon_deities.py', 'data/deities.json'),
                    # Warpriest blessings (minor and major powers), from AoN pages.
                    ('build_aon_blessings.py', 'data/blessings.json'),
                    ('build_classes.py', 'data/classes.json'),
                    # Random starting ages by race and class group (Advanced Race Guide, Appendix 2); needs classes.json.
                    ('build_ages.py', 'data/ages.json'),
                    # Adds post-2015 classes (occult, unchained, shifter, vigilante) after the PSRD ones.
                    ('build_foundry_classes.py', 'data/classes.json'),
                    # Class choices (rage powers, rogue talents, hexes...) from Foundry, books from PSRD where Foundry has none.
                    ('build_foundry_talents.py', 'data/talents.json'),
                    # Oracle mysteries (class skills, bonus spells, revelations, final revelation) from the Archives of Nethys.
                    ('build_aon_mysteries.py', 'data/mysteries.json'),
                    # Sorcerer and bloodrager bloodlines (class skill, bonus spells and feats, powers) from the Archives of Nethys.
                    ('build_aon_bloodlines.py', 'data/bloodlines.json'),
                    # Wizard schools, witch patrons, shaman spirits, cavalier orders, eidolon subtypes and base forms (AoN).
                    ('build_aon_class_paths.py', 'data/class-paths.json'),
                    # Arcane bonds: bonded objects and familiars with their master bonuses (AoN familiar table).
                    ('build_aon_familiars.py', 'data/familiars.json'),
                    # What each skill does (Core Rulebook), for the Skills tab's Details.
                    ('build_skills.py', 'data/skills.json'),
                    ('build_feats.py', 'data/feats.json'),
                    # Paizo feats from later books, from d20pfsrd pages cached by fetch_d20pfsrd_feats.py.
                    *([('build_d20_feats.py', 'data/feats.json')]
                      if os.path.isdir(os.path.join(here, '..', '..', 'd20pfsrd-feats')) else []),
                    # Paizo feats neither has (Equipment Trick, the Champion of ... feats), from Archives of Nethys pages.
                    ('build_aon_feats.py', 'data/feats.json'),
                    # Traits read the skill names from classes.json, so they come after the classes.
                    ('build_traits.py', 'data/traits.json'),
                    # Archetypes read the class ids and race names, so they also come after the classes.
                    ('build_archetypes.py', 'data/archetypes.json'),
                    ('build_domains.py', 'data/domains.json'), ('build_companions.py', 'data/companions.json'),
                    # Later Paizo archetypes from the Archives of Nethys pages cached in ../../aonprd-archetypes
                    # (build_aon_archetypes.py downloads what's missing when run on its own).
                    *([('build_aon_archetypes.py', 'data/archetypes.json')]
                      if os.path.isdir(os.path.join(here, '..', '..', 'aonprd-archetypes')) else []),
                    # Paizo traits PSRD lacks, from d20pfsrd pages cached by fetch_d20pfsrd_feats.py (d20pfsrd-traits).
                    *([('build_d20_traits.py', 'data/traits.json')]
                      if os.path.isdir(os.path.join(here, '..', '..', 'd20pfsrd-traits')) else []),
                    # Paizo traits neither has (Wayang Spellhunter...), from Archives of Nethys pages.
                    ('build_aon_traits.py', 'data/traits.json'),
                    # Paizo drawbacks (Drawbacks house rule), from d20pfsrd pages cached in ../../d20pfsrd-drawbacks.
                    *([('build_d20_drawbacks.py', 'data/drawbacks.json')]
                      if os.path.isdir(os.path.join(here, '..', '..', 'd20pfsrd-drawbacks')) else []),
                    ('build_armor.py', 'data/armor.json'),
                    # Armor and shields from later Paizo books (and Ultimate Equipment variants) after the PSRD ones.
                    ('build_foundry_armor.py', 'data/armor.json'),
                    ('build_magic_items.py', 'data/magic-items.json'),
                    # Magic items from later Paizo books PSRD lacks (effortless lace...), from AoN pages.
                    ('build_aon_magic_items.py', 'data/magic-items.json'), ('build_spells.py', 'data/spells.json'),
                    # Adds post-2015 spells to the PSRD ones, so it runs after build_spells.py.
                    ('build_foundry_spells.py', 'data/spells.json'),
                    # Paizo spells neither source has (Companion Transportation...), from the Archives of Nethys.
                    ('build_aon_spells.py', 'data/spells.json'),
                    ('build_equipment.py', 'data/equipment.json'), ('build_weapons.py', 'data/weapons.json'),
                    # Weapons from later Paizo books PSRD lacks (butchering axe...), added to build_weapons.py's (AoN).
                    ('build_aon_weapons.py', 'data/weapons.json'),
                    # Third-party books (the talented monk), from the user's PDFs in ../../3rd Party (kept when that's missing).
                    *([('build_rgg_talented_monk.py', 'data/third-party.json')]
                      if os.path.isdir(os.path.join(here, '..', '..', '3rd Party')) else []),
                    # The Freeport Companion (Green Ronin), from the user's PDF in ../../3rd Party (kept when that's missing).
                    *([('build_gr_freeport.py', 'data/third-party.json')]
                      if os.path.exists(os.path.join(here, '..', '..', '3rd Party', 'Freeport Companion Pathfinder RPG Edition.pdf')) else []),
                    # Path of War (Dreamscarred Press), from d20pfsrd pages cached by fetch_d20pfsrd_path_of_war.py.
                    *([('build_dsp_path_of_war.py', 'data/third-party.json')]
                      if os.path.isdir(os.path.join(here, '..', '..', 'd20pfsrd-path-of-war')) else []),
                    ('build_license.py', 'LICENSE-OGL.txt'), ('validate.py', 'data')]:
    subprocess.run([sys.executable, os.path.join(here, script), os.path.join(here, '..', out)], check=True, env=os.environ)
