"""data/third-party.json: the Freeport Companion: Pathfinder Roleplaying Game Edition (Green Ronin Publishing), read from
the PDF the user owns, offered only on a character with the 3rd Party house rule and the book ticked (Build tab).

So far its feats (Chapter Three: Supplemental Rules, "Freeport Feats", open game content), background feats included.
The summary tables (Table 3-2 and the background feats table) are skipped; each feat is read from its own entry.
The PDF carries no buyer's name. Its Section 15 notices (hand-copied below) go to LICENSE-OGL.txt (build_license.py).
Needs pypdf.
Usage: python build_gr_freeport.py path/to/third-party.json [the PDF, default ../../3rd Party/Freeport Companion Pathfinder RPG Edition.pdf]
"""
import json, os, re, sys
import pypdf
from common import slug, save_third_party
from build_feats import parse_prereqs

HERE = os.path.dirname(os.path.abspath(__file__))
PDF = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', '..', '3rd Party', 'Freeport Companion Pathfinder RPG Edition.pdf')
BOOK = 'Freeport Companion: Pathfinder Roleplaying Game Edition'
BOOK_ID = 'freeport-companion'
ORIGIN = 'Green Ronin Publishing'
# The book's pages (printed page + 1) holding the feats: "Freeport Feats" (page 30) to the Insanity rules (page 44).
FIRST_PAGE, LAST_PAGE = 31, 45

# Section 15 (the book's own wording, less the OGL, SRD and Core Rulebook lines LICENSE-OGL.txt has anyway; the PDF's
# letter spacing, "T weet", is mended).
NOTICES = [
    'The Book of Experimental Might, © 2008, Monte J. Cook. All rights reserved.',
    'Tome of Horrors. © 2002, Necromancer Games, Inc.; Authors: Scott Greene, with Clark Peterson, Erica Balsley, Kevin '
    'Baase, Casey Christofferson, Lance Hawvermale, Travis Hawvermale, Patrick Lawinger, and Bill Webb; Based on original '
    'content from TSR.',
    'Modern System Reference Document, © 2002-2004, Wizards of the Coast, Inc.; Authors Bill Slavicsek, Jeff Grubb, Rich '
    'Redman, Charles Ryan, Eric Cagle, David Noonan, Stan!, Christopher Perkins, Rodney Thompson, and JD Wiker, based on '
    'material by Jonathan Tweet, Monte Cook, Skip Williams, Richard Baker, Peter Adkison, Bruce R. Cordell, John Tynes, '
    'Andy Collins, and JD Wiker.',
    'Death in Freeport Revised, © 2000–2004, Green Ronin Publishing, LLC; Author Chris Pramas.',
    'Fading Suns: d20, © 2001, Holistic Design, Inc.',
    'Falthar’s Curios, © 2000, Green Ronin Publishing, LLC; Author Chris Pramas.',
    'Focus on Freeport #7: The Jade Serpent of Yig, © 2001, Green Ronin Publishing, LLC; Author William Simoni.',
    'Legions of Hell, © 2001, Green Ronin Publishing, LLC; Author Chris Pramas.',
    'Madness in Freeport Revised, © 2001–2004, Green Ronin Publishing, LLC; Author William Simoni.',
    'Terror in Freeport Revised, © 2001–2004, Green Ronin Publishing, LLC; Author Robert J. Toth.',
    'Seas of Blood, © 2001, Mongoose Publishing.',
    'Assassin’s Handbook, © 2002, Green Ronin Publishing, LLC; Authors David “Zeb” Cook and Wolfgang Baur.',
    'Armies of the Abyss, © 2002, Green Ronin Publishing, LLC; Authors Erik Mona and Chris Pramas.',
    'Book of the Righteous, © 2002, Aaron Loeb.',
    'Freeport: The City of Adventure, © 2002, Green Ronin Publishing, LLC; Authors Matt Forbeck and Chris Pramas.',
    'Mutants & Masterminds, © 2002, Green Ronin Publishing, LLC; Author Steve Kenson.',
    'Salon du Masque, © 2002, Green Ronin Publishing, LLC; Author Chris Pramas.',
    'Secret College of Necromancy, © 2002, Green Ronin Publishing, LLC; Authors David “Zeb” Cook and Wolfgang Baur.',
    'Avatar’s Handbook, © 2003, Green Ronin Publishing, LLC; Author Jesse Decker.',
    'Book of Fiends, © 2003, Green Ronin Publishing, LLC; Authors Aaron Loeb, Erik Mona, Chris Pramas, and Robert J. Schwalb.',
    'Cry Havoc, ©2003 Skip Williams. All rights reserved.',
    'Tales of Freeport, © 2003, Green Ronin Publishing, LLC; Author Graeme Davis.',
    'The Noble’s Handbook, © 2003, Green Ronin Publishing, LLC; Author Rodney Thompson.',
    'Swords of Our Fathers, © 2003, The Game Mechanics.',
    'The Unholy Warrior’s Handbook, © 2003, Green Ronin Publishing, LLC; Author Robert J. Schwalb.',
    'Skull & Bones © 2003, Green Ronin Publishing, LLC; Authors Ian Sturrock, T.S. Luikart, and Gareth-Michael Skarka.',
    'The Psychic’s Handbook, © 2004, Green Ronin Publishing, LLC; Author Steve Kenson.',
    'Unearthed Arcana, © 2004, Wizards of the Coast, Inc.; Andy Collins, Jesse Decker, David Noonan, Rich Redman.',
    'Advanced Player’s Manual, © 2005, Green Ronin Publishing: Author Skip Williams.',
    'The Freeport Trilogy, © 2005, Green Ronin Publishing, LLC; Authors Chris Pramas, William Simoni, and Robert J. Toth.',
    'd20 Freeport Companion, © 2007, Green Ronin Publishing, LLC; Author Robert J. Schwalb.',
    'Freeport Companion: Pathfinder Roleplaying Game Edition, © 2008, Green Ronin Publishing, LLC; Authors Robert J. '
    'Schwalb, Adam Daigle, Brandon Hodge, John E. Ling, Jr., Greg A. Vaughan',
]

