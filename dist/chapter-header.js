(() => {
 const motion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
 const lift = [
  { transform: 'none', easing: 'cubic-bezier(.23, 1, .32, 1)' },
  { transform: 'translateY(-.19em)', offset: .42 },
  { transform: 'none' }
 ];

 document.querySelectorAll('[data-chapter-wave]').forEach(label => {
  const trigger = label.closest('a') ?? label;
  const arrow = trigger.querySelector('.chapter-back-arrow');
  const animatedParts = arrow ? [arrow] : [];
  const words = label.textContent.split(/( +)/).map(text => {
   if (!text.trim()) return document.createTextNode(text);
   const word = document.createElement('span');
   word.className = 'chapter-wave-word';
   word.append(...Array.from(text, character => {
    const glyph = document.createElement('span');
    glyph.className = 'chapter-header-glyph';
    glyph.textContent = character;
    animatedParts.push(glyph);
    return glyph;
   }));
   return word;
  });
  const stagger = Math.min(23, 240 / Math.max(1, animatedParts.length - 1));
  let animations = [];
  label.replaceChildren(...words);

  trigger.addEventListener('pointerenter', event => {
   if (!motion.matches || event.pointerType === 'touch' ||
       animations.some(animation => animation.playState === 'running')) return;
   animations = animatedParts.map((part, index) => part.animate(lift, {
    duration: 300,
    delay: index * stagger,
    easing: 'ease-in-out'
   }));
  });
 });
})();
