import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ButlerDB } from './db';
import { ladeEigenenStandard, merkeEigenenStandard } from './eigenerStandard';

describe('Eigener Standard', () => {
  it('ohne Speicherung gibt es keinen, danach kommt er zurück', async () => {
    const db = new ButlerDB('test-' + crypto.randomUUID());
    expect(await ladeEigenenStandard(db)).toBeNull();
    await merkeEigenenStandard(db, { theme: 'dark', akzent: '200:60:70', schrift: 'gross', anzeige: { spalten: 3 } });
    const s = await ladeEigenenStandard(db);
    expect(s).toMatchObject({ theme: 'dark', akzent: '200:60:70', schrift: 'gross', anzeige: { spalten: 3 } });
    expect(typeof s?.gespeichertAm).toBe('string');
  });
});
