// Progression systems: outfits, horses, classes, titles, the homestead
// (build / farm / craft / repair / rest), weather and the day clock.
// Everything here is real state: bonuses feed movement, combat, loot,
// crops and stamina, and it all survives in the save file.

import { VIEW_W, VIEW_H, HOMESTEAD } from "./config.js";
import { clamp, dist } from "./random.js";
import { biomeAt } from "./world.js";
import { sfx } from "./audio.js";

export const OUTFITS = [
  { id: "traveler", name: "Traveler's Cloak", color: "#3f7d8c", hood: "#2e5d6e", cape: "#c94f3d",
    hat: "hood", blade: "#dfe6ec", bonus: "+3% move speed", how: "Yours from the start",
    fx: { speed: 1.03 } },
  { id: "knight", name: "Lantern Knight Plate", color: "#8c97a8", hood: "#c9d2de", cape: "#7a2e3a",
    hat: "helm", blade: "#ffe9a8", bonus: "+2 armor, +1 sword damage", how: "Buy at any market stall (120 G)",
    fx: { armor: 2, dmg: 1, speed: 0.97 } },
  { id: "ranger", name: "Pinewood Ranger Garb", color: "#4d7d3a", hood: "#38603a", cape: "#2f4d2e",
    hat: "cap", blade: "#cfe8c0", bonus: "+10% speed, +10% XP", how: "Ring any 3 waybells",
    fx: { speed: 1.10, xp: 1.10 } },
  { id: "dune", name: "Dune Dancer Silks", color: "#d98a4a", hood: "#f2e3bc", cape: "#b8543f",
    hat: "turban", blade: "#ffd9a0", bonus: "+20% gold, stamina regen up", how: "Buy at a market stall (90 G)",
    fx: { gold: 1.20, stamina: 1.5 } },
  { id: "ember", name: "Ember Smith Apron", color: "#6e4a3a", hood: "#4c3428", cape: "#3a2e2a",
    hat: "band", blade: "#ffb03a", bonus: "+1 damage, gear wears half as fast", how: "Dropped by the first imp you best",
    fx: { dmg: 1, wear: 0.5 } },
  { id: "shrine", name: "Snowcap Shrine Robe", color: "#e8e4f2", hood: "#ffffff", cape: "#8ad4ff",
    hat: "hood", blade: "#bfe8ff", bonus: "+1 armor, +15% XP, mana regen up", how: "Ring the Snowcap Shrine Bell",
    fx: { armor: 1, xp: 1.15, mana: 1.8 } },
];

export const HORSES = [
  { id: "biscuit", name: "Biscuit", kind: "Vale pony", body: "#9a6a42", mane: "#4a3220", blanket: "#c94f3d",
    scale: 1, speed: 1, skill: "Gallop Burst", skillDesc: "Space: surge of speed, free stamina",
    how: "Waiting in the Lanternbrook paddock", fx: {} },
  { id: "gale", name: "Gale", kind: "Windrunner", body: "#e8e2d4", mane: "#8a94a8", blanket: "#3f7d8c",
    scale: 1.04, speed: 1.24, skill: "Wind Leap", skillDesc: "Space: dash forward, skims shallow water",
    how: "Pip the stablehand, after your first bell", fx: { stamina: 1.3 } },
  { id: "ember", name: "Emberhoof", kind: "Warhorse", body: "#4a3a34", mane: "#1e1814", blanket: "#7a2e3a",
    scale: 1.16, speed: 0.96, skill: "War Charge", skillDesc: "Space: charge — trampling foes takes 3 damage",
    how: "Best 10 foes; the vale sends its strongest", fx: { dmg: 1, armor: 1 } },
  { id: "frost", name: "Frostmane", kind: "Snow courser", body: "#dfe9f2", mane: "#8ad4ff", blanket: "#5b6fb8",
    scale: 1.08, speed: 1.1, skill: "Snow Veil", skillDesc: "Space: chill nearby foes, they crawl",
    how: "Ring the Snowcap Shrine Bell", fx: { xp: 1.05 } },
];

export const CLASSES = [
  { id: "knight", name: "Knight", icon: "⚔", passive: "+2 armor, +1 sword damage",
    skill: "Shield Nova (R, 20 mana)", skillDesc: "Blast foes back and raise your guard",
    fx: { armor: 2, dmg: 1 } },
  { id: "ranger", name: "Ranger", icon: "➶", passive: "+8% speed, +10% gold",
    skill: "Arrow Volley (R, 18 mana)", skillDesc: "Arrows strike the 4 nearest foes",
    fx: { speed: 1.08, gold: 1.10 } },
  { id: "alchemist", name: "Alchemist", icon: "⚗", passive: "+20% XP, crafting may yield double",
    skill: "Tonic Mist (R, 22 mana)", skillDesc: "Mend 2 hearts and refill stamina",
    fx: { xp: 1.20, craft: 0.35, mana: 1.4 } },
];

export const TITLES = [
  { id: "bellringer", name: "Bellringer", bonus: "+5% move speed", how: "Ring your first waybell",
    fx: { speed: 1.05 }, test: (s) => s.quest.rung.size >= 1 },
  { id: "slayer", name: "Vale Slayer", bonus: "+1 sword damage", how: "Best 10 foes",
    fx: { dmg: 1 }, test: (s) => s.stats.defeated >= 10 },
  { id: "farmer", name: "Homestead Farmer", bonus: "Crops grow 40% faster", how: "Harvest 5 crops",
    fx: { crop: 1.4 }, test: (s) => (s.stats.harvested || 0) >= 5 },
  { id: "crafter", name: "Master Crafter", bonus: "Gear wears half as fast", how: "Craft 5 items",
    fx: { wear: 0.5 }, test: (s) => (s.stats.crafted || 0) >= 5 },
  { id: "explorer", name: "Star Explorer", bonus: "+15% XP", how: "Gather 10 star shards",
    fx: { xp: 1.15 }, test: (s) => s.quest.shards >= 10 },
  { id: "horsefriend", name: "Horsefriend", bonus: "Horses run 10% faster", how: "Own 3 horses",
    fx: { horseSpeed: 1.10 }, test: (s) => s.player.horsesOwned.length >= 3 },
  { id: "legend", name: "Nine-Bell Legend", bonus: "+1 armor, +10% gold & XP", how: "Ring all nine waybells",
    fx: { armor: 1, gold: 1.10, xp: 1.10 }, test: (s) => s.quest.rung.size >= 9 },
];

