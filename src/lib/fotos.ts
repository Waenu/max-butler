import type { ButlerDB } from './db';
import { jetzt, neueId } from './rubriken';

/** Längste Kante des gespeicherten Fotos (Pixel) und JPEG-Qualität: ergibt meist 60 bis 150 KB. */
export const MAX_KANTE = 1000;
export const JPEG_QUALITAET = 0.8;

export interface Bild {
  blob: Blob;
  breite: number;
  hoehe: number;
}

/** Skaliert so, dass die längste Kante höchstens `max` ist (nie vergrössern). */
export function zielGroesse(breite: number, hoehe: number, max = MAX_KANTE): { breite: number; hoehe: number } {
  const faktor = Math.min(1, max / Math.max(breite, hoehe));
  return { breite: Math.max(1, Math.round(breite * faktor)), hoehe: Math.max(1, Math.round(hoehe * faktor)) };
}

/** Verkleinert ein Foto im Browser auf JPEG (berücksichtigt die Drehung der Kamera). */
export async function verkleinereBild(datei: Blob, max = MAX_KANTE): Promise<Bild> {
  const bmp = await createImageBitmap(datei, { imageOrientation: 'from-image' });
  try {
    const { breite, hoehe } = zielGroesse(bmp.width, bmp.height, max);
    const canvas = document.createElement('canvas');
    canvas.width = breite;
    canvas.height = hoehe;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Das Foto konnte nicht verarbeitet werden.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, breite, hoehe);
    ctx.drawImage(bmp, 0, 0, breite, hoehe);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', JPEG_QUALITAET));
    if (!blob) throw new Error('Das Foto konnte nicht verarbeitet werden.');
    return { blob, breite, hoehe };
  } finally {
    bmp.close();
  }
}

/** Speichert das Foto eines Artikels. Ein früheres Foto wird ersetzt und gelöscht. Gibt die neue Foto-Id zurück. */
export async function speichereFoto(db: ButlerDB, artikelId: string, bild: Bild): Promise<string> {
  const id = neueId();
  await db.transaction('rw', [db.artikel, db.fotos], async () => {
    const a = await db.artikel.get(artikelId);
    if (!a || a.geloeschtAm !== null) throw new Error('Den Artikel gibt es nicht.');
    if (a.fotoRef) await db.fotos.delete(a.fotoRef);
    await db.fotos.add({ id, blob: bild.blob, breite: bild.breite, hoehe: bild.hoehe, bytes: bild.blob.size, erstelltAm: jetzt() });
    await db.artikel.update(artikelId, { fotoRef: id, geaendertAm: jetzt() });
  });
  return id;
}

export async function ladeFotoBlob(db: ButlerDB, ref: string): Promise<Blob | null> {
  return (await db.fotos.get(ref))?.blob ?? null;
}

export async function entferneFoto(db: ButlerDB, artikelId: string): Promise<void> {
  await db.transaction('rw', [db.artikel, db.fotos], async () => {
    const a = await db.artikel.get(artikelId);
    if (!a) throw new Error('Den Artikel gibt es nicht.');
    if (a.fotoRef) await db.fotos.delete(a.fotoRef);
    await db.artikel.update(artikelId, { fotoRef: null, geaendertAm: jetzt() });
  });
}

export async function fotoStatistik(db: ButlerDB): Promise<{ anzahl: number; bytes: number }> {
  let bytes = 0;
  let anzahl = 0;
  await db.fotos.each((f) => {
    anzahl++;
    bytes += f.bytes;
  });
  return { anzahl, bytes };
}

/** Löscht alle Fotos und entfernt die Verweise an den Artikeln. */
export async function loescheAlleFotos(db: ButlerDB): Promise<number> {
  const t = jetzt();
  return db.transaction('rw', [db.artikel, db.fotos], async () => {
    const anzahl = await db.fotos.count();
    await db.fotos.clear();
    await db.artikel.toCollection().filter((a) => !!a.fotoRef).modify({ fotoRef: null, geaendertAm: t });
    return anzahl;
  });
}
