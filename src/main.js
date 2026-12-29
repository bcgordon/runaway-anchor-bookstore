import * as THREE from 'three';
import '@fontsource/lato/latin-400.css'; import '@fontsource/lato/latin-700.css'; import '@fontsource/lato/latin-900.css'; import '@fontsource/lato/latin-ext-900.css';
import './style.css';
import { openPlace, rendering } from './stage.js';
import { placed, level } from './place.js';
import { visit } from './visit.js';
import { TIMES, START } from './times.js';
import { choicesOf } from './lights.js';
import { card } from './friends.js';

const $ = (id) => document.getElementById(id), fail = (e) => { console.error(e); $('note').textContent = 'This needs a browser with 3D graphics (WebGL 2). It could not start here.'; };
const hour = () => { try { const h = localStorage.getItem('meadows-hour'); return TIMES[h] ? h : START; } catch { return START; } }; // the time of day it was when you left
const lights = () => { try { const l = JSON.parse(localStorage.getItem('meadows-lights') || '{}'); return Object.fromEntries(['shop', 'bar'].filter((r) => choicesOf(r).includes(l[r])).map((r) => [r, l[r]])); } catch { return {}; } }; // and the lamps you had on
let most = 0; THREE.DefaultLoadingManager.onProgress = (_, done, all) => { most = Math.max(most, Math.min(1, done / Math.max(all, 170))); $('bar').style.transform = `scaleX(${most})`; };
try {
  const renderer = rendering($('view')); await Promise.all(['400', '700', '900'].map((w) => document.fonts.load(`${w} 40px Lato`).catch(() => {}))); const s = await openPlace(renderer, hour(), lights()), here = placed(s); let t, meet = null;
  window.app = { THREE, ...s, here, level, visit: visit(s, here, {
    friends: () => meet?.draw(), ask: (field) => meet?.ask(field),
    lid: $('lid'), hush: () => $('hint').classList.add('gone'), say: (m) => { $('hint').textContent = m; $('hint').classList.remove('gone'); clearTimeout(t); t = setTimeout(() => $('hint').classList.add('gone'), 4000); },
    places: (names, go) => $('places').replaceChildren(...names.map((n) => { const b = document.createElement('button'); b.type = 'button'; b.id = `to-${n.toLowerCase()}`; b.textContent = n; b.onclick = () => go(n); return b; })), hours: (list, go) => $('hours').replaceChildren(...list.map(([id, name]) => { const b = document.createElement('button'); b.type = 'button'; b.id = `at-${id}`; b.textContent = name; b.onclick = () => go(id); return b; })), hour: (n) => { for (const b of $('hours').children) b.setAttribute('aria-pressed', b.id === `at-${n}`); },
    lights: (list, go) => $('lights').replaceChildren(...list.map(([id, name]) => { const b = document.createElement('button'); b.type = 'button'; b.id = `light-${id}`; b.textContent = name; b.onclick = () => go(id); return b; })), lit: (n) => { $('lights').hidden = !n; for (const b of $('lights').children) b.setAttribute('aria-pressed', b.id === `light-${n}`); },
    here: (n) => { for (const b of $('places').children) b.setAttribute('aria-pressed', b.textContent === n); }, enter: $('enter'), atDesk: $('atdesk') }) };
  app.pals = app.visit.pals; meet = card(app.pals); document.body.classList.add('ready');
} catch (e) { fail(e); }
