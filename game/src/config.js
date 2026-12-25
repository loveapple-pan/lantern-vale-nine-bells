// Lantern Vale — one hand-placed vale, five biomes, nine waybells.
// Coordinates are world pixels; the camera shows 1280x720 of them.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 5200;
export const WORLD_H = 3800;
export const SEED = 20261224;

export const START = { x: 760, y: 2050 };          // Lanternbrook gate
export const HORSE_START = { x: 965, y: 2115 };    // the stable paddock
export const BOAT_START = { x: 2050, y: 2720 };    // Ferry Dock jetty
export const HOMESTEAD = { x: 1150, y: 2380 };    // your plot south-east of Lanternbrook

// The nine waybells: ring every one, then bring the last echo home.
export const BELLS = [
  { id: "harbor",    name: "Harbor Lighthouse Bell", x: 560,  y: 3160, biome: "coast",
    hint: "South-west, where the gulls argue over the harbor light." },
  { id: "windmill",  name: "Windmill Hill Bell",     x: 1180, y: 1560, biome: "meadow",
    hint: "On the green hill above Lanternbrook, sails turning slow." },
  { id: "oak",       name: "Old Oak Circle Bell",    x: 1980, y: 1960, biome: "forest",
    hint: "Deep in the pinewood, where the old oak holds a ring of stones." },
  { id: "ferry",     name: "Ferry Dock Bell",        x: 2160, y: 2620, biome: "lake",
    hint: "By the jetty on Mirror Lake. Take the boat, mind the reeds." },
  { id: "pinewatch", name: "Pinewatch Tower Bell",   x: 2620, y: 1240, biome: "forest",
    hint: "The watchtower over the north pines; wolves den below it." },
  { id: "observatory", name: "Observatory Bell",     x: 3180, y: 760,  biome: "snow",
    hint: "Under the great brass telescope, where Keeper Ansel waits." },
  { id: "snowcap",   name: "Snowcap Shrine Bell",    x: 3920, y: 520,  biome: "snow",
    hint: "Highest shrine in the vale. Dress warm, walk the ridge road." },
  { id: "ember",     name: "Ember Forge Bell",       x: 4560, y: 1180, biome: "ember",
    hint: "At the forge under the smoking hill. Imps nest in the ash." },
  { id: "dune",      name: "Dune Caravanserai Bell", x: 4380, y: 2480, biome: "desert",
    hint: "East, where the caravans water their camels at the oasis." },
];

export const TOWNS = [
  { id: "lanternbrook", name: "Lanternbrook", x: 760, y: 2050, r: 300, roof: "#b8543f",
    blurb: "Home. Lanterns on every post, soup on every stove." },
  { id: "ferrydock", name: "Ferry Dock", x: 2160, y: 2620, r: 220, roof: "#3f7d8c",
    blurb: "Boats, nets, and the best fried perch in the vale." },
  { id: "caravanserai", name: "Dune Caravanserai", x: 4380, y: 2480, r: 240, roof: "#c98a3d",
    blurb: "Shade, dates, and news from beyond the sand." },
  { id: "emberforge", name: "Ember Forge", x: 4560, y: 1180, r: 210, roof: "#6e4a3a",
    blurb: "The smiths here shoe horses and temper bell-bronze." },
];

// Roads are the route the map draws and the dotted line follows.
export const ROADS = [
  [[760, 2050], [980, 1820], [1180, 1560], [1560, 1420], [1980, 1500], [2320, 1360], [2620, 1240], [2920, 980], [3180, 760]],
  [[760, 2050], [700, 2520], [620, 2900], [560, 3160]],
  [[760, 2050], [1240, 2080], [1680, 2020], [1980, 1960], [2380, 2140], [2620, 1240]],
  [[1980, 1960], [2080, 2320], [2160, 2620], [2620, 2760], [3300, 2680], [3920, 2580], [4380, 2480]],
  [[3180, 760], [3560, 620], [3920, 520], [4240, 820], [4560, 1180]],
  [[4560, 1180], [4520, 1820], [4380, 2480]],
  [[2620, 1240], [3200, 1500], [3900, 1420], [4560, 1180]],
];

// The river runs from the snowfield, through Mirror Lake, to the sea.
export const RIVER = [[3300, 240], [3060, 700], [2720, 1180], [2380, 1680], [2180, 2200], [2050, 2620], [1880, 3060], [1760, 3520], [1720, 3800]];
export const LAKE = { x: 1650, y: 2680, rx: 620, ry: 360 };
export const SEA_Y = 3380;
export const VOLCANO = { x: 4780, y: 560, r: 620 };

