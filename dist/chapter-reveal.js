(() => {
 if (!('IntersectionObserver' in window)) return;
 const motion = matchMedia('(prefers-reduced-motion: no-preference)');
 if (!motion.matches) return;

 const chapterFrame = window.frameElement?.matches('.chapter-transition-frame') ? window.frameElement : null;
 const headingSelector = chapterFrame ? '.chapter-heading p' : '.chapter-heading > *';
 const elements = document.querySelectorAll(
  headingSelector + ', main article img, main article figcaption'
 );
 const observer = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
   if (!isIntersecting) continue;
   observer.unobserve(target);
   if (target instanceof HTMLImageElement) {
    target.decode().then(() => reveal(target), () => reveal(target));
   } else {
    reveal(target);
   }
  }
 }, { threshold: .06 });

 function reveal(element) {
  if (element.dataset.chapterReveal === 'pending') element.dataset.chapterReveal = 'visible';
 }

 function observe() {
  for (const element of elements) observer.observe(element);
 }

 const siblingCounts = new Map();
 for (const element of elements) {
  const parent = element.parentElement;
  const index = siblingCounts.get(parent) ?? 0;
  element.dataset.chapterReveal = 'pending';
  element.style.setProperty('--reveal-delay', Math.min(index, 3) * 65 + 'ms');
  siblingCounts.set(parent, index + 1);
 }

 if (chapterFrame?.inert) {
  // ORBIT preloads the chapter while its frame is still hidden.
  const frameObserver = new MutationObserver(() => {
   if (chapterFrame.inert) return;
   frameObserver.disconnect();
   observe();
  });
  frameObserver.observe(chapterFrame, { attributes: true, attributeFilter: ['inert'] });
 } else {
  observe();
 }

 motion.addEventListener('change', () => {
  observer.disconnect();
  for (const element of elements) delete element.dataset.chapterReveal;
 }, { once: true });
})();
