// The measurements everything else goes by. Metres; the street is towards +z, the shop's front wall stands at z = 0, and the bar lies under the shop.
export const SHOP = { x: 4, z: -13.2, h: 3.5 };
export const BACK = 3.2; // the shop was made this much deeper: what lies behind and under it (src/world/below.js) is drawn as it was, and moved back by this
export const FIRE = { z: -7.4, w: .82, h: .7, deep: .4 }; // the fireplace in the right-hand wall: its middle, its opening, and how far the chimney stands out
export const HEARTHS = { shop: [[4, 0, -7.4], -Math.PI / 2], den: [[-8.3, -3.39, -5.575], Math.PI / 2] }; // where the flames are, and which way they face
export const DOOR = { x0: -3.28, x1: -2.32, h: 2.234, open: 1.32 }; // the shelf that is a door, in the back wall
export const BOOK = { x: -2.732, y: [1.112, 1.374], z: -12.884 }; // the one that opens it
export const FRONT = { holes: [[-3.55, .62, -1.05, 2.72], [-.52, 0, .52, 2.22], [-.52, 2.34, .52, 2.72], [1.05, .62, 3.55, 2.72]] }; // the front wall's openings: two big windows, the glass door and the light over it
// The glass door in the middle of it: it hangs on the left, seen from the street, and swings into the shop. x, w, h: its left edge, and how wide and high it is; open: how far it swings; lever: the middle of its handle, how far that turns, and how high it is
export const ENTRY = { x: -.514, w: 1.028, h: 2.202, open: 1.53, lever: { x: .462, y: 1.02, turn: .62 } };
export const STAIRS = { x0: -3.5, land: -2.3, n: 18, tread: .26, rise: 3.4 / 18, z0: -14.75, z1: -13.55 };
export const BAR = { x: 4, y: -3.4, z0: -13.3, z1: -4.6, h: 2.95, door: [2.3, 3.3, 2.15] };
export const PAVE = -.13; // the street lies this much lower
// Each part of the place: the room its reflections come from, how bright it usually is, and the haze outside
export const ZONES = {
  street: { box: [[-60, -.13, 0], [60, 50, 100]], eye: [0, 1.7, 4.2], room: .5 }, shop: { box: [[-3.7, 0, -12.9], [4, 3.5, 0]], eye: [-.1, 1.6, -6], room: .5 }, front: { as: 'street' }, old: { as: 'street' }, doorShut: { as: 'shop' }, doorOpen: { as: 'shop' }, entryShut: { as: 'street' }, entryOpen: { as: 'shop' }, den: { box: [[-8.3, -3.4, -8], [-4.14, -.9, -3.3]], eye: [-6.2, -1.95, -5.7], room: .5 }, denSeat: { as: 'den' }, denShut: { as: 'bar' }, denOpen: { as: 'den' }, denGap: { as: 'bar' },
  stairs: { box: [[-3.5, -3.4, -14.75], [3.45, 2.55, -13.55]], eye: [-1.6, 1.0, -14.15], room: .32 }, bar: { box: [[-4, -3.4, -13.3], [4, -.45, -4.6]], eye: [.4, -1.8, -9.4], room: .5 },
};
// How to stand each player's screen: the middle of it, its turn, and its size
export const CDS = { at: [4, 0, -11.85], ry: -Math.PI / 2, screen: { p: [1.35, 1.0, .1], w: .44, tip: -.08 }, drawer: { p: [1.265, .9664, .475], far: .11 }, display: { p: [1.37 + .06, .88 + .052 + .018, .25 + .1805], w: .12, h: .036 } };
// The two shelves over it, with an album in every place. size: of one. gap: from one to the next. up: where each shelf's stand, and how far they lean. sheet: how their covers lie on the picture of them all: across, down, dots each. plate: the button that shuffles them
export const RACK = { size: .228, gap: .27, from: .27, across: 9, up: [1.654, 2.004], z: .152, lean: .16, sheet: [6, 3, 320], plate: { at: [1.35, 1.49, 0], w: .27, h: .09 } };
// The other CD player, by the desk in the room behind the bar. Its screen is turned to the desk chair. deep, wide, high: the cabinet it stands on
export const CDS2 = { at: [-4.8, -3.4, -7.97], ry: 0, wide: 1.04, deep: .44, high: .78, screen: { p: [0, .892, .19], w: .56, tip: -.06, ry: -.6 }, drawer: { p: [-.085, .8664, .475], far: .11 }, display: { p: [.08, .85, .4305], w: .12, h: .036 } };
export const CRATE = { at: [-.46, .675, .405], tip: -.17, card: { p: [0, .4, -.3], w: .35, tip: -.2 } }; // beside the turntable, measured like it: where the front sleeve stands
export const VINYL = { at: [.2, -3.4, -4.6], ry: Math.PI, disc: [.02 - .055, .66 + .1305, .27], sleeve: { p: [.575, .815, .16], w: .31, h: .31, tip: -.2606 }, deck: [.02, .72, .27] };
// The big screen in the bar: it lives inside the last beam, before the records, and comes out of a slot in its underside, facing the leather sofa. w: how wide the picture is; y: the underside of the beam; slot: how long and how wide the slot is
export const ROLL = { x: .2, y: -.65, z: -5.35, w: 2.56, slot: [2.67, .034] };
// What brings it down: the marble head on the low bookcase. It looks at the sofa; turn it to the screen and the screen comes. ry: which way it looks at rest, turn: how far it turns
export const HEAD = { at: [3.83, -2.24, -5.62], ry: -2.13, turn: .64, s: .95 };
// The two tables for two in the middle of the bar: where each stands, and its chairs. They stand square to the bar, a chair on the bar's side and one across from it, halfway between the stools and the booths, with the same room (85 cm) before the first, between the two and after the second
export const PAIRS = { at: [[.58, -10.972], [.58, -9.42]], chairs: [[-.73, 0, Math.PI / 2], [.73, 0, -Math.PI / 2]] };
// The two leather chairs under the books, by the way in: [x, z, turn] of each, the table between them and how high it is, and how wide the panels are that they stand against
export const NOOK = { x: .05, wide: 2.64, chairs: [[-.75, -12.7, .12], [.85, -12.7, -.12]], table: [.05, -12.34], high: .58 };
// The stained-glass lamp on that table, which is yours to set: the middle of its shade
export const GLASS = { at: [.05, -2.38, -12.38] };
// The computer itself: a small case on the desk, under that screen, with a light on it. It is pressed to wire yours in. at: the middle of its foot, measured on the desk; size: across, up and deep; light: the lamp on its front
export const CASE = { at: [-6.35, .74, -7.8], size: [.3, .056, .19], light: [.115, .03, .0965] };
// Where the hour is chosen: a small brass plate by the door, outside and in. at: its middle
export const HOURS = [{ at: [.79, 1.42, .212], ry: 0, w: .13, h: .34 }, { at: [.7, 1.42, -.14], ry: Math.PI, w: .13, h: .34 }];
// Where the lamps of a room are chosen (src/lights.js): the same kind of plate beside it, one by the way into the bar, one by the door of the room behind it, and a small one that lies on the table between the leather chairs. room: whose lamps; tip: how far it leans back
export const SWITCHES = [{ room: 'shop', at: [.87, 1.42, -.14], ry: Math.PI, w: .13, h: .34 }, { room: 'bar', at: [3.62, -1.98, -13.3], ry: 0, w: .13, h: .45 }, { room: 'den', at: [-4.14, -2.03, -4.78], ry: -Math.PI / 2, w: .13, h: .45 }, { room: 'bar', at: [.05, -2.807, -12.512], ry: Math.PI, tip: -Math.PI / 2 + .3, w: .2, h: .05 }];
// Where you ask a friend over (src/friends.js): a small screen on the wall over those plates, as high as your eyes. w: how wide it is
export const FRIENDS = { shop: { at: [.785, 1.745, -.143], ry: Math.PI, w: .32 }, bar: { at: [3.73, -1.6, -13.297], ry: 0, w: .36 }, den: { at: [-4.143, -1.63, -4.69], ry: -Math.PI / 2, w: .36 } };
// What the window of that room looks out on: Fifth Avenue and the park, seen from here, kept as one wide picture for each time of day (tools/view.mjs). wide, low, high: how much of it, in degrees
export const OUTLOOK = { from: [-2.4, 8, 1.0], wide: 170, low: -52, high: 48 };
// ---- the hidden room beyond the wall of records. Its door is the middle of that wall: it sinks back, then runs aside on a brass rail. z0, z1, h: the doorway. back, side: how far it goes
export const DEN = { x0: -8.3, x1: -4.14, z0: -8, z1: -3.9, y: -3.4, h: 2.5 };
export const GATE = { z0: -6.025, z1: -5.125, h: 2.164, x0: -4.14, x1: -3.64, back: .53, side: .95 };
// What opens it: the brass anchor over the records. at: its middle; turn: how far round it goes
export const ANCHOR = { at: [.2, -1.48, -4.69], turn: Math.PI / 2 };
export const HEARTH = { z: -5.575, w: .84, h: .66, deep: .42 }; // the fire in there, across from the doorway
// The desk, the picture of your computer over it, and the chair. w: how wide the picture can be; out: how far it hangs from the wall
export const DESK = { x: -6.35, z: -7.15, w: 1.9, h: .74, chair: -6.62, screen: { y: -2.1, z: -7.93, w: 1.52, h: .95 } };
// Two wingback chairs for company, turned toward each other, one of them in the corner inside the door, looking at the fire: [x, z, turn] of each. table: what stands between them, near the first, so that there is a way through to the seat in the window
export const COMPANY = { chairs: [[-4.7, -4.62, -1.77], [-6.86, -4.7, 1.8]], table: [-5.7, -4.66] };
// The window with the seat in it: its two sides, how deep it is, the height of the seat, and the opening for the glass
export const SILL = { a: -7.35, b: -5.25, deep: .56, seat: .46, foot: .82, top: 2.0 };
// ---- the room under that one. The desk chair stands on a square of the floor that sinks, and comes down in a small chamber behind two paper screens; beyond them is a round room with the sea in front of it.
// HATCH: the square, and the button in the desk. DEEP: x: its middle; y: its floor; front: where the screens stand; zc, r: the middle of the round part, and how far off the glass is; foot, top: of the glass; h: the ceiling. bay: the chamber: half its width, its back wall, its ceiling
export const HATCH = { x0: -6.82, x1: -5.88, z0: -7.1, z1: -6.21, jewel: [-5.83, -2.66, -7.235] };
export const DEEP = { x: -6.35, y: -8, front: -7.75, zc: -12.2, r: 4.5, foot: .3, top: 3.2, h: 3.5, bay: { w: 1.12, back: -5.75, h: 2.75 }, jewel: [-5.66, -7.2, -6.95], bowl: [-6.35, -7.76, -14.05], mats: [-7.25, -5.45], matz: -12.75, mat: [1.05, 2.2] };
// CDS3: the CD player, on a low bench against the wall on your right as you look out to sea
export const CDS3 = { at: [-1.91, -8, -10.62], ry: -Math.PI / 2, wide: 1.04, deep: .42, high: .3, screen: { p: [0, .412, .19], w: .56, tip: -.14 }, drawer: { p: [-.085, .3864, .475], far: .11 }, display: { p: [.08, .37, .4305], w: .12, h: .036 } };
export const DEEP_ZONES = { deep: { box: [[-10.85, -8, -16.7], [-1.85, -4.5, -7.75]], eye: [-6.35, -6.6, -11.2], room: .5 }, deepSeat: { as: 'deep' }, deepScreen: { as: 'deep' } };
