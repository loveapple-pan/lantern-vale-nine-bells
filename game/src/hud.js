// Everything the traveler reads: hearts, quest tracker, compass,
// minimap with the dotted route, the parchment map, dialogue and shop.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, BELLS, TOWNS, ROADS, RIVER, LAKE, CONTROLS, HOMESTEAD } from "./config.js";
import { phaseName, clockText, WEATHER_LABEL, classOf, titleOf, horseOf, outfitOf, bonuses } from "./progression.js";
import { clamp, dist } from "./random.js";
import { currentObjective, bellsRung } from "./quests.js";
import { biomeAt } from "./world.js";

const INK = "#3a2c1c";
const PARCH = "#f2e3bc";

export function panel(g, x, y, w, h, alpha = 0.88) {
  g.fillStyle = `rgba(38,30,20,${alpha})`;
  g.beginPath(); g.roundRect(x, y, w, h, 12); g.fill();
  g.strokeStyle = "rgba(244,232,200,.35)"; g.lineWidth = 1.6;
  g.beginPath(); g.roundRect(x, y, w, h, 12); g.stroke();
}

function heart(g, x, y, s, filled) {
  g.save();
  g.translate(x, y); g.scale(s, s);
  g.fillStyle = filled ? "#e0524a" : "rgba(255,255,255,.22)";
  g.beginPath();
  g.moveTo(0, 7);
  g.bezierCurveTo(-13, -3, -8, -14, 0, -7);
  g.bezierCurveTo(8, -14, 13, -3, 0, 7);
  g.fill();
  if (filled) {
    g.fillStyle = "rgba(255,255,255,.5)";
    g.beginPath(); g.ellipse(-4.5, -6, 3, 2, -0.6, 0, 7); g.fill();
  }
  g.restore();
}

