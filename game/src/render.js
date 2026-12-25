// Drawing the vale: terrain window, sorted scenery, landmarks with
// silhouettes you can navigate by, and everyone who lives here.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, BELLS } from "./config.js";
import { clamp, lerp } from "./random.js";

export function cameraFor(state) {
  const p = state.player;
  const lookX = p.vx * 0.32, lookY = p.vy * 0.32;
  return {
    x: clamp(p.x + lookX - VIEW_W / 2, 0, WORLD_W - VIEW_W),
    y: clamp(p.y + lookY - VIEW_H / 2, 0, WORLD_H - VIEW_H),
  };
}

function shadow(g, x, y, rx, ry = rx * 0.36) {
  g.fillStyle = "rgba(30,40,25,.28)";
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill();
}

function pine(g, o, t) {
  const s = o.s, sway = Math.sin(t * 0.9 + o.seed) * 1.6;
  shadow(g, o.x, o.y, 26 * s);
  g.fillStyle = "#6b4a2f";
  g.fillRect(o.x - 4 * s, o.y - 22 * s, 8 * s, 24 * s);
  const greens = ["#2f5d3a", "#386b42", "#417a4b"];
  for (let i = 0; i < 3; i++) {
    const w = (44 - i * 10) * s, yBase = o.y - (18 + i * 26) * s;
    g.fillStyle = greens[i];
    g.beginPath();
    g.moveTo(o.x - w + sway * (i + 1) * 0.4, yBase);
    g.lineTo(o.x + sway * (i + 1) * 0.7, yBase - 44 * s);
    g.lineTo(o.x + w + sway * (i + 1) * 0.4, yBase);
    g.closePath(); g.fill();
  }
  if (o.snowCap) {
    g.fillStyle = "rgba(255,255,255,.85)";
    g.beginPath(); g.ellipse(o.x + sway * 2, o.y - 112 * s, 9 * s, 5 * s, 0, 0, 7); g.fill();
  }
}

function oak(g, o, t) {
  const s = o.s, sway = Math.sin(t * 0.8 + o.seed) * 2;
  shadow(g, o.x, o.y, 34 * s);
  g.strokeStyle = "#6b4a2f"; g.lineWidth = 11 * s; g.lineCap = "round";
  g.beginPath(); g.moveTo(o.x, o.y); g.quadraticCurveTo(o.x + 4 * s, o.y - 34 * s, o.x + sway, o.y - 58 * s); g.stroke();
  g.lineWidth = 6 * s;
  g.beginPath(); g.moveTo(o.x + sway * 0.5, o.y - 44 * s); g.lineTo(o.x - 30 * s, o.y - 66 * s); g.stroke();
  g.beginPath(); g.moveTo(o.x + sway * 0.5, o.y - 48 * s); g.lineTo(o.x + 32 * s, o.y - 70 * s); g.stroke();
  const blobs = [[0, -84, 46], [-36, -64, 32], [36, -66, 34], [-14, -102, 30], [18, -100, 28]];
  const greens = ["#4d7d3a", "#5c8f45", "#6ba050", "#55853f", "#649a4a"];
  blobs.forEach(([dx, dy, r], i) => {
    g.fillStyle = greens[i % greens.length];
    g.beginPath(); g.arc(o.x + dx * s + sway, o.y + dy * s, r * s, 0, 7); g.fill();
  });
  g.fillStyle = "rgba(255,240,180,.5)";
  for (let i = 0; i < 5; i++) {
    const a = o.seed + i * 1.7;
    g.beginPath(); g.arc(o.x + Math.cos(a) * 34 * s + sway, o.y - 84 * s + Math.sin(a) * 22 * s, 3.4 * s, 0, 7); g.fill();
  }
}

function rock(g, o) {
  const s = o.s;
  shadow(g, o.x, o.y, 26 * s);
  g.fillStyle = "#8a8f96";
  g.beginPath();
  g.moveTo(o.x - 28 * s, o.y);
  g.lineTo(o.x - 16 * s, o.y - 30 * s);
  g.lineTo(o.x + 8 * s, o.y - 42 * s);
  g.lineTo(o.x + 28 * s, o.y - 16 * s);
  g.lineTo(o.x + 24 * s, o.y);
  g.closePath(); g.fill();
  g.fillStyle = "#a7adb5";
  g.beginPath();
  g.moveTo(o.x - 16 * s, o.y - 30 * s);
  g.lineTo(o.x + 8 * s, o.y - 42 * s);
  g.lineTo(o.x + 10 * s, o.y - 8 * s);
  g.lineTo(o.x - 8 * s, o.y - 6 * s);
  g.closePath(); g.fill();
}

function cactus(g, o, t) {
  const s = o.s;
  shadow(g, o.x, o.y, 20 * s);
  g.strokeStyle = "#4e8a52"; g.lineCap = "round";
  g.lineWidth = 17 * s;
  g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(o.x, o.y - 64 * s); g.stroke();
  g.lineWidth = 11 * s;
  g.beginPath(); g.moveTo(o.x, o.y - 38 * s); g.quadraticCurveTo(o.x - 26 * s, o.y - 38 * s, o.x - 26 * s, o.y - 58 * s); g.stroke();
  g.beginPath(); g.moveTo(o.x, o.y - 28 * s); g.quadraticCurveTo(o.x + 24 * s, o.y - 28 * s, o.x + 24 * s, o.y - 46 * s); g.stroke();
  g.fillStyle = "#f2a7c3";
  g.beginPath(); g.arc(o.x, o.y - 70 * s, 6 * s, 0, 7); g.fill();
  void t;
}

function deadTree(g, o) {
  const s = o.s;
  shadow(g, o.x, o.y, 24 * s);
  g.strokeStyle = "#4a3a34"; g.lineCap = "round";
  g.lineWidth = 9 * s;
  g.beginPath(); g.moveTo(o.x, o.y); g.quadraticCurveTo(o.x - 6 * s, o.y - 44 * s, o.x + 4 * s, o.y - 78 * s); g.stroke();
  g.lineWidth = 5 * s;
  for (const [dx, dy] of [[-38, -88], [34, -96], [-24, -64], [28, -58]]) {
    g.beginPath();
    g.moveTo(o.x, o.y - 52 * s);
    g.quadraticCurveTo(o.x + dx * 0.5 * s, o.y + (dy + 18) * s, o.x + dx * s, o.y + dy * s);
    g.stroke();
  }
  g.fillStyle = "rgba(224,106,58,.8)";
  g.beginPath(); g.arc(o.x + 10 * s, o.y - 4 * s, 4 * s, 0, 7); g.fill();
}

