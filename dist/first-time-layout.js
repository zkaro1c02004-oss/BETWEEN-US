(() => {
 const url = new URL(location.href);
 const options = ['合照做主图', '杂志式错位', '按故事顺序', '双栏相册'];
 const requested = Number(url.searchParams.get('photo-layout'));
 if (!Number.isInteger(requested) || requested < 1 || requested > options.length) return;

 const story = document.querySelector('.chapter-photo-story');
 const concert = story.lastElementChild;
 const caption = concert.querySelector('figcaption');
 const secondConcertPhoto = concert.querySelectorAll('img')[1];
 const controls = document.createElement('div');
 controls.className = 'chapter-photo-layout-controls';
 controls.setAttribute('role', 'group');
 controls.setAttribute('aria-label', '照片排版方案');

 function selectLayout(layout) {
  story.dataset.photoLayout = layout;
  if (layout === 3) secondConcertPhoto.before(caption);
  else concert.append(caption);
  buttons.forEach((button, index) => {
   button.setAttribute('aria-pressed', String(layout === index + 1));
  });
 }

 const buttons = options.map((label, index) => {
  const layout = index + 1;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = `${layout} ${label}`;
  button.addEventListener('click', () => {
   selectLayout(layout);
   url.searchParams.set('photo-layout', layout);
   history.replaceState(history.state, '', url);
   controls.scrollIntoView({block: 'start'});
  });
  return button;
 });
 controls.append(...buttons);
 story.before(controls);
 selectLayout(requested);
})();
