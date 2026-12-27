import '@fontsource/lato/latin-400.css'; import '@fontsource/lato/latin-700.css'; import '@fontsource/lato/latin-900.css';
import { after, every, cancel } from './beat.js';
import { link, tidy, pretty, whole, memory, gathered, routes, farewell, ICE } from './link.js';

// The page you open on your computer (computer.html). It sends the screen you pick to the headset, and nothing else: nobody can click or type through it.
// It is set up for a game: up to 60 pictures a second, smooth before sharp, by the computer's own video chip where there is one, so that the game keeps the rest of the machine.
const $ = (id) => document.getElementById(id), saved = memory('meadows-headset'), say = (t) => { $('status').textContent = t; }, FASTEST = 60, MOST = 30e6;
let stream = null, line = null, pc = null, channel = null, code = '', timer = 0, quiet = 0, facts = {};
$('code').value = saved.get() ? pretty(saved.get()) : ''; if (saved.get()) say('This computer is wired in. Press Share my screen, then put the headset on.');
$('code').addEventListener('input', () => { const c = tidy($('code').value); $('code').value = c.length > 4 ? pretty(c) : c; });
if (!navigator.mediaDevices?.getDisplayMedia) { $('share').disabled = true; say('This browser can’t share a screen. Open this page on your computer, in Chrome.'); }

const show = (on) => { $('share').hidden = on; $('stop').hidden = !on; $('code').disabled = on; }, help = (on) => { $('help').hidden = !on; };
// What has happened so far, for when it doesn't work. No addresses and no code, so it is safe to copy into a message
const note = (f) => { Object.assign(facts, f); $('details').textContent = Object.entries(facts).map(([k, v]) => `${k}: ${v}`).join(' · '); };
function hang() { cancel(timer); const old = pc; pc = null; channel = null; if (old) { old.onconnectionstatechange = null; old.close(); } }
function stop(t = 'Stopped. Nothing is being shared.') { cancel(timer); cancel(quiet); line?.close(); line = null; const old = pc; pc = null; farewell(old, channel); channel = null; stream?.getTracks().forEach((k) => k.stop()); stream = null; help(false); show(false); say(t); }

// Offers the picture to the headset, again and again until it answers: it may be somewhere else, or asleep
async function offer() {
  hang(); if (!line) return; const mine = pc = new RTCPeerConnection(ICE), via = channel = mine.createDataChannel('code'), [track] = stream.getVideoTracks(), tr = mine.addTransceiver('video', { direction: 'sendonly' }); mine.name = `mc_${crypto.randomUUID().replace(/-/g, '')}`; let was = false;
  const rank = (c) => ['video/H264', 'video/VP9', 'video/AV1', 'video/VP8'].indexOf(c.mimeType) + 1 || 9; try { tr.setCodecPreferences(RTCRtpSender.getCapabilities('video').codecs.sort((a, b) => rank(a) - rank(b))); } catch { /* the browser's own order will do */ } // nearly every computer, and the headset, has a chip for H.264
  const lost = () => {
    if (pc !== mine) return; hang(); timer = after(offer, 1500);
    if (was) { note({ Result: 'lost' }); say('Lost the headset. It will reconnect when you are back in front of the screen.'); } else { note({ Result: 'no way through' }); help(true); say('Found the headset, but this computer can’t reach it. Still trying.'); }
  };
  mine.onconnectionstatechange = () => { if (mine.connectionState === 'failed') lost(); }; via.addEventListener('close', lost);
  mine.answered = async (sdp) => {
    cancel(timer); timer = after(lost, 15000); cancel(quiet); if (facts.Headset !== 'found') say('Found the headset. Connecting…'); note({ Headset: 'found', 'Headset offers': routes(sdp), Result: 'trying' });
    try {
      await mine.setRemoteDescription({ type: 'answer', sdp }); await line.prove(mine, via); if (pc !== mine) return; cancel(timer); was = true;
      via.addEventListener('message', (e) => { if (e.data === 'bye' && pc === mine) stop('Disconnected in the headset.'); });
      await tr.sender.replaceTrack(track); const p = tr.sender.getParameters(); if (p.encodings?.[0]) { Object.assign(p.encodings[0], { maxBitrate: MOST, maxFramerate: FASTEST, priority: 'high', networkPriority: 'high' }); p.degradationPreference = 'maintain-framerate'; tr.sender.setParameters(p).catch(() => {}); }
      saved.set(code); help(false); note({ Result: 'connected' }); say('Your screen is in the headset. Leave this tab open, and start your game.');
    } catch { lost(); }
  };
  await mine.setLocalDescription(); await gathered(mine); if (pc !== mine) return; note({ 'This computer offers': routes(mine.localDescription.sdp) }); line.send(mine.localDescription, mine.name); timer = after(offer, 6000);
}
$('form').addEventListener('submit', async (e) => {
  e.preventDefault(); if (stream) return; code = tidy($('code').value); if (!whole(code)) { say('Type the eight letters and numbers you see in the headset.'); $('code').focus(); return; }
  try { stream = await navigator.mediaDevices.getDisplayMedia({ video: { width: { max: 1920 }, height: { max: 1200 }, frameRate: { ideal: FASTEST, max: FASTEST } }, audio: false, selfBrowserSurface: 'exclude', monitorTypeSurfaces: 'include' }); } catch (x) { say(x.name === 'NotAllowedError' ? 'Nothing was shared. On a Mac that blocked it, turn on Chrome in System Settings, Privacy & Security, Screen & System Audio Recording, then open Chrome again.' : 'The screen could not be shared. Try again.'); return; }
  const [track] = stream.getVideoTracks(); track.contentHint = 'motion'; track.addEventListener('ended', () => stop()); show(true); help(false); facts = {}; note({ Service: 'not yet', Headset: 'not yet' }); say('Looking for the headset…');
  quiet = after(() => { if (facts.Service === 'reached') say('No headset is answering to this code yet. Check that the screen in the headset shows the same code. The headset sleeps when you take it off, so put it back on.'); }, 20000);
  const mine = line = link(code, 'computer', {
    state(s) { if (line !== mine) return; if (s === 'taken') { stop('This code is already sharing from another tab.'); return; } note({ Service: s === 'on' ? 'reached' : 'not reached' }); if (pc?.connectionState === 'connected') return; if (s === 'on') offer(); else say('Can’t reach the service that introduces the two. Trying again…'); },
    heard(m) { if (line === mine && m.connectionId === pc?.name && pc.signalingState === 'have-local-offer') pc.answered(m.sdp.sdp); },
  });
});
$('stop').addEventListener('click', () => stop());
// How it is going, for the details and for the tests: how many pictures a second, how big
every(async () => { if (pc?.connectionState !== 'connected') return; for (const r of (await pc.getStats()).values()) if (r.type === 'outbound-rtp' && r.kind === 'video' && r.framesPerSecond) note({ Picture: `${r.frameWidth} × ${r.frameHeight}, ${Math.round(r.framesPerSecond)} a second` }); }, 2000);
