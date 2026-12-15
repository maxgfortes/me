const STAMP=false; // true = carimbo de data laranja nas fotos
const $=s=>document.querySelector(s),cv=$('#cv'),vid=$('video'),pop=$('#pop'),th=$('#thumb'),
gl=cv.getContext('webgl',{preserveDrawingBuffer:true,antialias:false}),wait=ms=>new Promise(r=>setTimeout(r,ms));
const VS='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0,1);}';
// Filtro: CCD compacta anos 2000 (CA, suavidade, bloom, cor mais neutra, contraste, vinheta, ruido, flash direto)
const FS=`precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 r,k;uniform float f,m,s;
float h(vec2 q){return fract(sin(dot(q+s,vec2(12.9898,78.233)))*43758.5453);}
vec3 S(vec2 q){vec2 u=(q-.5)*k+.5;u.x=mix(u.x,1.-u.x,m);return texture2D(t,u).rgb;}
void main(){vec2 c=v-.5,e=1./r;float d=dot(c,c);vec2 o=c*d*.02;
vec3 a=vec3(S(v+o).r,S(v).g,S(v-o).b);
vec3 b=(S(v+e*vec2(1.6,0.))+S(v-e*vec2(1.6,0.))+S(v+e*vec2(0.,1.6))+S(v-e*vec2(0.,1.6)))*.25;
vec3 w=(S(v+e*vec2(6.,3.))+S(v-e*vec2(6.,3.))+S(v+e*vec2(-3.,6.))+S(v-e*vec2(-3.,6.)))*.25;
vec3 x=mix(a,b,.5)+max(w-.65,0.)*.7;float l=dot(x,vec3(.299,.587,.114));
float g=exp(-d*5.);x*=1.-f*.6+f*1.8*g;x+=f*l*l*.3*g;
l=dot(x,vec3(.299,.587,.114));x=mix(vec3(l),x,1.15);  // saturação reduzida (era 1.4)
x*=vec3(1.01,1.00,.98);                                  // menos amarelo/quente (era 1.05,1.01,.93)
x=(x-.5)*1.15+.5;x=mix(x,smoothstep(0.,1.,x),.4);x=x*.95+.025;x*=1.-d*1.25;
x+=(vec3(h(v*r),h(v*r+7.),h(v*r+13.))-.5)*.015+(h(v*r+3.)-.5)*.03*(1.-l);
gl_FragColor=vec4(clamp(x,0.,1.),1.);}`;
const pr=gl.createProgram();[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]].forEach(([t,s])=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(pr,o)});
gl.linkProgram(pr);gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
const ap=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(ap);gl.vertexAttribPointer(ap,2,gl.FLOAT,false,0,0);
gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(([a,b])=>gl.texParameteri(gl.TEXTURE_2D,a,b));
gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
const U={};['k','r','f','m','s'].forEach(n=>U[n]=gl.getUniformLocation(pr,n));
let face='environment',stream,busy=0,mode='auto',last,ctx;const ZOOM=1.3; // ~35mm equiv.
function draw(w,h,f=0,m=face==='user'?1:0){
 if(cv.width!=w){cv.width=w;cv.height=h;gl.viewport(0,0,w,h)}
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,vid);
 const a=vid.videoWidth/vid.videoHeight,kx=a>.75?.75/a/ZOOM:1/ZOOM,ky=a>.75?1/ZOOM:a/.75/ZOOM;
 gl.uniform2f(U.k,kx,ky);gl.uniform2f(U.r,w,h);gl.uniform1f(U.f,f);gl.uniform1f(U.m,m);gl.uniform1f(U.s,Math.random()*100);
 gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
(function L(){if(vid.readyState>1&&vid.videoWidth&&!busy)draw(720,960);requestAnimationFrame(L)})();
async function start(){
 stream?.getTracks().forEach(t=>t.stop());
 try{stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:face},width:{ideal:1920},height:{ideal:1080}}});
 vid.srcObject=stream;await vid.play();$('.lcd').removeAttribute('data-err')}catch{$('.lcd').dataset.err=1}}
const sm=document.createElement('canvas').getContext('2d',{willReadFrequently:true});sm.canvas.width=sm.canvas.height=8;
function dark(){sm.drawImage(vid,0,0,8,8);const d=sm.getImageData(0,0,8,8).data;let s=0;for(let i=0;i<256;i+=4)s+=d[i]*.3+d[i+1]*.6+d[i+2]*.1;return s/64<70}
function click(){try{const a=ctx||(ctx=new AudioContext()),b=a.createBuffer(1,2400,44100),d=b.getChannelData(0);for(let i=0;i<2400;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/300)*(i%80<40?1:-.6);const s=a.createBufferSource();s.buffer=b;s.connect(a.destination);s.start()}catch{}}
const torch=on=>face==='environment'&&stream?.getVideoTracks()[0]?.applyConstraints({advanced:[{torch:on}]}).catch(()=>{});
const blink=(o,ms)=>{pop.style.opacity=o;pop.className='on';requestAnimationFrame(()=>requestAnimationFrame(()=>{pop.className='';pop.style.opacity=''}));return wait(ms)};
async function shoot(){
 if(busy||!vid.videoWidth)return;busy=1;click();
 const fire=mode==='on'||(mode==='auto'&&dark());
 if(fire){torch(true);await blink(.45,380)}            // pre-flash (reduz olho vermelho)
 draw(1200,1600,fire?1:0,0);                            // 1200x1600 (~1.9 MP)
 const o=document.createElement('canvas');o.width=1200;o.height=1600;const c=o.getContext('2d');c.drawImage(cv,0,0);
 if(STAMP){const d=new Date();c.font='bold 46px "Courier New",monospace';c.textAlign='right';c.fillStyle='#ff7a12';c.shadowColor='#ff4d00';c.shadowBlur=12;
 c.fillText(`'${String(d.getFullYear()).slice(2)} ${d.getMonth()+1} ${d.getDate()}`,1150,1545);}
 blink(1,0);if(fire)torch(false);
 const b=await new Promise(r=>o.toBlob(r,'image/jpeg',.9));
 last=new File([b],`IMG_${String(Date.now()).slice(-4)}.jpg`,{type:'image/jpeg'});
 th.style.backgroundImage=`url(${URL.createObjectURL(b)})`;busy=0;save()}
async function save(){if(!last)return;
 if(navigator.canShare?.({files:[last]})){try{await navigator.share({files:[last]})}catch{}}   // "Salvar Imagem" direto nas Fotos
 else{const a=document.createElement('a');a.href=URL.createObjectURL(last);a.download=last.name;a.click()}}
$('#shutter').onclick=shoot;th.onclick=save;
$('#flip').onclick=()=>{face=face==='user'?'environment':'user';start()};
$('#fl').onclick=e=>{mode={auto:'on',on:'off',off:'auto'}[mode];e.currentTarget.dataset.m=mode;e.currentTarget.lastChild.textContent={auto:'Auto',on:'On',off:'Off'}[mode]};
start();navigator.serviceWorker?.register('/cam-sw.js',{scope:'/cam.html'});