// Living things: the traveler, Biscuit the horse, the ferry boat,
// townsfolk with somewhere to be, and the vale's less friendly residents.

import { WORLD_W, WORLD_H, START, HORSE_START, BOAT_START, NPCS, ENEMY_TYPES, BELLS, HOMESTEAD } from "./config.js";
import { bonuses, horseOf, ensurePlayer, unlock, checkTitles } from "./progression.js";
import { isWater, biomeAt, SOLID_KINDS, SOLID_RADIUS } from "./world.js";
import { makeRng, clamp, dist } from "./random.js";
import { sfx } from "./audio.js";

export function createPlayer() {
  return ensurePlayer({
    x: START.x, y: START.y, vx: 0, vy: 0, face: 1, angle: 0,
    hearts: 5, maxHearts: 5, stamina: 100, gold: 24, potions: 1,
    level: 1, xp: 0, xpNext: 60, sword: 1, boots: false, saddle: false,
    mode: "foot", // foot | horse | boat
    walkPhase: 0, swing: 0, swingCd: 0, hurtCd: 0, dead: 0,
  });
}

export function createHorse() {
  return { x: HORSE_START.x, y: HORSE_START.y, face: -1, phase: 0, graze: 0 };
}

export function createBoat() {
  return { x: BOAT_START.x, y: BOAT_START.y, angle: -0.5, wake: 0 };
}

export function createNpcs() {
  const rng = makeRng(991);
  return NPCS.map((n) => ({
    ...n, homeX: n.x, homeY: n.y, tx: n.x, ty: n.y,
    wait: rng() * 4, phase: rng() * 6.28, face: 1, moving: false,
  }));
}

const SPAWN_ZONES = [
  { type: "slime", x: 1300, y: 1900, r: 420, n: 5 },
  { type: "slime", x: 900, y: 2700, r: 380, n: 4 },
  { type: "wolf", x: 2400, y: 1400, r: 520, n: 5 },
  { type: "wolf", x: 1900, y: 1750, r: 420, n: 4 },
  { type: "imp", x: 4520, y: 950, r: 460, n: 6 },
  { type: "scorpion", x: 4100, y: 2250, r: 520, n: 5 },
  { type: "scorpion", x: 4620, y: 2720, r: 420, n: 4 },
  { type: "yeti", x: 3720, y: 620, r: 420, n: 3 },
  { type: "slime", x: 3000, y: 2400, r: 460, n: 4 },
];

export function createEnemies() {
  const rng = makeRng(4242);
  const out = [];
  for (const z of SPAWN_ZONES) {
    for (let i = 0; i < z.n; i++) {
      const a = rng() * 6.28, r = rng() * z.r;
      const x = clamp(z.x + Math.cos(a) * r, 80, WORLD_W - 80);
      const y = clamp(z.y + Math.sin(a) * r, 80, WORLD_H - 200);
      if (isWater(x, y)) continue;
      const t = ENEMY_TYPES[z.type];
      out.push({
        type: z.type, x, y, homeX: x, homeY: y, hp: t.hp, maxHp: t.hp,
        vx: 0, vy: 0, phase: rng() * 6.28, face: 1, hurt: 0, wander: rng() * 3,
        tx: x, ty: y, dead: false, respawn: 0,
      });
    }
  }
  return out;
}

// Push a circle out of solid scenery and the world's edge.
export function collide(state, e, radius, canSwim) {
  e.x = clamp(e.x, 50, WORLD_W - 50);
  e.y = clamp(e.y, 60, WORLD_H - 40);
  if (!canSwim && isWater(e.x, e.y)) {
    // Slide back toward the bank along the last step.
    e.x -= e.vx * 0.05; e.y -= e.vy * 0.05;
    if (isWater(e.x, e.y)) { e.x -= e.vx * 0.12; e.y -= e.vy * 0.12; }
  }
  if (state.prog) {
    const built = state.prog.homestead.built;
    const spots = [[-165, -78, built.cottage], [185, -105, built.barn], [205, 88, built.workshop]];
    for (const [dx, dy, lvl] of spots) {
      if (!lvl) continue;
      const bx = HOMESTEAD.x + dx, by = HOMESTEAD.y + dy + 30;
      const ddx = e.x - bx, ddy = e.y - by;
      const rr = 62 + radius, d2 = ddx * ddx + ddy * ddy;
      if (d2 < rr * rr && d2 > 0.01) {
        const d = Math.sqrt(d2);
        e.x = bx + (ddx / d) * rr;
        e.y = by + (ddy / d) * rr * 0.82;
      }
    }
  }
  for (const o of state.world.objects) {
    if (!SOLID_KINDS.has(o.kind)) continue;
    const dx = e.x - o.x, dy = e.y - o.y;
    if (Math.abs(dx) > 120 || Math.abs(dy) > 120) continue;
    const rr = (SOLID_RADIUS[o.kind] || 16) * (o.s || 1) + radius;
    const d2 = dx * dx + dy * dy;
    if (d2 < rr * rr && d2 > 0.01) {
      const d = Math.sqrt(d2);
      e.x = o.x + (dx / d) * rr;
      e.y = o.y + (dy / d) * rr * 0.82;
    }
  }
}

