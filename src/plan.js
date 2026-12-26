// The measurements everything else goes by. Metres; the street is towards +z, the shop's front wall stands at z = 0, and the bar lies under the shop.
export const SHOP = { x: 4, z: -10, h: 3.5 };
export const DOOR = { x0: -3.28, x1: -2.32, h: 2.234, open: 1.32 }; // the shelf that is a door, in the back wall
export const BOOK = { x: -2.732, y: [1.112, 1.374], z: -9.684 }; // the one that opens it
export const FRONT = { holes: [[-3.55, .62, -1.05, 2.72], [-.52, 0, .52, 2.22], [-.52, 2.34, .52, 2.72], [1.05, .62, 3.55, 2.72]] }; // the front wall's openings: two big windows, the glass door and the light over it
export const STAIRS = { x0: -3.5, land: -2.3, n: 18, tread: .26, rise: 3.4 / 18, z0: -11.55, z1: -10.35 };
export const BAR = { x: 4, y: -3.4, z0: -10.1, z1: -1.4, h: 2.95, door: [2.3, 3.3, 2.15] };
export const PAVE = -.13; // the street lies this much lower
// Each part of the place: the room its reflections come from, how bright it usually is, and the haze outside
export const ZONES = {
  street: { box: [[-30, -.13, 0], [30, 14, 13.2]], eye: [0, 1.7, 4.2], room: .2 }, shop: { box: [[-3.7, 0, -9.7], [4, 3.5, 0]], eye: [-.1, 1.6, -4.6], room: .5 }, doorShut: { as: 'shop' }, doorOpen: { as: 'shop' },
  stairs: { box: [[-3.5, -3.4, -11.55], [3.45, 2.55, -10.35]], eye: [-1.6, 1.0, -10.95], room: .32 }, bar: { box: [[-4, -3.4, -10.1], [4, -.45, -1.4]], eye: [.4, -1.8, -6.2], room: .5 },
};
// How to stand each player's screen: the middle of it, its turn, and its size
export const CDS = { at: [4, 0, -8.65], ry: -Math.PI / 2, screen: { p: [1.35, 1.0, .1], w: .44, tip: -.08 }, display: { p: [1.37 + .06, .88 + .052 + .018, .25 + .1805], w: .12, h: .036 } };
export const VINYL = { at: [.2, -3.4, -1.4], ry: Math.PI, disc: [.02 - .055, .66 + .1305, .27], sleeve: { p: [.575, .815, .16], w: .31, h: .31, tip: -.2606 }, deck: [.02, .72, .27] };
