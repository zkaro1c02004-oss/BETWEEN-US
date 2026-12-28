(() => {
 const canvas = document.createElement('canvas');
 const context = canvas.getContext('2d', { alpha: false });
 if (!context) return;
 canvas.className = 'chapter-silk';
 canvas.setAttribute('aria-hidden', 'true');
 document.body.prepend(canvas);
 document.documentElement.dataset.chapterMaterial = 'silk';

 const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
 const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
 const step = 1000 / 60;
 const frameInterval = 1000 / 30;
 const pointer = { x: .75, y: .4, targetX: .75, targetY: .4, pressure: 0, targetPressure: 0 };
 let rest;
 let height;
 let velocity;
 let horizontalBrush;
 let verticalBrush;
 let pixels;
 let columns;
 let rows;
 let frame = 0;
 let previous = 0;
 let lastPaint = 0;
 let accumulator = 0;

 function resize() {
  const resolution = Math.min(.55, 220 / innerWidth, 160 / innerHeight);
  columns = Math.max(3, Math.round(innerWidth * resolution));
  rows = Math.max(3, Math.round(innerHeight * resolution));
  canvas.width = columns;
  canvas.height = rows;
  rest = new Float32Array(columns * rows);
  height = new Float32Array(rest.length);
  velocity = new Float32Array(rest.length);
  horizontalBrush = new Float32Array(columns);
  verticalBrush = new Float32Array(rows);
  pixels = context.createImageData(columns, rows);

  for (let row = 0; row < rows; row++) {
   const y = row / (rows - 1);
   for (let col = 0; col < columns; col++) {
    const x = col / (columns - 1);
    const drape = x + .31 * y + .09 * Math.sin(y * 3.8);
    const shallow = (drape - .42) / .11;
    const shoulder = (drape - .79 - .08 * y) / .12;
    const hem = (drape - 1.24 + .08 * y) / .15;
    const pull = .63 + .37 * y;
    rest[row * columns + col] = pull * (
     3.4 * Math.exp(-shallow * shallow) +
     9.3 * Math.exp(-shoulder * shoulder) +
     12 * Math.exp(-hem * hem)
    );
   }
  }
  paint();
 }

 function simulate() {
  const { targetX, targetY, targetPressure } = pointer;
  pointer.x += (targetX - pointer.x) * .19;
  pointer.y += (targetY - pointer.y) * .19;
  pointer.pressure += (targetPressure - pointer.pressure) * .10;
  const aspect = innerWidth / innerHeight;
  for (let col = 0; col < columns; col++) {
   const dx = (col / (columns - 1) - pointer.x) * aspect / .145;
   horizontalBrush[col] = Math.exp(-dx * dx);
  }
  for (let row = 0; row < rows; row++) {
   const dy = (row / (rows - 1) - pointer.y) / .145;
   verticalBrush[row] = Math.exp(-dy * dy);
  }

  let movement = 0;
  for (let row = 1; row < rows - 1; row++) {
   for (let col = 1; col < columns - 1; col++) {
    const index = row * columns + col;
    const offset = height[index];
    const tension = height[index - 1] + height[index + 1] +
     height[index - columns] + height[index + columns] - 4 * offset;
    const pressure = horizontalBrush[col] * verticalBrush[row] * pointer.pressure;
    velocity[index] = (velocity[index] + .16 * tension - .013 * offset - .085 * pressure) * .953;
    movement = Math.max(movement, Math.abs(velocity[index]));
   }
  }
  for (let index = 0; index < height.length; index++) height[index] += velocity[index];
  return movement;
 }

 function paint() {
  const { data } = pixels;
  const slopeX = (columns - 1) / 135;
  const slopeY = (rows - 1) / 98;
  for (let row = 0; row < rows; row++) {
   const above = Math.max(0, row - 1) * columns;
   const below = Math.min(rows - 1, row + 1) * columns;
   for (let col = 0; col < columns; col++) {
    const index = row * columns + col;
    const left = col ? index - 1 : index;
    const right = col < columns - 1 ? index + 1 : index;
    const gx = (rest[right] - rest[left] + height[right] - height[left]) * slopeX;
    const gy = (rest[below + col] - rest[above + col] + height[below + col] - height[above + col]) * slopeY;
    const slope = gx * .82 + gy * .57;
    const cross = gx * .57 - gy * .82;
    const aligned = slope - .32;
    const gloss = Math.max(0, 1 - aligned * aligned * 2.45 - cross * cross * .34);
    const sheen = gloss ** 7 * 11.5;
    const shadow = Math.min(33, Math.max(0, -slope) * 31 + Math.abs(cross) * 5 + rest[index] * .84);
    const detail = sheen - shadow - 3.2 + ((index * 13) % 17) / 17 - .5;
    const pixel = index * 4;
    data[pixel] = 247 + detail * 1.14;
    data[pixel + 1] = 248 + detail;
    data[pixel + 2] = 252 + detail * .76;
    data[pixel + 3] = 255;
   }
  }
  context.putImageData(pixels, 0, 0);
 }

 function tick(now) {
  frame = 0;
  accumulator += Math.min(now - previous, step * 3);
  previous = now;
  let movement = 0;
  while (accumulator >= step) {
   movement = Math.max(movement, simulate());
   accumulator -= step;
  }
  if (now - lastPaint >= frameInterval) {
   paint();
   lastPaint = now - ((now - lastPaint) % frameInterval);
  }
  const settling = Math.abs(pointer.pressure - pointer.targetPressure) > .002;
  if (movement > .002 || settling || pointer.targetPressure || accumulator > step * .5) {
   frame = requestAnimationFrame(tick);
  } else {
   height.fill(0);
   velocity.fill(0);
   paint();
  }
 }

 function wake() {
  if (frame || reducedMotion.matches || document.hidden) return;
  accumulator = step;
  previous = performance.now();
  lastPaint = previous - frameInterval;
  frame = requestAnimationFrame(tick);
 }

 function release() {
  pointer.targetPressure = 0;
  wake();
 }

 window.addEventListener('pointermove', event => {
  if (!finePointer.matches || reducedMotion.matches || event.pointerType === 'touch') return;
  pointer.targetX = event.clientX / innerWidth;
  pointer.targetY = event.clientY / innerHeight;
  if (!frame) {
   pointer.x = pointer.targetX;
   pointer.y = pointer.targetY;
  }
  pointer.targetPressure = 1;
  wake();
 }, { passive: true });
 document.documentElement.addEventListener('pointerleave', release, { passive: true });
 window.addEventListener('blur', release);
 window.addEventListener('resize', resize, { passive: true });
 document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
   cancelAnimationFrame(frame);
   frame = 0;
   pointer.targetPressure = 0;
  } else wake();
 });
 reducedMotion.addEventListener('change', () => {
  if (!reducedMotion.matches) return;
  cancelAnimationFrame(frame);
  frame = 0;
  pointer.pressure = pointer.targetPressure = 0;
  height.fill(0);
  velocity.fill(0);
  paint();
 });
 resize();
})();
