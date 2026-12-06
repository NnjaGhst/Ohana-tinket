'use strict';const $=id=>document.getElementById(id),canvas=$('board'),c=canvas.getContext('2d');let WW=1800;const WH=640,R=9;
const classicWorld={start:[110,1700],goal:[515,90],checkpoint:[320,900],walls:[[0,1460,440,10],[200,1180,440,10],[0,860,430,10],[210,570,430,10],[0,300,435,10],[280,1510,10,95],[385,990,10,95],[300,390,10,95]],holes:[[320,1645],[350,1375],[500,1050],[145,740],[380,450],[160,150]],stars:[[160,1600],[525,1510],[525,1300],[110,1120],[320,950],[530,760],[115,490],[525,230]]};
const jumpWorld={start:[320,1690],goal:[320,160],checkpoint:[320,855],walls:[[0,1330,210,10],[430,1330,210,10],[0,510,220,10],[420,510,220,10]],holes:[[100,1540],[535,1450],[110,660],[540,420]],stars:[[320,1580],[320,1390],[320,1110],[320,930],[320,745],[320,620],[320,390],[320,240]],gaps:[[0,1160,640,120],[0,440,640,110]],pads:[{at:[320,1320],land:[320,1120]},{at:[320,590],land:[320,400]}]};const riverWorld={start:[320,1690],goal:[320,150],checkpoint:[320,900],walls:[[0,1430,225,10],[415,1430,225,10],[0,690,225,10],[415,690,225,10]],holes:[[120,1560],[520,820],[110,300]],stars:[[320,1580],[320,1460],[320,1120],[320,1010],[320,790],[320,720],[320,370],[320,230]],gaps:[[0,1160,640,210],[0,410,640,220]],ferries:[{south:[320,1396],north:[320,1134]},{south:[320,656],north:[320,384]}]};// Rotate course geometry only; artwork and input remain screen-upright.
const turnPoint=([x,y])=>[1800-y,x],turnRect=([x,y,w,h])=>[1800-y-h,x,h,w];
for(const w of [classicWorld,jumpWorld,riverWorld]){
 for(const k of ['start','goal','checkpoint'])w[k]=turnPoint(w[k]);
 for(const k of ['holes','stars'])w[k]=w[k].map(turnPoint);
 for(const k of ['walls','gaps'])if(w[k])w[k]=w[k].map(turnRect);
 if(w.pads)w.pads=w.pads.flatMap(p=>{
 const a=turnPoint(p.at),b=turnPoint(p.land),dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len;
 // Touch either pad to cross, landing 38 units beyond the opposing pad.
 return [{at:a,land:[b[0]+38*ux,b[1]+38*uy]},{at:b,land:[a[0]-38*ux,a[1]-38*uy]}];
 });
 if(w.ferries)w.ferries=w.ferries.map(f=>({south:turnPoint(f.south),north:turnPoint(f.north)}));
}
const secretWorld={start:[100,320],goal:[1680,320],checkpoint:[880,320],walls:[[420,0,10,640],[1040,0,10,640],[1450,0,10,245],[1450,400,10,240],[600,380,260,10]],holes:[[230,460],[690,220],[1280,410]],stars:[[210,320],[320,160],[540,160],[740,320],[960,320],[1150,470],[1320,320],[1570,320]],secrets:[{a:[365,160],b:[480,160]},{a:[990,470],b:[1100,470]}]};
const rescueWorld={start:[100,320],goal:[1690,320],checkpoint:[920,320],walls:[[360,0,10,250],[360,390,10,250],[870,0,10,210],[870,430,10,210],[1380,0,10,250],[1380,390,10,250],[1100,420,180,10],[1100,420,10,160],[1270,420,10,160]],holes:[[270,430],[1000,200],[1510,430]],stars:[[200,320],[320,320],[750,320],[820,180],[1020,320],[1190,520],[1300,320],[1570,320]],gaps:[[480,0,160,640]],pads:[{at:[435,320],land:[725,320]},{at:[685,320],land:[395,320]}],sprout:[1190,475]};
const woodlands={width:3400,name:'Enchanted Woodlands',start:[100,320],goal:[3290,320],checkpoint:[1730,320],walls:[[360,0,10,240],[360,400,10,240],[980,0,10,220],[980,420,10,220],[1420,0,10,640],[1860,0,10,225],[1860,415,10,225],[2720,0,10,240],[2720,400,10,240],[2810,425,220,10],[2810,425,10,145],[3020,425,10,145]],holes:[[240,420],[850,430],[1220,380],[1650,210],[1940,460],[2580,180],[3100,410]],stars:[[220,320],[315,180],[780,320],[900,470],[1100,160],[1340,160],[1530,160],[1650,320],[1780,470],[1970,320],[2470,320],[2600,470],[2790,320],[2920,525],[3140,200],[3220,320]],gaps:[[480,0,180,640],[2090,0,280,640]],pads:[{at:[435,320],land:[743,320]},{at:[705,320],land:[397,320]}],ferries:[{south:[2060,320],north:[2400,320]}],secrets:[{a:[1360,160],b:[1490,160]}],sprout:[2920,475],regions:[[0,'Moonlit clearing'],[380,'Starlight ravine'],[1000,'Whispering grove'],[1430,'Hidden sanctuary'],[1870,'Silverwater crossing'],[2740,'Lost Sprout grove']]};
let world=classicWorld;const courses={woodlands,classic:classicWorld,jump:jumpWorld,river:riverWorld,secret:secretWorld,rescue:rescueWorld};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(x,y,p)=>Math.hypot(x-p[0],y-p[1]),wallDist=(x,y,[a,b,w,h])=>Math.hypot(x-clamp(x,a,a+w),y-clamp(y,b,b+h));
let x,y,vx=0,vy=0,VW=360,VH=540,cx=0,cy=0,scale=1,found=new Set(),saved=new Set(),checkpoint=false,won=false,elapsed=0,msgTime=0,paused=false,enabled=false,neutral=null,raw=null,needsCal=false,tilt=[0,0],keys=new Set();
const imgs={};for(const n of ['floor','wall','ball','basket']){const im=new Image();im.src='../assets/labyrinth/'+n+'.webp';imgs[n]=im}const artNames={"sprout":"09_stardust_sprout.webp","secret":"08_secret_passage_marker.webp","bridge":"07_narrow_bridge.webp","launch":"05_launch_pad.webp","collectible":"01_collectible_star.webp","checkpointOff":"02_checkpoint_inactive.webp","checkpointOn":"03_checkpoint_activated.webp","goal":"04_adventure_goal_nest.webp","sparkle":"10_collected_star_sparkle.webp","activation":"11_checkpoint_activation_glow.webp"};for(const [name,file] of Object.entries(artNames)){const im=new Image();im.src='./art/'+file;imgs[name]=im}const ready=n=>imgs[n].complete&&imgs[n].naturalWidth>0;
let flight=null,padLock=null,ride=null,ferryClock=0,ferryLock=null,passage=null,secretLock=null;let rescued=false,savedRescue=false;const effects=[];function effect(name,p,duration,size){effects.push({name,p:p.slice(),start:elapsed,duration,size})}
function art(n,x,y,size){if(!ready(n))return false;const im=imgs[n],s=size/Math.max(im.naturalWidth,im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;c.drawImage(im,x-w/2,y-h/2,w,h);return true}
function drawEffects(){for(let i=effects.length-1;i>=0;i--){const e=effects[i],t=(elapsed-e.start)/e.duration;if(t>=1){effects.splice(i,1);continue}c.save();c.globalAlpha=Math.min(1,(1-t)*1.6);art(e.name,...e.p,e.size*(.65+.65*t));c.restore()}}
function say(s){$('message').textContent=s;msgTime=2.5}function score(){$('score').textContent='✦ '+found.size+' / '+world.stars.length+(world.sprout?' · Rescue '+Number(rescued)+'/1':'')}function follow(){cx=clamp(x-VW/2,0,Math.max(0,WW-VW));cy=clamp(y-VH/2,0,Math.max(0,WH-VH));const region=world.regions?.filter(r=>r[0]<=x).at(-1)?.[1];$('region').textContent=region||'';}
function restart(){WW=world.width||1800;rescued=savedRescue=false;passage=null;secretLock=null;ride=null;ferryClock=0;ferryLock=null;flight=null;padLock=null;effects.length=0;[x,y]=world.start;vx=vy=0;found.clear();saved.clear();checkpoint=won=false;keys.clear();score();follow();$('status').textContent=world.sprout?'Find the lost Sprout, collect '+world.stars.length+' stars and bring it home.':world.secrets?'Find the hidden passages and collect eight stars.':'Collect eight stars and reach the nest.';$('message').textContent=''}
function respawn(){rescued=savedRescue;passage=null;secretLock=null;ride=null;ferryLock=null;flight=null;padLock=null;effects.length=0;[x,y]=checkpoint?world.checkpoint:world.start;vx=vy=0;found=new Set(saved);keys.clear();score();follow();say(checkpoint?'Returned to checkpoint':'Try again, little star')}
function resize(){const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;scale=Math.max(b.width/WW,b.height/WH,Math.min(b.width/360,b.height/290));VW=b.width/scale;VH=b.height/scale;const d=Math.min(2,devicePixelRatio||1);canvas.width=Math.round(b.width*d);canvas.height=Math.round(b.height*d);follow()}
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

function angle(){const a=screen.orientation?.angle,l=window.orientation;return ((Number.isFinite(a)&&a!==0?a:Number.isFinite(l)?l:Number.isFinite(a)?a:0)%360+360)%360}
let lastAngle=angle(),lastLandscape=matchMedia('(orientation:landscape)').matches;
function orient(e){if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;raw=[Number.isFinite(e.alpha)?e.alpha:0,e.beta,e.gamma];if(needsCal)return;if(!neutral)neutral=raw.slice();tilt=virtualTilt(raw,neutral,angle(),$('reverse').checked)}
function controls(){$('cal').textContent=enabled?'Calibrate':'Enable tilt';$('motion').textContent=enabled?'Disable tilt':'Enable phone tilt';$('pad').hidden=enabled&&!$('arrows').checked}
async function toggle(){if(enabled){window.removeEventListener('deviceorientation',orient);enabled=false;neutral=raw=null;tilt=[0,0];needsCal=false}else{try{if(!window.DeviceOrientationEvent)throw Error();if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error();enabled=true;neutral=raw=null;tilt=[0,0];needsCal=false;window.addEventListener('deviceorientation',orient);say('Hold comfortably to calibrate')}catch{say('Tilt unavailable. Use arrows.')}}controls()}
$('cal').onclick=()=>{if(!enabled)return toggle();if(raw){neutral=raw.slice();needsCal=false;tilt=[0,0];vx=vy=0;say('Calibrated')}else say('Waiting for motion readings')};$('motion').onclick=toggle;$('arrows').onchange=controls;$('reverse').onchange=()=>{tilt=[0,0];vx=vy=0};$('restart').onclick=restart;$('course').onchange=()=>{world=courses[$('course').value]||classicWorld;restart();resize();};$('settings').onclick=()=>{paused=true;keys.clear();vx=vy=0;$('dialog').showModal()};$('done').onclick=()=>$('dialog').close();$('dialog').onclose=()=>{paused=false;keys.clear();vx=vy=0};
function layout(){resize();const a=angle(),l=matchMedia('(orientation:landscape)').matches;if(a!==lastAngle||l!==lastLandscape){lastAngle=a;lastLandscape=l;vx=vy=0;keys.clear();tilt=[0,0];if(enabled){needsCal=true;raw=neutral=null;say('Phone rotated. Tap Calibrate.')}}}window.addEventListener('resize',layout);window.addEventListener('orientationchange',layout);window.visualViewport?.addEventListener('resize',layout);screen.orientation?.addEventListener?.('change',layout);
const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',a:'left',s:'down',d:'right'};window.addEventListener('keydown',e=>{if(!paused&&map[e.key]){e.preventDefault();keys.add(map[e.key])}});window.addEventListener('keyup',e=>keys.delete(map[e.key]));window.addEventListener('blur',()=>{keys.clear();vx=vy=0});document.querySelectorAll('[data-dir]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.dir)};for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(b.dataset.dir))});
function advanceFlight(dt){const f=flight;f.t=Math.min(1,f.t+dt/.85);const t=f.t;x=f.from[0]+(f.to[0]-f.from[0])*t;y=f.from[1]+(f.to[1]-f.from[1])*t;vx=vy=0;if(t===1){flight=null;effect('sparkle',[x,y],.55,64);say('Safe landing!')}follow()}
// Each ferry pauses at both docks and travels smoothly between them.
function ferryPose(f,time){const phase=((time%8)+8)%8;let t=phase<1.5?0:phase<4?(phase-1.5)/2.5:phase<5.5?1:1-(phase-5.5)/2.5;t=t*t*(3-2*t);return {x:f.south[0]+(f.north[0]-f.south[0])*t,y:f.south[1]+(f.north[1]-f.south[1])*t,dock:phase<1.5?'south':phase>=4&&phase<5.5?'north':null}}
function updateFerries(dt){
 ferryClock+=dt;
 if(ride){const pose=ferryPose(ride.f,ferryClock);x=pose.x;y=pose.y;vx=vy=0;
 if(pose.dock&&pose.dock!==ride.from){const dest=ride.f[pose.dock];x=dest[0]+(pose.dock==='north'?42:-42);y=dest[1];ferryLock=ride.f;ride=null;say('Safely across!');}
 follow();return true;}
 if(ferryLock&&dist(x,y,ferryLock.south)>72&&dist(x,y,ferryLock.north)>72)ferryLock=null;
 for(const f of world.ferries||[]){const pose=ferryPose(f,ferryClock);if(f!==ferryLock&&pose.dock&&Math.hypot(x-pose.x,y-pose.y)<24){ride={f,from:pose.dock};x=pose.x;y=pose.y;vx=vy=0;say('All aboard!');follow();return true;}}
 return false;
}
function drawFerries(){for(const f of world.ferries||[]){
 for(const [a,b] of [f.south,f.north]){glow(a,b,32,'#e1bf8580');c.strokeStyle='#cda972';c.lineWidth=2;c.beginPath();c.arc(a,b,23,0,Math.PI*2);c.stroke();c.fillStyle='#f6dfaf';c.font='11px system-ui';c.textAlign='center';c.fillText('Dock',a,b-33)}
 const p=ferryPose(f,ferryClock);c.save();c.globalAlpha=.35;dot(p.x+3,p.y+5,28,'#080717');c.restore();
 c.save();c.translate(p.x,p.y);c.rotate(-Math.PI/2);const drawn=art('bridge',0,0,74);c.restore();if(!drawn){c.fillStyle='#b78b59';c.fillRect(p.x-29,p.y-24,58,48);c.strokeStyle='#6d4932';for(let j=-20;j<=20;j+=10){c.beginPath();c.moveTo(p.x-29,p.y+j);c.lineTo(p.x+29,p.y+j);c.stroke()}}
 }}
