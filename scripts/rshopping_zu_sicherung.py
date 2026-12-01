#!/usr/bin/env python3
"""
Wandelt eine rShopping-Sicherung (Datei .rShopping, eine SQLite-Datenbank) in eine
Sicherungsdatei von Max Butler um. Die Datei lässt sich in Max Butler unter
Einstellungen > «Sicherung einspielen» laden.

Die rShopping-Datei wird nur gelesen. Die erzeugte Datei enthält persönliche Daten und
gehört nicht ins Repository.

Aufruf:
    python3 -I scripts/rshopping_zu_sicherung.py EINKAUFEN.rShopping ausgabe.json --name Vorname

Zuordnung (Kurzfassung):
  Läden        -> Listen der Rubrik «Shoppen» (Reihenfolge wie in rShopping)
  Kategorien   -> die Startkategorien von Max Butler, nach der Nummer vor dem Namen (01 bis 24)
  Artikel      -> Artikel, Status benötigt/vorhanden, Anzahl, Einheit, Notiz, Barcodes
  Priorität    -> höchste Priorität eines Artikels über alle Läden (Option --prioritaet)
  Gruppen      -> werden nicht übernommen (Food, Non-Food, ToDo)
  Dubletten    -> gleich benannte Artikel werden zusammengeführt (Option --keine-zusammenfuehrung)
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
# Nummer vor dem rShopping-Kategorienamen -> Reihenfolge in der Startauswahl
NUMMER_ZU_INDEX = {1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 11: 7, 12: 8, 13: 9, 21: 10, 22: 11, 23: 12, 24: 13}
OHNE_KATEGORIE_INDEX = 14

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
    ohne = ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.category(c).startswith('M'))
    return re.sub(r'\s+', ' ', ohne.lower()).strip()


def normalisiere_name(s):
    s = re.sub(r'\s+', ' ', (s or '').strip())
    return s[:1].upper() + s[1:] if s else ''


def schoene_schreibweise(s):
    """Wörter in Grossbuchstaben (Länge über 3) werden normal geschrieben, kurze (FFS) bleiben."""
    def wort(w):
        buchstaben = [c for c in w if c.isalpha()]
        if not buchstaben or w != w.upper() or len(buchstaben) <= 3:
            return w
        teile = w.split('-')
        return '-'.join([teile[0].capitalize()] + [t.lower() for t in teile[1:]])
    return ' '.join(wort(w) for w in s.split(' '))


def zahl(text, standard=1.0):
    try:
        z = float(str(text).replace(',', '.'))
        return z if z > 0 else standard
    except (TypeError, ValueError):
        return standard


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('eingabe', help='rShopping-Sicherung (.rShopping)')
    ap.add_argument('ausgabe', help='zu schreibende Sicherungsdatei (.json)')
    ap.add_argument('--name', default='Benutzer', help='Name, mit dem die App begrüsst')
    ap.add_argument('--prioritaet', choices=['max', 'keine'], default='max', help='Priorität übernehmen (höchste über alle Läden) oder weglassen')
    ap.add_argument('--keine-zusammenfuehrung', action='store_true', help='gleich benannte Artikel nicht zusammenführen')
    a = ap.parse_args()

    db = sqlite3.connect('file:' + a.eingabe + '?mode=ro', uri=True)
    q = lambda sql, *p: db.execute(sql, p).fetchall()
    t = jetzt()
    tab = {n: [] for n in ['benutzer', 'rubriken', 'oberkategorien', 'kategorien', 'listen', 'benutzerListen', 'einheiten', 'artikel',
                           'artikelRubriken', 'artikelListen', 'anforderungen', 'artikelReihenfolgen', 'verlauf', 'bestellungen',
                           'bestellPositionen', 'meta']}
    bericht = []

    # Rubriken
    rubrik_ids = []
    for pos, (name, b, v, ln, farbe, symbol) in enumerate(RUBRIKEN):
        r = {**basis(t), 'name': name, 'bezeichnungBenoetigt': b, 'bezeichnungVorhanden': v, 'bezeichnungListe': ln, 'farbe': farbe,
             'symbol': symbol, 'position': pos, 'besitzerId': LOKAL, 'freigegebenFuer': None}
        tab['rubriken'].append(r)
        rubrik_ids.append(r['id'])
    shoppen = rubrik_ids[0]

    # Einheiten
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

    # Kategorien
    kat_ids = []
    pos_o = pos_k = 0
    for ober_name, kats in OBERKATEGORIEN:
        o = {**basis(t), 'name': ober_name, 'position': pos_o}
        pos_o += 1
        tab['oberkategorien'].append(o)
        for kname, farbe in kats:
            k = {**basis(t), 'farbe': farbe, 'oberkategorieId': o['id'], 'name': kname, 'position': pos_k}
            pos_k += 1
            tab['kategorien'].append(k)
            kat_ids.append(k['id'])

    def kategorie_fuer(text):
        m = re.match(r'\s*(\d+)\s', text or '')
        idx = NUMMER_ZU_INDEX.get(int(m.group(1))) if m else None
        return kat_ids[idx if idx is not None else OHNE_KATEGORIE_INDEX], idx is None

    # Läden
    laden = q('select store_id, store_name from Store order by display_order, store_id')
    liste_id = {}
    for pos, (sid, sname) in enumerate(laden):
        name = normalisiere_name(schoene_schreibweise(sname or ''))
        l = {**basis(t), 'rubrikId': shoppen, 'name': name, 'onlineHaendler': name.lower().startswith('online'),
             'bestandFuehren': False, 'bestandQuelleListeId': None}
        tab['listen'].append(l)
        tab['benutzerListen'].append({**basis(t), 'benutzerId': LOKAL, 'listeId': l['id'], 'gepinnt': False, 'position': pos})
        liste_id[sid] = l['id']

    # Artikel einlesen
    zuordnungen = {}
    for item_id, store_id, preis, gang, prio in q('select item_id, store_id, per_store_price, per_store_aisle, per_store_priority from Per_Store'):
        zuordnungen.setdefault(item_id, []).append((store_id, preis, gang, prio or 0))
    roh = []
    uebersprungen = []
    ohne_kategorie = 0
    for item_id, name, state, info_id, codes, menge, einheit, gruppe in q(
            'select item_id, item_name, item_state, info_id, item_codes, item_quantity2, item_units, item_group from Item order by item_id'):
        sauber = normalisiere_name(name or '')
        if not sauber or sauber.lower().startswith('(unbenannt'):
            uebersprungen.append(f'Artikel Nr. {item_id} ohne Namen')
            continue
        if sauber == sauber.upper() and any(c.isalpha() for c in sauber):
            sauber = normalisiere_name(schoene_schreibweise(sauber).lower() if len([c for c in sauber if c.isalpha()]) > 3 else sauber)
        notiz = None
        if info_id and info_id > 0:
            z = q('select info_text from Info where info_id=?', info_id)
            if z and (z[0][0] or '').strip():
                notiz = z[0][0].strip()
        # Angaben wie «5 Liter» oder «55 mm» sind Grössen, keine Einheiten: sie kommen in die Notiz.
        einheit_text = (einheit or '').strip()
        if re.search(r'\d', einheit_text):
            notiz = (notiz + '\n' if notiz else '') + 'Grösse: ' + einheit_text
            einheit_text = ''
        kid, fehlt = kategorie_fuer(gruppe)
        ohne_kategorie += 1 if fehlt else 0
        roh.append({
            'name': sauber, 'benoetigt': state == 1, 'notiz': notiz, 'kat': kid,
            'codes': [c for c in re.split(r'[\s,;]+', codes or '') if c], 'menge': zahl(menge), 'einheit': einheit_fuer(einheit_text),
            'prio': max([z[3] for z in zuordnungen.get(item_id, [])] or [0]) if a.prioritaet == 'max' else 0,
            'laeden': [(liste_id[s], zahl(p, 0.0), (g or '').strip()) for s, p, g, _ in zuordnungen.get(item_id, []) if s in liste_id],
        })

    # Dubletten zusammenführen
    zusammengefuehrt = []
    if a.keine_zusammenfuehrung:
        artikel = roh
    else:
        gruppen = {}
        for r in roh:
            gruppen.setdefault(such_schluessel(r['name']), []).append(r)
        artikel = []
        for schluessel, rs in gruppen.items():
            if len(rs) == 1:
                artikel.append(rs[0])
                continue
            erster = rs[0]
            laeden = {}
            for r in rs:
                for lid, preis, gang in r['laeden']:
                    alt = laeden.get(lid, (0.0, ''))
                    laeden[lid] = (max(alt[0], preis), alt[1] or gang)
            notizen = []
            for r in rs:
                if r['notiz'] and r['notiz'] not in notizen:
                    notizen.append(r['notiz'])
            erster = {**erster,
                      'benoetigt': any(r['benoetigt'] for r in rs),
                      'notiz': '\n'.join(notizen) or None,
                      'codes': sorted({c for r in rs for c in r['codes']}),
                      'prio': max(r['prio'] for r in rs),
                      'einheit': next((r['einheit'] for r in rs if r['einheit']), None),
                      'laeden': [(lid, p, g) for lid, (p, g) in laeden.items()]}
            artikel.append(erster)
            zusammengefuehrt.append(f"{erster['name']} ({len(rs)}x)")

    # Zeilen schreiben
    ohne_laden = 0
    for r in artikel:
        if not r['laeden']:
            ohne_laden += 1
            continue
        art = {**basis(t), 'name': r['name'], 'nameNorm': such_schluessel(r['name']), 'prioritaet': r['prio'], 'notiz': r['notiz'],
               'kategorieId': r['kat'], 'standardEinheitId': r['einheit'], 'barcodes': r['codes'], 'produktinfo': None, 'fotoRef': None,
               'sichtbarkeit': 'gemeinsam', 'besitzerId': LOKAL}
        tab['artikel'].append(art)
        tab['artikelRubriken'].append({**basis(t), 'artikelId': art['id'], 'rubrikId': shoppen,
                                       'status': 'benoetigt' if r['benoetigt'] else 'vorhanden', 'anzahl': r['menge'],
                                       'einheitId': r['einheit'], 'zuletztGekauftVon': None, 'zuletztGekauftAm': None})
        for lid, preis, gang in r['laeden']:
            tab['artikelListen'].append({**basis(t), 'artikelId': art['id'], 'listeId': lid, 'preis': preis if preis > 0 else None,
                                         'gang': gang or None, 'bestand': None, 'mindestbestand': None, 'bestandGeprueftAm': None})
        if r['benoetigt']:
            tab['anforderungen'].append({**basis(t), 'artikelId': art['id'], 'rubrikId': shoppen, 'benutzerId': LOKAL, 'zeitpunkt': t})

    for key, wert in [('name', a.name), ('seed', 1), ('kategorien', 1)]:
        tab['meta'].append({'key': key, 'value': wert})

    sicherung = {'app': 'max-butler', 'format': 1, 'version': 'rshopping-import', 'erstelltAm': t, 'tabellen': tab}
    with open(a.ausgabe, 'w', encoding='utf-8') as f:
        json.dump(sicherung, f, ensure_ascii=False, indent=1)

    benoetigt = sum(1 for r in tab['artikelRubriken'] if r['status'] == 'benoetigt')
    print(f"Läden:                {len(tab['listen'])}")
    print(f"Artikel übernommen:   {len(tab['artikel'])} (davon auf der Liste: {benoetigt})")
    print(f"Zuordnungen:          {len(tab['artikelListen'])}")
    print(f"mit Notiz:            {sum(1 for x in tab['artikel'] if x['notiz'])}")
    print(f"mit Barcode:          {sum(1 for x in tab['artikel'] if x['barcodes'])}")
    print(f"mit Preis:            {sum(1 for x in tab['artikelListen'] if x['preis'])} Zuordnungen")
    print(f"5 Sterne:             {sum(1 for x in tab['artikel'] if x['prioritaet'] == 5)} Artikel")
    print(f"ohne Kategorie:       {ohne_kategorie} (landen in «Ohne Kategorie»)")
    print(f"zusammengeführt:      {len(zusammengefuehrt)} Namen")
    for z in zusammengefuehrt:
        print('   -', z)
    for z in uebersprungen:
        print('übersprungen:', z)
    if ohne_laden:
        print(f'ohne Laden übersprungen: {ohne_laden}')
    for b in bericht:
        print(b)
    return 0


if __name__ == '__main__':
    sys.exit(main())
