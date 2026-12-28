(() => {
 const chapters = document.querySelector('#chapters');
 const match = document.querySelector('#match');
 if (!chapters || !match) return;
 const letter = document.querySelector('#match + #letter');
 const letterSurfaces = letter ? document.querySelectorAll('#letter, #reply, #reply .pill, footer') : [];
 const ending = letter ? match.querySelector('.sync-ending') : null;
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const blue = [49, 91, 232];
 const white = [255, 255, 255];
 const black = [0, 0, 0];
 const lightInk = [245, 247, 255];
 const mix = (from, to, p) => from.map((v, i) => Math.round(v + (to[i] - v) * p)).join(' ');
 let frame = 0;
 let lastEntry = -1;
 let lastExit = -1;
 let lastEndingOpacity = 1;

 function scrollProgress(position, start, end) {
  const progress = Math.max(0, Math.min(1, (position - start) / (end - start)));
  return reduced.matches ? Number(progress >= .5) : Math.round(progress * 1000) / 1000;
 }

 function update() {
  frame = 0;
  const height = innerHeight;
  const entry = scrollProgress(match.getBoundingClientRect().top, height, 0);
  const exit = letter ? scrollProgress(letter.getBoundingClientRect().top, height, height * .15) : 0;
  const endingOpacity = reduced.matches ? 1 : 1 - scrollProgress(exit, .45, .8);
  if (ending && endingOpacity !== lastEndingOpacity) {
   ending.style.opacity = endingOpacity;
   lastEndingOpacity = endingOpacity;
  }
  if (entry === lastEntry && exit === lastExit) return;
  if (entry !== lastEntry) {
   chapters.style.setProperty('--section-background', `rgb(${mix(blue, black, entry)})`);
   chapters.style.setProperty('--section-ink', `rgb(${mix(white, lightInk, entry)})`);
  }
  if (exit !== lastExit) {
   const letterColor = `rgb(${mix(black, blue, exit)})`;
   for (const surface of letterSurfaces) surface.style.backgroundColor = letterColor;
  }
  const darkness = entry * (1 - exit);
  match.style.setProperty('--section-background', `rgb(${mix(blue, black, darkness)})`);
  match.style.setProperty('--section-ink', `rgb(${mix(white, lightInk, darkness)})`);
  lastEntry = entry;
  lastExit = exit;
  match.dispatchEvent(new Event('palettechange'));
 }
 function schedule() { if (!frame) frame = requestAnimationFrame(update); }
 addEventListener('scroll', schedule, { passive: true });
 addEventListener('resize', schedule);
 addEventListener('pageshow', schedule);
 reduced.addEventListener('change', schedule);
 const resizeObserver = new ResizeObserver(schedule);
 resizeObserver.observe(chapters);
 if (letter) resizeObserver.observe(match);
 update();
})();
