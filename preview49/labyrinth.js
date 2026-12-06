'use strict';
const $=id=>document.getElementById(id), c=$('board').getContext('2d'), R=9;
const assetRoot = './assets/labyrinth/';
const sprites = {};
for (const name of ['wall', 'nest', 'basket', 'ball', 'sitting', 'celebration', 'starvine', 'starvine-v2']) {
  const image = new Image();
  image.src = assetRoot + name + '.webp';
  sprites[name] = image;
}

const stardustSheet = new Image();
stardustSheet.src = assetRoot + 'stardust.png?v=dd52d8fd';
let stardustElapsed = 0;
function drawStardust(){
  if(state!=='play'||!stardustSheet.complete||stardustSheet.naturalWidth!==1024||stardustSheet.naturalHeight!==768)return;
  const frame=Math.floor(stardustElapsed*20)%48;
  const size=2*R*1.2*2.8;
  // Two overlapping layers, half a cycle apart, at 2.8 times the displayed ball diameter.
  for(const [f,angle] of [[frame,stardustElapsed*0.9],[(frame+24)%48,-stardustElapsed*0.5]]){
    c.save();
    c.rotate(angle);
    c.drawImage(stardustSheet,(f%8)*128,Math.floor(f/8)*128,128,128,-size/2,-size/2,size,size);
    c.restore();
  }
}
const ready = name => sprites[name].complete && sprites[name].naturalWidth > 0;
function sprite(name, x, y, width, height) {
  if (!ready(name)) return false;
  c.drawImage(sprites[name], x, y, width, height);
  return true;
}

const mascot = $('biscuitMascot');
let mascotPose = 'sitting';
function updateMascot() {
  const pose = state === 'won' && ready('celebration') ? 'celebration' : 'sitting';
  if (pose === mascotPose) return;
  mascotPose = pose;
  mascot.src = sprites[pose].src;
}