function house(g, o, t, night) {
  const w = o.w, h = o.h;
  const wall = o.wall || "#f0e2c4";
  const shape = o.shape || "gable";
  shadow(g, o.x, o.y + 6, w * 0.62, 16);
  if (o.stilts) { // Ferry Dock houses stand on posts over the damp
    g.strokeStyle = "#6e5238"; g.lineWidth = 6; g.lineCap = "round";
    for (const dx of [-w / 2 + 8, 0, w / 2 - 8]) {
      g.beginPath(); g.moveTo(o.x + dx, o.y - 14); g.lineTo(o.x + dx, o.y + 8); g.stroke();
    }
  }
  g.fillStyle = wall;
  g.fillRect(o.x - w / 2, o.y - h, w, h);
  // Timber framing / stone courses so walls do not all read the same.
  g.strokeStyle = "rgba(122,92,62,.4)"; g.lineWidth = 3;
  g.strokeRect(o.x - w / 2, o.y - h, w, h);
  g.beginPath();
  g.moveTo(o.x - w / 2, o.y - h * 0.52); g.lineTo(o.x + w / 2, o.y - h * 0.52);
  g.moveTo(o.x - w / 4, o.y - h); g.lineTo(o.x - w / 4, o.y);
  g.moveTo(o.x + w / 4, o.y - h); g.lineTo(o.x + w / 4, o.y);
  g.stroke();
  g.fillStyle = "rgba(160,120,80,.35)";
  g.fillRect(o.x - w / 2, o.y - 8, w, 8);
  // Roof: gable, steep, hip, flat adobe or dome, each town its own.
  g.fillStyle = o.roof;
  if (shape === "flat") {
    g.fillRect(o.x - w / 2 - 8, o.y - h - 14, w + 16, 16);
    g.fillStyle = "rgba(255,255,255,.22)";
    g.fillRect(o.x - w / 2 - 8, o.y - h - 14, w + 16, 5);
    g.fillStyle = o.roof;
    g.fillRect(o.x - w / 2 + 6, o.y - h - 30, w * 0.4, 17); // rooftop room
  } else if (shape === "dome") {
    g.beginPath(); g.arc(o.x, o.y - h + 4, w * 0.42, Math.PI, 0); g.fill();
    g.fillStyle = "rgba(255,255,255,.25)";
    g.beginPath(); g.arc(o.x - w * 0.14, o.y - h - w * 0.2, w * 0.16, Math.PI, 0); g.fill();
    g.fillStyle = "#ffd23e";
    g.beginPath(); g.arc(o.x, o.y - h - w * 0.42 - 4, 5, 0, 7); g.fill();
  } else {
    const rise = shape === "steep" ? h * 0.95 : shape === "hip" ? h * 0.44 : h * 0.62;
    const inset = shape === "hip" ? w * 0.2 : 0;
    g.beginPath();
    g.moveTo(o.x - w / 2 - 12, o.y - h);
    g.lineTo(o.x - inset, o.y - h - rise);
    g.lineTo(o.x + inset, o.y - h - rise);
    g.lineTo(o.x + w / 2 + 12, o.y - h);
    g.closePath(); g.fill();
    g.fillStyle = "rgba(255,255,255,.18)";
    g.beginPath();
    g.moveTo(o.x + inset, o.y - h - rise);
    g.lineTo(o.x + w / 2 + 12, o.y - h);
    g.lineTo(o.x, o.y - h);
    g.closePath(); g.fill();
  }
  // Door, windows (lit at night), chimney smoke.
  g.fillStyle = "#7a5230";
  g.fillRect(o.x - 9, o.y - 34, 18, 34);
  g.fillStyle = "#ffd23e";
  g.beginPath(); g.arc(o.x + 5, o.y - 17, 2.4, 0, 7); g.fill();
  const winLit = night > 0.3;
  for (const dx of [-w / 2 + 12, w / 2 - 27]) {
    g.fillStyle = winLit ? "#ffd98a" : "#b8d4de";
    g.fillRect(o.x + dx, o.y - h + 16, 15, 15);
    g.strokeStyle = "#7a5230"; g.lineWidth = 2;
    g.strokeRect(o.x + dx, o.y - h + 16, 15, 15);
    g.beginPath();
    g.moveTo(o.x + dx + 7.5, o.y - h + 16); g.lineTo(o.x + dx + 7.5, o.y - h + 31);
    g.stroke();
  }
  if (o.awning) { // striped shop awning over the door
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? "#f4ead2" : o.roof;
      g.beginPath();
      g.moveTo(o.x - 30 + i * 12, o.y - 40);
      g.lineTo(o.x - 18 + i * 12, o.y - 40);
      g.lineTo(o.x - 14 + i * 12, o.y - 26);
      g.lineTo(o.x - 26 + i * 12, o.y - 26);
      g.closePath(); g.fill();
    }
  }
  if (o.sign) { // hanging inn sign
    g.strokeStyle = "#5d4028"; g.lineWidth = 3.4; g.lineCap = "round";
    g.beginPath(); g.moveTo(o.x + w / 2 - 4, o.y - h + 8); g.lineTo(o.x + w / 2 + 22, o.y - h + 8); g.stroke();
    g.fillStyle = "#c9a87a";
    g.beginPath(); g.roundRect(o.x + w / 2 + 8, o.y - h + 10, 26, 22, 4); g.fill();
    g.strokeStyle = "#7a5c3e"; g.lineWidth = 2;
    g.beginPath(); g.roundRect(o.x + w / 2 + 8, o.y - h + 10, 26, 22, 4); g.stroke();
    g.fillStyle = "#ffd23e";
    g.beginPath(); g.arc(o.x + w / 2 + 21, o.y - h + 21, 6, 0, 7); g.fill();
  }
  const chimneys = o.chimney || 1;
  for (let ci = 0; ci < chimneys; ci++) {
    const cxp = o.x + w * (ci === 0 ? 0.24 : -0.3);
    const cyp = o.y - h - h * 0.52 - (ci ? 10 : 0);
    g.fillStyle = "#9a8a7a";
    g.fillRect(cxp, cyp, 13, 26);
    g.fillStyle = "rgba(255,255,255,.5)";
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.35 + o.seed + i * 0.33 + ci * 0.5) % 1;
      g.globalAlpha = 0.4 * (1 - ph);
      g.beginPath();
      g.arc(cxp + 7 + ph * 16, cyp - ph * 44, 5 + ph * 9, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  }
}

function lamp(g, o, night) {
  g.strokeStyle = "#4a3b2c"; g.lineWidth = 4; g.lineCap = "round";
  g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(o.x, o.y - 44); g.stroke();
  const glow = 0.35 + night * 0.65;
  const grad = g.createRadialGradient(o.x, o.y - 50, 2, o.x, o.y - 50, 52);
  grad.addColorStop(0, `rgba(255,214,120,${0.55 * glow})`);
  grad.addColorStop(1, "rgba(255,214,120,0)");
  g.fillStyle = grad;
  g.beginPath(); g.arc(o.x, o.y - 50, 52, 0, 7); g.fill();
  g.fillStyle = "#ffd678";
  g.beginPath(); g.arc(o.x, o.y - 50, 6.5, 0, 7); g.fill();
  g.strokeStyle = "#4a3b2c"; g.lineWidth = 2;
  g.strokeRect(o.x - 8, o.y - 60, 16, 20);
}