export const CROPS = [
  { id: "wheat", name: "Golden Wheat", grow: 55, yield: "wheat", color: "#e8c95c" },
  { id: "veg", name: "Lantern Pumpkins", grow: 85, yield: "veg", color: "#e07a2e" },
  { id: "herb", name: "Moonherb Sprouts", grow: 115, yield: "herb", color: "#8ab4ff" },
];

export const BUILDINGS = [
  { id: "cottage", name: "Cottage", desc: "Rest here: full hearts, mana & armor",
    costs: [{ wood: 8, stone: 4, gold: 40 }, { wood: 14, stone: 8, gold: 90 }] },
  { id: "barn", name: "Barn & Stable", desc: "Crops +25%, horses tire slower",
    costs: [{ wood: 10, stone: 6, gold: 60 }, { wood: 16, stone: 10, gold: 120 }] },
  { id: "workshop", name: "Workshop", desc: "Free repairs, crafting may yield double",
    costs: [{ wood: 8, stone: 10, iron: 2, gold: 80 }, { wood: 12, stone: 16, iron: 5, gold: 160 }] },
];

export const RECIPES = [
  { id: "potion", name: "Mending Potion", cost: { herb: 2 }, desc: "2 moonherbs → potion (Q)" },
  { id: "stew", name: "Hearty Stew", cost: { wheat: 1, veg: 1 }, desc: "Wheat + pumpkin → meal (G: +2 hearts)" },
  { id: "tonic", name: "Lantern Tonic", cost: { herb: 1, wheat: 1 }, desc: "Herb + wheat → tonic (G: +50 mana)" },
  { id: "kit", name: "Repair Kit", cost: { wood: 1, iron: 1 }, desc: "Wood + iron → restore 60 durability" },
];

const MAT_NAMES = { wood: "Wood", stone: "Stone", iron: "Iron", wheat: "Wheat", veg: "Pumpkin", herb: "Moonherb" };

export function createProgression() {
  return {
    weather: { kind: "clear", timer: 55 },
    homestead: {
      built: { cottage: 0, barn: 0, workshop: 0 },
      plots: Array.from({ length: 6 }, () => ({ crop: null, growth: 0 })),
    },
  };
}

// Fill in progression fields for a fresh or old-save player.
export function ensurePlayer(p) {
  p.mp = p.mp ?? 60; p.maxMp = p.maxMp ?? 60;
  p.armor = p.armor ?? 0;
  p.outfit = p.outfit || "traveler";
  p.outfitsOwned = p.outfitsOwned || ["traveler"];
  p.horseId = p.horseId || "biscuit";
  p.horsesOwned = p.horsesOwned || ["biscuit"];
  p.classId = p.classId || "knight";
  p.titleId = p.titleId || null;
  p.titlesOwned = p.titlesOwned || [];
  p.durability = p.durability ?? 100;
  p.materials = Object.assign({ wood: 6, stone: 4, iron: 0, wheat: 1, veg: 1, herb: 2 }, p.materials || {});
  p.food = p.food || 0; p.tonics = p.tonics || 0; p.kits = p.kits || 0;
  p.skillCd = p.skillCd || 0; p.horseCd = p.horseCd || 0;
  p.dashT = 0; p.chargeT = 0; p.boostT = 0; p.gatherCd = 0;
  return p;
}

export const outfitOf = (s) => OUTFITS.find((o) => o.id === s.player.outfit) || OUTFITS[0];
export const horseOf = (s) => HORSES.find((h) => h.id === s.player.horseId) || HORSES[0];
export const classOf = (s) => CLASSES.find((c) => c.id === s.player.classId) || CLASSES[0];
export const titleOf = (s) => TITLES.find((t) => t.id === s.player.titleId) || null;

// One place every bonus flows through: outfit + horse + class + title
// + homestead buildings + weather.
export function bonuses(state) {
  const b = { speed: 1, horseSpeed: 1, dmg: 0, armor: 0, xp: 1, gold: 1,
    stamina: 1, mana: 1, crop: 1, wear: 1, craft: 0 };
  const parts = [outfitOf(state).fx, horseOf(state).fx, classOf(state).fx,
    titleOf(state)?.fx || {}];
  for (const fx of parts) {
    if (fx.speed) b.speed *= fx.speed;
    if (fx.horseSpeed) b.horseSpeed *= fx.horseSpeed;
    if (fx.dmg) b.dmg += fx.dmg;
    if (fx.armor) b.armor += fx.armor;
    if (fx.xp) b.xp *= fx.xp;
    if (fx.gold) b.gold *= fx.gold;
    if (fx.stamina) b.stamina *= fx.stamina;
    if (fx.mana) b.mana *= fx.mana;
    if (fx.crop) b.crop *= fx.crop;
    if (fx.wear) b.wear *= fx.wear;
    if (fx.craft) b.craft += fx.craft;
  }
  const built = state.prog?.homestead.built || {};
  if (built.barn) { b.crop *= 1 + 0.25 * built.barn; b.stamina *= 1.2; }
  if (built.workshop) b.craft += 0.25 * built.workshop;
  const w = state.prog?.weather.kind;
  b.weatherSpeed = w === "rain" ? 0.94 : w === "snow" ? 0.9 : 1;
  b.weatherCrop = w === "rain" ? 1.6 : w === "snow" ? 0.5 : 1;
  return b;
}

function floater(state, text, color = "#ffe9a8", dy = -92) {
  state.floaters.push({ x: state.player.x, y: state.player.y + dy, text, color, life: 2.2 });
}

