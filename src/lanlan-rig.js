(function(global){'use strict';
// 960 × 1506, reference crop starts at (36,0). Feature-local coordinates are at 2x.
function faceRig(canvas, base) {
 const c=canvas.getContext('2d');
 const clip01=x=>Math.max(0,Math.min(1,x));
 function path(d,color,stroke=0) {
   const p=new Path2D(d);
   if(stroke){ c.strokeStyle=color;c.lineWidth=stroke;c.lineCap='round';c.stroke(p) }
   else {c.fillStyle=color;c.fill(p)}
   return p
 }
 function grad(x,y,u,v,...colors){
   let g=c.createLinearGradient(x,y,u,v);colors.forEach((z,i)=>g.addColorStop(i/(colors.length-1),z));return g
 }
 function oval(x,y,w,h,r,col){
   c.beginPath();c.ellipse(x,y,w,h,r,0,Math.PI*2);c.fillStyle=col;c.fill()
 }
 function iris(x,y,w,h,r) {
   c.save();c.translate(x,y);c.rotate(r);c.scale(w/67,h/103)
   const g=c.createRadialGradient(8,83,5,0,22,124)
   ;['#b9fbff','#64d5ff','#3277d9','#284894','#182850'].forEach((v,i)=>g.addColorStop(i/4,v))
   oval(0,0,68,104,0,'#30447e');oval(0,0,65.8,102,0,g)
   oval(-13,-6,20,35,-0.04,grad(-9,-38,-8,28,'#25458c','#2a6cc6'))
   oval(-24,-60,12,20,.53,'#fffffff5');oval(-39,-23,5,7,.3,'white')
   oval(20,59,4,4,0,'#eaffffbd');oval(-18,76,2,2,0,'white');c.restore()
 }
 function eye(near,blink,look,sweep,lift) {
   let b=blink, o=1-b, m=(a,z)=>a*o+z*b;
   const line='#302739',skin=near?grad(385,270,687,372,'#ffe7dd','#ffe4dc','#ffd3ca'):grad(165,219,276,239,'#ffe1d9','#ffe7df');
   // Paint a small skin backing only over the feature being articulated.
   {
     if(near)path('M333 393 Q343 159 485 171 Q580 164 624 211 L666 275 L680 337 L691 371 L669 445 Q560 487 465 459 L339 411Z',skin);
     else {
       path('M154 333 Q166 256 190 209 L227 127 Q284 79 292 185 L277 308 Q243 353 162 344Z',skin);
       path('M147 227L155 186L179 169L193 139L203 154 Q177 203 163 253Z',grad(154,208,192,222,'#4f89d2','#29508c'));
       path('M151 330 Q171 208 224 137', '#cc7e74',3)
     }
   }
   const up=near?
     'M355 398 C'+m(334,418)+' '+m(281,422)+' '+m(441,495)+' '+m(190,446)+' 535 '+m(258,427)+' Q'+m(611,582)+' '+m(308,419)+' 588 410':
     'M163 334 C'+m(159,205)+' '+m(267,345)+' 221 '+m(160,315)+' 247 '+m(176,274)+' Q267 '+m(183,266)+' 265 238';
   const lower=near?' Q582 419 535 427 C495 446 418 422 355 398Z':' Q267 266 247 274 C221 315 205 345 163 334Z';
   if(o>.001){
     c.save();
     let p=path(up+lower,near?grad(457,311,571,464,'#e1d1e0','#fff9f7','#f7eceb'):grad(192,259,240,305,'#e0d6e9','#fff9f8'));
     c.clip(p);
     if(near)iris(434+58*look+sweep,322+26*look+lift,66+6*look,104,-2.51-.4*look+Math.PI);
     else iris(208+18*look+sweep*.28,257+11*look+lift*.48,26+5*look,95,.45-.035*look);
     c.restore()
   }
   {
     if(near) {
       const lid=up+' Q'+m(595,582)+' '+m(299,410)+' 535 '+m(237,410)+' C'+m(437,495)+' '+m(166,432)+' '+m(320,416)+' '+m(289,413)+' 355 398Z';
       path(lid,grad(417,232,478,426,'#242234','#503541'));
       path(up,line,5);
       if (b<.99) {
        c.save();c.globalAlpha=(1-b)*.76;
        path('M410 '+m(218,365)+' Q481 '+m(145,352)+' 576 '+m(226,371),'#bc7770',4);c.restore();
       }
       path('M544 '+m(249,423)+' Q602 '+m(300,418)+' 641 '+m(256,398)+' Q611 '+m(304,430)+' 580 '+m(300,422)+'Z',line)
       path('M546 '+m(263,422)+' Q599 '+m(307,419)+' 651 '+m(265,383)+' Q628 '+m(318,427)+' 577 '+m(317,424)+'Z',line);
       path('M575 '+m(328,420)+' Q614 '+m(364,425)+' 665 '+m(335,406)+' Q644 '+m(385,440)+' 579 '+m(380,424)+'Z',line)
     } else {
       path(up+' Q274 '+m(173,252)+' 246 '+m(153,259)+' C221 '+m(127,300)+' '+m(164,203)+' '+m(238,338)+' 163 334Z',line);
       path(up,line,3);
       path('M193 '+m(209,333)+' Q174 '+m(220,334)+' 157 '+m(201,310)+' Q159 '+m(243,338)+' 193 '+m(232,335)+'Z',line)
     }
   }
 }
 function eyebrow(near,b) {

   if(near)path('M452 113 Q513 32 621 138 L670 214 L666 244 Q588 119 461 126Z',grad(480,94,634,172,'#ffe3d9','#ffe2da'));
   else path('M242 104 Q292 45 324 62 L342 100 L293 102Z','#ffe3da');
   c.save();c.translate(0,-b*(near?18:9))
   path(near?'M472 106 Q575 88 657 218 Q574 64 472 106':'M245 101 Q291 62 319 86 Q303 41 245 101','#5177b4');c.restore()
 }
 function lips(open,round) {

   path('M160 406 Q222 379 274 420 L285 464 L191 473Z',grad(175,416,260,447,'#ffe2da','#ffe6de'));
   c.save();c.translate(217,437);c.rotate(.24);c.scale(1-.52*round,1);
   const p=path('M-40 -9 Q-4 '+(24-39*open)+' 40 -9 Q4 '+(43+59*open)+' -40 -9Z','#923749')
   c.clip(p);oval(0,32+12*open,34,17,0,'#fb8c8a');c.restore()
 }
 return function draw({look=0,blink=0,brow=0,mouth=0,round=0,sweep=0,lift=0}={}){
   c.setTransform(canvas.width/960,0,0,canvas.height/1506,0,0)
   c.clearRect(0,0,960,1506);c.drawImage(base,0,0,960,1506);
   c.translate(364,665);c.scale(.5,.5);
   {
     for(const near of [false,true])eye(near,clip01(blink),clip01(look),sweep,lift)
   }
   eyebrow(true,brow);eyebrow(false,brow*.77);lips(clip01(mouth),clip01(round))
 }
}

// The entire resting performance has period 20 s. No timer or random event crosses the seam.
const tau=Math.PI*2
const clamp=x=>Math.min(1,Math.max(x,0))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
function cue(t,s,attack,hold,release){
 return smooth((t-s)/attack)*(1-smooth((t-s-attack-hold)/release))
}
function voice(t) {
 t=t%4
 let mouth=0,round=0
 // Quiet example phrasing, 2 short clauses separated by a breath.
 for(const [at,span,peak,shape] of [[.08,.25,.47,.1],[.29,.23,.64,.5],[.5,.18,.25,.04],[.71,.32,.74,.22],[.97,.32,.49,.73],[1.25,.22,.35,.05],[1.51,.32,.55,.18],[2.14,.26,.38,.54],[2.36,.27,.52,.03],[2.6,.18,.34,.38],[2.8,.29,.72,.65],[3.05,.26,.43,.08],[3.33,.36,.44,.3]]){
  const v=cue(t,at,span*.39,span*.14,span*.47)
  mouth+=peak*v;round+=shape*v
 }
 return {mouth,round}
}
function pose(seconds,report=0,elapsed=seconds,custom=null,work=0) {
 const t=(seconds%20+20)%20,ph=t*tau/20
 const wave=(k,a=0)=>Math.sin(k*ph+a)
 const brief=cue(t,4.15,.15,.25,.21),meet=cue(t,13.08,.21,.86,.29)
 const activePeek=cue(t,16.95,.135,.22,.19)
 const mix=(a,b)=>a+(b-a)*work
 const look=mix(brief*.93+meet,.86*activePeek)
 let blink=0
 for(const [s,d] of [[1.76,1],[5.02,.9],[8.91,1.09],[11.93,.9],[14.59,1.01],[18.45,1.13]]){
    blink+=cue(t,s,.085*d,.034*d,.144*d)
 }
 const glanceHead=mix(cue(t,4.21,.27,.14,.39)*.28+cue(t,13.15,.36,.59,.55),.3*cue(t,17,.24,.12,.36))
 const line=cue(t,.87,.15,.67,.14)+cue(t,6.2,.16,1.36,.21)+cue(t,10,.17,.75,.16)+cue(t,16.34,.21,1,.22)
 // A series of small saccades then a quicker line return while working.
 const row=t%5
 const scan=cue(row,.30,.12,.57,.14)*5+cue(row,.99,.13,.45,.15)*10+
   cue(row,1.57,.12,.52,.15)*16+cue(row,2.5,.15,.48,.13)*6+
   cue(row,3.12,.14,.52,.15)*12+cue(row,3.79,.13,.49,.16)*17
 const mouth=custom||voice(elapsed)
 return {look,blink,work,
  sweep:(1-look)*(mix(line*9,scan-5)+wave(3)*1.8+wave(9,.4)*.68),
  lift:(1-look)*(mix(3*line,5*cue(row,2.31,.12,1.98,.24)-4)+wave(2,.3)*1.5),
  brow:.08*wave(5)+mix(brief*.23+cue(t,13.23,.22,.36,.43)*.66,.37+.18*wave(8)+.25*activePeek)+report*.16,
  mouth:report*mouth.mouth,round:report*mouth.round,
  breath:work*.19*wave(7,-.7)+.76*wave(5,-1.1)+.19*wave(4,.23)+.09*wave(10,.12),
  sway:mix(.68*wave(2)+.28*wave(3,.2),.41*wave(4)+.25*wave(6,.1)),turn:glanceHead,
  nod:work*(.25*wave(8)-.25)+.36*wave(5,-1.75)+.44*wave(2,.2)+.23*blink+report*.11*wave(15),
  flow:mix(.7*wave(4,-.5)+.3*wave(6,.2),.81*wave(7,-.85)+.43*wave(10)),
  fluke:mix(.54*wave(4,.55)+.19*wave(7,-.2)+.27*wave(2,-.65),.87*wave(8,.5)+.34*wave(12,.1)+.46)+.22*glanceHead,
  flick:mix(.67*wave(4,-.3)+.33*wave(7,-1.2),.97*wave(8,-.28)+.43*wave(12,-.8))}
}

// Facial curves are drawn in local head coordinates. Articulated depth surface, orthographic projection.
function renderer(canvas,base) {
 const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false})
 if(!gl)throw Error('WebGL 2 unavailable. Use the supplied transparent WebP.')
 const skin=document.createElement('canvas')
 skin.width=canvas.width>340?960:480;skin.height=skin.width*1506/960;
 const face=faceRig(skin,base)
 const vs=`#version 300 es
 precision highp float;
 uniform vec4 torso;
 uniform vec4 fins;
 out vec2 uv;
 const vec2 grid=vec2(64.,100.);
 vec2 rot(vec2 q, float a) {float s=sin(a),c=cos(a);return mat2(c,s,-s,c)*q;}
 float bell(vec2 p,vec2 r){vec2 q=p/r;return exp(-dot(q,q));}
 void main(){
  int cell=gl_VertexID/6;
  int corner=int[6](0,1,2,2,1,3)[gl_VertexID%6];
  vec2 t=(vec2(cell%64,cell/64)+vec2(corner%2,corner/2))/grid;
  bool tail=cell<1920;
  t.y=tail?t.y*(458./1506.)/.30:(458.+(t.y-.30)*1048./.70)/1506.;
  vec2 p=t*vec2(960.,1506.);
  uv=t;
  float work=fins.y;float breath=torso.x, sway=torso.y, turn=torso.z, nod=torso.w;
  vec3 v=vec3(p,0.);
  if(tail){
    float w=smoothstep(0.,565.,960.-p.x);
    vec3 q=vec3(p-vec2(961.,222.),42.*w+28.*sin((p.y-201.)*.011)*w);
    q.yz=rot(q.yz,(.09*fins.w-.02)*w);
    q.xy=rot(q.xy,-(.028*fins.z+.013)*w);
    v=vec3(961.,222.,0.)+q;
  } else {
    float head=1.-smoothstep(945.,1100.,p.y);
    float chest=bell(p-vec2(518.,1125.),vec2(306.,178.));
    float hair=bell(p-vec2(300.,1155.),vec2(116.,249.))+bell(p-vec2(900.,1140.),vec2(180.,199.));
    float hand=smoothstep(1320.,1448.,p.y);
    vec3 q=vec3(p-vec2(554.,1000.),60.+212.*bell(p-vec2(560.,840.),vec2(314.,273.)));
    q.xz=rot(q.xz,-.055*turn);
    q.yz=rot(q.yz,-.031*nod-.037*turn);
    q.xy=rot(q.xy,.010*sway+.009*turn-.031*work);
    v.xy+=head*(q.xy-(p-vec2(554.,1000.)));
    v.z=q.z*head+chest*(92.+6.*breath);
    v.y-=(head*6.+chest*9.)*breath;
    v.x-=(head*16.+chest*9.)*work;v.y-=head*8.*work;
    v.x+=3.1*sway*(1.-hand)-chest*breath*2.6;
    v.x+=hair*5.*fins.x;
    v.y+=hair*3.*fins.w;
    v.x+=bell(p-vec2(809.,516.),vec2(87.,53.))*5.*fins.w;
    v.y+=bell(p-vec2(805.,504.),vec2(108.,65.))*3.*fins.x;
    // Anchor the offscreen edge, hem, and resting hands.
    v.x=mix(v.x,p.x,smoothstep(846.,960.,p.x));v.y=mix(v.y,p.y,hand);
  }
  gl_Position=vec4(v.x/480.-1.,1.-v.y/753.,-v.z*.001,1.);
 }`
 const fs=`#version 300 es
 precision highp float;uniform sampler2D skin;in vec2 uv;out vec4 outColor;
 void main(){outColor=texture(skin,uv);}`
 let program=null,tex=null,torso=null,fins=null,ok=false,lastFace=''
 function build(){
  program=gl.createProgram()
  for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh)
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
   gl.attachShader(program,sh);gl.deleteShader(sh)
  }
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  torso=gl.getUniformLocation(program,'torso');fins=gl.getUniformLocation(program,'fins')
  tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex)
  for(const target of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,target,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,skin.width,skin.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  lastFace=''
 }
 build();ok=true
 // DEV-113 perf: only the articulated face needs a 2D redraw + texture upload + mipmap. Body/tail motion stays
 // purely in vertex uniforms, so unchanged (quantized) face poses skip the upload entirely while idle.
 const faceKeyOf=p=>[p.look,p.blink,p.brow,p.mouth,p.round].map(v=>Math.round((Number(v)||0)*60)).concat([Math.round((Number(p.sweep)||0)*3),Math.round((Number(p.lift)||0)*3)]).join(',')
 const paint=(p,now)=>{
  if(!ok||(typeof gl.isContextLost==='function'&&gl.isContextLost()))return
  const key=faceKeyOf(p)
  if(key!==lastFace){
   face(p);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,skin);gl.generateMipmap(gl.TEXTURE_2D)
   lastFace=key
  }
  gl.uniform4f(torso,p.breath,p.sway,p.turn,p.nod)
  gl.uniform4f(fins,p.flow,p.work,p.fluke,p.flick)
  gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,64*100*6)
 }
 const onLost=e=>{try{if(e&&typeof e.preventDefault==='function')e.preventDefault()}catch(_){}ok=false}
 const onRestored=()=>{try{build();ok=true}catch(_){ok=false}}
 canvas.addEventListener('webglcontextlost',onLost,false)
 canvas.addEventListener('webglcontextrestored',onRestored,false)
 paint.isContextLost=()=>!ok||(typeof gl.isContextLost==='function'&&Boolean(gl.isContextLost()))
 paint.destroy=()=>{try{canvas.removeEventListener('webglcontextlost',onLost,false);canvas.removeEventListener('webglcontextrestored',onRestored,false)}catch(_){}ok=false;try{gl.deleteTexture(tex);gl.deleteProgram(program)}catch(_){}}
 return paint
}

