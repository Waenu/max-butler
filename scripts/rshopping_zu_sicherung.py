#!/usr/bin/env python3
"""
Wandelt eine oder mehrere rShopping-Sicherungen (Dateien .rShopping, SQLite-Datenbanken) in
eine einzige Sicherungsdatei von Max Butler um. Die Datei lässt sich in Max Butler unter
Einstellungen > «Sicherung einspielen» laden (das ersetzt alle Daten in der App).

Die rShopping-Dateien werden nur gelesen. Die erzeugte Datei enthält persönliche Daten und
gehört nicht ins Repository.

Aufruf:
    python3 -I scripts/rshopping_zu_sicherung.py --ausgabe ausgabe.json --name Vorname \\
        EINKAUFEN.rShopping REISEN.rShopping TO_DO.rShopping

Welche Rubrik eine Datei bekommt, richtet sich nach dem Listennamen in rShopping (DBName):
  enthält «REIS»  -> Reisen        «TO DO» -> ToDo        sonst -> Shoppen

Zuordnung (Kurzfassung):
  Läden        -> Listen der jeweiligen Rubrik (Reihenfolge wie in rShopping)
  Kategorien   -> Startkategorien von Max Butler nach der Nummer vor dem Namen (01 bis 24);
                  andere Kategorien werden unter «Reise & Freizeit» neu angelegt
  Artikel      -> ein Artikel pro Name, auch wenn er in mehreren Dateien vorkommt (Status je Rubrik)
  Priorität    -> höchste Priorität eines Artikels über alle Läden (Option --prioritaet)
  Gruppen      -> werden nicht übernommen (Food, Non-Food, ToDo)
  Dubletten    -> gleich benannte Artikel werden zusammengeführt
"""
import argparse
import json
import re
import sqlite3
import sys
import unicodedata
import uuid
from datetime import datetime, timezone

LOKAL = 'lokal'

# Synchron halten mit src/lib/kategorien.ts (STANDARD_KATEGORIEN) und src/lib/einheiten.ts.
OBERKATEGORIEN = [
    ('Lebensmittel', [
        ('Backwaren, Teigwaren, Reis', '35'), ('Dosen, Tuben & Eingemachtes', '20'), ('Früchte & Gemüse', '130'),
        ('Milchprodukte, Käse & Fleisch', '205'), ('Salziges, Süsses, Gewürze', '320'),
        ('Getränke (auch alkoholische)', '265'), ('Tiefkühlprodukte', '185')]),
    ('Haushalt & Pflege', [
        ('Haushaltartikel & Papeterie', '175'), ('Kosmetik & Pflegeartikel', '340'), ('Möbel, Einrichtung & Kleider', '250')]),
    ('Garten & Baumarkt', [
        ('Autopflege, Farben & Chemie', '10'), ('Garten & Outdoor', '100'), ('Schrauben, Holz & Beschläge', '45'),
        ('Werkzeuge, Elektro & Unterhaltungselektronik', '215')]),
    ('Sonstiges', [('Ohne Kategorie', '200')]),
]
NUMMER_ZU_INDEX = {1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 11: 7, 12: 8, 13: 9, 21: 10, 22: 11, 23: 12, 24: 13}
OHNE_KATEGORIE_INDEX = 14
EXTRA_OBERKATEGORIE = 'Reise & Freizeit'
EXTRA_FARBEN = ['250', '215', '340', '100', '10', '175', '35', '130', '265', '45', '20', '320']

STANDARD_EINHEITEN = [
    ('g', 'gewicht', 1), ('kg', 'gewicht', 1000), ('ml', 'volumen', 1), ('cl', 'volumen', 10), ('dl', 'volumen', 100),
    ('l', 'volumen', 1000), ('cm', 'laenge', 0.01), ('m', 'laenge', 1), ('Stk', 'stueck', 1),
]
EINHEIT_ALIAS = {'stück': 'Stk', 'stk': 'Stk', 'kg': 'kg', 'gramm': 'g', 'g': 'g', 'meter': 'm', 'm': 'm', 'liter': 'l', 'l': 'l',
                 'ml': 'ml', 'dl': 'dl', 'cl': 'cl', 'cm': 'cm'}