function bellTower(g, o, state, t) {
  const rung = state.quest.rung.has(o.bellId);
  shadow(g, o.x, o.y + 8, 58, 18);
  // Stone plinth and four posts.
  g.fillStyle = "#b9b0a0";
  g.beginPath(); g.ellipse(o.x, o.y + 4, 62, 22, 0, 0, 7); g.fill();
  g.fillStyle = "#a89e8c";
  g.beginPath(); g.ellipse(o.x, o.y, 54, 18, 0, 0, 7); g.fill();
  g.fillStyle = "#7a5c3e";
  for (const dx of [-38, 38]) g.fillRect(o.x + dx - 6, o.y - 128, 12, 128);
  g.fillRect(o.x - 52, o.y - 140, 104, 14);
  // Pitched cap.
  g.fillStyle = rung ? "#c98a3d" : "#8c6a4a";
  g.beginPath();
  g.moveTo(o.x - 62, o.y - 140);
  g.lineTo(o.x, o.y - 196);
  g.lineTo(o.x + 62, o.y - 140);
  g.closePath(); g.fill();
  g.fillStyle = "#ffd23e";
  g.beginPath(); g.arc(o.x, o.y - 200, 7, 0, 7); g.fill();
  // The bell itself, swinging gently once rung.
  const swing = rung ? Math.sin(t * 2.2 + o.seed) * 0.16 : Math.sin(t * 0.7 + o.seed) * 0.03;
  g.save();
  g.translate(o.x, o.y - 126);
  g.rotate(swing);
  const grad = g.createLinearGradient(-30, 0, 30, 0);
  grad.addColorStop(0, rung ? "#b8862e" : "#8f8578");
  grad.addColorStop(0.5, rung ? "#ffd23e" : "#c9c0ae");
  grad.addColorStop(1, rung ? "#b8862e" : "#8f8578");
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(-13, 0);
  g.quadraticCurveTo(-30, 34, -36, 58);
  g.lineTo(36, 58);
  g.quadraticCurveTo(30, 34, 13, 0);
  g.closePath(); g.fill();
  g.fillRect(-40, 56, 80, 9);
  g.fillStyle = "#6e5a34";
  g.beginPath(); g.arc(0, 74, 8, 0, 7); g.fill();
  g.restore();
  if (rung) {
    const pulse = 0.5 + Math.sin(t * 2.4 + o.seed) * 0.2;
    const glow = g.createRadialGradient(o.x, o.y - 92, 4, o.x, o.y - 92, 110);
    glow.addColorStop(0, `rgba(255,210,62,${0.34 * pulse + 0.14})`);
    glow.addColorStop(1, "rgba(255,210,62,0)");
    g.fillStyle = glow;
    g.beginPath(); g.arc(o.x, o.y - 92, 110, 0, 7); g.fill();
  }
}