export function unlock(state, kind, id) {
  const p = state.player;
  const list = kind === "outfit" ? p.outfitsOwned : kind === "horse" ? p.horsesOwned : p.titlesOwned;
  if (list.includes(id)) return false;
  list.push(id);
  const def = (kind === "outfit" ? OUTFITS : kind === "horse" ? HORSES : TITLES).find((d) => d.id === id);
  const label = kind === "outfit" ? `New outfit: ${def.name}! (C)`
    : kind === "horse" ? `New horse: ${def.name} the ${def.kind}! (C)`
    : `Title earned: ${def.name}! (C)`;
  floater(state, label, "#ffd23e", -110);
  state.banner = { title: label, sub: def.bonus || def.skillDesc || def.how, t: 3.2 };
  sfx.quest();
  if (kind === "title" && !p.titleId) p.titleId = id;
  checkTitles(state);
  return true;
}

export function checkTitles(state) {
  for (const t of TITLES) {
    if (!state.player.titlesOwned.includes(t.id) && t.test(state)) unlock(state, "title", t.id);
  }
}

// ---- clock & weather ------------------------------------------------

export function phaseName(tod) {
  if (tod < 0.22 || tod >= 0.82) return "Night";
  if (tod < 0.32) return "Dawn";
  if (tod < 0.68) return "Day";
  return "Dusk";
}
export function clockText(tod) {
  const mins = Math.floor(tod * 24 * 60);
  const hh = String(Math.floor(mins / 60)).padStart(2, "0");
  const mm = String(mins % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}
export const WEATHER_LABEL = {
  clear: "☀ Clear", rain: "🌧 Rain · crops thrive", snow: "❄ Snow · roads slow",
};

function rollWeather(state) {
  const biome = biomeAt(state.player.x, state.player.y);
  const r = Math.random();
  let kind = "clear";
  if (biome === "snow") kind = r < 0.55 ? "snow" : r < 0.65 ? "rain" : "clear";
  else if (biome === "desert" || biome === "ember") kind = r < 0.08 ? "rain" : "clear";
  else kind = r < 0.3 ? "rain" : r < 0.38 ? "snow" : "clear";
  state.prog.weather.kind = kind;
  state.prog.weather.timer = 50 + Math.random() * 50;
  if (kind !== "clear") floater(state, kind === "rain" ? "Rain rolls over the vale…" : "Snow begins to fall…", "#bfe8ff", -120);
}

export function updateSystems(state, dt) {
  const p = state.player;
  p.skillCd = Math.max(0, p.skillCd - dt);
  p.horseCd = Math.max(0, p.horseCd - dt);
  p.dashT = Math.max(0, p.dashT - dt);
  p.chargeT = Math.max(0, p.chargeT - dt);
  p.boostT = Math.max(0, p.boostT - dt);
  p.gatherCd = Math.max(0, p.gatherCd - dt);
  const b = bonuses(state);
  p.mp = Math.min(p.maxMp, p.mp + dt * 2.2 * b.mana);
  p.armor = Math.min(b.armor, p.armor + dt * 0.02); // guard slowly mends

  const w = state.prog.weather;
  w.timer -= dt;
  if (w.timer <= 0) rollWeather(state);

  // Crops grow with time; rain hurries them, snow stalls them.
  for (const plot of state.prog.homestead.plots) {
    if (!plot.crop || plot.growth >= 1) continue;
    const crop = CROPS.find((c) => c.id === plot.crop);
    plot.growth = Math.min(1, plot.growth + (dt / crop.grow) * b.crop * b.weatherCrop);
  }
  state.titleTimer = (state.titleTimer || 0) + dt;
  if (state.titleTimer > 4) { state.titleTimer = 0; checkTitles(state); }
}

// ---- skills ---------------------------------------------------------

export function useClassSkill(state) {
  const p = state.player;
  const cls = classOf(state);
  const cost = cls.id === "knight" ? 20 : cls.id === "ranger" ? 18 : 22;
  if (p.skillCd > 0) { floater(state, `Skill ready in ${Math.ceil(p.skillCd)}s`, "#ffffff", -80); return; }
  if (p.mp < cost) { floater(state, "Not enough mana", "#8ad4ff", -80); return; }
  p.mp -= cost;
  p.skillCd = cls.id === "knight" ? 8 : cls.id === "ranger" ? 6 : 10;
  if (cls.id === "knight") {
    state.rings.push({ x: p.x, y: p.y - 30, r: 24, life: 0.9 });
    p.armor = Math.min(bonuses(state).armor + 2, p.armor + 2);
    for (const e of state.enemies) {
      if (e.dead) continue;
      const d = dist(p.x, p.y, e.x, e.y);
      if (d < 165) {
        e.hp -= 2; e.hurt = 0.3;
        e.vx += ((e.x - p.x) / (d || 1)) * 520;
        e.vy += ((e.y - p.y) / (d || 1)) * 520;
        if (e.hp <= 0) killBySkill(state, e);
      }
    }
    floater(state, "Shield Nova!", "#ffe9a8");
    sfx.bell();
  } else if (cls.id === "ranger") {
    const foes = state.enemies.filter((e) => !e.dead && dist(p.x, p.y, e.x, e.y) < 440)
      .sort((a, b2) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b2.x, b2.y)).slice(0, 4);
    if (!foes.length) { p.mp += cost; p.skillCd = 0; floater(state, "No foes in bowshot", "#ffffff", -80); return; }
    for (const e of foes) {
      e.hp -= 2; e.hurt = 0.3;
      state.floaters.push({ x: e.x, y: e.y - 52, text: "➶ -2", color: "#cfe8c0", life: 1.4 });
      if (e.hp <= 0) killBySkill(state, e);
    }
    floater(state, "Arrow Volley!", "#cfe8c0");
    sfx.swing();
  } else {
    p.hearts = Math.min(p.maxHearts, p.hearts + 2);
    p.stamina = 100; p.hurtCd = Math.max(p.hurtCd, 0.6);
    floater(state, "Tonic Mist — mended!", "#ffb3c8");
    sfx.pickup();
  }
}

