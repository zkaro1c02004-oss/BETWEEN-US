// Animate the supplied artwork itself, rather than approximating it with gradients.
(() => {
 const surface = document.createElement('canvas');
 surface.className = 'flame-canvas';
 surface.setAttribute('aria-hidden', 'true');
 const gl = surface.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
 if (!gl) return; // The exact reference remains visible as a CSS background.
 const vertex = `attribute vec2 position; varying vec2 uv;
 void main(){ uv=position*.5+.5; gl_Position=vec4(position,0.,1.); }`;
 const fragment = `precision highp float;
 varying vec2 uv;
 uniform sampler2D artwork;
 uniform float time;
 uniform float motion;
 uniform vec2 pointer;
 void main(){
  vec2 p=uv;
  // Pin the outside edges and keep the dark upper area calm.
  float edge=sin(p.x*3.14159265)*sin(p.y*3.14159265);
  float body=1.-smoothstep(.58,1.,p.y);
  float t=time;
  float sway=sin(p.y*7.5-t*.72+sin(p.x*5.+t*.32));
  float curl=sin(p.x*9.-p.y*5.+t*.57);
  vec2 flow=vec2(.075*sway+.025*curl,
    .065*sin(p.x*6.+p.y*4.-t*.65)+.024*sin(p.y*12.-t*.9));
  // Mouse nudges the surrounding light; smoothing happens in the frame loop.
  vec2 delta=p-(pointer*.5+.5);
  float influence=exp(-dot(delta,delta)*5.);
  flow += pointer*vec2(.028,.022)*influence;
  p += flow*edge*(.38+.62*body)*motion;
  gl_FragColor=texture2D(artwork,clamp(p,0.001,.999));
 }`;
 function shader(type, source) {
  const result=gl.createShader(type);
  gl.shaderSource(result,source); gl.compileShader(result);
  if (!gl.getShaderParameter(result,gl.COMPILE_STATUS)) { gl.deleteShader(result); return null; }
  return result;
 }
 const vs=shader(gl.VERTEX_SHADER,vertex), fs=shader(gl.FRAGMENT_SHADER,fragment);
 if (!vs || !fs) return;
 const program=gl.createProgram();
 gl.attachShader(program,vs); gl.attachShader(program,fs); gl.linkProgram(program);
 if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
 gl.useProgram(program);
 const buffer=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
 const position=gl.getAttribLocation(program,'position');
 gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
 const locations={time:gl.getUniformLocation(program,'time'),motion:gl.getUniformLocation(program,'motion'),pointer:gl.getUniformLocation(program,'pointer')};
 const texture=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 let ready=false, visible=true, frame=0, last=0, elapsed=0;
 let tx=0,ty=0,x=0,y=0,vx=0,vy=0;
 function resize(){
  const ratio=Math.min(devicePixelRatio || 1,1.5);
  surface.width=Math.round(hero.clientWidth*ratio);
  surface.height=Math.round(hero.clientHeight*ratio);
  gl.viewport(0,0,surface.width,surface.height);
  if (ready && motionPreference.matches) draw();
 }
 function draw(){
  gl.uniform1f(locations.time,elapsed);
  gl.uniform1f(locations.motion,motionPreference.matches ? 0 : 1);
  gl.uniform2f(locations.pointer,x,y);
  gl.drawArrays(gl.TRIANGLES,0,6);
 }
 function tick(now){
  frame=0;
  const dt=Math.min((now-(last || now))/1000,1/30); last=now; elapsed+=dt;
  vx+=((tx-x)*100-vx*10)*dt; vy+=((ty-y)*100-vy*10)*dt;
  x+=vx*dt; y+=vy*dt;
  draw();
  frame=requestAnimationFrame(tick);
 }
 function sync(){
  cancelAnimationFrame(frame); frame=0; last=0;
  if (!ready || !visible || document.hidden) return;
  if (motionPreference.matches) draw(); else frame=requestAnimationFrame(tick);
 }
 const artwork=new Image();
 artwork.onload=()=>{
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,artwork);
  ready=true; hero.prepend(surface); resize(); sync();
 };
 artwork.src='assets/flame-reference.webp';
 hero.addEventListener('pointermove',event=>{
  if (!finePointer.matches || motionPreference.matches || event.pointerType==='touch') return;
  const bounds=hero.getBoundingClientRect();
  tx=(event.clientX-bounds.left)/bounds.width*2-1;
  ty=1-(event.clientY-bounds.top)/bounds.height*2;
 },{passive:true});
 hero.addEventListener('pointerleave',()=>{tx=ty=0;});
 new ResizeObserver(resize).observe(hero);
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();}).observe(hero);
 document.addEventListener('visibilitychange',sync);
 motionPreference.addEventListener('change',sync);
 finePointer.addEventListener('change',()=>{tx=ty=0;});
 surface.addEventListener('webglcontextlost',event=>{event.preventDefault();ready=false;cancelAnimationFrame(frame);surface.remove();});
})();
