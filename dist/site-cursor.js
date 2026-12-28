(() => {
 const enabled = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
 const editing = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';
 const hero = document.querySelector('.hero#home');
 const maskWidth = 128;
 const maskHeight = 80;
 let flamePixels;

 const lens = document.createElement('span');
 lens.className = 'site-cursor-lens';
 lens.setAttribute('aria-hidden', 'true');
 document.body.append(lens);
 let x = 0;
 let y = 0;
 let targetX = 0;
 let targetY = 0;
 let previous = 0;
 let frame = 0;
 let colorFrame = 0;
 let active = false;

 if (hero) {
  const artwork = new Image();
  artwork.addEventListener('load', () => {
   const sampler = document.createElement('canvas');
   sampler.width = maskWidth;
   sampler.height = maskHeight;
   const context = sampler.getContext('2d');
   context.drawImage(artwork, 0, 0, maskWidth, maskHeight);
   flamePixels = context.getImageData(0, 0, maskWidth, maskHeight).data;
   if (active) scheduleColor();
  }, { once: true });
  artwork.src = new URL('assets/flame-reference.webp', document.baseURI).href;
 }

 function heroBackdrop() {
  const bounds = hero.getBoundingClientRect();
  const u = (x - bounds.left) / bounds.width;
  const v = (y - bounds.top) / bounds.height;
  // The bottom of the artwork blends into the solid blue section below.
  if (v >= .87) return 'dark';
  if (!flamePixels) return v > .55 ? 'dark' : 'light';
  const column = Math.max(0, Math.min(maskWidth - 1, Math.floor(u * maskWidth)));
  const row = Math.max(0, Math.min(maskHeight - 1, Math.floor(v * maskHeight)));
  const pixel = (row * maskWidth + column) * 4;
  const r = flamePixels[pixel];
  const b = flamePixels[pixel + 2];
  // Match the white-shadow treatment applied to the visible artwork.
  const shadow = Math.max(0, Math.min(1, 1.52 - 1.85 * b / 255));
  const table = [0, .14, .46, .82, 1];
  const step = Math.min(3, Math.floor(shadow * 4));
  const white = table[step] + (table[step + 1] - table[step]) * (shadow * 4 - step);
  const tint = Math.max(0, (v - .76) / .24);
  const blue = (b - r) * (1 - white) * (1 - tint) + 183 * tint;
  return blue >= 44 ? 'dark' : 'light';
 }

 function place() {
  lens.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  scheduleColor();
 }

 function updateColor() {
  colorFrame = 0;
  if (!active) return;
  const target = document.elementFromPoint(targetX, targetY);
  if (!target || target.closest(editing)) {
   hide();
   return;
  }
  let backdrop = 'dark';
  const underneath = document.elementFromPoint(x, y) || target;
  for (let node = underneath; node; node = node.parentElement) {
   if (node === hero) {
    backdrop = heroBackdrop();
    break;
   }
   const rgb = getComputedStyle(node).backgroundColor.match(/^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/);
   if (!rgb || (rgb[4] !== undefined && Number(rgb[4]) < .55)) continue;
   const r = Number(rgb[1]), g = Number(rgb[2]), b = Number(rgb[3]);
   if (b >= 65 && b - r >= 24 && b - g >= 14) backdrop = 'blue';
   else if (.2126 * r + .7152 * g + .0722 * b >= 150) backdrop = 'light';
   break;
  }
  if (lens.dataset.backdrop !== backdrop) lens.dataset.backdrop = backdrop;
 }

 function scheduleColor() {
  if (!colorFrame) colorFrame = requestAnimationFrame(updateColor);
 }

 function follow(now) {
  frame = 0;
  const delta = previous ? Math.min(40, now - previous) : 16.7;
  const fraction = 1 - Math.exp(-delta / 45);
  previous = now;
  const distance = Math.hypot(targetX - x, targetY - y);
  const amount = Math.max(fraction, distance > 38 ? 1 - 38 / distance : 0);
  x += (targetX - x) * amount;
  y += (targetY - y) * amount;
  if (Math.hypot(targetX - x, targetY - y) > .25) {
   frame = requestAnimationFrame(follow);
  } else {
   x = targetX;
   y = targetY;
   previous = 0;
  }
  place();
 }

 function hide() {
  active = false;
  lens.classList.remove('is-visible');
  cancelAnimationFrame(frame);
  cancelAnimationFrame(colorFrame);
  frame = 0;
  colorFrame = 0;
  previous = 0;
 }

 document.addEventListener('pointermove', event => {
  if (!enabled.matches || event.pointerType !== 'mouse' || event.buttons ||
      event.target.closest(editing)) {
   if (active) hide();
   return;
  }
  targetX = event.clientX;
  targetY = event.clientY;
  if (!active) {
   x = targetX;
   y = targetY;
   active = true;
   place();
   lens.classList.add('is-visible');
   return;
  }
  if (!frame) frame = requestAnimationFrame(follow);
 }, { passive: true });
 document.documentElement.addEventListener('pointerleave', hide);
 document.addEventListener('pointerdown', hide);
 window.addEventListener('blur', hide);
 window.addEventListener('scroll', () => { if (active) scheduleColor(); }, { passive: true });
 document.querySelector('#match')?.addEventListener('palettechange', () => { if (active) scheduleColor(); });
 enabled.addEventListener('change', hide);
})();
