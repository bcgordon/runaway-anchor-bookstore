// Work that can wait, done a little at a time, so that a headset never misses a picture for it.
// Call `rest` often on the way: once this bit has taken long enough it waits a moment, and the pictures go on. hurry(): somebody is waiting for it now, so the waits are as short as they get. turn(): always waits, after something that is work for the graphics chip and not for us.
const BIT = 4, GAP = 12; // in ms
export function gently() {
  let from = performance.now(), quick = false; const turn = async () => { await new Promise((ok) => setTimeout(ok, quick ? 0 : GAP)); from = performance.now(); };
  return { turn, rest: async () => { if (performance.now() - from >= BIT) await turn(); }, hurry() { quick = true; } };
}
