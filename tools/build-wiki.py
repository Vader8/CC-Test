#!/usr/bin/env python3
"""
Генерує js/wiki-data.js для сторінки wiki.html з експорту Discord-каналів SLPK Wiki.

    python3 tools/build-wiki.py [шлях/до/slpk_export.json]

Типово читає tools/data/slpk_export.json. Беруться канали:
  👤・wiki-гравці              — картки гравців з історією виступів (головне джерело)
  👥・wiki-команди-актуальні   — актуальні склади команд (посилання на картки гравців)
Канал 📊・slpk-wiki — старіша (травнева) версія карток команд, її дані вже є в картках гравців.

Discord ID у вихідний файл не потрапляють: лише ніки, платформи й посилання на RL Tracker.
"""
import json
import re
import sys
import unicodedata
from collections import defaultdict, OrderedDict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'tools' / 'data' / 'slpk_export.json'
OUT = ROOT / 'js' / 'wiki-data.js'

# Змагання в хронологічному порядку. note — короткий опис формату, зібраний з самих карток.
EVENTS = OrderedDict([
    ('s1', dict(name='SLPK S1', short='S1', format='1×1', match=r'SLPK S1\b',
                note='Перший сезон — дуелі один на один. Кожен зіграв по 18 матчів.')),
    ('s2', dict(name='SLPK S2', short='S2', format='2×2', match=r'SLPK S2\b',
                note='Перехід на 2×2: основний раунд, після нього плей-оф.')),
    ('s3', dict(name='SLPK S3', short='S3', format='2×2', match=r'SLPK S3\b',
                note='Груповий етап у чотирьох групах (А–Г), далі плей-оф з чвертьфіналів.')),
    ('s4', dict(name='SLPK S4', short='S4', format='2×2', match=r'SLPK S4\b',
                note='Групи А–Г і плей-оф з верхньою та нижньою сіткою аж до гранд-фіналу.')),
    ('llc', dict(name='Low League Cup', short='LLC', format='2×2', match=r'Low League Cup',
                 note='Спін-оф для команд, що вилетіли з S4.')),
    ('cup26', dict(name='SLPK × NCKS Spring Cup 2026', short='Spring Cup', format='2×2', match=r'Spring Cup 2026',
                   note='Весняний кубок разом з NCKS: олімпійська система від 1/8 фіналу.')),
    ('s5', dict(name='SLPK S5', short='S5', format='2×2', match=r'SLPK S5\b',
                note='24 команди, матчі з двох таймів, трансферні вікна посеред сезону.')),
])

# Призери, яких немає серед карток гравців, але вони названі в інших картках.
# S2: d3igari «посіли 4 місце, програвши команді Dragons матч за 3 місце» (канал slpk-wiki, картка NCKS PB).
EXTRA_PODIUM = {'s2': [(3, 'Dragons')]}

MEDAL = {'🥇': 1, '🥈': 2, '🥉': 3, ':first_place:': 1, ':second_place:': 2, ':third_place:': 3}
PLATFORM = {'steam': 'Steam', 'sream': 'Steam', 'epicgames': 'Epic Games', 'epic': 'Epic Games', 'ps': 'PlayStation', 'psn': 'PlayStation'}


def slug(s):
    s = unicodedata.normalize('NFKD', s)
    s = re.sub(r'[^\w]+', '-', s.lower(), flags=re.U).strip('-')
    return s or 'x'


def place_of(text):
    """Місце команди/гравця у змаганні: 1..N або None."""
    # Лише підсумкове місце «…місце у змаганні», а не місце в групі чи основному раунді
    m = re.search(r'(?:посіла|посіли|Посів|Посіла|посів)\s+(🥇|🥈|🥉|:\w+_place:|\d+)\s*місце\s+у\s+змаганні', text)
    if not m:
        return None
    v = m.group(1)
    return MEDAL.get(v) or int(v)


