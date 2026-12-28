(() => {
 // ORBIT opens chapters inside the homepage, which already owns playback.
 if (window.frameElement?.matches('.chapter-transition-frame')) return;

 const audio = new Audio();
 const positionKey = 'between-us-background-music-position';
 let played = false;
 let gestures;
 audio.loop = true;
 audio.preload = 'none';
 audio.src = new URL('assets/letter-to-my-13-year-old-self.mp3', document.currentScript.src).href;

 function restorePosition() {
  try {
   const position = Number(sessionStorage.getItem(positionKey));
   if (position >= 0 && position < audio.duration) audio.currentTime = position;
  } catch {
   // Playback is still available when session storage is blocked.
  }
 }

 function waitForGesture() {
  if (gestures) return;
  gestures = new AbortController();
  for (const type of ['click', 'keydown']) {
   addEventListener(type, play, { capture: true, signal: gestures.signal });
  }
 }

 function play() {
  if (!audio.paused) return;
  audio.play().then(() => {
   played = true;
   gestures?.abort();
   gestures = undefined;
  }).catch(error => {
   if (error.name === 'NotAllowedError') waitForGesture();
  });
 }

 audio.addEventListener('loadedmetadata', restorePosition, { once: true });
 addEventListener('pagehide', () => {
  audio.pause();
  if (!played) return;
  try {
   sessionStorage.setItem(positionKey, String(audio.currentTime));
  } catch {
   // Navigating away is unaffected when session storage is blocked.
  }
 });
 addEventListener('pageshow', event => {
  if (!event.persisted) return;
  restorePosition();
  play();
 });

 waitForGesture();
 if (document.readyState === 'complete') play();
 else addEventListener('load', play, { once: true });
})();