const lantern = document.querySelector('.lantern');
let lanternAngle=0, lanternVelocity=0;
function swingLantern(dt){
  const target=settingsPaused?0:clamp(-tilt[0]*22,-22,22);
  lanternVelocity+=(target-lanternAngle)*32*dt;
  lanternVelocity*=Math.exp(-4.5*dt);
  lanternAngle+=lanternVelocity*dt;
  lantern.style.transformOrigin='50% 0%';
  lantern.style.transform=`rotate(${lanternAngle}deg)`;
}
const PORTRAIT_W = 360, PORTRAIT_H = 624;
let W=PORTRAIT_W,H=PORTRAIT_H;
$('board').width=W;$('board').height=H;
// Build independent runtime geometry from the shared stage catalog.
const levelCatalog=window.OhanaLabyrinthLevels || [
{id:"stage-1",name:"01 · First light",start:[38,50],goal:[319,50],walls:[[100,90,14,230],[230,90,14,230],[100,320,144,14]],holes:[[65,165],[177,210],[293,280]]},
{id:"stage-2",name:"02 · The winding way",start:[38,45],goal:[318,375],walls:[[90,0,14,290],[90,290,120,14],[210,110,14,194],[210,110,150,14]],holes:[[48,200],[150,345],[270,200],[150,65]]},
{id:"stage-3",name:"03 · Pickering’s experiment",start:[40,45],goal:[316,375],walls:[[0,95,275,14],[85,195,275,14],[0,295,275,14]],holes:[[320,145],[45,245],[190,355],[180,45]]},
{id:"relaxed",name:"Relaxed · No holes",start:[40,45],goal:[318,375],walls:[[90,0,14,255],[180,165,14,255],[270,0,14,255]],holes:[]}
];
const portraitBoards=levelCatalog.map(board=>{
  if(window.OhanaMaze)return window.OhanaMaze.safeGeometry(board);
  const sy=PORTRAIT_H/420;
  return {start:[board.start[0],board.start[1]*sy],goal:[board.goal[0],board.goal[1]*sy],holes:board.holes.map(([a,b])=>[a,b*sy]),walls:board.walls.map(([a,b,w,h])=>w<h?[a+3,b*sy,8,h*sy]:[a,(b+7)*sy-4,w,8])};
});
const levelSelect=$('level');
levelSelect.replaceChildren(...levelCatalog.map(level=>new Option(level.name,level.id)));
let boards=portraitBoards;
let i=0,x,y,vx,vy,state,enabled=false,raw=null,neutral=null,tilt=[0,0];
let landscape=false,needsCalibration=false,settingsPaused=false;const keys=new Set();const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Rotate complete boards and the current ball together, preserving all geometry.
function rotatePoint([px,py]){return [PORTRAIT_H-py,px];}
function unrotatePoint([px,py]){return [py,PORTRAIT_H-px];}
function rotateRect([a,b,w,h]){return [PORTRAIT_H-b-h,a,h,w];}
const rotateBoard=b=>({
  start:rotatePoint(b.start),goal:rotatePoint(b.goal),
  rotors:(b.rotors||[]).map(o=>({...o,at:rotatePoint(o.at),angle:o.angle+Math.PI/2})),
  switches:(b.switches||[]).map(s=>({...s,at:rotatePoint(s.at)})),gates:(b.gates||[]).map(g=>({...g,rect:rotateRect(g.rect)})),walls:b.walls.map(rotateRect),holes:b.holes.map(rotatePoint),portals:(b.portals||[]).map(p=>({...p,a:rotatePoint(p.a),b:rotatePoint(p.b)})),obstacles:(b.obstacles||[]).map(o=>{if(o.points)return {...o,points:o.points.map(rotatePoint)};const [x,y]=rotatePoint([o.x,o.y]);return {...o,x,y}})
});
const landscapeBoards=portraitBoards.map(rotateBoard);
let randomIndex=-1;
function randomStage(){
 if(!window.OhanaMaze)return;
 const s=window.OhanaMaze.generate($('randomDifficulty').value),b=window.OhanaMaze.safeGeometry(s);
 if(randomIndex<0){randomIndex=portraitBoards.length;levelSelect.add(new Option('Random maze','random'));}
 portraitBoards[randomIndex]=b;landscapeBoards[randomIndex]=rotateBoard(b);i=randomIndex;levelSelect.selectedIndex=i;reset();
 if($('levelDialog').open)$('levelDialog').close();
}
$('randomStage').onclick=randomStage;
const orientationQuery=window.matchMedia('(orientation: landscape)');
function screenAngle(){
  const modern=screen.orientation&&screen.orientation.angle;
  const legacy=window.orientation;
  const angle=Number.isFinite(modern)&&modern!==0?modern:Number.isFinite(legacy)?legacy:Number.isFinite(modern)?modern:0;
  return (angle%360+360)%360;
}
let lastAngle=screenAngle();
function syncLayout(){
  const next=orientationQuery.matches,angle=screenAngle();
  const changed=next!==landscape||angle!==lastAngle;
  if(next!==landscape){
    if(Number.isFinite(x)&&Number.isFinite(y))[x,y]=next?rotatePoint([x,y]):unrotatePoint([x,y]);
    landscape=next;
    boards=landscape?landscapeBoards:portraitBoards;
    W=landscape?PORTRAIT_H:PORTRAIT_W;H=landscape?PORTRAIT_W:PORTRAIT_H;
    $('board').width=W;$('board').height=H;
    requestAnimationFrame(fitBoard);
    $('layoutMode').textContent=(landscape?'Landscape':'Portrait')+' mode · v0.19';
  }
  lastAngle=angle;
  if(changed){
    vx=vy=0;keys.clear();tilt=[0,0];
    if(enabled){
      raw=neutral=null;needsCalibration=true;
      $('cal').disabled=true;
      $('motion').textContent='Phone rotated. Hold it comfortably, then tap Calibrate.';
      if(state==='play')setStatus('Phone rotated. Tap Calibrate.');
    }
  }
}
window.addEventListener('resize',syncLayout);
window.addEventListener('orientationchange',syncLayout);
if(orientationQuery.addEventListener)orientationQuery.addEventListener('change',syncLayout);
else if(orientationQuery.addListener)orientationQuery.addListener(syncLayout);
if(screen.orientation&&screen.orientation.addEventListener)screen.orientation.addEventListener('change',syncLayout);
function setStatus(message = '') {
  const status = $('status');
  status.dataset.idle = String(!message);
  status.textContent = message || 'Roll the golden star into the glowing blue nest.';
}
function reset(){rotorTime=0;openedGates.clear();gateGlow.clear();portalCooldown=0;portalExitLock=false;portalFlash=0;stardustElapsed=0;[x,y]=boards[i].start;vx=vy=0;state='play';keys.clear();$('next').hidden=true;setStatus();}
$('level').onchange=()=>{i=$('level').selectedIndex;reset();if($('levelDialog').open)$('levelDialog').close();};$('restart').onclick=reset;$('next').onclick=()=>{if(i===randomIndex){randomStage();return;}i=(i+1)%levelCatalog.length;$('level').selectedIndex=i;reset()};$('gain').oninput=()=>{$('percent').value=$('gain').value+'%'};
// Use the calibrated phone plane as a virtual horizontal surface.
// The columns of the W3C Z-X-Y rotation matrix are the phone's axes.
function axes(alpha,beta,gamma) {
  const k=Math.PI/180,a=alpha*k,b=beta*k,g=gamma*k;
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cg=Math.cos(g),sg=Math.sin(g);
  return [
    [ca*cg-sa*sb*sg,sa*cg+ca*sb*sg,-cb*sg],
    [-sa*cb,ca*cb,sb],
    [ca*sg+sa*sb*cg,sa*sg-ca*sb*cg,cb*cg]
  ];
}
function virtualTilt(current,reference,angle,reverse) {
  const [right,up]=axes(...current), normal=axes(...reference)[2];
  const product=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
  const scale=Math.sin(25*Math.PI/180);
  const x=-product(normal,right)/scale,y=product(normal,up)/scale;
  const a=angle*Math.PI/180;
  let sx=x*Math.cos(a)+y*Math.sin(a),sy=y*Math.cos(a)-x*Math.sin(a);
  if(reverse)sy=-sy;
  const length=Math.hypot(sx,sy);
  if(length<0.025)return [0,0];
  const factor=Math.min(1,1/length)*(1-0.025/length);
  return [sx*factor,sy*factor];
}
function orient(e) {
  if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
  syncLayout();
  raw=[Number.isFinite(e.alpha)?e.alpha:0,e.beta,e.gamma];
  if(needsCalibration){
    $('cal').disabled=false;
    return;
  }
  if(!neutral){
    neutral=raw.slice();
    $('cal').disabled=false;
    if (state === 'play') setStatus();
    $('motion').textContent='Tilt active. Your starting position is level. Calibrate again if you change position.';
  }
  const angle=screenAngle();
  tilt=virtualTilt(raw,neutral,angle,$('reverseY').checked);
}
$('reverseY').onchange=()=>{tilt=[0,0];vx=vy=0;};
function updateMotionControls() {
  const cal = $('cal');
  const label = enabled ? 'Calibrate' : 'Enable phone tilt';
  cal.setAttribute('aria-label', label);
  cal.title = label;
  cal.disabled = enabled && !raw;
  document.body.classList.toggle('tilt-active', enabled);
}

