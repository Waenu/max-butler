import { describe, expect, it } from 'vitest';
import { leseCsv, schreibeCsv } from './csv';

describe('CSV', () => {
  it('schreibt mit BOM, Semikolon und Anführungszeichen bei Bedarf', () => {
    const t = schreibeCsv([['Name', 'Läden'], ['Schraube "M6"', 'Coop; Migros'], ['Zeile\numbruch', '']]);
    expect(t.startsWith('﻿')).toBe(true);
    expect(t).toContain('"Schraube ""M6"""');
    expect(t).toContain('"Coop; Migros"');
  });
  it('liest, was geschrieben wurde (Rundlauf)', () => {
    const z = [['Name', 'Läden', 'Notiz'], ['Schraube "M6"', 'Coop; Migros', 'a;b'], ['Zeile\numbruch', '', 'äöü']];
    expect(leseCsv(schreibeCsv(z))).toEqual(z);
  });
  it('erkennt Komma und Tab als Trenner und liest Windows-Zeilenenden', () => {
    expect(leseCsv('a,b\r\n1,2\r\n')).toEqual([['a', 'b'], ['1', '2']]);
    expect(leseCsv('a\tb\n1\t2')).toEqual([['a', 'b'], ['1', '2']]);
  });
  it('lässt leere Zeilen am Ende weg', () => {
    expect(leseCsv('a;b\n1;2\n;\n\n')).toEqual([['a', 'b'], ['1', '2']]);
  });
});
