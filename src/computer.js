import * as THREE from 'three';
import { panel, INK } from './panel.js';
import { link, newCode, pretty, memory, gathered, farewell, ICE } from './link.js';
import { DESK, CASE, DEN } from './plan.js';

// The big screen over the desk. It shows the visitor's own computer, sent from the page they open there (computer.html), and it is made for playing a game on: quick, and as smooth as the game itself.
// It can only be looked at. The mouse and the keyboard are the real ones, on the visitor's own desk; desk.js can open a window onto them. The picture goes straight from one to the other and is only ever drawn here.
const saved = memory('meadows-computer'), W = 1520, H = 950, STRIP = 82; // STRIP: the row of buttons under the picture
// keyboard: the window in the desk. can: this headset has one. open, press, shut
export function computer(scene, { say, keyboard }) {
  const { w, h, y, z } = DESK.screen, video = Object.assign(document.createElement('video'), { muted: true, autoplay: true, playsInline: true }), film = new THREE.VideoTexture(video), ui = panel(W, H), root = new THREE.Group(); root.position.set(DESK.x, y, z + .012); root.name = 'computer'; scene.add(root);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: ui.map })), picture = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: film })); mesh.userData = { kind: 'panel', rows: ui.rows, size: [w, h] }; picture.position.set(0, STRIP / H * h / 2, .002); picture.visible = false; root.add(mesh, picture); root.updateMatrixWorld(true);
  // the computer on the desk: press it to wire yours in. Its light is dark before that, amber while it waits for yours, and green once it is on the screen
  const [cw, ch, cd] = CASE.size, box = new THREE.Mesh(new THREE.BoxGeometry(cw + .04, ch + .02, cd + .03), new THREE.MeshBasicMaterial({ visible: false })), light = new THREE.Mesh(new THREE.SphereGeometry(.0065, 14, 10), new THREE.MeshBasicMaterial({ color: 0x3a1a10 })); box.position.set(CASE.at[0], DEN.y + CASE.at[1] + ch / 2, CASE.at[2]).sub(root.position); light.position.set(CASE.at[0] + CASE.light[0], DEN.y + CASE.at[1] + CASE.light[1], CASE.at[2] + CASE.light[2]).sub(root.position); box.userData = { kind: 'case' }; root.add(box, light); root.updateMatrixWorld(true);
  let code = saved.get(), status = 'idle', line = null, pc = null, channel = null, timer = 0, here = false, note = ''; // status: idle, asking (the code is up), live

  const address = () => `${location.host}${location.pathname.replace(/[^/]*$/, '')}computer`.replace(/^www\./, '');
  function fit() { const a = video.videoWidth / video.videoHeight || 16 / 9, tall = h * (1 - STRIP / H), s = Math.min(w / a, tall); picture.scale.set(s * a, s, 1); } video.addEventListener('resize', fit); fit();
  function dusk() { // what it shows with no computer on it: a meadow in the evening
    const { g } = ui, sky = g.createLinearGradient(0, 0, 0, H * .7); for (const [k, c] of [[0, '#22324a'], [.55, '#8a6a72'], [1, '#e8b277']]) sky.addColorStop(k, c); g.fillStyle = sky; g.fillRect(0, 0, W, H); g.fillStyle = '#ffe3b0'; g.beginPath(); g.arc(1060, 520, 46, 0, 7); g.fill();
    for (const [base, high, long, c] of [[600, 46, 420, '#6d7a5c'], [680, 40, 300, '#4c6245'], [780, 34, 380, '#2f4a35']]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 20) g.lineTo(x, base - high * Math.sin(x / long + base) - high * .4 * Math.sin(x / long * 2.7)); g.lineTo(W, H); g.fill(); }
    g.fillStyle = '#d9c8a6'; g.fillRect(420, 600, 120, 78); g.fillRect(372, 540, 56, 138); g.fillStyle = '#9a4a34'; for (const t of [[[408, 604], [440, 556], [522, 556], [556, 604]], [[360, 544], [400, 462], [440, 544]]]) { g.beginPath(); t.forEach((q) => g.lineTo(...q)); g.fill(); } g.fillStyle = '#ffd98a'; for (const q of [[452, 628, 18, 22], [496, 628, 18, 22], [391, 574, 16, 22]]) g.fillRect(...q);
  }
  function draw() {
    ui.clear(INK.deep); picture.visible = status === 'live';
    light.material.color.set(status === 'live' ? 0x5dff9a : status === 'asking' || saved.get() ? 0xffa53a : 0x3a1a10);
    if (status === 'idle') { dusk(); const known = saved.get(); if (known) { ui.box(W / 2 - 590, H - 330, 1180, 170, INK.deep, 20); ui.text('Your computer is wired in.', W / 2, H - 262, { size: 54, weight: 900, align: 'center', color: INK.gold }); ui.text('Press Share my screen on it, and it comes up here.', W / 2, H - 194, { size: 46, weight: 400, align: 'center' }); } ui.button(known ? 'Show the code' : 'Connect my computer', W / 2 - 320, H - 138, 640, 100, ask, { size: 52 }); }
    if (status === 'asking') {
      ui.text('On your computer, open this page in Chrome:', W / 2, 150, { size: 54, weight: 400, align: 'center' }); ui.text(address(), W / 2, 236, { size: 56, weight: 900, align: 'center', color: INK.gold, max: W - 80 });
      ui.text('Type this code, then press Share my screen:', W / 2, 368, { size: 54, weight: 400, align: 'center' }); ui.text(pretty(code).split('').join(' '), W / 2, 550, { size: 160, weight: 900, align: 'center', color: INK.gold }); ui.text(note || 'Waiting for your computer…', W / 2, 670, { size: 46, weight: 400, align: 'center', color: INK.soft, max: W - 80 });
      ui.button('Not now', W / 2 - 370, H - 150, 350, 104, putAway, { size: 50 }); ui.button('New code', W / 2 + 20, H - 150, 350, 104, () => { saved.set(''); code = ''; ask(); }, { size: 50 });
    }
    if (status === 'live') { const row = [keyboard.can && [keyboard.open ? 'Hide my keyboard' : 'See my keyboard', 420, keyboard.press], ['Disconnect', 270, putAway]].filter(Boolean); let x = (W + 20 - row.reduce((n, [, wide]) => n + wide + 20, 0)) / 2; for (const [label, wide, go] of row) { ui.button(label, x, H - STRIP + 9, wide, STRIP - 18, go, { size: 38 }); x += wide + 20; } }
    ui.done(); me.changed();
  }
  function ask() { if (!code) code = newCode(); note = ''; status = 'asking'; listen(true); draw(); say(`On your computer, open ${address()} and type ${pretty(code)}.`); }
  function putAway() { keyboard.shut(); const old = pc; pc = null; farewell(old, channel); hang(); line?.close(); line = null; status = 'idle'; draw(); }
  function hang() { clearTimeout(timer); const old = pc; pc = channel = null; if (old) { old.onconnectionstatechange = old.ontrack = null; old.close(); } video.srcObject = null; }
  // Listens for the computer, which keeps offering its picture until it is answered
  function listen(fresh) {
    if (line && !fresh) return; line?.close(); const mine = line = link(code, 'room', { heard: (m) => { if (line === mine) offered(m); }, state(s) { if (line !== mine) return; note = s === 'off' ? 'Can’t reach the service that introduces the two. Trying again…' : s === 'taken' ? 'This code is open in another window.' : ''; if (status === 'asking') draw(); } });
  }
  async function offered(m) {
    if (status === 'live' && pc?.connectionState === 'connected') return; hang(); const mine = pc = new RTCPeerConnection(ICE), by = line; let track = null;
    const lost = () => { if (pc !== mine) return; const was = status === 'live'; hang(); status = here ? 'asking' : 'idle'; note = was ? 'Lost your computer. Waiting for it to come back…' : 'Found your computer, but can’t reach it. Look at its page.'; draw(); };
    mine.ontrack = (e) => { track = e.track; try { e.receiver.jitterBufferTarget = 0; } catch { /* only a hint */ } }; // show each picture the moment it comes
    mine.onconnectionstatechange = () => { if (mine.connectionState === 'failed') lost(); };
    mine.ondatachannel = async ({ channel: via }) => {
      if (channel || pc !== mine) return; channel = via; via.addEventListener('close', lost);
      try { await by.prove(mine, via); } catch { lost(); return; } if (pc !== mine) return; clearTimeout(timer);
      via.addEventListener('message', (e) => { if (e.data !== 'bye' || pc !== mine) return; hang(); keyboard.shut(); status = 'idle'; draw(); say('Your computer stopped sharing.'); });
      video.srcObject = new MediaStream([track]); video.play().catch(() => {}); saved.set(code); status = 'live'; fit(); draw(); say('Your computer is on the big screen.');
    };
    timer = setTimeout(lost, 15000); if (status === 'asking' && !/reach it/.test(note)) { note = 'Found your computer. Connecting…'; draw(); }
    try { await mine.setRemoteDescription({ type: 'offer', sdp: m.sdp.sdp }); await mine.setLocalDescription(); await gathered(mine); if (pc === mine) by.send(mine.localDescription, m.connectionId); } catch (e) { console.warn(e); lost(); }
  }
  // A computer that has been here before can come straight back. Nothing is contacted until there is a code, or while you are somewhere else
  function attend() { if (here) { if (saved.get() && !line) { code = saved.get(); listen(); } } else if (status !== 'live') { if (line) { line.close(); line = null; hang(); } if (status !== 'idle') { status = 'idle'; draw(); } } }
  const me = { root, mesh, box, light, picture, video, ask, press() { if (status === 'live') say('Your computer is on the big screen.'); else if (status === 'asking') putAway(); else ask(); }, draw, putAway, changed() {}, get stats() { return pc?.getStats(); }, get status() { return status; }, get code() { return code; }, moved(to) { const was = here; here = to; if (was !== to) attend(); } }; draw(); return me;
}