function landmark(g, o, t, night) {
  shadow(g, o.x, o.y + 8, 70, 20);
  if (o.kind === "lighthouse") {
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? "#e8e0d0" : "#c94f3d";
      const w = 56 - i * 6;
      g.fillRect(o.x - w / 2, o.y - 52 - i * 46, w, 47);
    }
    g.fillStyle = "#3a4a5a";
    g.beginPath(); g.moveTo(o.x - 30, o.y - 282); g.lineTo(o.x, o.y - 326); g.lineTo(o.x + 30, o.y - 282); g.closePath(); g.fill();
    const beam = 0.25 + night * 0.75;
    const a = t * 0.45;
    const grad = g.createLinearGradient(o.x, o.y - 268, o.x + Math.cos(a) * 420, o.y - 268 + Math.sin(a) * 90);
    grad.addColorStop(0, `rgba(255,240,180,${0.5 * beam})`);
    grad.addColorStop(1, "rgba(255,240,180,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(o.x, o.y - 268);
    g.lineTo(o.x + Math.cos(a - 0.09) * 430, o.y - 268 + Math.sin(a - 0.09) * 110);
    g.lineTo(o.x + Math.cos(a + 0.09) * 430, o.y - 268 + Math.sin(a + 0.09) * 110);
    g.closePath(); g.fill();
    g.fillStyle = "#ffe9a8";
    g.beginPath(); g.arc(o.x, o.y - 268, 13, 0, 7); g.fill();
  } else if (o.kind === "windmill") {
    g.fillStyle = "#e8dcc0";
    g.beginPath();
    g.moveTo(o.x - 44, o.y); g.lineTo(o.x - 26, o.y - 170); g.lineTo(o.x + 26, o.y - 170); g.lineTo(o.x + 44, o.y);
    g.closePath(); g.fill();
    g.fillStyle = "#8c5a3a";
    g.beginPath(); g.moveTo(o.x - 36, o.y - 170); g.lineTo(o.x, o.y - 216); g.lineTo(o.x + 36, o.y - 170); g.closePath(); g.fill();
    g.fillStyle = night > 0.35 ? "#ffd98a" : "#b8d4de";
    g.fillRect(o.x - 10, o.y - 120, 20, 24);
    g.fillStyle = "#7a5230"; g.fillRect(o.x - 11, o.y - 44, 22, 44);
    g.save();
    g.translate(o.x, o.y - 182);
    g.rotate(t * 0.55);
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2);
      g.fillStyle = "#f4ead2";
      g.beginPath();
      g.moveTo(0, 0); g.lineTo(14, -108); g.lineTo(42, -100); g.lineTo(10, 0);
      g.closePath(); g.fill();
      g.strokeStyle = "#8c6a4a"; g.lineWidth = 3; g.stroke();
    }
    g.restore();
    g.fillStyle = "#6e4a2e";
    g.beginPath(); g.arc(o.x, o.y - 182, 10, 0, 7); g.fill();
  } else if (o.kind === "observatory") {
    g.fillStyle = "#d8d2e4";
    g.fillRect(o.x - 78, o.y - 96, 156, 96);
    g.fillStyle = "#5b6fb8";
    g.beginPath(); g.arc(o.x, o.y - 96, 82, Math.PI, 0); g.fill();
    g.fillStyle = "#46548f";
    g.fillRect(o.x - 14, o.y - 182, 28, 52);
    g.save();
    g.translate(o.x + 6, o.y - 150); g.rotate(-0.62);
    g.fillStyle = "#c9a84c"; g.fillRect(0, -13, 148, 26);
    g.fillStyle = "#8a6d2e"; g.fillRect(132, -17, 20, 34);
    g.fillStyle = "#b8d4de"; g.beginPath(); g.ellipse(152, 0, 6, 14, 0, 0, 7); g.fill();
    g.restore();
    g.fillStyle = night > 0.35 ? "#ffd98a" : "#b8d4de";
    for (const dx of [-52, -18, 24, 56]) g.fillRect(o.x + dx, o.y - 66, 18, 22);
    g.fillStyle = "#4a3b6e"; g.fillRect(o.x - 13, o.y - 48, 26, 48);
  } else if (o.kind === "watchtower") {
    g.fillStyle = "#8a6a4a";
    for (const dx of [-34, 34]) g.fillRect(o.x + dx - 6, o.y - 190, 12, 190);
    g.strokeStyle = "#75573c"; g.lineWidth = 7;
    g.beginPath(); g.moveTo(o.x - 34, o.y - 20); g.lineTo(o.x + 34, o.y - 120); g.stroke();
    g.beginPath(); g.moveTo(o.x + 34, o.y - 20); g.lineTo(o.x - 34, o.y - 120); g.stroke();
    g.fillStyle = "#a87f52"; g.fillRect(o.x - 58, o.y - 206, 116, 18);
    g.fillStyle = "#c9b18a"; g.fillRect(o.x - 52, o.y - 262, 104, 58);
    g.fillStyle = "#5d7d46";
    g.beginPath(); g.moveTo(o.x - 66, o.y - 262); g.lineTo(o.x, o.y - 318); g.lineTo(o.x + 66, o.y - 262); g.closePath(); g.fill();
    g.fillStyle = "#3a2e22"; g.fillRect(o.x - 20, o.y - 248, 40, 30);
  } else if (o.kind === "shrine") {
    g.fillStyle = "#cfd8e2";
    g.beginPath(); g.moveTo(o.x - 84, o.y); g.lineTo(o.x, o.y - 150); g.lineTo(o.x + 84, o.y); g.closePath(); g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath(); g.moveTo(o.x - 34, o.y - 92); g.lineTo(o.x, o.y - 150); g.lineTo(o.x + 34, o.y - 92);
    g.lineTo(o.x + 14, o.y - 104); g.lineTo(o.x, o.y - 92); g.lineTo(o.x - 16, o.y - 106);
    g.closePath(); g.fill();
    g.fillStyle = "#8a94a8";
    g.fillRect(o.x - 30, o.y - 58, 60, 58);
    g.fillStyle = "#ffd98a"; g.fillRect(o.x - 12, o.y - 44, 24, 44);
  } else if (o.kind === "forge") {
    g.fillStyle = "#6e5a52"; g.fillRect(o.x - 72, o.y - 84, 144, 84);
    g.fillStyle = "#4c3e3a";
    g.beginPath(); g.moveTo(o.x - 86, o.y - 84); g.lineTo(o.x, o.y - 140); g.lineTo(o.x + 86, o.y - 84); g.closePath(); g.fill();
    g.fillStyle = "#5a4a44"; g.fillRect(o.x + 38, o.y - 168, 26, 62);
    const flicker = 0.75 + Math.sin(t * 9 + o.seed) * 0.25;
    const grad = g.createRadialGradient(o.x - 20, o.y - 26, 3, o.x - 20, o.y - 26, 66);
    grad.addColorStop(0, `rgba(255,170,60,${0.75 * flicker})`);
    grad.addColorStop(1, "rgba(255,120,40,0)");
    g.fillStyle = grad; g.beginPath(); g.arc(o.x - 20, o.y - 26, 66, 0, 7); g.fill();
    g.fillStyle = "#ffb03a"; g.fillRect(o.x - 38, o.y - 44, 36, 44);
    g.fillStyle = "#3a2e2a"; g.fillRect(o.x + 22, o.y - 46, 26, 46);
  } else if (o.kind === "stable") {
    g.fillStyle = "#c9a87a"; g.fillRect(o.x - 84, o.y - 76, 168, 76);
    g.fillStyle = "#8c5a3a";
    g.beginPath(); g.moveTo(o.x - 98, o.y - 76); g.lineTo(o.x, o.y - 132); g.lineTo(o.x + 98, o.y - 76); g.closePath(); g.fill();
    g.fillStyle = "#5d4028";
    for (const dx of [-58, 0, 58]) g.fillRect(o.x + dx - 20, o.y - 58, 40, 58);
    g.strokeStyle = "#e8dcc0"; g.lineWidth = 3;
    for (const dx of [-58, 0, 58]) {
      g.beginPath(); g.moveTo(o.x + dx - 20, o.y - 58); g.lineTo(o.x + dx + 20, o.y); g.stroke();
      g.beginPath(); g.moveTo(o.x + dx + 20, o.y - 58); g.lineTo(o.x + dx - 20, o.y); g.stroke();
    }
  } else if (o.kind === "jetty") {
    // One continuous plank deck on posts sunk in the water, so the
    // jetty reads as a dock you can step onto, not floating crates.
    g.fillStyle = "rgba(30,40,25,.25)";
    g.beginPath(); g.ellipse(o.x, o.y + 26, 108, 14, 0, 0, 7); g.fill();
    g.fillStyle = "#6e5238";
    for (const dx of [-92, -46, 0, 46, 92]) g.fillRect(o.x + dx - 5, o.y + 6, 10, 30);
    g.fillStyle = "#8a6a4a";
    g.fillRect(o.x - 104, o.y - 18, 208, 30);
    g.fillStyle = "#75573c";
    for (let i = 0; i < 8; i++) g.fillRect(o.x - 104 + i * 26, o.y - 18, 3, 30);
    g.fillRect(o.x - 104, o.y + 8, 208, 4);
    g.fillStyle = "#9a7a52";
    g.fillRect(o.x - 104, o.y - 22, 208, 5);
    g.fillStyle = "#5d4028";
    for (const dx of [-96, 96]) { g.beginPath(); g.arc(o.x + dx, o.y - 26, 6, 0, 7); g.fill(); }
  }
}

