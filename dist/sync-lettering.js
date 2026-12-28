(() => {
 const section = document.querySelector('#match[data-silk-message]');
 if (!section) return;
 const canvas = section.querySelector('.sync-canvas');
 const context = canvas.getContext('2d');
 const mask = document.createElement('canvas');
 const ink = mask.getContext('2d');
 const message = 'LOVE U FOREVER';
 const family = '700 38px "NeuroX Bold Rounded"';
 const letterStretch = 1.25;
 let lettering;

 function letterMetrics(width, height) {
  const size = Math.round(Math.min(40, width * .072, height * .12));
  if (lettering?.size === size) return lettering;
  const font = `700 ${size}px "NeuroX Bold Rounded", Rany, sans-serif`;
  ink.font = font;
  const spacing = size * .135;
  let advance = 0;
  const letters = [...message].map(letter => {
   const width = ink.measureText(letter).width * letterStretch;
   const offset = advance + width / 2;
   advance += width + spacing;
   return { letter, offset };
  });
  lettering = { size, font, letters, halfway: (advance - spacing) / 2 };
  return lettering;
 }

 section.addEventListener('sync-silk-frame', ({ detail }) => {
  const { width, height, density, blend, clock, centerAt, pulse, staticMotion } = detail;
  const mode = section.dataset.silkMessage;
  const reveal = Math.min(1, (blend - .92) / .08);
  const fade = reveal * reveal * (3 - 2 * reveal);
  const breath = staticMotion ? .55 : .5 + .5 * Math.cos(clock * .74);
  if (mask.width !== canvas.width || mask.height !== canvas.height) {
   mask.width = canvas.width;
   mask.height = canvas.height;
  }
  const { size, font, letters, halfway } = letterMetrics(width, height);
  ink.setTransform(1, 0, 0, 1, 0, 0);
  ink.clearRect(0, 0, mask.width, mask.height);
  ink.setTransform(density, 0, 0, density, 0, 0);
  ink.font = font;
  ink.textAlign = 'center';
  ink.textBaseline = 'middle';
  ink.fillStyle = '#f5ffcf';
  ink.strokeStyle = '#f5ffcf';
  ink.lineWidth = Math.max(.65, size * .025);

  for (const { letter, offset } of letters) {
   if (letter === ' ') continue;
   const u = .5 + (offset - halfway) / (width * .96);
   const center = centerAt(u);
   const before = centerAt(u - .012);
   const after = centerAt(u + .012);
   const angle = Math.atan2(after.y - before.y, after.x - before.x);
   ink.save();
   ink.translate(center.x, center.y);
   ink.rotate(angle);
   ink.scale(letterStretch, 1);
   if (mode === 'trace') ink.strokeText(letter, 0, 0);
   else ink.fillText(letter, 0, 0);
   ink.restore();
  }

  if (mode === 'woven') {
   // Reuse the actual silk pixels as the ink inside each letter.
   ink.setTransform(1, 0, 0, 1, 0, 0);
   ink.globalCompositeOperation = 'source-in';
   ink.drawImage(canvas, 0, 0);
   ink.globalCompositeOperation = 'source-over';
  }
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalCompositeOperation = mode === 'shadow' ? 'destination-out' : 'lighter';
  if (mode === 'woven') context.globalAlpha = fade * (.32 + breath * .48 + pulse * .23);
  else if (mode === 'shadow') context.globalAlpha = fade * (.31 + breath * .29);
  else context.globalAlpha = fade * (.035 + breath ** 2 * .17 + pulse * .26);
  context.drawImage(mask, 0, 0);
  context.restore();
 });

 document.fonts.load(family, message).then(() => {
  lettering = undefined;
  section.dispatchEvent(new Event('palettechange'));
 }).catch(() => {});
})();