RUBRIKEN = [
    ('Shoppen', 'Einkauf', 'Auswahl', 'Läden', '40', 'bag'),
    ('Reisen', 'Packen', 'Auswahl', 'Listen', '205', 'case'),
    ('ToDo', 'Offen', 'Erledigt', 'Listen', '150', 'todo'),
]


def jetzt():
    return datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.000Z')


def neue_id():
    return str(uuid.uuid4())


def basis(t):
    return {'id': neue_id(), 'erstelltAm': t, 'geaendertAm': t, 'geloeschtAm': None}


def such_schluessel(s):
    ohne = ''.join(c for c in unicodedata.normalize('NFD', s or '') if not unicodedata.category(c).startswith('M'))
    return re.sub(r'\s+', ' ', ohne.lower()).strip()


def normalisiere_name(s):
    s = re.sub(r'\s+', ' ', (s or '').strip())
    return s[:1].upper() + s[1:] if s else ''


def gross_am_anfang(w):
    """Alles klein, der erste Buchstabe gross («(ADELBODEN)» -> «(Adelboden)»)."""
    klein = w.lower()
    for i, c in enumerate(klein):
        if c.isalpha():
            return klein[:i] + c.upper() + klein[i + 1:]
    return w


def schoene_schreibweise(s):
    """Wörter in Grossbuchstaben (Länge über 3) werden normal geschrieben, kurze (FFS) bleiben."""
    def wort(w):
        buchstaben = [c for c in w if c.isalpha()]
        if not buchstaben or w != w.upper() or len(buchstaben) <= 3:
            return w
        teile = w.split('-')
        return '-'.join([gross_am_anfang(teile[0])] + [t.lower() for t in teile[1:]])
    return ' '.join(wort(w) for w in s.split(' '))


def zahl(text, standard=1.0):
    try:
        z = float(str(text).replace(',', '.'))
        return z if z > 0 else standard
    except (TypeError, ValueError):
        return standard