# The feats, as their entries' headings name them (the book's index; its spelling where the index differs).
FEATS = [
    'Acrobatic Attack', 'Agile Riposte', 'Aligned Summoning', 'Armed to the Teeth', 'Armlock', 'Blasphemous Aura',
    'Blinding Strike', 'Blood of Pirates', 'Bloody Fists', 'Body Shield', 'Born Marine', 'Brilliant Tactician',
    'Burst of Activity', 'Canny Charge', 'Cheat Death', 'Chill Hand', 'Combat Surge', 'Combat Throw', 'Counterstrike',
    'Crab’s Rush', 'Crack Shot', 'The Dark Lady’s Kiss', 'Dead-Eye Shot', 'Desperate Lunge', 'Dimension Drop',
    'Dirty Spellcasting', 'Disciplined Warrior', 'Divine Blessing', 'Domain Specialization', 'Double Kick', 'Drac Bloodline',
    'Dreadful Blow', 'Entangle Weapon', 'Evasive Maneuver', 'Eyes in the Back of Your Head', 'False Attack',
    'Fearsome Glare', 'Filthy', 'Firearms Proficiency', 'Firearms Drill', 'Flamboyant Display', 'Font of Life',
    'Fool’s Fortune', 'Formation Fighting', 'Fortified Mind', 'Francisco Bloodline', 'Frenzied Resilience',
    'Fueled by Hate', 'Furious Strike', 'Greater Bond', 'Greater Combat Throw', 'Gut Shot', 'Hardy Stock',
    'Harrowing Surge', 'Heroic Effort', 'Horrific Summoning', 'Improved Dodge', 'Improved Fleet', 'Improved Spell Mastery',
    'Insane Casting', 'Insightful Strike', 'Inspire Terror', 'Instinctive Rage', 'Item Affinity', 'Juggernaut Charge',
    'Knife Trick', 'Last Ditch Effort', 'Life-Fueled Casting', 'Lightning Parry', 'Lingering Enchantment',
    'Merchant’s Blood', 'Necromantic Resonance', 'Overpowering Attack', 'Pearl Diver', 'Persistent Threat', 'Press Ganger',
    'Preternatural Instincts', 'Quick Study', 'Rallying Cry', 'Razor Tongue', 'Read Soul', 'Reckless Attack',
    'Resounding Strike', 'Restless Mind', 'Rope Monkey', 'Run ’im Through', 'Scoundrel’s Luck', 'Sea Legs', 'Second Wind',
    'Shadowcaster', 'Shanghai', 'Shrug it Off', 'Skill Expertise', 'Spontaneous Transmutation', 'Superior Expertise',
    'Swashbuckling', 'Troll Blood', 'Uncanny Instincts', 'Unhinged', 'Weapon Display', 'Words of Power',
]
TYPES = {'combat': 'Combat', 'background': 'Background'}


def mend(text):
    """The PDF's letter spacing: "Y ou", "F ont", "T wo-Weapon", "Benefi t" -> "You", "Font", "Two-Weapon", "Benefit"."""
    text = re.sub(r'\b([A-Z]) (?=[a-z])', r'\1', text)
    text = re.sub(r'\bfi (?=[a-z])', 'fi', text)
    return text.replace('Benefi t', 'Benefit').replace('Beneit:', 'Benefit:').replace('­', '')


def page_lines(page):
    """A page's text in reading order: the left column top to bottom, then the right (pypdf's own order jumps between
    them), as (text, heading) pairs. Body text is 9 pt, headings 12 pt or more; the tables (8 pt) are left out, and so is
    the running head ("33 Chapter Three: Supplemental Rules", and a table's title beside it)."""
    mid = float(page.mediabox.width) / 2
    frags = []

    def visit(text, cm, tm, font, size):
        if not text.strip():
            return
        pt = round(size * (tm[3] or 1) * (cm[3] or 1))
        if pt != 9 and pt < 12:
            return
        x = tm[4] * cm[0] + tm[5] * cm[2] + cm[4]
        y = tm[4] * cm[1] + tm[5] * cm[3] + cm[5]
        frags.append((0 if x < mid - 20 else 1, -round(y), len(frags), text.replace('\n', ' '), pt >= 12))

    page.extract_text(visitor_text=visit)
    # A heading across both columns ("- Freeport Feats -") splits the page: what's above it is read first, both columns,
    # then what's below. The book prints those as "- Name -", starting in the left column.
    banners = sorted(y for c, y, _, text, h in frags if h and c == 0 and text.strip().startswith('-'))
    region = lambda y: sum(1 for b in banners if b <= y)  # (y is negative: higher up the page is smaller)
    frags = [(region(y), -1 if any(abs(y - b) <= 2 for b in banners) and h else col, y, n, text, h)
             for col, y, n, text, h in frags]
    out, last = [], None
    for _, col, y, _, text, heading in sorted(frags):
        if (col, y) != last:
            out.append(['', heading])
        out[-1][0] += text
        last = (col, y)
    return [(text, heading) for text, heading in out
            if not (heading and re.match(r'\d*\s*(Chapter Three|Table 3-|\d+\s*$)', text.strip()))]


