// Drag with the mouse inside the device to scroll like a touchscreen.
(() => {
  if (window.__simTouch) return;
  window.__simTouch = true;
  let sx, sy, drag = false, moved = false;
  const root = () => document.scrollingElement || document.documentElement;
  addEventListener("mousedown", (e) => {
    if (e.button !== 0 || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    sx = e.clientX; sy = e.clientY; drag = true; moved = false;
  }, true);
  addEventListener("mousemove", (e) => {
    if (!drag) return;
    const dx = sx - e.clientX, dy = sy - e.clientY;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true;
    root().scrollBy(dx, dy);
    sx = e.clientX; sy = e.clientY;
    e.preventDefault();
  }, true);
  addEventListener("mouseup", () => { drag = false; }, true);
  addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true); // a drag is not a tap
  addEventListener("dragstart", (e) => e.preventDefault(), true);
})();