function updateSecrets(dt){
 if(passage){const p=passage;p.t=Math.min(1,p.t+dt/.6);vx=vy=0;
 if(p.t>=.5&&!p.crossed){[x,y]=p.to; p.crossed=true;effect('activation',p.to,.65,76);}
 if(p.t>=1){secretLock=p.pair;passage=null;say('Secret passage discovered!');}
 follow();return true;}
 if(secretLock&&dist(x,y,secretLock.a)>40&&dist(x,y,secretLock.b)>40)secretLock=null;
 for(const pair of world.secrets||[]){if(pair===secretLock)continue;const from=dist(x,y,pair.a)<18?pair.a:dist(x,y,pair.b)<18?pair.b:null;if(!from)continue;passage={pair,to:from===pair.a?pair.b:pair.a,t:0,crossed:false};vx=vy=0;effect('sparkle',from,.55,68);say('A hidden passage!');return true;}
 return false;
}
function drawSecrets(){for(const pair of world.secrets||[])for(const p of [pair.a,pair.b]){
 const near=dist(x,y,p)<100;c.save();c.globalAlpha=near?(.88+.1*Math.sin(elapsed*2)):.56;
 if(!art('secret',...p,50)){glow(...p,24,'#c9a6ee99');star(...p,12,'#e6ccff');}c.restore();
 if(near){c.fillStyle='#e4c7ff';c.font='11px system-ui';c.textAlign='center';c.fillText('Hidden passage',p[0],p[1]-28);}
 }}
