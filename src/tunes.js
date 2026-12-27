import still from './tunes/still-water.mp3?url'; import low from './tunes/low-tide.mp3?url'; import lamp from './tunes/lamplight.mp3?url'; import last from './tunes/last-boat.mp3?url';
// What plays before anyone signs in: three tunes made for the first Runaway Anchor, and a slow one of our own for the room underneath (tools/stillwater.mjs)
export const TUNES = [['Low Tide', low], ['Lamplight', lamp], ['Last Boat', last], ['Still Water', still]].map(([title, url]) => ({ house: true, title, by: 'House tune', ratingKey: `house-${title}`, url }));
