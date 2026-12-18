/**
 * Eingeklappte Reiter einer Rubrik (Benötigt, Mittlerer Reiter, Sortiment). Gilt nur auf diesem Gerät, pro Rubrik.
 * Eingeklappt ist ein Reiter nur ein Symbol; ein eingeklappter mittlerer Reiter heisst: Abhaken geht direkt ins Sortiment.
 */
export interface ReiterZu {
  b: boolean;
  w: boolean;
  v: boolean;
}

const key = (rubrikId: string) => `mb-reiter-zu-${rubrikId}`;

export function ladeReiterZu(rubrikId: string): ReiterZu {
  try {
    const t = JSON.parse(localStorage.getItem(key(rubrikId)) ?? '{}') as Partial<ReiterZu>;
    return { b: t.b === true, w: t.w === true, v: t.v === true };
  } catch {
    return { b: false, w: false, v: false };
  }
}

export function speichereReiterZu(rubrikId: string, z: ReiterZu): void {
  try {
    localStorage.setItem(key(rubrikId), JSON.stringify(z));
  } catch {
    /* nur eine Bequemlichkeit */
  }
}
