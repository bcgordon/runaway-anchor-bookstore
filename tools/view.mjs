// node tools/view.mjs [day evening night] : what the window of the hidden room looks out on (OUTLOOK in src/plan.js), photographed from the street of this very app, once for each time of day, into raw/assets/view. Run it after the light has been worked out
import { open } from './open.mjs'; import { writeFileSync, mkdirSync } from 'node:fs'; import { ORDER } from '../src/times.js';
const at = new URL('../raw/assets/view/', import.meta.url), list = process.argv.slice(2).length ? process.argv.slice(2) : ORDER; mkdirSync(at, { recursive: true });
for (const time of list) {
  const { page, close } = await open(`/tool.html?time=${time}&density=${process.env.DENS || 45}`, { port: 5637, width: 800, height: 500 }); await page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 90000, polling: 300 });
  const b = await page.evaluate(() => app.outlook(3072)); writeFileSync(new URL(`${time}.jpg`, at), Buffer.from(b, 'base64')); console.log(time, (b.length * .75 / 1e3).toFixed(0), 'KB'); await close();
}
