// Lantern Vale — ring the nine waybells.
// An open world in one vale: meadow, pinewood, Mirror Lake, snowcap,
// ember hill and dune sea, crossed on foot, on horseback, or by boat.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, SHOP, BELLS } from "./config.js";
import { paintTerrain, plantWorld, isWater } from "./world.js";
import {
  createPlayer, createHorse, createBoat, createNpcs, createEnemies,
  updatePlayer, updateEnemies, updateNpcs, swingSword, spawnParticles, hurtEnemy,
} from "./entities.js";
import { createQuestState, findInteraction, doInteraction, buyItem, collectPickups } from "./quests.js";
import {
  cameraFor, drawObject, drawPerson, drawHorse, drawBoat, drawEnemy,
  drawChest, drawPickup,
} from "./render.js";
import { drawHud, drawFullMap, drawDialogue, drawShop, drawBanner, drawTitle } from "./hud.js";
import { installInput, moveVector, sprinting, wasPressed, keys, mouse, endFrame } from "./input.js";
import { startAudio, sfx } from "./audio.js";
import { applyShot } from "./shots.js";
import {
  createProgression, ensurePlayer, updateSystems, useClassSkill, useHorseSkill,
  eatFood, panelItems, drawPanel, drawWeather, drawHomestead, outfitOf, horseOf,
  titleOf, bonuses,
} from "./progression.js";
import { clamp, dist } from "./random.js";

const canvas = document.getElementById("game");
const g = canvas.getContext("2d");
installInput(canvas);

const SAVE_KEY = "lantern-vale-save-v1";

function freshState() {
  return {
    screen: "title",
    world: plantWorld(),
    terrain: paintTerrain(),
    player: createPlayer(),
    horse: createHorse(),
    boat: createBoat(),
    npcs: createNpcs(),
    enemies: createEnemies(),
    quest: createQuestState(),
    prog: createProgression(),
    panel: null,
    particles: [], floaters: [], rings: [],
    banner: null, dialogue: null, shop: null, shopItems: SHOP,
    mapOpen: false, interaction: null,
    timeOfDay: 0.34, shake: 0, t: 0,
    camera: { x: 0, y: 0 }, cameraSnap: true,
    stats: { defeated: 0, distance: 0, bells: 0, harvested: 0, crafted: 0, built: 0 },
    hasSave: Boolean(localStorage.getItem(SAVE_KEY)),
    birds: Array.from({ length: 14 }, (_, i) => ({
      x: Math.random() * WORLD_W, y: Math.random() * WORLD_H,
      phase: i * 1.7, speed: 26 + Math.random() * 30,
    })),
  };
}

let state = freshState();

const params = new URLSearchParams(location.search);
const shotName = params.get("shot");
if (shotName) applyShot(state, shotName);

function saveGame() {
  if (shotName) return;
  const p = state.player;
  const data = {
    player: { x: p.x, y: p.y, hearts: p.hearts, maxHearts: p.maxHearts, gold: p.gold,
      potions: p.potions, level: p.level, xp: p.xp, xpNext: p.xpNext,
      sword: p.sword, boots: p.boots, saddle: p.saddle,
      mp: p.mp, maxMp: p.maxMp, armor: p.armor, outfit: p.outfit,
      outfitsOwned: p.outfitsOwned, horseId: p.horseId, horsesOwned: p.horsesOwned,
      classId: p.classId, titleId: p.titleId, titlesOwned: p.titlesOwned,
      durability: p.durability, materials: p.materials,
      food: p.food, tonics: p.tonics, kits: p.kits },
    rung: [...state.quest.rung],
    shards: state.quest.shards, herbs: state.quest.herbs,
    herbsDelivered: state.quest.herbsDelivered, finished: state.quest.finished,
    takenShards: state.world.shards.map((s) => s.taken),
    takenHerbs: state.world.herbs.map((h) => h.taken),
    openedChests: state.world.chests.map((c) => c.opened),
    stats: state.stats,
    prog: state.prog,
    timeOfDay: state.timeOfDay,
  };
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch { /* private mode */ }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    Object.assign(state.player, d.player);
    ensurePlayer(state.player);
    state.player.mode = "foot";
    if (d.prog) state.prog = d.prog;
    if (typeof d.timeOfDay === "number") state.timeOfDay = d.timeOfDay;
    state.quest.rung = new Set(d.rung);
    state.quest.shards = d.shards; state.quest.herbs = d.herbs;
    state.quest.herbsDelivered = d.herbsDelivered;
    state.quest.finished = d.finished;
    d.takenShards.forEach((v, i) => { if (state.world.shards[i]) state.world.shards[i].taken = v; });
    d.takenHerbs.forEach((v, i) => { if (state.world.herbs[i]) state.world.herbs[i].taken = v; });
    d.openedChests.forEach((v, i) => { if (state.world.chests[i]) state.world.chests[i].opened = v; });
    state.stats = d.stats || state.stats;
    state.cameraSnap = true;
    return true;
  } catch { return false; }
}

