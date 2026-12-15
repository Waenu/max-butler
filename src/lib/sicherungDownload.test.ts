import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ButlerDB } from './db';
import { FREIGABE_MS, ladeSicherungHerunter } from './sicherungHinweis';

describe('Sicherung herunterladen: Adresse bleibt lange genug offen', () => {
  const freigegeben: string[] = [];
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    freigegeben.length = 0;
    vi.stubGlobal('localStorage', { setItem() {}, getItem: () => null, removeItem() {} });
    vi.stubGlobal('document', {
      createElement: () => ({ click() {}, remove() {} }),
      body: { appendChild() {} },
    });
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation((u: string) => {
      freigegeben.push(u);
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('gibt die Adresse erst nach 2 Minuten frei', async () => {
    const db = new ButlerDB('test-' + crypto.randomUUID());
    await ladeSicherungHerunter(db, '0.0.0.0');
    expect(FREIGABE_MS).toBe(120_000);
    vi.advanceTimersByTime(1000);
    expect(freigegeben).toEqual([]);
    vi.advanceTimersByTime(FREIGABE_MS - 1001);
    expect(freigegeben).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(freigegeben).toEqual(['blob:test']);
  });
});
