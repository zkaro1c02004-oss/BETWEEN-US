(() => {
 const journey = document.querySelector('.sync-journey');
 if (!journey) return;
 const section = journey.closest('section');
 const stage = journey.querySelector('.sync-stage');
 const settle = journey.querySelector('.sync-settle');
 const canvas = journey.querySelector('canvas');
 const context = canvas.getContext('2d');
 if (!context) return;
 const verses = [...journey.querySelectorAll('.sync-verses p')];
 const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
 const clamp = value => Math.max(0, Math.min(1, value));
 const mixColor = (from, to, amount) => '#' + [1, 3, 5].map(index => {
  const a = parseInt(from.slice(index, index + 2), 16);
  const b = parseInt(to.slice(index, index + 2), 16);
  return Math.round(a + (b - a) * amount).toString(16).padStart(2, '0');
 }).join('');
 let visible = false;
 let frame = 0;
 let previous = 0;
 let lastProgress = -1;
 let finaleArmed = false;
 let silkFinaleStarted = -Infinity;
 let activeSilkFinale;
 const pointer = { x: .5, y: .5, strength: 0, targetX: .5, targetY: .5, targetStrength: 0 };
 const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

 function journeyTravel(height) {
  // The sticky scene remains on screen through the extra scroll after progress reaches 1.
  return Math.max(1, height - stage.offsetHeight - (settle?.offsetHeight || 0));
 }
 const neonGlow = document.createElement('canvas');
 const neonGlowContext = neonGlow.getContext('2d');
 const neon = { lines: 40, amplitude: .23, glow: 1.1, speed: 3.1 };
 const silkFlows = {
  drift: { periods: [18, 11], sweep: [1, 1], sway: .105, breath: .15, fold: .1 },
  breath: { periods: [16, 10], sweep: [0, 0], sway: .045, breath: .48, fold: .08 },
  counter: { periods: [20.5, 12.1], sweep: [1, -1], sway: .087, breath: .24, fold: .31 },
 };
 const silkFinales = {
  bloom: { duration: 1580, tint: '#edf6c1', blur: .077 },
  ripple: { duration: 1740, tint: '#d1f9c0', blur: .046 },
  gather: { duration: 1480, tint: '#f8f0bf', blur: .058 },
 };

 function silkProfile(u, side, clock, height, closeness, blend, flow, finale) {
  const index = side === -1 ? 0 : 1;
  const phase = clock * 2 * Math.PI / flow.periods[index] + index * 1.3;
  const sharedPhase = clock * 2 * Math.PI / 15;
  const arch = u * Math.PI * 2.2;
  const sweep = flow.sweep[index];
  const sway = sweep === 0
   ? Math.cos(phase) * Math.sin(u * Math.PI * 2)
   : Math.sin(arch - sweep * phase);
  let center = .5 + side * .23 * (1 - closeness)
   + (.077 * Math.sin(arch) + flow.sway * sway) * (1 - blend)
   + .15 * Math.sin(arch - sharedPhase) * blend
   + side * .08 * Math.sin(u * 3 * Math.PI) * Math.sin(Math.PI * closeness);
  let spread = (1 + flow.breath * Math.sin(phase - sweep * u * 4.4)) * (1 - blend)
   + (1 + .17 * Math.sin(sharedPhase - u * 4.4)) * blend;
  if (finale) {
   const { mode, pulse, age, gather } = finale;
   const fromCenter = Math.abs(u - .52);
   const middle = Math.exp(-((fromCenter / .31) ** 2));
   if (mode === 'ripple') {
    const front = fromCenter - age * .62;
    const wave = Math.exp(-((front / .19) ** 2)) * pulse;
    center += .13 * Math.cos(front * 11) * wave;
    spread *= 1 + .48 * wave;
   } else if (mode === 'gather') {
    spread *= 1 + middle * (.74 * pulse - .68 * gather);
    center -= (center - .5) * middle * .26 * gather;
   } else {
    spread *= 1 + (.55 + middle * .56) * pulse;
    center -= (center - .5) * middle * .34 * pulse;
   }
  }
  return {
   y: center * height,
   spread: spread * height * .27,
   fold: Math.sin(u * 7 - sweep * phase) * flow.fold * height * (1 - blend),
  };
 }

 function reflectSilkGlow(width, height, density, strength, blur) {
  if (!neonGlowContext || strength < .013) return;
  const glowWidth = Math.ceil(width * .4);
  const glowHeight = Math.ceil(height * .4);
  if (neonGlow.width !== glowWidth || neonGlow.height !== glowHeight) {
   neonGlow.width = glowWidth;
   neonGlow.height = glowHeight;
  }
  neonGlowContext.setTransform(1, 0, 0, 1, 0, 0);
  neonGlowContext.globalCompositeOperation = 'copy';
  neonGlowContext.drawImage(canvas, 0, 0, glowWidth, glowHeight);
  neonGlowContext.globalCompositeOperation = 'source-over';
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalCompositeOperation = 'lighter';
  context.filter = `blur(${height * blur * density}px)`;
  context.globalAlpha = strength * .84;
  context.drawImage(neonGlow, 0, 0, canvas.width, canvas.height);
  context.filter = `blur(${3.5 * density}px)`;
  context.globalAlpha = strength * .54;
  context.drawImage(neonGlow, 0, 0, canvas.width, canvas.height);
  context.restore();
 }

 function drawNeonWave(width, height, density, green, yellow, closeness, blend, now) {
  const phase = reducedMotion.matches ? 0 : now * .001 * neon.speed;
  const linesPerSide = neon.lines / 2;
  const samples = width < 600 ? 64 : 112;
  const scale = .42;
  const glowWidth = Math.ceil(width * scale);
  const glowHeight = Math.ceil(height * scale);
  if (neonGlow.width !== glowWidth || neonGlow.height !== glowHeight) {
   neonGlow.width = glowWidth;
   neonGlow.height = glowHeight;
  }
  neonGlowContext.setTransform(scale, 0, 0, scale, 0, 0);
  neonGlowContext.clearRect(0, 0, width, height);
  neonGlowContext.globalCompositeOperation = 'lighter';
  neonGlowContext.lineCap = 'round';
  const merged = mixColor(green, yellow, .5);
  const paths = [];

  for (const side of [-1, 1]) {
   const base = mixColor(side === -1 ? green : yellow, merged, blend);
   for (let line = 0; line < linesPerSide; line++) {
    const across = line / (linesPerSide - 1) - .5;
    const joined = (line * 2 + (side === 1 ? 1 : 0)) / (neon.lines - 1) - .5;
    const offset = across + (joined - across) * blend;
    const path = new Path2D();
    for (let step = 0; step <= samples; step++) {
     const u = step / samples;
     const x = width * u;
     const fold = Math.cos((u - .5) * 3.75 - phase * .17 + side * .16 * (1 - blend));
     const fan = fold * (.93 + .07 * Math.abs(fold));
     const wave = Math.sin(u * 5.8 - phase * .38) * height * neon.amplitude * .39;
     const weave = side * Math.sin(u * 7.1 - phase * .21) * height * .065 * Math.sin(Math.PI * closeness);
     const dx = (u - pointer.x) / .24;
     const pull = (pointer.y - .5) * Math.exp(-dx * dx) * pointer.strength * height * .38;
     const y = height * (.5 + side * .183 * (1 - closeness)) + wave + weave + pull
      + offset * height * neon.amplitude * (1.22 + blend * 1.06) * fan;
     if (step === 0) path.moveTo(x, y);
     else path.lineTo(x, y);
    }
    const brightness = .14 + .27 * (1 - Math.abs(offset) * 2);
    const color = mixColor(base, '#ffffff', brightness);
    neonGlowContext.strokeStyle = base;
    neonGlowContext.globalAlpha = (.32 + brightness * .62) * (1 - blend * .21);
    neonGlowContext.lineWidth = 4.1;
    neonGlowContext.stroke(path);
    paths.push({ path, color, base, brightness });
   }
  }

  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalCompositeOperation = 'lighter';
  context.globalAlpha = .78 * neon.glow;
  context.filter = `blur(${Math.min(height * .088, 33) * density}px)`;
  context.drawImage(neonGlow, 0, 0, canvas.width, canvas.height);
  context.globalAlpha = .63 * neon.glow;
  context.filter = `blur(${5 * density}px)`;
  context.drawImage(neonGlow, 0, 0, canvas.width, canvas.height);
  context.restore();

  context.save();
  context.globalCompositeOperation = 'lighter';
  const crest = .5 + .31 * Math.sin(phase * .26);
  for (const { path, color, base, brightness } of paths) {
   const light = context.createLinearGradient(0, 0, width, 0);
   light.addColorStop(0, color + '90');
   light.addColorStop(Math.max(0, crest - .29), color + 'c8');
   light.addColorStop(crest, mixColor(base, '#fffce8', .72));
   light.addColorStop(Math.min(1, crest + .29), color + 'c8');
   light.addColorStop(1, color + '90');
   context.strokeStyle = light;
   context.globalAlpha = (.32 + brightness * .56) * (1 - blend * .20);
   context.lineWidth = width < 600 ? .72 : 1.04;
   context.stroke(path);
  }
  context.restore();
 }

 function drawLightEffect(effect, point, width, height, strands, colors, time, progress, blend) {
  const middle = (strands - 1) / 2;
  const scale = Math.min(width / 640, height / 280, 1.35);
  const steps = width < 600 ? 66 : 112;
  const soft = reducedMotion.matches;
  context.save();
  context.globalCompositeOperation = 'lighter';

  function path(side, strand, start = 0, end = 1) {
   context.beginPath();
   for (let index = 0; index <= steps; index++) {
    const { x, y } = point(start + (end - start) * index / steps, strand, side);
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
   }
  }

  function stroke(color, size, alpha) {
   context.strokeStyle = color;
   context.lineWidth = Math.max(.45, size * scale);
   context.globalAlpha = alpha;
   context.stroke();
  }

  function glow(x, y, radius, color, alpha, aspect = 1) {
   const halo = context.createRadialGradient(0, 0, 0, 0, 0, radius);
   halo.addColorStop(0, color);
   halo.addColorStop(.24, color + '85');
   halo.addColorStop(1, color + '00');
   context.save();
   context.translate(x, y);
   context.scale(1, aspect);
   context.fillStyle = halo;
   context.globalAlpha = alpha;
   context.fillRect(-radius, -radius, radius * 2, radius * 2);
   context.restore();
  }

  for (const side of [-1, 1]) {
   const color = colors[side === -1 ? 0 : 1];
   const strength = 1 - blend * .34;
   const beam = context.createLinearGradient(0, 0, width, 0);
   beam.addColorStop(0, color + '00');
   beam.addColorStop(.13, color + 'a0');
   beam.addColorStop(.43, color);
   beam.addColorStop(.73, color);
   beam.addColorStop(1, color + '00');
   path(side, middle);

   if (effect === 'ribbon') {
    stroke(beam, 34, .055 * strength);
    for (let index = -7; index <= 7; index++) {
     const offset = index / 7;
     path(side, middle + offset * middle * .94);
     const ridge = Math.exp(-Math.pow((offset - Math.sin(time * .8 + side) * .33) / .34, 2));
     stroke(beam, 1.1 + ridge * 2.5, (.14 + ridge * .54) * strength);
    }
    path(side, middle + Math.sin(time * .8 + side) * middle * .34, .17, .83);
    stroke(mixColor(color, '#ffffff', .62), 1.2, .54 * strength);
    continue;
   }

   if (effect === 'laser') {
    stroke(beam, 30, .035 * strength);
    stroke(beam, 16, .075 * strength);
    stroke(beam, 8, .20 * strength);
    stroke(beam, 3.6, .72 * strength);
    stroke(beam, 1.2, .86 * strength);
    const head = soft ? .53 : (time * .29 + (side === -1 ? .11 : .43)) % 1;
    const peak = Math.sin(Math.PI * head);
    const { x, y } = point(head, middle, side);
    glow(x, y, 56 * scale, color, .53 * peak * strength, .24);
    path(side, middle, clamp(head - .09), clamp(head + .035));
    stroke(mixColor(color, '#ffffff', .84), 2.7, peak * strength);
    continue;
   }

   stroke(beam, 47, .035 * strength);
   stroke(beam, 22, .13 * strength);
   stroke(beam, 9, .30 * strength);
   stroke(beam, 2.6, .91 * strength);
   path(side, middle * .47, .09, .92);
   stroke(beam, 1.1, .35 * strength);
   path(side, middle * 1.56, .11, .90);
   stroke(beam, .9, .26 * strength);
  }

  if (effect === 'impact') {
   const intensity = soft ? .26 : Math.exp(-Math.pow((progress - .82) / .155, 2));
   const left = point(.57, middle, -1);
   const right = point(.57, middle, 1);
   const x = (left.x + right.x) * .5;
   const y = (left.y + right.y) * .5;
   const color = mixColor(colors[0], colors[1], .5);
   glow(x, y, 120 * scale, color, .71 * intensity, .55);
   glow(x, y, 185 * scale, color, .75 * intensity, .035);
   glow(x, y, 26 * scale, mixColor(color, '#ffffff', .75), .91 * intensity, .54);
  }
  context.restore();
 }

 function draw(now = 0) {
  frame = 0;
  const bounds = canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const density = Math.min(devicePixelRatio || 1, 2);
  const width = bounds.width;
  const height = bounds.height;
  if (canvas.width !== Math.round(width * density) || canvas.height !== Math.round(height * density)) {
   canvas.width = Math.round(width * density);
   canvas.height = Math.round(height * density);
  }
  context.setTransform(density, 0, 0, density, 0, 0);
  context.clearRect(0, 0, width, height);
  const style = getComputedStyle(journey);
  const green = style.getPropertyValue('--infj-green').trim() || '#38d783';
  const yellow = style.getPropertyValue('--isfp-yellow').trim() || '#ffcc00';
  const rect = journey.getBoundingClientRect();
  const distance = journeyTravel(journey.offsetHeight);
  const stickyTop = Number.parseFloat(getComputedStyle(stage).top) || 24;
  const progress = reducedMotion.matches ? 1 : clamp((stickyTop - rect.top) / distance);
  const mode = section.dataset.silkFinale;
  const silkFinish = Object.hasOwn(silkFinales, mode) ? silkFinales[mode] : null;
  const join = silkFinish ? clamp(progress / .94) : progress;
  const closeness = join * join * (3 - 2 * join);
  const combined = mixColor(green, yellow, .5);
  const mergeProgress = clamp((progress - .62) / (silkFinish ? .32 : .38));
  const blend = mergeProgress * mergeProgress * (3 - 2 * mergeProgress);
  const delta = Math.min(50, now - (previous || now));
  previous = now;
  const follow = 1 - Math.exp(-delta / 160);
  pointer.x += (pointer.targetX - pointer.x) * follow;
  pointer.y += (pointer.targetY - pointer.y) * follow;
  pointer.strength += (pointer.targetStrength - pointer.strength) * follow;
  const time = reducedMotion.matches ? 0 : now * .00024;
  const strands = width < 600 ? 24 : 36;
  const samples = width < 600 ? 140 : 220;
  const effect = section.dataset.lightEffect;
  const flow = Object.hasOwn(silkFlows, effect) ? silkFlows[effect] : null;
  const clock = reducedMotion.matches ? 0 : now / 1000;
  const entrance = reducedMotion.matches ? '' : section.dataset.silkEntrance;
  const opening = entrance ? Number(section.dataset.silkOpening ?? 1) : 1;
  const reveal = (value, start, end) => {
   const t = clamp((value - start) / (end - start));
   return t * t * (3 - 2 * t);
  };
  let silkFinale = null;
  if (effect === 'counter' && (silkFinish || section.hasAttribute('data-finale')) && !reducedMotion.matches) {
   if (progress < .77) {
    finaleArmed = true;
    silkFinaleStarted = -Infinity;
   }
   if (finaleArmed && progress >= .94) {
    finaleArmed = false;
    silkFinaleStarted = now;
    activeSilkFinale = mode;
    const green = silkProfile(.53, -1, clock, height, closeness, blend, flow);
    const yellow = silkProfile(.53, 1, clock, height, closeness, blend, flow);
    section.dispatchEvent(new CustomEvent('sync-finale', {
     detail: { x: bounds.left + width * .529, y: bounds.top + (green.y + yellow.y) / 2 },
    }));
   }
   if (silkFinish) {
    const age = activeSilkFinale === mode ? clamp((now - silkFinaleStarted) / silkFinish.duration) : 1;
    const attack = clamp(age / .22);
    const pulse = attack * attack * (3 - 2 * attack) * (1 - age) ** 1.65;
    const pinch = clamp((progress - .73) / .21);
    const gather = progress < .94 ? pinch * pinch * (3 - 2 * pinch) : Math.exp(-age * 15) * (1 - age);
    silkFinale = { mode, age, pulse, gather };
   }
  }
  context.lineCap = 'round';
  function point(u, strand, side, silk, seed) {
   const offset = strand / (strands - 1) - .5;
   const taper = Math.pow(Math.max(0, Math.sin(Math.PI * u)), .8);
   let x = width * (.02 + .96 * u);
   let y;
   if (silk) {
    y = silk.y + (offset * silk.spread + offset * offset * silk.fold) * taper;
   } else {
    const envelope = Math.sin(u * Math.PI * 2.2 - time) * height * .12;
    const twist = Math.sin(u * Math.PI * 3.1 + time * .7 + side * Math.PI * .5);
    const spread = offset * height * (.24 + .10 * Math.sin(u * Math.PI * 2 - time + side)) * taper;
    const separation = side * height * .23 * (1 - closeness);
    const weave = side * Math.sin(u * Math.PI * 3 - time * .65) * height * .10 * Math.sin(Math.PI * closeness);
    y = height * .5 + envelope + spread + separation + weave;
    y += twist * offset * offset * height * .15 * taper * (1 - blend);
   }
   const dx = (x / width - pointer.x) / .13;
   const dy = (y / height - pointer.y) / .27;
   const influence = Math.exp(-(dx * dx + dy * dy) * 1.6) * pointer.strength;
   const direction = Math.tanh(dy * 4 + offset * .35);
   y += direction * influence * height * (.065 + Math.abs(offset) * .10) * taper;
   if (seed) {
    x = seed.x + (x - seed.x) * seed.length;
    y = seed.y + (y - seed.y) * seed.depth;
   }
   return { x, y };
  }
  const colors = [mixColor(green, combined, blend), mixColor(yellow, combined, blend)];
  if (effect === 'neon-wave' && neonGlowContext) {
   drawNeonWave(width, height, density, green, yellow, closeness, blend, now);
  } else if (!flow && effect && effect !== 'original' && effect !== 'neon-wave') {
   drawLightEffect(effect, point, width, height, strands, colors, time, progress, blend);
  } else for (const side of [-1, 1]) {
    const baseColor = colors[side === -1 ? 0 : 1];
    const strength = silkFinale?.pulse || 0;
    const color = strength ? mixColor(baseColor, silkFinish.tint, Math.min(.74, strength * .9)) : baseColor;
   const profile = flow && Array.from({ length: samples + 1 }, (_, index) =>
     silkProfile(index / samples, side, clock, height, closeness, blend, flow, silkFinale));
   let seed;
   if (entrance && opening < 1) {
    const start = entrance === 'opposed' && side === 1 ? .16 : 0;
    const length = reveal(opening, start + .10, .88 + start * .45);
    const depth = reveal(opening, start + .25, 1);
    const x = width * (entrance === 'opposed' ? (side === -1 ? .24 : .76) : .5);
    const y = height * (.5 + side * (entrance === 'fork' ? .0 : .18));
    seed = { x, y, length, depth };
    const glow = reveal(opening, start, start + .15) * (1 - reveal(opening, start + .38, .84));
    if (glow > 0) {
     const halo = context.createRadialGradient(x, y, 0, x, y, 11);
     halo.addColorStop(0, '#f5ffdd');
     halo.addColorStop(.23, color);
     halo.addColorStop(1, color + '00');
     context.fillStyle = halo;
     context.globalAlpha = glow * .84;
     context.fillRect(x - 11, y - 11, 22, 22);
    }
   }
   const opacity = seed ? reveal(opening, .08, .58) * seed.length : 1;
   context.strokeStyle = color;
   for (let strand = 0; strand < strands; strand++) {
    const offset = Math.abs(strand / (strands - 1) - .5) * 2;
     context.globalAlpha = ((.16 + .40 * (1 - offset)) * (1 - blend * .25) + strength * (.11 + .22 * (1 - offset))) * opacity;
     context.lineWidth = .65 + .35 * (1 - offset) + strength * .48;
    context.beginPath();
    for (let index = 0; index <= samples; index++) {
      const p = point(index / samples, strand, side, profile && profile[index], seed);
     if (index === 0) context.moveTo(p.x, p.y);
     else context.lineTo(p.x, p.y);
    }
    context.stroke();
    // Small travelling highlights stay on the strands, without blurred spot shadows.
    if (!flow && !reducedMotion.matches && strand % 7 === 0) {
     const head = (time * .13 + strand * .117 + (side + 1) * .21) % 1;
     context.globalAlpha = .8 * Math.sin(Math.PI * head);
     context.lineWidth = 1.45;
     context.beginPath();
     for (let index = 0; index <= 12; index++) {
      const p = point(Math.max(0, head - .025) + index / 12 * .025, strand, side);
      if (index === 0) context.moveTo(p.x, p.y);
      else context.lineTo(p.x, p.y);
     }
     context.stroke();
    }
   }
  }
   if (silkFinale?.pulse) reflectSilkGlow(width, height, density, silkFinale.pulse, silkFinish.blur);
  if (flow && section.hasAttribute('data-silk-message') && blend > .92) {
   const centerAt = u => point(u, (strands - 1) / 2, -1,
    silkProfile(u, -1, clock, height, closeness, blend, flow, silkFinale));
   section.dispatchEvent(new CustomEvent('sync-silk-frame', {
    detail: { width, height, density, blend, clock, centerAt, pulse: silkFinale?.pulse || 0, staticMotion: reducedMotion.matches },
   }));
  }
  context.globalAlpha = 1;
  if (progress !== lastProgress) {
  lastProgress = progress;
  verses.forEach((verse, index) => {
   if (reducedMotion.matches) {
    verse.style.removeProperty('opacity');
    verse.style.removeProperty('transform');
    return;
   }
   const enter = index === 0 ? 1 : clamp((progress - index * .32 + .06) / .1);
   const exit = index === verses.length - 1 ? 1 : 1 - clamp((progress - (index + 1) * .32 + .06) / .1);
   verse.style.opacity = String(Math.min(enter, exit));
   verse.style.transform = 'translateY(' + (1 - enter) * 12 + 'px)';
  });
  }
  if (visible && !document.hidden && !reducedMotion.matches) schedule();
 }
 function schedule() {
  if (!frame && (visible || reducedMotion.matches)) frame = requestAnimationFrame(draw);
 }
 function configure() {
  journey.classList.toggle('is-scroll-ready', !reducedMotion.matches);
  lastProgress = -1;
  previous = 0;
  draw();
 }

 const controls = section.querySelector('.sync-finale-controls');
 if (controls) {
  const select = controls.querySelector('select');
  const replay = controls.querySelector('button');
  let replayFrame = 0;
  function updateControls() {
   controls.hidden = reducedMotion.matches;
   if (reducedMotion.matches) cancelAnimationFrame(replayFrame);
  }
  function selectMode() {
   section.dataset.silkFinale = select.value;
   schedule();
  }
  select.addEventListener('change', selectMode);
  addEventListener('pageshow', selectMode);
  selectMode();
  replay.addEventListener('click', () => {
   const stickyTop = Number.parseFloat(getComputedStyle(stage).top) || 24;
   const top = scrollY + journey.getBoundingClientRect().top - stickyTop;
   const distance = journeyTravel(journey.offsetHeight);
   const play = () => window.scrollTo({ top: top + distance * .99, behavior: 'smooth' });
   cancelAnimationFrame(replayFrame);
   if (scrollY >= top + distance * .77) {
    window.scrollTo({ top: top + distance * .65, behavior: 'instant' });
    replayFrame = requestAnimationFrame(() => { replayFrame = requestAnimationFrame(play); });
   } else {
    play();
   }
  });
  reducedMotion.addEventListener('change', updateControls);
  updateControls();
 }
 if (controls || section.hasAttribute('data-finale-recoil')) {
  const layers = document.querySelectorAll('body > header, body > main, body > footer');
  let recoil = [];
  section.addEventListener('sync-finale', () => {
   recoil.forEach(animation => animation.cancel());
   const movement = [
    { translate: '0 0' },
    { translate: '0 2px', offset: .26 },
    { translate: '0 -1px', offset: .58 },
    { translate: '0 0' },
   ];
   recoil = [...layers].map(layer =>
    layer.animate(movement, { duration: 240, easing: 'cubic-bezier(.23,1,.32,1)' }));
  });
  reducedMotion.addEventListener('change', () => {
   if (reducedMotion.matches) recoil.forEach(animation => animation.cancel());
  });
 }
 new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  if (visible) schedule();
  else previous = 0;
 }).observe(journey);
 journey.querySelector('.sync-stage').addEventListener('pointermove', event => {
  if (!finePointer.matches || reducedMotion.matches) return;
  const rect = canvas.getBoundingClientRect();
  pointer.targetX = clamp((event.clientX - rect.left) / rect.width);
  pointer.targetY = clamp((event.clientY - rect.top) / rect.height);
  pointer.targetStrength = event.clientY >= rect.top && event.clientY <= rect.bottom ? 1 : 0;
 }, { passive: true });
 journey.querySelector('.sync-stage').addEventListener('pointerleave', () => { pointer.targetStrength = 0; });
 document.addEventListener('visibilitychange', () => { previous = 0; if (!document.hidden) schedule(); });
 window.addEventListener('scroll', schedule, { passive: true });
 section.addEventListener('palettechange', schedule);
 new ResizeObserver(schedule).observe(canvas);
 reducedMotion.addEventListener('change', configure);
 configure();
})();
