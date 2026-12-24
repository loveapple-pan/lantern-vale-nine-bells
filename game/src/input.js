// Keyboard and mouse, gathered into one small state the loop reads.

export const keys = new Set();
export const pressed = new Set();
export const mouse = { x: 640, y: 360, down: false, clicked: false };

export function installInput(canvas) {
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());
  canvas.addEventListener("mousemove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener("mousedown", () => { mouse.down = true; mouse.clicked = true; });
  window.addEventListener("mouseup", () => { mouse.down = false; });
  // Touch: left half is a walk stick, right half taps to swing / interact.
  let stick = null;
  canvas.addEventListener("touchstart", (e) => {
    for (const t of e.changedTouches) {
      const r = canvas.getBoundingClientRect();
      const x = ((t.clientX - r.left) / r.width) * canvas.width;
      if (x < canvas.width / 2 && !stick) stick = { id: t.identifier, x, y: ((t.clientY - r.top) / r.height) * canvas.height };
      else mouse.clicked = true;
    }
    e.preventDefault();
  }, { passive: false });
  canvas.addEventListener("touchmove", (e) => {
    for (const t of e.changedTouches) {
      if (!stick || t.identifier !== stick.id) continue;
      const r = canvas.getBoundingClientRect();
      const x = ((t.clientX - r.left) / r.width) * canvas.width;
      const y = ((t.clientY - r.top) / r.height) * canvas.height;
      touchVector.x = Math.max(-1, Math.min(1, (x - stick.x) / 60));
      touchVector.y = Math.max(-1, Math.min(1, (y - stick.y) / 60));
    }
    e.preventDefault();
  }, { passive: false });
  const endTouch = (e) => {
    for (const t of e.changedTouches) {
      if (stick && t.identifier === stick.id) { stick = null; touchVector.x = 0; touchVector.y = 0; }
    }
  };
  canvas.addEventListener("touchend", endTouch);
  canvas.addEventListener("touchcancel", endTouch);
}

export const touchVector = { x: 0, y: 0 };

export function moveVector() {
  let x = 0, y = 0;
  if (keys.has("a") || keys.has("arrowleft")) x -= 1;
  if (keys.has("d") || keys.has("arrowright")) x += 1;
  if (keys.has("w") || keys.has("arrowup")) y -= 1;
  if (keys.has("s") || keys.has("arrowdown")) y += 1;
  x += touchVector.x; y += touchVector.y;
  const len = Math.hypot(x, y);
  if (len > 1) { x /= len; y /= len; }
  return { x, y, moving: len > 0.12 };
}

export const sprinting = () => keys.has("shift");
export const wasPressed = (k) => pressed.has(k);

export function endFrame() {
  pressed.clear();
  mouse.clicked = false;
}