function smallObject(g, o, t) {
  if (o.kind === "bush") {
    shadow(g, o.x, o.y, 22 * o.s, 8 * o.s);
    g.fillStyle = "#527f42";
    for (const [dx, dy, r] of [[-14, -12, 17], [12, -14, 19], [0, -24, 18]]) {
      g.beginPath(); g.arc(o.x + dx * o.s, o.y + dy * o.s, r * o.s, 0, 7); g.fill();
    }
    g.fillStyle = "#c94f6d";
    for (let i = 0; i < 4; i++) {
      const a = o.seed + i * 1.9;
      g.beginPath(); g.arc(o.x + Math.cos(a) * 16 * o.s, o.y - 16 * o.s + Math.sin(a) * 8 * o.s, 3, 0, 7); g.fill();
    }
  } else if (o.kind === "flowers") {
    const colors = ["#f2a7c3", "#ffd23e", "#ffffff", "#b7a7f2"];
    for (let i = 0; i < 6; i++) {
      const dx = Math.sin(o.seed * 7 + i * 2.4) * 22, dy = Math.cos(o.seed * 5 + i * 1.8) * 10;
      g.fillStyle = colors[(i + Math.floor(o.seed)) % 4];
      g.beginPath(); g.arc(o.x + dx, o.y + dy, 3.6, 0, 7); g.fill();
    }
  } else if (o.kind === "grass") {
    g.strokeStyle = "rgba(70,120,55,.8)"; g.lineWidth = 2.4; g.lineCap = "round";
    for (let i = -2; i <= 2; i++) {
      const sway = Math.sin(t * 1.6 + o.seed + i) * 3;
      g.beginPath();
      g.moveTo(o.x + i * 6, o.y);
      g.quadraticCurveTo(o.x + i * 6 + sway, o.y - 12, o.x + i * 8 + sway * 1.6, o.y - 20 - Math.abs(i) * -2);
      g.stroke();
    }
  } else if (o.kind === "well") {
    shadow(g, o.x, o.y + 4, 34, 12);
    g.fillStyle = "#a89e8c"; g.beginPath(); g.ellipse(o.x, o.y, 32, 15, 0, 0, 7); g.fill();
    g.fillStyle = "#3d7ea6"; g.beginPath(); g.ellipse(o.x, o.y - 3, 23, 10, 0, 0, 7); g.fill();
    g.fillStyle = "#7a5c3e";
    g.fillRect(o.x - 30, o.y - 56, 7, 56); g.fillRect(o.x + 23, o.y - 56, 7, 56);
    g.fillStyle = "#b8543f";
    g.beginPath(); g.moveTo(o.x - 42, o.y - 54); g.lineTo(o.x, o.y - 84); g.lineTo(o.x + 42, o.y - 54); g.closePath(); g.fill();
  } else if (o.kind === "fence") {
    g.fillStyle = "#9a7a52";
    g.fillRect(o.x - 3, o.y - 30, 6, 30);
    g.fillRect(o.x - 20, o.y - 24, 40, 5);
    g.fillRect(o.x - 20, o.y - 13, 40, 5);
  } else if (o.kind === "stall") {
    // Market stall: striped awning, crates of produce, a hanging lantern.
    shadow(g, o.x, o.y + 6, 62, 16);
    g.fillStyle = "#8a6a4a";
    g.fillRect(o.x - 54, o.y - 26, 108, 30);
    const goods = ["#e0524a", "#f2a03d", "#7ec850", "#b7a7f2", "#ffd23e"];
    for (let i = 0; i < 5; i++) {
      g.fillStyle = goods[i];
      for (let j = 0; j < 3; j++) {
        g.beginPath(); g.arc(o.x - 40 + i * 20 + (j % 2) * 6, o.y - 30 - Math.floor(j / 2) * 8, 6.4, 0, 7); g.fill();
      }
    }
    g.strokeStyle = "#6e4a2e"; g.lineWidth = 5; g.lineCap = "round";
    g.beginPath(); g.moveTo(o.x - 56, o.y + 2); g.lineTo(o.x - 56, o.y - 74); g.stroke();
    g.beginPath(); g.moveTo(o.x + 56, o.y + 2); g.lineTo(o.x + 56, o.y - 74); g.stroke();
    for (let i = 0; i < 6; i++) {
      g.fillStyle = i % 2 ? "#f4ead2" : (o.roof || "#c94f3d");
      g.beginPath();
      g.moveTo(o.x - 66 + i * 22, o.y - 72);
      g.lineTo(o.x - 44 + i * 22, o.y - 72);
      g.lineTo(o.x - 38 + i * 22, o.y - 46);
      g.lineTo(o.x - 60 + i * 22, o.y - 46);
      g.closePath(); g.fill();
    }
    g.fillStyle = "#ffd678";
    g.beginPath(); g.arc(o.x + 48, o.y - 40, 5.4, 0, 7); g.fill();
  } else if (o.kind === "signpost") {
    g.fillStyle = "#7a5c3e"; g.fillRect(o.x - 3, o.y - 52, 6, 52);
    g.fillStyle = "#c9a87a";
    g.beginPath();
    g.moveTo(o.x - 8, o.y - 66); g.lineTo(o.x + 58, o.y - 66); g.lineTo(o.x + 70, o.y - 55);
    g.lineTo(o.x + 58, o.y - 44); g.lineTo(o.x - 8, o.y - 44);
    g.closePath(); g.fill();
    g.fillStyle = "#4a3826";
    g.font = "bold 12px Georgia, serif";
    g.textAlign = "left";
    const label = (o.label || "").slice(0, 14);
    g.fillText(label, o.x - 2, o.y - 51);
  }
}

export function drawObject(g, o, state, t, night) {
  switch (o.kind) {
    case "pine": pine(g, o, t); break;
    case "oak": oak(g, o, t); break;
    case "rock": rock(g, o); break;
    case "cactus": cactus(g, o, t); break;
    case "deadTree": deadTree(g, o); break;
    case "house": house(g, o, t, night); break;
    case "lamp": lamp(g, o, night); break;
    case "bellTower": bellTower(g, o, state, t); break;
    case "lighthouse": case "windmill": case "observatory": case "watchtower":
    case "shrine": case "forge": case "stable": case "jetty":
      landmark(g, o, t, night); break;
    default: smallObject(g, o, t);
  }
}