// Skill kills still pay gold and XP like sword kills.
function killBySkill(state, e) {
  if (e.dead) return;
  e.dead = true; e.respawn = 55;
  const gold = Math.round((4 + Math.random() * 8) * bonuses(state).gold);
  state.player.gold += gold;
  state.stats.defeated++;
  state.floaters.push({ x: e.x, y: e.y - 44, text: `+${gold} gold`, color: "#ffd23e", life: 1.7 });
  gainXpLocal(state, 14);
  checkTitles(state);
  if (state.stats.defeated >= 10) unlock(state, "horse", "ember");
  sfx.coin();
}

export function gainXpLocal(state, xp) {
  const p = state.player;
  p.xp += Math.round(xp * bonuses(state).xp);
  while (p.xp >= p.xpNext) {
    p.xp -= p.xpNext; p.level++;
    p.xpNext = Math.round(p.xpNext * 1.55);
    p.hearts = Math.min(p.maxHearts, p.hearts + 2);
    floater(state, `Level ${p.level}!`, "#aef29a", -78);
    sfx.levelup();
  }
}

export function useHorseSkill(state) {
  const p = state.player;
  const horse = horseOf(state);
  if (p.mode !== "horse") {
    state.banner = { title: `${horse.name}: ${horse.skill}`, sub: "Mount your horse (F), then press Space.", t: 2.2 };
    return;
  }
  if (p.horseCd > 0) { floater(state, `${horse.skill} ready in ${Math.ceil(p.horseCd)}s`, "#ffffff", -110); return; }
  p.horseCd = 10;
  if (horse.id === "biscuit") {
    p.boostT = 2.6; p.stamina = 100;
    floater(state, "Gallop Burst!", "#ffd23e", -120);
  } else if (horse.id === "gale") {
    p.dashT = 0.55; p.boostT = 1.2;
    p.vx = Math.cos(p.angle) * 780; p.vy = Math.sin(p.angle) * 780;
    floater(state, "Wind Leap!", "#bfe8ff", -120);
  } else if (horse.id === "ember") {
    p.chargeT = 1.3; p.boostT = 1.3;
    floater(state, "War Charge!", "#ffb03a", -120);
    state.shake = Math.max(state.shake, 4);
  } else {
    p.boostT = 1.6;
    for (const e of state.enemies) {
      if (!e.dead && dist(p.x, p.y, e.x, e.y) < 330) e.slowT = 4;
    }
    floater(state, "Snow Veil!", "#bfe8ff", -120);
  }
  sfx.neigh();
}

export function eatFood(state) {
  const p = state.player;
  if (p.food > 0 && p.hearts < p.maxHearts) {
    p.food--; p.hearts = Math.min(p.maxHearts, p.hearts + 2); p.stamina = 100;
    floater(state, "Hearty Stew — warm and mended", "#ffb3c8");
    sfx.pickup();
  } else if (p.tonics > 0 && p.mp < p.maxMp) {
    p.tonics--; p.mp = Math.min(p.maxMp, p.mp + 50);
    floater(state, "Lantern Tonic — mana restored", "#8ad4ff");
    sfx.pickup();
  } else if (p.kits > 0 && p.durability < 100) {
    p.kits--; p.durability = Math.min(100, p.durability + 60);
    floater(state, "Repair Kit — gear mended", "#aef29a");
    sfx.pickup();
  } else {
    state.banner = { title: "Nothing to use", sub: "Craft stew, tonics and repair kits at your homestead (H).", t: 2.4 };
  }
}

// ---- homestead actions ----------------------------------------------

function costText(cost) {
  return Object.entries(cost).map(([k, v]) => k === "gold" ? `${v} G` : `${v} ${MAT_NAMES[k]}`).join(" + ");
}
function canAfford(state, cost) {
  return Object.entries(cost).every(([k, v]) =>
    k === "gold" ? state.player.gold >= v : (state.player.materials[k] || 0) >= v);
}
function payCost(state, cost) {
  for (const [k, v] of Object.entries(cost)) {
    if (k === "gold") state.player.gold -= v;
    else state.player.materials[k] -= v;
  }
}

