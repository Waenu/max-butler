// Erzeugt die PNG-Symbole der App aus den SVG-Vorlagen.
// Hilfsskript, nicht Teil der App. Braucht Playwright (nicht als Abhängigkeit eingetragen).
// Aufruf: node scripts/make-icons.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const wurzel = path.join(__dirname, '..');
const ziele = [
  { svg: 'public/icons/icon.svg', png: 'public/icons/icon-192.png', px: 192, transparent: true },
  { svg: 'public/icons/icon.svg', png: 'public/icons/icon-512.png', px: 512, transparent: true },
  { svg: 'scripts/icon-maskable.svg', png: 'public/icons/icon-maskable-512.png', px: 512, transparent: false },
  { svg: 'scripts/icon-maskable.svg', png: 'public/icons/apple-touch-icon.png', px: 180, transparent: false },
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const z of ziele) {
    const svg = fs.readFileSync(path.join(wurzel, z.svg), 'utf8');
    await page.setViewportSize({ width: z.px, height: z.px });
    await page.setContent(`<style>html,body{margin:0;background:transparent}svg{width:100vw;height:100vh;display:block}</style>${svg}`);
    await page.screenshot({ path: path.join(wurzel, z.png), omitBackground: z.transparent });
    console.log('geschrieben:', z.png);
  }
  await browser.close();
})();