def lines():
    r = pypdf.PdfReader(PDF)
    out = []
    for i in range(FIRST_PAGE - 1, LAST_PAGE):
        for raw, heading in page_lines(r.pages[i]):
            line = re.sub(r'\s{2,}', ' ', mend(raw)).strip()
            if line:
                out.append((line, heading))
    return out


def entries(text_lines):
    key = lambda s: re.sub(r'[^a-z]', '', s.lower())
    wanted = {key(n): n for n in FEATS}
    found, cur = [], None
    for line, heading in text_lines:
        if heading:
            # A feat's heading starts its entry; any other heading ("Background Feats", the Insanity rules' title, a
            # sidebar's) ends the one before.
            m = re.fullmatch(r"(.+?)(?:\s*\((Combat|Background)\))?", line)
            name = wanted.get(key(m.group(1)))
            cur = {'name': name, 'types': [TYPES[m.group(2).lower()]] if m.group(2) else ['General'], 'body': []} if name else None
            if cur:
                found.append(cur)
        elif cur:
            # A line starting in the middle of a sentence after a finished one is another section's text carried over
            # from the column before (the Insanity rules under Words of Power): the entry ended.
            if cur['body'] and line[:1].islower() and re.search(r'[a-z]\.$', cur['body'][-1]):
                cur = None
                continue
            cur['body'].append(line)
    return found


def join(parts):
    """Lines of one paragraph run. A hyphen at a line's end is a real one (the book doesn't break words): "mind-" and
    "affecting" join as "mind-affecting"."""
    text = ''
    for p in parts:
        if text.endswith('-'):
            text = text + p
        else:
            text = (text + ' ' + p).strip()
    return re.sub(r'\s+([,.;:!?’])', r'\1', re.sub(r'\s{2,}', ' ', text)).replace(' ’', '’')


def record(e):
    fields = {'description': [], 'prerequisites_text': [], 'benefit': [], 'normal': [], 'special': []}
    labels = {'prerequisite': 'prerequisites_text', 'prerequisites': 'prerequisites_text', 'benefit': 'benefit',
              'normal': 'normal', 'special': 'special'}
    cur = 'description'
    for line in e['body']:
        m = re.match(r'(Prerequisites?|Benefit|Normal|Special)\s*:\s*(.*)', line)
        if m:
            cur = labels[m.group(1).lower()]
            line = m.group(2)
        elif cur in ('benefit', 'special') and fields[cur] and re.search(r'[.!]\s*$', fields[cur][-1]):
            # A new paragraph in the benefit (the PDF ends a paragraph's last line with its full stop).
            line = '\n\n' + line
        fields[cur].append(line)
    out = {'name': e['name'], 'types': e['types']}
    for k, parts in fields.items():
        paras, para = [], []
        for p in parts:
            if p.startswith('\n\n'):
                paras.append(join(para)); para = [p[2:]]
            else:
                para.append(p)
        paras.append(join(para))
        text = '\n\n'.join(x for x in paras if x).strip()
        if k == 'prerequisites_text':
            text = text.rstrip('.')
            # "You must have been born and raised in Freeport." reads better as a prerequisite without "You must have".
        if text:
            out[k] = text
    return out


def main():
    out_path = sys.argv[1]
    recs = [record(e) for e in entries(lines())]
    got = {r['name'] for r in recs}
    missing = [n for n in FEATS if n not in got]
    if missing:
        print('  feats not found:', missing)
    paizo = json.load(open(os.path.join(os.path.dirname(os.path.abspath(out_path)), 'feats.json'), encoding='utf-8'))
    names = {f['name'].lower(): f['name'] for f in paizo}
    names.update({r['name'].lower(): r['name'] for r in recs})
    order = ['id', 'name', 'source', 'types', 'description', 'prerequisites_text', 'prerequisites', 'benefit', 'normal',
             'special', 'origin', 'third_party']
    feats = []
    for r in recs:
        r['id'] = f"fp-{slug(r['name'])}"
        # A different feat with a Paizo feat's name (Body Shield, Quick Study, Sea Legs, Second Wind) says it's Freeport's.
        if r['name'].lower() in {f['name'].lower() for f in paizo}:
            r['name'] += ' (Freeport)'
        r['source'] = BOOK
        r['prerequisites'] = parse_prereqs(r['prerequisites_text'], names) if r.get('prerequisites_text') else []
        r['origin'] = ORIGIN
        r['third_party'] = BOOK_ID
        feats.append({k: r[k] for k in order if k in r and r[k] not in (None, '')})
    data_dir = os.path.dirname(os.path.abspath(out_path))
    races = build_races(json.load(open(os.path.join(data_dir, 'races.json'), encoding='utf-8')))
    heights, ages = build_heights_ages(json.load(open(os.path.join(data_dir, 'heights.json'), encoding='utf-8')),
                                       json.load(open(os.path.join(data_dir, 'ages.json'), encoding='utf-8')))
    paizo_classes = json.load(open(os.path.join(data_dir, 'classes.json'), encoding='utf-8'))
    skills = json.load(open(os.path.join(data_dir, 'skills.json'), encoding='utf-8'))
    classes = build_classes(paizo_classes, skills)
    book = {'id': BOOK_ID, 'name': 'Freeport Companion', 'publisher': ORIGIN,
            'author': 'Robert J. Schwalb, Adam Daigle, Brandon Hodge, John E. Ling, Jr., Greg A. Vaughan',
            'sources': [BOOK], 'notices': NOTICES,
            'note': 'Freeport Companion (Pathfinder RPG Edition): the assassin, corsair, monster hunter, noble and survivor join '
                    'the class list (Third-party group), the azhar, crag gnome and serpent people the race list, and its feats, '
                    'background feats included, the feat list.'}
    save_third_party(out_path, book, feats=sorted(feats, key=lambda r: r['name']), races=races, heights=heights, ages=ages,
                     classes=classes)
    print(f'{len(feats)} Freeport feats, {len(races)} races, {len(classes)} classes')