// A hooded traveler with a red scarf; NPCs share the body, own colours.
export function drawPerson(g, x, y, { face = 1, phase = 0, moving = false, color = "#3f7d8c", hood = "#2e5d6e", skin = "#f2c49b", swing = 0, hurt = false, scale = 1, outfit = null } = {}) {
  if (outfit) { color = outfit.color; hood = outfit.hood; }
  const bob = moving ? Math.abs(Math.sin(phase)) * 4 : Math.sin(phase * 0.6) * 1.2;
  const legSwing = moving ? Math.sin(phase) * 11 : 0;
  shadow(g, x, y + 4, 17 * scale, 6 * scale);
  g.save();
  g.translate(x, y - bob);
  g.scale(face * scale, scale);
  // Legs and boots.
  g.strokeStyle = "#4a3b2c"; g.lineWidth = 7; g.lineCap = "round";
  g.beginPath(); g.moveTo(-3, -18); g.lineTo(-3 + legSwing, 0); g.stroke();
  g.beginPath(); g.moveTo(4, -18); g.lineTo(4 - legSwing, 0); g.stroke();
  // Cloak body.
  g.fillStyle = hurt ? "#e06a5c" : color;
  g.beginPath();
  g.moveTo(-13, -16);
  g.quadraticCurveTo(-16, -46, -8, -58);
  g.quadraticCurveTo(0, -64, 9, -58);
  g.quadraticCurveTo(16, -44, 13, -16);
  g.quadraticCurveTo(0, -9, -13, -16);
  g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,255,.16)";
  g.beginPath(); g.ellipse(4, -42, 6, 15, 0.2, 0, 7); g.fill();
  // Belt and satchel.
  g.fillStyle = "#6e4a2e"; g.fillRect(-12, -30, 25, 6);
  g.fillStyle = "#a87f52"; g.fillRect(-19, -28, 11, 13);
  // Cape / scarf flowing behind, in the outfit's colours.
  g.fillStyle = outfit ? outfit.cape : "#c94f3d";
  g.beginPath();
  g.moveTo(-4, -56);
  g.quadraticCurveTo(-26 - Math.sin(phase * 1.3) * 4, -50, -32, -38 + Math.sin(phase * 1.7) * 3);
  g.quadraticCurveTo(-18, -40, -6, -46);
  g.closePath(); g.fill();
  g.fillRect(-8, -60, 17, 8);
  // Head and hood.
  g.fillStyle = skin;
  g.beginPath(); g.arc(2, -68, 11, 0, 7); g.fill();
  g.fillStyle = hurt ? "#e06a5c" : hood;
  g.beginPath();
  g.arc(0, -70, 14, Math.PI * 0.75, Math.PI * 2.05);
  g.quadraticCurveTo(-14, -56, -7, -54);
  g.quadraticCurveTo(-2, -62, 4, -62);
  g.closePath(); g.fill();
  if (outfit && outfit.hat === "helm") { // knight helm with a plume
    g.fillStyle = "#c9d2de";
    g.beginPath(); g.arc(0, -70, 14.5, Math.PI, 0); g.fill();
    g.fillRect(-14, -72, 29, 7);
    g.fillStyle = "#7a2e3a";
    g.beginPath();
    g.moveTo(-4, -84);
    g.quadraticCurveTo(-24 - Math.sin(phase * 1.4) * 3, -88, -30, -72);
    g.quadraticCurveTo(-14, -76, -2, -76);
    g.closePath(); g.fill();
  } else if (outfit && outfit.hat === "cap") { // ranger cap and feather
    g.fillStyle = "#38603a";
    g.beginPath(); g.arc(0, -72, 13, Math.PI, 0); g.fill();
    g.fillRect(2, -74, 17, 4.4);
    g.strokeStyle = "#ffd23e"; g.lineWidth = 3; g.lineCap = "round";
    g.beginPath(); g.moveTo(-8, -82); g.quadraticCurveTo(-18, -96, -12, -104); g.stroke();
  } else if (outfit && outfit.hat === "turban") { // dune dancer turban
    g.fillStyle = "#f2e3bc";
    g.beginPath(); g.ellipse(0, -78, 15, 10, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(0, -84, 10, 7, 0, 0, 7); g.fill();
    g.fillStyle = "#c94f6d";
    g.beginPath(); g.arc(9, -80, 3.6, 0, 7); g.fill();
  } else if (outfit && outfit.hat === "band") { // smith headband
    g.fillStyle = "#e06a3a";
    g.fillRect(-13, -80, 27, 7);
    g.beginPath();
    g.moveTo(-13, -76); g.lineTo(-24, -64 + Math.sin(phase * 1.6) * 3); g.lineTo(-15, -70);
    g.closePath(); g.fill();
  }
  g.fillStyle = "#2e2a26";
  g.beginPath(); g.arc(8, -68, 1.9, 0, 7); g.fill();
  g.fillStyle = "rgba(240,140,120,.55)";
  g.beginPath(); g.arc(10, -63, 3.2, 0, 7); g.fill();
  // Arm and sword.
  const armA = swing > 0 ? lerp(1.9, -0.7, 1 - swing) : 0.55 + (moving ? Math.sin(phase) * 0.3 : 0);
  g.strokeStyle = color; g.lineWidth = 7;
  g.beginPath();
  g.moveTo(8, -50);
  g.lineTo(8 + Math.cos(armA) * 17, -50 + Math.sin(armA) * 17);
  g.stroke();
  if (swing > 0 || swing === -1) {
    const hx = 8 + Math.cos(armA) * 17, hy = -50 + Math.sin(armA) * 17;
    g.save();
    g.translate(hx, hy); g.rotate(armA - 0.5);
    g.fillStyle = outfit ? outfit.blade : "#dfe6ec"; g.fillRect(0, -2.6, 40, 5.2);
    g.beginPath(); g.moveTo(40, -2.6); g.lineTo(50, 0); g.lineTo(40, 2.6); g.closePath(); g.fill();
    g.fillStyle = "#c9a84c"; g.fillRect(-3, -7, 5, 14);
    g.restore();
    if (swing > 0) {
      g.strokeStyle = `rgba(255,255,255,${0.55 * swing})`;
      g.lineWidth = 9;
      g.beginPath(); g.arc(6, -44, 52, armA - 1.15, armA + 0.25); g.stroke();
    }
  }
  g.restore();
}

export function drawHorse(g, h, rider, type = null) {
  const bodyC = type ? type.body : "#9a6a42";
  const maneC = type ? type.mane : "#4a3220";
  const blanketC = type ? type.blanket : "#c94f3d";
  const hs = type ? type.scale : 1;
  const trot = Math.sin(h.phase * 2);
  shadow(g, h.x, h.y + 8, 52, 15);
  g.save();
  g.translate(h.x, h.y);
  g.scale(h.face * hs, hs);
  // Legs.
  g.strokeStyle = maneC; g.lineWidth = 8; g.lineCap = "round";
  const legs = [[-30, trot * 13], [-18, -trot * 13], [26, -trot * 13], [38, trot * 13]];
  for (const [lx, sw] of legs) {
    g.beginPath(); g.moveTo(lx, -34); g.lineTo(lx + sw, 2); g.stroke();
  }
  // Body.
  g.fillStyle = bodyC;
  g.beginPath(); g.ellipse(2, -50, 52, 27, 0, 0, 7); g.fill();
  g.fillStyle = "rgba(255,255,255,.16)";
  g.beginPath(); g.ellipse(8, -58, 42, 19, -0.06, 0, 7); g.fill();
  // Tail.
  g.strokeStyle = maneC; g.lineWidth = 9;
  g.beginPath();
  g.moveTo(-48, -62);
  g.quadraticCurveTo(-66, -40 + trot * 5, -58, -8);
  g.stroke();
  // Neck and head, lowered to graze when idle.
  const graze = rider ? 0 : Math.max(0, Math.sin(h.graze * 0.5)) * 26;
  g.strokeStyle = bodyC; g.lineWidth = 24;
  g.beginPath(); g.moveTo(38, -62); g.quadraticCurveTo(58, -84 + graze * 0.5, 72, -92 + graze); g.stroke();
  g.save();
  g.translate(76, -94 + graze);
  g.rotate(0.5 + graze * 0.012);
  g.fillStyle = bodyC;
  g.beginPath(); g.ellipse(10, 0, 24, 12, 0.25, 0, 7); g.fill();
  g.fillStyle = maneC;
  g.beginPath(); g.moveTo(-8, -10); g.lineTo(-2, -26); g.lineTo(5, -11); g.closePath(); g.fill();
  g.fillStyle = "#2e2a26";
  g.beginPath(); g.arc(6, -4, 2.6, 0, 7); g.fill();
  g.fillStyle = "#5d4028";
  g.beginPath(); g.arc(28, 6, 3, 0, 7); g.fill();
  g.restore();
  // Mane.
  g.strokeStyle = maneC; g.lineWidth = 10;
  g.beginPath(); g.moveTo(30, -76); g.quadraticCurveTo(52, -96 + graze * 0.4, 68, -104 + graze); g.stroke();
  // Saddle blanket and saddle.
  g.fillStyle = blanketC; g.fillRect(-20, -72, 44, 26);
  g.fillStyle = "#ffd23e"; g.fillRect(-20, -50, 44, 5);
  g.fillStyle = "#6e4a2e";
  g.beginPath(); g.ellipse(2, -74, 19, 9, 0, 0, 7); g.fill();
  if (type && type.id === "ember") { // warhorse barding
    g.fillStyle = "#8c97a8";
    g.beginPath(); g.ellipse(30, -52, 24, 22, 0, 0, 7); g.fill();
    g.fillStyle = "#aab6c6";
    g.beginPath(); g.ellipse(34, -58, 17, 15, 0, 0, 7); g.fill();
    g.fillStyle = "#7a2e3a";
    g.beginPath(); g.arc(30, -52, 6, 0, 7); g.fill();
  }
  if (type && (type.id === "gale" || type.id === "frost")) { // feathered fetlocks
    g.strokeStyle = maneC; g.lineWidth = 5; g.lineCap = "round";
    for (const lx of [-30, -18, 26, 38]) {
      g.beginPath(); g.moveTo(lx, -8); g.lineTo(lx - 7, 3); g.stroke();
    }
  }
  g.restore();
}

