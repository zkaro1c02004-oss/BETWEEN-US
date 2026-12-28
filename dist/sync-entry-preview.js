(() => {
 const section = document.querySelector('#match');
 const title = section.querySelector('.sync-title-word');
 const subtitle = section.querySelector('#sync-title small');
 const intro = section.querySelector('.sync-intro');
 const stage = section.querySelector('.sync-stage');
 const [green, yellow] = stage.querySelectorAll('.sync-pair > span');
 const canvas = stage.querySelector('.sync-canvas');
 const light = section.querySelector('.entry-light');
 const rail = section.querySelector('.entry-rail');
 const picker = document.querySelector('.entry-picker');
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const modes = ['mask', 'split', 'spotlight'];
 const clamp = value => Math.min(1, Math.max(0, value));
 const ease = value => 1 - (1 - value) ** 3;
 const phase = (value, start, end) => ease(clamp((value - start) / (end - start)));
 let mode = new URLSearchParams(location.search).get('entry');
 let frame = 0;
 let replayFrame = 0;
 let watching = false;
 if (!modes.includes(mode)) mode = modes[0];

 function pose(element, opacity, x = 0, y = 0) {
  element.style.opacity = opacity >= .999 ? '' : opacity;
  element.style.transform = Math.abs(x) + Math.abs(y) < .01 ? '' : `translate3d(${x}px, ${y}px, 0)`;
 }

 function render() {
  frame = 0;
  const height = innerHeight;
  const entry = reduced.matches ? 1 : clamp((height * .88 - section.getBoundingClientRect().top) / (height * .86));
  const arrival = reduced.matches ? 1 : clamp((height * .88 - stage.getBoundingClientRect().top) / (height * .46));
  const narrow = innerWidth <= 700;
  const travel = narrow ? 22 : 44;
  let t;
  let s;
  let p;
  title.style.clipPath = '';
  light.style.opacity = '';
  light.style.transform = '';
  rail.style.opacity = '';
  rail.style.transform = '';

  if (mode === 'mask') {
   t = phase(entry, .08, .82);
   s = phase(entry, .32, .86);
   p = phase(entry, .42, 1);
   if (t < 1) title.style.clipPath = `inset(-12% -8% ${105 * (1 - t) - 8}% -8%)`;
   pose(title, t, 0, (1 - t) * travel * .67);
   pose(subtitle, s, 0, (1 - s) * 10);
   pose(intro, p, 0, (1 - p) * 14);
   pose(green, phase(arrival, .02, .77), 0, (1 - arrival) * 7);
   pose(yellow, phase(arrival, .20, .91), 0, (1 - arrival) * 7);
   pose(canvas, phase(arrival, .26, 1));
  } else if (mode === 'split') {
   t = phase(entry, .07, .78);
   s = phase(entry, .28, .82);
   p = phase(entry, .16, .88);
   const rule = phase(entry, .24, .9);
   pose(title, t, -(1 - t) * travel);
   pose(subtitle, s, -(1 - s) * travel * .25);
   pose(intro, p, (1 - p) * travel * .66);
   rail.style.opacity = rule * (1 - phase(entry, .87, 1));
   rail.style.transform = `scaleX(${rule})`;
   const tags = phase(arrival, .03, .83);
   pose(green, tags, -(1 - tags) * travel * .42);
   pose(yellow, tags, (1 - tags) * travel * .42);
   pose(canvas, phase(arrival, .18, 1));
  } else {
   t = phase(entry, .24, .80);
   s = phase(entry, .42, .93);
   p = phase(entry, .51, 1);
   const lamp = phase(entry, .02, .45);
   light.style.opacity = lamp * (1 - phase(entry, .56, 1));
   light.style.transform = `scale(${.78 + lamp * .22})`;
   pose(title, t, 0, (1 - t) * 8);
   pose(subtitle, s);
   pose(intro, p);
   pose(green, phase(arrival, .16, .79));
   pose(yellow, phase(arrival, .26, .9));
   pose(canvas, phase(arrival, .10, .89), 0, (1 - arrival) * 6);
  }
  section.dataset.entryProgress = entry.toFixed(3);
 }

 function schedule() {
  if (watching && !frame) frame = requestAnimationFrame(render);
 }
 new IntersectionObserver(([entry]) => {
  watching = entry.isIntersecting;
  if (watching) schedule();
 }).observe(section);
 addEventListener('scroll', schedule, { passive: true });
 addEventListener('resize', schedule);
 addEventListener('pageshow', render);
 reduced.addEventListener('change', render);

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
  const top = scrollY + section.getBoundingClientRect().top;
  cancelAnimationFrame(replayFrame);
  window.scrollTo({ top: top - innerHeight * .92, behavior: 'instant' });
  render();
  replayFrame = requestAnimationFrame(() => {
   replayFrame = requestAnimationFrame(() => {
    window.scrollTo({ top: top - innerHeight * .02, behavior: 'smooth' });
   });
  });
 });
 render();
})();
