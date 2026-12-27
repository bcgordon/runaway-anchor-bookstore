// The three times of day the street and the shop can be seen in. Each has its own light, worked out ahead of time (public/light); the bar below is the same at any hour, but its hidden room has a window.
// sky: how bright it looks. fill: how much of its light comes down between the houses, and tint its colour there. sun: which way it is, its colour times its strength, and how wide it looks. lamps: the street's own lights and the lit windows, 0 to 1. out, in: how wide your eyes open, in the street and in the shop. fog, haze: the colour of the air down the street, and how thick it is
export const TIMES = {
  day: { name: 'Daylight', sky: .8, fill: 2.5, tint: [1.1, 1, .86], sun: { dir: [.62, 1.0, .74], tone: [10.4, 9.2, 7.3], wide: .012 }, lamps: 0, out: .8, in: 1.4, fog: [1.5, 1.8, 2.2], haze: .0016 },
  evening: { name: 'Evening', sky: .34, fill: .95, lamps: 1, out: 1.55, in: 1.45, fog: [.42, .36, .44], haze: .006 },
  night: { name: 'Night', sky: .62, fill: 1, moon: [.82, .56, .16], lamps: 1, out: 1.75, in: 1.45, fog: [.03, .036, .055], haze: .006 },
};
export const ORDER = Object.keys(TIMES), FIRST = 'evening', START = 'day', DOWN = 1.45; // FIRST: the one the others are worked out from. START: what a new visitor sees. DOWN: how wide they open in the bar, and on the stairs
export const OUTSIDE = ['street', 'front', 'old', 'shop', 'doorShut', 'doorOpen', 'entryShut', 'entryOpen', 'den', 'denSeat']; // the parts that change with the hour