export function drawHud(g, state, t) {
  const p = state.player;
  // Hearts, stamina, level.
  panel(g, 16, 14, 252, 92);
  for (let i = 0; i < p.maxHearts; i++) heart(g, 42 + i * 31, 40, 1.25, i < p.hearts);
  const maxArmor = bonuses(state).armor;
  g.font = "bold 14px Georgia, serif"; g.textAlign = "left";
  for (let i = 0; i < maxArmor; i++) {
    g.fillStyle = i < Math.floor(p.armor) ? "#bfe8ff" : "rgba(255,255,255,.25)";
    g.fillText("🛡", 196 + i * 20, 46);
  }
  g.fillStyle = "rgba(255,255,255,.18)";
  g.beginPath(); g.roundRect(28, 56, 160, 8, 4); g.fill();
  g.fillStyle = p.stamina > 24 ? "#aef29a" : "#ffb03a";
  g.beginPath(); g.roundRect(28, 56, 160 * (p.stamina / 100), 8, 4); g.fill();
  g.fillStyle = "rgba(255,255,255,.18)";
  g.beginPath(); g.roundRect(28, 68, 160, 8, 4); g.fill();
  g.fillStyle = "#8ad4ff";
  g.beginPath(); g.roundRect(28, 68, 160 * clamp(p.mp / p.maxMp, 0, 1), 8, 4); g.fill();
  g.fillStyle = "#f4e8c8";
  g.font = "bold 15px Georgia, serif"; g.textAlign = "left";
  g.fillText(`Lv ${p.level}`, 200, 72);
  g.font = "bold 13.5px Georgia, serif";
  g.fillStyle = "#ffe9a8";
  g.fillText(`${classOf(state).icon} ${classOf(state).name}${titleOf(state) ? ` · ${titleOf(state).name}` : ""}`, 28, 94);
  // XP sliver.
  g.fillStyle = "rgba(255,255,255,.16)";
  g.fillRect(16, 110, 252, 4);
  g.fillStyle = "#8ad4ff";
  g.fillRect(16, 110, 252 * clamp(p.xp / p.xpNext, 0, 1), 4);

  // Purse and collections.
  panel(g, 16, 120, 252, 40);
  g.font = "bold 16px Georgia, serif";
  g.fillStyle = "#ffd23e";
  g.beginPath(); g.arc(38, 140, 8, 0, 7); g.fill();
  g.fillStyle = "#b8862e"; g.font = "bold 11px Georgia, serif"; g.textAlign = "center";
  g.fillText("G", 38, 144);
  g.textAlign = "left"; g.font = "bold 16px Georgia, serif"; g.fillStyle = "#f4e8c8";
  g.fillText(`${p.gold}`, 52, 146);
  g.fillStyle = "#bfe8ff";
  g.fillText(`✦ ${state.quest.shards}/30`, 118, 146);
  g.fillStyle = "#c9d8ff";
  g.fillText(`❀ ${state.quest.herbs}/10`, 192, 146);

  drawQuestTracker(g, state);
  drawCompass(g, state);
  drawClockWeather(g, state);
  drawMinimap(g, state, t);

  // Interaction prompt.
  if (state.interaction && !state.dialogue && !state.shop && !state.mapOpen && !state.panel) {
    const label = state.interaction.label;
    g.font = "bold 17px Georgia, serif";
    const w = g.measureText(label).width + 44;
    panel(g, VIEW_W / 2 - w / 2, VIEW_H - 92, w, 42, 0.92);
    g.fillStyle = "#ffe9a8"; g.textAlign = "center";
    g.fillText(label, VIEW_W / 2, VIEW_H - 65);
  }
  // Mount / boat hint when near either.
  const nearHorse = dist(p.x, p.y, state.horse.x, state.horse.y) < 110;
  const nearBoat = dist(p.x, p.y, state.boat.x, state.boat.y) < 120;
  if (!state.dialogue && !state.shop && !state.mapOpen && !state.panel) {
    let hint = null;
    if (p.mode === "horse") hint = `F — dismount ${horseOf(state).name} · Space — ${horseOf(state).skill}`;
    else if (p.mode === "boat") hint = "F — step ashore";
    else if (nearHorse) hint = `F — mount ${horseOf(state).name} the ${horseOf(state).kind}`;
    else if (nearBoat) hint = "F — board the ferry boat";
    if (hint && !state.interaction) {
      g.font = "bold 16px Georgia, serif";
      const w = g.measureText(hint).width + 40;
      panel(g, VIEW_W / 2 - w / 2, VIEW_H - 92, w, 40, 0.85);
      g.fillStyle = "#f4e8c8"; g.textAlign = "center";
      g.fillText(hint, VIEW_W / 2, VIEW_H - 66);
    }
  }
  // Controls reminder, bottom-left.
  g.font = "13px Georgia, serif"; g.textAlign = "left";
  g.fillStyle = "rgba(20,16,10,.55)";
  const hintText = "WASD move · E interact · J sword · F horse/boat · M map · C character · H homestead · R skill";
  const hw = g.measureText(hintText).width + 24;
  g.beginPath(); g.roundRect(14, VIEW_H - 40, hw, 28, 8); g.fill();
  g.fillStyle = "rgba(244,232,200,.92)";
  g.fillText(hintText, 26, VIEW_H - 21);
  // Potions, food, materials, durability and skill cooldowns.
  g.textAlign = "right";
  g.font = "bold 14.5px Georgia, serif";
  g.fillStyle = "rgba(20,16,10,.6)";
  g.beginPath(); g.roundRect(VIEW_W - 356, VIEW_H - 76, 342, 62, 9); g.fill();
  g.fillStyle = "#ffb3c8";
  g.fillText(`🧪 ×${p.potions} (Q)   🍲 ×${p.food} 🧴 ×${p.tonics} 🔧 ×${p.kits} (G)`, VIEW_W - 24, VIEW_H - 52);
  const m = p.materials;
  g.fillStyle = "#f4e8c8";
  g.fillText(`🪵${m.wood} 🪨${m.stone} ⛏${m.iron} 🌾${m.wheat} 🎃${m.veg} ❀${m.herb}`, VIEW_W - 24, VIEW_H - 30);
  g.textAlign = "left";
  g.font = "bold 13px Georgia, serif";
  g.fillStyle = p.durability < 25 ? "#ff9a8a" : "rgba(244,232,200,.9)";
  g.fillText(`⚔ ${Math.round(p.durability)}`, VIEW_W - 348, VIEW_H - 30);
  g.fillStyle = p.skillCd > 0 ? "rgba(244,232,200,.5)" : "#aef29a";
  g.fillText(`R ${classOf(state).skill.split(" (")[0]}${p.skillCd > 0 ? ` ${Math.ceil(p.skillCd)}s` : ""}`, VIEW_W - 348, VIEW_H - 52);
}

