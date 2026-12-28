(() => {
 const key = 'our-story-reply';
 const form = document.querySelector('#reply-form');
 const message = document.querySelector('#message');
 const reading = document.querySelector('#reply-reading');
 const content = document.querySelector('#reply-content');
 const edit = document.querySelector('#edit-reply');
 const empty = document.querySelector('#reply-empty');
 const cancel = document.querySelector('#cancel-reply');
 const status = document.querySelector('#save-status');
 const actions = form.querySelector('.reply-actions');
 const motion = matchMedia('(prefers-reduced-motion: no-preference)');
 let saved = '';

 try {
  saved = localStorage.getItem(key) ?? '';
 } catch {
  status.textContent = '当前浏览器的本地存储不可用。';
 }

 function showReading() {
  const hasReply = Boolean(saved.trim());
  const action = hasReply ? '编辑回信' : '写下回信';
  content.textContent = saved;
  content.hidden = !hasReply;
  empty.hidden = hasReply;
  edit.setAttribute('aria-label', action);
  edit.title = action;
  edit.disabled = false;
  form.hidden = true;
  reading.hidden = false;
 }

 showReading();

 edit.addEventListener('click', event => {
  const paper = content.hidden ? empty : content;
  const oldHeight = paper.getBoundingClientRect().height;
  reading.hidden = true;
  form.hidden = false;
  edit.disabled = true;
  message.value = saved;
  message.focus({ preventScroll: true });

  if (motion.matches && event.detail > 0 && typeof message.animate === 'function') {
   const height = message.getBoundingClientRect().height;
   const extra = Math.max(0, height - oldHeight);
   const easing = getComputedStyle(message).getPropertyValue('--ease-out').trim() || 'ease-out';
   message.animate([
    { clipPath: `inset(-5px -5px ${extra}px)` },
    { clipPath: 'inset(-5px)' }
   ], { duration: 240, easing });
   actions.animate([
    { opacity: 0, transform: 'translateY(-4px)' },
    { opacity: 1, transform: 'none' }
   ], { duration: 160, delay: 70, easing, fill: 'backwards' });
  }
 });

 cancel.addEventListener('click', () => {
  message.setCustomValidity('');
  showReading();
  edit.focus();
 });

 message.addEventListener('input', () => message.setCustomValidity(''));
 form.addEventListener('submit', event => {
  event.preventDefault();
  const value = message.value;
  if (value.length > message.maxLength) {
   message.setCustomValidity('回信最多写 150 字，请缩短后再保存。');
   message.reportValidity();
   return;
  }
  const next = value.trim() ? value : '';
  try {
   localStorage.setItem(key, next);
  } catch {
   status.textContent = '回信未能保存，输入的内容仍在这里。';
   return;
  }
  saved = next;
  showReading();
  status.textContent = '回信已保存。';
  edit.focus();
 });

})();
