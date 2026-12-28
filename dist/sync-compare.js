(() => {
 const options = {
 a: { title: 'Call & Response', subtitle: '双向声场', lines: ['我们从两端，听见彼此。','你的声音，慢慢离我近了一点。','后来，每一次呼唤都有了回应。'], hint: '左右两端的声场相向靠近，中央亮起共同的节拍。可拖动底部进度查看。' },
 b: { title: 'Resonance', subtitle: '音叉共鸣', lines: ['起初，各自有自己的节奏。','靠近一点，再靠近一点。','原来，我们可以一起共鸣。'], hint: '两把音叉从左右相向而来，振动逐渐同频。鼠标靠近音叉会加强轻微振动。' },
 c: { title: 'Two Little Universes', subtitle: '两个小小宇宙', lines: ['我们各自带着一个世界。','慢慢地，走进对方的生活。','交集里，多了许多关于我们的事。'], hint: '两团粒子星云从左右靠近，交汇的区域亮成黄色。划过星点，会轻轻散开。' },
 d: { title: 'Our Records', subtitle: '两枚唱片', lines: ['你收藏你的旋律，我收藏我的。','有一天，我们开始一起听。','后来，一首歌里有了两个人的日常。'], hint: '两枚细线唱片从左右靠近，转动节奏逐渐一致，相叠处出现黄色的共同轨道。' }
 };
 const canvas = document.querySelector('canvas');
 const ctx = canvas.getContext('2d');
 const slider = document.querySelector('#progress');
 const pause = document.querySelector('#pause');
 const sound = document.querySelector('#sound');
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 let mode = 'a', progress = 0, playing = !reduced.matches, previous = 0, frame = 0;
 let pointer = null, audioContext, audioOn = false;
 let width = 0, height = 0;
 const clamp = value => Math.max(0, Math.min(1, value));


 function resize() {
  const rect=canvas.getBoundingClientRect();width=rect.width;height=rect.height;
  const density=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(width*density);canvas.height=Math.round(height*density);
  ctx.setTransform(density,0,0,density,0,0);requestFrame();
 }
 function render(now) {
  frame=0;
  if(document.hidden){previous=0;return;}
  const delta=Math.min(50,now-(previous||now));previous=now;
  if(playing){progress=clamp(progress+delta/6200);slider.value=Math.round(progress*1000);if(progress===1){playing=false;pause.textContent='继续';}}
  ctx.clearRect(0,0,width,height);
  window.drawCloseness(ctx,width,height,progress,reduced.matches?0:now,mode,pointer);
  const index=Math.min(2,Math.floor(progress*3));
  const story=options[mode].lines[index];
  if(document.querySelector('#story').textContent!==story) document.querySelector('#story').textContent=story;
  if(!reduced.matches)requestFrame();
 }
 function requestFrame(){if(!frame)frame=requestAnimationFrame(render);}
 function select(value) {
  mode=value;progress=reduced.matches?1:0;playing=!reduced.matches;previous=0;
  const item=options[value];
  document.querySelector('h1').textContent=item.title;
  document.querySelector('.subtitle').textContent=item.subtitle;
  document.querySelector('#hint').textContent=item.hint;
  document.querySelectorAll('[data-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===mode)));
  sound.hidden=!['a','b','d'].includes(mode);
  pause.textContent=playing?'暂停':'继续';slider.value=progress*1000;
  pause.hidden=reduced.matches;
  history.replaceState(null,'','#'+mode);requestFrame();
 }
 function playSound() {
  if(!audioOn || !['a','b','d'].includes(mode))return;
  try{
   audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
   audioContext.resume().catch(()=>{});
   [261.63,329.63,392,523.25].forEach((frequency,index)=>{
    const oscillator=audioContext.createOscillator(),gain=audioContext.createGain();
    const start=audioContext.currentTime+index*.16;
    oscillator.type='sine';oscillator.frequency.value=frequency;
    gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.065,start+.025);gain.gain.exponentialRampToValueAtTime(.001,start+.7);
    oscillator.connect(gain);gain.connect(audioContext.destination);oscillator.start(start);oscillator.stop(start+.75);
   });
  }catch{document.querySelector('#hint').textContent='当前浏览器暂时无法播放声音，仍可体验视觉交互。';}
 }
 document.querySelectorAll('[data-mode]').forEach(button=>button.addEventListener('click',()=>select(button.dataset.mode)));
 document.querySelector('#replay').onclick=()=>select(mode);
 pause.onclick=()=>{playing=!playing;if(progress===1 && playing)progress=0;pause.textContent=playing?'暂停':'继续';previous=0;requestFrame();};
 slider.oninput=()=>{progress=Number(slider.value)/1000;playing=false;pause.textContent='继续';requestFrame();};
 sound.onclick=()=>{audioOn=!audioOn;sound.setAttribute('aria-pressed',String(audioOn));sound.textContent=audioOn?'关闭声音':'开启声音';playSound();};
 canvas.addEventListener('pointermove',event=>{const r=canvas.getBoundingClientRect();pointer={x:event.clientX-r.left,y:event.clientY-r.top};requestFrame();});
 canvas.addEventListener('pointerleave',()=>{pointer=null;requestFrame();});
 canvas.addEventListener('click',()=>{playSound();requestFrame();});
 reduced.addEventListener('change',()=>select(mode));
 document.addEventListener('visibilitychange',()=>{previous=0;requestFrame();});
 new ResizeObserver(resize).observe(canvas);
 document.fonts.ready.then(resize);
 select(Object.hasOwn(options,location.hash.slice(1))?location.hash.slice(1):'a');
})();