function drawClockWeather(g, state) {
  const cx = VIEW_W / 2;
  panel(g, cx - 190, 66, 380, 32, 0.78);
  g.textAlign = "center";
  g.font = "bold 15px Georgia, serif";
  g.fillStyle = "#ffe9a8";
  const phaseIcon = { Dawn: "🌅", Day: "☀", Dusk: "🌇", Night: "🌙" }[phaseName(state.timeOfDay)];
  g.fillText(`${phaseIcon} ${phaseName(state.timeOfDay)} ${clockText(state.timeOfDay)}   ·   ${WEATHER_LABEL[state.prog.weather.kind]}`,
    cx, 88);
}

function drawQuestTracker(g, state) {
  const obj = currentObjective(state);
  const d = Math.round(dist(state.player.x, state.player.y, obj.x, obj.y) / 10);
  panel(g, 16, 168, 330, 92);
  g.textAlign = "left";
  g.fillStyle = "#ffd23e";
  g.font = "bold 13px Georgia, serif";
  g.fillText("✦ MAIN TASK", 32, 192);
  g.fillStyle = "#fff6dd";
  g.font = "bold 19px Georgia, serif";
  g.fillText(obj.title, 32, 216);
  g.fillStyle = "rgba(244,232,200,.85)";
  g.font = "13.5px Georgia, serif";
  wrapText(g, obj.detail, 32, 236, 300, 17, 2);
  // Bell pips.
  for (let i = 0; i < 9; i++) {
    const bx = 356 - 0, by = 168 + i * 0;
    void bx; void by;
  }
  g.textAlign = "right";
  g.fillStyle = "#ffe9a8";
  g.font = "bold 15px Georgia, serif";
  g.fillText(state.quest.finished ? "" : `${d} m →`, 332, 192);
}

export function wrapText(g, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const words = text.split(" ");
  let line = "", lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (g.measureText(test).width > maxWidth && line) {
      g.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines) return;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) g.fillText(line, x, y + lines * lineHeight);
}

function drawCompass(g, state) {
  const obj = currentObjective(state);
  const cx = VIEW_W / 2, cy = 40;
  panel(g, cx - 190, 14, 380, 46, 0.78);
  const heading = state.player.angle;
  const dirs = [["E", 0], ["SE", Math.PI / 4], ["S", Math.PI / 2], ["SW", 3 * Math.PI / 4],
    ["W", Math.PI], ["NW", -3 * Math.PI / 4], ["N", -Math.PI / 2], ["NE", -Math.PI / 4]];
  g.font = "bold 15px Georgia, serif"; g.textAlign = "center";
  for (const [label, ang] of dirs) {
    let rel = ang - heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) > 1.15) continue;
    const x = cx + rel * 150;
    g.fillStyle = label.length === 1 ? "#ffe9a8" : "rgba(244,232,200,.6)";
    g.fillText(label, x, cy + 2);
  }
  // Objective diamond on the ribbon.
  const objAng = Math.atan2(obj.y - state.player.y, obj.x - state.player.x);
  let rel = objAng - heading;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  const ox = cx + clamp(rel, -1.15, 1.15) * 150;
  g.fillStyle = "#ffd23e";
  g.save(); g.translate(ox, cy + 14); g.rotate(Math.PI / 4);
  g.fillRect(-5, -5, 10, 10);
  g.restore();
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.moveTo(cx - 6, 60); g.lineTo(cx + 6, 60); g.lineTo(cx, 68);
  g.closePath(); g.fill();
}

const MAP_BIOME_COLORS = {
  meadow: "#8fbc6a", forest: "#5d8a52", snow: "#eef2f6", desert: "#e8c98d",
  ember: "#7a6258", coast: "#eeddab", water: "#4a90b8",
};

