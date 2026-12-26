// The measurements everything else goes by. Metres; the street is towards +z, the shop's front wall stands at z = 0, and the bar lies under the shop.
export const SHOP = { x: 4, z: -13.2, h: 3.5 };
export const BACK = 3.2; // the shop was made this much deeper: what lies behind and under it (src/world/below.js) is drawn as it was, and moved back by this
export const FIRE = { z: -7.4, w: .82, h: .7, deep: .4 }; // the fireplace in the right-hand wall: its middle, its opening, and how far the chimney stands out
export const DOOR = { x0: -3.28, x1: -2.32, h: 2.234, open: 1.32 }; // the shelf that is a door, in the back wall
export const BOOK = { x: -2.732, y: [1.112, 1.374], z: -12.884 }; // the one that opens it
export const FRONT = { holes: [[-3.55, .62, -1.05, 2.72], [-.52, 0, .52, 2.22], [-.52, 2.34, .52, 2.72], [1.05, .62, 3.55, 2.72]] }; // the front wall's openings: two big windows, the glass door and the light over it
export const STAIRS = { x0: -3.5, land: -2.3, n: 18, tread: .26, rise: 3.4 / 18, z0: -14.75, z1: -13.55 };
export const BAR = { x: 4, y: -3.4, z0: -13.3, z1: -4.6, h: 2.95, door: [2.3, 3.3, 2.15] };
export const PAVE = -.13; // the street lies this much lower
// Each part of the place: the room its reflections come from, how bright it usually is, and the haze outside
export const ZONES = {
  street: { box: [[-30, -.13, 0], [30, 14, 13.2]], eye: [0, 1.7, 4.2], room: .5 }, shop: { box: [[-3.7, 0, -12.9], [4, 3.5, 0]], eye: [-.1, 1.6, -6], room: .5 }, doorShut: { as: 'shop' }, doorOpen: { as: 'shop' },
  stairs: { box: [[-3.5, -3.4, -14.75], [3.45, 2.55, -13.55]], eye: [-1.6, 1.0, -14.15], room: .32 }, bar: { box: [[-4, -3.4, -13.3], [4, -.45, -4.6]], eye: [.4, -1.8, -9.4], room: .5 },
};
// How to stand each player's screen: the middle of it, its turn, and its size
export const CDS = { at: [4, 0, -11.85], ry: -Math.PI / 2, screen: { p: [1.35, 1.0, .1], w: .44, tip: -.08 }, display: { p: [1.37 + .06, .88 + .052 + .018, .25 + .1805], w: .12, h: .036 } };
export const VINYL = { at: [.2, -3.4, -4.6], ry: Math.PI, disc: [.02 - .055, .66 + .1305, .27], sleeve: { p: [.575, .815, .16], w: .31, h: .31, tip: -.2606 }, deck: [.02, .72, .27] };
// The big screen in the bar: it rolls down from a case under the last beam, before the records, and faces the leather sofa. w: how wide the picture is; y: where it comes out of the case
export const ROLL = { x: .2, y: -.78, z: -5.35, w: 2.56 };
// The two tables for two in the middle of the bar: where each stands, and its chairs, turned a little towards the screen
export const PAIRS = { at: [[.45, -11.6], [.45, -9.7]], chairs: [[-.6, -.42, .66], [.6, -.42, -.66]] };