async function toggleTilt() {
  const motion = $('motion');
  if (enabled) {
    window.removeEventListener('deviceorientation', orient);
    enabled = needsCalibration = false;
    raw = neutral = null;
    tilt = [0, 0];
    $('tilt').textContent = 'Enable phone tilt';
    motion.textContent = 'Tilt off. Arrow controls are available.';
    if (state === 'play') setStatus();
  } else {
    try {
      if (!window.DeviceOrientationEvent) throw new Error('Motion API unavailable');
      if (typeof DeviceOrientationEvent.requestPermission === 'function' &&
          await DeviceOrientationEvent.requestPermission() !== 'granted') {
        throw new Error('Motion permission denied');
      }
      enabled = true;
      needsCalibration = false;
      raw = neutral = null;
      tilt = [0, 0];
      window.addEventListener('deviceorientation', orient);
      $('tilt').textContent = 'Disable phone tilt';
      motion.textContent = 'Waiting for motion readings. If none arrive, use the arrow controls.';
      if (state === 'play') setStatus('Waiting for tilt…');
    } catch {
      motion.textContent = 'Motion access unavailable or denied. Use the arrow controls instead.';
      setStatus('Tilt unavailable. Turn on arrows in Settings.');
    }
  }
  updateMotionControls();
}
$('tilt').onclick = toggleTilt;
const settingsDialog=$('settingsDialog'),levelDialog=$('levelDialog');
$('levelsOpen').onclick=()=>{settingsPaused=true;keys.clear();vx=vy=0;levelDialog.showModal();};
$('levelsClose').onclick=()=>levelDialog.close();
levelDialog.addEventListener('close',()=>{keys.clear();vx=vy=0;settingsPaused=false;});
$('showArrows').onchange=()=>document.body.classList.toggle('show-arrows',$('showArrows').checked);
$('settingsOpen').onclick=()=>{
  if(settingsDialog.open)return;
  settingsPaused=true;keys.clear();vx=vy=0;
  settingsDialog.showModal();
};
$('settingsClose').onclick=()=>settingsDialog.close();
settingsDialog.addEventListener('close',()=>{
  keys.clear();vx=vy=0;settingsPaused=false;
  $('settingsOpen').focus({preventScroll:true});
});
$('cal').onclick = () => {
  if (!enabled) return toggleTilt();
  if (!raw) return;
  neutral = raw.slice();
  needsCalibration = false;
  tilt = [0, 0];
  vx = vy = 0;
  $('motion').textContent = 'Calibrated. Your current angle is level.';
  if (state === 'play') setStatus();
};
const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',a:'left',s:'down',d:'right'};
window.addEventListener('keydown',e=>{if(!settingsPaused&&map[e.key]&&!['INPUT','SELECT'].includes(document.activeElement.tagName)){e.preventDefault();keys.add(map[e.key]);}});window.addEventListener('keyup',e=>keys.delete(map[e.key]));window.addEventListener('blur',()=>{keys.clear();vx=vy=0});
document.querySelectorAll('[data-dir]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.dir)};for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(b.dataset.dir));});
// Rounded obstacle bodies use geometry independent of decorative artwork.
function resolveObstacle(px,py,r,restitution,kick=0){
 let dx=x-px,dy=y-py,d=Math.hypot(dx,dy);const limit=R+r;
 if(d>=limit)return;
 if(d<1e-6){const speed=Math.hypot(vx,vy);dx=speed?-vx/speed:1;dy=speed?-vy/speed:0;d=0;}
 const nx=d?dx/d:dx,ny=d?dy/d:dy;
 x=px+nx*(limit+.01);y=py+ny*(limit+.01);
 const inward=vx*nx+vy*ny;
 if(inward<0){const impulse=(1+restitution)*(-inward)+kick;vx+=impulse*nx;vy+=impulse*ny;const speed=Math.hypot(vx,vy);if(speed>200){vx*=200/speed;vy*=200/speed;}}
}
function collideObstacles(obstacles){
 for(const o of obstacles||[]){
  if(o.points){for(let j=1;j<o.points.length;j++){const [a,b]=o.points[j-1],[c,d]=o.points[j],dx=c-a,dy=d-b,t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1),0,1);resolveObstacle(a+t*dx,b+t*dy,o.r,o.type==='thorn-corner'?1.05:.25,o.type==='thorn-corner'?40:0);}}
  else resolveObstacle(o.x,o.y,o.r,o.type==='star'?1.2:.45,o.type==='star'?55:0);
 }
}
// Portal state is separate from ball collision and only active in stages with paired portals.
let portalCooldown=0,portalExitLock=false,portalFlash=0;
function updatePortals(dt){
 portalCooldown=Math.max(0,portalCooldown-dt);
 portalFlash=Math.max(0,portalFlash-dt);
 const portals=boards[i].portals||[];
 const inside=(p)=>Math.hypot(x-p[0],y-p[1])<19+R;
 if(portalExitLock&&!portals.some(p=>inside(p.a)||inside(p.b)))portalExitLock=false;
 if(portalCooldown>0||portalExitLock)return;
 for(const p of portals){
  for(const [entry,exit] of [[p.a,p.b],[p.b,p.a]]){
   if(Math.hypot(x-entry[0],y-entry[1])>=p.r)continue;
   [x,y]=exit;vx*=.35;vy*=.35;
   portalCooldown=.65;portalExitLock=true;portalFlash=.55;
   return;
  }
 }
}
function drawPortals(portals){
 for(const p of portals||[])for(const pos of [p.a,p.b]){
  placeSymbol(...pos);
  const r=p.r, t=stardustElapsed;
  const halo=c.createRadialGradient(0,0,r*.15,0,0,r*1.65);
  halo.addColorStop(0,'rgba(80,35,130,.45)');halo.addColorStop(.55,'rgba(154,92,240,.28)');halo.addColorStop(1,'rgba(154,92,240,0)');
  dot(0,0,r*1.65,halo);
  dot(0,0,r*.88,'#261744');c.lineWidth=2;c.strokeStyle='#dbb66a';c.beginPath();c.arc(0,0,r*.94,0,Math.PI*2);c.stroke();
  for(let j=0;j<3;j++){c.beginPath();c.strokeStyle=j%2?'#f9d68d':'#b99bff';c.lineWidth=1.4;c.arc(0,0,r*(.35+j*.20),t*(j%2?-1.3:1.6)+j*2,t*(j%2?-1.3:1.6)+j*2+Math.PI*1.35);c.stroke();}
  for(let j=0;j<6;j++){const a=j*Math.PI/3+t*.55;star(Math.cos(a)*r*1.12,Math.sin(a)*r*1.12,2.1,'#fce2a0')}
  if(portalFlash>0){c.globalAlpha=portalFlash/.55;c.strokeStyle='#fff0ce';c.lineWidth=2;c.beginPath();c.arc(0,0,r*(1.1+(.55-portalFlash)),0,Math.PI*2);c.stroke();}
  c.restore();
 }
}
const openedGates=new Set(),gateGlow=new Map();
function updateMoonstones(dt){
 for(const [id,t] of gateGlow)gateGlow.set(id,Math.max(0,t-dt));
 for(const s of boards[i].switches||[])if(!openedGates.has(s.id)&&Math.hypot(x-s.at[0],y-s.at[1])<s.r){
 openedGates.add(s.id);gateGlow.set(s.id,.8);setStatus('Moonstone activated! The gate is open.');
 }
}
function solidWalls(b){return [...b.walls,...(b.gates||[]).filter(g=>!openedGates.has(g.id)).map(g=>g.rect)]}
function drawMoonstones(b){
 for(const s of b.switches||[]){placeSymbol(...s.at);const r=s.r,on=openedGates.has(s.id),pulse=gateGlow.get(s.id)||0;
 const halo=c.createRadialGradient(0,0,r*.2,0,0,r*1.7);halo.addColorStop(0,on?'#a8f5dd88':'#a99cff66');halo.addColorStop(1,'#a99cff00');dot(0,0,r*1.7,halo);
 dot(0,0,r,'#946f40');dot(0,0,r-2,on?'#347b70':'#38305d');c.strokeStyle=on?'#c9ffe9':'#e8cc99';c.lineWidth=1.5;c.beginPath();c.arc(0,0,r-4,0,Math.PI*2);c.stroke();
 c.fillStyle=on?'#d8fff0':'#ddd0ff';c.beginPath();c.arc(-2,0,r*.58,-Math.PI*.62,Math.PI*.62,true);c.arc(3,-2,r*.49,Math.PI*.58,-Math.PI*.58,false);c.closePath();c.fill();
 star(r*.43,-r*.35,2.8,on?'#fff4bb':'#dbc5ff');
 if(pulse>0){c.globalAlpha=pulse/.8;c.strokeStyle='#e5fff2';c.beginPath();c.arc(0,0,r*(1.1+(.8-pulse)),0,Math.PI*2);c.stroke();}c.restore();
 }
 for(const g of b.gates||[]){const [a,y,w,h]=g.rect,vertical=h>w,len=vertical?h:w,th=vertical?w:h,on=openedGates.has(g.id),pulse=gateGlow.get(g.id)||0;
 c.save();c.translate(a+w/2,y+h/2);if(vertical)c.rotate(Math.PI/2);
 if(!on){c.shadowColor='#ba93ff';c.shadowBlur=8;c.fillStyle='#ad8650';c.fillRect(-len/2,-th/2-2,len,th+4);c.shadowBlur=0;c.fillStyle='#514071';c.fillRect(-len/2+2,-th/2,len-4,th);c.strokeStyle='#d8b97a';c.lineWidth=1.8;for(let j=-len/2+6;j<len/2;j+=9){c.beginPath();c.moveTo(j,-th/2);c.lineTo(j,th/2);c.stroke();}star(0,0,th*.8,'#e9d1ff');}
 else {c.fillStyle='#80d9bb';c.globalAlpha=.55;for(const sign of [-1,1])c.fillRect(sign*(len/2-3)-2,-th/2-2,4,th+4);if(pulse>0){c.globalAlpha=pulse/.8;c.strokeStyle='#dcffe9';c.lineWidth=2;c.beginPath();c.moveTo(-len/2,0);c.lineTo(len/2,0);c.stroke();}}
 c.restore();
 }
}
// Moving barriers use the same branch art as static obstacles.
let rotorTime=0;
function rotorSegments(o,time){
 const [a,b]=o.at,angle=o.angle+o.omega*time;
 return [angle,angle+Math.PI/2].map(t=>{const dx=Math.cos(t)*o.length,dy=Math.sin(t)*o.length;return [[a-dx,b-dy],[a+dx,b+dy]]});
}
function rotorContact(o,seg){
 const [[a,b],[u,v]]=seg,dx=u-a,dy=v-b,t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy),0,1);
 const px=a+dx*t,py=b+dy*t,limit=R+o.r;
 let nx=x-px,ny=y-py,d=Math.hypot(nx,ny);
 if(d>=limit)return;
 const surfaceX=-o.omega*(py-o.at[1]),surfaceY=o.omega*(px-o.at[0]);
 if(d<1e-6){nx=-dy;ny=dx;const norm=Math.hypot(nx,ny);nx/=norm;ny/=norm;if((vx-surfaceX)*nx+(vy-surfaceY)*ny>0){nx=-nx;ny=-ny;}}
 else{nx/=d;ny/=d;}
 x=px+nx*(limit+.01);y=py+ny*(limit+.01);
 const inward=(vx-surfaceX)*nx+(vy-surfaceY)*ny;
 if(inward<0){const impulse=-1.15*inward;vx+=impulse*nx;vy+=impulse*ny;}
 const speed=Math.hypot(vx,vy);if(speed>175){vx*=175/speed;vy*=175/speed;}
}
function collideRotors(b){
 for(const o of b.rotors||[]){const segments=rotorSegments(o,rotorTime);for(let j=0;j<3;j++)for(const seg of segments)rotorContact(o,seg);}
}
function drawRotors(b){
 for(const o of b.rotors||[]){
 const segments=rotorSegments(o,rotorTime);
 drawObstacles(segments.map(points=>({type:'thorn',points,r:o.r})));
 placeSymbol(...o.at);dot(0,0,10,'#684329');dot(0,0,8,'#d5ac6d');dot(0,0,5.5,'#5e3e82');star(0,0,4,'#ffe5a0');c.restore();
 }
}
function step(dt){if(settingsPaused||state!=='play')return;rotorTime+=dt;const gain=+$('gain').value/100,ax=keys.size?+keys.has('right')-+keys.has('left'):tilt[0]*gain,ay=keys.size?+keys.has('down')-+keys.has('up'):tilt[1]*gain;vx=clamp((vx+ax*450*dt)*Math.exp(-2.8*dt),-175,175);vy=clamp((vy+ay*450*dt)*Math.exp(-2.8*dt),-175,175);x+=vx*dt;y+=vy*dt;if(x<R||x>W-R){x=clamp(x,R,W-R);vx*=-.25}if(y<R||y>H-R){y=clamp(y,R,H-R);vy*=-.25}
collideObstacles((boards[i].obstacles||[]).filter(o=>o.type==='thorn-corner'));
for(const [a,b,w,h] of solidWalls(boards[i])){const dx=x-clamp(x,a,a+w),dy=y-clamp(y,b,b+h),d=Math.hypot(dx,dy);if(d<R&&d>0){const ux=dx/d,uy=dy/d;x+=ux*(R-d);y+=uy*(R-d);const dot=vx*ux+vy*uy;if(dot<0){vx-=1.2*dot*ux;vy-=1.2*dot*uy}}}
collideObstacles((boards[i].obstacles||[]).filter(o=>o.type!=='thorn-corner'));collideRotors(boards[i]);x=clamp(x,R,W-R);y=clamp(y,R,H-R);
updatePortals(dt);updateMoonstones(dt);
for(const [a,b] of boards[i].holes){if(Math.hypot(x-a,y-b)<12){state='fallen';vx=vy=0;keys.clear();setStatus('Tap Restart to try again.');return;}}
if(Math.hypot(x-boards[i].goal[0],y-boards[i].goal[1])<16){state='won';vx=vy=0;keys.clear();setStatus('Stardust delivered!');$('next').hidden=false;}}
function dot(x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()}
function star(px,py,r,fill){
  c.beginPath();
  for(let j=0;j<10;j++){const angle=-Math.PI/2+j*Math.PI/5,rr=j%2?r*.44:r;const xx=px+Math.cos(angle)*rr,yy=py+Math.sin(angle)*rr;if(j===0)c.moveTo(xx,yy);else c.lineTo(xx,yy);}
  c.closePath();c.fillStyle=fill;c.fill();
}
function draw() {
  updateMascot();
  c.clearRect(0, 0, W, H);
  drawBoard();
}

