(() => {
 const section = document.querySelector('#match');
 const picker = document.querySelector('.light-picker');
 const canvas = document.querySelector('.finale-canvas');
 const context = canvas.getContext('2d');
 const reduce = matchMedia('(prefers-reduced-motion: reduce)');
 const clamp = value => Math.max(0, Math.min(1, value));
 const green = '#46f6ac';
 const gold = '#ffdc54';
 let frame = 0;
 let shakes = [];

 function softLight(x, y, size, aspect, color, alpha) {
  if (alpha <= 0) return;
  const glow = context.createRadialGradient(0, 0, 0, 0, 0, size);
  glow.addColorStop(0, color);
  glow.addColorStop(.19, color + '98');
  glow.addColorStop(1, color + '00');
  context.save();
  context.translate(x, y);
  context.scale(1, aspect);
  context.fillStyle = glow;
  context.globalAlpha = clamp(alpha);
  context.fillRect(-size, -size, size * 2, size * 2);
  context.restore();
 }

 function streak(x, y, angle, length, tail, color, alpha, width = 1) {
  if (alpha <= 0 || length <= tail) return;
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  const light = context.createLinearGradient(tail, 0, length, 0);
  light.addColorStop(0, color + '00');
  light.addColorStop(.74, color);
  light.addColorStop(1, '#fffce8');
  context.strokeStyle = light;
  context.globalAlpha = clamp(alpha);
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(tail, 0);
  context.lineTo(length, 0);
  context.stroke();
  context.restore();
 }

 // A deterministic arrangement of rays keeps every replay recognizable.
 const rays = Array.from({ length: 42 }, (_, index) => ({
  angle: index * 2.399963,
  reach: .43 + .57 * ((index * 17 % 41) / 40),
  color: index % 3 === 0 ? gold : green,
 }));

 function draw(kind, x, y, size, elapsed) {
  const peak = Math.sin(clamp(elapsed / .10) * Math.PI / 2) * Math.exp(-elapsed * 4);
  const travel = 1 - (1 - elapsed) ** 3;
  const afterglow = (1 - elapsed) ** 2;
  softLight(x, y, size * .47, .72, green, peak * .52);
  softLight(x, y, size * .23, .63, gold, peak * .58);
  softLight(x, y, size * .105, .70, '#ffffef', peak * 1.24);

  if (kind === 'wave') {
   for (let index = 0; index < 2; index++) {
    const age = clamp((elapsed - index * .12) / (1 - index * .12));
    const radius = size * (.04 + .87 * (1 - (1 - age) ** 3));
    const opacity = Math.sin(clamp(age / .08) * Math.PI / 2) * (1 - age) ** 2;
    context.beginPath();
    context.ellipse(x, y, radius, radius * .49, -.08, 0, 2 * Math.PI);
    context.strokeStyle = index === 0 ? green : gold;
    context.globalAlpha = opacity * .22;
    context.lineWidth = index === 0 ? 24 : 14;
    context.stroke();
    context.globalAlpha = opacity * .83;
    context.lineWidth = index === 0 ? 2.6 : 1.6;
    context.stroke();
   }
  } else if (kind === 'beam') {
   const spread = size * (.12 + .97 * travel);
   softLight(x, y, spread, .045, green, afterglow * .50);
   softLight(x, y, spread * .76, .014, gold, peak * .94);
   softLight(x, y, spread * .63, .006, '#fffdf0', peak * 1.12);
   softLight(x, y, size * .24, .25, green, peak * .45);
   for (const angle of [-.045, Math.PI - .045]) {
    streak(x, y, angle, spread * .87, spread * .49, green, afterglow * .49, 1.6);
   }
   softLight(x, y, size * .085, 2.4, '#fffdf0', peak * .9);
  } else {
   const amount = innerWidth < 600 ? 25 : rays.length;
   for (const ray of rays.slice(0, amount)) {
    const length = size * travel * ray.reach;
    const tail = length * (.22 + elapsed * .58);
    streak(x, y, ray.angle, length, tail, ray.color, afterglow * 1.1, 1.05 + ray.reach);
   }
   softLight(x, y, size * .43, .08, green, peak * .78);
  }
 }

 function shakePage() {
  const poses = [
   [0, 0], [-7, 4], [6, -3], [-4, 2], [2, -1], [0, 0],
  ].map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` }));
  shakes.forEach(animation => animation.cancel());
  shakes = [picker, document.querySelector('main')].map(element =>
   element.animate(poses, { duration: 280, easing: 'linear' }));
 }

 section.addEventListener('sync-finale', ({ detail: { x, y } }) => {
  if (!context || reduce.matches) return;
  cancelAnimationFrame(frame);
  const kind = section.dataset.finale;
  const density = Math.min(devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(innerWidth * density);
  canvas.height = Math.round(innerHeight * density);
  const size = Math.min(innerWidth * .66, innerHeight * .87);
  const duration = kind === 'wave' ? 1050 : kind === 'beam' ? 875 : 1150;
  const start = performance.now();
  canvas.dataset.playing = kind;
  shakePage();

  function paint(now) {
   context.setTransform(1, 0, 0, 1, 0, 0);
   context.clearRect(0, 0, canvas.width, canvas.height);
   const elapsed = clamp((now - start) / duration);
   if (elapsed >= 1 || reduce.matches) {
    delete canvas.dataset.playing;
    return;
   }
   context.setTransform(density, 0, 0, density, 0, 0);
   context.globalCompositeOperation = 'lighter';
   draw(kind, x, y, size, elapsed);
   frame = requestAnimationFrame(paint);
  }
  frame = requestAnimationFrame(paint);
 });
})();