// Finite step response with zero speed and acceleration at each end.
// Even a reversal during an earlier transition leaves the current pose and velocity intact.
function channel(duration){
 let base=0,target=0
 const queue=[]
 return {
  set(t,v){if(v!==target){queue.push({t,delta:v-target});target=v}},
  at(t){
   while(queue.length&&t>=queue[0].t+duration)base+=queue.shift().delta
   let v=base
   for(const e of queue){const x=clamp((t-e.t)/duration);v+=e.delta*x*x*x*(10+x*(6*x-15))}
   return clamp(v)
  }
 }
}
function timeline(){
 const work=channel(.84),speech=channel(.16),opening=channel(.1),rounding=channel(.1),useInput=channel(.13)
 return {
  task(t,on){work.set(t,on?1:0)},
  report(t,on){speech.set(t,on?1:0)},
  mouth(t,open,round=0){
    useInput.set(t,open==null?0:1)
    if(open!=null){opening.set(t,clamp(open));rounding.set(t,clamp(round))}
  },
  sample(t){
    const v=voice(t),k=useInput.at(t)
    return pose(t,speech.at(t),t,{mouth:v.mouth*(1-k)+opening.at(t)*k,round:v.round*(1-k)+rounding.at(t)*k},work.at(t))
  }
 }
}
function mount(canvas,base,options){
 const paint=renderer(canvas,base),track=timeline()
 let running=true,seconds=0,then=null,frame=0
 const lost=()=>paint.isContextLost()
 function draw(ms){if(lost())return;paint(track.sample(seconds),ms)}
 function tick(ms){
   if(!running||document.hidden||lost())return
   if(then!==null)seconds+=Math.min((ms-then)/1000,.05)
   then=ms;draw(ms);frame=requestAnimationFrame(tick)
 }
 function sync(){cancelAnimationFrame(frame);frame=0;then=null;if(running&&!document.hidden&&!lost())frame=requestAnimationFrame(tick)}
 function onLost(){cancelAnimationFrame(frame);frame=0;then=null;try{if(options&&typeof options.onContextLost==='function')options.onContextLost()}catch(_){}}
 function onRestored(){then=null;sync();try{if(!lost()&&options&&typeof options.onContextRestored==='function')options.onContextRestored()}catch(_){}}
 document.addEventListener('visibilitychange',sync)
 canvas.addEventListener('webglcontextlost',onLost,false)
 canvas.addEventListener('webglcontextrestored',onRestored,false)
 draw(0);sync()
 return {
  setBusy(on){track.task(seconds,on)},
  setReporting(on){track.report(seconds,on)},
  setMouth(open,round=0){track.mouth(seconds,open,round)},
  pause(){running=false;sync()},play(){running=true;sync()},
  destroy(){running=false;sync();document.removeEventListener('visibilitychange',sync);canvas.removeEventListener('webglcontextlost',onLost,false);canvas.removeEventListener('webglcontextrestored',onRestored,false);paint.destroy()}
 }
}
global.Lanlan={mount,renderer,pose,timeline};
})(window);