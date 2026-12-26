// node tools/portraits.mjs [plain <file>] : paints the old portraits and keeps them as raw/assets/painted/portraits.jpg. Then run tools/pictures.py.
import { open } from './open.mjs'; import { writeFileSync } from 'node:fs';
const plain = process.argv[2] === 'plain', { page, close } = await open('/blank.html', { port: 5643, width: 600, height: 400 }), d = await page.evaluate(async (plain) => (await (await import('/tools/portraits.js')).portraits({ plain })).toDataURL('image/jpeg', .95), plain), b = Buffer.from(d.split(',')[1], 'base64');
writeFileSync(plain ? process.argv[3] : new URL('../raw/assets/painted/portraits.jpg', import.meta.url), b); console.log(Math.round(b.length / 1024), 'KB'); await close();
