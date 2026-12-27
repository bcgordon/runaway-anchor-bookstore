// Opens a page of this project in Chrome with the Mac's own graphics chip, for the bake and for pictures.
import { fileURLToPath } from 'node:url'; import { createRequire } from 'module'; import { createServer } from 'vite';
const need = createRequire(new URL('../../.tools/pw/', import.meta.url)), { chromium } = need('playwright');
export async function open(page0 = '/', { tool = true, port = 5621, width = 1600, height = 1000, dpr = 1 } = {}) {
  const server = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), publicDir: tool ? 'raw' : 'public', logLevel: 'error', server: { port, hmr: false, watch: null } }); await server.listen();
  const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu', '--disable-gpu-watchdog'] }), page = await b.newPage({ viewport: { width, height }, deviceScaleFactor: dpr });
  page.on('pageerror', (e) => { console.log('ERR', e.stack?.slice(0, 900)); process.exit(1); }); page.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || m.type() === 'log' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(t))) console.log(m.type() === 'log' ? '' : m.type(), t.slice(0, 900)); });
  await page.goto(`http://localhost:${port}${page0}`); return { page, b, server, close: async () => { await b.close(); await server.close(); } };
}