let symbolScaleX = 1, symbolScaleY = 1;
function placeSymbol(x, y) {
  c.save();
  c.translate(x, y);
  c.scale(symbolScaleX, symbolScaleY);
}

function drawObstacles(obstacles){
 for(const o of obstacles||[]){
  c.save();
  if(!o.points){c.translate(o.x,o.y);c.scale(symbolScaleX,symbolScaleY);c.translate(-o.x,-o.y);}
  if(window.OhanaObstacleArt?.draw(c,o)){c.restore();continue;}
  if(o.points){
   c.lineCap='round';c.lineJoin='round';c.strokeStyle='#6d3e24';c.lineWidth=o.r*2+2;c.beginPath();o.points.forEach(([a,b],j)=>j?c.lineTo(a,b):c.moveTo(a,b));c.stroke();c.strokeStyle='#c7924d';c.lineWidth=o.r*2;c.stroke();
  }else if(o.type==='star'){
   dot(o.x,o.y,o.r,'#a66a30');dot(o.x,o.y,o.r-2,'#e7b85d');star(o.x,o.y,o.r*.75,'#fff0a9');
  }else{
   dot(o.x,o.y,o.r,'#60458c');dot(o.x,o.y,o.r-3,'#8c6ac1');c.fillStyle='#bfa1ed';c.beginPath();c.moveTo(o.x,o.y-o.r*.85);c.lineTo(o.x+o.r*.55,o.y);c.lineTo(o.x,o.y+o.r*.72);c.lineTo(o.x-o.r*.55,o.y);c.closePath();c.fill();
  }
  c.restore();
 }
}
function drawBoard() {
  const board = boards[i];
  placeSymbol(...board.start);
  dot(0, 0, 17, '#e7bb7b18');
  c.restore();

  const [gx, gy] = board.goal;
  placeSymbol(gx, gy);
  if (!sprite('basket', -20.7, -20.7, 41.4, 41.4) && !sprite('nest', -20.7, -18.4, 41.4, 36.8)) {
    c.shadowColor = '#8abaff';
    c.shadowBlur = 15;
    dot(0, 0, 18.4, '#3f6aaf');
    c.shadowBlur = 0;
    dot(0, 0, 11, '#233f81');
    star(0, 0, 8, '#d8faff');
  }
  c.restore();
  for(const [a,b,w,h] of board.walls){
    c.fillStyle='#140c2066';c.fillRect(a+1,b+2,w,h);
    if(ready('wall')){if(w<h){c.save();c.translate(a+w,b);c.rotate(Math.PI/2);sprite('wall',0,0,h,w);c.restore();}else sprite('wall',a,b,w,h);continue;}
    const wood=w<h?c.createLinearGradient(a,b,a+w,b):c.createLinearGradient(a,b,a,b+h);
    wood.addColorStop(0,'#f3c58a');wood.addColorStop(.2,'#d6a16c');wood.addColorStop(.65,'#a56a44');wood.addColorStop(1,'#78482f');
    c.fillStyle=wood;c.fillRect(a,b,w,h);
    c.strokeStyle='#f4cd9b88';c.lineWidth=.7;c.beginPath();
    if(w<h){c.moveTo(a+1,b);c.lineTo(a+1,b+h);}else{c.moveTo(a,b+1);c.lineTo(a+w,b+1);}c.stroke();
  }
  // Decorative corners only: detect touching perpendicular wall ends,
  // allowing for wall thickness and small endpoint gaps.
  if(ready('starvine-v2')||ready('starvine')){
    const drawn=new Set(), fresh=ready('starvine-v2');
    for(const [a,b,w,h] of board.walls){if(w>=h)continue;
      for(const [u,v,p,q] of board.walls){if(p<=q)continue;
        const cx=a+w/2,cy=v+q/2;
        const near=(t,l,r,tolerance)=>Math.min(Math.abs(t-l),Math.abs(t-r))<=tolerance;
        if(!near(cx,u,u+p,w/2+4)||!near(cy,b,b+h,q/2+4))continue;
        const dx=u+p/2>cx?1:-1,dy=b+h/2>cy?1:-1;
        if((board.obstacles||[]).some(o=>o.type==='thorn-corner'&&Math.hypot(o.points[1][0]-cx,o.points[1][1]-cy)<2))continue;
        const key=Math.round(cx)+','+Math.round(cy);if(drawn.has(key))continue;drawn.add(key);
        const arm=Math.min(52,Math.abs((dx>0?u+p:u)-cx)/.76,Math.abs((dy>0?b+h:b)-cy)/.70);
        if(arm<12)continue;
        c.save();c.translate(cx,cy);
        c.rotate(dx===1?(dy===-1?0:Math.PI/2):(dy===1?Math.PI:-Math.PI/2));
        if(fresh)sprite('starvine-v2',-arm*.166,-arm*.778,arm,arm);
        else sprite('starvine',-arm*.15,-arm*.86,arm,arm);
        c.restore();
      }
    }
  }
  drawObstacles(board.obstacles);
  drawPortals(board.portals);
  drawMoonstones(board);
  drawRotors(board);
  for (const [a, b] of board.holes) {
    placeSymbol(a, b);
    dot(0, 0, 17, '#916b58');
    dot(0, 0, 14, '#130e21');
    dot(0, 3, 10, '#0d0a16');
    c.restore();
  }
  if (state !== 'fallen') {
    placeSymbol(x, y);
    drawStardust();
    c.scale(1.2,1.2);
    // Soft radial halo: opacity reaches zero smoothly at the outer edge.
    const glowRadius = R * 3.4;
    const glow = c.createRadialGradient(0, 0, R * 0.4, 0, 0, glowRadius);
    glow.addColorStop(0, 'rgba(255,221,140,.58)');
    glow.addColorStop(.16, 'rgba(255,198,106,.36)');
    glow.addColorStop(.38, 'rgba(232,170,255,.20)');
    glow.addColorStop(.68, 'rgba(182,110,255,.10)');
    glow.addColorStop(1, 'rgba(182,110,255,0)');
    c.fillStyle = glow;
    c.beginPath();
    c.arc(0, 0, glowRadius, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    if (!sprite('ball', -R, -R, 2 * R, 2 * R)) {
      const ball = c.createRadialGradient(-3, -4, 1, 0, 0, R);
      ball.addColorStop(0, '#fff6c9');
      ball.addColorStop(.5, '#f4c464');
      ball.addColorStop(1, '#aa602c');
      dot(0, 0, R, ball);
      c.shadowBlur = 0;
      star(0, 0, 5, '#fff5c8');
    }
    c.restore();
  }
  if(state==='won'){c.font='24px Georgia';c.textAlign='center';c.fillStyle='#fff1c4';c.fillText('✧',gx,gy-24);}
}
// Keep the rotated artwork inside its landscape grid area.
const boardSlot = document.querySelector('.board');
function fitBoard() {
  if (landscape) {
    // Reserve side space for controls, while using more of the available height.
    const side = Math.min(boardSlot.clientWidth * .23, Math.max(100, boardSlot.clientWidth * .10));
    const unit = Math.min((boardSlot.clientWidth - 2 * side) / 1635, boardSlot.clientHeight * .90 / 962);
    boardSlot.parentElement.style.setProperty('--landscape-frame-width', 1635 * unit + 'px');
    boardSlot.style.setProperty('--frame-width', 1635 * unit + 'px');
    boardSlot.style.setProperty('--frame-height', 962 * unit + 'px');
  }
  // Short browser viewports compress the frame. Keep the round pieces round.
  const bounds = c.canvas.getBoundingClientRect();
  const scaleX = bounds.width / W, scaleY = bounds.height / H;
  const scale = Math.min(scaleX, scaleY);
  if (scale > 0) {
    symbolScaleX = scale / scaleX;
    symbolScaleY = scale / scaleY;
  }
}
function fitViewport(){
 const h=window.visualViewport?.height||window.innerHeight;
 document.documentElement.style.setProperty('--game-height',Math.floor(h)+'px');
 requestAnimationFrame(fitBoard);
}
window.addEventListener('resize',fitViewport);
window.visualViewport?.addEventListener('resize',fitViewport);
if(typeof ResizeObserver!=='undefined')new ResizeObserver(fitBoard).observe(boardSlot);
window.addEventListener('orientationchange',()=>requestAnimationFrame(fitBoard));
fitViewport();
let last=performance.now();function frame(t){const dt=Math.min((t-last)/1000,.045);last=t;for(let j=0;j<3;j++)step(dt/3);swingLantern(dt);if(state==='play'&&!settingsPaused)stardustElapsed+=dt;draw();requestAnimationFrame(frame)}syncLayout();reset();requestAnimationFrame(frame);
