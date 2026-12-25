// The task that pulls you across the vale: nine waybells, side errands,
// the village shop, and what happens when the last echo comes home.

import { BELLS, TOWNS, SHOP, HOMESTEAD } from "./config.js";
import { unlock, checkTitles } from "./progression.js";
import { dist } from "./random.js";
import { sfx } from "./audio.js";
import { spawnParticles, addFloater, gainXp } from "./entities.js";

export function createQuestState() {
  return {
    rung: new Set(),
    shards: 0, herbs: 0, herbsDelivered: false,
    metAnsel: false, finished: false, startedAt: performance.now(),
  };
}

export function bellsRung(state) { return state.quest.rung.size; }

// The current objective always has a place on the map and a route to it.
export function currentObjective(state) {
  const q = state.quest;
  if (q.finished) return { title: "The vale is lit", detail: "Every waybell rings. Wander free, traveler.", x: state.player.x, y: state.player.y };
  if (q.rung.size >= BELLS.length) {
    const home = BELLS.find((b) => b.id === "observatory");
    return { title: "Bring the last echo home", detail: "Return to Keeper Ansel at the Observatory.", x: home.x, y: home.y };
  }
  let best = null, bestD = Infinity;
  for (const b of BELLS) {
    if (q.rung.has(b.id)) continue;
    const d = dist(state.player.x, state.player.y, b.x, b.y);
    if (d < bestD) { bestD = d; best = b; }
  }
  return {
    title: `Ring the waybells (${q.rung.size}/9)`,
    detail: `Nearest: ${best.name}. ${best.hint}`,
    x: best.x, y: best.y, bell: best,
  };
}

export function ringBell(state, bell) {
  const q = state.quest;
  if (q.rung.has(bell.id)) {
    state.banner = { title: bell.name, sub: "It hums softly. This bell already rings for you.", t: 2.4 };
    sfx.bell();
    return;
  }
  q.rung.add(bell.id);
  state.player.gold += 20;
  gainXp(state, 40);
  sfx.bell();
  state.shake = Math.max(state.shake, 3);
  for (let i = 0; i < 3; i++) {
    state.rings.push({ x: bell.x, y: bell.y - 90, r: 20 + i * 26, life: 1.6 - i * 0.25 });
  }
  spawnParticles(state, bell.x, bell.y - 90, 42, "#ffd23e", 210);
  state.banner = {
    title: `${bell.name} rings!  (${q.rung.size} of 9)`,
    sub: q.rung.size >= 9
      ? "All nine waybells sound across the vale. Bring the last echo home to Keeper Ansel."
      : "+20 gold. The road lanterns burn a little brighter.",
    t: 3.6,
  };
  state.stats.bells = q.rung.size;
  if (q.rung.size >= 3) unlock(state, "outfit", "ranger");
  if (bell.id === "snowcap") { unlock(state, "outfit", "shrine"); unlock(state, "horse", "frost"); }
  checkTitles(state);
}

export function finishQuest(state) {
  const q = state.quest;
  q.finished = true;
  const minutes = Math.max(1, Math.round((performance.now() - q.startedAt) / 60000));
  state.banner = {
    title: "✦ The Nine Bells of Lantern Vale ✦",
    sub: `Every road is lit. ${minutes} min · ${state.stats.defeated} foes bested · ${q.shards}/30 star shards. The vale is yours to wander.`,
    t: 7,
  };
  sfx.fanfare();
  for (let i = 0; i < 130; i++) {
    const x = state.player.x + (Math.random() - 0.5) * 900;
    const y = state.player.y - 160 - Math.random() * 320;
    const colors = ["#ffd23e", "#ff8a5c", "#aef29a", "#8ad4ff", "#f2a7ff"];
    spawnParticles(state, x, y, 3, colors[i % colors.length], 240);
  }
}

// What the E key would do right now, nearest first. Drives the prompt.
export function findInteraction(state) {
  const p = state.player;
  const options = [];
  for (const b of BELLS) {
    const d = dist(p.x, p.y, b.x, b.y);
    if (d < 118) options.push({ kind: "bell", bell: b, d, label: state.quest.rung.has(b.id) ? `E — ${b.name} (ringing)` : `E — Ring the ${b.name}` });
  }
  for (const n of state.npcs) {
    const d = dist(p.x, p.y, n.x, n.y);
    if (d < 92) options.push({ kind: "npc", npc: n, d: d * 0.7, label: `E — Talk to ${n.name}, ${n.role}` });
  }
  for (const c of state.world.chests) {
    if (c.opened) continue;
    const d = dist(p.x, p.y, c.x, c.y);
    if (d < 84) options.push({ kind: "chest", chest: c, d, label: "E — Open the weathered chest" });
  }
  for (const t of TOWNS) {
    // The market stall stands south-east of each plaza, striped awning
    // and all; talk to townsfolk elsewhere, shop here.
    const d = dist(p.x, p.y, t.x + 128, t.y + 96);
    if (d < 112) options.push({ kind: "shop", town: t, d: d * 0.55, label: `E — ${t.name} market stall` });
  }
  const hd = dist(p.x, p.y, HOMESTEAD.x, HOMESTEAD.y);
  if (hd < 330) options.push({ kind: "homestead", d: hd * 0.4, label: "E / H — Your homestead: build · farm · craft · rest" });
  options.sort((a, b) => a.d - b.d);
  return options[0] || null;
}

