import { Kit } from './kit.js';
import { load } from './models.js';
import { shop } from './world/shop.js';
import { stairs, bar } from './world/below.js';
import { street, plate } from './world/street.js';
import { den } from './world/den.js';
import { deep } from './world/deep.js';
import { BACK, SWITCHES } from './plan.js';
import { surface } from './mats.js';

export const MODELS = 'ArmChair_01 sofa_03 dining_chair_02 potted_plant_04 pachira_aquatica_01 street_lamp_01 croissant carrot_cake tea_set_01 standing_chalkboard_01 round_wooden_table_01 round_wooden_table_02 side_table_01 lantern_chandelier_01 CashRegister_01 bronze_whale_statue food_lime_01 seadogs_compass painted_wooden_bench planter_box_01 metal_trash_can water_manhole_cover marble_bust_01 wall_clock calathea_orbifolia_01'.split(' ');
export async function shapes(density) { await load(MODELS); const k = new Kit(density); street(k); shop(k); k.at(0, 0, -BACK, 0, () => { stairs(k); bar(k); }); den(k); for (const s of SWITCHES) if (s.room !== 'shop') { k.zone = s.room; plate(k, s); } return k.pack(); }

// The room underneath, by itself: it has its own sheet of light, and is fetched when it is needed (src/deep.js)
export async function below(density) { await load(['calathea_orbifolia_01', 'tea_set_01']); const k = new Kit(density); deep(k); return k.pack(); }

export const averageOf = async (name) => { const s = await surface(name); return { rgb: s.avg }; };