function nightAmount() {
  // timeOfDay 0..1: dawn .25, noon .5, dusk .75, midnight 0/1.
  const sun = Math.sin((state.timeOfDay - 0.25) * Math.PI * 2);
  return clamp(0.62 - sun * 0.85, 0, 0.82);
}

function update(dt) {
  state.t += dt;
  state.timeOfDay = (state.timeOfDay + dt / 420) % 1; // a seven-minute day
  if (state.banner) {
    state.banner.t -= dt;
    if (state.banner.t <= 0) state.banner = null;
  }
  state.shake = Math.max(0, state.shake - dt * 26);
  for (const pt of state.particles) {
    pt.life -= dt;
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += 190 * dt; pt.vx *= 0.985;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const f of state.floaters) { f.life -= dt; f.y -= 34 * dt; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  for (const r of state.rings) { r.life -= dt; r.r += 190 * dt; }
  state.rings = state.rings.filter((r) => r.life > 0);
  for (const b of state.birds) {
    b.x += b.speed * dt;
    b.y += Math.sin(state.t * 0.7 + b.phase) * 14 * dt;
    if (b.x > WORLD_W + 80) { b.x = -80; b.y = Math.random() * WORLD_H; }
  }

  if (state.screen === "title") {
    // Slow drift over the meadow road behind the title.
    const p = state.player;
    p.x = 1520 + Math.sin(state.t * 0.05) * 60;
    p.y = 1600 + Math.cos(state.t * 0.04) * 40;
    state.horse.x = p.x; state.horse.y = p.y;
    updateNpcs(state, dt);
    if (wasPressed("enter") || mouse.clicked) {
      startAudio();
      if (state.hasSave) {
        loadGame();
      } else {
        // A new journey starts at the Lanternbrook gate, not wherever
        // the title camera was drifting.
        state.player = createPlayer();
        state.horse = createHorse();
        state.boat = createBoat();
      }
      state.screen = "play";
      state.cameraSnap = true;
      if (!state.hasSave) {
        state.banner = {
          title: "Ring the nine waybells",
          sub: "Keeper Ansel waits at the Observatory, far north. The nearest bell: Windmill Hill. Follow the dotted route — or wander.",
          t: 6,
        };
      }
    } else if (wasPressed("n") && state.hasSave) {
      localStorage.removeItem(SAVE_KEY);
      state = freshState();
      startAudio();
      state.screen = "play";
      state.banner = { title: "A new journey", sub: "Nine silent bells wait across the vale.", t: 4 };
    }
    return;
  }

  updateSystems(state, dt);

  // Overlays first: panels, map, dialogue, shop pause the world.
  if (state.panel) {
    const items = panelItems(state);
    const selectable = items.map((it, i) => (it.header ? -1 : i)).filter((i) => i >= 0);
    const moveSel = (dir) => {
      let idx = selectable.indexOf(state.panel.index);
      idx = (idx + dir + selectable.length) % selectable.length;
      state.panel.index = selectable[idx];
    };
    if (wasPressed("w") || wasPressed("arrowup")) moveSel(-1);
    if (wasPressed("s") || wasPressed("arrowdown")) moveSel(1);
    if (wasPressed("e") || wasPressed("enter")) {
      const item = items[state.panel.index];
      if (item && !item.disabled && item.action) item.action();
      else if (item && item.disabled) sfx.talk();
    }
    if (wasPressed("escape") || wasPressed("c") || wasPressed("h")) state.panel = null;
    return;
  }
  if (state.mapOpen) {
    if (wasPressed("m") || wasPressed("escape")) state.mapOpen = false;
    for (let i = 1; i <= 9; i++) {
      if (!wasPressed(String(i))) continue;
      const bell = BELLS[i - 1];
      if (state.quest.rung.has(bell.id)) {
        state.player.x = bell.x + 90;
        state.player.y = bell.y + 110;
        state.player.mode = "foot";
        state.mapOpen = false;
        state.cameraSnap = true;
        state.banner = { title: bell.name, sub: "The lantern road carries you here in a blink.", t: 2.6 };
        spawnParticles(state, state.player.x, state.player.y - 30, 30, "#ffd23e", 170);
        sfx.quest();
      }
    }
    return;
  }
  if (state.dialogue) {
    if (wasPressed("e") || wasPressed("enter") || wasPressed(" ") || mouse.clicked) {
      const d = state.dialogue;
      d.index++;
      if (d.index >= d.lines.length) {
        state.dialogue = null;
        if (d.onClose) d.onClose();
      } else sfx.talk();
    }
    if (wasPressed("escape")) state.dialogue = null;
    return;
  }
  if (state.shop) {
    const items = state.shopItems;
    if (wasPressed("w") || wasPressed("arrowup")) state.shop.index = (state.shop.index + items.length - 1) % items.length;
    if (wasPressed("s") || wasPressed("arrowdown")) state.shop.index = (state.shop.index + 1) % items.length;
    for (let i = 1; i <= items.length; i++) {
      if (wasPressed(String(i))) { state.shop.index = i - 1; buyItem(state, items[i - 1]); }
    }
    if (wasPressed("e") || wasPressed("enter")) buyItem(state, items[state.shop.index]);
    if (wasPressed("escape") || wasPressed("q")) state.shop = null;
    return;
  }

  if (wasPressed("m")) { state.mapOpen = true; return; }
  if (wasPressed("c")) { state.panel = { kind: "character", index: 1 }; return; }
  if (wasPressed("h")) { state.panel = { kind: "homestead", index: 1 }; return; }

  const move = moveVector();
  updatePlayer(state, dt, move, sprinting());
  updateEnemies(state, dt);
  updateNpcs(state, dt);
  collectPickups(state);
  state.interaction = findInteraction(state);

  if (wasPressed("e") && state.interaction) doInteraction(state, state.interaction);
  if (wasPressed("j") || mouse.clicked) {
    // Aim the swing at the mouse when clicked.
    if (mouse.clicked) {
      const cam = state.camera;
      const wx = cam.x + mouse.x, wy = cam.y + mouse.y;
      state.player.angle = Math.atan2(wy - state.player.y, wx - state.player.x);
      state.player.face = wx >= state.player.x ? 1 : -1;
    }
    swingSword(state);
  }
  if (wasPressed("f")) toggleMount();
  if (wasPressed("q")) drinkPotion();
  if (wasPressed("r")) useClassSkill(state);
  if (wasPressed(" ")) useHorseSkill(state);
  if (wasPressed("g")) eatFood(state);
  // War Charge tramples foes it rides through.
  if (state.player.chargeT > 0) {
    for (const e of state.enemies) {
      if (e.dead || e.chargeHit) continue;
      if (dist(state.player.x, state.player.y, e.x, e.y) < 84) {
        e.chargeHit = true;
        setTimeout(() => { e.chargeHit = false; }, 900);
        hurtEnemy(state, e, 3, state.player.angle);
      }
    }
  }
  if (wasPressed("enter")) startAudio();

  state.saveTimer = (state.saveTimer || 0) + dt;
  if (state.saveTimer > 6) { state.saveTimer = 0; saveGame(); }
}

function toggleMount() {
  const p = state.player;
  if (p.mode === "horse") {
    p.mode = "foot";
    p.x += 44; p.y += 26;
    sfx.neigh();
    return;
  }
  if (p.mode === "boat") {
    if (!isWater(p.x, p.y) || distToBank(p.x, p.y) < 130) {
      p.mode = "foot";
      // Step to the nearest dry ground.
      for (let r = 30; r < 260; r += 26) {
        let placed = false;
        for (let a = 0; a < 6.28; a += 0.5) {
          const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
          if (!isWater(x, y)) { p.x = x; p.y = y; placed = true; break; }
        }
        if (placed) break;
      }
      sfx.splash();
    } else {
      state.banner = { title: "Too deep to step ashore", sub: "Sail closer to the bank, then press F.", t: 2.2 };
    }
    return;
  }
  const nearBoat = dist(p.x, p.y, state.boat.x, state.boat.y) < 135;
  const nearHorse = dist(p.x, p.y, state.horse.x, state.horse.y) < 120;
  // At the jetty the boat wins: Biscuit ambles after you and would
  // otherwise steal every F press on the dock.
  if (nearBoat && (!nearHorse || dist(p.x, p.y, state.boat.x, state.boat.y) <= dist(p.x, p.y, state.horse.x, state.horse.y))) {
    p.mode = "boat";
    p.x = state.boat.x; p.y = state.boat.y;
    sfx.splash();
    state.banner = { title: "The ferry boat", sub: "Sail the lake and river. F near a bank to step ashore.", t: 2.4 };
  } else if (nearHorse) {
    p.mode = "horse";
    p.x = state.horse.x; p.y = state.horse.y;
    sfx.neigh();
    state.banner = { title: `${horseOf(state).name}, away!`, sub: `Shift gallops · Space: ${horseOf(state).skill} · F dismounts.`, t: 2.4 };
  } else if (nearBoat) {
    p.mode = "boat";
    p.x = state.boat.x; p.y = state.boat.y;
    sfx.splash();
    state.banner = { title: "The ferry boat", sub: "Sail the lake and river. F near a bank to step ashore.", t: 2.4 };
  }
}

function distToBank(x, y) {
  for (let r = 20; r < 300; r += 20) {
    for (let a = 0; a < 6.28; a += 0.45) {
      if (!isWater(x + Math.cos(a) * r, y + Math.sin(a) * r)) return r;
    }
  }
  return 999;
}

function drinkPotion() {
  const p = state.player;
  if (p.potions <= 0) {
    state.banner = { title: "No potions left", sub: "Market stalls and chests keep a traveler mended.", t: 2.2 };
    return;
  }
  if (p.hearts >= p.maxHearts) return;
  p.potions--;
  p.hearts = Math.min(p.maxHearts, p.hearts + 3);
  spawnParticles(state, p.x, p.y - 40, 20, "#ffb3c8", 110);
  sfx.pickup();
}

function draw() {
  const cam = cameraFor(state);
  if (state.cameraSnap) {
    state.camera = cam;
    state.cameraSnap = false;
  } else {
    state.camera.x += (cam.x - state.camera.x) * 0.12;
    state.camera.y += (cam.y - state.camera.y) * 0.12;
  }
  const shakeX = state.shake ? (Math.random() - 0.5) * state.shake : 0;
  const shakeY = state.shake ? (Math.random() - 0.5) * state.shake : 0;
  const cx = state.camera.x + shakeX;
  const cy = state.camera.y + shakeY;
  const night = nightAmount();
  const t = state.t;

  g.clearRect(0, 0, VIEW_W, VIEW_H);
  // Terrain window (pre-rendered at half scale).
  g.drawImage(state.terrain, cx * 0.5, cy * 0.5, VIEW_W * 0.5, VIEW_H * 0.5, 0, 0, VIEW_W, VIEW_H);

  g.save();
  g.translate(-cx, -cy);

  // Pickups under everything standing.
  for (const s of state.world.shards) {
    if (!s.taken && onScreen(s.x, s.y, cx, cy)) drawPickup(g, s, "shard", t, night);
  }
  for (const h of state.world.herbs) {
    if (!h.taken && onScreen(h.x, h.y, cx, cy)) drawPickup(g, h, "herb", t, night);
  }

  // Painter's sort: scenery, chests, people, foes by their feet.
  const drawables = [];
  drawables.push({ y: 2380 - 240, fn: () => drawHomestead(g, state, t, night) });
  for (const o of state.world.objects) {
    if (onScreen(o.x, o.y, cx, cy, 340)) drawables.push({ y: o.y, fn: () => drawObject(g, o, state, t, night) });
  }
  for (const c of state.world.chests) {
    if (onScreen(c.x, c.y, cx, cy)) drawables.push({ y: c.y, fn: () => drawChest(g, c, t) });
  }
  for (const n of state.npcs) {
    if (!onScreen(n.x, n.y, cx, cy)) continue;
    drawables.push({
      y: n.y,
      fn: () => {
        drawPerson(g, n.x, n.y, {
          face: n.face, phase: n.phase, moving: n.moving,
          color: n.color, hood: n.color, swing: 0,
        });
      },
    });
  }
  for (const e of state.enemies) {
    if (e.dead || !onScreen(e.x, e.y, cx, cy)) continue;
    drawables.push({ y: e.y, fn: () => drawEnemy(g, e, t) });
  }
  const p = state.player;
  if (p.mode !== "horse") {
    drawables.push({ y: state.horse.y, fn: () => drawHorse(g, state.horse, false, horseOf(state)) });
  }
  if (p.mode !== "boat") {
    drawables.push({ y: state.boat.y, fn: () => drawBoat(g, state.boat, t) });
  }
  drawables.push({
    y: p.y + 2,
    fn: () => {
      if (p.mode === "horse") {
        drawHorse(g, state.horse, true, horseOf(state));
        drawPerson(g, p.x, p.y - 58, {
          face: p.face, phase: p.walkPhase, moving: false,
          outfit: outfitOf(state), swing: p.swing > 0 ? p.swing : 0,
          hurt: p.hurtCd > 0.55,
        });
      } else if (p.mode === "boat") {
        drawBoat(g, state.boat, t);
        drawPerson(g, p.x - 14, p.y - 6, {
          face: p.face, phase: p.walkPhase, moving: false,
          outfit: outfitOf(state), swing: 0, hurt: p.hurtCd > 0.55,
        });
      } else {
        const moving = Math.hypot(p.vx, p.vy) > 26;
        drawPerson(g, p.x, p.y, {
          face: p.face, phase: p.walkPhase, moving,
          outfit: outfitOf(state),
          swing: p.swing > 0 ? p.swing : 0, hurt: p.hurtCd > 0.55,
        });
      }
      // Worn title rides above the traveler.
      const worn = titleOf(state);
      if (worn) {
        const ty = p.y - (p.mode === "horse" ? 176 : 118);
        g.font = "bold 13.5px Georgia, serif";
        g.textAlign = "center";
        const tw = g.measureText(`🏅 ${worn.name}`).width + 20;
        g.fillStyle = "rgba(38,30,20,.72)";
        g.beginPath(); g.roundRect(p.x - tw / 2, ty - 15, tw, 23, 8); g.fill();
        g.fillStyle = "#ffd23e";
        g.fillText(`🏅 ${worn.name}`, p.x, ty + 1);
      }
      // Traveler's lantern glow.
      if (night > 0.12) {
        const grad = g.createRadialGradient(p.x, p.y - 40, 4, p.x, p.y - 40, 190);
        grad.addColorStop(0, `rgba(255,214,120,${0.3 * night})`);
        grad.addColorStop(1, "rgba(255,214,120,0)");
        g.fillStyle = grad;
        g.beginPath(); g.arc(p.x, p.y - 40, 190, 0, 7); g.fill();
      }
    },
  });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();

  // NPC name tags ride on top of the painter's sort, so a bell tower
  // or roof in front never clips a name in half.
  for (const n of state.npcs) {
    if (!onScreen(n.x, n.y, cx, cy)) continue;
    if (dist(state.player.x, state.player.y, n.x, n.y) >= 300 && shotName !== "town") continue;
    g.font = "bold 14px Georgia, serif";
    g.textAlign = "center";
    const w = g.measureText(n.name).width + 18;
    g.fillStyle = "rgba(38,30,20,.72)";
    g.beginPath(); g.roundRect(n.x - w / 2, n.y - 116, w, 24, 8); g.fill();
    g.fillStyle = "#ffe9a8";
    g.fillText(n.name, n.x, n.y - 99);
  }

  // Bell rings, particles, floaters.
  for (const r of state.rings) {
    g.strokeStyle = `rgba(255,210,62,${clamp(r.life, 0, 1) * 0.8})`;
    g.lineWidth = 5;
    g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * 0.42, 0, 0, 7); g.stroke();
  }
  for (const pt of state.particles) {
    g.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
    g.fillStyle = pt.color;
    g.beginPath(); g.arc(pt.x, pt.y, pt.r, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  g.font = "bold 17px Georgia, serif";
  g.textAlign = "center";
  for (const f of state.floaters) {
    g.globalAlpha = clamp(f.life, 0, 1);
    g.fillStyle = "rgba(30,24,16,.75)";
    g.fillText(f.text, f.x + 1.5, f.y + 1.5);
    g.fillStyle = f.color;
    g.fillText(f.text, f.x, f.y);
  }
  g.globalAlpha = 1;

  // Birds by day, fireflies by night.
  if (night < 0.55) {
    g.strokeStyle = "rgba(40,50,60,.75)";
    g.lineWidth = 2.6; g.lineCap = "round";
    for (const b of state.birds) {
      if (!onScreen(b.x, b.y, cx, cy)) continue;
      const flap = Math.sin(t * 9 + b.phase) * 6;
      g.beginPath();
      g.moveTo(b.x - 11, b.y - flap);
      g.quadraticCurveTo(b.x - 3, b.y + 3, b.x, b.y);
      g.quadraticCurveTo(b.x + 3, b.y + 3, b.x + 11, b.y - flap);
      g.stroke();
    }
  } else {
    for (let i = 0; i < 46; i++) {
      const fx = cx + ((i * 173.3 + Math.sin(t * 0.6 + i * 2.1) * 60) % VIEW_W);
      const fy = cy + ((i * 97.7 + Math.cos(t * 0.5 + i * 1.7) * 44) % VIEW_H);
      const tw = 0.35 + Math.abs(Math.sin(t * 1.8 + i * 2.4)) * 0.65;
      g.fillStyle = `rgba(255,240,160,${0.75 * tw})`;
      g.beginPath(); g.arc(fx, fy, 2.4, 0, 7); g.fill();
    }
  }
  g.restore();

  // Day / dusk / night wash, plus stars and a low sun or moon.
  drawSkyWash(night);
  drawWeather(g, state, t);

  if (state.screen === "title") {
    drawTitle(g, state, t);
    return;
  }
  if (!state.mapOpen) drawHud(g, state, t);
  drawBanner(g, state);
  if (state.mapOpen) drawFullMap(g, state, t);
  drawDialogue(g, state);
  drawShop(g, state);
  drawPanel(g, state);
  if (state.player.dead > 0) {
    g.fillStyle = `rgba(20,16,24,${clamp(1 - state.player.dead / 2.6, 0, 0.75)})`;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function onScreen(x, y, cx, cy, pad = 160) {
  return x > cx - pad && x < cx + VIEW_W + pad && y > cy - pad && y < cy + VIEW_H + pad;
}

function drawSkyWash(night) {
  const tod = state.timeOfDay;
  // Golden hour tint near dawn and dusk.
  const dusk = Math.exp(-Math.pow((tod - 0.72) / 0.07, 2)) + Math.exp(-Math.pow((tod - 0.28) / 0.07, 2));
  if (dusk > 0.04) {
    g.fillStyle = `rgba(255,150,70,${0.16 * Math.min(1, dusk)})`;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (night > 0.02) {
    g.fillStyle = `rgba(16,24,54,${night * 0.52})`;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    // Stars.
    for (let i = 0; i < 130; i++) {
      const sx = (i * 197.3) % VIEW_W;
      const sy = (i * 89.1) % (VIEW_H * 0.3);
      const tw = 0.4 + Math.abs(Math.sin(state.t * 1.4 + i)) * 0.6;
      g.fillStyle = `rgba(255,255,255,${night * tw})`;
      g.fillRect(sx, sy, 2, 2);
    }
    // Moon.
    const mx = VIEW_W - 180, my = 92;
    const grad = g.createRadialGradient(mx, my, 8, mx, my, 90);
    grad.addColorStop(0, `rgba(240,244,255,${0.5 * night})`);
    grad.addColorStop(1, "rgba(240,244,255,0)");
    g.fillStyle = grad;
    g.beginPath(); g.arc(mx, my, 90, 0, 7); g.fill();
    g.fillStyle = `rgba(244,246,255,${night})`;
    g.beginPath(); g.arc(mx, my, 27, 0, 7); g.fill();
    g.fillStyle = `rgba(190,200,220,${night * 0.7})`;
    g.beginPath(); g.arc(mx - 9, my - 6, 6, 0, 7); g.arc(mx + 10, my + 9, 4.4, 0, 7); g.fill();
  }
  // Vignette.
  const vg = g.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(10,14,18,.34)");
  g.fillStyle = vg;
  g.fillRect(0, 0, VIEW_W, VIEW_H);
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  update(dt);
  draw();
  endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for the maker's own play-testing in the console.
window.lanternVale = { get state() { return state; } };
void keys;