function step(dt){if(paused||won)return;if(updateSecrets(dt))return;if(updateFerries(dt))return;if(flight){advanceFlight(dt);return;}const gain=+$('gain').value/100,ax=keys.size?+keys.has('right')-+keys.has('left'):tilt[0]*gain,ay=keys.size?+keys.has('down')-+keys.has('up'):tilt[1]*gain;vx=clamp((vx+ax*450*dt)*Math.exp(-2.8*dt),-175,175);vy=clamp((vy+ay*450*dt)*Math.exp(-2.8*dt),-175,175);x+=vx*dt;y+=vy*dt;for(const [a,b,w,h] of world.walls){const dx=x-clamp(x,a,a+w),dy=y-clamp(y,b,b+h),d=Math.hypot(dx,dy);if(d<R&&d>0){const nx=dx/d,ny=dy/d;x+=nx*(R-d);y+=ny*(R-d);const v=vx*nx+vy*ny;if(v<0){vx-=1.2*v*nx;vy-=1.2*v*ny}}}if(world===woodlands)collideScenery();if(x<R||x>WW-R){x=clamp(x,R,WW-R);vx*=-.25}if(y<R||y>WH-R){y=clamp(y,R,WH-R);vy*=-.25}if(padLock&&dist(x,y,padLock)>35)padLock=null;for(const p of world.pads||[]){if(padLock===p.at||dist(x,y,p.at)>=22)continue;flight={from:[x,y],to:p.land.slice(),t:0};padLock=p.at;vx=vy=0;effect('activation',p.at,.65,85);say('Stardust jump!');follow();return}if((world.gaps||[]).some(([a,b,w,h])=>x>=a&&x<=a+w&&y>=b&&y<=b+h)||world.holes.some(p=>dist(x,y,p)<13)){respawn();return}for(let i=0;i<world.stars.length;i++)if(!found.has(i)&&dist(x,y,world.stars[i])<22){found.add(i);if(checkpoint)saved.add(i);effect('sparkle',world.stars[i],.7,82);score();say('Stardust collected!')}if(!checkpoint&&dist(x,y,world.checkpoint)<25){checkpoint=true;savedRescue=rescued;saved=new Set(found);effect('activation',world.checkpoint,1.1,105);say('Checkpoint saved!')}if(world.sprout&&!rescued&&dist(x,y,world.sprout)<28){rescued=true;if(checkpoint)savedRescue=true;effect('activation',world.sprout,1.0,100);score();$('status').textContent='Sprout rescued! Bring your little passenger home.';say('You found the Sprout!')}if(dist(x,y,world.goal)<19){if(found.size===world.stars.length&&(!world.sprout||rescued)){won=true;vx=vy=0;keys.clear();$('status').textContent=world.sprout?'Rescue complete! Sprout and '+world.stars.length+' stars safely home.':'Adventure complete! Eight stars safely home.';say('Biscuit did it!')}else if(msgTime<=0)say(found.size===world.stars.length?'Find the lost Sprout first!':(world.stars.length-found.size)+' stars still to find')}follow()}
function dot(x,y,r,f){c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}function star(x,y,r,f){c.fillStyle=f;c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,v=i%2?r*.46:r,px=x+Math.cos(a)*v,py=y+Math.sin(a)*v;i?c.lineTo(px,py):c.moveTo(px,py)}c.closePath();c.fill()}function glow(x,y,r,f){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,f);g.addColorStop(1,'#d8b6ff00');dot(x,y,r,g)}
const sceneryFiles=["moonlit-clearing/ground.webp","starlight-ravine/ground.webp","whispering-grove/ground.webp","hidden-sanctuary/ground.webp","silverwater-crossing/ground.webp","lost-sprout-grove/ground.webp","silverwater-crossing/magical-river-water.webp","moonlit-clearing/moonwood-tree.webp","whispering-grove/whisper-willow.webp","whispering-grove/purple-fern.webp","whispering-grove/jade-shrub.webp","moonlit-clearing/silver-bellflowers.webp","lost-sprout-grove/mauve-wildflowers.webp","starlight-ravine/violet-mushrooms.webp","lost-sprout-grove/teal-mushrooms.webp","hidden-sanctuary/walnut-lantern.webp","starlight-ravine/amber-vein-stone.webp","moonlit-clearing/firefly-motes.webp","lost-sprout-grove/seedling-bed.webp","starlight-ravine/lavender-cliff-edge.webp","starlight-ravine/geode-cliff-edge.webp","silverwater-crossing/upper-riverbank.webp","silverwater-crossing/lower-riverbank.webp","starlight-ravine/mossy-boulders.webp","silverwater-crossing/stepping-stones.webp","hidden-sanctuary/sprout-sanctuary.webp","hidden-sanctuary/cushioned-sprout-bed.webp","hidden-sanctuary/flowering-root-arch.webp","hidden-sanctuary/leaf-roof-shelter.webp"];const scenery={};for(const file of sceneryFiles){const im=new Image();im.src='./scenery/'+file;scenery[file]=im}
const regionsArt=['moonlit-clearing','starlight-ravine','whispering-grove','hidden-sanctuary','silverwater-crossing','lost-sprout-grove'];
function sceneryReady(k){const im=scenery[k];return im&&im.complete&&im.naturalWidth>0}
function scenerySprite(k,x,y,size,angle=0,alpha=1){if(!sceneryReady(k)||x+size<cx||x-size>cx+VW||y+size<cy||y-size>cy+VH)return;const im=scenery[k],s=size/Math.max(im.naturalWidth,im.naturalHeight);c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=alpha;c.drawImage(im,-im.naturalWidth*s/2,-im.naturalHeight*s/2,im.naturalWidth*s,im.naturalHeight*s);c.restore()}
// Cache a world-space composite once the six textures are loaded. Soft irregular biome edges.
let groundCache=null;
function blendWeight(x,y,boundary,index){
 const shift=14*Math.sin(y*.024+index)+8*Math.sin(y*.049);
 return Math.max(0,Math.min(1,(x-boundary-shift+110)/220));
}
function sceneryGround(){
 if(!groundCache&&regionsArt.every(n=>sceneryReady(n+'/ground.webp'))){
 const layer=document.createElement('canvas');layer.width=woodlands.width;layer.height=WH;const g=layer.getContext('2d');
 // Pre-render each texture in world coordinates, then composite using pixel weights.
 const tile=document.createElement('canvas');tile.width=layer.width;tile.height=WH;const q=tile.getContext('2d',{willReadFrequently:true});
 const pixels=regionsArt.map(n=>{q.clearRect(0,0,tile.width,WH);q.fillStyle=q.createPattern(scenery[n+'/ground.webp'],'repeat');q.fillRect(0,0,tile.width,WH);return q.getImageData(0,0,tile.width,WH).data});
 const image=g.createImageData(layer.width,WH),out=image.data;
 for(let y=0;y<WH;y++)for(let x=0,i=0;x<layer.width;x++){
 while(i+1<regionsArt.length&&x>=woodlands.regions[i+1][0]+132)i++;
 const offset=(y*layer.width+x)*4;const t=i+1<regionsArt.length?blendWeight(x,y,woodlands.regions[i+1][0],i+1):0;
 const a=pixels[i],b=pixels[Math.min(i+1,pixels.length-1)];
 for(let k=0;k<3;k++)out[offset+k]=Math.round(a[offset+k]*(1-t)+b[offset+k]*t);
 out[offset+3]=255;
 }g.putImageData(image,0,0);groundCache=layer;
 }
 if(groundCache)c.drawImage(groundCache,0,0);
}
const decorations=[
[0,'moonwood-tree',95,75,155],[0,'moonwood-tree',265,565,155],[0,'silver-bellflowers',180,215,65],[0,'silver-bellflowers',85,505,75],[0,'firefly-motes',215,100,180],
[1,'violet-mushrooms',420,90,85],[1,'amber-vein-stone',765,95,100],[1,'mossy-boulders',850,565,180],[1,'violet-mushrooms',920,125,95],
[2,'whisper-willow',1110,65,140],[2,'whisper-willow',1310,565,145],[2,'purple-fern',1190,250,90],[2,'jade-shrub',1050,510,100],[2,'purple-fern',1380,365,80],
[3,'sprout-sanctuary',1585,525,180],[3,'flowering-root-arch',1770,100,130],[3,'walnut-lantern',1650,390,58],[3,'cushioned-sprout-bed',1510,285,95],[3,'leaf-roof-shelter',1790,560,100],
[4,'stepping-stones',1990,95,120],[4,'stepping-stones',2500,570,130],[4,'upper-riverbank',2630,75,170],[4,'lower-riverbank',1940,570,140],
[5,'seedling-bed',2800,100,110],[5,'mauve-wildflowers',3000,105,100],[5,'teal-mushrooms',3150,550,90],[5,'mauve-wildflowers',3310,520,95],[5,'seedling-bed',3330,115,110]];
const solidFactors={'moonwood-tree':.32,'whisper-willow':.32,'jade-shrub':.35,'purple-fern':.28,'violet-mushrooms':.32,'teal-mushrooms':.34,'amber-vein-stone':.34,'mossy-boulders':.34,'sprout-sanctuary':.34,'flowering-root-arch':.30,'walnut-lantern':.25,'cushioned-sprout-bed':.34,'leaf-roof-shelter':.34,'seedling-bed':.35};
// All physical decoration sprites have a footprint; only airborne light motes are intangible.
const scenerySolids=decorations.filter(d=>d[1]!=='firefly-motes').flatMap(([,n,x,y,s])=>{
 if(n==='upper-riverbank'||n==='lower-riverbank'||n==='stepping-stones'||n==='mossy-boulders'){
 const r=s*.12;return [-.32,-.16,0,.16,.32].map(u=>[x+s*u,y,r]);}
 return [[x,y,s*(solidFactors[n]||.34)]];
});
function collideScenery(){for(const [a,b,r] of scenerySolids){const dx=x-a,dy=y-b,d=Math.hypot(dx,dy),limit=R+r;if(d>=limit)continue;const nx=d>1e-6?dx/d:1,ny=d>1e-6?dy/d:0;x=a+nx*limit;y=b+ny*limit;const v=vx*nx+vy*ny;if(v<0){vx-=1.12*v*nx;vy-=1.12*v*ny}}}
function woodlandWall(a,b,w,h){const vertical=h>w,len=vertical?h:w;c.save();c.beginPath();c.rect(a,b,w,h);c.clip();c.fillStyle='#57475c';c.fillRect(a,b,w,h);c.restore();const k='starlight-ravine/mossy-boulders.webp';for(let t=0;t<len;t+=20){const s=Math.min(30,len-t+10),px=vertical?a+w/2:a+t+s/2,py=vertical?b+t+s/2:b+h/2;scenerySprite(k,px,py,s,vertical?Math.PI/2:0)}}
function woodlandHole(p){const [a,b]=p;const g=c.createRadialGradient(a-2,b-3,3,a,b,23);g.addColorStop(0,'#100e20');g.addColorStop(.48,'#171323');g.addColorStop(.67,'#30263a');g.addColorStop(.83,'#706477');g.addColorStop(1,'#70647700');dot(a,b,23,g);for(let i=0;i<8;i++){const t=i*Math.PI/4+.2;scenerySprite('starlight-ravine/mossy-boulders.webp',a+Math.cos(t)*18,b+Math.sin(t)*18,12,t)}}
function sceneryDecor(){for(const [i,n,x,y,s] of decorations)scenerySprite(regionsArt[i]+'/'+n+'.webp',x,y,s,0,n==='firefly-motes'?.65:1)}
function sceneryGap(a,b,w,h,water){if(water){const k='silverwater-crossing/magical-river-water.webp';if(sceneryReady(k)){c.save();c.beginPath();c.rect(a,b,w,h);c.clip();for(let y=b;y<b+h;y+=w*.5)c.drawImage(scenery[k],a,y,w,w*.5);c.restore()}}
const folder=water?'silverwater-crossing/':'starlight-ravine/',names=water?['upper-riverbank','lower-riverbank']:['lavender-cliff-edge','geode-cliff-edge'];
for(let i=0;i<2;i++){const k=folder+names[i]+'.webp',edge=i?a+w:a;for(let y=b+64;y<b+h;y+=128)scenerySprite(k,edge,y,130,i?Math.PI/2:-Math.PI/2)}}

