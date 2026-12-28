(() => {
 const scene = document.querySelector('.letter-scene');
 const content = document.querySelector('#letter-body');
 const close = content.querySelector('.letter-close');
 const sheet = scene.querySelector('.letter-sheet');
 const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
 const easing = getComputedStyle(scene).getPropertyValue('--ease-out').trim();
 let sequence = [];

 function observeEntry(layout, typingGroups, { canEnter = () => true, entryThreshold = .2 } = {}) {
  const settleEntry = () => layout.classList.remove('letter-entry-pending', 'letter-entry-playing');
  if (!('IntersectionObserver' in window)) return settleEntry;

  let typeAt = 460;
  for (const [selector, interval] of typingGroups) {
   const group = layout.querySelector(selector);
   for (const text of Array.from(group.childNodes)) {
    if (text.nodeType !== Node.TEXT_NODE || !text.data.trim()) continue;

    const source = document.createElement('span');
    source.className = 'letter-typing-source';
    source.textContent = text.data;

    const display = document.createElement('span');
    display.setAttribute('aria-hidden', 'true');
    for (const character of text.data) {
     if (/\s/u.test(character)) {
      display.append(character);
     } else {
      const glyph = document.createElement('span');
      glyph.className = 'letter-typing-character';
      glyph.textContent = character;
      glyph.style.setProperty('--letter-type-at', `${typeAt}ms`);
      glyph.style.setProperty('--letter-type-beat', `${interval}ms`);
      display.append(glyph);
     }
     typeAt += interval;
    }
    text.replaceWith(source, display);
    typeAt += 72;
   }
  }

  const queueEntry = () => {
   layout.classList.remove('letter-entry-playing');
   layout.classList.toggle('letter-entry-pending', !reducedMotion.matches && canEnter());
  };
  const observer = new IntersectionObserver(entries => {
   for (const entry of entries) {
    if (!entry.isIntersecting) {
     queueEntry();
    } else if (entry.intersectionRatio >= entryThreshold) {
     layout.classList.replace('letter-entry-pending', 'letter-entry-playing');
    }
   }
  }, { threshold: [0, entryThreshold] });
  queueEntry();
  observer.observe(layout);
  layout.addEventListener('focusin', event => {
   if (event.target.matches(':focus-visible')) settleEntry();
  });
  reducedMotion.addEventListener('change', () => {
   if (reducedMotion.matches) settleEntry();
  });
  addEventListener('pageshow', event => {
   if (!event.persisted) return;
   observer.disconnect();
   queueEntry();
   observer.observe(layout);
  });
  return settleEntry;
 }

 const layout = scene.closest('.letter-layout');
 const settleEntry = observeEntry(layout, [
  ['.letter-eyebrow', 20],
  ['#letter-title', 26],
  ['.letter-subtitle', 34],
 ]);

 const reply = document.querySelector('#reply');
 const replyForm = reply.querySelector('#reply-form');
 const settleReply = observeEntry(reply, [
  ['.reply-title-word', 26],
  ['.reply-subtitle', 34],
  ['.reply-label', 20],
 ], { canEnter: () => replyForm.hidden, entryThreshold: .35 });
 reply.querySelector('#edit-reply').addEventListener('click', settleReply, { capture: true });

 close.addEventListener('click', () => {
  settleEntry();
  content.hidden = true;
  scene.hidden = false;
  scene.setAttribute('aria-expanded', 'false');
  scene.focus({ preventScroll: true });
 });

 scene.addEventListener('click', async () => {
  settleEntry();
  if (sequence.length) {
   for (const animation of sequence) animation.cancel();
   sequence = [];
   scene.setAttribute('aria-label', '打开信件');
   return;
  }

  if (!reducedMotion.matches) {
   scene.setAttribute('aria-label', '取消打开');
   const opening = [
    sheet.animate([
     { transform: getComputedStyle(sheet).transform },
     { transform: 'translateX(26%)' },
    ], { duration: 460, easing, fill: 'forwards' }),
    scene.animate([
     { transform: 'translateX(0)', opacity: 1 },
     { transform: 'translateX(-11%)', opacity: 1, offset: .7 },
     { transform: 'translateX(-11%)', opacity: 0 },
    ], { duration: 640, fill: 'forwards' }),
   ];
   sequence = opening;
   try {
    await Promise.all(opening.map(animation => animation.finished));
   } catch {
    return;
   }
  }

  layout.classList.remove('letter-entry-playing');
  scene.hidden = true;
  for (const animation of sequence) animation.cancel();
  sequence = [];
  content.hidden = false;
  scene.setAttribute('aria-expanded', 'true');
  scene.setAttribute('aria-label', '打开信件');
  if (!reducedMotion.matches) {
   content.animate([
    { opacity: 0, transform: 'translateY(8px)' },
    { opacity: 1, transform: 'translateY(0)' },
   ], { duration: 230, easing });
  }
  content.focus({ preventScroll: true });
 });
})();
