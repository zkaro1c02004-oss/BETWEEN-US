(() => {
 const url = new URL(location.href);
 const album = document.querySelector('.chapter-photo-album');
 if (!album) return;

 const standardLayouts = [
  ['editorial', '杂志错落'],
  ['story', '故事长卷'],
  ['album', '双页相册']
 ];
 const initial = url.searchParams.get('album-layout');
 const galleryLayouts = [
  ['feature', album.dataset.featureLabel],
  ['gallery-row', album.dataset.galleryRowLabel],
  ['gallery-columns', album.dataset.galleryColumnsLabel]
 ].filter(([, label]) => label);
 const isGallery = galleryLayouts.some(([id]) => id === initial);
 const layouts = isGallery ? galleryLayouts : standardLayouts;
 if (!layouts.some(([id]) => id === initial)) return;

 const controls = document.createElement('div');
 controls.className = 'chapter-photo-layout-controls';
 controls.setAttribute('role', 'group');
 controls.setAttribute('aria-label', '照片排版案例');

 function selectLayout(id) {
  album.dataset.albumLayout = id;
  album.toggleAttribute('data-gallery', isGallery);
  buttons.forEach((button, index) => {
   button.setAttribute('aria-pressed', String(layouts[index][0] === id));
  });
 }

 const buttons = layouts.map(([id, label]) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = isGallery ? label : album.dataset[id + 'Label'] || label;
  button.addEventListener('click', () => {
   selectLayout(id);
   url.searchParams.set('album-layout', id);
   history.replaceState(history.state, '', url);
  });
  return button;
 });
 controls.append(...buttons);
 album.before(controls);
 selectLayout(initial);
})();