export function homesteadItems(state) {
  const p = state.player;
  const hs = state.prog.homestead;
  const items = [{ header: "🏡 BUILD — raise your homestead" }];
  for (const b of BUILDINGS) {
    const lvl = hs.built[b.id];
    if (lvl >= b.costs.length) {
      items.push({ label: `${b.name} Lv${lvl} — complete`, sub: b.desc, disabled: true });
    } else {
      const cost = b.costs[lvl];
      items.push({
        label: `${lvl ? "Upgrade" : "Build"} ${b.name}${lvl ? ` to Lv${lvl + 1}` : ""} — ${costText(cost)}`,
        sub: b.desc, disabled: !canAfford(state, cost),
        action: () => {
          payCost(state, cost); hs.built[b.id]++;
          state.stats.built = (state.stats.built || 0) + 1;
          floater(state, `${b.name} ${lvl ? "upgraded" : "built"}!`, "#aef29a", -130);
          sfx.chest(); checkTitles(state);
        },
      });
    }
  }
  const empty = hs.plots.filter((pl) => !pl.crop).length;
  const ready = hs.plots.filter((pl) => pl.crop && pl.growth >= 1).length;
  const growing = hs.plots.filter((pl) => pl.crop && pl.growth < 1).length;
  items.push({ header: `🌱 FARM — ${empty} empty · ${growing} growing · ${ready} ready (rain hurries crops)` });
  for (const crop of CROPS) {
    items.push({
      label: `Plant ${crop.name}`, sub: `Ready in ~${crop.grow}s of sunshine · yields ${MAT_NAMES[crop.yield]}`,
      disabled: empty === 0,
      action: () => {
        const plot = hs.plots.find((pl) => !pl.crop);
        plot.crop = crop.id; plot.growth = 0;
        floater(state, `${crop.name} planted`, "#aef29a", -110);
        sfx.pickup();
      },
    });
  }
  items.push({
    label: `Harvest ready crops (${ready})`, sub: "Gather wheat, pumpkins and moonherbs",
    disabled: ready === 0,
    action: () => {
      let n = 0;
      for (const plot of hs.plots) {
        if (plot.crop && plot.growth >= 1) {
          const crop = CROPS.find((c) => c.id === plot.crop);
          p.materials[crop.yield] += 2;
          plot.crop = null; plot.growth = 0; n++;
        }
      }
      state.stats.harvested = (state.stats.harvested || 0) + n;
      floater(state, `Harvested ${n} crop${n > 1 ? "s" : ""}!`, "#ffd23e", -120);
      sfx.coin(); checkTitles(state);
    },
  });
  items.push({ header: "⚗ CRAFT — food, medicine & gear" });
  for (const r of RECIPES) {
    items.push({
      label: `Craft ${r.name} — ${costText(r.cost)}`, sub: r.desc,
      disabled: !canAfford(state, r.cost),
      action: () => {
        payCost(state, r.cost);
        const dbl = Math.random() < bonuses(state).craft;
        const n = dbl ? 2 : 1;
        if (r.id === "potion") p.potions += n;
        if (r.id === "stew") p.food += n;
        if (r.id === "tonic") p.tonics += n;
        if (r.id === "kit") p.kits += n;
        state.stats.crafted = (state.stats.crafted || 0) + 1;
        floater(state, `${r.name} crafted${dbl ? " ×2!" : ""}`, "#aef29a", -120);
        sfx.pickup(); checkTitles(state);
      },
    });
  }
  const freeRepair = hs.built.workshop > 0;
  items.push({ header: "🔨 REPAIR & REST" });
  items.push({
    label: `Repair equipment (durability ${Math.round(p.durability)}/100)`,
    sub: freeRepair ? "Your workshop makes repairs free" : "Costs 1 Iron + 1 Wood (or build a workshop)",
    disabled: p.durability >= 100 || (!freeRepair && !canAfford(state, { iron: 1, wood: 1 })),
    action: () => {
      if (!freeRepair) payCost(state, { iron: 1, wood: 1 });
      p.durability = 100;
      floater(state, "Equipment repaired!", "#aef29a", -120);
      sfx.chest();
    },
  });
  items.push({
    label: "Rest by the campfire (+3 hours)",
    sub: "Mend hearts and mana; crops keep growing",
    action: () => rest(state, 3 / 24, 0.6),
  });
  items.push({
    label: hs.built.cottage ? "Sleep in the cottage until dawn" : "Sleep under the stars until dawn",
    sub: hs.built.cottage ? "Wake fully mended at sunrise" : "Build a cottage to wake fully mended",
    action: () => {
      const tod = state.timeOfDay;
      const delta = ((0.3 - tod) % 1 + 1) % 1 || 1;
      rest(state, delta, hs.built.cottage ? 1 : 0.7);
    },
  });
  return items;
}

function rest(state, dayFraction, mendFraction) {
  const p = state.player;
  state.timeOfDay = (state.timeOfDay + dayFraction) % 1;
  // Crops live through the hours you slept.
  const seconds = dayFraction * 420;
  for (const plot of state.prog.homestead.plots) {
    if (!plot.crop) continue;
    const crop = CROPS.find((c) => c.id === plot.crop);
    plot.growth = Math.min(1, plot.growth + (seconds / crop.grow) * bonuses(state).crop);
  }
  p.hearts = Math.min(p.maxHearts, p.hearts + Math.ceil(p.maxHearts * mendFraction));
  p.mp = Math.min(p.maxMp, p.mp + p.maxMp * mendFraction);
  p.stamina = 100;
  p.armor = bonuses(state).armor;
  rollWeather(state);
  state.banner = {
    title: `You wake — ${phaseName(state.timeOfDay)}, ${clockText(state.timeOfDay)}`,
    sub: `Weather: ${WEATHER_LABEL[state.prog.weather.kind]}. Hearts and mana mended.`,
    t: 3.2,
  };
  sfx.quest();
}

// ---- character panel items ------------------------------------------

export function characterItems(state) {
  const p = state.player;
  const items = [{ header: "👗 OUTFITS — wear what the vale gives you" }];
  for (const o of OUTFITS) {
    const owned = p.outfitsOwned.includes(o.id);
    items.push({
      label: `${p.outfit === o.id ? "● " : ""}${o.name}`,
      sub: owned ? o.bonus : `Locked — ${o.how}`,
      disabled: !owned, active: p.outfit === o.id,
      action: () => { p.outfit = o.id; floater(state, `Wearing ${o.name}`, "#ffe9a8", -110); sfx.pickup(); },
    });
  }
  items.push({ header: "🐴 HORSES — each with its own skill (Space)" });
  for (const h of HORSES) {
    const owned = p.horsesOwned.includes(h.id);
    items.push({
      label: `${p.horseId === h.id ? "● " : ""}${h.name} the ${h.kind}`,
      sub: owned ? `${h.skill}: ${h.skillDesc.replace("Space: ", "")}` : `Locked — ${h.how}`,
      disabled: !owned, active: p.horseId === h.id,
      action: () => {
        p.horseId = h.id;
        floater(state, `${h.name} is your horse now`, "#ffd23e", -120);
        sfx.neigh(); checkTitles(state);
      },
    });
  }
  items.push({ header: "⚔ CLASS — passive + active skill (R)" });
  for (const c of CLASSES) {
    items.push({
      label: `${p.classId === c.id ? "● " : ""}${c.icon} ${c.name}`,
      sub: `${c.passive} · ${c.skill}: ${c.skillDesc}`,
      active: p.classId === c.id,
      action: () => {
        p.classId = c.id; p.armor = bonuses(state).armor;
        floater(state, `You are a ${c.name} now`, "#ffe9a8", -110);
        sfx.quest();
      },
    });
  }
  items.push({ header: "🏅 TITLES — wear one, gain its blessing" });
  for (const t of TITLES) {
    const owned = p.titlesOwned.includes(t.id);
    items.push({
      label: `${p.titleId === t.id ? "● " : ""}${t.name}`,
      sub: owned ? t.bonus : `Locked — ${t.how}`,
      disabled: !owned, active: p.titleId === t.id,
      action: () => { p.titleId = t.id; floater(state, `Title: ${t.name}`, "#ffd23e", -110); sfx.quest(); },
    });
  }
  return items;
}

