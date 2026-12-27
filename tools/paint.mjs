// node tools/paint.mjs [names] : saves everything the page paints (book spines, covers, signs) as pictures, so that it looks the same on a computer without the Mac's fonts. With names (signs, covers), only those. Then run tools/pictures.py.
import { open } from './open.mjs'; import { writeFileSync, mkdirSync } from 'node:fs';
const { page, close } = await open('/tool.html?density=14&paint', { port: 5641, width: 600, height: 400 }); await page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000, polling: 300 });
const out = new URL('../raw/assets/painted/', import.meta.url); mkdirSync(out, { recursive: true });
const only = process.argv.slice(2); for (const n of await page.evaluate(async () => Object.keys((await import('/src/paint.js')).canvases))) { if (['runaway', 'bartender', 'gallery', 'scotland', 'crest', 'crestBump', 'crestArm'].includes(n) || (only.length && !only.includes(n))) continue; // those are not painted here
  const d = await page.evaluate(async (n) => (await import('/src/paint.js')).canvases[n].toDataURL('image/jpeg', .93), n), b = Buffer.from(d.split(',')[1], 'base64'); writeFileSync(new URL(`${n}.jpg`, out), b); console.log(n, Math.round(b.length / 1024), 'KB'); }
await close();