export const NPCS = [
  { name: "Keeper Ansel", role: "observatory keeper", x: 3220, y: 830, color: "#5b6fb8", town: "observatory",
    lines: ["Nine waybells, one vale. Ring them all and the road home lights itself.",
            "Follow the dotted route on your map, or wander — the vale rewards both.",
            "When the ninth bell sounds, come back to me. I will be listening."] },
  { name: "Mira the Baker", role: "baker of Lanternbrook", x: 700, y: 1980, color: "#c96f4a", town: "lanternbrook",
    lines: ["Fresh rolls! Take one for the road — the windmill hill is hungrier than it looks.",
            "Your horse is in the paddock, east gate. Press F to mount, mind the fences."] },
  { name: "Old Fenwick", role: "ferryman", x: 2100, y: 2560, color: "#3f7d8c", town: "ferrydock",
    lines: ["Boat's yours while you need her. F to board, F to step ashore.",
            "Star shards glint on the lakebed at dusk. Sail slow and look down."] },
  { name: "Sable", role: "caravan guide", x: 4320, y: 2420, color: "#c98a3d", town: "caravanserai",
    lines: ["Cross the dunes by the road stones, traveler. The sand hides scorpions.",
            "Herbs grow where the oasis water meets the shade. The healer pays well."] },
  { name: "Bram the Smith", role: "ember smith", x: 4500, y: 1120, color: "#8c4a3a", town: "emberforge",
    lines: ["Imps in the ash again. Swing with J or the mouse — they hate a good arc.",
            "Bring me gold and I will put an edge on that sword of yours."] },
  { name: "Wren", role: "healer", x: 840, y: 1960, color: "#6fae6a", town: "lanternbrook",
    lines: ["Moonherbs, ten of them, and I will brew you a tonic that mends anything.",
            "They glow pale blue after dark, near water. You will know them."] },
  { name: "Pip", role: "stablehand", x: 900, y: 2080, color: "#a8874f", town: "lanternbrook",
    lines: ["Biscuit is the fastest horse in the vale and she knows it.",
            "Hold Shift to gallop. She loves the long road east."] },
  { name: "Sister Lumen", role: "shrine keeper", x: 3880, y: 580, color: "#d9d4e8", town: "snowcap",
    lines: ["The snow remembers every footstep. Yours are welcome here.",
            "Ring the shrine bell gently. The mountain is listening back."] },
];

export const SHOP = [
  { id: "potion", name: "Mending Potion", price: 18, desc: "Drink with Q. Restores 3 hearts." },
  { id: "boots", name: "Roadrunner Boots", price: 70, desc: "Walk and sprint 18% faster, forever." },
  { id: "sword", name: "Ember-edged Sword", price: 110, desc: "Sword hits land 1 harder." },
  { id: "saddle", name: "Swift Saddle", price: 90, desc: "Biscuit gallops 22% faster." },
  { id: "heart", name: "Heart Lantern", price: 140, desc: "Carry one more heart, always lit." },
  { id: "outfit-knight", name: "Lantern Knight Plate (outfit)", price: 120, desc: "Armor and plume. Wear it with C." },
  { id: "outfit-dune", name: "Dune Dancer Silks (outfit)", price: 90, desc: "Gold loves silk. Wear it with C." },
  { id: "wood", name: "Timber Bundle ×6", price: 24, desc: "Homestead building wood." },
  { id: "stone", name: "Quarried Stone ×6", price: 30, desc: "Homestead building stone." },
];

export const ENEMY_TYPES = {
  slime: { hp: 3, speed: 62, dmg: 1, xp: 8, gold: [2, 6], r: 22, color: "#7ec850" },
  wolf:  { hp: 5, speed: 118, dmg: 1, xp: 16, gold: [4, 10], r: 24, color: "#6b7280" },
  imp:   { hp: 4, speed: 96, dmg: 1, xp: 20, gold: [6, 14], r: 20, color: "#e06a3a" },
  scorpion: { hp: 4, speed: 84, dmg: 1, xp: 18, gold: [5, 12], r: 22, color: "#c9a13d" },
  yeti:  { hp: 12, speed: 70, dmg: 2, xp: 45, gold: [16, 30], r: 34, color: "#e8eef4" },
};

export const CONTROLS = [
  ["WASD / Arrows", "walk · steer horse & boat"],
  ["Shift / Space", "sprint · horse skill"],
  ["E", "talk · ring · chest · shop · homestead"],
  ["J / Mouse click", "sword swing · chop wood & stone"],
  ["F", "mount horse · board boat · dismount"],
  ["M", "parchment map · 1–9 fast-travel"],
  ["C / H", "outfits·horses·class·titles / homestead"],
  ["R / Q / G", "class skill · potion · eat & use items"],
  ["Esc", "close panels, map and dialogue"],
];