export function updatePlayer(state, dt, move, sprint) {
  const p = state.player;
  if (p.dead > 0) { p.dead -= dt; return; }
  p.swingCd = Math.max(0, p.swingCd - dt);
  p.hurtCd = Math.max(0, p.hurtCd - dt);
  if (p.swing > 0) p.swing = Math.max(0, p.swing - dt * 3.4);

  const onHorse = p.mode === "horse";
  const onBoat = p.mode === "boat";
  const b = bonuses(state);
  let speed = onBoat ? 235 : onHorse ? 330 : 218;
  if (p.boots && !onHorse && !onBoat) speed *= 1.18;
  if (p.saddle && onHorse) speed *= 1.22;
  if (!onBoat) speed *= b.speed * b.weatherSpeed;
  if (onHorse) speed *= horseOf(state).speed * b.horseSpeed;
  if (p.boostT > 0) speed *= 1.55;
  const wantSprint = sprint && move.moving && p.stamina > 1 && !onBoat;
  if (wantSprint) {
    speed *= onHorse ? 1.55 : 1.5;
    p.stamina = Math.max(0, p.stamina - dt * (onHorse ? 13 : 26));
  } else {
    p.stamina = Math.min(100, p.stamina + dt * 17 * b.stamina);
  }
  const accel = onBoat ? 2.2 : 9;
  p.vx += (move.x * speed - p.vx) * Math.min(1, dt * accel);
  p.vy += (move.y * speed - p.vy) * Math.min(1, dt * accel);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  const spd = Math.hypot(p.vx, p.vy);
  if (move.moving) {
    p.angle = Math.atan2(move.y, move.x);
    if (Math.abs(move.x) > 0.2) p.face = move.x > 0 ? 1 : -1;
    p.walkPhase += dt * spd * (onHorse ? 0.055 : 0.075);
  }
  collide(state, p, onHorse ? 26 : 16, onBoat || p.dashT > 0); // Wind Leap skims shallows
  if (onBoat && !isWater(p.x, p.y)) {
    // The boat noses onto the bank and stops; step ashore with F.
    p.x -= p.vx * dt * 1.4; p.y -= p.vy * dt * 1.4;
    p.vx *= 0.6; p.vy *= 0.6;
  }
  if (onHorse) {
    state.horse.x = p.x; state.horse.y = p.y;
    state.horse.face = p.face; state.horse.phase = p.walkPhase;
  } else if (onBoat) {
    state.boat.x = p.x; state.boat.y = p.y;
    if (spd > 24) state.boat.angle = Math.atan2(p.vy, p.vx);
    state.boat.wake = Math.min(1, spd / 200);
  } else {
    // Biscuit grazes, then ambles after you if left far behind.
    const h = state.horse;
    const d = dist(p.x, p.y, h.x, h.y);
    if (d > 900) { h.x = p.x - p.face * 90; h.y = p.y + 40; }
    else if (d > 260) {
      const s = 150 * dt;
      h.x += ((p.x - h.x) / d) * s; h.y += ((p.y - h.y) / d) * s;
      h.face = p.x > h.x ? 1 : -1; h.phase += dt * 8;
    } else h.graze += dt;
  }
  state.stats.distance += spd * dt;
}

