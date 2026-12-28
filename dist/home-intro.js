(() => {
 const preview = new URLSearchParams(location.search).get('preview');
 const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
 const isHome = !location.hash || location.hash === '#home';
 const alternate = ['particle-intro', 'ocean-intro'].includes(preview);
 const celebration = !alternate;
 if (preview && preview !== 'celebration-intro' && !alternate) return;
 if (reducedMotion.matches || !isHome) return;

 if (!preview) {
  try {
   const viewed = 'between-us-opening-viewed';
   if (sessionStorage.getItem(viewed)) return;
   sessionStorage.setItem(viewed, '1');
  } catch {
   // The opening can still play when the browser blocks session storage.
  }
 }

 const root = document.documentElement;
 const hero = document.querySelector('#home');
 const intro = document.querySelector('.home-intro');
 const scene = intro.querySelector('.home-intro-scene');
 const skip = intro.querySelector('button');
 const brand = document.querySelector('header .brand');
 const easing = getComputedStyle(intro).getPropertyValue('--ease-out').trim();
 const listeners = new AbortController();
 const animations = [];
 let frame = 0;

 function close() {
  if (intro.hidden) return;
  const returnFocus = document.activeElement === skip;
  intro.hidden = true;
  delete root.dataset.homeOpening;
  cancelAnimationFrame(frame);
  for (const animation of animations) animation.cancel();
  listeners.abort();
  clearTimeout(timeout);
  if (returnFocus) brand.focus({ preventScroll: true });
 }

 root.dataset.homeOpening = celebration ? 'celebration' : '';
 intro.hidden = false;
 const timeout = alternate ? setTimeout(close, 5500) : 0;
 skip.addEventListener('click', close, { signal: listeners.signal });
 addEventListener('keydown', event => {
  if (event.key === 'Escape') close();
 }, { signal: listeners.signal });
 if (!celebration) {
  addEventListener('scroll', () => {
   if (scrollY > 32) close();
  }, { passive: true, signal: listeners.signal });
 }
 addEventListener('hashchange', close, { signal: listeners.signal });
 reducedMotion.addEventListener('change', close, { signal: listeners.signal });

 const artwork = new Image();
 artwork.fetchPriority = 'high';
 artwork.src = 'assets/flame-reference.webp';
 const artworkReady = artwork.decode();
 playOpening().catch(close);

 async function playOpening() {
  if (celebration) {
   await showOpening(artworkReady);
   if (intro.hidden) return;
   if (!preview) {
    const reveal = intro.animate([{ opacity: 1 }, { opacity: 0 }], {
     duration: 240, easing, fill: 'forwards',
    });
    animations.push(reveal);
    await Promise.all([reveal.finished, enterText()]);
    close();
    return;
   }
   await showPhrases();
  } else {
   await artworkReady;
  }
  if (intro.hidden) return;
  const assembleDuration = celebration ? 2850 : 2900;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) { close(); return; }
  scene.append(canvas);
  let groups;

  function resize() {
   const scale = Math.min(1, 1440 / scene.clientWidth);
   canvas.width = Math.max(1, Math.round(scene.clientWidth * scale));
   canvas.height = Math.max(1, Math.round(scene.clientHeight * scale));
   groups = sampleArtwork(artwork, canvas.width, canvas.height, hero.clientHeight * scale);
  }
  resize();
  const sizeListeners = new AbortController();
  listeners.signal.addEventListener('abort', () => sizeListeners.abort(), { once: true });
  addEventListener('resize', resize, { signal: sizeListeners.signal });

  const start = performance.now();
  function draw(now) {
   const progress = Math.min(1, (now - start) / assembleDuration);
   drawParticles(context, groups, progress);
   if (progress < 1) frame = requestAnimationFrame(draw);
  }
  draw(start);
  const dissolve = scene.animate([
   { opacity: 1 },
   { opacity: 1, offset: .78, easing: 'ease-in-out' },
   { opacity: 0 },
  ], { duration: assembleDuration, fill: 'forwards' });
  animations.push(dissolve);
  await dissolve.finished;
  if (intro.hidden) return;
  sizeListeners.abort();
  cancelAnimationFrame(frame);
  canvas.remove();
  await enterText();
  close();
 }

 async function showOpening(artworkReady) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  const number = document.createElement('div');
  number.className = 'home-intro-count';
  number.setAttribute('role', 'progressbar');
  number.setAttribute('aria-label', '首页加载进度');
  number.setAttribute('aria-valuenow', '1');
  number.textContent = '1';
  scene.append(canvas);
  intro.append(number);
  listeners.signal.addEventListener('abort', () => {
   canvas.remove();
   number.remove();
  }, { once: true });

  let target = 1;
  const track = (ready, weight) => ready.then(() => { target += weight; });
  const pageReady = document.readyState === 'complete' ? Promise.resolve() : new Promise(resolve => {
   addEventListener('load', resolve, { once: true, signal: listeners.signal });
  });
  const titleFont = document.fonts.load('700 100px "NeuroX Bold Rounded"').catch(() => {});
  const assetsReady = Promise.all([
   track(artworkReady, 50),
   track(titleFont, 15),
   track(pageReady.then(() => document.fonts.ready), 34),
  ]);
  const start = performance.now();
  let previous = start;
  let value = 1;
  let completedAt;
  await Promise.all([assetsReady, new Promise(resolve => {
   listeners.signal.addEventListener('abort', resolve, { once: true });
   function update(now) {
    const elapsed = now - start;
    value = Math.min(target, value + Math.min(50, now - previous) * .12);
    previous = now;
    const count = Math.floor(value);
    if (number.textContent !== String(count)) {
     number.textContent = count;
     number.setAttribute('aria-valuenow', String(count));
    }
    drawRing(context, value / 100, elapsed);
    if (value === 100) completedAt ??= now;
    if (completedAt !== undefined && now - completedAt >= 120) resolve();
    else frame = requestAnimationFrame(update);
   }
   update(start);
  })]);
  if (intro.hidden || !preview) return;
  const exit = [number, canvas].map(element => element.animate(
   [{ opacity: 1 }, { opacity: 0, transform: 'scale(1.06)' }],
   { duration: 240, easing, fill: 'forwards' }
  ));
  animations.push(...exit);
  await Promise.all(exit.map(animation => animation.finished));
  canvas.remove();
  number.remove();
 }

 async function showPhrases() {
  const title = document.createElement('div');
  title.className = 'home-intro-phrase';
  const corners = hero.querySelector('.hero-bottom').cloneNode(true);
  corners.classList.add('home-intro-corners');
  scene.append(title, corners);
  listeners.signal.addEventListener('abort', () => {
   title.remove();
   corners.remove();
  }, { once: true });
  const phrases = [['You and Me', 740], ['Is', 510], ['Love', 830]];
  const phraseDuration = phrases.reduce((total, [, duration]) => total + duration, 0);
  animations.push(corners.animate([
   { opacity: 0, easing },
   { opacity: 1, offset: .12 },
   { opacity: 1, offset: .90 },
   { opacity: 0 },
  ], { duration: phraseDuration, fill: 'both' }));
  for (const [phrase, duration] of phrases) {
   if (intro.hidden) return;
   title.textContent = phrase;
   const reveal = title.animate([
    { opacity: 0, transform: 'translateY(16%) scale(.97)', easing },
    { opacity: 1, transform: 'none', offset: .25 },
    { opacity: 1, transform: 'none', offset: .75, easing: 'ease-in' },
    { opacity: 0, transform: 'translateY(-9%) scale(1.04)' },
   ], { duration, fill: 'both' });
   animations.push(reveal);
   await reveal.finished;
  }
  title.remove();
  corners.remove();
 }

 function drawRing(context, progress, elapsed) {
  const { canvas } = context;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (canvas.width !== width || canvas.height !== height) {
   canvas.width = width;
   canvas.height = height;
  }
  context.clearRect(0, 0, width, height);
  const radius = Math.min(142, Math.min(width, height) * .24);
  const palette = ['#1748df', '#3175f2', '#64afff', '#9dceff'];
  for (let index = 0; index < 304; index++) {
   const part = (index % 152) / 152;
   const angle = part * Math.PI * 2 - Math.PI / 2 + Math.sin(index * 5) * .022;
   const offset = Math.sin(index * 192.3) * (index < 152 ? 6 : 15);
   const distance = radius + offset + Math.sin(elapsed * .003 + index) * 1.4;
   const size = 1 + (1 + Math.sin(index * 72.3)) * .75;
   context.globalAlpha = part <= progress ? .82 : .16;
   context.fillStyle = palette[index % palette.length];
   context.beginPath();
   context.arc(width / 2 + distance * Math.cos(angle), height / 2 + distance * Math.sin(angle), size, 0, Math.PI * 2);
   context.fill();
  }
  context.globalAlpha = 1;
 }

 function enterText() {
  const [between, us] = hero.querySelectorAll('.home-intro-word');
  const description = hero.querySelector('.hero-description');
  const [names, tagline] = hero.querySelectorAll('.hero-bottom > span');
  const fromRight = element => `translateX(${root.clientWidth - element.getBoundingClientRect().left + 20}px)`;
  const entrance = [
   [between, fromRight(between), 65, 700],
   [us, fromRight(us), 135, 700],
   [description, fromRight(description), 285, 590],
   [brand, 'translateY(calc(-100% - 32px))', 395, 540],
   [names, 'translateY(calc(100% + 30px))', 460, 500],
   [tagline, 'translateY(calc(100% + 30px))', 530, 500],
  ].map(([element, transform, delay, duration]) => element.animate(
   [{ transform, opacity: 1 }, { transform: 'none', opacity: 1 }],
   { delay, duration, easing, fill: 'forwards' }
  ));
  animations.push(...entrance);
  return Promise.all(entrance.map(animation => animation.finished));
 }

 function sampleArtwork(image, width, height, heroHeight) {
  const step = Math.max(6, Math.ceil(Math.sqrt(width * height / 12000)));
  const sample = document.createElement('canvas');
  sample.width = Math.ceil(width / step);
  sample.height = Math.ceil(height / step);
  const sampleContext = sample.getContext('2d', { willReadFrequently: true });
  sampleContext.drawImage(image, 0, 0, sample.width, heroHeight / step);
  const samples = sampleContext.getImageData(0, 0, sample.width, sample.height).data;
  const groups = new Map();
  const shadowLevels = [0, .14, .46, .82, 1];
  const siteBlue = [49, 91, 232];
  let seed = 6246;
  const random = () => {
   seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
   return seed / 4294967296;
  };

  for (let row = 0; row < sample.height; row++) {
   const fade = Math.max(0, Math.min(1, (((row + .5) * step / heroHeight) - .76) / .24));
   for (let col = 0; col < sample.width; col++) {
    const index = (row * sample.width + col) * 4;
    // Match the homepage's white-shadow filter and its solid blue lower edge.
    const shadow = Math.max(0, Math.min(4, (1.52 - 1.85 * samples[index + 2] / 255) * 4));
    const band = Math.min(3, Math.floor(shadow));
    const white = shadowLevels[band] + (shadowLevels[band + 1] - shadowLevels[band]) * (shadow - band);
    const color = siteBlue.map((blue, channel) => {
     const base = samples[index + channel] * (1 - white) + 255 * white;
     return Math.min(255, Math.round((base * (1 - fade) + blue * fade) / 24) * 24);
    });
    if (color[2] - color[0] < 28) continue;
    const ink = `rgb(${color.join(' ')})`;
    if (!groups.has(ink)) groups.set(ink, []);
    groups.get(ink).push({
     startX: random() * width,
     startY: random() * height,
     endX: (col + .16 + random() * .68) * step,
     endY: (row + .16 + random() * .68) * step,
     curve: (random() - .5) * Math.min(width, height) * .20,
     delay: random() * .24,
     size: step * (.22 + random() * .10),
     ...(celebration && {
      sweep: (random() - .5) * width * .50,
      confetti: random() < .12,
      spin: (random() - .5) * 28,
     }),
    });
   }
  }
  return groups;
 }

 function drawParticles(context, groups, progress) {
  context.globalAlpha = 1;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
  context.globalAlpha = celebration ? .86 + .1 * progress : .52 + .44 * progress;
  for (const [ink, dots] of groups) {
   context.fillStyle = ink;
   context.beginPath();
   for (const dot of dots) {
    if (celebration) {
     addFallingParticle(context, dot, progress);
     continue;
    }
    const step = Math.max(0, Math.min(1, (progress - dot.delay) / (.84 - dot.delay)));
    const travel = step * step * (3 - 2 * step);
    const gather = travel * (1 - travel);
    const x = dot.startX + (dot.endX - dot.startX) * travel + dot.curve * gather;
    const y = dot.startY + (dot.endY - dot.startY) * travel - dot.curve * gather;
    const radius = dot.size * (.35 + .65 * travel);
    context.moveTo(x + radius, y);
    context.arc(x, y, radius, 0, Math.PI * 2);
   }
   context.fill();
  }
 }

 function addFallingParticle(context, dot, progress) {
  const { width, height } = context.canvas;
  const fall = Math.max(0, Math.min(1, (progress - dot.delay) / (.83 - dot.delay)));
  if (fall === 0) return;
  const collapse = Math.max(0, (fall - .42) / .58);
  const settle = collapse * collapse * (3 - 2 * collapse);
  const spread = Math.sin(fall * Math.PI);
  const x = dot.startX + (dot.endX - dot.startX) * settle + dot.sweep * spread;
  const top = -height * (.015 + .18 * dot.startY / height);
  const drop = Math.min(1, fall / .70);
  const fallingY = top + (dot.endY - top) * drop ** 1.28;
  const y = fallingY + (dot.endY - fallingY) * settle;
  if (x < -16 || x > width + 16 || y < -16) return;
  const size = dot.size * (dot.confetti ? .8 + 1.02 * spread : .6 + .4 * fall);
  if (dot.confetti && fall < .98) {
   const angle = dot.spin * fall;
   const length = size * (1.25 + spread);
   const breadth = size * (.4 + .5 * Math.abs(Math.cos(angle)));
   const dx = Math.cos(angle);
   const dy = Math.sin(angle);
   context.moveTo(x - length * dx - breadth * dy, y - length * dy + breadth * dx);
   context.lineTo(x + length * dx - breadth * dy, y + length * dy + breadth * dx);
   context.lineTo(x + length * dx + breadth * dy, y + length * dy - breadth * dx);
   context.lineTo(x - length * dx + breadth * dy, y - length * dy - breadth * dx);
   context.closePath();
   return;
  }
  context.moveTo(x + size, y);
  context.arc(x, y, size, 0, Math.PI * 2);
 }
})();
