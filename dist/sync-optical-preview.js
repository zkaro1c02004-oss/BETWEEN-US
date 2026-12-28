(() => {
 const section = document.querySelector('#match');
 const canvas = document.querySelector('.finale-canvas');
 const context = canvas.getContext('2d');
 const pageLayers = [document.querySelector('main'), document.querySelector('.light-picker')];
 const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
 let frame = 0;
 let recoil = [];

 function lighting(x, y, radius, aspect, angle, color, alpha) {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.scale(1, aspect);
  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(.36, color + '55');
  gradient.addColorStop(1, color + '00');
  context.fillStyle = gradient;
  context.globalAlpha = alpha;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
  context.restore();
 }

 function surface(x, y, extent, depth, angle, lift, energy, mode) {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  const steps = 52;
  const profile = u => (Math.sin(u * 2.2 + lift) - Math.sin(lift)) * depth * .46;
  const width = u => depth * (.09 + .91 * Math.cos(u * Math.PI / 2) ** 1.3);
  const tint = mode === 'refraction' ? '#b1f7cc' : '#c9f4b3';
  const paint = context.createLinearGradient(0, -depth, 0, depth);
  paint.addColorStop(0, '#38d78300');
  paint.addColorStop(.30, '#49de9b19');
  paint.addColorStop(.47, tint + '85');
  paint.addColorStop(.52, '#fcffe4e0');
  paint.addColorStop(.61, '#f4db8431');
  paint.addColorStop(1, '#f4db8400');
  context.fillStyle = paint;
  context.globalAlpha = energy * .72;
  context.beginPath();
  for (let step = 0; step <= steps; step++) {
   const u = step / steps * 2 - 1;
   const edge = profile(u) - width(u);
   if (step === 0) context.moveTo(u * extent, edge);
   else context.lineTo(u * extent, edge);
  }
  for (let step = steps; step >= 0; step--) {
   const u = step / steps * 2 - 1;
   context.lineTo(u * extent, profile(u) + width(u));
  }
  context.closePath();
  context.fill();

  // A single specular crease gives the soft surface a sharp edge.
  const sheen = context.createLinearGradient(-extent, 0, extent, 0);
  sheen.addColorStop(0, '#acecd000');
  sheen.addColorStop(.23, '#acecd046');
  sheen.addColorStop(.49, '#ffffef');
  sheen.addColorStop(.69, '#efe0aa60');
  sheen.addColorStop(1, '#efe0aa00');
  context.strokeStyle = sheen;
  context.globalAlpha = energy * .69;
  context.lineWidth = mode === 'refraction' ? 1.35 : .9;
  context.beginPath();
  for (let step = 0; step <= steps; step++) {
   const u = step / steps * 2 - 1;
   if (step === 0) context.moveTo(u * extent, profile(u));
   else context.lineTo(u * extent, profile(u));
  }
  context.stroke();
  context.restore();
 }

 function draw(mode, x, y, p) {
  const spread = 1 - (1 - p) ** 3;
  const energy = Math.min(1, p / .105) * (1 - p) ** 1.8;
  const field = Math.min(innerWidth * .78, innerHeight * 1.19);
  const refracts = mode === 'refraction';
  const angle = refracts ? -.34 + spread * .19 : -.46 + spread * .15;
  const breadth = field * (.13 + spread * .89);
  const depth = field * (refracts ? .058 + spread * .14 : .12 + spread * .29);
  lighting(x, y, field * .68, refracts ? .41 : .76, angle, '#37ce97', energy * .20);
  lighting(x + field * .08, y, breadth * .91, refracts ? .10 : .35, angle, '#d4eb99', energy * .49);
  if (refracts) {
   lighting(x - field * .12 * spread, y + depth * .44, breadth * .72, .15, angle - .075, '#70dcb8', energy * .34);
   surface(x, y, breadth, depth, angle, .16 + spread * 1.23, energy, mode);
  } else {
   lighting(x - field * .13, y + depth * .32, breadth * .88, .44, angle + .20, '#36c58b', energy * .23);
   surface(x, y, breadth, depth, angle, .49 + spread * 1.53, energy * .91, mode);
  }
  const core = energy * Math.exp(-p * 2.9);
  lighting(x, y, field * .17, refracts ? .31 : .65, angle, '#fffae0', core);
 }

 function shake() {
  recoil.forEach(animation => animation.cancel());
  const frames = [
   { transform: 'translate3d(0,0,0)', offset: 0, easing: 'ease-out' },
   { transform: 'translate3d(-4px,5px,0)', offset: .16, easing: 'cubic-bezier(.23,1,.32,1)' },
   { transform: 'translate3d(2px,-2px,0)', offset: .48, easing: 'cubic-bezier(.23,1,.32,1)' },
   { transform: 'translate3d(0,0,0)', offset: 1 },
  ];
  recoil = pageLayers.map(layer => layer.animate(frames, { duration: 250 }));
 }

 section.addEventListener('sync-finale', ({ detail: { x, y } }) => {
  if (!context || reducedMotion.matches) return;
  cancelAnimationFrame(frame);
  const mode = section.dataset.finale;
  const density = Math.min(devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(innerWidth * density);
  canvas.height = Math.round(innerHeight * density);
  canvas.dataset.playing = mode;
  shake();
  const duration = mode === 'refraction' ? 1050 : 1320;
  const origin = performance.now();
  function paint(now) {
   context.setTransform(1, 0, 0, 1, 0, 0);
   context.clearRect(0, 0, canvas.width, canvas.height);
   const progress = Math.max(0, (now - origin) / duration);
   if (progress >= 1 || reducedMotion.matches) {
    delete canvas.dataset.playing;
    return;
   }
   context.setTransform(density, 0, 0, density, 0, 0);
   context.globalCompositeOperation = 'lighter';
   draw(mode, x, y, progress);
   frame = requestAnimationFrame(paint);
  }
  frame = requestAnimationFrame(paint);
 });
})();
