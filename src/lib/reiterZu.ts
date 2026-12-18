/**
 * Zustand der drei Felder Benötigt, mittleres Feld und Sortiment (nur dieses Gerät, pro Rubrik), wie in rShopping:
 * - b, w, v: ausgegraut. Die Artikel dieses Status stehen dann nicht in der Liste. Nochmals tippen macht das Feld wieder normal.
 * - eingeklappt: nur das mittlere Feld, ein Kreis mit dem Symbol. Seine Artikel gehen dabei ins Sortiment, und Abhaken geht direkt ins Sortiment.
 */
export interface ReiterZu {
  b: boolean;
  w: boolean;
  v: boolean;
  eingeklappt: boolean;
}

const key = (rubrikId: string) => `mb-reiter-zu-${rubrikId}`;

export function ladeReiterZu(rubrikId: string): ReiterZu {
  try {
    const t = JSON.parse(localStorage.getItem(key(rubrikId)) ?? '{}') as Partial<ReiterZu>;
    return { b: t.b === true, w: t.w === true, v: t.v === true, eingeklappt: t.eingeklappt === true };
  } catch {
    return { b: false, w: false, v: false, eingeklappt: false };
  }
}

export function speichereReiterZu(rubrikId: string, z: ReiterZu): void {
  try {
    localStorage.setItem(key(rubrikId), JSON.stringify(z));
  } catch {
    /* nur eine Bequemlichkeit */
  }
}
