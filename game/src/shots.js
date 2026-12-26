// Screenshot staging: ?shot=cover|town|homestead|map|night|title puts
// the traveler in a real moment of the game so the maker's screenshots
// are honest renders of the game's own code, HUD and all. The staged
// traveler has earned outfits, horses and titles the honest way in
// play; staging simply dresses the scene.

function dressTraveler(state, { outfit, horse, classId, title }) {
  const p = state.player;
  p.outfitsOwned = ["traveler", "knight", "ranger", "dune", "ember", "shrine"];
  p.horsesOwned = ["biscuit", "gale", "ember", "frost"];
  p.titlesOwned = ["bellringer", "slayer", "farmer", "crafter", "explorer", "horsefriend"];
  p.outfit = outfit; p.horseId = horse; p.classId = classId; p.titleId = title;
  p.mp = 60; p.armor = 3; p.durability = 92;
  p.materials = { wood: 14, stone: 9, iron: 3, wheat: 4, veg: 3, herb: 5 };
  p.food = 2; p.tonics = 1; p.kits = 1; p.potions = 3;
}

export function applyShot(state, name) {
  const p = state.player;
  state.screen = "play";
  state.banner = null;
  if (name === "cover") {
    // A Lantern Knight on the warhorse Emberhoof, galloping the meadow
    // road with the windmill standing clear to the left.
    dressTraveler(state, { outfit: "knight", horse: "ember", classId: "knight", title: "bellringer" });
    p.x = 1450; p.y = 1500; p.face = 1; p.angle = -0.12;
    p.mode = "horse"; p.gold = 186; p.level = 5; p.hearts = 5; p.maxHearts = 6;
    state.horse.x = p.x; state.horse.y = p.y; state.horse.face = 1;
    state.quest.rung = new Set(["windmill", "harbor", "oak"]);
    state.quest.shards = 12; state.quest.herbs = 3;
    state.timeOfDay = 0.66; // golden dusk, lanterns lit
    state.prog.weather = { kind: "clear", timer: 999 };
    state.banner = { title: "✦ Lantern Vale ✦", sub: "Ring 9 waybells · 4 horses · 6 outfits · build a homestead", t: 99 };
  } else if (name === "town") {
    // Lanternbrook plaza at dusk, houses sparse and all different,
    // character panel open: outfits, horses, class and titles.
    dressTraveler(state, { outfit: "ranger", horse: "gale", classId: "ranger", title: "explorer" });
    p.x = 660; p.y = 2190; p.face = 1; p.angle = 0;
    p.mode = "foot"; p.gold = 214; p.level = 6; p.hearts = 6; p.maxHearts = 6;
    state.horse.x = 965; state.horse.y = 2125;
    state.quest.rung = new Set(["windmill", "harbor", "oak", "ferry"]);
    state.quest.shards = 14; state.quest.herbs = 6;
    state.timeOfDay = 0.72; // dusk, lanterns lit
    state.prog.weather = { kind: "clear", timer: 999 };
    state.panel = { kind: "character", index: 3 };
  } else if (name === "homestead") {
    // Home in the rain: cottage, barn and workshop raised, pumpkins
    // ready, homestead panel open on build / farm / craft / rest.
    dressTraveler(state, { outfit: "dune", horse: "biscuit", classId: "alchemist", title: "farmer" });
    p.x = 1200; p.y = 2450; p.face = 1; p.angle = 0.2;
    p.mode = "foot"; p.gold = 168; p.level = 5; p.hearts = 5; p.maxHearts = 6;
    state.horse.x = 1040; state.horse.y = 2570; state.horse.face = 1;
    state.quest.rung = new Set(["windmill", "harbor", "oak"]);
    state.quest.shards = 9; state.quest.herbs = 4;
    state.timeOfDay = 0.46;
    state.prog.weather = { kind: "rain", timer: 999 };
    state.prog.homestead.built = { cottage: 2, barn: 1, workshop: 1 };
    state.prog.homestead.plots = [
      { crop: "wheat", growth: 1 }, { crop: "veg", growth: 1 }, { crop: "herb", growth: 0.7 },
      { crop: "veg", growth: 0.55 }, { crop: "wheat", growth: 0.3 }, { crop: null, growth: 0 },
    ];
    state.panel = { kind: "homestead", index: 9 };
  } else if (name === "map") {
    // The parchment map, mid-journey, route drawn to the next bell,
    // homestead marked south-east of Lanternbrook.
    dressTraveler(state, { outfit: "traveler", horse: "biscuit", classId: "knight", title: "bellringer" });
    p.x = 1980; p.y = 2060; p.angle = -0.4;
    p.mode = "foot"; p.gold = 232; p.level = 6; p.hearts = 6; p.maxHearts = 6;
    state.quest.rung = new Set(["windmill", "harbor", "oak", "ferry"]);
    state.quest.shards = 14; state.quest.herbs = 8;
    state.timeOfDay = 0.44;
    state.prog.weather = { kind: "clear", timer: 999 };
    state.mapOpen = true;
  } else if (name === "night") {
    // Snowfall on Mirror Lake at night, shrine robe aboard the ferry,
    // Ferry Dock lanterns across the water.
    dressTraveler(state, { outfit: "shrine", horse: "frost", classId: "alchemist", title: "explorer" });
    p.x = 2005; p.y = 2675; p.face = 1; p.angle = -0.15;
    p.mode = "boat"; p.gold = 197; p.level = 6; p.hearts = 6; p.maxHearts = 6;
    state.boat.x = p.x; state.boat.y = p.y; state.boat.angle = -0.15; state.boat.wake = 0.8;
    state.quest.rung = new Set(["windmill", "harbor", "oak", "snowcap"]);
    state.quest.shards = 16; state.quest.herbs = 5;
    state.timeOfDay = 0.94; // deep night
    state.prog.weather = { kind: "snow", timer: 999 };
  } else if (name === "title") {
    dressTraveler(state, { outfit: "knight", horse: "ember", classId: "knight", title: "bellringer" });
    state.screen = "title";
    p.x = 1520; p.y = 1600; p.face = 1; p.angle = -0.12;
    p.mode = "horse";
    state.horse.x = p.x; state.horse.y = p.y;
    state.timeOfDay = 0.58;
    state.prog.weather = { kind: "clear", timer: 999 };
  }
  state.cameraSnap = true;
}