export function panelItems(state) {
  return state.panel?.kind === "homestead" ? homesteadItems(state) : characterItems(state);
}

// ---- drawing: panels, weather, homestead ----------------------------

function panelBox(g, x, y, w, h) {
  g.fillStyle = "rgba(34,27,18,.94)";
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill();
  g.strokeStyle = "rgba(244,232,200,.4)"; g.lineWidth = 1.8;
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.stroke();
}

export function drawPanel(g, state) {
  if (!state.panel) return;
  const items = panelItems(state);
  const p = state.player;
  const isHome = state.panel.kind === "homestead";
  const x = VIEW_W - 512, y = 24, w = 488, h = VIEW_H - 48;
  panelBox(g, x, y, w, h);
  g.textAlign = "left";
  g.fillStyle = "#ffd23e";
  g.font = "bold 25px Georgia, serif";
  g.fillText(isHome ? "🏡 Your Homestead" : "✦ Outfits · Horses · Class · Titles", x + 24, y + 40);
  g.font = "14.5px Georgia, serif";
  g.fillStyle = "rgba(244,232,200,.88)";
  const m = p.materials;
  g.fillText(isHome
    ? `🪵 ${m.wood} wood · 🪨 ${m.stone} stone · ⛏ ${m.iron} iron · 🌾 ${m.wheat} · 🎃 ${m.veg} · ❀ ${m.herb} · ${p.gold} G`
    : `${classOf(state).icon} ${classOf(state).name} · ${titleOf(state)?.name || "No title yet"} · riding ${horseOf(state).name} · wearing ${outfitOf(state).name}`,
    x + 24, y + 66);
  // Scrolling window of rows; headers are not selectable.
  const rowH = 34, top = y + 82, maxRows = Math.floor((h - 128) / rowH);
  let start = clamp(state.panel.index - Math.floor(maxRows / 2), 0, Math.max(0, items.length - maxRows));
  if (state.panel.index < start) start = state.panel.index;
  for (let i = start; i < Math.min(items.length, start + maxRows); i++) {
    const item = items[i];
    const iy = top + (i - start) * rowH;
    if (item.header) {
      g.fillStyle = "#ffd98a";
      g.font = "bold 15.5px Georgia, serif";
      g.fillText(item.header, x + 24, iy + 22);
      continue;
    }
    const selected = i === state.panel.index;
    if (selected) {
      g.fillStyle = "rgba(255,210,62,.17)";
      g.beginPath(); g.roundRect(x + 14, iy + 1, w - 28, rowH - 3, 8); g.fill();
      g.strokeStyle = "#ffd23e"; g.lineWidth = 1.8;
      g.beginPath(); g.roundRect(x + 14, iy + 1, w - 28, rowH - 3, 8); g.stroke();
    }
    g.font = "bold 15.5px Georgia, serif";
    g.fillStyle = item.disabled ? "rgba(244,232,200,.42)" : item.active ? "#aef29a" : "#fff6dd";
    g.fillText(item.label, x + 26, iy + 16);
    g.font = "12.5px Georgia, serif";
    g.fillStyle = item.disabled ? "rgba(244,232,200,.38)" : "rgba(244,232,200,.75)";
    g.fillText(item.sub || "", x + 26, iy + 30);
  }
  g.textAlign = "center";
  g.font = "14px Georgia, serif";
  g.fillStyle = "rgba(244,232,200,.8)";
  g.fillText("W/S choose · E / Enter confirm · Esc close", x + w / 2, y + h - 16);
}