def team_of(text):
    for pat in (r'(?:за команду|команди|команд)\s+(.+?)(?:\s+\(|\s+разом з|\s+з\s|\.\s|\.$|,)',):
        m = re.search(pat, text)
        if m:
            return m.group(1).strip()
    return None


def clean(text):
    text = text.strip()
    text = re.sub(r'^-\s*', '', text)
    for k, v in MEDAL.items():
        text = text.replace(k, ['', '1', '2', '3'][v])
    text = re.sub(r'(\d) місце', r'\1 місце', text)
    return re.sub(r'\s+', ' ', text)


def num(pat, text):
    m = re.search(pat, text)
    return int(m.group(1)) if m else None


def main():
    data = json.loads(SRC.read_text(encoding='utf-8'))
    ch = {c['name'].split('・')[-1]: c for c in data['channels']}

    # ---------- Гравці ----------
    players, by_msg, by_discord = [], {}, {}
    used = set()
    for msg in ch['wiki-гравці']['messages']:
        e = msg['embeds'][0]
        desc = e.get('description', '')
        nick = e['author']['name'].strip()
        did = re.search(r'<@(\d+)>', desc)
        plat = re.search(r'Нікнейм:\s*(\w+)\s*-', desc)
        tracker = re.search(r'(https://rocketleague\.tracker\.network/\S+)', desc)
        pid = slug(nick)
        while pid in used:
            pid += '-2'
        used.add(pid)

        history = []
        for f in e.get('fields', []):
            raw = f['value']
            if not raw.strip():
                continue
            ev = next((k for k, v in EVENTS.items() if re.search(v['match'], raw)), None)
            text = clean(raw)
            entry = {'event': ev, 'text': text}
            p = place_of(raw)
            if p:
                entry['place'] = p
            t = team_of(raw)
            if t and ev != 's1':
                entry['team'] = t
            if re.search(r'Власник', raw):
                entry['role'] = 'owner'
            elif re.search(r'Капітан', raw):
                entry['role'] = 'captain'
            elif re.search(r'запасн|резерв', raw):
                entry['role'] = 'sub'
            if ev == 's5':
                entry['matches'] = num(r'(?:Зіграв|Зіграла)\s+(\d+)\s+матч', raw)
                entry['goals'] = num(r'(?:забив|забила)\s+(\d+)\s+гол', raw)
                tops = {}
                for kind, key in (('бомбардир', 'goals'), ('асистент', 'assists'), ('голкіпер', 'saves')):
                    m = re.search(kind + r'\s*\((\d+)\s*місце,\s*(\d+)', raw)
                    if m:
                        tops[key] = [int(m.group(1)), int(m.group(2))]
                if tops:
                    entry['top'] = tops
            history.append(entry)

        player = {'id': pid, 'nick': nick, 'platform': PLATFORM.get(plat.group(1).lower(), plat.group(1)) if plat else None,
                  'tracker': tracker.group(1) if tracker else None, 'history': history}
        if any(h.get('event') == 's5' and h.get('team') for h in history):
            player['team'] = next(h['team'] for h in history if h.get('event') == 's5' and h.get('team'))
        players.append(player)
        by_msg[str(msg['id'])] = player
        if did:
            by_discord[did.group(1)] = player

    # «Власник команд A (…) і B» — гравець виступав за другу команду (B)
    for p in players:
        for h in p['history']:
            m = re.search(r'Власник команд .+? \(.+?\) і ([^,.]+)', h['text'])
            if h['event'] == 's5' and m:
                h['team'] = m.group(1).strip()
                p['team'] = h['team']

    # ---------- Підсумки S5 ----------
    s5 = {}
    for p in players:
        for h in p['history']:
            if h['event'] == 's5' and h.get('team') and h.get('place'):
                row = s5.setdefault(h['team'], {'team': h['team'], 'place': h['place'], 'players': []})
                row['players'].append(p['id'])
                if 'дискваліф' in h['text']:
                    m = re.search(r'знялася після (\d+) туру', h['text'])
                    row['note'] = f'знялася після {m.group(1)} туру, дискваліфікація' if m else 'дискваліфікація'
                if 'без жодної поразки' in h['text'] and h['place'] == 1:
                    row['note'] = 'без жодної поразки'

    leaders = defaultdict(list)
    for p in players:
        for h in p['history']:
            for key, (rank, value) in (h.get('top') or {}).items():
                leaders[key].append({'rank': rank, 'player': p['id'], 'value': value, 'team': p.get('team')})
    for key in leaders:
        leaders[key].sort(key=lambda r: r['rank'])

    # ---------- Подіуми всіх змагань ----------
    podium = defaultdict(dict)
    for p in players:
        for h in p['history']:
            pl = h.get('place')
            if not h['event'] or not pl or pl > 3:
                continue
            key = h.get('team') or p['nick']
            slot = podium[h['event']].setdefault(pl, {})
            slot.setdefault(key, set()).add(p['id'])
    events = []
    for k, v in EVENTS.items():
        pod = []
        for pl in sorted(podium[k]):
            for team, ids in podium[k][pl].items():
                pod.append({'place': pl, 'team': None if k == 's1' else team, 'players': sorted(ids)})
        for pl, team in EXTRA_PODIUM.get(k, []):
            if not any(x['place'] == pl for x in pod):
                pod.append({'place': pl, 'team': team, 'players': []})
        pod.sort(key=lambda x: x['place'])
        count = sum(1 for p in players if any(h['event'] == k for h in p['history']))
        events.append({'id': k, 'name': v['name'], 'short': v['short'], 'format': v['format'], 'note': v['note'],
                       'podium': pod, 'wikiPlayers': count})

    # ---------- Актуальні команди ----------
    teams = []
    for msg in ch['wiki-команди-актуальні']['messages']:
        e = msg['embeds'][0]
        m = re.match(r'(.+?)\s*\((.+)\)\s*$', e['author']['name'])
        name, tag = (m.group(1).strip(), m.group(2).strip()) if m else (e['author']['name'].strip(), None)
        owner = re.search(r'<@(\d+)>', e.get('description', '') or e.get('title', ''))
        owner_p = by_discord.get(owner.group(1)) if owner else None
        roster = []
        for f in e.get('fields', []):
            mid = f['value'].rsplit('/', 1)[-1].strip()
            p = by_msg.get(mid)
            if not p:
                continue
            roster.append({'player': p['id'], 'captain': 'Капітан' in f['name']})
        row = s5.get(name)
        teams.append({'name': name, 'tag': tag, 'owner': owner_p['id'] if owner_p else None,
                      's5': row['place'] if row else None, 'roster': roster})

    standings = sorted(s5.values(), key=lambda r: r['place'])
    tag_of = {t['name']: t['tag'] for t in teams}
    for r in standings:
        r['tag'] = tag_of.get(r['team'])

    out = {
        'source': 'Discord, канали SLPK Wiki',
        'updated': max(m['created_at'][:10] for m in ch['wiki-гравці']['messages']),
        'events': events,
        'standings': standings,
        'leaders': leaders,
        'teams': teams,
        'players': sorted(players, key=lambda p: p['nick'].lower()),
    }
    js = ('/* Згенеровано tools/build-wiki.py з експорту Discord. Не редагуй вручну — онови експорт і перезапусти скрипт. */\n'
          'window.SLPK_WIKI = ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n')
    OUT.write_text(js, encoding='utf-8')
    print(f'{OUT.relative_to(ROOT)}: {len(players)} гравців, {len(teams)} команд, {len(standings)} рядків S5, '
          f'лідери: ' + ', '.join(f'{k} {len(v)}' for k, v in leaders.items()))
    for ev in events:
        print(' ', ev['short'].ljust(10), ev['wikiPlayers'], 'гравців;', '; '.join(
            f"{p['place']}: {p['team'] or ', '.join(p['players'])}" for p in ev['podium']))


if __name__ == '__main__':
    main()
