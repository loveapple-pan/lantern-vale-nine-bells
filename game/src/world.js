// The vale itself: geography, the pre-rendered terrain, and everything
// planted on it — trees, houses, chests, star shards and moonherbs.

import { WORLD_W, WORLD_H, SEED, BELLS, TOWNS, ROADS, RIVER, LAKE, SEA_Y, VOLCANO, HOMESTEAD } from "./config.js";
import { makeRng, fbm, noise2, clamp, lerp, dist, polylineDistance, samplePolyline } from "./random.js";

export const roadSamples = ROADS.flatMap((r) => samplePolyline(r, 40));
export const riverSamples = samplePolyline(RIVER, 40);

export function seaEdgeY(x) {
  return SEA_Y + Math.sin(x * 0.0016) * 90 + (fbm(x * 0.002, 3.3, 41) - 0.5) * 160;
}

export function isWater(x, y) {
  if (y > seaEdgeY(x)) return true;
  const lx = (x - LAKE.x) / LAKE.rx, ly = (y - LAKE.y) / LAKE.ry;
  if (lx * lx + ly * ly < 1) return true;
  return polylineDistance(x, y, RIVER) < 52;
}

export function biomeAt(x, y) {
  if (isWater(x, y)) return "water";
  if (dist(x, y, VOLCANO.x, VOLCANO.y) < VOLCANO.r * (0.8 + fbm(x * 0.0022, y * 0.0022, 43) * 0.42)) return "ember";
  if (y < 780 + (fbm(x * 0.0018, 8.8, 53) - 0.5) * 420) return "snow";
  if (x > 3720 + (fbm(y * 0.0016, 2.2, 59) - 0.5) * 560 && y > 1180 + (fbm(x * 0.002, 4.4, 61) - 0.5) * 300) return "desert";
  if (y > seaEdgeY(x) - 190) return "coast";
  const forest = fbm(x * 0.0009, y * 0.0009, 67);
  const fx = (x - 2480) / 1080, fy = (y - 1680) / 880;
  if (fx * fx + fy * fy < 0.72 + forest * 0.55 && forest > 0.4) return "forest";
  return "meadow";
}

const TERRAIN_COLORS = {
  meadow: ["#79a85b", "#86b968", "#6d9c50", "#93c173"],
  forest: ["#4e7d46", "#578a4c", "#456f3e", "#619453"],
  snow: ["#e9eef2", "#f2f5f8", "#dde6ee", "#ffffff"],
  desert: ["#e0bd7e", "#e8c98d", "#d4ad68", "#efD59c"],
  ember: ["#5a4a44", "#66524a", "#4c3e3a", "#75605a"],
  coast: ["#e6d29a", "#eddaa8", "#dcc488", "#f2e3b4"],
  water: ["#3d7ea6", "#468cb5", "#357294", "#5299c2"],
};

function terrainColor(x, y) {
  const b = biomeAt(x, y);
  const palette = TERRAIN_COLORS[b];
  const n = fbm(x * 0.006, y * 0.006, 71);
  const idx = clamp(Math.floor(n * palette.length), 0, palette.length - 1);
  return palette[idx];
}

