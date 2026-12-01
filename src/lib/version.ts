import versionen from '../../versionen.json';

export interface VersionsEintrag {
  version: string;
  datum: string;
  titel: string;
  art: string;
  punkte: string[];
  geprueft: string[];
  nichtGeprueft: string[];
}

/** Neueste Version zuerst. Pflege: versionen.json und CHANGELOG.md zusammen. */
export const VERSIONEN: VersionsEintrag[] = versionen;
export const APP_VERSION: string = VERSIONEN[0]?.version ?? '0.0.0.0';