// Paint a parchment map of the whole vale once; minimap crops it.
let parchment = null;
export function paintParchment() {
  if (parchment) return parchment;
  const w = 1040, h = 760;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  const sx = w / WORLD_W, sy = h / WORLD_H;
  const step = 17;
  for (let y = 0; y < WORLD_H; y += step) {
    for (let x = 0; x < WORLD_W; x += step) {
      g.fillStyle = MAP_BIOME_COLORS[biomeAt(x + step / 2, y + step / 2)];
      g.fillRect(x * sx - 1, y * sy - 1, step * sx + 2, step * sy + 2);
    }
  }
  // Hand-drawn texture: pine marks in the forest, dune arcs, snow glints.
  let seed = 1234567;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 2600; i++) {
    const x = rand() * WORLD_W, y = rand() * WORLD_H;
    const b = biomeAt(x, y);
    if (b === "forest") {
      g.fillStyle = "rgba(38,74,42,.55)";
      g.beginPath();
      g.moveTo(x * sx, y * sy - 5); g.lineTo(x * sx - 3.4, y * sy + 3); g.lineTo(x * sx + 3.4, y * sy + 3);
      g.closePath(); g.fill();
    } else if (b === "desert") {
      g.strokeStyle = "rgba(180,140,80,.5)"; g.lineWidth = 1.6;
      g.beginPath(); g.arc(x * sx, y * sy, 7 + rand() * 8, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    } else if (b === "snow") {
      g.fillStyle = "rgba(255,255,255,.9)";
      g.fillRect(x * sx, y * sy, 2.2, 2.2);
    } else if (b === "meadow") {
      g.fillStyle = "rgba(90,140,70,.4)";
      g.beginPath(); g.arc(x * sx, y * sy, 2.6, 0, 7); g.fill();
    }
  }
  // Lake, river, roads.
  g.fillStyle = MAP_BIOME_COLORS.water;
  g.beginPath(); g.ellipse(LAKE.x * sx, LAKE.y * sy, LAKE.rx * sx, LAKE.ry * sy, 0, 0, 7); g.fill();
  g.strokeStyle = MAP_BIOME_COLORS.water; g.lineWidth = 7; g.lineCap = "round";
  g.beginPath();
  RIVER.forEach(([x, y], i) => (i ? g.lineTo(x * sx, y * sy) : g.moveTo(x * sx, y * sy)));
  g.stroke();
  g.strokeStyle = "rgba(255,250,230,.85)"; g.lineWidth = 3.4;
  for (const road of ROADS) {
    g.beginPath();
    road.forEach(([x, y], i) => (i ? g.lineTo(x * sx, y * sy) : g.moveTo(x * sx, y * sy)));
    g.stroke();
  }
  parchment = c;
  return c;
}

function drawMinimap(g, state, t) {
  const R = 96, cx = VIEW_W - R - 22, cy = R + 22;
  const range = 1500; // world pixels across the minimap diameter
  g.save();
  g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
  const map = paintParchment();
  const msx = map.width / WORLD_W;
  const srcW = range * msx;
  const srcX = clamp(state.player.x * msx - srcW / 2, 0, map.width - srcW);
  const srcY = clamp(state.player.y * (map.height / WORLD_H) - srcW * (map.height / map.width) / 2, 0, map.height - srcW * (map.height / map.width));
  g.drawImage(map, srcX, srcY, srcW, srcW * (map.height / map.width), cx - R, cy - R, R * 2, R * 2);
  const toMap = (x, y) => [
    cx + ((x - state.player.x) / range) * R * 2,
    cy + ((y - state.player.y) / range) * R * 2,
  ];
  // Dotted route to the objective.
  const obj = currentObjective(state);
  g.strokeStyle = "rgba(255,210,62,.95)";
  g.lineWidth = 3;
  g.setLineDash([2, 9]);
  g.lineDashOffset = -t * 26;
  g.beginPath();
  g.moveTo(cx, cy);
  const [ox, oy] = toMap(obj.x, obj.y);
  g.lineTo(ox, oy);
  g.stroke();
  g.setLineDash([]);
  // Bells and towns.
  for (const b of BELLS) {
    const [bx, by] = toMap(b.x, b.y);
    if (Math.hypot(bx - cx, by - cy) > R - 6) continue;
    const rung = state.quest.rung.has(b.id);
    g.fillStyle = rung ? "#ffd23e" : "#ffffff";
    g.strokeStyle = "rgba(58,44,28,.8)"; g.lineWidth = 1.6;
    g.beginPath(); g.arc(bx, by, rung ? 6 : 5, 0, 7); g.fill(); g.stroke();
    g.fillStyle = INK; g.font = "bold 9px Georgia, serif"; g.textAlign = "center";
    g.fillText("♪", bx, by + 3);
  }
  for (const town of TOWNS) {
    const [tx, ty] = toMap(town.x, town.y);
    if (Math.hypot(tx - cx, ty - cy) > R - 8) continue;
    g.fillStyle = "#c94f3d";
    g.fillRect(tx - 4, ty - 4, 8, 8);
    g.strokeStyle = "#fff"; g.lineWidth = 1.4; g.strokeRect(tx - 4, ty - 4, 8, 8);
  }
  const [hx, hy] = toMap(HOMESTEAD.x, HOMESTEAD.y);
  if (Math.hypot(hx - cx, hy - cy) <= R - 10) {
    g.font = "15px serif"; g.textAlign = "center";
    g.fillText("🏡", hx, hy + 5);
  }
  // Horse and boat markers.
  for (const [mx, my, glyph] of [[state.horse.x, state.horse.y, "🐴"], [state.boat.x, state.boat.y, "⛵"]]) {
    const [px, py] = toMap(mx, my);
    if (Math.hypot(px - cx, py - cy) > R - 10) continue;
    g.font = "13px serif"; g.textAlign = "center";
    g.fillText(glyph, px, py + 4);
  }
  // Player arrow.
  g.save();
  g.translate(cx, cy);
  g.rotate(state.player.angle);
  g.fillStyle = "#ffffff";
  g.strokeStyle = INK; g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(11, 0); g.lineTo(-7, -6); g.lineTo(-3, 0); g.lineTo(-7, 6);
  g.closePath(); g.fill(); g.stroke();
  g.restore();
  g.restore();
  // Rim and label.
  g.strokeStyle = "rgba(244,232,200,.75)"; g.lineWidth = 3;
  g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
  g.strokeStyle = "rgba(58,44,28,.65)"; g.lineWidth = 1.4;
  g.beginPath(); g.arc(cx, cy, R + 4, 0, 7); g.stroke();
  g.fillStyle = "#ffe9a8";
  g.font = "bold 14px Georgia, serif"; g.textAlign = "center";
  g.fillText("N", cx, cy - R + 18);
  panel(g, cx - 74, cy + R + 10, 148, 30, 0.8);
  g.fillStyle = "#f4e8c8";
  g.font = "bold 13.5px Georgia, serif";
  g.fillText(`🔔 ${bellsRung(state)}/9 bells · M map`, cx, cy + R + 30);
}