// Rain streaks, snowflakes and the light they bring.
export function drawWeather(g, state, t) {
  const kind = state.prog.weather.kind;
  if (kind === "clear") return;
  if (kind === "rain") {
    g.fillStyle = "rgba(70,90,115,.16)";
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    g.strokeStyle = "rgba(180,215,245,.55)";
    g.lineWidth = 1.8; g.lineCap = "round";
    g.beginPath();
    for (let i = 0; i < 150; i++) {
      const x = ((i * 173.3 + t * 260) % (VIEW_W + 120)) - 60;
      const y = ((i * 271.7 + t * 780) % (VIEW_H + 60)) - 30;
      g.moveTo(x, y); g.lineTo(x - 7, y + 22);
    }
    g.stroke();
    g.strokeStyle = "rgba(200,230,250,.35)";
    for (let i = 0; i < 36; i++) {
      const x = (i * 331.7) % VIEW_W;
      const y = (i * 197.3) % VIEW_H;
      const r = 3 + ((t * 2.4 + i * 0.37) % 1) * 9;
      g.beginPath(); g.ellipse(x, y, r, r * 0.36, 0, 0, 7); g.stroke();
    }
  } else {
    g.fillStyle = "rgba(235,242,250,.14)";
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    for (let i = 0; i < 170; i++) {
      const x = ((i * 149.3 + Math.sin(t * 0.9 + i) * 26 + t * 24) % (VIEW_W + 40)) - 20;
      const y = ((i * 233.9 + t * (46 + (i % 5) * 13)) % (VIEW_H + 30)) - 15;
      const r = 1.8 + (i % 4) * 0.9;
      g.fillStyle = `rgba(255,255,255,${0.55 + (i % 3) * 0.18})`;
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
  }
}

// The homestead plot south-east of Lanternbrook: fence, buildings that
// appear as you raise them, crop rows, campfire and a welcome sign.
export function drawHomestead(g, state, t, night) {
  const { x: cx, y: cy } = HOMESTEAD;
  const hs = state.prog.homestead;
  // Cleared earth and a grassy yard.
  g.fillStyle = "rgba(150,180,105,.55)";
  g.beginPath(); g.ellipse(cx, cy + 10, 330, 235, 0, 0, 7); g.fill();
  g.fillStyle = "rgba(205,180,130,.8)";
  g.beginPath(); g.ellipse(cx, cy + 26, 250, 165, 0, 0, 7); g.fill();
  // Fence with a south gate.
  g.strokeStyle = "#9a7a52"; g.lineWidth = 5; g.lineCap = "round";
  for (let a = 0; a < Math.PI * 2; a += 0.09) {
    const fx = cx + Math.cos(a) * 322, fy = cy + 10 + Math.sin(a) * 228;
    if (fy > cy + 205 && Math.abs(fx - cx) < 58) continue; // the gate
    g.beginPath(); g.moveTo(fx, fy - 20); g.lineTo(fx, fy + 4); g.stroke();
  }
  g.strokeStyle = "rgba(154,122,82,.75)"; g.lineWidth = 3.4;
  g.beginPath(); g.ellipse(cx, cy + 2, 322, 228, 0, 0.25, Math.PI - 0.25); g.stroke();
  g.beginPath(); g.ellipse(cx, cy + 2, 322, 228, 0, Math.PI + 0.25, Math.PI * 2 - 0.25); g.stroke();

  drawBuilding(g, cx - 165, cy - 78, hs.built.cottage, "cottage", t, night);
  drawBuilding(g, cx + 185, cy - 105, hs.built.barn, "barn", t, night);
  drawBuilding(g, cx + 205, cy + 88, hs.built.workshop, "workshop", t, night);

  // Crop rows: soil, sprouts, then tall and golden when ready.
  hs.plots.forEach((plot, i) => {
    const px = cx - 235 + (i % 3) * 92;
    const py = cy + 78 + Math.floor(i / 3) * 74;
    g.fillStyle = "#6e5238";
    g.beginPath(); g.roundRect(px - 40, py - 26, 80, 52, 9); g.fill();
    g.strokeStyle = "rgba(60,42,26,.6)"; g.lineWidth = 2.4;
    for (let r = -1; r <= 1; r++) {
      g.beginPath(); g.moveTo(px - 34, py + r * 15); g.lineTo(px + 34, py + r * 15); g.stroke();
    }
    if (!plot.crop) {
      g.fillStyle = "rgba(244,232,200,.75)";
      g.font = "bold 12px Georgia, serif"; g.textAlign = "center";
      g.fillText("empty plot", px, py + 4);
      return;
    }
    const crop = CROPS.find((c) => c.id === plot.crop);
    const stage = plot.growth >= 1 ? 2 : plot.growth > 0.45 ? 1 : 0;
    const hgt = [13, 26, 40][stage];
    for (let s = 0; s < 7; s++) {
      const sx = px - 30 + s * 10;
      const sway = Math.sin(t * 1.8 + s * 1.3 + i) * 2.4;
      g.strokeStyle = stage === 2 ? crop.color : "#5d9a4a";
      g.lineWidth = 3.2; g.lineCap = "round";
      g.beginPath(); g.moveTo(sx, py + 14);
      g.quadraticCurveTo(sx + sway, py + 14 - hgt * 0.6, sx + sway * 1.6, py + 14 - hgt);
      g.stroke();
      if (stage === 2) {
        g.fillStyle = crop.color;
        g.beginPath(); g.arc(sx + sway * 1.6, py + 10 - hgt, crop.id === "veg" ? 7 : 4.6, 0, 7); g.fill();
      }
    }
    if (stage === 2) {
      g.fillStyle = "#ffd23e";
      g.font = "bold 13px Georgia, serif"; g.textAlign = "center";
      g.fillText("✦ ready!", px, py - 36);
    } else {
      g.fillStyle = "rgba(20,16,10,.55)";
      g.fillRect(px - 30, py - 38, 60, 6);
      g.fillStyle = "#aef29a";
      g.fillRect(px - 29, py - 37, 58 * plot.growth, 4);
    }
  });

  // Campfire, workbench and the welcome sign.
  const flick = 0.8 + Math.sin(t * 11) * 0.2;
  g.fillStyle = "#8a8f96";
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    g.beginPath(); g.arc(cx + Math.cos(a) * 24, cy + 52 + Math.sin(a) * 10, 6, 0, 7); g.fill();
  }
  const fire = g.createRadialGradient(cx, cy + 38, 2, cx, cy + 38, 54 * flick);
  fire.addColorStop(0, "rgba(255,190,90,.85)");
  fire.addColorStop(1, "rgba(255,120,40,0)");
  g.fillStyle = fire;
  g.beginPath(); g.arc(cx, cy + 38, 54 * flick, 0, 7); g.fill();
  g.fillStyle = "#ffb03a";
  g.beginPath();
  g.moveTo(cx - 11, cy + 52);
  g.quadraticCurveTo(cx - 4, cy + 22 - flick * 8, cx, cy + 8 - flick * 10);
  g.quadraticCurveTo(cx + 6, cy + 24, cx + 11, cy + 52);
  g.closePath(); g.fill();
  g.fillStyle = "#8a6a4a";
  g.fillRect(cx + 62, cy + 34, 74, 12);
  g.fillRect(cx + 68, cy + 46, 9, 26); g.fillRect(cx + 121, cy + 46, 9, 26);
  g.fillStyle = "#c9ccd2"; g.fillRect(cx + 84, cy + 22, 26, 12);
  // Sign.
  g.fillStyle = "#7a5c3e"; g.fillRect(cx - 4, cy + 168, 8, 54);
  g.fillStyle = "#c9a87a";
  g.beginPath(); g.roundRect(cx - 88, cy + 132, 176, 42, 8); g.fill();
  g.strokeStyle = "#7a5c3e"; g.lineWidth = 2.4;
  g.beginPath(); g.roundRect(cx - 88, cy + 132, 176, 42, 8); g.stroke();
  g.fillStyle = "#4a3826";
  g.font = "bold 17px Georgia, serif"; g.textAlign = "center";
  g.fillText("🏡 Homestead — H", cx, cy + 159);
  void night;
}

