import { ButlerDB } from './db';

/** Die eine Datenbank der App (IndexedDB im Browser). Tests legen eigene Instanzen an. */
export const db = new ButlerDB();
