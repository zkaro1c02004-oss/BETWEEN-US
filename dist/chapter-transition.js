(() => {
 const motion = matchMedia('(prefers-reduced-motion: no-preference)');
 const orbitLinkSelector = '.chapter-header a, .chapter-nav .chapter-orbit-link';
 const orbitLinks = [...document.querySelectorAll(orbitLinkSelector)];
 addEventListener('pageswap', event => {
  if (!event.viewTransition) return;
  if (!motion.matches || !orbitLinks.some(link => event.activation?.entry.url === link.href)) {
   event.viewTransition.skipTransition();
  }
 });

 const directory = document.querySelector('#months');
 if (!directory) return;

 const homeTitle = document.title;
 const homeRegions = [...document.querySelectorAll('body > header, body > main, body > footer')];
 const easing = 'cubic-bezier(.23,1,.32,1)';
 let prepared;
 let active;
 let opening = false;
 let finishClosing;

 function prepare(url) {
  if (prepared?.url === url) return prepared;
  prepared?.frame.remove();
  const frame = document.createElement('iframe');
  frame.className = 'chapter-transition-frame';
  frame.title = '章节';
  frame.tabIndex = -1;
  frame.inert = true;
  const ready = new Promise(resolve => {
   const timer = setTimeout(() => resolve(null), 2400);
   frame.addEventListener('load', async () => {
    try {
     const page = frame.contentDocument;
     const heading = page?.querySelector('.chapter-heading h1');
     if (heading) await page.fonts.load(page.defaultView.getComputedStyle(heading).font);
     resolve(heading ? { page, heading } : null);
    } catch { resolve(null); }
    clearTimeout(timer);
   }, { once: true });
  });
  frame.src = url;
  document.body.append(frame);
  prepared = { frame, ready, url };
  return prepared;
 }

 for (const link of directory.querySelectorAll('.chapter-link')) {
  const warm = () => {
   if (motion.matches && !opening && !active) prepare(link.href);
  };
  link.addEventListener('pointerenter', warm);
  link.addEventListener('focus', warm);
  link.addEventListener('click', event => {
   if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
       event.shiftKey || event.altKey || !motion.matches) return;
   event.preventDefault();
   if (!opening && !active) openChapter(link.href, link.querySelector('strong'));
  });
 }

 async function openChapter(url, source) {
  opening = true;
  const stage = prepare(url);
  const content = await stage.ready;
  if (prepared !== stage) {
   opening = false;
   return;
  }
  prepared = null;
  opening = false;
  if (!content) {
   stage.frame.remove();
   location.assign(url);
   return;
  }

  const { frame } = stage;
  const { page, heading } = content;
  for (const link of page.querySelectorAll('a[href]')) link.target = '_top';
  for (const link of page.querySelectorAll(orbitLinkSelector)) {
   link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (active === stage && !stage.returning) {
     stage.returning = true;
     history.back();
    }
   });
  }

  stage.returnLink = source?.closest('.chapter-link') ??
   Array.from(directory.querySelectorAll('.chapter-link')).find(link => link.href === url);
  active = stage;
  if (source) history.pushState({ chapterView: url }, '', url);
  document.title = page.title;
  frame.title = page.title;
  frame.classList.add('chapter-transition-open');
  if (source && motion.matches) await flyTitle(source, heading, stage);
  if (active !== stage) return;

  for (const region of homeRegions) region.inert = true;
  frame.inert = false;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
 }

 async function flyTitle(source, heading, stage) {
  const { frame } = stage;
  const fromWords = measureWords(source);
  const toWords = measureWords(heading);
  if (!fromWords.length || fromWords.length !== toWords.length ||
      fromWords.some(({ text }, index) => text !== toWords[index].text)) return;

  const sourceStyle = getComputedStyle(source);
  const targetStyle = heading.ownerDocument.defaultView.getComputedStyle(heading);
  const scale = parseFloat(targetStyle.fontSize) / parseFloat(sourceStyle.fontSize);
  const startOpacity = Number(sourceStyle.opacity);
  const startSpacing = parseFloat(sourceStyle.letterSpacing) || 0;
  const endSpacing = (parseFloat(targetStyle.letterSpacing) || 0) / scale;
  const words = fromWords.map(({ text, rect }) => {
   const word = document.createElement('span');
   word.className = 'chapter-transition-flight';
   word.textContent = text;
   word.setAttribute('aria-hidden', 'true');
   Object.assign(word.style, {
    left: rect.left + 'px', top: rect.top + 'px', whiteSpace: 'nowrap',
    color: sourceStyle.color, fontFamily: sourceStyle.fontFamily,
    fontSize: sourceStyle.fontSize, fontWeight: sourceStyle.fontWeight,
    lineHeight: sourceStyle.lineHeight, letterSpacing: startSpacing + 'px',
   });
   return word;
  });
  document.body.append(...words);
  const wordOffsets = words.map(word => measureWords(word)[0].rect);
  source.classList.add('chapter-transition-hidden-title');
  source.closest('.chapter-link').querySelector('.chapter-particles')?.remove();
  const headingVisibility = heading.style.visibility;
  heading.style.visibility = 'hidden';

  const duration = 500;
  const movement = { duration, easing: 'ease-in-out', fill: 'forwards' };
  const animations = words.map((word, index) => {
   const from = fromWords[index].rect;
   const to = toWords[index].rect;
   const offsetX = wordOffsets[index].left - from.left;
   const offsetY = wordOffsets[index].top - from.top;
   word.style.left = (from.left - offsetX) + 'px';
   word.style.top = (from.top - offsetY) + 'px';
   word.style.transformOrigin = offsetX + 'px ' + offsetY + 'px';
   const slide = 'translate(' + (to.left - from.left) + 'px,' + (to.top - from.top) + 'px) scale(' + scale + ')';
   return word.animate([
    { transform: 'none', letterSpacing: startSpacing + 'px', color: sourceStyle.color, opacity: startOpacity },
    { transform: slide, letterSpacing: endSpacing + 'px', color: targetStyle.color, opacity: 1 },
   ], movement);
  });
  const reveal = frame.animate([{ opacity: 0 }, { opacity: 1 }], { duration, easing });
  stage.enterAnimations = [...animations, reveal];
  await Promise.allSettled(stage.enterAnimations.map(animation => animation.finished));
  stage.enterAnimations = null;
  words.forEach(word => word.remove());
  heading.style.visibility = headingVisibility;
  source.classList.remove('chapter-transition-hidden-title');
 }

 function measureWords(element) {
  const node = element.firstChild;
  if (node?.nodeType !== Node.TEXT_NODE) return [];
  const range = element.ownerDocument.createRange();
  return Array.from(node.data.matchAll(/\S+/g), match => {
   range.setStart(node, match.index);
   range.setEnd(node, match.index + match[0].length);
   return { text: match[0], rect: range.getBoundingClientRect() };
  });
 }

 function closeChapter(stage, animate) {
  const { frame } = stage;
  const exit = animate && !frame.inert
   ? frame.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 330, easing, fill: 'forwards' })
   : null;
  frame.inert = true;
  stage.enterAnimations?.forEach(animation => animation.cancel());

  function finish(restoreFocus = false) {
   finishClosing = null;
   exit?.cancel();
   frame.remove();
   document.title = homeTitle;
   for (const region of homeRegions) region.inert = false;
   if (restoreFocus) stage.returnLink?.focus({ preventScroll: true });
  }

  if (!exit) {
   finish(true);
   return;
  }
  finishClosing = finish;
  exit.finished.then(() => finish(true), () => {});
 }

 addEventListener('popstate', event => {
  finishClosing?.();
  const nextChapter = event.state?.chapterView;
  if (active) {
   const stage = active;
   active = null;
   closeChapter(stage, !nextChapter && motion.matches);
  }
  if (nextChapter) openChapter(nextChapter);
 });
})();
