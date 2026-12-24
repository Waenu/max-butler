// Browsertest der Grundfunktionen: Start, Laden und Artikel erfassen, Status wechseln, Strichcode, Sicherung.
// Aufruf: npm run build && node tests/browser/grundfunktionen.cjs  (braucht Playwright mit Chromium).
// Arbeitet nur mit erfundenen Daten in einem frischen Browserprofil. Alle Anfragen nach aussen werden gesperrt.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const WURZEL = path.resolve(__dirname, '../..');
const PORT = 4179;
const URL = `http://localhost:${PORT}/`;
const CODE = '7610000000004'; // erfundene Nummer mit stimmender Prüfziffer

let fehler = 0;
const ok = (bedingung, text) => {
  if (!bedingung) fehler++;
  console.log((bedingung ? 'OK     ' : 'FEHLER ') + text);
};
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: WURZEL, stdio: 'ignore' });
  let browser;
  let seite;
  try {
    for (let i = 0; i < 40; i++) {
      try { if ((await fetch(URL)).ok) break; } catch { /* noch nicht bereit */ }
      await warte(500);
    }
    browser = await chromium.launch();
    const ctx = await browser.newContext({ viewport: { width: 412, height: 860 }, acceptDownloads: true, serviceWorkers: 'block' });
    await ctx.route('**/*', (r) => (r.request().url().startsWith(URL) ? r.continue() : r.abort()));
    // Vibration und Ton mitzählen (im Test ist beides nicht spür- oder hörbar).
    await ctx.addInitScript(() => {
      window.__rueck = { v: 0, t: 0 };
      navigator.vibrate = () => (window.__rueck.v++, true);
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...a) { window.__rueck.t++; return start.apply(this, a); };
    });
    const p = await ctx.newPage();
    seite = p;
    p.setDefaultTimeout(10000);
    const konsole = [];
    p.on('pageerror', (e) => konsole.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) konsole.push(m.text()); });

    const aufklappen = async () => {
      await warte(500);
      const alle = p.locator('.alle');
      if ((await alle.count()) && (await alle.innerText()).includes('aufklappen')) await alle.click();
      await warte(300);
    };
    const zuHause = async () => { await p.goto(URL, { waitUntil: 'networkidle' }); await p.waitForSelector('.tile'); };
    const oeffneLaden = async () => {
      await zuHause();
      await p.click('.tile:has-text("Shoppen")');
      await p.click('.lrow:has(.lname:has-text("Testladen"))');
      await p.waitForSelector('.bar [aria-label="Artikel hinzufügen"]');
      await aufklappen();
    };
    const schliesseBlatt = async () => { await p.locator('.sheet [aria-label="Schliessen"]').last().click(); await aufklappen(); };
    const waehleKategorie = async () => {
      await p.click('#katbutton');
      await p.waitForSelector('.kwahl');
      await warte(300);
      // Die Gruppe ist je nach letzter Wahl schon offen: dann nicht wieder zuklappen.
      if (!(await p.locator('.kwahl .kk[data-id]').count())) await p.click('.kwahl .kgkopf >> nth=0');
      await p.click('.kwahl .kk[data-id] >> nth=0');
      await warte(300);
    };
    const oeffneDaten = async () => {
      await zuHause();
      await p.click('[aria-label="Einstellungen"]');
      await p.$eval('.sheet [role=tab]:has-text("Daten")', (e) => e.click());
      await warte(300);
    };
    const zeile = (name) => p.locator('.row', { hasText: name });

    // 1. Erster Start
    await p.goto(URL, { waitUntil: 'networkidle' });
    await p.fill('#vorname', 'Test');
    await p.click('text=Los geht');
    await p.waitForSelector('.tile');
    ok((await p.locator('.tile:has-text("Shoppen")').count()) === 1, 'Start: Kachel «Shoppen» ist da');

    // 2. Laden anlegen
    await p.click('.tile:has-text("Shoppen")');
    await p.locator('button:has-text("hinzufügen"), button[aria-label$="hinzufügen"]').first().click();
    await p.fill('#listenname', 'Testladen');
    await p.locator('.sheet [aria-label="Schliessen"]').last().click();
    await warte(600);
    ok((await p.locator('.lrow:has(.lname:has-text("Testladen"))').count()) === 1, 'Laden angelegt');

    // 3. Artikel erfassen
    await oeffneLaden();
    await p.click('.bar [aria-label="Artikel hinzufügen"]');
    await p.fill('#artname', 'Testbrot');
    await waehleKategorie();
    await schliesseBlatt();
    ok((await zeile('Testbrot').count()) === 1, 'Artikel erfasst und in der Liste');

    // 4. Status wechseln und nach Neuladen noch da
    const vorher = await zeile('Testbrot').locator('.chk').getAttribute('class');
    await zeile('Testbrot').locator('.chk').click();
    await warte(800);
    const nachher = await zeile('Testbrot').locator('.chk').getAttribute('class');
    ok(vorher !== nachher, `Status gewechselt («${vorher}» → «${nachher}»)`);
    await oeffneLaden();
    ok((await zeile('Testbrot').locator('.chk').getAttribute('class')) === nachher, 'Status bleibt nach Neuladen');

    // 5. Strichcode: unbekannt, erfassen, beim zweiten Mal erkannt
    const tippeCode = async () => {
      await p.click('.bar [aria-label="Strichcode scannen"]');
      const blatt = p.locator('.sheet').last();
      await blatt.locator('input').last().fill(CODE);
      await blatt.locator('button:has-text("Suchen")').click();
    };
    await tippeCode();
    await p.waitForSelector('#artname');
    await p.fill('#artname', 'Testcode Artikel');
    await waehleKategorie();
    await schliesseBlatt();
    ok((await zeile('Testcode Artikel').count()) === 1, 'Unbekannter Strichcode: Artikel erfasst');
    await tippeCode();
    await warte(800);
    ok((await p.locator('#artname').count()) === 0 && (await p.locator('.sheet').last().innerText()).includes('Testcode Artikel'), 'Bekannter Strichcode wird erkannt');

    // 6. Sicherung herunterladen und wieder einspielen
    await oeffneDaten();
    const [download] = await Promise.all([p.waitForEvent('download'), p.click('button:has-text("Sicherung herunterladen")')]);
    const datei = await download.path();
    const sicherung = JSON.parse(fs.readFileSync(datei, 'utf8'));
    ok(sicherung.app === 'max-butler' && sicherung.tabellen.artikel.length === 2, 'Sicherung enthält beide Artikel');

    await oeffneLaden();
    await p.click('.bar [aria-label="Artikel hinzufügen"]');
    await p.fill('#artname', 'Nach der Sicherung');
    await waehleKategorie();
    await schliesseBlatt();
    ok((await zeile('Nach der Sicherung').count()) === 1, 'Dritter Artikel erfasst');

    await oeffneDaten();
    await p.setInputFiles('.sheet input[type=file][accept*="json"]', { name: 'sicherung.json', mimeType: 'application/json', buffer: fs.readFileSync(datei) });
    await p.click('button:has-text("Ja, ersetzen")');
    await warte(1500);
    await oeffneLaden();
    ok((await zeile('Testbrot').count()) === 1 && (await zeile('Nach der Sicherung').count()) === 0, 'Einspielen stellt den Stand der Sicherung her');

    // 7. Tasten-Rückmeldung: die vier Stufen der Reihe nach
    await zuHause();
    await p.click('.tile:has-text("Shoppen")');
    ok((await p.evaluate(() => window.__rueck)).v === 0, 'Rückmeldung ist von Haus aus aus');
    await zuHause();
    await p.click('[aria-label="Einstellungen"]');
    await p.$eval('.sheet [role=tab]:has-text("Allgemein")', (e) => e.click());
    const knopf = p.locator('.sheet button[aria-label="Tasten-Rückmeldung"]');
    const stufen = [];
    for (let i = 0; i < 4; i++) {
      await p.evaluate(() => Object.assign(window.__rueck, { v: 0, t: 0 }));
      await knopf.click();
      await warte(300);
      const z = await p.evaluate(() => window.__rueck);
      stufen.push(`${await knopf.innerText()} ${z.v}/${z.t}`);
    }
    ok(stufen.join(', ') === 'Vibration 1/0, Ton 0/1, Vibration + Ton 1/1, Aus 0/0', `Vier Stufen: ${stufen.join(', ')}`);
    await knopf.click();
    await warte(300);
    await zuHause();
    await p.click('.tile:has-text("Shoppen")');
    await warte(300);
    ok((await p.evaluate(() => window.__rueck.v)) === 1, 'Kachel antippen vibriert, Wahl bleibt nach Neuladen');

    ok(konsole.length === 0, `Keine Fehler in der Konsole ${konsole.join(' | ')}`);
  } catch (e) {
    fehler++;
    console.log('FEHLER Abbruch: ' + e.message.split('\n').slice(0, 4).join(' / '));
    if (process.env.BILD) await seite?.screenshot({ path: process.env.BILD }).catch(() => {});
  } finally {
    await browser?.close();
    server.kill();
  }
  console.log(fehler ? `${fehler} FEHLER` : 'ALLES OK');
  process.exit(fehler ? 1 : 0);
}

main();