// Paint the whole vale once at half scale; the frame loop blits a window.
export function paintTerrain() {
  const scale = 0.5;
  const c = document.createElement("canvas");
  c.width = WORLD_W * scale; c.height = WORLD_H * scale;
  const g = c.getContext("2d");
  const step = 26;
  for (let y = 0; y < WORLD_H; y += step) {
    for (let x = 0; x < WORLD_W; x += step) {
      g.fillStyle = terrainColor(x + step / 2, y + step / 2);
      g.fillRect(x * scale - 1, y * scale - 1, step * scale + 2, step * scale + 2);
    }
  }
  // Soft biome mottling so fields do not read as a checkerboard.
  const rng = makeRng(SEED + 5);
  for (let i = 0; i < 2600; i++) {
    const x = rng() * WORLD_W, y = rng() * WORLD_H;
    const b = biomeAt(x, y);
    g.fillStyle = TERRAIN_COLORS[b][Math.floor(rng() * 4)];
    g.globalAlpha = 0.16 + rng() * 0.2;
    g.beginPath();
    g.ellipse(x * scale, y * scale, (30 + rng() * 130) * scale, (18 + rng() * 70) * scale, rng() * 3, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
  // Mirror Lake and the river, with a pale shore line.
  const drawWater = () => {
    g.beginPath();
    g.ellipse(LAKE.x * scale, LAKE.y * scale, LAKE.rx * scale, LAKE.ry * scale, 0, 0, 7);
    g.fill();
    g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath();
    RIVER.forEach(([x, y], i) => (i ? g.lineTo(x * scale, y * scale) : g.moveTo(x * scale, y * scale)));
    g.lineWidth = 104 * scale; g.stroke();
    g.beginPath();
    g.moveTo(0, WORLD_H * scale);
    for (let x = 0; x <= WORLD_W; x += 80) g.lineTo(x * scale, seaEdgeY(x) * scale);
    g.lineTo(WORLD_W * scale, WORLD_H * scale);
    g.closePath(); g.fill();
  };
  g.fillStyle = "#e8d9a8"; g.strokeStyle = "#e8d9a8";
  g.save(); g.translate(0, 7 * scale); drawWater(); g.restore();
  g.fillStyle = "#3d7ea6"; g.strokeStyle = "#3d7ea6"; drawWater();
  g.fillStyle = "rgba(255,255,255,.20)";
  for (let i = 0; i < 240; i++) {
    const x = rng() * WORLD_W, y = rng() * WORLD_H;
    if (!isWater(x, y)) continue;
    g.beginPath();
    g.ellipse(x * scale, y * scale, (16 + rng() * 42) * scale, 3.2 * scale, 0, 0, 7);
    g.fill();
  }
  // Farm fields around Lanternbrook and the caravanserai oasis.
  const field = (x, y, w, h, color, angle) => {
    g.save(); g.translate(x * scale, y * scale); g.rotate(angle);
    g.fillStyle = color; g.globalAlpha = 0.85;
    g.fillRect(-w * scale / 2, -h * scale / 2, w * scale, h * scale);
    g.globalAlpha = 0.25; g.strokeStyle = "#5d4a26"; g.lineWidth = 2;
    for (let i = -w / 2; i < w / 2; i += 26) {
      g.beginPath(); g.moveTo(i * scale, -h * scale / 2); g.lineTo(i * scale, h * scale / 2); g.stroke();
    }
    g.restore(); g.globalAlpha = 1;
  };
  field(430, 1760, 420, 260, "#c9a84c", 0.12);
  field(1120, 2320, 380, 240, "#8fae4e", -0.2);
  field(420, 2380, 340, 220, "#a8bf57", 0.3);
  field(4140, 2720, 360, 200, "#7fae56", 0.08);
  // Roads: a pale worn track with a darker centre line.
  for (const road of ROADS) {
    for (const [width, color] of [[46, "#cbb27f"], [34, "#dcc493"], [5, "rgba(140,110,70,.5)"]]) {
      g.strokeStyle = color; g.lineWidth = width * scale;
      g.lineCap = "round"; g.lineJoin = "round";
      g.beginPath();
      road.forEach(([x, y], i) => (i ? g.lineTo(x * scale, y * scale) : g.moveTo(x * scale, y * scale)));
      g.stroke();
    }
  }
  // Town plazas: a broad dirt common the houses stand back from.
  for (const t of TOWNS) {
    g.fillStyle = "#d9c491";
    g.beginPath(); g.ellipse(t.x * scale, t.y * scale, t.r * 0.8 * scale, t.r * 0.64 * scale, 0, 0, 7); g.fill();
    g.strokeStyle = "rgba(140,110,70,.45)"; g.lineWidth = 3;
    g.beginPath(); g.ellipse(t.x * scale, t.y * scale, t.r * 0.8 * scale, t.r * 0.64 * scale, 0, 0, 7); g.stroke();
    // Paved ring, crossing paths and flower beds on the common.
    g.strokeStyle = "rgba(160,128,84,.55)"; g.lineWidth = 10 * scale;
    g.beginPath(); g.ellipse(t.x * scale, t.y * scale, t.r * 0.46 * scale, t.r * 0.37 * scale, 0, 0, 7); g.stroke();
    g.lineWidth = 16 * scale; g.strokeStyle = "rgba(190,160,110,.7)"; g.lineCap = "round";
    g.beginPath();
    g.moveTo((t.x - t.r * 0.8) * scale, t.y * scale); g.lineTo((t.x + t.r * 0.8) * scale, t.y * scale);
    g.moveTo(t.x * scale, (t.y - t.r * 0.64) * scale); g.lineTo(t.x * scale, (t.y + t.r * 0.64) * scale);
    g.stroke();
    for (let i = 0; i < 26; i++) {
      const a = rng() * 6.28, rr = 0.55 + rng() * 0.2;
      const fx = (t.x + Math.cos(a) * t.r * rr) * scale;
      const fy = (t.y + Math.sin(a) * t.r * rr * 0.8) * scale;
      g.fillStyle = ["#c94f6d", "#ffd23e", "#f2a7c3", "#ffffff"][i % 4];
      g.beginPath(); g.arc(fx, fy, 3.4 * scale + 1, 0, 7); g.fill();
    }
  }
  // The volcano cone and its lava seams.
  const vg = g.createRadialGradient(VOLCANO.x * scale, VOLCANO.y * scale, 10, VOLCANO.x * scale, VOLCANO.y * scale, VOLCANO.r * scale);
  vg.addColorStop(0, "#3a2f2c"); vg.addColorStop(0.55, "#5a463e"); vg.addColorStop(1, "rgba(90,70,62,0)");
  g.fillStyle = vg;
  g.beginPath(); g.arc(VOLCANO.x * scale, VOLCANO.y * scale, VOLCANO.r * scale, 0, 7); g.fill();
  g.strokeStyle = "#e06a3a"; g.lineWidth = 5 * scale; g.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.4;
    g.beginPath();
    g.moveTo(VOLCANO.x * scale, VOLCANO.y * scale);
    g.quadraticCurveTo(
      (VOLCANO.x + Math.cos(a + 0.3) * 260) * scale, (VOLCANO.y + Math.sin(a + 0.3) * 260) * scale,
      (VOLCANO.x + Math.cos(a) * 470) * scale, (VOLCANO.y + Math.sin(a) * 470) * scale);
    g.stroke();
  }
  g.fillStyle = "#f0873a";
  g.beginPath(); g.ellipse(VOLCANO.x * scale, VOLCANO.y * scale, 74 * scale, 40 * scale, 0, 0, 7); g.fill();
  g.fillStyle = "#ffd23e";
  g.beginPath(); g.ellipse(VOLCANO.x * scale, VOLCANO.y * scale, 40 * scale, 21 * scale, 0, 0, 7); g.fill();
  return c;
}

function nearRoadOrWater(x, y, pad) {
  if (isWater(x, y)) return true;
  for (const [rx, ry] of roadSamples) if (Math.abs(rx - x) < pad && Math.abs(ry - y) < pad && dist(x, y, rx, ry) < pad) return true;
  return false;
}

function nearPlace(x, y, pad) {
  for (const b of BELLS) if (dist(x, y, b.x, b.y) < pad) return true;
  for (const t of TOWNS) if (dist(x, y, t.x, t.y) < t.r * 0.98) return true;
  return false;
}

// Everything standing on the terrain, sorted for the painter each frame.
export function plantWorld() {
  const rng = makeRng(SEED);
  const objects = [];
  const add = (kind, x, y, extra = {}) => objects.push({ kind, x, y, s: 0.8 + rng() * 0.55, seed: rng() * 100, ...extra });

  // Trees and rocks by biome, denser where the noise says forest.
  for (let i = 0; i < 5200; i++) {
    const x = 60 + rng() * (WORLD_W - 120), y = 60 + rng() * (WORLD_H - 160);
    if (nearRoadOrWater(x, y, 58) || nearPlace(x, y, 130)) continue;
    if (dist(x, y, HOMESTEAD.x, HOMESTEAD.y) < 360) continue; // your homestead plot stays clear
    const b = biomeAt(x, y);
    const density = b === "forest" ? 0.58 : b === "meadow" ? 0.27 : b === "snow" ? 0.34 : b === "coast" ? 0.14 : 0.26;
    if (rng() > density) continue;
    if (b === "forest" || b === "snow") add(rng() < 0.82 ? "pine" : "rock", x, y, { snowCap: b === "snow" });
    else if (b === "desert") add(rng() < 0.55 ? "cactus" : "rock", x, y);
    else if (b === "ember") add(rng() < 0.6 ? "deadTree" : "rock", x, y);
    else add(rng() < 0.62 ? "oak" : rng() < 0.5 ? "bush" : "rock", x, y);
  }
  // Flowers, grass tufts and reeds: small colour, no collision.
  for (let i = 0; i < 1500; i++) {
    const x = rng() * WORLD_W, y = rng() * WORLD_H;
    if (isWater(x, y)) continue;
    if (dist(x, y, HOMESTEAD.x, HOMESTEAD.y) < 330) continue;
    const b = biomeAt(x, y);
    if (b === "meadow" || b === "forest") add(rng() < 0.5 ? "flowers" : "grass", x, y);
    else if (b === "coast") add("grass", x, y);
  }
  // Houses stand back from each plaza in two staggered rings, with
  // streets and yards between them: alternating inner/outer radius,
  // a hard minimum spacing, and clear of roads, bells, the market
  // stall and landmark buildings. A well and lanterns at the centre.
  const clearPoints = [[900, 2180], [2050, 2720], [4470, 1090], [1130, 2150]]; // stable, jetty, forge, paddock gate
  const placedHouses = [];
  // Each town builds in its own way: Lanternbrook cottages in many
  // roof colours, Ferry Dock weathered stilt wood, caravanserai adobe
  // domes and flat roofs, Ember Forge grey stone under tall chimneys.
  const TOWN_STYLES = {
    lanternbrook: [
      { wall: "#f6ecd4", roof: "#b8543f", shape: "gable" },
      { wall: "#f2e3bc", roof: "#3f7d8c", shape: "hip" },
      { wall: "#f8f0dc", roof: "#c98a3d", shape: "gable", sign: true },
      { wall: "#efe0cc", roof: "#7a5a8c", shape: "steep" },
      { wall: "#f6ecd4", roof: "#5d8a52", shape: "hip", awning: true },
      { wall: "#f2e8d8", roof: "#c94f6d", shape: "gable" },
    ],
    ferrydock: [
      { wall: "#b8c4c8", roof: "#3f7d8c", shape: "gable", stilts: true },
      { wall: "#a8b8bc", roof: "#4a5a6e", shape: "steep", sign: true },
      { wall: "#c4cdd0", roof: "#6e8a94", shape: "hip", stilts: true },
      { wall: "#b0bec4", roof: "#2e5d6e", shape: "gable", awning: true },
    ],
    caravanserai: [
      { wall: "#e8d0a8", roof: "#c98a3d", shape: "dome" },
      { wall: "#dfc298", roof: "#b87a3a", shape: "flat" },
      { wall: "#ecd8b4", roof: "#a86a4a", shape: "dome", awning: true },
      { wall: "#e2c8a0", roof: "#c98a3d", shape: "flat", sign: true },
    ],
    emberforge: [
      { wall: "#9a8f84", roof: "#4c3e3a", shape: "steep", chimney: 2 },
      { wall: "#8f8578", roof: "#6e4a3a", shape: "gable", chimney: 2 },
      { wall: "#a89c8e", roof: "#3a3230", shape: "steep", sign: true },
      { wall: "#94887c", roof: "#7a4a34", shape: "hip", chimney: 1 },
    ],
  };
  for (const t of TOWNS) {
    const n = t.id === "lanternbrook" ? 6 : 4;
    const styles = TOWN_STYLES[t.id] || TOWN_STYLES.lanternbrook;
    for (let i = 0; i < n; i++) {
      const base = (i / n) * Math.PI * 2 + 0.22 + (rng() - 0.5) * 0.14;
      const r = t.r * ((i % 2 ? 1.24 : 0.94) + rng() * 0.12);
      for (let attempt = 0; attempt < 24; attempt++) {
        // Swing either way around the base angle, then try a nearer
        // and a farther ring, before giving the plot up as a street.
        const off = ((attempt % 8) + 1) * 0.13 * (attempt % 2 ? 1 : -1);
        const rr = r * [1, 0.86, 1.14][Math.floor(attempt / 8)];
        const a = base + (attempt ? off : 0);
        const x = t.x + Math.cos(a) * rr, y = t.y + Math.sin(a) * rr * 0.82;
        if (isWater(x, y) || nearRoadOrWater(x, y, 80)) continue;
        if (BELLS.some((b) => dist(x, y, b.x, b.y) < 120)) continue;
        if (clearPoints.some(([cx, cy]) => dist(x, y, cx, cy) < 125)) continue;
        if (dist(x, y, t.x + 128, t.y + 96) < 108 || dist(x, y, t.x + 64, t.y + 58) < 108) continue;
        if (placedHouses.some((h) => dist(x, y, h.x, h.y) < 205)) continue;
        placedHouses.push({ x, y });
        const style = styles[i % styles.length]; // cycle styles so no two neighbours match
        add("house", x, y, { s: 1, ...style, w: 62 + rng() * 44, h: 48 + rng() * 42 });
        break;
      }
    }
    add("well", t.x + 64, t.y + 58, { s: 1 });
    add("stall", t.x + 128, t.y + 96, { roof: t.roof });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      add("lamp", t.x + Math.cos(a) * t.r * 0.52, t.y + Math.sin(a) * t.r * 0.42);
    }
    // Towns that share a bell already get that bell's signpost.
    if (t.id === "lanternbrook") add("signpost", t.x + t.r * 0.55, t.y + 60, { label: t.name });
  }
  // Yards: no tree or rock grows through a roof.
  const yardKinds = new Set(["pine", "oak", "bush", "rock", "cactus", "deadTree", "flowers", "grass"]);
  for (let i = objects.length - 1; i >= 0; i--) {
    const o = objects[i];
    if (yardKinds.has(o.kind) && placedHouses.some((h) => dist(o.x, o.y, h.x, h.y) < 118)) objects.splice(i, 1);
  }
  // Lanterns along the roads: the route home, lit.
  roadSamples.forEach(([x, y], i) => { if (i % 7 === 3) add("lamp", x + 34, y - 20); });
  // Landmark dressing at each bell.
  for (const b of BELLS) {
    add("bellTower", b.x, b.y, { bellId: b.id });
    add("lamp", b.x - 70, b.y + 46); add("lamp", b.x + 70, b.y + 46);
    add("signpost", b.x + 96, b.y + 74, { label: b.name.replace(" Bell", "") });
  }
  add("lighthouse", 560, 3060);
  add("windmill", 1090, 1480);
  add("observatory", 3090, 700);
  add("watchtower", 2540, 1170);
  add("shrine", 3920, 440);
  add("forge", 4470, 1090);
  add("jetty", 2050, 2720);
  add("stable", 900, 2180, { s: 1 });
  // Fences around the stable paddock.
  for (let x = 800; x <= 1040; x += 40) { add("fence", x, 2058); add("fence", x, 2230); }

  // Treasure chests tucked off the road.
  const chests = [];
  const chestSpots = [[420, 1290], [1520, 980], [2380, 2420], [3020, 1920], [3560, 1080],
    [4120, 1980], [4720, 2860], [980, 2860], [3380, 3120], [1860, 620], [4520, 640], [640, 2620]];
  for (const [x, y] of chestSpots) chests.push({ x, y, opened: false, gold: 24 + Math.floor(rng() * 40) });

  // Star shards: thirty glints scattered to reward wandering.
  const shards = [];
  while (shards.length < 30) {
    const x = 120 + rng() * (WORLD_W - 240), y = 120 + rng() * (WORLD_H - 320);
    if (nearPlace(x, y, 90)) continue;
    shards.push({ x, y, taken: false, phase: rng() * 6.28 });
  }
  // Moonherbs near water and shade, for Wren's tonic.
  const herbs = [];
  while (herbs.length < 18) {
    const x = 120 + rng() * (WORLD_W - 240), y = 300 + rng() * (WORLD_H - 500);
    if (isWater(x, y) || biomeAt(x, y) === "desert" || biomeAt(x, y) === "ember") continue;
    herbs.push({ x, y, taken: false, phase: rng() * 6.28 });
  }
  return { objects, chests, shards, herbs };
}

export const SOLID_KINDS = new Set(["pine", "oak", "rock", "cactus", "deadTree", "house", "well",
  "lighthouse", "windmill", "observatory", "watchtower", "shrine", "forge", "stable", "bellTower"]);
export const SOLID_RADIUS = { house: 52, lighthouse: 46, windmill: 40, observatory: 58, watchtower: 38,
  shrine: 44, forge: 48, stable: 54, bellTower: 30, well: 26, pine: 15, oak: 17, rock: 20, cactus: 14, deadTree: 14 };
