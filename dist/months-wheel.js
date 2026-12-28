(() => {
 const months = document.querySelector('#months');
 const params = new URLSearchParams(location.search);
 const variant = params.get('wheel') ?? 'd';
 const compare = params.get('wheel-motion') === 'compare';
 const entranceVariant = params.get('wheel-entrance');
 const centerEntrance = entranceVariant === null || entranceVariant === 'center';
 const previewEntrance = entranceVariant === 'photos' || entranceVariant === 'center';
 if (!['c', 'd'].includes(variant)) return;
 const particleGlow = variant === 'd';
 const rows = [...months.querySelectorAll('.chapter-link')];
 const layout = document.createElement('div');
 layout.className = 'months-with-wheel';
 months.before(layout);
 layout.append(months);

 const display = document.createElement('div');
 display.className = 'months-wheel';
 display.dataset.variant = variant;
 display.innerHTML = '<div class="months-wheel-frame"><canvas width="800" height="720" aria-hidden="true"></canvas><div class="wheel-photos" aria-hidden="true" hidden><svg viewBox="0 0 100 100" focusable="false" aria-hidden="true"><rect width="100" height="100" fill="currentColor"/></svg><span class="wheel-photos-shimmer"></span><div class="wheel-photos-collage"></div></div></div>';
 layout.append(display);
 const preview = display.querySelector('.wheel-photos');
 const shimmer = preview.querySelector('.wheel-photos-shimmer');
 const collage = preview.querySelector('.wheel-photos-collage');
 const chapterPhotos = rows.map(row => JSON.parse(row.dataset.wheelPhotos || '[]'));
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 let hovered = -1, focused = -1, shown = -1;
 let shimmerAnimation;

 function fillCollage(group, index) {
  const photos = chapterPhotos[index] || [];
  group.dataset.count = photos.length;
  group.replaceChildren(...photos.map(({src}) => {
   const photo = document.createElement('img');
   photo.src = src;
   photo.alt = '';
   photo.decoding = 'async';
   return photo;
  }));
 }

 function playShimmer() {
  shimmerAnimation?.cancel();
  if (reduced.matches) return;
  shimmerAnimation = shimmer.animate([
   { transform: 'translateX(-105%)' },
   { transform: 'translateX(105%)' }
  ], { duration: 760, delay: 70, easing: 'ease-in-out' });
 }

 let motion = 'a';
 let current = collage, outgoing, panelAnimation, exitTimer;
 let demoTimers = [];
 const center = 'translate(-50%, -50%)';

 function spoke(index, distance) {
  const theta = angle - Math.PI / 2 + index * step;
  return 'translate(' + Math.cos(theta) * distance + 'px,' + Math.sin(theta) * distance + 'px)';
 }

 function panel(from, to, duration, delay = 0) {
  const style = getComputedStyle(preview);
  if (panelAnimation?.playState === 'running') {
   from = { opacity: Number(style.opacity), transform: style.transform };
  }
  panelAnimation?.cancel();
  panelAnimation = preview.animate([from, to], {
   duration, delay, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'both'
  });
  return panelAnimation.finished.catch(() => {});
 }

 function photosMove(group, index, entering) {
  const parts = motion === 'c' ? [...group.children] : [group];
  return Promise.all(parts.map((item, i) => {
   let offset = entering ? 'translateY(10px)' : 'translateY(-8px)';
   if (motion === 'b') offset = spoke(index, entering ? 25 : 18);
   if (motion === 'c') offset = i % 2 ? 'translate(15px,17px) rotate(5deg)' : 'translate(-17px,-15px) rotate(-5deg)';
   const parked = { opacity: 1, transform: 'none' };
   const moved = { opacity: 0, transform: offset };
   let from = entering ? moved : parked;
   if (!entering) {
    const style = getComputedStyle(item);
    from = { opacity: Number(style.opacity), transform: style.transform };
    item.getAnimations().forEach(animation => animation.cancel());
   }
   const delay = motion === 'c' ? 58 * (entering ? i : parts.length - 1 - i) : 0;
   return item.animate([from, entering ? parked : moved], {
    duration: entering ? 270 : 175, delay,
    easing: 'cubic-bezier(.23,1,.32,1)', fill: 'both'
   }).finished.catch(() => {});
  }));
 }

 function showMotion(index) {
  if (shown === index) return;
  const previous = shown;
  shown = index;
  outgoing?.remove();
  if (reduced.matches) {
   panelAnimation?.cancel();
   current.getAnimations({subtree:true}).forEach(animation => animation.cancel());
   fillCollage(current,index);
   preview.hidden = index < 0;
   return;
  }
  if (index < 0) {
   const offset = motion === 'b' ? spoke(previous, 29) : motion === 'a' ? 'scale(.86)' : '';
   const leaving = current;
   photosMove(leaving, previous, false);
   panel({ opacity: 1, transform: center }, { opacity: 0, transform: center + ' ' + offset },
    190, motion === 'c' ? 155 : 85).then(() => {
     if (shown === -1 && leaving === current) {
      preview.hidden = true;
      leaving.replaceChildren();
     }
    });
   return;
  }
  if (previous < 0) {
   const offset = motion === 'b' ? spoke(index, 32) : motion === 'a' ? 'scale(.84)' : '';
   preview.hidden = false;
   current.remove();
   panel({ opacity: 0, transform: center + ' ' + offset }, { opacity: 1, transform: center }, 280);
  } else {
   outgoing = current;
   const old = outgoing;
   photosMove(old, previous, false).then(() => old.remove());
  }
  current = document.createElement('div');
  current.className = 'wheel-photos-collage';
  fillCollage(current,index);
  preview.append(current);
  photosMove(current,index,true);
  playShimmer();
 }

 function stopDemo() {
  demoTimers.forEach(clearTimeout);
  demoTimers = [];
 }

 function playDemo() {
  stopDemo();
  clearTimeout(exitTimer);
  showMotion(-1);
  demoTimers = [[415, 0], [1450, 2], [2500, -1]].map(([delay, index]) =>
   setTimeout(() => showMotion(index), delay));
 }

 if (compare) {
  display.classList.add('wheel-motion-preview');
  const controls = document.createElement('div');
  controls.className = 'wheel-motion-controls';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', '摩天轮动效方案');
  const choices = [['a', 'A 轮心展开'], ['b', 'B 沿辐条进出'], ['c', 'C 相片滑入']];
  const buttons = choices.map(([value, label]) => {
   const button = document.createElement('button');
   button.type = 'button';
   button.textContent = label;
   button.setAttribute('aria-pressed', String(motion === value));
   button.addEventListener('click', () => {
    motion = value;
    buttons.forEach((item, index) => item.setAttribute('aria-pressed', String(choices[index][0] === motion)));
    playDemo();
   });
   return button;
  });
  const replay = document.createElement('button');
  replay.type = 'button';
  replay.textContent = '播放三段';
  replay.addEventListener('click', playDemo);
  controls.append(...buttons, replay);
  display.prepend(controls);
 }

 function syncPreview() {
  const index = hovered >= 0 ? hovered : focused;
  stopDemo();
  clearTimeout(exitTimer);
  if (index < 0) exitTimer = setTimeout(() => showMotion(-1), 65);
  else showMotion(index);
 }

 const canvas = display.querySelector('canvas');
 if (particleGlow) canvas.height = 760;
 const ctx = canvas.getContext('2d');
 if (!ctx || !rows.length) return;
 ctx.scale(2, 2);

 const section = months.closest('section');
 const referrer = document.referrer && new URL(document.referrer);
 const returningFromChapter = referrer && referrer.origin === location.origin
  && referrer.pathname.startsWith('/chapters/');
 const historyNavigation = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
 const step = Math.PI * 2 / rows.length;
 const radius = particleGlow ? 148 : 135;
 const cx = 200, cy = particleGlow ? 190 : 174;
 const interactionYellow = '#ffe338';
 const rainbow = ['#ff626d', '#ffad56', '#ffe56b', '#71ef9c', '#70e2ff', '#b4adff', '#f0a6ff'];
 const glowSprites = new Map();
 if (particleGlow) {
  for (const color of ['#fff', interactionYellow]) {
   const sprite = document.createElement('canvas');
   sprite.width = sprite.height = 64;
   const paint = sprite.getContext('2d');
   const gradient = paint.createRadialGradient(32, 32, 0, 32, 32, 32);
   const tint = color === '#fff' ? '#e8f6ff' : color;
   gradient.addColorStop(0, tint + 'cc');
   gradient.addColorStop(.36, tint + '44');
   gradient.addColorStop(1, tint + '00');
   paint.fillStyle = gradient;
   paint.fillRect(0, 0, 64, 64);
   glowSprites.set(color, sprite);
  }
 }
 const dust = Array.from({length: 245}, () => ({
  angle: Math.random() * Math.PI * 2,
  offset: (Math.random() - .5) * 43,
  size: .35 + Math.random() * 1.1
 }));
 const cabinDust = rows.map(() => Array.from({length: particleGlow ? 38 : 24}, () => ({
  angle: Math.random() * Math.PI * 2,
  distance: 13 + Math.random() * 15,
  size: .55 + Math.random() * .85
 })));
 let angle = 0, selected = particleGlow ? -1 : 0, target = null, burstAt = -2000;
 let visible = false, frame = 0, previous = 0;
 let entranceStart;
 let entrancePhotoLayer;
 let entrancePhotoAnchors = [];
 const cabinEntranceDelay = 300;
 const originalCabinStagger = 155;
 const cabinEntranceStagger = centerEntrance ? 180 : originalCabinStagger;

 if (particleGlow && (previewEntrance || (!returningFromChapter && !historyNavigation)) && !reduced.matches) {
  const heading = section.querySelector('.section-head');
  const centerOffset = () => {
   const bounds = section.getBoundingClientRect();
   const wheel = display.getBoundingClientRect();
   return bounds.left + bounds.width / 2 - wheel.left - wheel.width / 2;
  };
  const hidden = [heading, ...rows, display];
  let centerCard;
  hidden.forEach(element => { element.style.opacity = '0'; });
  if (previewEntrance || centerEntrance) {
   entrancePhotoLayer = document.createElement('div');
   entrancePhotoLayer.className = 'wheel-entrance-photos';
   entrancePhotoLayer.setAttribute('aria-hidden', 'true');
   if (centerEntrance) {
    centerCard = document.createElement('div');
    centerCard.className = 'wheel-entrance-center-card';
    centerCard.append(preview.querySelector('svg').cloneNode(true));
    entrancePhotoLayer.append(centerCard);
   }
   rows.forEach((_, index) => {
    const photos = document.createElement('div');
    photos.className = 'wheel-photos-collage';
    fillCollage(photos, index);
    if (centerCard) {
     centerCard.append(photos);
     return;
    }
    const anchor = document.createElement('div');
    anchor.className = 'wheel-entrance-photo-anchor';
    const card = document.createElement('div');
    card.className = 'wheel-entrance-photo';
    card.append(photos);
    anchor.append(card);
    entrancePhotoAnchors.push(anchor);
    entrancePhotoLayer.append(anchor);
   });
  }
  function playEntrance() {
   const offset = centerOffset();
   const center = `translateX(${offset}px)`;
   const easing = 'cubic-bezier(.35, .05, .2, 1)';
   const originalWheelDuration = 2650;
   const extraHold = (rows.length - 1) * (cabinEntranceStagger - originalCabinStagger);
   const wheelDuration = originalWheelDuration + extraHold;
   const moveStart = originalWheelDuration * .69 + extraHold;
   entranceStart = performance.now();
   display.style.removeProperty('opacity');
   const wheelEntrance = display.animate([
    { opacity: 0, transform: center },
    { opacity: 1, transform: center, offset: originalWheelDuration * .12 / wheelDuration },
    { opacity: 1, transform: center, offset: moveStart / wheelDuration, easing },
    { opacity: 1, transform: 'translateX(0)' }
   ], { duration: wheelDuration });
   if (entrancePhotoLayer && !reduced.matches) {
    display.querySelector('.months-wheel-frame').append(entrancePhotoLayer);
    const cardEasing = getComputedStyle(display).getPropertyValue('--ease-out').trim() || 'ease-out';
    if (centerCard) {
     const duration = moveStart - cabinEntranceDelay;
     const fade = 180 / duration;
     centerCard.animate([
      { opacity: 0, easing: cardEasing }, { opacity: 1, offset: fade },
      { opacity: 1, offset: 1 - fade, easing: cardEasing }, { opacity: 0 }
     ], { duration, delay: cabinEntranceDelay, fill: 'both' });
     [...centerCard.querySelectorAll('.wheel-photos-collage')].forEach((photos, index) => {
      const last = index === rows.length - 1;
      const crossfade = 70;
      const photoDuration = last ? crossfade : cabinEntranceStagger + crossfade;
      const frames = [{ opacity: 0, easing: cardEasing }, { opacity: 1, offset: crossfade / photoDuration }];
      if (!last) frames.push({ opacity: 1, offset: cabinEntranceStagger / photoDuration }, { opacity: 0 });
      photos.animate(frames, {
       duration: photoDuration, delay: cabinEntranceDelay + index * cabinEntranceStagger, fill: 'both'
      });
     });
    }
    entrancePhotoAnchors.forEach((anchor, index) => {
     const delay = cabinEntranceDelay + index * cabinEntranceStagger;
     const duration = 2470 - delay;
     const fadeDuration = 250;
     anchor.firstElementChild.animate([
      { opacity: 0, transform: 'translate(-50%, -50%) scale(.93)', easing: cardEasing },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(1)', offset: fadeDuration / duration },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(1)', offset: 1 - fadeDuration / duration, easing: cardEasing },
      { opacity: 0, transform: 'translate(-50%, -50%) scale(.93)' }
     ], { duration, delay, fill: 'both' });
    });
    wheelEntrance.finished.then(() => entrancePhotoLayer.remove()).catch(() => {});
   }
   [heading, ...rows].forEach((element, index) => {
    element.style.removeProperty('opacity');
    element.animate([
     { opacity: 0, clipPath: 'inset(100% 0 0)', transform: 'translateY(18px)' },
     { opacity: 1, clipPath: 'inset(0)', transform: 'translateY(0)' }
    ], { duration: 720, delay: wheelDuration + 70 + index * 115, easing, fill: 'backwards' });
   });
   restart();
  }
  const observer = new IntersectionObserver(([entry]) => {
   if (entry.intersectionRatio < .65) return;
   observer.disconnect();
   playEntrance();
  }, { threshold: .65 });
  observer.observe(display);
  section.addEventListener('focusin', () => {
   observer.disconnect();
   hidden.forEach(element => {
    element.style.removeProperty('opacity');
    element.getAnimations().forEach(animation => animation.finish());
   });
   entranceStart = undefined;
   entrancePhotoLayer?.remove();
   restart();
  }, { once: true });
 }

 function circle(x, y, r, opacity, stroke = false) {
  ctx.globalAlpha = opacity;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (stroke) ctx.stroke(); else ctx.fill();
 }

 function glow(x, y, spread, color, opacity) {
  ctx.globalAlpha = opacity;
  ctx.drawImage(glowSprites.get(color), x - spread, y - spread, spread * 2, spread * 2);
 }

 function draw(now) {
  frame = 0;
  const delta = Math.min(now - (previous || now), 40);
  previous = now;
  if (!reduced.matches) {
   if (target === null) angle += delta * .00012;
   else angle += (target - angle) * (1 - Math.exp(-delta / 400));
  }
  ctx.clearRect(0, 0, canvas.width / 2, canvas.height / 2);
  ctx.fillStyle = ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.2;
  circle(cx, cy, radius, .78, true);
  if (variant === 'c') circle(cx, cy, radius - 14, .34, true);
  ctx.globalAlpha = .38;
  ctx.beginPath();
  ctx.moveTo(141, 330);
  ctx.lineTo(cx, cy);
  ctx.lineTo(259, 330);
  ctx.stroke();

  const accent = particleGlow ? interactionYellow : rainbow[selected];
  if (selected >= 0) {
   const selectedAngle = selected * step + angle - Math.PI / 2;
   ctx.strokeStyle = accent;
   ctx.globalAlpha = .95;
   ctx.lineWidth = 2.8;
   ctx.beginPath();
   ctx.arc(cx, cy, radius, selectedAngle - step / 2, selectedAngle + step / 2);
   ctx.stroke();
   ctx.lineWidth = 1.2;
   ctx.strokeStyle = '#fff';
  }

  const progress = reduced.matches ? 1 : Math.min(1, (now - burstAt) / 1450);
  const pulse = Math.sin(Math.PI * progress);
  {
   for (const point of dust) {
    const theta = point.angle + angle;
    const nearby = selected < 0 ? 0 : Math.max(0, Math.cos(point.angle - selected * step + Math.PI / 2)) ** 12;
    const highlighted = nearby > .34;
    const burst = variant === 'd' ? pulse * nearby : 0;
    const distance = radius + point.offset + burst * 18;
    ctx.fillStyle = highlighted ? accent : '#fff';
    circle(cx + Math.cos(theta) * distance, cy + Math.sin(theta) * distance, point.size, highlighted ? .7 + burst * .3 : .32);
   }
  }

  const entranceElapsed = now - entranceStart;
  rows.forEach((_, index) => {
   const theta = index * step + angle - Math.PI / 2;
   const x = cx + Math.cos(theta) * radius;
   const y = cy + Math.sin(theta) * radius;
   if (!centerEntrance && entrancePhotoLayer?.isConnected) {
    const anchorX = x / (canvas.width / 2) * 100;
    const anchorY = y / (canvas.height / 2) * 100;
    entrancePhotoAnchors[index].style.transform = `translate(${anchorX}%, ${anchorY}%)`;
   }
   const active = index === selected;
   const nodeProgress = entranceStart === undefined || reduced.matches || active
    ? 1
    : Math.max(0, Math.min(1, (entranceElapsed - cabinEntranceDelay
     - index * cabinEntranceStagger) / 490));
   const nodeOpacity = 1 - (1 - nodeProgress) ** 2;
   const color = active ? accent : '#fff';
   ctx.fillStyle = ctx.strokeStyle = color;
   if (particleGlow) glow(x, y, active ? 19 : 14, color, (active ? .85 : .6) * nodeOpacity);
    for (const point of cabinDust[index]) {
     const direction = point.angle + theta;
     const distance = point.distance + (active && variant === 'd' ? pulse * 18 : 0);
     const dustY = variant === 'c' ? y + 9 : y;
     const dustX = x + Math.cos(direction) * distance;
     const dustPositionY = dustY + Math.sin(direction) * distance;
     if (particleGlow) glow(dustX, dustPositionY, point.size * 2.8, color, (active ? .62 : .38) * nodeOpacity);
     circle(dustX, dustPositionY, point.size, (active ? .9 : .53) * nodeOpacity);
    }
   ctx.globalAlpha = active ? .66 : .24;
   ctx.beginPath();
   ctx.moveTo(cx, cy);
   ctx.lineTo(x, y);
   ctx.stroke();
   if (variant === 'c') {
    ctx.globalAlpha = index === selected ? 1 : .7;
    ctx.beginPath();
    ctx.roundRect(x - 11, y + 2, 22, 15, 4);
    ctx.fillStyle = active ? accent : '#315be8';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = active ? '#17345c' : '#fff';
    ctx.fillRect(x - 5, y + 8, 10, 1);
   } else {
    circle(x, y, 10, (active ? .22 : .09) * nodeOpacity);
    circle(x, y, 4, (active ? 1 : .6) * nodeOpacity);
   }
  });
  ctx.fillStyle = '#fff';
  circle(cx, cy, 3, .9);
  if (visible && !document.hidden && !reduced.matches) frame = requestAnimationFrame(draw);
 }

 function restart() {
  cancelAnimationFrame(frame);
  previous = 0;
  draw(performance.now());
 }

 rows.forEach((row, index) => {
  function activate() {
   selected = index;
   burstAt = performance.now();
   if (variant === 'c') {
    const desired = -index * step;
    target = desired + Math.round((angle - desired) / (Math.PI * 2)) * Math.PI * 2;
    if (reduced.matches) angle = target;
   }
   if (!frame) restart();
  }
  row.addEventListener('pointerenter', event => {
   if (event.pointerType !== 'mouse') return;
   hovered = index;
   syncPreview();
   activate();
  });
  row.addEventListener('pointerleave', () => {
   if (hovered !== index) return;
   hovered = -1;
   syncPreview();
  });
  row.addEventListener('focus', () => {
   if (row.matches(':focus-visible')) focused = index;
   syncPreview();
   activate();
  });
  row.addEventListener('blur', () => {
   if (focused !== index) return;
   focused = -1;
   syncPreview();
  });
  row.addEventListener('click', activate);
 });
 new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  restart();
 }).observe(display);
 reduced.addEventListener('change', () => {
  if (reduced.matches) {
   shimmerAnimation?.cancel();
   entrancePhotoLayer?.remove();
  }
  restart();
 });
 document.addEventListener('visibilitychange', restart);
 restart();
})();