export function swingSword(state) {
  const p = state.player;
  if (p.swingCd > 0 || p.mode === "boat" || p.dead > 0) return;
  p.swing = 1; p.swingCd = 0.38;
  sfx.swing();
  const b = bonuses(state);
  p.durability = Math.max(0, p.durability - 0.7 * b.wear);
  gatherMaterials(state);
  const reach = 92;
  for (const e of state.enemies) {
    if (e.dead) continue;
    const d = dist(p.x, p.y, e.x, e.y);
    if (d > reach + ENEMY_TYPES[e.type].r) continue;
    const ang = Math.atan2(e.y - p.y, e.x - p.x);
    let diff = Math.abs(ang - p.angle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > 1.25 && d > 46) continue;
    hurtEnemy(state, e, Math.max(1, p.sword + b.dmg + (p.mode === "horse" ? 1 : 0) - (p.durability <= 0 ? 1 : 0)), ang);
  }
}

// Swinging at trees and rocks gathers homestead materials.
function gatherMaterials(state) {
  const p = state.player;
  if (p.gatherCd > 0 || p.mode !== "foot") return;
  for (const o of state.world.objects) {
    if (dist(p.x, p.y, o.x, o.y) > 96) continue;
    let mat = null;
    if (o.kind === "pine" || o.kind === "oak" || o.kind === "deadTree") mat = "wood";
    else if (o.kind === "rock") mat = "stone";
    if (!mat) continue;
    p.gatherCd = 0.9;
    p.materials[mat] += 1;
    addFloater(state, o.x, o.y - 70, `+1 ${mat === "wood" ? "Wood" : "Stone"}`, "#d8c8a8");
    spawnParticles(state, o.x, o.y - 40, 6, mat === "wood" ? "#a87f52" : "#a7adb5");
    return;
  }
}

export function hurtEnemy(state, e, dmg, angle) {
  e.hp -= dmg;
  e.hurt = 0.25;
  e.vx += Math.cos(angle) * 260;
  e.vy += Math.sin(angle) * 260;
  sfx.hit();
  spawnParticles(state, e.x, e.y - 14, 7, "#ffffff");
  if (e.hp <= 0 && !e.dead) {
    e.dead = true; e.respawn = 55;
    const t = ENEMY_TYPES[e.type];
    const gold = Math.round((t.gold[0] + Math.floor(Math.random() * (t.gold[1] - t.gold[0] + 1))) * bonuses(state).gold);
    state.player.gold += gold;
    gainXp(state, t.xp);
    state.stats.defeated++;
    addFloater(state, e.x, e.y - 44, `+${gold} gold`, "#ffd23e");
    spawnParticles(state, e.x, e.y - 10, 16, t.color);
    // Materials and the vale's gifts: imps drop the smith's apron,
    // ten victories earn the warhorse, foes shed building supplies.
    const m = state.player.materials;
    if (e.type === "imp") { m.iron += 1; unlock(state, "outfit", "ember"); }
    else if (e.type === "yeti") { m.stone += 2; }
    else if (Math.random() < 0.4) m[Math.random() < 0.5 ? "wood" : "stone"] += 1;
    if (state.stats.defeated >= 10) unlock(state, "horse", "ember");
    checkTitles(state);
    sfx.coin();
  }
}

export function gainXp(state, xp) {
  const p = state.player;
  p.xp += Math.round(xp * bonuses(state).xp);
  while (p.xp >= p.xpNext) {
    p.xp -= p.xpNext;
    p.level++;
    p.xpNext = Math.round(p.xpNext * 1.55);
    p.hearts = Math.min(p.maxHearts, p.hearts + 2);
    addFloater(state, p.x, p.y - 78, `Level ${p.level}!`, "#aef29a");
    spawnParticles(state, p.x, p.y - 30, 26, "#aef29a");
    sfx.levelup();
  }
}

export function hurtPlayer(state, dmg, fromX, fromY) {
  const p = state.player;
  if (p.hurtCd > 0 || p.dead > 0) return;
  if (p.armor >= 1) { // armor from outfit, class and title absorbs the blow
    p.armor -= 1;
    addFloater(state, p.x, p.y - 84, "🛡 armor held!", "#bfe8ff");
    p.hurtCd = 0.9;
    const aa = Math.atan2(p.y - fromY, p.x - fromX);
    p.vx += Math.cos(aa) * 220; p.vy += Math.sin(aa) * 220;
    sfx.hit();
    return;
  }
  p.durability = Math.max(0, p.durability - 1.5 * bonuses(state).wear);
  p.hearts -= dmg;
  p.hurtCd = 0.9;
  const a = Math.atan2(p.y - fromY, p.x - fromX);
  p.vx += Math.cos(a) * 300; p.vy += Math.sin(a) * 300;
  state.shake = Math.max(state.shake, 7);
  sfx.hurt();
  spawnParticles(state, p.x, p.y - 24, 9, "#ff7a6a");
  if (p.hearts <= 0) {
    p.dead = 2.6;
    state.banner = { title: "The vale carries you home…", sub: "You wake at the Lanternbrook lantern, a little lighter of purse.", t: 3.2 };
    setTimeout(() => {
      p.hearts = p.maxHearts;
      p.gold = Math.max(0, p.gold - 15);
      p.x = START.x; p.y = START.y; p.vx = 0; p.vy = 0; p.mode = "foot";
    }, 2400);
  }
}