# ---- Base classes (Chapter Two: Freeport Classes; the cultist, an NPC class, is left out like the Core Rulebook's).
# pages: the book's pages (printed page + 1) the class runs over; table: the page with its table. extra: the table's
# columns after Special (kept as `columns` on each level). sidebars: boxed text inside the features (kept in
# additional_rules, not as features). Any other heading among the features that isn't in the table is part of the
# feature before it (the monster hunter's specialties, the noble's areas of training).
CLASSES = [
    {'id': 'fp-assassin', 'name': 'Assassin', 'pages': (9, 13), 'table': 9, 'extra': ['Poison save'],
     'sidebars': ['Assassins and Assassins', 'Adjudicating Assassinations']},
    {'id': 'fp-corsair', 'name': 'Corsair', 'pages': (13, 16), 'table': 14, 'extra': []},
    {'id': 'fp-monster-hunter', 'name': 'Monster Hunter', 'pages': (16, 22), 'table': 17, 'extra': [],
     'sidebars': ['Knowledge & Monsters']},
    {'id': 'fp-noble', 'name': 'Noble', 'pages': (22, 25), 'table': 22, 'extra': ['Leadership bonus'],
     'sidebars': ['Nobles and Aristocrats']},
    {'id': 'fp-survivor', 'name': 'Survivor', 'pages': (25, 28), 'table': 26, 'extra': ['Unarmed damage', 'AC bonus', 'Initiative bonus'],
     'sidebars': ['Survivor Unarmed Damage', 'Massive Damage', 'Internal Resolve']},
]
# The corsair's table gives "Sea Legs": the book's own feat (Freeport's, named "Sea Legs (Freeport)" here, as Paizo has a
# different one). Headings the page layout splits ("Greater Improvised" at the foot of a column, "Weapon Fighting (Ex)"
# at the top of the next) and pathfinder skills the book still names by their 3.5 names.
SPECIAL_FIXES = {'Sea Legs': 'Sea Legs (Freeport)'}
HEADING_FIXES = {('fp-corsair', 'Weapon Fighting (Ex)'): 'Greater Improvised Weapon Fighting (Ex)'}
SKIP_HEADINGS = {('fp-monster-hunter', 'Greater Improvised')}  # the start of the corsair's heading, in the next page's head
# Words a sidebar across both columns loses to the column beside it ("...prestige class in the Pathfinder Core Rulebook,
# since both classes..." ends up under Death Attack): (class, feature or sidebar) -> [(text, replacement)].
TEXT_MOVES = {('fp-assassin', 'Death Attack (Ex)'): [(' Pathfinder Core Rulebook, since', '')],
              ('fp-assassin', 'Assassins and Assassins'): [('prestige class in the both', 'prestige class in the Pathfinder Core Rulebook, since both')]}
OLD_SKILLS = {'Use Rope': 'Use Rope is a 3.5 skill; Pathfinder folds it into Dexterity checks.'}
# Real words that start with A or I and would read as two ("Around" isn't "A round"); see unjam().
REAL_AI_WORDS = {'around', 'away', 'again', 'aside', 'alike', 'aloft', 'awake', 'along', 'alone', 'amid', 'aboard', 'about',
                 'ashore', 'ago', 'apart', 'afoot', 'abroad', 'aground', 'ahead', 'arise', 'aright', 'avail', 'await', 'award',
                 'aware', 'amass', 'anew', 'afar', 'atop', 'alight', 'amend', 'awe', 'impart', 'item', 'its', 'idle', 'inch'}
ORDINALS = {f'{n}{"st" if n == 1 else "nd" if n == 2 else "rd" if n == 3 else "th"}': n for n in range(1, 21)}


def page_frags(page):
    """Every piece of text on a page: (y from the top, x, point size, text)."""
    frags = []

    def visit(text, cm, tm, font, size):
        if text.strip():
            pt = round(size * (tm[3] or 1) * (cm[3] or 1))
            frags.append((-round(tm[4] * cm[1] + tm[5] * cm[3] + cm[5]), round(tm[4] * cm[0] + tm[5] * cm[2] + cm[4]), pt,
                          text.replace('\n', ' ')))
    page.extract_text(visitor_text=visit)
    return frags


def table_lines(page):
    """The small type (the class table, its class skills and skill ranks) as lines, top to bottom."""
    rows = {}
    for y, x, pt, t in page_frags(page):
        if pt < 9:
            rows.setdefault(y, []).append((x, t))
    return [fix(mend(' '.join(t.strip() for _, t in sorted(rows[y])))) for y in sorted(rows)]


def unjam(text, words):
    """'Acorsair' -> 'A corsair', 'Ihad' -> 'I had' (the PDF runs a one-letter word into the next) when the rest is a word
    the book uses on its own."""
    def one(m):
        w = m.group(0)
        rest = w[1:]
        return f'{w[0]} {rest}' if rest in words and w.lower() not in REAL_AI_WORDS else w
    return re.sub(r"\b[AI][a-z’']{2,}", one, text)


def norm_name(s):
    s = re.sub(r'\s*\((?:Ex|Su|Sp)\)', '', s).replace('’', "'").replace('‘', "'").replace('&', 'and')
    return re.sub(r'\s+', ' ', s).strip().lower()


def norm_special(s):
    """'Backstab +1d6' -> 'backstab', 'Corsair's luck 1/day' -> "corsair's luck", 'Influence III' -> 'influence'."""
    s = norm_name(s)
    s = re.sub(r'\s+(?:[+–-]?\d+d\d+|[+–-]?\d+(?:/\S+)?|\d+ ft\.|[ivx]+|\d+/day)$', '', s)
    return s


