/**
 * Produktsuche über die freien Kataloge von Open Food Facts und den Schwesterprojekten (kein Schlüssel nötig).
 * Es geht nur die Strichcode-Nummer ins Netz, sonst nichts. Findet kein Katalog das Produkt, bleibt `null`:
 * dann gibt der Benutzer den Namen selbst ein und die App lernt die Nummer.
 */
export interface Produkt {
  name: string;
  marke: string | null;
  menge: number | null;
  /** Einheit so, wie der Katalog sie schreibt (g, kg, ml, cl, dl, l). */
  einheit: string | null;
  bildUrl: string | null;
  quelle: string;
}

export const KATALOGE: readonly { name: string; basis: string }[] = [
  { name: 'Open Food Facts', basis: 'https://world.openfoodfacts.org' },
  { name: 'Open Products Facts', basis: 'https://world.openproductsfacts.org' },
  { name: 'Open Beauty Facts', basis: 'https://world.openbeautyfacts.org' },
];

/** «2,5 l», «750ml», «500 g» → Menge und Einheit. Mehrfachpackungen («6 x 33 cl») und alles andere → leer. */
export function parseMenge(text: string | null | undefined): { menge: number; einheit: string } | null {
  const m = /^\s*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|dl|l)\s*$/i.exec(text ?? '');
  if (!m) return null;
  const einheit = m[2]!.toLowerCase();
  return { menge: Number(m[1]!.replace(',', '.')), einheit };
}

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

interface Antwort {
  status?: number;
  product?: { product_name?: string; product_name_de?: string; generic_name?: string; brands?: string; quantity?: string; image_front_url?: string; image_url?: string };
}

export function leseProdukt(daten: unknown, quelle: string): Produkt | null {
  const d = daten as Antwort;
  if (!d || d.status !== 1 || !d.product) return null;
  const p = d.product;
  const name = (p.product_name_de || p.product_name || p.generic_name || '').trim();
  if (!name) return null;
  const menge = parseMenge(p.quantity);
  const marke = (p.brands ?? '').split(',')[0]?.trim() || null;
  const bild = p.image_front_url || p.image_url || null;
  return { name, marke, menge: menge?.menge ?? null, einheit: menge?.einheit ?? null, bildUrl: bild && /^https:\/\//.test(bild) ? bild : null, quelle };
}

export type Antwortart = 'gefunden' | 'nichtGefunden' | 'fehler';
export interface KatalogAntwort {
  katalog: string;
  art: Antwortart;
}
export interface Suchergebnis {
  produkt: Produkt | null;
  /** Wie jeder Katalog geantwortet hat (der letzte Versuch je Katalog). Zeigt, ob «nicht gefunden» stimmt oder der Katalog nicht erreichbar war. */
  antworten: KatalogAntwort[];
  /** Nur Netzfehler, keiner hat geantwortet. */
  unerreichbar: boolean;
}

/** Schreibweisen einer Nummer: UPC-A (12 Ziffern) steht in den Katalogen mit führender 0, EAN-13 mit führender 0 auch ohne. */
export function codeVarianten(code: string): string[] {
  if (/^\d{12}$/.test(code)) return ['0' + code, code];
  if (/^0\d{12}$/.test(code)) return [code, code.slice(1)];
  return [code];
}

async function frageKatalog(basis: string, code: string, fetchFn: FetchFn, zeitlimitMs: number): Promise<{ art: Antwortart; produkt: Produkt | null }> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), zeitlimitMs);
  try {
    const r = await fetchFn(`${basis}/api/v2/product/${code}.json?fields=product_name,product_name_de,generic_name,brands,quantity,image_front_url,image_url`, { signal: ctl.signal });
    // 404 heisst bei den Katalogen «nicht gefunden», alles andere ausser 2xx ein Fehler.
    if (r.status === 404) return { art: 'nichtGefunden', produkt: null };
    if (!r.ok) return { art: 'fehler', produkt: null };
    const p = leseProdukt(await r.json(), basis);
    return p ? { art: 'gefunden', produkt: p } : { art: 'nichtGefunden', produkt: null };
  } catch {
    return { art: 'fehler', produkt: null };
  } finally {
    clearTimeout(timer);
  }
}

/** Fragt die Kataloge der Reihe nach (mit allen Schreibweisen der Nummer), mit Zeitlimit, und meldet, wie jeder geantwortet hat. */
export async function sucheProduktDetail(code: string, fetchFn: FetchFn = (u, i) => fetch(u, i), zeitlimitMs = 6000): Promise<Suchergebnis> {
  if (!/^\d{6,14}$/.test(code)) return { produkt: null, antworten: [], unerreichbar: false };
  const antworten: KatalogAntwort[] = [];
  for (const k of KATALOGE) {
    let art: Antwortart = 'nichtGefunden';
    let fehlerBeiVariante = false;
    for (const variante of codeVarianten(code)) {
      const e = await frageKatalog(k.basis, variante, fetchFn, zeitlimitMs);
      if (e.produkt) return { produkt: { ...e.produkt, quelle: k.name }, antworten: [...antworten, { katalog: k.name, art: 'gefunden' }], unerreichbar: false };
      if (e.art === 'fehler') fehlerBeiVariante = true;
    }
    if (fehlerBeiVariante) art = 'fehler';
    antworten.push({ katalog: k.name, art });
  }
  return { produkt: null, antworten, unerreichbar: antworten.length > 0 && antworten.every((a) => a.art === 'fehler') };
}

/** Wie `sucheProduktDetail`, aber nur das Produkt (oder null). */
export async function sucheProdukt(code: string, fetchFn: FetchFn = (u, i) => fetch(u, i), zeitlimitMs = 6000): Promise<Produkt | null> {
  return (await sucheProduktDetail(code, fetchFn, zeitlimitMs)).produkt;
}

/** Lädt das Produktbild. Schlägt es fehl (zum Beispiel gesperrt), gibt es `null`: das Bild ist nur ein Zusatz. */
export async function ladeBild(url: string, fetchFn: FetchFn = (u, i) => fetch(u, i), zeitlimitMs = 8000): Promise<Blob | null> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), zeitlimitMs);
  try {
    const r = await fetchFn(url, { signal: ctl.signal });
    if (!r.ok) return null;
    const b = await r.blob();
    return b.type.startsWith('image/') && b.size > 0 && b.size < 5_000_000 ? b : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
