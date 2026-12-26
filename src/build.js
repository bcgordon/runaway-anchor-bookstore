import { Kit } from './kit.js';
import { load } from './models.js';
import { shop } from './world/shop.js';
import { stairs, bar } from './world/below.js';
import { street } from './world/street.js';
import { BACK } from './plan.js';
import { surface } from './mats.js';

export const MODELS = 'ArmChair_01 sofa_03 mid_century_lounge_chair dining_chair_02 bar_chair_round_01 potted_plant_04 calathea_orbifolia_01 pachira_aquatica_01 wine_bottles_01 street_lamp_01 covered_car croissant carrot_cake tea_set_01 standing_chalkboard_01 round_wooden_table_01 round_wooden_table_02 side_table_01 lantern_chandelier_01 CashRegister_01 Ottoman_01 lifebuoy bronze_whale_statue food_lime_01 seadogs_compass painted_wooden_bench planter_box_01 metal_trash_can water_manhole_cover marble_bust_01 wall_clock'.split(' ');
export async function shapes(density) { await load(MODELS); const k = new Kit(density); street(k); shop(k); k.at(0, 0, -BACK, 0, () => { stairs(k); bar(k); }); return k.pack(); }

export const averageOf = async (name) => { const s = await surface(name); return { rgb: s.avg }; };