def class_skills(page, skills):
    """The class skills and skill ranks printed with the class's table (in the page's own text order)."""
    by_name = {s['name']: s.get('ability') for s in skills}
    text = fix(mend(page.extract_text() or ''))
    m = re.search(r'Class Skills:\s*(.+?)\s*Skill Ranks per Level:\s*(\d+)', text, re.S)
    raw = re.sub(r'\s+', ' ', m.group(1)).strip().rstrip('.')
    out, notes = [], []
    for n in [x.strip() for x in re.split(r',\s*(?:and\s+)?(?![^(]*\))|\s+and\s+(?=[A-Z])', raw) if x.strip()]:
        if n.startswith('Knowledge (all'):
            out.append({'skill': 'Knowledge (all)', 'ability': 'int'})
            continue
        base = re.sub(r'\s*\(.*\)$', '', n)
        if base in by_name:
            out.append({'skill': n, 'ability': by_name[base]})
        elif n in OLD_SKILLS:
            notes.append(OLD_SKILLS[n])
        else:
            raise ValueError(f'unknown class skill: {n!r}')
    return out, int(m.group(2)), notes


def progression(lines, extra):
    out = []
    for line in lines:
        m = re.match(r'(\d+(?:st|nd|rd|th)) ([+\d/]+) \+(\d+) \+(\d+) \+(\d+) ?(.*)$', line)
        if not m:
            continue
        rest = m.group(6).split()
        cols = rest[len(rest) - len(extra):] if extra else []
        special = ' '.join(rest[:len(rest) - len(extra)] if extra else rest)
        specials = [s.strip() for s in special.split(',') if s.strip() and s.strip() not in ('—', '–', '-')]
        out.append({'level': ORDINALS[m.group(1)], 'bab': [int(x) for x in m.group(2).replace('+', '').split('/')],
                    'fort': int(m.group(3)), 'ref': int(m.group(4)), 'will': int(m.group(5)),
                    'special': [SPECIAL_FIXES.get(s, s).replace('’', "'").replace('‘', "'") for s in specials],  # (straight apostrophes, like the feature names)
                    **({'columns': dict(zip(extra, cols))} if extra else {})})
    assert [r['level'] for r in out] == list(range(1, 21)), [r['level'] for r in out]
    return out


def class_lines(cfg):
    """The class's lines, (text, heading), from its banner ("- Corsair -") to the next banner."""
    r = pypdf.PdfReader(PDF)
    out, on = [], False
    for i in range(cfg['pages'][0] - 1, cfg['pages'][1]):
        for raw, heading in page_lines(r.pages[i]):
            line = fix(re.sub(r'\s{2,}', ' ', mend(raw)).strip())
            line = re.sub(r'([a-z]) y\b', r'\1y', line) if heading else line  # "Master y", "Militar y"
            if heading:
                line = re.sub(r'^\d*\s*Chapter (?:Two|Six): (?:Freeport|Prestige) Classes', '', line).strip()
                if not line:
                    continue
                if re.fullmatch(r'- .+ -', line):
                    if on:
                        return out
                    on = line == f'- {cfg["name"]} -'
                    continue
            if on and line:
                out.append((line, heading))
    return out