export function drawFullMap(g, state, t) {
  g.fillStyle = "rgba(16,20,26,.72)";
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  const mx = 120, my = 72, mw = VIEW_W - 240, mh = VIEW_H - 156;
  // Parchment sheet.
  g.fillStyle = PARCH;
  g.beginPath(); g.roundRect(mx - 14, my - 14, mw + 28, mh + 28, 16); g.fill();
  g.strokeStyle = "#b89a62"; g.lineWidth = 3;
  g.beginPath(); g.roundRect(mx - 14, my - 14, mw + 28, mh + 28, 16); g.stroke();
  const map = paintParchment();
  g.save();
  g.beginPath(); g.roundRect(mx, my, mw, mh, 10); g.clip();
  g.drawImage(map, mx, my, mw, mh);
  const toMap = (x, y) => [mx + (x / WORLD_W) * mw, my + (y / WORLD_H) * mh];
  // Route to objective.
  const obj = currentObjective(state);
  const [px, py] = toMap(state.player.x, state.player.y);
  const [ox, oy] = toMap(obj.x, obj.y);
  g.strokeStyle = "#c94f3d"; g.lineWidth = 3.4;
  g.setLineDash([3, 10]); g.lineDashOffset = -t * 30;
  g.beginPath(); g.moveTo(px, py);
  g.quadraticCurveTo((px + ox) / 2, Math.min(py, oy) - 40, ox, oy);
  g.stroke();
  g.setLineDash([]);
  // Region names.
  g.fillStyle = "rgba(58,44,28,.62)";
  g.font = "italic bold 19px Georgia, serif"; g.textAlign = "center";
  const regions = [["Snowcap Ridge", 3500, 430], ["Pinewood", 2350, 1650], ["Lantern Meadows", 900, 1450],
    ["Mirror Lake", 1650, 2680], ["The Ember Hill", 4620, 760], ["Dune Sea", 4400, 2050], ["Gull Coast", 1500, 3300]];
  for (const [name, x, y] of regions) {
    const [rx, ry] = toMap(x, y);
    g.fillText(name, rx, ry);
  }
  // Towns. A town that shares its name and spot with a waybell (Ferry
  // Dock, Ember Forge, Dune Caravanserai) is labelled once, by the
  // bell below, so the map never prints the same name twice.
  g.font = "bold 14.5px Georgia, serif";
  for (const town of TOWNS) {
    const [tx, ty] = toMap(town.x, town.y);
    g.fillStyle = "#c94f3d";
    g.fillRect(tx - 5, ty - 5, 10, 10);
    g.strokeStyle = "#fff"; g.lineWidth = 1.6; g.strokeRect(tx - 5, ty - 5, 10, 10);
    const bellHere = BELLS.some((b) => b.name.replace(" Bell", "") === town.name);
    if (!bellHere) {
      g.fillStyle = INK;
      g.fillText(town.name, tx, ty - 12);
    }
  }
  // Bells with names; rung bells glow gold.
  g.font = "bold 13px Georgia, serif";
  for (const b of BELLS) {
    const [bx, by] = toMap(b.x, b.y);
    const rung = state.quest.rung.has(b.id);
    if (rung) {
      const grad = g.createRadialGradient(bx, by, 2, bx, by, 30);
      grad.addColorStop(0, "rgba(255,210,62,.75)");
      grad.addColorStop(1, "rgba(255,210,62,0)");
      g.fillStyle = grad;
      g.beginPath(); g.arc(bx, by, 30, 0, 7); g.fill();
    }
    g.fillStyle = rung ? "#e8a81c" : "#ffffff";
    g.strokeStyle = INK; g.lineWidth = 1.8;
    g.beginPath(); g.arc(bx, by, 10, 0, 7); g.fill(); g.stroke();
    g.fillStyle = INK;
    g.font = "bold 12px Georgia, serif";
    g.fillText("♪", bx, by + 4);
    g.font = "bold 12.5px Georgia, serif";
    const short = b.name.replace(" Bell", "");
    g.fillStyle = "rgba(242,227,188,.85)";
    const tw = g.measureText(short).width;
    g.fillRect(bx - tw / 2 - 4, by + 12, tw + 8, 17);
    g.fillStyle = INK;
    g.fillText(short, bx, by + 25);
  }
  const [hmx, hmy] = toMap(HOMESTEAD.x, HOMESTEAD.y);
  g.font = "17px serif"; g.textAlign = "center";
  g.fillText("🏡", hmx, hmy + 6);
  g.font = "bold 12.5px Georgia, serif";
  g.fillStyle = "rgba(242,227,188,.85)";
  const hw2 = g.measureText("Your Homestead").width;
  g.fillRect(hmx - hw2 / 2 - 4, hmy + 10, hw2 + 8, 17);
  g.fillStyle = INK;
  g.fillText("Your Homestead", hmx, hmy + 23);
  // Objective star.
  const pulse = 1 + Math.sin(t * 4) * 0.18;
  g.save();
  g.translate(ox, oy - 24); g.scale(pulse, pulse);
  g.fillStyle = "#c94f3d";
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 7 : 16;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.closePath(); g.fill();
  g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke();
  g.restore();
  // Player.
  g.save();
  g.translate(px, py);
  g.rotate(state.player.angle);
  g.fillStyle = "#2e5d8c";
  g.strokeStyle = "#fff"; g.lineWidth = 2;
  g.beginPath();
  g.moveTo(14, 0); g.lineTo(-9, -8); g.lineTo(-4, 0); g.lineTo(-9, 8);
  g.closePath(); g.fill(); g.stroke();
  g.restore();
  g.fillStyle = INK;
  g.font = "bold 13px Georgia, serif";
  g.fillText("You", px, py - 16);
  g.restore();
  // Title and footer. The title sits on the darkened world above the
  // parchment, so it is lettered in lantern gold with a soft shadow
  // to stay readable against it.
  g.font = "bold 27px Georgia, serif"; g.textAlign = "center";
  g.fillStyle = "rgba(20,16,10,.85)";
  g.fillText("✦  Lantern Vale  ✦", VIEW_W / 2 + 2, my - 20);
  g.fillStyle = "#ffe9a8";
  g.fillText("✦  Lantern Vale  ✦", VIEW_W / 2, my - 22);
  panel(g, VIEW_W / 2 - 520, VIEW_H - 52, 1040, 38, 0.92);
  g.font = "14.5px Georgia, serif";
  g.fillStyle = "rgba(244,232,200,.95)";
  g.fillText(`Waybells ${bellsRung(state)}/9 · 🏡 your homestead (H) · 1–9 fast-travel to a rung bell · C outfits/horses/class/titles · M / Esc closes`,
    VIEW_W / 2, VIEW_H - 28);
}