export function drawBoat(g, b, t) {
  shadow(g, b.x, b.y + 12, 58, 16);
  g.save();
  g.translate(b.x, b.y + Math.sin(t * 1.8) * 2.4);
  g.rotate(b.angle);
  if (b.wake > 0.08) {
    g.strokeStyle = `rgba(255,255,255,${0.4 * b.wake})`;
    g.lineWidth = 3;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(-44, s * 12);
      g.quadraticCurveTo(-92, s * 30, -140, s * 44);
      g.stroke();
    }
  }
  // Hull.
  g.fillStyle = "#8a5a38";
  g.beginPath();
  g.moveTo(-52, -20); g.lineTo(34, -20); g.quadraticCurveTo(62, 0, 34, 20);
  g.lineTo(-52, 20); g.quadraticCurveTo(-64, 0, -52, -20);
  g.closePath(); g.fill();
  g.fillStyle = "#a87a4e";
  g.beginPath();
  g.moveTo(-46, -14); g.lineTo(30, -14); g.quadraticCurveTo(50, 0, 30, 14);
  g.lineTo(-46, 14); g.quadraticCurveTo(-56, 0, -46, -14);
  g.closePath(); g.fill();
  g.fillStyle = "#7a5230";
  g.fillRect(-34, -14, 9, 28); g.fillRect(4, -14, 9, 28);
  // Mast and sail.
  g.strokeStyle = "#5d4028"; g.lineWidth = 5; g.lineCap = "round";
  g.beginPath(); g.moveTo(-4, 0); g.lineTo(-4, -96); g.stroke();
  const billow = Math.sin(t * 2.2) * 5;
  g.fillStyle = "#f4ead2";
  g.beginPath();
  g.moveTo(-1, -94);
  g.quadraticCurveTo(38 + billow, -62, 30, -18);
  g.lineTo(-1, -18);
  g.closePath(); g.fill();
  g.fillStyle = "#c94f3d";
  g.beginPath(); g.arc(14 + billow * 0.5, -56, 9, 0, 7); g.fill();
  g.fillStyle = "#ffd23e";
  g.beginPath();
  g.moveTo(-4, -96); g.lineTo(24, -90); g.lineTo(-4, -83);
  g.closePath(); g.fill();
  g.restore();
}

export function drawEnemy(g, e, t) {
  const squash = 1 + Math.sin(e.phase * 1.7) * 0.09;
  shadow(g, e.x, e.y + 4, 24, 8);
  g.save();
  g.translate(e.x, e.y);
  g.scale(e.face, 1);
  const flash = e.hurt > 0;
  if (e.type === "slime") {
    g.fillStyle = flash ? "#ffffff" : "#7ec850";
    g.beginPath(); g.ellipse(0, -16 * squash, 25, 19 * squash, 0, 0, 7); g.fill();
    g.fillStyle = "rgba(255,255,255,.45)";
    g.beginPath(); g.ellipse(-8, -27 * squash, 9, 6, -0.5, 0, 7); g.fill();
    g.fillStyle = "#2e4a22";
    g.beginPath(); g.arc(7, -18, 3, 0, 7); g.arc(17, -18, 3, 0, 7); g.fill();
    g.strokeStyle = "#2e4a22"; g.lineWidth = 2.4;
    g.beginPath(); g.arc(12, -11, 5, 0.15, Math.PI - 0.4); g.stroke();
  } else if (e.type === "wolf") {
    const run = Math.sin(e.phase * 2.4);
    g.strokeStyle = flash ? "#fff" : "#565d68"; g.lineWidth = 7; g.lineCap = "round";
    for (const [lx, sw] of [[-20, run * 10], [-10, -run * 10], [16, -run * 10], [26, run * 10]]) {
      g.beginPath(); g.moveTo(lx, -26); g.lineTo(lx + sw, 0); g.stroke();
    }
    g.fillStyle = flash ? "#fff" : "#6b7280";
    g.beginPath(); g.ellipse(0, -36, 36, 19, 0, 0, 7); g.fill();
    g.strokeStyle = flash ? "#fff" : "#565d68"; g.lineWidth = 8;
    g.beginPath(); g.moveTo(-34, -42); g.quadraticCurveTo(-52, -34 + run * 4, -54, -18); g.stroke();
    g.fillStyle = flash ? "#fff" : "#7d8593";
    g.beginPath(); g.ellipse(38, -48, 18, 13, 0.3, 0, 7); g.fill();
    g.beginPath(); g.moveTo(26, -58); g.lineTo(30, -74); g.lineTo(38, -59); g.closePath(); g.fill();
    g.fillStyle = "#e8e0d0";
    g.beginPath(); g.moveTo(48, -42); g.lineTo(62, -36); g.lineTo(47, -33); g.closePath(); g.fill();
    g.fillStyle = "#c94f3d";
    g.beginPath(); g.arc(42, -50, 2.8, 0, 7); g.fill();
  } else if (e.type === "imp") {
    const hop = Math.abs(Math.sin(e.phase * 1.9)) * 12;
    g.translate(0, -hop);
    g.fillStyle = flash ? "#fff" : "#e06a3a";
    g.beginPath(); g.ellipse(0, -22, 19, 23, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(2, -50, 15, 0, 7); g.fill();
    g.fillStyle = "#8c3a22";
    g.beginPath(); g.moveTo(-10, -60); g.quadraticCurveTo(-24, -82, -14, -70); g.quadraticCurveTo(-6, -66, -4, -58); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(14, -60); g.quadraticCurveTo(28, -82, 18, -70); g.quadraticCurveTo(10, -66, 8, -58); g.closePath(); g.fill();
    g.fillStyle = "#ffd23e";
    g.beginPath(); g.arc(-3, -52, 3, 0, 7); g.arc(9, -52, 3, 0, 7); g.fill();
    g.strokeStyle = "#8c3a22"; g.lineWidth = 3;
    g.beginPath(); g.arc(3, -42, 7, 0.2, Math.PI - 0.2); g.stroke();
    // Little pitchfork.
    g.strokeStyle = "#5d4028"; g.lineWidth = 4; g.lineCap = "round";
    g.beginPath(); g.moveTo(20, -8); g.lineTo(30, -58); g.stroke();
    g.strokeStyle = "#c9ccd2"; g.lineWidth = 3;
    for (const dx of [-6, 0, 6]) {
      g.beginPath(); g.moveTo(30 + dx, -58); g.lineTo(31 + dx, -74); g.stroke();
    }
  } else if (e.type === "scorpion") {
    g.strokeStyle = flash ? "#fff" : "#a87f2e"; g.lineWidth = 5; g.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      const wig = Math.sin(e.phase * 3 + i * 2) * 5;
      g.beginPath(); g.moveTo(-8 + i * 10, -12); g.lineTo(-18 + i * 12 + wig, 0); g.stroke();
      g.beginPath(); g.moveTo(-8 + i * 10, -12); g.lineTo(-2 + i * 12 - wig, 2); g.stroke();
    }
    g.fillStyle = flash ? "#fff" : "#c9a13d";
    g.beginPath(); g.ellipse(0, -18, 30, 16, 0, 0, 7); g.fill();
    g.fillStyle = flash ? "#fff" : "#b08a30";
    for (let i = 0; i < 3; i++) {
      g.beginPath(); g.ellipse(-16 + i * 14, -20, 9, 13, 0, 0, 7); g.fill();
    }
    // Tail arched over, stinger ready.
    g.strokeStyle = flash ? "#fff" : "#c9a13d"; g.lineWidth = 9;
    g.beginPath();
    g.moveTo(-28, -20);
    g.quadraticCurveTo(-52, -52, -26, -70);
    g.stroke();
    g.fillStyle = "#8c6a24";
    g.beginPath(); g.moveTo(-26, -84); g.lineTo(-18, -66); g.lineTo(-34, -66); g.closePath(); g.fill();
    // Claws.
    g.fillStyle = flash ? "#fff" : "#c9a13d";
    for (const dy of [-30, -8]) {
      g.beginPath(); g.ellipse(38, dy, 13, 9, 0.4, 0, 7); g.fill();
    }
    g.fillStyle = "#2e2a26";
    g.beginPath(); g.arc(24, -24, 2.6, 0, 7); g.fill();
  } else if (e.type === "yeti") {
    const sway = Math.sin(e.phase * 1.2) * 4;
    g.fillStyle = flash ? "#fff" : "#e8eef4";
    g.beginPath(); g.ellipse(0, -44, 38, 46, 0, 0, 7); g.fill();
    g.fillStyle = flash ? "#fff" : "#d4dee8";
    g.beginPath(); g.ellipse(4, -38, 26, 34, 0, 0, 7); g.fill();
    g.strokeStyle = flash ? "#fff" : "#e8eef4"; g.lineWidth = 17; g.lineCap = "round";
    g.beginPath(); g.moveTo(-30, -62); g.quadraticCurveTo(-52, -40, -46, -12 + sway); g.stroke();
    g.beginPath(); g.moveTo(32, -62); g.quadraticCurveTo(54, -40, 48, -12 - sway); g.stroke();
    g.fillStyle = "#b8c4d2";
    g.beginPath(); g.ellipse(2, -92, 19, 17, 0, 0, 7); g.fill();
    g.fillStyle = "#3a4a5a";
    g.beginPath(); g.arc(-4, -94, 3, 0, 7); g.arc(9, -94, 3, 0, 7); g.fill();
    g.strokeStyle = "#3a4a5a"; g.lineWidth = 3;
    g.beginPath(); g.arc(2, -84, 7, 0.2, Math.PI - 0.2); g.stroke();
    g.fillStyle = "#ffffff";
    g.beginPath(); g.moveTo(-6, -82); g.lineTo(-3, -74); g.lineTo(0, -82); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(6, -82); g.lineTo(9, -74); g.lineTo(12, -82); g.closePath(); g.fill();
  }
  g.restore();
  // Health pips once wounded.
  if (e.hp < e.maxHp) {
    const w = 46;
    g.fillStyle = "rgba(20,20,20,.55)";
    g.fillRect(e.x - w / 2, e.y - 96, w, 6);
    g.fillStyle = "#e06a5c";
    g.fillRect(e.x - w / 2 + 1, e.y - 95, (w - 2) * clamp(e.hp / e.maxHp, 0, 1), 4);
  }
  void t;
}