def rubrik_index(dbname):
    n = such_schluessel(dbname)
    if 'reis' in n:
        return 1
    if re.search(r'\bto ?do\b', n) or 'todo' in n:
        return 2
    return 0


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('eingaben', nargs='+', help='rShopping-Sicherungen (.rShopping)')
    ap.add_argument('--ausgabe', required=True, help='zu schreibende Sicherungsdatei (.json)')
    ap.add_argument('--name', default='Benutzer', help='Name, mit dem die App begrüsst')
    ap.add_argument('--prioritaet', choices=['max', 'keine'], default='max', help='Priorität übernehmen (höchste über alle Läden) oder weglassen')
    ap.add_argument('--ersetze', action='append', default=[], metavar='ALT=NEU', help='Listennamen korrigieren (Tippfehler), mehrfach möglich')
    a = ap.parse_args()
    ersetze = {such_schluessel(x.split('=', 1)[0]): x.split('=', 1)[1] for x in a.ersetze if '=' in x}

    t = jetzt()
    tab = {n: [] for n in ['benutzer', 'rubriken', 'oberkategorien', 'kategorien', 'listen', 'benutzerListen', 'einheiten', 'artikel',
                           'artikelRubriken', 'artikelListen', 'anforderungen', 'artikelReihenfolgen', 'verlauf', 'bestellungen',
                           'bestellPositionen', 'meta']}
    bericht = []

    rubrik_ids = []
    for pos, (name, b, v, ln, farbe, symbol) in enumerate(RUBRIKEN):
        r = {**basis(t), 'name': name, 'bezeichnungBenoetigt': b, 'bezeichnungVorhanden': v, 'bezeichnungListe': ln, 'farbe': farbe,
             'symbol': symbol, 'position': pos, 'besitzerId': LOKAL, 'freigegebenFuer': None}
        tab['rubriken'].append(r)
        rubrik_ids.append(r['id'])

    einheit_id = {}
    for name, art, faktor in STANDARD_EINHEITEN:
        e = {**basis(t), 'name': name, 'art': art, 'faktor': faktor}
        tab['einheiten'].append(e)
        einheit_id[name] = e['id']

    def einheit_fuer(text):
        text = (text or '').strip()
        if not text:
            return None
        ziel = EINHEIT_ALIAS.get(text.lower())
        if ziel:
            return einheit_id[ziel]
        name = normalisiere_name(text)
        if name not in einheit_id:
            e = {**basis(t), 'name': name, 'art': 'sonstige', 'faktor': 1}
            tab['einheiten'].append(e)
            einheit_id[name] = e['id']
            bericht.append(f'Eigene Einheit angelegt: {name}')
        return einheit_id[name]

    kat_ids = []
    ober_positionen = 0
    kat_positionen = 0
    for ober_name, kats in OBERKATEGORIEN:
        o = {**basis(t), 'name': ober_name, 'position': ober_positionen}
        ober_positionen += 1
        tab['oberkategorien'].append(o)
        for kname, farbe in kats:
            k = {**basis(t), 'farbe': farbe, 'oberkategorieId': o['id'], 'name': kname, 'position': kat_positionen}
            kat_positionen += 1
            tab['kategorien'].append(k)
            kat_ids.append(k['id'])
    ohne_id = kat_ids[OHNE_KATEGORIE_INDEX]
    namen_zu_kat = {such_schluessel(k['name']): k['id'] for k in tab['kategorien']}
    extra_ober = {}
    neue_kategorien = []

    def kategorie_fuer(text):
        text = (text or '').strip()
        if not text:
            return ohne_id
        m = re.match(r'(\d+)\s', text)
        if m and int(m.group(1)) in NUMMER_ZU_INDEX:
            return kat_ids[NUMMER_ZU_INDEX[int(m.group(1))]]
        name = normalisiere_name(schoene_schreibweise(re.sub(r'^\d+\s+', '', text)))
        schluessel = such_schluessel(name)
        if schluessel in namen_zu_kat:
            return namen_zu_kat[schluessel]
        nonlocal_state = extra_ober
        if 'id' not in nonlocal_state:
            o = {**basis(t), 'name': EXTRA_OBERKATEGORIE, 'position': ober_positionen}
            tab['oberkategorien'].append(o)
            nonlocal_state['id'] = o['id']
        farbe = EXTRA_FARBEN[len(neue_kategorien) % len(EXTRA_FARBEN)]
        k = {**basis(t), 'farbe': farbe, 'oberkategorieId': nonlocal_state['id'], 'name': name, 'position': kat_positionen + len(neue_kategorien)}
        tab['kategorien'].append(k)
        namen_zu_kat[schluessel] = k['id']
        neue_kategorien.append(name)
        return k['id']

    # Dateien einlesen, Shoppen zuerst (dessen Kategorien gewinnen bei Überschneidungen)
    dateien = []
    for pfad in a.eingaben:
        db = sqlite3.connect('file:' + pfad + '?mode=ro', uri=True)
        z = db.execute("select _rs_value from _rSettings where _rs_name='DBName'").fetchall()
        dbname = z[0][0] if z else pfad
        dateien.append((rubrik_index(dbname), dbname, db))
    dateien.sort(key=lambda d: d[0])

    artikel = {}
    uebersprungen = []
    zusammengefuehrt = []
    kategorie_konflikte = []
    zaehler_listen = {0: 0, 1: 0, 2: 0}

    for ridx, dbname, db in dateien:
        rid = rubrik_ids[ridx]
        q = lambda sql, *p: db.execute(sql, p).fetchall()
        bericht.append(f'Datei «{dbname}» -> Rubrik {RUBRIKEN[ridx][0]}')
        liste_id = {}
        for sid, sname in q('select store_id, store_name from Store order by display_order, store_id'):
            name = normalisiere_name(schoene_schreibweise(sname or ''))
            name = ersetze.get(such_schluessel(name), name)
            l = {**basis(t), 'rubrikId': rid, 'name': name, 'onlineHaendler': name.lower().startswith('online'),
                 'bestandFuehren': False, 'bestandQuelleListeId': None}
            tab['listen'].append(l)
            tab['benutzerListen'].append({**basis(t), 'benutzerId': LOKAL, 'listeId': l['id'], 'gepinnt': False, 'position': zaehler_listen[ridx]})
            zaehler_listen[ridx] += 1
            liste_id[sid] = l['id']

        zuordnungen = {}
        for item_id, store_id, preis, gang, prio in q('select item_id, store_id, per_store_price, per_store_aisle, per_store_priority from Per_Store'):
            zuordnungen.setdefault(item_id, []).append((store_id, preis, gang, prio or 0))

        for item_id, name, state, info_id, codes, menge, einheit, gruppe in q(
                'select item_id, item_name, item_state, info_id, item_codes, item_quantity2, item_units, item_group from Item order by item_id'):
            sauber = normalisiere_name(name or '')
            if not sauber or sauber.lower().startswith('(unbenannt'):
                uebersprungen.append(f'{RUBRIKEN[ridx][0]}: Artikel Nr. {item_id} ohne Namen')
                continue
            if sauber == sauber.upper() and sum(c.isalpha() for c in sauber) > 3:
                sauber = normalisiere_name(schoene_schreibweise(sauber))
            notiz = None
            if info_id and info_id > 0:
                z = q('select info_text from Info where info_id=?', info_id)
                if z and (z[0][0] or '').strip():
                    notiz = z[0][0].strip()
            einheit_text = (einheit or '').strip()
            if re.search(r'\d', einheit_text):
                notiz = (notiz + '\n' if notiz else '') + 'Grösse: ' + einheit_text
                einheit_text = ''
            kid = kategorie_fuer(gruppe)
            laeden = {}
            for s, p, g, _ in zuordnungen.get(item_id, []):
                if s in liste_id:
                    alt = laeden.get(liste_id[s], (0.0, ''))
                    laeden[liste_id[s]] = (max(alt[0], zahl(p, 0.0)), alt[1] or (g or '').strip())
            prio = max([z[3] for z in zuordnungen.get(item_id, [])] or [0]) if a.prioritaet == 'max' else 0
            codeliste = [c for c in re.split(r'[\s,;]+', codes or '') if c]
            schluessel = such_schluessel(sauber)
            ar = artikel.setdefault(schluessel, {'name': sauber, 'kat': kid, 'prio': 0, 'notizen': [], 'codes': set(), 'einheit': None, 'rubriken': {}, 'quellen': 0})
            ar['quellen'] += 1
            if ar['kat'] == ohne_id and kid != ohne_id:
                ar['kat'] = kid
            elif kid not in (ar['kat'], ohne_id):
                kategorie_konflikte.append(sauber)
            ar['prio'] = max(ar['prio'], prio)
            if notiz and notiz not in ar['notizen']:
                ar['notizen'].append(notiz)
            ar['codes'].update(codeliste)
            ar['einheit'] = ar['einheit'] or einheit_fuer(einheit_text)
            rz = ar['rubriken'].setdefault(ridx, {'benoetigt': False, 'menge': zahl(menge), 'laeden': {}})
            rz['benoetigt'] = rz['benoetigt'] or state == 1
            for lid, (p, g) in laeden.items():
                alt = rz['laeden'].get(lid, (0.0, ''))
                rz['laeden'][lid] = (max(alt[0], p), alt[1] or g)

    # Zeilen schreiben
    ohne_laden = 0
    mehrere_rubriken = []
    for ar in artikel.values():
        if ar['quellen'] > 1:
            zusammengefuehrt.append(ar['name'])
        if len(ar['rubriken']) > 1:
            mehrere_rubriken.append(ar['name'])
        if not any(rz['laeden'] for rz in ar['rubriken'].values()):
            ohne_laden += 1
            continue
        art = {**basis(t), 'name': ar['name'], 'nameNorm': such_schluessel(ar['name']), 'prioritaet': ar['prio'],
               'notiz': '\n'.join(ar['notizen']) or None, 'kategorieId': ar['kat'], 'standardEinheitId': ar['einheit'],
               'barcodes': sorted(ar['codes']), 'produktinfo': None, 'fotoRef': None, 'sichtbarkeit': 'gemeinsam', 'besitzerId': LOKAL}
        tab['artikel'].append(art)
        for ridx, rz in sorted(ar['rubriken'].items()):
            if not rz['laeden']:
                continue
            rid = rubrik_ids[ridx]
            tab['artikelRubriken'].append({**basis(t), 'artikelId': art['id'], 'rubrikId': rid,
                                           'status': 'benoetigt' if rz['benoetigt'] else 'vorhanden', 'anzahl': rz['menge'],
                                           'einheitId': ar['einheit'], 'zuletztGekauftVon': None, 'zuletztGekauftAm': None})
            for lid, (preis, gang) in rz['laeden'].items():
                tab['artikelListen'].append({**basis(t), 'artikelId': art['id'], 'listeId': lid, 'preis': preis if preis > 0 else None,
                                             'gang': gang or None, 'bestand': None, 'mindestbestand': None, 'bestandGeprueftAm': None})
            if rz['benoetigt']:
                tab['anforderungen'].append({**basis(t), 'artikelId': art['id'], 'rubrikId': rid, 'benutzerId': LOKAL, 'zeitpunkt': t})

    for key, wert in [('name', a.name), ('seed', 1), ('kategorien', 1)]:
        tab['meta'].append({'key': key, 'value': wert})

    sicherung = {'app': 'max-butler', 'format': 1, 'version': 'rshopping-import', 'erstelltAm': t, 'tabellen': tab}
    with open(a.ausgabe, 'w', encoding='utf-8') as f:
        json.dump(sicherung, f, ensure_ascii=False, indent=1)

    print(f"Artikel (zusammengeführt): {len(tab['artikel'])}   Zuordnungen: {len(tab['artikelListen'])}   Notizen: {sum(1 for x in tab['artikel'] if x['notiz'])}   Barcodes: {sum(1 for x in tab['artikel'] if x['barcodes'])}")
    for i, (name, *_rest) in enumerate(RUBRIKEN):
        rid = rubrik_ids[i]
        zeilen = [z for z in tab['artikelRubriken'] if z['rubrikId'] == rid]
        print(f"  {name:8} Listen: {sum(1 for l in tab['listen'] if l['rubrikId'] == rid):2}   Artikel: {len(zeilen):3}   davon auf der Liste: {sum(1 for z in zeilen if z['status'] == 'benoetigt')}")
    print(f"5 Sterne: {sum(1 for x in tab['artikel'] if x['prioritaet'] == 5)} Artikel, 4 Sterne: {sum(1 for x in tab['artikel'] if x['prioritaet'] == 4)}")
    print(f"zusammengeführte Namen: {len(zusammengefuehrt)}   Artikel in mehreren Rubriken: {len(mehrere_rubriken)}")
    if mehrere_rubriken:
        print('   in mehreren Rubriken:', ', '.join(sorted(mehrere_rubriken)[:20]))
    if kategorie_konflikte:
        print(f'   Kategorie unterschiedlich (die erste gilt): {len(set(kategorie_konflikte))} Artikel')
    if neue_kategorien:
        print('Neue Kategorien unter «Reise & Freizeit»:', ', '.join(neue_kategorien))
    for z in uebersprungen:
        print('übersprungen:', z)
    if ohne_laden:
        print(f'ohne Laden übersprungen: {ohne_laden}')
    for b in bericht:
        print(b)
    return 0


if __name__ == '__main__':
    sys.exit(main())