export function drawDialogue(g, state) {
  const d = state.dialogue;
  if (!d) return;
  const x = 190, y = VIEW_H - 196, w = VIEW_W - 380, h = 150;
  panel(g, x, y, w, h, 0.94);
  // Portrait medallion.
  g.fillStyle = d.npc.color;
  g.beginPath(); g.arc(x + 62, y + 66, 42, 0, 7); g.fill();
  g.strokeStyle = "#ffd23e"; g.lineWidth = 3;
  g.beginPath(); g.arc(x + 62, y + 66, 42, 0, 7); g.stroke();
  g.fillStyle = "#f2c49b";
  g.beginPath(); g.arc(x + 62, y + 58, 21, 0, 7); g.fill();
  g.fillStyle = d.npc.color;
  g.beginPath(); g.arc(x + 62, y + 50, 24, Math.PI, 0); g.fill();
  g.fillStyle = "#2e2a26";
  g.beginPath(); g.arc(x + 54, y + 58, 2.6, 0, 7); g.arc(x + 70, y + 58, 2.6, 0, 7); g.fill();
  g.strokeStyle = "#2e2a26"; g.lineWidth = 2.4;
  g.beginPath(); g.arc(x + 62, y + 66, 8, 0.25, Math.PI - 0.25); g.stroke();
  g.textAlign = "left";
  g.fillStyle = "#ffd23e";
  g.font = "bold 21px Georgia, serif";
  g.fillText(d.npc.name, x + 126, y + 44);
  const nameWidth = g.measureText(d.npc.name).width;
  g.fillStyle = "rgba(244,232,200,.7)";
  g.font = "italic 14.5px Georgia, serif";
  g.fillText(`— ${d.npc.role}`, x + 126 + nameWidth + 14, y + 44);
  g.fillStyle = "#fff6dd";
  g.font = "19px Georgia, serif";
  wrapText(g, d.lines[d.index], x + 126, y + 80, w - 160, 26, 2);
  g.textAlign = "right";
  g.fillStyle = "rgba(244,232,200,.75)";
  g.font = "bold 14px Georgia, serif";
  g.fillText(d.index + 1 < d.lines.length ? "E / click ▸" : "E / click — close", x + w - 22, y + h - 18);
}