function drawBuilding(g, x, y, lvl, kind, t, night) {
  const names = { cottage: "Cottage plot", barn: "Barn plot", workshop: "Workshop plot" };
  if (!lvl) {
    // A staked-out foundation waiting for timber and stone.
    g.strokeStyle = "rgba(122,92,62,.85)"; g.lineWidth = 3; g.setLineDash([9, 7]);
    g.strokeRect(x - 62, y - 34, 124, 68);
    g.setLineDash([]);
    g.fillStyle = "rgba(90,66,44,.9)";
    g.font = "bold 14px Georgia, serif"; g.textAlign = "center";
    g.fillText(names[kind], x, y + 5);
    return;
  }
  const s = lvl === 2 ? 1.22 : 1;
  g.fillStyle = "rgba(30,40,25,.28)";
  g.beginPath(); g.ellipse(x, y + 42 * s, 78 * s, 16 * s, 0, 0, 7); g.fill();
  if (kind === "cottage") {
    g.fillStyle = "#f6ecd4"; g.fillRect(x - 62 * s, y - 52 * s, 124 * s, 92 * s);
    g.fillStyle = "#b8543f";
    g.beginPath();
    g.moveTo(x - 76 * s, y - 52 * s); g.lineTo(x, y - 118 * s); g.lineTo(x + 76 * s, y - 52 * s);
    g.closePath(); g.fill();
    g.fillStyle = "#7a5230"; g.fillRect(x - 12 * s, y - 6 * s, 24 * s, 46 * s);
    g.fillStyle = night > 0.3 ? "#ffd98a" : "#b8d4de";
    g.fillRect(x - 48 * s, y - 34 * s, 20 * s, 20 * s);
    g.fillRect(x + 28 * s, y - 34 * s, 20 * s, 20 * s);
    g.fillStyle = "#9a8a7a"; g.fillRect(x + 34 * s, y - 108 * s, 15 * s, 34 * s);
    smoke(g, x + 42 * s, y - 112 * s, t);
    if (lvl === 2) { // flower boxes and a lantern porch
      g.fillStyle = "#c94f6d";
      for (const dx of [-40, 36]) g.beginPath(), g.arc(x + dx * s, y - 8 * s, 5 * s, 0, 7), g.fill();
      g.fillStyle = "#ffd678"; g.beginPath(); g.arc(x + 22 * s, y - 22 * s, 6 * s, 0, 7); g.fill();
    }
  } else if (kind === "barn") {
    g.fillStyle = "#a8442f"; g.fillRect(x - 70 * s, y - 58 * s, 140 * s, 98 * s);
    g.fillStyle = "#6e4a2e";
    g.beginPath();
    g.moveTo(x - 82 * s, y - 58 * s); g.lineTo(x - 40 * s, y - 104 * s);
    g.lineTo(x + 40 * s, y - 104 * s); g.lineTo(x + 82 * s, y - 58 * s);
    g.closePath(); g.fill();
    g.fillStyle = "#5d3226"; g.fillRect(x - 30 * s, y - 34 * s, 60 * s, 74 * s);
    g.strokeStyle = "#f4ead2"; g.lineWidth = 4 * s;
    g.beginPath();
    g.moveTo(x - 30 * s, y - 34 * s); g.lineTo(x + 30 * s, y + 40 * s);
    g.moveTo(x + 30 * s, y - 34 * s); g.lineTo(x - 30 * s, y + 40 * s);
    g.stroke();
    g.fillStyle = "#e8c95c";
    g.beginPath(); g.ellipse(x + 56 * s, y + 30 * s, 22 * s, 13 * s, 0, 0, 7); g.fill();
    if (lvl === 2) { // weathervane horse
      g.strokeStyle = "#3a2e22"; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x, y - 104 * s); g.lineTo(x, y - 132 * s); g.stroke();
      g.fillStyle = "#3a2e22";
      g.beginPath(); g.ellipse(x + 6, y - 136 * s, 13, 6, 0, 0, 7); g.fill();
    }
  } else {
    g.fillStyle = "#8f8578"; g.fillRect(x - 64 * s, y - 48 * s, 128 * s, 88 * s);
    g.strokeStyle = "rgba(70,60,50,.5)"; g.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      g.beginPath(); g.moveTo(x - 64 * s, y + (-24 + i * 22) * s);
      g.lineTo(x + 64 * s, y + (-24 + i * 22) * s); g.stroke();
    }
    g.fillStyle = "#4c3e3a";
    g.beginPath();
    g.moveTo(x - 78 * s, y - 48 * s); g.lineTo(x - 20 * s, y - 96 * s);
    g.lineTo(x + 78 * s, y - 48 * s); g.closePath(); g.fill();
    g.fillStyle = "#5a4a44"; g.fillRect(x + 36 * s, y - 118 * s, 20 * s, 52 * s);
    smoke(g, x + 46 * s, y - 122 * s, t);
    const flick = 0.75 + Math.sin(t * 9) * 0.25;
    const grad = g.createRadialGradient(x - 28 * s, y + 8 * s, 3, x - 28 * s, y + 8 * s, 52 * s);
    grad.addColorStop(0, `rgba(255,170,60,${0.8 * flick})`);
    grad.addColorStop(1, "rgba(255,120,40,0)");
    g.fillStyle = grad;
    g.beginPath(); g.arc(x - 28 * s, y + 8 * s, 52 * s, 0, 7); g.fill();
    g.fillStyle = "#ffb03a"; g.fillRect(x - 44 * s, y - 10 * s, 32 * s, 50 * s);
    g.fillStyle = "#3a2e2a"; g.fillRect(x + 14 * s, y - 8 * s, 28 * s, 48 * s);
  }
}

function smoke(g, x, y, t) {
  g.fillStyle = "rgba(255,255,255,.55)";
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.32 + i * 0.33) % 1;
    g.globalAlpha = 0.42 * (1 - ph);
    g.beginPath();
    g.arc(x + ph * 18, y - ph * 46, 5 + ph * 10, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
}
