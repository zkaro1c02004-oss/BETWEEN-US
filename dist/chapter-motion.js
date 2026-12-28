const motionAllowed = matchMedia('(prefers-reduced-motion: no-preference)');
const monthDirectory = document.querySelector('#months');
const activeDissolves = new WeakMap();

function dissolveTitle(summary) {
 if (!motionAllowed.matches) return;
 const title = summary.querySelector('strong');

 const range = document.createRange();
 range.selectNodeContents(title);
 const lines = [...range.getClientRects()];
 if (lines.length !== 1) return;
 const rect = lines[0];
 if (!rect.width || !rect.height) return;

 const margin = 46;
 const canvas = document.createElement('canvas');
 canvas.width = Math.ceil(rect.width + margin * 2);
 canvas.height = Math.ceil(rect.height + margin * 2);
 const context = canvas.getContext('2d', { willReadFrequently: true });
 if (!context) return;

 const style = getComputedStyle(title);
 context.font = [style.fontWeight, style.fontSize, style.fontFamily].join(' ');
 context.textBaseline = 'middle';
 if ('letterSpacing' in context) context.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
 context.fillText(title.textContent, margin, margin + rect.height / 2, rect.width);
 const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
 const particles = [];
 for (let y = margin; y < margin + rect.height; y += 2) {
  for (let x = margin; x < margin + rect.width; x += 2) {
   if (pixels[(y * canvas.width + x) * 4 + 3] > 110) {
    particles.push({x, y, dx: 12 + Math.random() * 30, dy: (Math.random() - .65) * 45});
   }
  }
 }
 if (!particles.length) return;

 const startOpacity = Number(style.opacity);
 activeDissolves.get(summary)?.();
 const row = summary.getBoundingClientRect();
 canvas.className = 'chapter-particles';
 canvas.setAttribute('aria-hidden', 'true');
 canvas.style.left = (rect.left - row.left - margin) + 'px';
 canvas.style.top = (rect.top - row.top - margin) + 'px';
 summary.append(canvas);
 const duration = 1400;
 const fade = title.animate([{opacity:startOpacity}, {opacity:.14, offset:.24}, {opacity:1, offset:.9}, {opacity:1}], duration);
 const start = performance.now();
 context.fillStyle = style.color;
 let frame;

 function stop() {
  cancelAnimationFrame(frame);
  canvas.remove();
  fade.cancel();
  activeDissolves.delete(summary);
 }
 activeDissolves.set(summary, stop);

 function draw(now) {
  const progress = (now - start) / duration;
  if (progress >= 1 || !motionAllowed.matches || !canvas.isConnected) {
   stop();
   return;
  }
  const drift = progress * (2 - progress);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.globalAlpha = Math.min(1, progress * 6) * (1 - progress) ** 1.15;
  for (const {x, y, dx, dy} of particles) {
   context.fillRect(x + dx * drift, y + dy * drift, 1.6, 1.6);
  }
  frame = requestAnimationFrame(draw);
 }
 frame = requestAnimationFrame(draw);
}

for (const summary of monthDirectory.querySelectorAll('.chapter-link')) {
 summary.addEventListener('pointerenter', event => {
  if (event.pointerType === 'mouse') dissolveTitle(summary);
 });
}