def build_class(cfg, paizo_names, skills, words):
    r = pypdf.PdfReader(PDF)
    tlines = table_lines(r.pages[cfg['table'] - 1])
    prog = progression(tlines, cfg['extra'])
    cskills, ranks, skill_notes = class_skills(r.pages[cfg['table'] - 1], skills)
    specials = {norm_special(s) for row in prog for s in row['special']}
    feature_names = specials | {norm_name(e) for e in cfg['extra']} | {'weapon and armor proficiency'}
    lines = class_lines(cfg)
    # Skip the opening quote (headings from “ to ”, and the —attribution).
    parts = {'summary': [], 'role': [], 'alignment': []}
    features, sidebars, cur, where, hd, gold = [], [], None, 'summary', None, None
    in_quote = False
    i = 0
    while i < len(lines):
        line, heading = lines[i]
        i += 1
        if not heading:
            in_quote = False
        if heading:
            # A pull quote: heading lines from “ to its closing ” or its —attribution.
            if line.startswith('“') or in_quote:
                in_quote = not (line.rstrip().endswith('”') or line.startswith('—'))
                continue
            if line.startswith('—') or (cfg['id'], line) in SKIP_HEADINGS:
                continue
            m = re.match(r'Table 2-\d+: The .+ \(Hit Die: (d\d+)\)', line)
            if m:
                hd = m.group(1)
                continue
            if line.startswith('Table '):
                continue
            # A heading split over two lines ("Weapon and Armor" / "Proficiency"; "Creating a" / "Monster Hunter").
            if i < len(lines) and lines[i][1] and not re.search(r'\((?:Ex|Su|Sp)\)$', line) \
                    and not lines[i][0].startswith(('“', '—', 'Table ')) and norm_name(line) not in feature_names \
                    and line not in cfg.get('sidebars', []):
                line = f'{line} {lines[i][0]}'
                i += 1
            line = HEADING_FIXES.get((cfg['id'], line), line)
            name = norm_name(line)
            if name.startswith('creating a'):
                where = 'role'
            elif name in ('abilities', 'races'):
                where = None
            elif name == 'alignment':
                where = 'alignment'
            elif name == 'class features':
                where = 'features'
            elif where == 'features' or where == 'sidebar':
                if line in cfg.get('sidebars', []):
                    cur = {'name': line, 'body': []}
                    sidebars.append(cur)
                    where = 'sidebar'
                elif name in feature_names or any(name.startswith(s) or s.startswith(name) for s in specials if len(s) > 4):
                    cur = {'name': re.sub(r'Weapon (?:and|&) Armor Proficiency', 'Weapon and Armor Proficiency', line), 'body': []}
                    features.append(cur)
                    where = 'features'
                else:
                    # Part of the feature before it: "Aberration Hunter", "Arcane Training".
                    target = features[-1] if where == 'features' or not features else features[-1]
                    target['body'].append(f'\n\n{line}: ')
                    cur, where = target, 'features'
            continue
        if where == 'summary':
            parts['summary'].append(line)
        elif where == 'role':
            parts['role'].append(line)
        elif where == 'alignment':
            m = re.match(r'Starting Gold: (\d+d\d+)\s*[×´x]\s*(\d+)(?: gp)? \((\d+) gp\)', line)
            if m:
                gold = {'dice': f'{m.group(1)} x {m.group(2)} gp', 'average_gp': int(m.group(3))}
            elif not line.startswith('Starting Age'):
                parts['alignment'].append(line)
        elif where in ('features', 'sidebar') and cur is not None:
            # Back from a sidebar: a line in mid-sentence carries on the feature before it.
            if where == 'sidebar' and line[:1].islower() and cur['body'] and re.search(r'[.!?:]$', cur['body'][-1]) and features:
                cur, where = features[-1], 'features'
            if line.startswith('All of the following are class features'):
                continue
            cur['body'].append(line)

    def text_of(body):
        paras, para = [], []
        for p in body:
            if p.startswith('\n\n'):
                if para:
                    paras.append(join(para))
                para = [p[2:].rstrip()]
            else:
                para.append(p)
        if para:
            paras.append(join(para))
        return unjam('\n\n'.join(x for x in paras if x).replace(': \n', ': ').replace(':  ', ': '), words)

    def level_of(name):
        n = norm_name(name)
        for row in prog:
            if any(norm_special(s) == n for s in row['special']):
                return row['level']
        for row in prog:
            if any(norm_special(s) == n or norm_special(s).startswith(n) or n.startswith(norm_special(s)) for s in row['special']):
                return row['level']
        return 1 if n in {norm_name(e) for e in cfg['extra']} else None

    feats_out = []
    for f in features:
        t = text_of(f['body'])
        for a, b in TEXT_MOVES.get((cfg['id'], f['name']), []):
            t = t.replace(a, b)
        lv = level_of(f['name'])
        if lv is None:
            m = re.search(r'(?:At|Starting at|Beginning at|Upon attaining) (\d+)(?:st|nd|rd|th) level', t)
            lv = int(m.group(1)) if m else None
        # A feature whose table entry was renamed (Sea Legs -> Sea Legs (Freeport)) takes that name, so the two pair up.
        fname = next((SPECIAL_FIXES[k] for k in SPECIAL_FIXES if norm_name(f['name']) == k.lower()), f['name']).replace('’', "'")
        feats_out.append({'name': fname, **({'level': lv} if lv and 'Proficiency' not in f['name'] else {}), 'text': t})
    name = cfg['name'] + (' (Freeport)' if cfg['name'].lower() in paizo_names else '')
    rec = {
        'id': cfg['id'], 'name': name, 'source': BOOK, 'category': 'third-party',
        'summary': unjam(opening(parts['summary'], 99), words), 'hit_die': hd,
        'alignment': unjam(join(parts['alignment']), words), 'role': unjam(join(parts['role']), words),
        'class_skills': cskills, **({'class_skills_note': ' '.join(skill_notes)} if skill_notes else {}),
        'skill_ranks_per_level': ranks, 'starting_wealth': gold, 'progression': prog, 'features': feats_out,
        **({'additional_rules': [{'name': s['name'], 'text': moved(cfg['id'], s['name'], text_of(s['body']))} for s in sidebars]} if sidebars else {}),
        'origin': ORIGIN, 'third_party': BOOK_ID}
    bonus = bonus_feat_lists(feats_out)
    if bonus:
        rec['bonus_feats'] = bonus
    assert hd and gold, (cfg['id'], hd, gold)
    return rec


def moved(cid, name, text):
    for a, b in TEXT_MOVES.get((cid, name), []):
        text = text.replace(a, b)
    return text


def bonus_feat_lists(features):
    """A class's bonus feat choices by class level, from its Bonus Feat feature: { levels: { "1": [names] }, waive: bool,
    combat_from: level (any combat feat from then on) }."""
    f = next((x for x in features if norm_name(x['name']) in ('bonus feat', 'bonus feats')), None)
    if not f:
        return None
    t = f['text']
    levels, combat_from = {}, None
    # The corsair: "1st-Level Bonus Feat: Acrobatic, Agile Maneuvers, or Athletic." ... "20th-Level Bonus Feat: Any fighter bonus feat."
    for m in re.finditer(r'(\d+)(?:st|nd|rd|th)-Level Bonus Feat: ([^.]+)\.', t):
        if re.match(r'Any fighter bonus feat', m.group(2)):
            combat_from = int(m.group(1))
        else:
            levels[m.group(1)] = [x.strip() for x in re.split(r',\s*(?:or\s+)?|\s+or\s+', m.group(2)) if x.strip()]
    # The survivor: "At 4th level, he may select either Blind-Fight or Combat Reflexes as a bonus feat."
    for m in re.finditer(r'(?:A|a)t (\d+)(?:st|nd|rd|th) level, (?:the survivor|he) may select either (.+?) as a bonus feat', t):
        names = re.sub(r'\s*\(see [^)]*\)', '', m.group(2))
        levels[m.group(1)] = [x.strip() for x in re.split(r',\s*(?:or\s+)?|\s+or\s+', names) if x.strip()]
    return {'levels': levels, 'waive': bool(re.search(r'need not (?:have|meet) any of the prerequisites', t)),
            **({'combat_from': combat_from} if combat_from else {})}