export function doInteraction(state, hit) {
  if (!hit) return;
  if (hit.kind === "bell") ringBell(state, hit.bell);
  else if (hit.kind === "chest") {
    hit.chest.opened = true;
    state.player.gold += hit.chest.gold;
    state.player.potions += 1;
    addFloater(state, hit.chest.x, hit.chest.y - 54, `+${hit.chest.gold} gold · +1 potion`, "#ffd23e");
    spawnParticles(state, hit.chest.x, hit.chest.y - 20, 24, "#ffd23e");
    sfx.chest();
  } else if (hit.kind === "shop") {
    state.shop = { town: hit.town, index: 0 };
    sfx.talk();
  } else if (hit.kind === "npc") {
    talkTo(state, hit.npc);
  } else if (hit.kind === "homestead") {
    state.panel = { kind: "homestead", index: 1 };
    sfx.talk();
  }
}

export function talkTo(state, npc) {
  const q = state.quest;
  let lines = npc.lines;
  if (npc.name === "Keeper Ansel") {
    q.metAnsel = true;
    if (q.rung.size >= 9 && !q.finished) {
      lines = ["Listen… nine bells, one chord. You did that, traveler.",
               "The road home is lit from harbor to snowcap. Lantern Vale thanks you."];
      state.dialogue = { npc, lines, index: 0, onClose: () => finishQuest(state) };
      sfx.talk();
      return;
    }
    if (q.rung.size > 0) {
      lines = [`${q.rung.size} of nine bells ring. The vale sounds brighter already.`,
               "The map's dotted route points at the nearest silent bell. Or trust your feet."];
    }
  }
  if (npc.name === "Pip" && q.rung.size >= 1 && !state.player.horsesOwned.includes("gale")) {
    unlock(state, "horse", "gale");
    lines = ["You rang a waybell! Gale has been pawing the gate ever since — she's yours.",
             "White as wind, faster than Biscuit, and she leaps like a deer. Press C to choose your horse, Space for her Wind Leap."];
    state.dialogue = { npc, lines, index: 0 };
    sfx.talk();
    return;
  }
  if (npc.name === "Wren" && !q.herbsDelivered && q.herbs >= 10) {
    q.herbsDelivered = true;
    state.player.potions += 3;
    state.player.gold += 60;
    lines = ["Ten moonherbs, still glowing! Here — three tonics and sixty gold.",
             "You have a healer's hands, traveler. The vale is lucky."];
    sfx.quest();
  } else if (npc.name === "Wren" && !q.herbsDelivered) {
    lines = [`Moonherbs gathered: ${q.herbs} of 10. Pale blue, near water, after dark they glow.`,
             "Bring me ten and the tonic is yours."];
  }
  state.dialogue = { npc, lines, index: 0 };
  sfx.talk();
}

export function buyItem(state, item) {
  const p = state.player;
  const owned = (item.id === "boots" && p.boots) || (item.id === "saddle" && p.saddle) ||
    (item.id === "sword" && p.sword >= 2) ||
    (item.id === "outfit-knight" && p.outfitsOwned.includes("knight")) ||
    (item.id === "outfit-dune" && p.outfitsOwned.includes("dune"));
  if (owned) { addFloater(state, p.x, p.y - 70, "Already yours", "#ffffff"); return; }
  if (p.gold < item.price) {
    addFloater(state, p.x, p.y - 70, `Needs ${item.price} gold`, "#ff9a8a");
    return;
  }
  p.gold -= item.price;
  if (item.id === "potion") p.potions++;
  if (item.id === "boots") p.boots = true;
  if (item.id === "saddle") p.saddle = true;
  if (item.id === "sword") p.sword = 2;
  if (item.id === "heart") { p.maxHearts++; p.hearts = p.maxHearts; }
  if (item.id === "outfit-knight") { unlock(state, "outfit", "knight"); p.outfit = "knight"; }
  if (item.id === "outfit-dune") { unlock(state, "outfit", "dune"); p.outfit = "dune"; }
  if (item.id === "wood") p.materials.wood += 6;
  if (item.id === "stone") p.materials.stone += 6;
  addFloater(state, p.x, p.y - 70, `${item.name}!`, "#aef29a");
  spawnParticles(state, p.x, p.y - 30, 18, "#aef29a");
  sfx.coin();
}

export function collectPickups(state) {
  const p = state.player;
  for (const s of state.world.shards) {
    if (s.taken || dist(p.x, p.y, s.x, s.y) > 44) continue;
    s.taken = true;
    state.quest.shards++;
    p.gold += 6;
    addFloater(state, s.x, s.y - 40, `Star shard ${state.quest.shards}/30`, "#8ad4ff");
    spawnParticles(state, s.x, s.y - 12, 14, "#8ad4ff");
    checkTitles(state);
    sfx.pickup();
  }
  for (const h of state.world.herbs) {
    if (h.taken || dist(p.x, p.y, h.x, h.y) > 42) continue;
    h.taken = true;
    state.quest.herbs++;
    addFloater(state, h.x, h.y - 40, `Moonherb ${state.quest.herbs}/10`, "#b7c8ff");
    spawnParticles(state, h.x, h.y - 10, 10, "#b7c8ff");
    sfx.pickup();
  }
}

export { SHOP };