export function drawShop(g, state) {
  const shop = state.shop;
  if (!shop) return;
  g.fillStyle = "rgba(16,20,26,.55)";
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = VIEW_W / 2 - 330, y = 58, w = 660, h = 596;
  panel(g, x, y, w, h, 0.96);
  g.textAlign = "center";
  g.fillStyle = "#ffd23e";
  g.font = "bold 27px Georgia, serif";
  g.fillText(`🏮 ${shop.town.name} Market`, VIEW_W / 2, y + 48);
  g.fillStyle = "rgba(244,232,200,.85)";
  g.font = "italic 15.5px Georgia, serif";
  g.fillText(shop.town.blurb, VIEW_W / 2, y + 74);
  g.fillStyle = "#ffd23e";
  g.font = "bold 17px Georgia, serif";
  g.fillText(`Your purse: ${state.player.gold} gold`, VIEW_W / 2, y + 102);
  state.shopItems.forEach((item, i) => {
    const iy = y + 122 + i * 50;
    const selected = i === shop.index;
    if (selected) {
      g.fillStyle = "rgba(255,210,62,.16)";
      g.beginPath(); g.roundRect(x + 26, iy - 8, w - 52, 46, 10); g.fill();
      g.strokeStyle = "#ffd23e"; g.lineWidth = 2;
      g.beginPath(); g.roundRect(x + 26, iy - 8, w - 52, 46, 10); g.stroke();
    }
    g.textAlign = "left";
    g.fillStyle = "#fff6dd";
    g.font = "bold 18.5px Georgia, serif";
    g.fillText(`${i + 1}. ${item.name}`, x + 48, iy + 18);
    g.fillStyle = "rgba(244,232,200,.78)";
    g.font = "14px Georgia, serif";
    g.fillText(item.desc, x + 48, iy + 35);
    g.textAlign = "right";
    g.fillStyle = state.player.gold >= item.price ? "#ffd23e" : "#ff9a8a";
    g.font = "bold 18px Georgia, serif";
    g.fillText(`${item.price} G`, x + w - 48, iy + 24);
  });
  g.textAlign = "center";
  g.fillStyle = "rgba(244,232,200,.8)";
  g.font = "14.5px Georgia, serif";
  g.fillText("W/S or ↑/↓ choose · E / Enter buy · Esc leave", VIEW_W / 2, y + h - 20);
}