def build_classes(paizo_classes, skills):
    r = pypdf.PdfReader(PDF)
    words = set()
    for i in range(8, 30):
        words |= set(re.findall(r"\b[a-z’']{2,}\b", mend(r.pages[i].extract_text() or '')))
    paizo_names = {c['name'].lower() for c in paizo_classes}
    return [build_class(cfg, paizo_names, skills, words) for cfg in CLASSES]


# ---- Races (Chapter One: the azhar and crag gnomes; Chapter Eight: serpent people as characters).
# Each race's traits as the book names them, in order (a trait's text runs to the next name at the start of a line).
AZHAR_TRAITS = ['+2 Dexterity, +2 Charisma, –2 Wisdom', 'Medium', 'Normal Speed', 'Fire Affinity', 'Darkvision',
                'Might of the Efreet', 'Gifted Sailors', 'Vulnerability to Cold', 'Native Outsider', 'Languages']
SERPENT_TRAITS = ['–2 Constitution, +2 Intelligence, +2 Charisma', 'Change Shape', 'Darkvision', 'Skilled',
                  'Improved Initiative', 'Armor', 'Languages']
# Facts the trait lists leave out. The azhar's languages trait misprints its own tongue "Ahharan" (Azharan in the
# language table and the rest of the chapter). Serpent people as characters give no size, speed or type: those are the
# book's serpent person stat blocks' (Medium monstrous humanoid (reptilian, shapechanger), Spd 20 ft., swim 20 ft.).
TEXT_FIXES = {'Ahharan': 'Azharan', 'Aserpent': 'A serpent', 'Crags gnomes': 'Crag gnomes'}
SERPENT_STATS = {'size': 'Medium', 'base_speed': 20, 'type': 'monstrous humanoid', 'subtypes': ['reptilian', 'shapechanger'],
                 'speed_text': 'Serpent people have a base speed of 20 feet and a swim speed of 20 feet (the book’s serpent '
                               'person stat blocks; their racial traits don’t say).'}
ABILITIES = {'strength': 'str', 'dexterity': 'dex', 'constitution': 'con', 'intelligence': 'int', 'wisdom': 'wis', 'charisma': 'cha'}


def fix(text):
    for a, b in TEXT_FIXES.items():
        text = text.replace(a, b)
    return text


def section(first, last, start, stop):
    """The body lines between heading `start` and heading `stop` (headings by text, in reading order), pages first..last."""
    r = pypdf.PdfReader(PDF)
    out, on = [], False
    for i in range(first - 1, last):
        for raw, heading in page_lines(r.pages[i]):
            line = fix(re.sub(r'\s{2,}', ' ', mend(raw)).strip())
            if heading and line.startswith(stop) and on:
                return out
            if heading and line.startswith(start):
                on = True
                continue
            # (Headings inside it, a pull quote or a sidebar's title, are left out.)
            if on and line and not heading:
                out.append(line)
    return out


def opening(lines, at_least=4):
    """The first lines of a section, to the end of a sentence once there are `at_least` of them."""
    out = []
    for line in lines:
        out.append(line)
        if len(out) >= at_least and line.endswith('.'):
            break
    return join(out)


def split_traits(lines, names):
    """Trait name -> text, each trait starting at a line that begins with its name (and a colon, a full stop or nothing)."""
    out, cur = {}, None
    for line in lines:
        hit = next((n for n in names if n not in out and line.startswith(n)), None)
        if hit:
            cur = hit
            out[cur] = [line[len(hit):].lstrip(':. ').strip()]
        elif cur:
            out[cur].append(line)
    return {n: join(p) for n, p in out.items()}


def ability_mods(name):
    return {ABILITIES[w.lower()]: int(v.replace('–', '-')) for v, w in re.findall(r'([+–-]\d+)\s+(\w+)', name)}


def languages(text):
    m = re.search(r'begin play speaking (.+?)\.\s*(.*)', text)
    start = [x.strip() for x in re.split(r',\s*(?:and\s+)?|\s+and\s+', m.group(1))]
    bonus = re.search(r'following:\s*(.+?)\.$', m.group(2))
    bonus = [x.strip() for x in re.split(r',\s*(?:and\s+)?|\s+and\s+', bonus.group(1))] if bonus else (
        ['Any (other than secret languages)'] if re.search(r'learn any other language', m.group(2)) else [])
    return {'starting': start, 'bonus': bonus}


def trait_list(texts, kinds):
    return [{'name': n, 'text': t, **({'kind': kinds[n]} if n in kinds else {})} for n, t in texts.items()]


