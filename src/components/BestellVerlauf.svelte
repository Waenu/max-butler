<script lang="ts">
  // Ablauf einer Bestellung in drei Schritten: bestellt, bezahlt, geliefert. Erledigte Schritte tragen ihr Datum, offene stehen grau.
  let { bestelldatum, bezahlt, bezahltAm = null, erhalten, erhaltenAm = null }: { bestelldatum: string; bezahlt: boolean; bezahltAm?: string | null; erhalten: boolean; erhaltenAm?: string | null } = $props();
  const kurz = (iso: string | null | undefined) => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(2, 4)}` : '');
  const schritte = $derived([
    { name: 'Bestellt', ok: true, datum: kurz(bestelldatum) },
    { name: 'Bezahlt', ok: bezahlt, datum: bezahlt ? kurz(bezahltAm) : '' },
    { name: 'Geliefert', ok: erhalten, datum: erhalten ? kurz(erhaltenAm) : '' },
  ]);
</script>

<ol class="verlauf" aria-label="Ablauf der Bestellung">
  {#each schritte as s (s.name)}
    <li class:ok={s.ok}>
      <span class="vpunkt" aria-hidden="true">{s.ok ? '✓' : ''}</span>
      <span class="vname">{s.name}</span>
      <span class="vdatum">{s.ok ? s.datum || 'ohne Datum' : 'offen'}</span>
    </li>
  {/each}
</ol>

<style>
  .verlauf { list-style: none; display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin: 6px 0 10px; padding: 0; }
  li { display: flex; flex-direction: column; align-items: center; gap: 2px; text-align: center; color: var(--muted); font-size: 0.82rem; position: relative; }
  .vpunkt { width: 26px; height: 26px; border-radius: 50%; border: 2px solid var(--line); display: grid; place-items: center; font-weight: 700; font-size: 0.9rem; }
  li.ok { color: var(--fg); }
  li.ok .vpunkt { background: var(--ok); border-color: var(--ok); color: var(--bg); }
  .vname { font-weight: 700; }
  .vdatum { font-variant-numeric: tabular-nums; }
</style>
