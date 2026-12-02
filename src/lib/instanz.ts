import { ButlerDB } from './db';
import { TESTVERSION } from './variante';

/** Die eine Datenbank der App (IndexedDB im Browser). Die Testversion hat eine eigene, damit die echten Daten sicher bleiben. Tests legen eigene Instanzen an. */
export const db = new ButlerDB(TESTVERSION ? 'max-butler-test' : 'max-butler');
