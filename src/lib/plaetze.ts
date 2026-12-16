/**
 * Feste Plätze für die Knöpfe einer Knopfzeile. Ein Knopf sitzt auf einem Platz, leere Plätze bleiben als Lücke stehen.
 */
export type Plaetze = (string | null)[];

/**
 * Bringt eine gespeicherte Belegung in Ordnung: Es gibt `kapazitaet` Plätze; nur eingeschaltete, bekannte Knöpfe, jeder einmal.
 * Knöpfe, die auf einem Platz jenseits der Kapazität standen oder noch keinen Platz haben, nehmen den ersten freien Platz.
 * `pflicht`-Knöpfe (am Start die Einstellungen) bekommen immer einen Platz; sonst fliegt notfalls der letzte andere Knopf hinaus.
 */
export function ordnePlaetze(roh: unknown, an: (id: string) => boolean, ordnung: readonly string[], kapazitaet: number, pflicht: readonly string[] = []): Plaetze {
  const plaetze: Plaetze = Array.from({ length: kapazitaet }, () => null);
  const gesetzt = new Set<string>();
  const ueberlauf: string[] = [];
  const gut = (id: unknown): id is string => typeof id === 'string' && ordnung.includes(id) && an(id) && !gesetzt.has(id);
  if (Array.isArray(roh)) {
    roh.forEach((id, i) => {
      if (!gut(id)) return;
      gesetzt.add(id);
      if (i < kapazitaet) plaetze[i] = id;
      else ueberlauf.push(id);
    });
  }
  const frei = () => plaetze.indexOf(null);
  const setze = (id: string) => {
    const i = frei();
    if (i >= 0) {
      plaetze[i] = id;
      return true;
    }
    return false;
  };
  // Knöpfe ohne Platz (neu eingeschaltet oder über der Grenze) nehmen der Reihe nach den ersten freien Platz.
  const rest = [...ueberlauf.filter((id) => !plaetze.includes(id)), ...ordnung.filter((id) => an(id) && !plaetze.includes(id) && !ueberlauf.includes(id))];
  for (const id of rest) if (!setze(id)) break;
  // Pflichtknöpfe (am Start die Einstellungen) haben immer einen Platz: ohne freien Platz weicht der letzte andere Knopf.
  for (const id of pflicht) {
    if (!an(id) || !ordnung.includes(id) || plaetze.includes(id)) continue;
    for (let i = kapazitaet - 1; i >= 0; i--) {
      if (plaetze[i] && !pflicht.includes(plaetze[i] as string)) {
        plaetze[i] = id;
        break;
      }
    }
  }
  return plaetze;
}

/** Knopf von Platz `von` auf Platz `nach`: ein leerer Platz nimmt ihn auf, ein besetzter tauscht. */
export function verschiebePlatz(plaetze: Plaetze, von: number, nach: number): Plaetze {
  if (von === nach || von < 0 || nach < 0 || von >= plaetze.length || nach >= plaetze.length) return plaetze;
  const neu = [...plaetze];
  [neu[von], neu[nach]] = [neu[nach] ?? null, neu[von] ?? null];
  return neu;
}

/** Eine gespeicherte Belegung auf bekannte Knöpfe prüfen (für die Einstellungen). */
export function bereinigePlaetze(roh: unknown, ids: readonly string[], max: number): Plaetze | undefined {
  if (!Array.isArray(roh)) return undefined;
  const gesehen = new Set<string>();
  const aus: Plaetze = [];
  for (const x of roh.slice(0, max)) {
    if (typeof x === 'string' && ids.includes(x) && !gesehen.has(x)) {
      gesehen.add(x);
      aus.push(x);
    } else aus.push(null);
  }
  return aus;
}