export function updateEnemies(state, dt) {
  const p = state.player;
  for (const e of state.enemies) {
    if (e.dead) {
      e.respawn -= dt;
      if (e.respawn <= 0 && dist(p.x, p.y, e.homeX, e.homeY) > 700) {
        e.dead = false; e.hp = e.maxHp; e.x = e.homeX; e.y = e.homeY;
      }
      continue;
    }
    e.hurt = Math.max(0, e.hurt - dt);
    e.slowT = Math.max(0, (e.slowT || 0) - dt);
    e.phase += dt * 6;
    const t = ENEMY_TYPES[e.type];
    const d = dist(p.x, p.y, e.x, e.y);
    let tx = e.tx, ty = e.ty, speed = t.speed * 0.35 * (e.slowT > 0 ? 0.4 : 1);
    if (d < 330 && p.dead <= 0) { tx = p.x; ty = p.y; speed = t.speed * (e.slowT > 0 ? 0.4 : 1); }
    else {
      e.wander -= dt;
      if (e.wander <= 0) {
        e.wander = 2 + Math.random() * 3;
        e.tx = e.homeX + (Math.random() - 0.5) * 320;
        e.ty = e.homeY + (Math.random() - 0.5) * 320;
      }
    }
    const dd = dist(e.x, e.y, tx, ty);
    if (dd > 8) {
      e.vx += (((tx - e.x) / dd) * speed - e.vx) * Math.min(1, dt * 3.2);
      e.vy += (((ty - e.y) / dd) * speed - e.vy) * Math.min(1, dt * 3.2);
      if (Math.abs(tx - e.x) > 6) e.face = tx > e.x ? 1 : -1;
    }
    e.x += e.vx * dt; e.y += e.vy * dt;
    e.vx *= 0.92; e.vy *= 0.92;
    const holder = { x: e.x, y: e.y, vx: e.vx, vy: e.vy };
    collide(state, holder, t.r * 0.7, false);
    e.x = holder.x; e.y = holder.y;
    if (d < t.r + 22 && p.mode !== "boat") hurtPlayer(state, t.dmg, e.x, e.y);
  }
}

export function updateNpcs(state, dt) {
  for (const n of state.npcs) {
    n.phase += dt * (n.moving ? 7 : 1.6);
    const d = dist(n.x, n.y, n.tx, n.ty);
    if (d < 12) {
      n.moving = false;
      n.wait -= dt;
      if (n.wait <= 0) {
        n.wait = 2.5 + Math.random() * 5;
        n.tx = n.homeX + (Math.random() - 0.5) * 300;
        n.ty = n.homeY + (Math.random() - 0.5) * 220;
        if (isWater(n.tx, n.ty) || biomeAt(n.tx, n.ty) === "water") { n.tx = n.homeX; n.ty = n.homeY; }
      }
    } else {
      n.moving = true;
      const s = 52 * dt;
      n.x += ((n.tx - n.x) / d) * s;
      n.y += ((n.ty - n.y) / d) * s;
      n.face = n.tx > n.x ? 1 : -1;
    }
  }
}

export function spawnParticles(state, x, y, n, color, spread = 130) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, s = 30 + Math.random() * spread;
    state.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 46,
      life: 0.5 + Math.random() * 0.7, maxLife: 1.1, color, r: 2 + Math.random() * 3.4,
    });
  }
}

export function addFloater(state, x, y, text, color = "#ffffff") {
  state.floaters.push({ x, y, text, color, life: 1.7 });
}

export function nearestBell(state) {
  let best = null, bestD = Infinity;
  for (const b of BELLS) {
    const d = dist(state.player.x, state.player.y, b.x, b.y);
    if (d < bestD) { bestD = d; best = b; }
  }
  return { bell: best, distance: bestD };
}