def build_races(paizo_races):
    races = []
    # Azhar: a full race (Chapter One).
    intro = section(7, 7, 'Azhar', 'Azhari Racial Traits')
    traits = split_traits(section(7, 7, 'Azhari Racial Traits', 'Azhari Characters'), AZHAR_TRAITS)
    first = AZHAR_TRAITS[0]
    races.append({
        'id': 'fp-azhar', 'name': 'Azhar', 'plural': 'Azhar', 'source': BOOK, 'category': 'third-party',
        'summary': join(intro), 'size': 'Medium', 'base_speed': 30, 'type': 'outsider', 'subtypes': ['native'],
        'senses': ['darkvision 60 ft.'], 'languages': languages(traits['Languages']),
        'ability_modifiers': ability_mods(first),
        'traits': trait_list(traits, {first: 'ability_scores', 'Medium': 'size', 'Normal Speed': 'speed',
                                      'Native Outsider': 'type', 'Languages': 'languages'}),
        'alternate_traits': [], 'favored_class_options': [], 'origin': ORIGIN, 'third_party': BOOK_ID})
    # Serpent people (Chapter Eight, "Serpent People as Characters").
    sp = section(148, 148, 'Serpent People as Characters', 'Degenerate')
    sp = [x for x in sp if not x.startswith('Serpent people possess the following')]
    traits = split_traits(sp, SERPENT_TRAITS)
    first = SERPENT_TRAITS[0]
    races.append({
        'id': 'fp-serpent-people', 'name': 'Serpent People', 'plural': 'Serpent People', 'source': BOOK,
        'category': 'third-party', 'summary': opening(section(147, 147, 'Society and Culture', 'Treasure')),
        'size': SERPENT_STATS['size'], 'base_speed': SERPENT_STATS['base_speed'], 'type': SERPENT_STATS['type'],
        'subtypes': SERPENT_STATS['subtypes'], 'senses': ['darkvision 60 ft.'], 'languages': languages(traits['Languages']),
        'ability_modifiers': ability_mods(first),
        'traits': [{'name': first, 'text': first, 'kind': 'ability_scores'},
                   {'name': 'Speed', 'text': SERPENT_STATS['speed_text'], 'kind': 'speed'}]
                  + trait_list({n: t for n, t in traits.items() if n != first}, {'Languages': 'languages'}),
        'alternate_traits': [], 'favored_class_options': [], 'origin': ORIGIN, 'third_party': BOOK_ID})
    # Crag gnome: a gnome with the book's changes ("in addition to normal gnome traits, except where noted").
    gnome = next(r for r in paizo_races if r['id'] == 'gnome')
    lines = section(6, 6, 'Crag Gnome Racial Traits', 'Goblins')
    bullets, cur = [], None
    for line in lines:
        if line.startswith('•'):
            cur = [line[1:].strip()]
            bullets.append(cur)
        elif cur:
            cur.append(line)
    crag = {}
    for b in bullets:
        name, text = join(b).split(':', 1)
        crag[name.strip()] = text.strip()
    intro = section(6, 6, 'Crag Gnomes', 'Crag Gnome Racial Traits')
    new = [{'name': 'Darkvision', 'text': crag['Darkvision']},
           {'name': 'Crag Gnome Magic', 'text': crag['Crag Gnome Magic']},
           {'name': 'Hatred', 'text': crag['Hatred']},
           {'name': 'Languages', 'text': crag['Languages'], 'kind': 'languages'}]
    replaced = {'Low-Light Vision', 'Hatred', 'Languages'}
    traits = [t for t in gnome['traits'] if t['name'] not in replaced]
    at = next(i for i, t in enumerate(traits) if t['name'] == 'Gnome Magic')
    traits[at + 1:at + 1] = [new[1]]
    traits.insert(next(i for i, t in enumerate(traits) if t.get('kind') == 'speed') + 1, new[0])
    traits.insert(next(i for i, t in enumerate(traits) if t['name'] == 'Defensive Training') + 1, new[2])
    traits.append(new[3])
    races.append({
        **{k: v for k, v in gnome.items() if k not in ('also_in', 'aon_sources', 'd20_sources', 'description', 'incomplete')},
        'id': 'fp-crag-gnome', 'name': 'Crag Gnome', 'plural': 'Crag Gnomes', 'source': BOOK, 'category': 'third-party',
        'summary': opening(intro), 'senses': ['darkvision 60 ft.'], 'languages': languages(crag['Languages']),
        'traits': traits,
        # Gnome alternate traits that replace what crag gnomes already changed (low-light vision, gnome magic's
        # illusion DCs, hatred) don't fit; the rest stay.
        'alternate_traits': [a for a in gnome.get('alternate_traits', [])
                             if not re.search(r'replaces?[^.]*\b(low-light vision|gnome magic|hatred)\b', a['text'], re.I)],
        'origin': ORIGIN, 'third_party': BOOK_ID})
    return races


def build_heights_ages(paizo_heights, paizo_ages):
    """Height and weight rows (data/heights.json's shape) and starting age rows (ages.json's races) for the races: the
    azhar's own height table ("Height Modifier × (2d4) lb.": a weight multiplier of dice) and the half-elf's ages, as the
    book says; a crag gnome, the gnome's."""
    heights, ages = [], []
    for line in section(8, 8, 'Height and Weight', 'Roleplaying an Azhari'):
        m = re.match(r'(Male|Female) (\d+) ft\. (\d+) in\. \+(\d+d\d+) (\d+) lb\. Height Modifier × \((\d+d\d+)\) lb\.', line)
        if m:
            heights.append({'race': 'fp-azhar', 'gender': m.group(1).lower(), 'base_height': int(m.group(2)) * 12 + int(m.group(3)),
                            'base_weight': int(m.group(5)), 'dice': m.group(4), 'weight_multiplier': m.group(6), 'source': BOOK,
                            'third_party': BOOK_ID})
    assert len(heights) == 2, heights
    as_race = re.search(r'Starting Age and Aging Effects: As ([\w-]+)', ' '.join(section(8, 8, 'Azhari Physical Characteristics', 'Height and Weight'))).group(1)
    ages.append({**next(r for r in paizo_ages['races'] if r['race'] == as_race), 'race': 'fp-azhar', 'source': BOOK, 'third_party': BOOK_ID})
    heights += [{**r, 'race': 'fp-crag-gnome', 'third_party': BOOK_ID} for r in paizo_heights if r['race'] == 'gnome']
    ages.append({**next(r for r in paizo_ages['races'] if r['race'] == 'gnome'), 'race': 'fp-crag-gnome', 'third_party': BOOK_ID})
    return heights, ages


if __name__ == '__main__':
    main()
