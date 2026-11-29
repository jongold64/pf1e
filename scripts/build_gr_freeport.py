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
        if text.endswith('-') and p[:1].islower():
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
    book = {'id': BOOK_ID, 'name': 'Freeport Companion', 'publisher': ORIGIN,
            'author': 'Robert J. Schwalb, Adam Daigle, Brandon Hodge, John E. Ling, Jr., Greg A. Vaughan',
            'sources': [BOOK], 'notices': NOTICES,
            'note': 'Freeport Companion (Pathfinder RPG Edition): its feats, background feats included, join the feat list.'}
    save_third_party(out_path, book, feats=sorted(feats, key=lambda r: r['name']))
    print(f'{len(feats)} Freeport feats')


if __name__ == '__main__':
    main()
