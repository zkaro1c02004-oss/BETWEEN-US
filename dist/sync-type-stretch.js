(() => {
 const section = document.querySelector('#match');
 const reduce = matchMedia('(prefers-reduced-motion: reduce)');
 const stage = section.querySelector('.sync-stage');
 const tones = ['halo', 'tint', 'echo'];
 const targets = [];
 let running = [];

 function addLines(element, anchor, tint) {
  if (!element) return;
  let line;
  for (const node of [...element.childNodes]) {
   if (node.nodeName === 'BR') {
    line = undefined;
    continue;
   }
   if (!line) {
    line = document.createElement('span');
    line.className = 'sync-type-line';
    element.insertBefore(line, node);
    targets.push({ element: line, anchor, tint });
   }
   line.append(node);
  }
 }
 const mint = '#b3f7ca';
 const gold = '#fff0b5';
 targets.push(
  { element: section.querySelector('.sync-title-word'), anchor: 'left', tint: mint },
  { element: section.querySelector('#sync-title small'), anchor: 'left', tint: mint },
 );
 addLines(section.querySelector('.sync-intro p'), 'right', gold);
 const [greenLabel, yellowLabel] = stage.querySelectorAll('.sync-pair > span');
 targets.push(
  { element: greenLabel, anchor: 'left', tint: mint, label: true },
  { element: yellowLabel, anchor: 'right', tint: gold, label: true },
 );
 for (const verse of stage.querySelectorAll('.sync-verses p')) addLines(verse, 'left', mint);
 addLines(section.querySelector('.sync-ending'), 'right', gold);

 function cancel() {
  running.forEach(animation => animation.cancel());
  running = [];
 }

 section.addEventListener('sync-finale', () => {
  if (reduce.matches) return;
  cancel();
  const tone = section.dataset.typeLight;
  const ease = 'cubic-bezier(.23,1,.32,1)';
  const stretch = `scaleX(${innerWidth < 700 ? 1.044 : 1.09})`;
  const baseColors = tones.includes(tone) ? targets.map(({ element }) => getComputedStyle(element).color) : [];
  running = targets.map(({ element, anchor, tint, label }, index) => {
   const transformOrigin = `${anchor} center`;
   const initial = { transform: 'scaleX(1)', transformOrigin, offset: 0, easing: ease };
   const peak = { transform: stretch, transformOrigin, offset: .36, easing: ease };
   if (tone === 'halo') {
    initial.textShadow = '0 0 8px transparent';
    peak.textShadow = `0 0 8px color-mix(in srgb, ${baseColors[index]} 56%, transparent)`;
   } else if (tone === 'tint' || tone === 'echo') {
    initial.color = baseColors[index];
    const accent = tone === 'echo' || label ? tint : '#e7f2bb';
    peak.color = `color-mix(in srgb, ${accent} ${tone === 'echo' ? 64 : 50}%, ${initial.color})`;
    if (tone === 'echo') {
     initial.textShadow = '0 0 7px transparent';
     peak.textShadow = `0 0 7px ${accent}46`;
    }
   }
   return element.animate([initial, peak, { ...initial, offset: 1 }], { duration: 960 });
  });
 });
 reduce.addEventListener('change', () => { if (reduce.matches) cancel(); });

 const picker = document.querySelector('.type-finale-toolbar');
 if (!picker) return;
 const requested = new URLSearchParams(location.search).get('light');
 const selected = tones.includes(requested) ? requested : 'halo';
 section.dataset.typeLight = selected;
 picker.querySelector(`input[value="${selected}"]`).checked = true;
 picker.addEventListener('change', ({ target }) => {
  if (!tones.includes(target.value)) return;
  section.dataset.typeLight = target.value;
  const url = new URL(location.href);
  url.searchParams.set('light', target.value);
  history.replaceState(null, '', url);
 });
 const journey = section.querySelector('.sync-journey');
 const hold = journey.querySelector('.sync-settle');
 let replayFrame = 0;
 picker.querySelector('button').addEventListener('click', () => {
  const start = scrollY + journey.getBoundingClientRect().top - parseFloat(getComputedStyle(stage).top);
  const travel = journey.offsetHeight - stage.offsetHeight - hold.offsetHeight;
  const play = () => {
   if (!reduce.matches) scrollTo({ top: start + travel * .99, behavior: 'smooth' });
  };
  cancelAnimationFrame(replayFrame);
  cancel();
  if (scrollY < start + travel * .77) {
   play();
  } else {
   scrollTo({ top: start + travel * .65, behavior: 'instant' });
   replayFrame = requestAnimationFrame(() => { replayFrame = requestAnimationFrame(play); });
  }
 });
})();
