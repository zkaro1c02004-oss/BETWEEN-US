const hero = document.querySelector('.hero');
const trailLayer = hero.querySelector('.trail-layer');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const photoSources = ['assets/home-photos/01.webp', 'assets/home-photos/02.webp', 'assets/home-photos/03.webp', 'assets/home-photos/04.webp', 'assets/home-photos/05.webp', 'assets/home-photos/06.webp', 'assets/home-photos/07.webp', 'assets/home-photos/08.webp', 'assets/home-photos/09.webp', 'assets/home-photos/10.webp', 'assets/home-photos/11.webp', 'assets/home-photos/12.webp', 'assets/home-photos/13.webp', 'assets/home-photos/14.webp', 'assets/home-photos/15.webp', 'assets/home-photos/16.webp', 'assets/home-photos/17.webp', 'assets/home-photos/18.webp'];
const photos = photoSources.map(src => {
 const image = new Image();
 image.src = src;
 image.decode().catch(() => {});
 return image;
});
let lastPoint = null;
let photoIndex = 0;
let pendingPoint = null;
let frameId = 0;
let layerOrder = 0;
function showPhoto(x, y) {
 const source = photos[photoIndex++ % photos.length];
 if (!source.complete || !source.naturalWidth) return;
 const image = source.cloneNode();
 image.className = 'trail-photo';
 image.alt = '';
 image.style.zIndex = String(++layerOrder);
 trailLayer.append(image);
 const position = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
 // Match the reference's scale-only, non-bouncing spring entrance.
 const spring = time => 1 - (1 + 10 * time) * Math.exp(-10 * time);
 const frames = [];
 for (let step = 0; step <= 60; step++) {
  const time = step / 60;
  frames.push({ transform: `${position} scale(${spring(time)})`, opacity: 1, offset: time });
 }
 const entrance = image.animate(frames, { duration: 1000, fill: 'forwards', easing: 'linear' });
 const exitTimer = setTimeout(() => {
  const currentScale = spring(Math.min(1, Number(entrance.currentTime || 600) / 1000));
  entrance.cancel();
  const exitFrames = frames.map((frame, index) => ({
   transform: `${position} scale(${currentScale * (1 - spring(index / 60))})`,
   opacity: 1,
   offset: index / 60
  }));
  const exit = image.animate(exitFrames, { duration: 1000, fill: 'forwards', easing: 'linear' });
  exit.onfinish = () => image.remove();
 }, 600);
 image.addEventListener('animationcancel', () => clearTimeout(exitTimer), { once: true });

 while (trailLayer.children.length > 36) trailLayer.firstElementChild.remove();
}
function renderTrail() {
 frameId = 0;
 const point = pendingPoint;
 if (!point) return;
 if (!lastPoint) {
  showPhoto(point.x, point.y);
  lastPoint = point;
  return;
 }
 const distance = Math.hypot(point.x - lastPoint.x, point.y - lastPoint.y);
 const spacing = 200 - (27 - 1) * 198 / 49;
 if (distance > spacing) {
  showPhoto(point.x, point.y);
  lastPoint = point;
 }

}
hero.addEventListener('pointermove', event => {
 if (!finePointer.matches || motionPreference.matches || event.pointerType === 'touch') return;
 const rect = hero.getBoundingClientRect();
 pendingPoint = { x: event.clientX - rect.left, y: event.clientY - rect.top };
 if (!frameId) frameId = requestAnimationFrame(renderTrail);
});
function resetTrail() {
 cancelAnimationFrame(frameId);
 frameId = 0;
 pendingPoint = null;
 lastPoint = null;
}
hero.addEventListener('pointerleave', resetTrail);
document.addEventListener('visibilitychange', resetTrail);
hero.addEventListener('pointerdown', event => {
 if (event.pointerType !== 'touch' || motionPreference.matches || event.target.closest('a')) return;
 const rect = hero.getBoundingClientRect();
 showPhoto(event.clientX - rect.left, event.clientY - rect.top);
});
motionPreference.addEventListener('change', () => { trailLayer.replaceChildren(); resetTrail(); });


