import low from './tunes/low-tide.mp3?url'; import lamp from './tunes/lamplight.mp3?url'; import last from './tunes/last-boat.mp3?url';
// What plays before anyone signs in: three tunes made for the first Runaway Anchor
export const TUNES = [['Low Tide', low], ['Lamplight', lamp], ['Last Boat', last]].map(([title, url]) => ({ house: true, title, by: 'House tune', ratingKey: `house-${title}`, url }));