export function drawBanner(g, state) {
  const b = state.banner;
  if (!b || b.t <= 0) return;
  const alpha = clamp(Math.min(b.t, 1), 0, 1);
  g.save();
  g.globalAlpha = alpha;
  g.font = "bold 34px Georgia, serif";
  const w = Math.max(g.measureText(b.title).width, 520) + 90;
  panel(g, VIEW_W / 2 - w / 2, 86, w, 96, 0.9);
  g.textAlign = "center";
  g.fillStyle = "#ffe9a8";
  g.fillText(b.title, VIEW_W / 2, 130);
  g.fillStyle = "rgba(244,232,200,.92)";
  g.font = "16.5px Georgia, serif";
  g.textAlign = "left";
  wrapText(g, b.sub, VIEW_W / 2 - g.measureText(b.sub).width / 2, 158, w - 68, 21, 2);
  g.restore();
}

export function drawTitle(g, state, t) {
  // The vale itself is the backdrop; a soft vignette frames the title.
  const grad = g.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, "rgba(18,26,38,.62)");
  grad.addColorStop(0.45, "rgba(18,26,38,.08)");
  grad.addColorStop(1, "rgba(18,26,38,.66)");
  g.fillStyle = grad;
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  g.textAlign = "center";
  g.fillStyle = "rgba(255,217,138,.95)";
  g.font = "bold 21px Georgia, serif";
  g.fillText("✦  A N   O P E N   W O R L D   I N   O N E   V A L E  ✦", VIEW_W / 2, 118);
  g.shadowColor = "rgba(0,0,0,.55)";
  g.shadowBlur = 18; g.shadowOffsetY = 5;
  g.fillStyle = "#fff3d6";
  g.font = "bold 96px Georgia, serif";
  g.fillText("Lantern Vale", VIEW_W / 2, 212);
  g.shadowBlur = 0; g.shadowOffsetY = 0;
  g.fillStyle = "#ffd98a";
  g.font = "italic bold 27px Georgia, serif";
  g.fillText("Ring nine waybells · dress, ride, choose a class · build a homestead", VIEW_W / 2, 258);
  // Bell row.
  for (let i = 0; i < 9; i++) {
    const bx = VIEW_W / 2 + (i - 4) * 52;
    const bob = Math.sin(t * 2 + i * 0.7) * 4;
    g.fillStyle = "#ffd23e";
    g.beginPath();
    g.moveTo(bx - 8, 292 + bob);
    g.quadraticCurveTo(bx - 16, 312 + bob, bx - 19, 324 + bob);
    g.lineTo(bx + 19, 324 + bob);
    g.quadraticCurveTo(bx + 16, 312 + bob, bx + 8, 292 + bob);
    g.closePath(); g.fill();
    g.fillRect(bx - 21, 323 + bob, 42, 5);
  }
  const pulse = 0.72 + Math.sin(t * 3.2) * 0.28;
  panel(g, VIEW_W / 2 - 250, 372, 500, 64, 0.88);
  g.fillStyle = `rgba(255,233,168,${pulse})`;
  g.font = "bold 25px Georgia, serif";
  g.fillText(state.hasSave ? "Press ENTER — continue the journey" : "Press ENTER — begin the journey", VIEW_W / 2, 413);
  if (state.hasSave) {
    g.fillStyle = "rgba(244,232,200,.85)";
    g.font = "16px Georgia, serif";
    g.fillText("N — start a new journey", VIEW_W / 2, 466);
  }
  // Controls card.
  panel(g, VIEW_W / 2 - 430, 500, 860, 168, 0.82);
  g.textAlign = "left";
  CONTROLS.forEach(([key, what], i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = VIEW_W / 2 - 400 + col * 288;
    const y = 538 + row * 40;
    g.fillStyle = "#ffd23e";
    g.font = "bold 15.5px Georgia, serif";
    g.fillText(key, x, y);
    g.fillStyle = "rgba(244,232,200,.92)";
    g.font = "14.5px Georgia, serif";
    g.fillText(what, x, y + 19);
  });
  g.textAlign = "center";
  g.fillStyle = "rgba(244,232,200,.75)";
  g.font = "italic 15px Georgia, serif";
  g.fillText("Four horses, six outfits, three classes, seven titles — rain, snow, dawn and dusk over one vale.", VIEW_W / 2, 700);
}
