// Screenshot staging: ?shot=cover|town|map|night puts the traveler in a
// real moment of the game so the maker's screenshots are honest renders
// of the game's own code, HUD and all.

export function applyShot(state, name) {
  const p = state.player;
  state.screen = "play";
  state.banner = null;
  if (name === "cover") {
    // Riding east on the meadow road, framed so the whole windmill
    // stands in shot left of the rider, pinewood and wolves ahead.
    p.x = 1450; p.y = 1500; p.face = 1; p.angle = -0.12;
    p.mode = "horse"; p.gold = 86; p.level = 3; p.hearts = 5;
    state.horse.x = p.x; state.horse.y = p.y; state.horse.face = 1;
    state.quest.rung = new Set(["windmill", "harbor"]);
    state.quest.shards = 7; state.quest.herbs = 3;
    state.timeOfDay = 0.38;
  } else if (name === "town") {
    // Lanternbrook plaza at golden hour, mid-conversation with Mira.
    p.x = 735; p.y = 2035; p.face = -1; p.angle = Math.PI;
    p.mode = "foot"; p.gold = 54; p.level = 2;
    state.horse.x = 965; state.horse.y = 2125;
    state.quest.rung = new Set(["windmill"]);
    state.quest.shards = 4; state.quest.herbs = 6;
    state.timeOfDay = 0.62;
    const mira = state.npcs.find((n) => n.name === "Mira the Baker");
    if (mira) { mira.x = 655; mira.y = 1995; mira.face = 1; }
    state.dialogue = {
      npc: mira,
      lines: ["Fresh rolls! Take one for the road — the windmill hill is hungrier than it looks.",
              "Your horse is in the paddock, east gate. Press F to mount, mind the fences."],
      index: 0,
    };
  } else if (name === "map") {
    // The parchment map, mid-journey, route drawn to the next bell.
    p.x = 1980; p.y = 2060; p.angle = -0.4;
    p.mode = "foot"; p.gold = 132; p.level = 4;
    state.quest.rung = new Set(["windmill", "harbor", "oak", "ferry"]);
    state.quest.shards = 11; state.quest.herbs = 8;
    state.timeOfDay = 0.4;
    state.mapOpen = true;
  } else if (name === "night") {
    // Sailing Mirror Lake under stars, close in to the Ferry Dock
    // jetty so bell tower, houses and lanterns fill the right of
    // frame and the open water is a backdrop, not half the picture.
    p.x = 2005; p.y = 2675; p.face = 1; p.angle = -0.15;
    p.mode = "boat"; p.gold = 97; p.level = 3;
    state.boat.x = p.x; state.boat.y = p.y; state.boat.angle = -0.15; state.boat.wake = 0.8;
    state.quest.rung = new Set(["windmill", "harbor", "oak"]);
    state.quest.shards = 9; state.quest.herbs = 5;
    state.timeOfDay = 0.92;
  } else if (name === "title") {
    state.screen = "title";
    p.x = 1520; p.y = 1600; p.face = 1; p.angle = -0.12;
    p.mode = "horse";
    state.horse.x = p.x; state.horse.y = p.y;
    state.timeOfDay = 0.58;
  }
  state.cameraSnap = true;
}
