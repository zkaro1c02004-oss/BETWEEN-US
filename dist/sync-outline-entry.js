(() => {
 const section = document.querySelector('#match');
 const title = section.querySelector('.sync-title-word');
 const fill = title.querySelector('.outline-entry-fill');
 const subtitle = section.querySelector('#sync-title small');
 const intro = section.querySelector('.sync-intro');
 const journey = section.querySelector('.sync-journey');
 const stage = journey.querySelector('.sync-stage');
 const [green, yellow] = stage.querySelectorAll('.sync-pair > span');
 const verses = stage.querySelector('.sync-verses');
 const picker = document.querySelector('.outline-entry-toolbar');
 const reduce = matchMedia('(prefers-reduced-motion: reduce)');
 const modes = ['center', 'opposed', 'fork'];
 const selected = new URLSearchParams(location.search).get('entry');
 const clamp = value => Math.min(1, Math.max(0, value));
 const phase = (value, start, end) => {
  const p = clamp((value - start) / (end - start));
  return p * p * (3 - 2 * p);
 };
 let mode = picker && modes.includes(selected) ? selected : modes[0];
 let frame = 0;
 let replay = 0;
 let visible = false;

 function pose(element, amount, distance) {
  element.style.opacity = amount === 1 ? '' : amount;
  element.style.translate = amount === 1 ? '' : `0 ${(1 - amount) * distance}px`;
 }

 function render() {
  frame = 0;
  const viewport = innerHeight;
  const entry = reduce.matches ? 1 : clamp((viewport * .80 - section.getBoundingClientRect().top) / (viewport * .76));
  const opening = reduce.matches ? 1 : clamp((viewport * .63 - stage.getBoundingClientRect().top) / (viewport * .53));
  const outlineStart = .08;
  const outline = phase(entry, outlineStart, .27);
  const fillStart = { center: .49, opposed: .37, fork: .43 }[mode];
  const amount = phase(entry, fillStart, mode === 'fork' ? .83 : .94);
  title.classList.toggle('is-outline-drawing', !reduce.matches && entry >= outlineStart && amount < 1);
  const remainder = (1 - amount) * 100;
  title.style.setProperty('--outline-opacity', (outline * (1 - amount)).toFixed(3));
  title.style.opacity = outline === 1 ? '' : outline;
  fill.style.clipPath = amount === 1 ? '' : mode === 'opposed'
   ? `inset(-10% ${remainder}% -10% -5%)`
   : mode === 'fork'
    ? `inset(-10% ${remainder / 2}% -10% ${remainder / 2}%)`
    : `inset(${remainder}% -5% -10%)`;
  fill.style.opacity = amount === 0 ? '0' : '';
  pose(subtitle, phase(entry, .52, .94), 8);
  pose(intro, phase(entry, mode === 'fork' ? .64 : .51, 1), 12);
  pose(green, phase(opening, .13, .63), 6);
  pose(yellow, phase(opening, mode === 'opposed' ? .29 : .13, .78), 6);
  pose(verses, phase(opening, .46, .96), 6);
  section.dataset.silkEntrance = mode;
  section.dataset.silkOpening = opening.toFixed(3);
  section.dispatchEvent(new Event('palettechange'));
 }

 function schedule() { if (visible && !frame) frame = requestAnimationFrame(render); }
 new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  if (visible) schedule();
 }).observe(section);
 addEventListener('scroll', schedule, { passive: true });
 addEventListener('resize', schedule);
 addEventListener('pageshow', render);
 reduce.addEventListener('change', render);
 render();
 if (!picker) return;

 function stopReplay() { cancelAnimationFrame(replay); }
 addEventListener('wheel', stopReplay, { passive: true });
 addEventListener('touchstart', stopReplay, { passive: true });
 addEventListener('keydown', event => {
  if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(event.key) ||
      (event.key === ' ' && !event.target.closest('button, input'))) stopReplay();
 });

 picker.querySelector(`input[value="${mode}"]`).checked = true;
 picker.addEventListener('change', ({ target }) => {
  if (!modes.includes(target.value)) return;
  mode = target.value;
  const url = new URL(location.href);
  url.searchParams.set('entry', mode);
  history.replaceState(null, '', url);
  render();
 });
 picker.querySelector('button').addEventListener('click', () => {
  stopReplay();
  const start = scrollY + section.getBoundingClientRect().top - innerHeight * .81;
  const finish = scrollY + journey.getBoundingClientRect().top - innerHeight * .095;
  scrollTo({ top: start, behavior: 'instant' });
  title.classList.remove('is-outline-drawing');
  const origin = performance.now();
  function play(now) {
   if (reduce.matches) return;
   const t = clamp((now - origin) / 1900);
   scrollTo({ top: start + (finish - start) * phase(t, 0, 1), behavior: 'instant' });
   if (t < 1) replay = requestAnimationFrame(play);
  }
  replay = requestAnimationFrame(play);
 });
})();