export function drawChest(g, c, t) {
  shadow(g, c.x, c.y + 4, 30, 10);
  g.fillStyle = "#7a5230";
  g.fillRect(c.x - 28, c.y - 26, 56, 28);
  g.fillStyle = c.opened ? "#5d4028" : "#8c6238";
  g.save();
  g.translate(c.x - 28, c.y - 26);
  g.rotate(c.opened ? -0.9 : 0);
  g.fillRect(0, -16, 56, 17);
  g.restore();
  g.fillStyle = "#c9a84c";
  g.fillRect(c.x - 28, c.y - 26, 56, 5);
  g.fillRect(c.x - 5, c.y - 30, 10, 15);
  if (!c.opened) {
    const glint = 0.5 + Math.sin(t * 3.2 + c.x) * 0.5;
    g.fillStyle = `rgba(255,230,150,${0.35 + glint * 0.5})`;
    g.beginPath(); g.arc(c.x, c.y - 22, 4 + glint * 3, 0, 7); g.fill();
  }
}

export function drawPickup(g, item, kind, t, night) {
  const bobY = Math.sin(t * 2.6 + item.phase) * 5;
  if (kind === "shard") {
    const glow = g.createRadialGradient(item.x, item.y - 22 + bobY, 2, item.x, item.y - 22 + bobY, 44);
    glow.addColorStop(0, "rgba(138,212,255,.65)");
    glow.addColorStop(1, "rgba(138,212,255,0)");
    g.fillStyle = glow;
    g.beginPath(); g.arc(item.x, item.y - 22 + bobY, 44, 0, 7); g.fill();
    g.save();
    g.translate(item.x, item.y - 22 + bobY);
    g.rotate(Math.sin(t * 1.8 + item.phase) * 0.35);
    g.fillStyle = "#bfe8ff";
    g.beginPath();
    g.moveTo(0, -17); g.lineTo(5, -5); g.lineTo(17, 0); g.lineTo(5, 5);
    g.lineTo(0, 17); g.lineTo(-5, 5); g.lineTo(-17, 0); g.lineTo(-5, -5);
    g.closePath(); g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath(); g.arc(0, 0, 4.4, 0, 7); g.fill();
    g.restore();
  } else {
    const glowA = 0.25 + night * 0.6;
    const glow = g.createRadialGradient(item.x, item.y - 14, 2, item.x, item.y - 14, 36);
    glow.addColorStop(0, `rgba(160,190,255,${glowA})`);
    glow.addColorStop(1, "rgba(160,190,255,0)");
    g.fillStyle = glow;
    g.beginPath(); g.arc(item.x, item.y - 14, 36, 0, 7); g.fill();
    g.strokeStyle = "#5d8a52"; g.lineWidth = 3; g.lineCap = "round";
    for (let i = -2; i <= 2; i++) {
      g.beginPath();
      g.moveTo(item.x + i * 5, item.y);
      g.quadraticCurveTo(item.x + i * 7, item.y - 16, item.x + i * 9, item.y - 26);
      g.stroke();
      g.fillStyle = "#c9d8ff";
      g.beginPath(); g.arc(item.x + i * 9, item.y - 28 + bobY * 0.4, 4.6, 0, 7); g.fill();
    }
  }
}

export { BELLS };
