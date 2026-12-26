import * as THREE from 'three';
import '@fontsource/lato/latin-400.css'; import '@fontsource/lato/latin-700.css'; import '@fontsource/lato/latin-900.css'; import '@fontsource/lato/latin-ext-900.css';
import './style.css';
import { openPlace, rendering } from './stage.js';
import { placed, level } from './place.js';
import { visit } from './visit.js';

const $ = (id) => document.getElementById(id), fail = (e) => { console.error(e); $('note').textContent = 'This needs a browser with 3D graphics (WebGL 2). It could not start here.'; };
let most = 0; THREE.DefaultLoadingManager.onProgress = (_, done, all) => { most = Math.max(most, Math.min(1, done / Math.max(all, 170))); $('bar').style.transform = `scaleX(${most})`; };
try {
  const renderer = rendering($('view')); await Promise.all(['400', '700', '900'].map((w) => document.fonts.load(`${w} 40px Lato`).catch(() => {}))); const s = await openPlace(renderer), here = placed(s); let t;
  window.app = { THREE, ...s, here, level, visit: visit(s, here, {
    lid: $('lid'), hush: () => $('hint').classList.add('gone'), say: (m) => { $('hint').textContent = m; $('hint').classList.remove('gone'); clearTimeout(t); t = setTimeout(() => $('hint').classList.add('gone'), 4000); },
    places: (names, go) => $('places').replaceChildren(...names.map((n) => { const b = document.createElement('button'); b.type = 'button'; b.id = `to-${n.toLowerCase()}`; b.textContent = n; b.onclick = () => go(n); return b; })), here: (n) => { for (const b of $('places').children) b.setAttribute('aria-pressed', b.textContent === n); }, enter: $('enter') }) };
  document.body.classList.add('ready');
} catch (e) { fail(e); }