function draw(){const d=canvas.width/VW;c.setTransform(d,0,0,d,-cx*d,-cy*d);c.fillStyle='#302741';c.fillRect(cx,cy,VW,VH);if(ready('floor'))for(let a=Math.floor(cx/320)*320;a<cx+VW;a+=320)for(let b=Math.floor(cy/320)*320;b<cy+VH;b+=320)c.drawImage(imgs.floor,a,b,320,320);if(world===woodlands){sceneryGround();sceneryDecor()}for(const [a,b,w,h] of world.gaps||[]){const g=c.createLinearGradient(a,b,a+w,b);const water=(world.ferries||[]).some(f=>f.south[0]<a&&f.north[0]>a+w);g.addColorStop(0,water?'#273b59':'#171326');g.addColorStop(.5,water?'#405a80':'#080717');g.addColorStop(1,water?'#273b59':'#171326');c.fillStyle=g;c.fillRect(a,b,w,h);c.strokeStyle='#bb956d';c.lineWidth=3;for(const xx of [a,a+w]){c.beginPath();c.moveTo(xx,b);c.lineTo(xx,b+h);c.stroke()}if(world===woodlands)sceneryGap(a,b,w,h,water)}drawFerries();drawSecrets();for(const p of world.pads||[]){c.save();c.translate(...p.at);c.rotate(Math.atan2(p.land[1]-p.at[1],p.land[0]-p.at[0])+Math.PI/2);const drawn=art('launch',0,0,66);if(!drawn){glow(0,0,34,'#e6b9ff99');star(0,0,20,'#edcbff')}c.restore();c.fillStyle='#ffe1ae';c.textAlign='center';c.font='11px system-ui';c.fillText('Jump',p.at[0],p.at[1]+40)}for(const [a,b,w,h] of world.walls){if(world===woodlands){woodlandWall(a,b,w,h);continue}c.fillStyle='#b4895b';c.fillRect(a,b,w,h);if(ready('wall')){if(h>w){c.save();c.translate(a+w,b);c.rotate(Math.PI/2);c.drawImage(imgs.wall,0,0,h,w);c.restore()}else c.drawImage(imgs.wall,a,b,w,h)}}for(const p of world.holes){if(world===woodlands){woodlandHole(p);continue}dot(...p,18,'#976c5c');dot(...p,14,'#140f22');dot(p[0],p[1]+3,10,'#0d0a16')}for(let i=0;i<world.stars.length;i++){if(found.has(i))continue;const [a,b]=world.stars[i],p=1+.1*Math.sin(elapsed*2+i);if(!art('collectible',a,b,36*p)){glow(a,b,24,'#efc77180');star(a,b,12*p,'#ffda80');star(a,b,7*p,'#fff4c6')}}const [qx,qy]=world.checkpoint;if(!art(checkpoint?'checkpointOn':'checkpointOff',qx,qy,62)){glow(qx,qy,38,checkpoint?'#85f0ca77':'#ad9bfa66');dot(qx,qy,22,'#ac8753');dot(qx,qy,19,checkpoint?'#356e66':'#554477');star(qx,qy,13,checkpoint?'#b6ffe3':'#e6caff')}c.textAlign='center';c.font='12px system-ui';c.fillStyle='#f7e5c4';c.fillText('Checkpoint',qx,qy-36);const [gx,gy]=world.goal;glow(gx,gy,40,'#94caff77');if(!art('goal',gx,gy,66)){if(ready('basket'))c.drawImage(imgs.basket,gx-23,gy-23,46,46);else{dot(gx,gy,20,'#6d99d9');star(gx,gy,10,'#fff1c4')}}if(world.sprout&&!rescued){const [sx,sy]=world.sprout;glow(sx,sy,39,'#e8c4ff80');if(!art('sprout',sx,sy,58))star(sx,sy,18,'#c6b0f0');c.fillStyle='#ffe3b5';c.font='12px system-ui';c.textAlign='center';c.fillText('Lost Sprout',sx,sy-34)}drawEffects();const height=flight?42*Math.sin(Math.PI*flight.t):0,ballY=y-height,ballSize=22*(1+height/95);if(flight){c.save();c.globalAlpha=.45;dot(x,y,9,'#080717');c.restore()}c.save();if(passage)c.globalAlpha=Math.abs(1-2*passage.t);glow(x,ballY,31,'#ffdd8ab0');if(ready('ball'))c.drawImage(imgs.ball,x-ballSize/2,ballY-ballSize/2,ballSize,ballSize);else dot(x,ballY,ballSize/2,'#ffdb83');c.restore();if(world.sprout&&rescued){const bx=x-18,by=ballY-24+3*Math.sin(elapsed*4);glow(bx,by,20,'#e8c4ff66');if(!art('sprout',bx,by,32))star(bx,by,9,'#c6b0f0')}if(won){c.fillStyle='#22172edd';c.fillRect(cx,cy,VW,VH);c.fillStyle='#ffe2a0';c.font='24px Georgia';c.textAlign='center';c.fillText(world.sprout?'Sprout safely home!':'Adventure complete!',cx+VW/2,cy+VH/2)}}
let last=performance.now();function frame(t){const dt=Math.min(.045,(t-last)/1000);last=t;if(!paused){elapsed+=dt;msgTime=Math.max(0,msgTime-dt);if(!msgTime)$('message').textContent='';for(let i=0;i<3;i++)step(dt/3)}draw();requestAnimationFrame(frame)}world=courses[$('course').value]||classicWorld;restart();resize();controls();if(typeof ResizeObserver!=='undefined')new ResizeObserver(layout).observe($('view'));requestAnimationFrame(frame);
