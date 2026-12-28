(() => {
 const finale = document.querySelector('footer.finale');
 if (!finale) return;
 const wordNodes = finale.querySelectorAll('.finale-word');
 const trailColors = ['#19276e', '#5442be', '#9874f6', '#77c7ff', '#bcecff'];
 const entrySlots = [];
 const letters = [...wordNodes].flatMap(word => {
   const glyphs = [...word.textContent].map(character => {
     const letter = document.createElement('span');
     letter.className = 'finale-letter';
     letter.textContent = character;
     const slot = document.createElement('span');
     slot.className = 'finale-slot';
     const trails = trailColors.map(color => {
      const trail = document.createElement('span');
      trail.className = 'finale-entry-trail';
      trail.textContent = character;
      trail.style.color = color;
      slot.append(trail);
      return trail;
     });
     slot.append(letter);
     entrySlots.push({ slot, trails, letter });
     return letter;
   });
   word.replaceChildren(...glyphs.map(letter => letter.parentNode));
   return glyphs;
 });

 const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
 const easing = getComputedStyle(document.documentElement).getPropertyValue('--ease-out').trim();
 const flightLayer = document.body;
 const order = [6, 2, 8, 0, 4, 1, 7, 3, 5];
 const growth = new WeakMap();
 let sequence = 0;
 let lastLaunch = -Infinity;
 const revisitAges = [95, 580, 235, 960, 400, 745];
 let revisit = 0;

 function atEnd() {
   return document.scrollingElement.scrollHeight - Math.ceil(scrollY + innerHeight) <= 3;
 }

 function makeFlyer(letter, scale, metric) {
   const rect = letter.getBoundingClientRect();
   const flyer = document.createElement('span');
   flyer.className = 'finale-flight';
   flyer.setAttribute('aria-hidden', 'true');
   const layers = trailColors.map(color => {
     const layer = document.createElement('span');
     layer.className = 'finale-flight-layer';
     layer.textContent = letter.textContent;
     layer.style.color = color;
     flyer.append(layer);
     return layer;
   });
   const face = document.createElement('span');
   face.textContent = letter.textContent;
   face.style.position = 'relative';
   face.style.zIndex = '1';
   flyer.append(face);
   Object.assign(flyer.style, {
     transformOrigin: 'center',
     left: (rect.left + rect.width / 2 - rect.width / scale / 2) + 'px',
     top: (rect.top + rect.height / 2 - rect.height / scale / 2) + 'px',
     fontFamily: metric.fontFamily,
     fontWeight: metric.fontWeight,
     fontSize: metric.fontSize,
     lineHeight: metric.lineHeight,
     letterSpacing: metric.letterSpacing
   });
   flightLayer.append(flyer);
   return { flyer, layers, height: rect.height / scale };
 }

 // Revisit letters at varied points in their live recovery, so a rapid wheel
 // burst can throw partially grown glyphs without changing their actual size.
 function pickLetter() {
   const minimumAge = revisitAges[revisit % revisitAges.length];
   let eligible;
   let eligibleAge = Infinity;
   let waiting;
   for (let offset = 0; offset < order.length; offset++) {
     const position = (sequence + offset) % order.length;
     const index = order[position];
     const animation = growth.get(letters[index]);
     if (animation?.playState !== 'running') {
       waiting ??= position;
       continue;
     }
     const age = animation.currentTime;
     if (age >= minimumAge && age < eligibleAge) {
       eligible = position;
       eligibleAge = age;
     }
   }
   if (eligible !== undefined) {
     revisit++;
     sequence = eligible + 1;
     return order[eligible];
   }
   if (waiting === undefined) return;
   sequence = waiting + 1;
   return order[waiting];
 }

 function launch() {
   const now = performance.now();
   if (now - lastLaunch < 50) return;
   updateEntry();
   const index = pickLetter();
   if (index === undefined) return;
   lastLaunch = now;
   const letter = letters[index];
   if (reducedMotion.matches) {
     letter.animate([{ opacity: .55 }, { opacity: 1 }], { duration: 160, easing });
     return;
   }

   // Sample before cancelling the current growth so the copy leaves at the visible size.
   const metric = getComputedStyle(letter);
   const scale = metric.transform === 'none' ? 1 : new DOMMatrixReadOnly(metric.transform).m11;
   const { flyer, layers, height } = makeFlyer(letter, scale, metric);
   growth.get(letter)?.cancel();
   const replacement = letter.animate([
     { transform: 'translateY(8%) scale(.16)', offset: 0 },
     { transform: 'translateY(5%) scale(.32)', offset: .22 },
     { transform: 'translateY(0) scale(.72)', offset: .63, easing },
     { transform: 'translateY(0) scale(1)', offset: 1 }
   ], { duration: 1500 });
   growth.set(letter, replacement);
   const slot = letter.parentElement;
   slot.classList.add('is-recovering');
   replacement.onfinish = () => {
    if (growth.get(letter) === replacement) slot.classList.remove('is-recovering');
   };

   const speed = innerHeight * (.75 + Math.random() * .375);
   const angle = (-120 + Math.random() * 60) * Math.PI / 180;
   const gravity = innerHeight * 1.6;
   const velocityX = Math.cos(angle) * speed;
   const velocityY = Math.sin(angle) * speed;
   const rotation = Math.random() * 200 - 100;
   const windup = 40;
   const windupTime = .1;
   const initialTop = flyer.getBoundingClientRect().top + height * (1 - scale) / 2;
   const distance = Math.max(0, innerHeight + height * scale - initialTop - windup);
   const flightTime = (-velocityY + Math.sqrt(velocityY ** 2 + 2 * gravity * distance)) / gravity;
   const totalTime = windupTime + flightTime;
   const flightStart = windupTime / totalTime;
   const duration = totalTime * 1000;

   const direction = Math.sign(velocityX);
   const thickness = Math.min(7, height * .026);
   layers.forEach((layer, i) => {
     const depth = (layers.length - i) * thickness;
     layer.animate([
       { transform: 'translateY(' + depth * .35 + 'px)', offset: 0 },
       { transform: 'translateY(' + depth * .6 + 'px)', offset: flightStart, easing },
       { transform: 'translate(' + -direction * depth * 1.3 + 'px,' + depth * 2.1 + 'px) rotate(' + -direction * depth * .62 + 'deg)', offset: .29 },
       { transform: 'translate(' + -direction * depth * .35 + 'px,' + depth * .85 + 'px)', offset: 1 }
     ], { duration });
   });

   function pose(x, y, turn) {
     return 'translate(' + x + 'px,' + y + 'px) rotate(' + turn + 'deg) scale(' + scale + ')';
   }
   const frames = [{ transform: pose(0, 0, 0), offset: 0 }];
   // Sample the reference's quadratic in-out on the 100ms anticipation.
   for (let i = 1; i <= 8; i++) {
     const p = i / 8;
     const ease = p <= .5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2;
     frames.push({ transform: pose(0, windup * ease, 0), offset: p * flightStart });
   }
   // Uniform time samples preserve the acceleration of the fall across displays.
   for (let i = 1; i <= 60; i++) {
     const p = i / 60;
     const time = p * flightTime;
     const x = velocityX * time;
     const y = windup + velocityY * time + gravity * time ** 2 / 2;
     frames.push({ transform: pose(x, y, rotation * p), offset: i === 60 ? 1 : (windupTime + time) / totalTime });
   }
   const flight = flyer.animate(frames, { duration, easing: 'linear' });
   flight.onfinish = flight.oncancel = () => flyer.remove();
 }

 const stage = finale.querySelector('.finale-stage');
 const title = finale.querySelector('.finale-title');
 const signoff = finale.querySelector('.finale-signoff');
 let entryFrame = 0;
 let previousEntry = -1;
 const range = value => Math.min(1, Math.max(0, value));

 // Evaluate each cubic by x so scaling follows the reference's two-stage easing.
 function easedSegment(x, x1, y1, x2, y2, x3, y3) {
  const curve = (t, a, b, c) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3 * c;
  let low = 0, high = 1;
  for (let i = 0; i < 10; i++) {
   const t = (low + high) / 2;
   if (curve(t, x1, x2, x3) < x) low = t;
   else high = t;
  }
  return curve((low + high) / 2, y1, y2, y3);
 }

 function entryScale(p) {
  if (p === 0 || p === 1) return .30 + .70 * p;
  const gain = p < .426
   ? easedSegment(p, .445, 0, .390, .583, .426, .707)
   : .707 + easedSegment(p - .426, .031, .109, -.002, .293, .574, .293);
  return .30 + .70 * gain;
 }

 // Scroll timing adapted from the final step of Antoine Wodniack's MIT-licensed
 // Codrops-GSAP-Scroll demo. The site's own fonts and palette are applied here.
 function riseEase(progress) {
  const half = progress * .5;
  const slowCenter = half * .05 + .475;
  const ramp = Math.max(0, 1 - half / .375);
  return 2 * slowCenter * (1 - ramp ** 4);
 }

 function updateEntry() {
  entryFrame = 0;
  const viewport = document.documentElement.clientHeight;
  const rect = finale.getBoundingClientRect();
  const progress = reducedMotion.matches || atEnd() ? 1 : range((viewport - rect.top) / rect.height);
  if (progress === previousEntry) return;
  previousEntry = progress;

  const settled = progress >= 1;
  const distance = (viewport + title.offsetHeight) / .6;
  const titleBounds = title.getBoundingClientRect();
  const wordCenter = titleBounds.left + titleBounds.width / 2;
  const origins = entrySlots.map(({slot}) => wordCenter - slot.getBoundingClientRect().left);
  stage.style.transform = settled ? '' : 'translateY(' + -Math.max(0, rect.top) + 'px)';

  const ghostCount = entrySlots.length * (trailColors.length + 1);
  const startScale = .25;
  const scaleDuration = .4;
  const scaleStagger = .1;
  const timelineDuration = Math.max(.45 + (ghostCount - 1) * .005, startScale + scaleDuration + scaleStagger);
  const time = progress * timelineDuration;
  entrySlots.forEach(({slot, trails, letter}, index) => {
   const layerCount = trails.length + 1;
   slot.style.zIndex = settled ? '' : String(entrySlots.length - index);
   slot.style.visibility = progress === 0 ? 'hidden' : '';
   [letter, ...trails.slice().reverse()].forEach((layer, layerIndex) => {
    const sequence = index * layerCount + layerIndex;
    const travelProgress = range((time - sequence * .005) / .45);
    const scaleProgress = range((time - startScale - sequence * scaleStagger / (ghostCount - 1)) / scaleDuration);
    const y = distance * (1 - riseEase(travelProgress));
    layer.style.transformOrigin = settled ? '' : origins[index] + 'px 50%';
    layer.style.transform = settled ? '' : 'translateY(' + y + 'px) scale(' + entryScale(scaleProgress) + ')';
    if (layerIndex) {
     const trailComplete = travelProgress >= 1 && scaleProgress >= 1;
     layer.hidden = settled || trailComplete;
     layer.style.opacity = layer.hidden ? '0' : '1';
    }
   });
  });

  if (signoff) signoff.style.opacity = settled ? '' : String(range((progress - .83) / .16));
 }

 function queueEntry() {
  if (!entryFrame) entryFrame = requestAnimationFrame(updateEntry);
 }
 function invalidateEntry() {
  previousEntry = -1;
  queueEntry();
 }
 window.addEventListener('scroll', queueEntry, { passive: true });
 window.addEventListener('resize', invalidateEntry);
 reducedMotion.addEventListener('change', invalidateEntry);
 document.fonts.ready.then(invalidateEntry);
 updateEntry();

 window.addEventListener('wheel', event => {
   if (!event.ctrlKey && event.deltaY > 0 && Math.abs(event.deltaY) > Math.abs(event.deltaX) && atEnd()) launch();
 }, { passive: true });

 let touchY;
 finale.addEventListener('touchstart', event => {
   touchY = event.touches.length === 1 ? event.touches[0].clientY : undefined;
 }, { passive: true });
 finale.addEventListener('touchmove', event => {
   if (event.touches.length !== 1 || touchY === undefined) return;
   const nextY = event.touches[0].clientY;
   if (!atEnd() || nextY > touchY) touchY = nextY;
   else if (touchY - nextY > 24) {
     launch();
     touchY = nextY;
   }
 }, { passive: true });
 function resetSwipe() { touchY = undefined; }
 finale.addEventListener('touchend', resetSwipe, { passive: true });
 finale.addEventListener('touchcancel', resetSwipe, { passive: true });
})();
