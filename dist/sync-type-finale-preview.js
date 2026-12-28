(() => {
 const section = document.querySelector('#match');
 const picker = document.querySelector('.type-finale-toolbar');
 const journey = section.querySelector('.sync-journey');
 const stage = journey.querySelector('.sync-stage');
 const settle = journey.querySelector('.sync-settle');
 const reduce = matchMedia('(prefers-reduced-motion: reduce)');
 const modes = ['width', 'lines', 'outward'];
 const requested = new URLSearchParams(location.search).get('text');
 const targets = [];
 let mode = modes.includes(requested) ? requested : modes[0];
 let animations = [];
 let replayFrame = 0;

 function wrapLines(element, anchor = 'left') {
  let line;
  let step = 0;
  for (const node of [...element.childNodes]) {
   if (node.nodeName === 'BR') {
    line = undefined;
    continue;
   }
   if (!line) {
    line = document.createElement('span');
    line.className = 'type-finale-wording';
    element.insertBefore(line, node);
    targets.push({ element: line, anchor, step: step++ });
   }
   line.append(node);
  }
 }

 targets.push({ element: section.querySelector('.sync-title-word'), anchor: 'left', step: 0 });
 targets.push({ element: section.querySelector('#sync-title small'), anchor: 'left', step: 1 });
 wrapLines(section.querySelector('.sync-intro p'), 'right');
 const [green, yellow] = stage.querySelectorAll('.sync-pair > span');
 wrapLines(green);
 wrapLines(yellow, 'right');
 for (const verse of stage.querySelectorAll('.sync-verses p')) wrapLines(verse);
 wrapLines(section.querySelector('.sync-ending'), 'right');

 function cancel() {
  animations.forEach(animation => animation.cancel());
  animations = [];
 }

 function stretch() {
  if (reduce.matches) return;
  cancel();
  const narrow = innerWidth < 700;
  const ease = 'cubic-bezier(.23,1,.32,1)';
  const selected = mode;
  animations = targets.map(({ element, anchor, step }) => {
   const origin = `${anchor} center`;
   const direction = anchor === 'left' ? -1 : 1;
   let peak;
   let delay = 0;
   let duration = 960;
   if (selected === 'width') {
    peak = `scaleX(${narrow ? 1.044 : 1.09})`;
   } else if (selected === 'lines') {
    peak = 'translateY(-7px) scaleY(1.17)';
    delay = step * 72;
    duration = 900;
   } else {
    peak = `translateX(${direction * (narrow ? 8 : 17)}px) scaleX(1.038)`;
    delay = anchor === 'right' ? 86 : 0;
   }
   return element.animate([
    { transform: 'none', transformOrigin: origin, offset: 0, easing: ease },
    { transform: peak, transformOrigin: selected === 'outward' ? 'center' : origin, offset: .36, easing: ease },
    { transform: 'none', transformOrigin: origin, offset: 1 },
   ], { duration, delay });
  });
 }

 section.addEventListener('sync-finale', stretch);
 reduce.addEventListener('change', () => {
  if (reduce.matches) {
   cancel();
   cancelAnimationFrame(replayFrame);
  }
 });
 picker.querySelector(`input[value="${mode}"]`).checked = true;
 picker.addEventListener('change', ({ target }) => {
  if (!modes.includes(target.value)) return;
  mode = target.value;
  const url = new URL(location.href);
  url.searchParams.set('text', mode);
  history.replaceState(null, '', url);
 });
 picker.querySelector('button').addEventListener('click', () => {
  const stickyTop = Number.parseFloat(getComputedStyle(stage).top);
  const top = scrollY + journey.getBoundingClientRect().top - stickyTop;
  const travel = journey.offsetHeight - stage.offsetHeight - settle.offsetHeight;
  cancelAnimationFrame(replayFrame);
  cancel();
  const play = () => scrollTo({ top: top + travel * .99, behavior: 'smooth' });
  if (scrollY >= top + travel * .77) {
   scrollTo({ top: top + travel * .65, behavior: 'instant' });
   replayFrame = requestAnimationFrame(() => { replayFrame = requestAnimationFrame(play); });
  } else {
   play();
  }
 });
})();
