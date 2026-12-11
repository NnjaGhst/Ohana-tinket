'use strict';const $=id=>document.getElementById(id),canvas=$('board'),c=canvas.getContext('2d');let WW=1800,WH=640;const R=9;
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
const caverns={width:3400,name:'Amethyst Caverns',start:[100,320],goal:[3290,320],checkpoint:[1720,320],walls:[[380,0,18,215],[380,425,18,215],[960,0,18,220],[960,420,18,220],[1380,0,18,640],[1840,0,18,225],[1840,415,18,225],[2700,0,18,230],[2700,410,18,230],[2850,400,200,18],[2850,400,18,170],[3032,400,18,170]],holes:[[240,440],[870,460],[1190,410],[1640,200],[1920,470],[2580,180],[3130,450]],stars:[[220,320],[300,160],[760,320],[900,180],[1090,160],[1280,160],[1500,160],[1620,320],[1780,470],[1950,320],[2470,320],[2600,470],[2790,320],[2950,530],[3150,180],[3220,320]],gaps:[[480,0,180,640],[2090,0,280,640]],pads:[{at:[435,320],land:[743,320]},{at:[705,320],land:[397,320]}],ferries:[{south:[2060,320],north:[2400,320]}],secrets:[{a:[1320,160],b:[1450,160]}],sprout:[2950,475],regions:[[0,'Crystal entrance'],[410,'Echo chasm'],[1000,'Resonance hall'],[1400,'Moonstone refuge'],[1850,'Underground lake'],[2720,'Crystal nursery']],crystals:[[650,130,28],[810,550,32],[1100,320,35],[1220,500,26],[1570,490,32],[1800,100,30],[2000,130,26],[2480,520,34],[2800,110,28],[3190,540,30]],switch:[1160,160],gate:[1380,0,18,640]};
const islands={width:3600,name:'Stardust Islands',start:[100,320],goal:[3490,320],checkpoint:[1800,320],walls:[[330,0,18,230],[330,410,18,230],[900,0,18,175],[900,365,18,275],[1550,0,18,370],[1550,530,18,110],[2010,0,18,200],[2010,400,18,240],[2870,0,18,200],[2870,400,18,240],[3130,400,200,18],[3130,400,18,170],[3312,400,18,170]],holes:[[230,470],[810,480],[1280,400],[1670,210],[2000,520],[2850,155],[3400,490]],stars:[[210,320],[275,160],[740,320],[850,270],[1030,180],[1190,470],[1450,450],[1640,450],[1770,320],[1900,180],[2110,320],[2590,320],[2740,450],[3020,320],[3230,530],[3420,320]],gaps:[[450,0,180,640],[2230,0,260,640]],pads:[{at:[405,320],land:[713,320]},{at:[675,320],land:[367,320]}],ferries:[{south:[2200,320],north:[2520,320]}],secrets:[],sprout:[3230,475],regions:[[0,'Cloudshore landing'],[380,'Starlight leap'],[950,'Windwhisper terraces'],[1568,'Celestial refuge'],[2070,'Cloudsea crossing'],[2900,'Sky Sprout garden']],winds:[[960,85,350,230,395,0],[1090,365,350,205,0,385],[1610,365,315,205,-395,0],[2600,210,220,290,0,-405]]};
let world=classicWorld;const courses={islands:window.ISLAND_STAGES_V56[0],caverns,woodlands,classic:classicWorld,jump:jumpWorld,river:riverWorld,secret:secretWorld,rescue:rescueWorld};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(x,y,p)=>Math.hypot(x-p[0],y-p[1]),wallDist=(x,y,[a,b,w,h])=>Math.hypot(x-clamp(x,a,a+w),y-clamp(y,b,b+h));
let x,y,vx=0,vy=0,VW=360,VH=540,cx=0,cy=0,scale=1,found=new Set(),saved=new Set(),checkpoint=false,activeCheckpoint=null,won=false,elapsed=0,msgTime=0,paused=false,enabled=false,neutral=null,raw=null,needsCal=false,tilt=[0,0],keys=new Set();
const imgs={};for(const n of ['floor','wall','ball','basket']){const im=new Image();im.src='../assets/labyrinth/'+n+'.webp';imgs[n]=im}const artNames={"sprout":"09_stardust_sprout.webp","secret":"08_secret_passage_marker.webp","bridge":"07_narrow_bridge.webp","launch":"05_launch_pad.webp","collectible":"01_collectible_star.webp","checkpointOff":"02_checkpoint_inactive.webp","checkpointOn":"03_checkpoint_activated.webp","goal":"04_adventure_goal_nest.webp","sparkle":"10_collected_star_sparkle.webp","activation":"11_checkpoint_activation_glow.webp"};for(const [name,file] of Object.entries(artNames)){const im=new Image();im.src='./art/'+file;imgs[name]=im}const ready=n=>imgs[n].complete&&imgs[n].naturalWidth>0;
let flight=null,padLock=null,ride=null,ferryClock=0,ferryLock=null,passage=null,secretLock=null;let rescued=false,savedRescue=false,crystalLit=false;const effects=[];function effect(name,p,duration,size){effects.push({name,p:p.slice(),start:elapsed,duration,size})}
function art(n,x,y,size){if(!ready(n))return false;const im=imgs[n],s=size/Math.max(im.naturalWidth,im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;c.drawImage(im,x-w/2,y-h/2,w,h);return true}
function drawEffects(){for(let i=effects.length-1;i>=0;i--){const e=effects[i],t=(elapsed-e.start)/e.duration;if(t>=1){effects.splice(i,1);continue}c.save();c.globalAlpha=Math.min(1,(1-t)*1.6);art(e.name,...e.p,e.size*(.65+.65*t));c.restore()}}
function say(s){$('message').textContent=s;msgTime=2.5}function score(){const collected=found.size,total=world.stars.length,tracker=$('frameStarCounter');$('score').textContent='✦ '+collected+' / '+total+(world.sprout?' · Rescue '+Number(rescued)+'/1':'');if(tracker){const announcement=$('starCountAnnouncement'),value=collected+' of '+total+' stars collected';if(announcement.textContent!==value){const countEl=$('starCollected'),totalEl=$('starTotal'),glow=$('counterGlow'),advanced=Number(totalEl.textContent)===total&&Number(countEl.textContent)<collected;countEl.textContent=collected;totalEl.textContent=total;announcement.textContent=value;tracker.dataset.complete=String(total>0&&collected===total);if(advanced&&glow?.animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){glow.getAnimations?.().forEach(a=>a.cancel());glow.animate([{filter:'brightness(1)'},{filter:'brightness(1.25)',offset:.27},{filter:'brightness(1)'}],{duration:540,easing:'ease-out'});}}}}let visibleRoom=-1,roomChanged=0;function follow(){if(!world.newIsland){cx=clamp(x-VW/2,0,Math.max(0,WW-VW));cy=clamp(y-VH/2,0,Math.max(0,WH-VH));}if(world.newIsland){const i=world.rooms.findIndex(group=>group.some(([a,b,w,h])=>x>=a&&x<=a+w&&y>=b&&y<=b+h));if(i>=0&&i!==visibleRoom){visibleRoom=i;roomChanged=elapsed;} $('region').textContent=world.name;$('stageNumber').textContent='· '+(window.ISLAND_STAGES_V56.indexOf(world)+1)+' / 15';return;}const regions=world.regions||[];const index=regions.reduce((n,r,i)=>r[0]<=x?i:n,-1);$('region').textContent=regions[index]?.[1]||$('course').selectedOptions[0]?.textContent||'Adventure';$('stageNumber').textContent=regions.length?'· '+(Math.max(0,index)+1)+' / '+regions.length:'';}
function restart(){clearLook();window.stardustSprout.reset();playerFallTimer=0;window.biscuitPlayerEvent?.('respawned');$('nextIsland').hidden=true;visibleRoom=-1;cameraRoomV59=-2;window.biscuitReset?.();crystalLit=false;WW=world.width||1800;WH=world.height||640;rescued=savedRescue=false;passage=null;secretLock=null;ride=null;window.adventurePlatform?.(false);ferryClock=0;ferryLock=null;flight=null;padLock=null;effects.length=0;bloomStates.clear();bloomParticles.length=0;[x,y]=world.start;vx=vy=0;found.clear();saved.clear();activeCheckpoint=null;checkpoint=won=false;keys.clear();score();follow();$('status').textContent=world.sprout?'Find the lost Sprout, collect '+world.stars.length+' stars and bring it home.':world.secrets?'Find the hidden passages and collect eight stars.':'Collect eight stars and reach the nest.';$('message').textContent=''}
let biscuitLossId=0;let playerFallTimer=0;function respawn(){window.stardustSprout.reset();window.biscuitPlayerEvent?.('fell');playerFallTimer=.84;window.biscuitFall?.(++biscuitLossId);if(!checkpoint)crystalLit=false;rescued=savedRescue;passage=null;secretLock=null;ride=null;window.adventurePlatform?.(false);ferryLock=null;flight=null;padLock=null;effects.length=0;[x,y]=checkpoint?(activeCheckpoint||world.checkpoint):world.start;vx=vy=0;found=new Set(saved);keys.clear();score();follow();say(checkpoint?'Returned to checkpoint':'Try again, little star')}
function resize(){const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;scale=Math.max(b.width/WW,b.height/WH,Math.min(b.width/360,b.height/290));VW=b.width/scale;VH=b.height/scale;const d=Math.min(2,devicePixelRatio||1);canvas.width=Math.round(b.width*d);canvas.height=Math.round(b.height*d);follow();if(world.newIsland){cameraRoomV59=-2;roomCameraV59(1)}}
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
function controls(){$('cal').setAttribute('aria-label',enabled?'Calibrate':'Enable tilt');$('cal').title=enabled?'Calibrate':'Enable tilt';$('motion').textContent=enabled?'Disable tilt':'Enable phone tilt';$('pad').hidden=!$('arrows').checked}
async function toggle(){if(enabled){window.removeEventListener('deviceorientation',orient);enabled=false;neutral=raw=null;tilt=[0,0];needsCal=false}else{try{if(!window.DeviceOrientationEvent)throw Error();if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error();enabled=true;neutral=raw=null;tilt=[0,0];needsCal=false;window.addEventListener('deviceorientation',orient);say('Hold comfortably to calibrate')}catch{say('Tilt unavailable. Use arrows.')}}controls()}
$('cal').onclick=e=>{e.stopPropagation();if($('courseDialog').open||$('dialog').open)return;if(!enabled)return toggle();if(raw){neutral=raw.slice();needsCal=false;tilt=[0,0];vx=vy=0;say('Calibrated')}else say('Waiting for motion readings')};$('motion').onclick=toggle;$('arrows').onchange=controls;$('reverse').onchange=()=>{tilt=[0,0];vx=vy=0};$('restart').onclick=()=>{if(lookLocked())return;const k=$('course').value;delete progress.checkpoints[k];if(progress.finished===k)progress.finished=null;progress.course=k;writeProgress();restart();};$('nextIsland').onclick=()=>{const n=islandsList.indexOf(world)+1;if(n>0&&n<islandsList.length)loadCourseProgress(islandCourse(n),true);};window.ISLAND_STAGES_V56.forEach((stage,i)=>{courses[i===0?'islands':'islands'+(i+1)]=stage;});$('course').onchange=()=>loadCourseProgress($('course').value,true);
// Save only logical progress. Never save a position in a gap, mid-jump, or on a moving platform.
const progressKey='adventure.starflower-preview.v103';
const islandsList=window.ISLAND_STAGES_V56;
const islandCourse=i=>i===0?'islands':'islands'+(i+1);
const validCourse=k=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(courses,k);
const progress={course:null,checkpoints:Object.create(null),finished:null,updated:0};
const backupName='ohanaStardustStarflowerPreview103';
function cleanSnapshot(v){
 return v&&typeof v==='object'&&Number.isInteger(v.checkpoint)&&Array.isArray(v.stars)
  ? {checkpoint:v.checkpoint,stars:v.stars.slice(0,128),rescued:v.rescued===true,crystalLit:v.crystalLit===true} : null;
}
function readProgressBackup(){
 try{
  const c=document.cookie.split('; ').find(x=>x.startsWith(backupName+'='));
  return c?JSON.parse(decodeURIComponent(c.slice(backupName.length+1))):null;
 }catch{return null;}
}
try{
 const p=JSON.parse(localStorage.getItem(progressKey)||'null');
 if(p&&typeof p==='object'){
  progress.course=validCourse(p.course)?p.course:null;
  progress.updated=Number.isSafeInteger(p.updated)&&p.updated>=0?p.updated:0;
  if(p.checkpoints&&typeof p.checkpoints==='object')for(const [k,v] of Object.entries(p.checkpoints)){
   const clean=cleanSnapshot(v);
   if(validCourse(k)&&clean)progress.checkpoints[k]=clean;
  }
  if(p.finished===islandCourse(islandsList.length-1))progress.finished=p.finished;
 }
}catch{}
const progressBackup=readProgressBackup();
if(progressBackup&&validCourse(progressBackup.course)&&Number.isSafeInteger(progressBackup.updated)
   &&(!progress.course||progressBackup.updated>progress.updated)){
 progress.course=progressBackup.course;progress.updated=progressBackup.updated;
 const snap=cleanSnapshot(progressBackup.active);
 if(snap)progress.checkpoints[progress.course]=snap;else delete progress.checkpoints[progress.course];
 progress.finished=progressBackup.finished===islandCourse(islandsList.length-1)?progressBackup.finished:null;
}
function writeProgress(){
 progress.updated=Math.max(Date.now(),progress.updated+1);
 let written=false;
 try{localStorage.setItem(progressKey,JSON.stringify(progress));written=true;}catch{}
 // A small first-party backup can survive when one storage mechanism fails.
 // Scope it to the game, and never store identifiers or send saves to an account.
 try{
  if(validCourse(progress.course)){
   const path=new URL('.',location.href).pathname;
   const val=encodeURIComponent(JSON.stringify({course:progress.course,updated:progress.updated,active:progress.checkpoints[progress.course]||null,finished:progress.finished}));
   if(val.length<3000){
    document.cookie=backupName+'='+val+'; Path='+path+'; Max-Age=31536000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');
    if(readProgressBackup()?.updated===progress.updated)written=true;
   }
  }
 }catch{}
 return written;
}
function requestedIsland(){
 try{
  const v=new URL(location.href).searchParams.get('stage');
  if(!v||!/^\d{1,2}$/.test(v))return null;
  const i=Number(v)-1;
  return i>=0&&i<islandsList.length?islandCourse(i):null;
 }catch{return null;}
}
function saveCheckpointProgress(){
 if(!checkpoint||!activeCheckpoint)return;
 const at=(world.checkpoints||[world.checkpoint]).indexOf(activeCheckpoint);
 const k=$('course').value;
 if(at<0||!validCourse(k))return;
 progress.course=k;
 progress.checkpoints[k]={checkpoint:at,stars:[...saved],rescued:savedRescue,crystalLit};
 writeProgress();
}
function loadCourseProgress(key,remember=false){
 const k=validCourse(key)?key:'islands';
 $('course').value=k;
 world=courses[k];
 restart();
 const snapshot=progress.checkpoints[k];
 if(snapshot){
  const p=(world.checkpoints||[world.checkpoint])[snapshot.checkpoint];
  if(p){
   [x,y]=p;
   checkpoint=true;activeCheckpoint=p;
   found=new Set(snapshot.stars.filter(i=>Number.isInteger(i)&&i>=0&&i<world.stars.length));
   saved=new Set(found);rescued=savedRescue=!!world.sprout&&snapshot.rescued===true;
   crystalLit=world===caverns&&snapshot.crystalLit===true;
   score();follow();
  }
 }
 if(progress.finished===k&&!remember){
  [x,y]=world.goal;won=true;rescued=!!world.sprout;
  found=new Set(world.stars.map((_,i)=>i));
  $('status').textContent='Stardust Islands complete!';
  score();follow();
 }
 if(remember){progress.course=k;if(progress.finished===k)progress.finished=null;writeProgress();}
 resize();
}
function saveStageClear(){
 const k=$('course').value, i=islandsList.indexOf(world);
 if(i<0)return;
 delete progress.checkpoints[k];
 progress.course=i+1<islandsList.length?islandCourse(i+1):k;
 if(i===islandsList.length-1)progress.finished=k;
 writeProgress();
}

let pendingCourse='';function showCourseChoices(){pendingCourse=$('course').value;const choices=$('courseChoices');choices.replaceChildren();for(const option of $('course').options){const b=document.createElement('button');b.type='button';b.textContent=option.textContent;b.dataset.course=option.value;b.setAttribute('aria-pressed',String(option.value===pendingCourse));b.onclick=e=>{e.stopPropagation();pendingCourse=option.value;for(const item of choices.children)item.setAttribute('aria-pressed',String(item.dataset.course===pendingCourse))};choices.append(b)}}$('courseOpen').onclick=e=>{e.stopPropagation();if(lookLocked())return;if($('courseDialog').open)return;paused=true;keys.clear();vx=vy=0;showCourseChoices();$('courseDialog').showModal()};$('courseDone').onclick=e=>{e.stopPropagation();const changed=pendingCourse!==$('course').value;if(changed){$('course').value=pendingCourse;$('course').dispatchEvent(new Event('change'))}$('courseDialog').close()};$('courseDialog').onclose=()=>{paused=false;keys.clear();vx=vy=0};$('settings').onclick=()=>{if(lookLocked())return;paused=true;keys.clear();vx=vy=0;$('dialog').showModal()};$('done').onclick=()=>$('dialog').close();$('dialog').onclose=()=>{paused=false;keys.clear();vx=vy=0};
function layout(){resize();const a=angle(),l=matchMedia('(orientation:landscape)').matches;if(a!==lastAngle||l!==lastLandscape){lastAngle=a;lastLandscape=l;vx=vy=0;keys.clear();tilt=[0,0];if(enabled){needsCal=true;raw=neutral=null;say('Phone rotated. Tap Calibrate.')}}}window.addEventListener('resize',layout);window.addEventListener('orientationchange',layout);window.visualViewport?.addEventListener('resize',layout);screen.orientation?.addEventListener?.('change',layout);
const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',a:'left',s:'down',d:'right'};$('jumpButton').addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  e.preventDefault();
  startManualJump();
});
$('jumpButton').addEventListener('click', e => {
  if (e.detail === 0) startManualJump();
});
window.addEventListener('keydown',e=>{
  if (e.code === 'Space' && !e.target.closest?.('button,input,select,textarea,[contenteditable]') && !paused) {
    e.preventDefault();
    if (!e.repeat) startManualJump();
  }
  if(!paused&&map[e.key]){e.preventDefault();keys.add(map[e.key])}});window.addEventListener('keyup',e=>keys.delete(map[e.key]));window.addEventListener('blur',()=>{keys.clear();vx=vy=0});document.querySelectorAll('[data-dir]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.dir)};for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(b.dataset.dir))});
function onHazard(px=x,py=y) {
  const within = ([a,b,w,h], margin=0) =>
    px>=a-margin && px<=a+w+margin && py>=b-margin && py<=b+h+margin;
  return (world.floorCells && !world.floorCells.some(rect=>within(rect,1))) ||
    (world.gaps || []).some(rect=>within(rect)) ||
    world.holes.some(point=>dist(px,py,point)<13);
}

function companionWalkable(px,py) {
  return px>=R && py>=R && px<=WW-R && py<=WH-R &&
    !onHazard(px,py) &&
    !world.walls.some(wall=>(world!==caverns || !crystalLit || wall[0]!==world.gate[0]) &&
      wallDist(px,py,wall)<R-2) &&
    (!world.newIsland || !islandScenerySolid(px,py,R-2));
}
function updateCompanion(dt) {
  if (!world.sprout || !rescued || paused || lookLocked() || won) return;
  window.stardustSprout.update(dt,{
    x,y,height:flight?42*Math.sin(Math.PI*flight.t):0,
    transit:flight?'jump':ride?'ferry':null, ferry:ride?.f, dock:ride?.from,
  },companionWalkable, point =>
    point.x>=cx-36 && point.x<=cx+VW+36 && point.y>=cy-36 && point.y<=cy+VH+36, ferry=>ferryPose(ferry,ferryClock));
}
function drawCompanion() {
  const [a,b] = world.sprout;
  const point = rescued ? window.stardustSprout.position() : {x:a,y:b,height:0};
  if (!point) return;
  if (!window.stardustSprout.draw(c,a,b,elapsed,rescued,x,y,cameraGroundY(),rearOn()?look.yaw:0) &&
      !art('sprout',point.x,point.y-point.height-12,44)) {
    star(point.x,point.y-point.height-12,9,'#c6b0f0');
  }
}
function startManualJump() {
  if (paused || lookLocked() || won || flight || ride || passage || playerFallTimer>0 || onHazard()) return;
  const [ax,ay]=cameraInput(keys.size?+keys.has('right')-+keys.has('left'):tilt[0],
     keys.size?+keys.has('down')-+keys.has('up'):tilt[1]);
  const input = Math.hypot(ax,ay);
  const speed = Math.hypot(vx,vy);
  const [dx,dy] = input>.08 ? [ax/input,ay/input] : speed>12 ? [vx/speed,vy/speed] : [0,0];
  const range = 96;
  const from = [x,y];
  let to = from;
  // Stop short of solid scenery and walls even when the landing beyond them is clear.
  for (let distance=3;distance<=range;distance+=3) {
    const tx = x+dx*distance, ty = y+dy*distance;
    if (tx<R || ty<R || tx>WW-R || ty>WH-R ||
        world.walls.some(wall=>(world!==caverns || !crystalLit || wall[0]!==world.gate[0]) &&
          wallDist(tx,ty,wall)<R) ||
        (world.newIsland && islandScenerySolid(tx,ty,R))) break;
    to = [tx,ty];
    if (!dx && !dy) break;
  }
  flight = {from,to,t:0,manual:true};
  vx=vy=0;
  window.biscuitPlayerEvent?.('jumpAccepted');
  window.adventureSfx?.('jump');
}

function advanceFlight(dt) {
  const f = flight;
  f.t = Math.min(1,f.t+dt/(f.manual ? .46 : .85));
  const t = f.t;
  x = f.from[0]+(f.to[0]-f.from[0])*t;
  y = f.from[1]+(f.to[1]-f.from[1])*t;
  vx=vy=0;
  if (t===1) {
    flight=null;
    if (f.manual && onHazard()) {
      respawn();
      return;
    }
    window.stardustScenery.land(world,x,y,elapsed);
    window.biscuitPlayerEvent?.('touchedGround');
    effect('sparkle',[x,y],.55,64);
    if (!f.manual) say('Safe landing!');
  }
  follow();
}
// Each ferry pauses at both docks and travels smoothly between them.
function ferryPose(f,time){const phase=((time%8)+8)%8;let t=phase<1.5?0:phase<4?(phase-1.5)/2.5:phase<5.5?1:1-(phase-5.5)/2.5;t=t*t*(3-2*t);return {x:f.south[0]+(f.north[0]-f.south[0])*t,y:f.south[1]+(f.north[1]-f.south[1])*t,dock:phase<1.5?'south':phase>=4&&phase<5.5?'north':null}}
function updateFerries(dt){
 ferryClock+=dt;
 if(ride){const pose=ferryPose(ride.f,ferryClock);window.adventurePlatform?.(!pose.dock);x=pose.x;y=pose.y;vx=vy=0;
 if(pose.dock&&pose.dock!==ride.from){const dest=ride.f[pose.dock];const landing=pose.dock==='north'?ride.f.landNorth:ride.f.landSouth;[x,y]=landing||[dest[0]+(pose.dock==='north'?42:-42),dest[1]];ferryLock=ride.f;ride=null;window.adventurePlatform?.(false);say('Safely across!');}
 follow();return true;}
 if(ferryLock&&dist(x,y,ferryLock.south)>72&&dist(x,y,ferryLock.north)>72)ferryLock=null;
 for(const f of world.ferries||[]){const pose=ferryPose(f,ferryClock);if(f!==ferryLock&&pose.dock&&Math.hypot(x-pose.x,y-pose.y)<24){ride={f,from:pose.dock};window.adventurePlatform?.(false);x=pose.x;y=pose.y;vx=vy=0;say('All aboard!');follow();return true;}}
 return false;
}
function drawFerries(){for(const f of world.ferries||[]){
 for(const [a,b] of [f.south,f.north]){glow(a,b,32,'#e1bf8580');c.strokeStyle='#cda972';c.lineWidth=2;c.beginPath();c.arc(a,b,23,0,Math.PI*2);c.stroke();c.fillStyle='#f6dfaf';c.font='11px system-ui';c.textAlign='center';void 0}
 const p=ferryPose(f,ferryClock);c.save();c.globalAlpha=.35;dot(p.x+3,p.y+5,28,'#080717');c.restore();
 c.save();c.translate(p.x,p.y);c.rotate(-Math.PI/2);const drawn=(world===islands||world.newIsland)&&islandSprite('cloudsea-crossing/enchanted-floating-platform.webp',0,0,74,Math.PI/2)||art('bridge',0,0,74);c.restore();if(!drawn){c.fillStyle='#b78b59';c.fillRect(p.x-29,p.y-24,58,48);c.strokeStyle='#6d4932';for(let j=-20;j<=20;j+=10){c.beginPath();c.moveTo(p.x-29,p.y+j);c.lineTo(p.x+29,p.y+j);c.stroke()}}
 }}
function updateSecrets(dt){if(world===caverns&&!crystalLit)return false;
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
 if(near){c.fillStyle='#e4c7ff';c.font='11px system-ui';c.textAlign='center';void 0;}
 }}
function step(dt){if(paused||lookLocked()||won){window.adventurePlatform?.(false);return;}if(flight){advanceFlight(dt);return;}if(updateSecrets(dt))return;if(updateFerries(dt))return;const gain=+$('gain').value/100,[ax,ay]=cameraInput(keys.size?+keys.has('right')-+keys.has('left'):tilt[0]*gain,keys.size?+keys.has('down')-+keys.has('up'):tilt[1]*gain);const wind=windAt(world,x,y),windScale=keys.size?1:Math.min(1,gain);vx=clamp((vx+(ax*450+wind[0]*windScale)*dt)*Math.exp(-2.8*dt),-175,175);vy=clamp((vy+(ay*450+wind[1]*windScale)*dt)*Math.exp(-2.8*dt),-175,175);const oldX=x,oldY=y;x+=vx*dt;y+=vy*dt;for(const [a,b,w,h] of world.walls){if(world===caverns&&crystalLit&&a===world.gate[0])continue;const dx=x-clamp(x,a,a+w),dy=y-clamp(y,b,b+h),d=Math.hypot(dx,dy);if(d<R&&d>0){const nx=dx/d,ny=dy/d;x+=nx*(R-d);y+=ny*(R-d);const v=vx*nx+vy*ny;if(v<0){if(v<-12){window.adventureSfx?.('bounce');window.biscuitPlayerEvent?.('obstacleBounce');}vx-=1.2*v*nx;vy-=1.2*v*ny}}}if(world===woodlands)collideScenery();if(world===islands)collideIsland();if(world.newIsland)collideNewIsland(oldX,oldY);if(world===caverns){for(const [a,b,r] of [...world.crystals,...caveDecor.map(([,a,b,s,r])=>[a,b,r])]){const dx=x-a,dy=y-b,d=Math.hypot(dx,dy),lim=r+R;if(d<lim){const nx=d>0?dx/d:1,ny=d>0?dy/d:0;x=a+nx*lim;y=b+ny*lim;const v=vx*nx+vy*ny;if(v<0){if(v<-12){window.adventureSfx?.('bounce');window.biscuitPlayerEvent?.('obstacleBounce');}vx-=1.2*v*nx;vy-=1.2*v*ny}}}if(!crystalLit&&dist(x,y,world.switch)<27){crystalLit=true;saveCheckpointProgress();effect('activation',world.switch,1,100);say('Crystal gate awakened!')}}if(x<R||x>WW-R){x=clamp(x,R,WW-R);vx*=-.25}if(y<R||y>WH-R){y=clamp(y,R,WH-R);vy*=-.25}if(padLock&&dist(x,y,padLock)>35)padLock=null;for(const p of world.pads||[]){if(padLock===p.at||dist(x,y,p.at)>=22)continue;flight={from:[x,y],to:p.land.slice(),t:0};padLock=p.at;vx=vy=0;effect('activation',p.at,.65,85);window.biscuitPlayerEvent?.('jumpAccepted');window.adventureSfx?.('jump');say('Stardust jump!');follow();return}if(onHazard()){respawn();return}for(let i=0;i<world.stars.length;i++)if(!found.has(i)&&dist(x,y,world.stars[i])<22){found.add(i);if(checkpoint){saved.add(i);saveCheckpointProgress();}effect('sparkle',world.stars[i],.7,82);score();window.adventureSfx?.('star');say('Stardust collected!')}const touchedCheckpoint=(world.checkpoints||[world.checkpoint]).find(p=>dist(x,y,p)<25);if(touchedCheckpoint&&activeCheckpoint!==touchedCheckpoint){activeCheckpoint=touchedCheckpoint;checkpoint=true;savedRescue=rescued;saved=new Set(found);saveCheckpointProgress();effect('activation',touchedCheckpoint,1.1,105);window.adventureSfx?.('checkpoint');say('Checkpoint saved!')}if(world.sprout&&!rescued&&dist(x,y,world.sprout)<28){rescued=true;window.stardustSprout.discover(world.sprout,x,y);if(checkpoint){savedRescue=true;saveCheckpointProgress();}effect('activation',world.sprout,1.0,100);score();$('status').textContent='Sprout rescued! Bring her home.';window.adventureSfx?.('sprout');say('You found the Sprout!')}if(dist(x,y,world.goal)<19){if(found.size===world.stars.length&&(!world.sprout||rescued)){won=true;saveStageClear();window.biscuitPlayerEvent?.('stageCleared');if(world.newIsland)$('nextIsland').hidden=window.ISLAND_STAGES_V56.indexOf(world)>=window.ISLAND_STAGES_V56.length-1;window.biscuitCelebrate?.();vx=vy=0;keys.clear();$('status').textContent=world.sprout?'Rescue complete! Sprout and '+world.stars.length+' stars safely home.':'Adventure complete! Eight stars safely home.';say('Biscuit did it!')}else if(msgTime<=0)say(found.size===world.stars.length?'Find the lost Sprout first!':(world.stars.length-found.size)+' stars still to find')}follow()}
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
function collideScenery(){for(const [a,b,r] of scenerySolids){const dx=x-a,dy=y-b,d=Math.hypot(dx,dy),limit=R+r;if(d>=limit)continue;const nx=d>1e-6?dx/d:1,ny=d>1e-6?dy/d:0;x=a+nx*limit;y=b+ny*limit;const v=vx*nx+vy*ny;if(v<0){if(v<-12){window.adventureSfx?.('bounce');window.biscuitPlayerEvent?.('obstacleBounce');}vx-=1.12*v*nx;vy-=1.12*v*ny}}}
function woodlandWall(a,b,w,h){const vertical=h>w,len=vertical?h:w;c.save();c.beginPath();c.rect(a,b,w,h);c.clip();c.fillStyle='#57475c';c.fillRect(a,b,w,h);c.restore();const k='starlight-ravine/mossy-boulders.webp';for(let t=0;t<len;t+=20){const s=Math.min(30,len-t+10),px=vertical?a+w/2:a+t+s/2,py=vertical?b+t+s/2:b+h/2;scenerySprite(k,px,py,s,vertical?Math.PI/2:0)}}
function woodlandHole(p){const [a,b]=p;const g=c.createRadialGradient(a-2,b-3,3,a,b,23);g.addColorStop(0,'#100e20');g.addColorStop(.48,'#171323');g.addColorStop(.67,'#30263a');g.addColorStop(.83,'#706477');g.addColorStop(1,'#70647700');dot(a,b,23,g);for(let i=0;i<8;i++){const t=i*Math.PI/4+.2;scenerySprite('starlight-ravine/mossy-boulders.webp',a+Math.cos(t)*18,b+Math.sin(t)*18,12,t)}}
const vegetationV33=window.WOODLAND_VEGETATION_V33||{rigs:{},assets:{}};
const vegetationRigsV33=Object.fromEntries(Object.entries(vegetationV33.rigs).map(([name,rig])=>[name,{...rig,images:rig.drawOrder.map(part=>{const im=new Image();im.src=vegetationV33.assets[rig.layers[part].file];return im})}]));
function drawVegetationV33(name,a,b,size){const f=vegetationRigsV33[name];if(!f||!f.images.every(im=>im.complete&&im.naturalWidth===f.canvasPx[0]&&im.naturalHeight===f.canvasPx[1]))return false;if(a+size<cx||a-size>cx+VW||b+size<cy||b-size>cy+VH)return true;const [w,h]=f.canvasPx,sc=size/Math.max(w,h);c.save();c.translate(a-w*sc/2,b-h*sc/2);c.scale(sc,sc);for(let i=0;i<f.drawOrder.length;i++){const part=f.drawOrder[i],spec=f.layers[part],im=f.images[i];c.save();if(spec.pivotPx&&!spec.static){const [px,py]=spec.pivotPx;c.translate(px,py);c.rotate((spec.maxSwayDegrees||0)*Math.PI/180*Math.sin(elapsed*1.35+a*.017+i*.8));c.translate(-px,-py)}c.drawImage(im,0,0);if(part.includes('cap')&&name.includes('mushrooms')){const near=Math.max(0,1-Math.hypot(x-a,y-b)/(size*.5+85)),pulse=.16+.13*Math.sin(elapsed*1.5+i);c.globalAlpha=(pulse+near*.35);c.globalCompositeOperation='screen';c.drawImage(im,0,0)}c.restore()}c.restore();return true;}
function sceneryDecor(){for(const [,n,a,b,size] of decorations){if(n!=='firefly-motes')sceneryShadowV35(a,b,size*(solidFactors[n]||.30))}for(const [i,n,x,y,s] of decorations){if(drawVegetationV33(n,x,y,s))continue;scenerySprite(regionsArt[i]+'/'+n+'.webp',x,y,s,0,n==='firefly-motes'?.65:1)}}
function sceneryGap(a,b,w,h,water){if(water){const k='silverwater-crossing/magical-river-water.webp';if(sceneryReady(k)){c.save();c.beginPath();c.rect(a,b,w,h);c.clip();for(let y=b;y<b+h;y+=w*.5)c.drawImage(scenery[k],a,y,w,w*.5);c.restore()}}
const folder=water?'silverwater-crossing/':'starlight-ravine/',names=water?['upper-riverbank','lower-riverbank']:['lavender-cliff-edge','geode-cliff-edge'];
for(let i=0;i<2;i++){const k=folder+names[i]+'.webp',edge=i?a+w:a;for(let y=b+64;y<b+h;y+=128)scenerySprite(k,edge,y,130,i?Math.PI/2:-Math.PI/2)}}

const caveFiles=["crystal-entrance/amethyst-crystal-cluster.webp","crystal-entrance/cavern-wall-corner.webp","crystal-entrance/cavern-wall-end.webp","crystal-entrance/cavern-wall-straight.webp","crystal-entrance/ground.webp","crystal-entrance/turquoise-crystal-cluster.webp","crystal-nursery/amethyst-geode.webp","crystal-nursery/ground.webp","crystal-nursery/lavender-crystal-bloom.webp","crystal-nursery/moonlit-succulent.webp","crystal-nursery/turquoise-cavern-fern.webp","crystal-nursery/turquoise-luminous-mushrooms.webp","echo-chasm/crystal-chasm-edge-corner.webp","echo-chasm/crystal-chasm-edge-straight.webp","echo-chasm/deep-basalt-pit.webp","echo-chasm/ground.webp","echo-chasm/midnight-luminous-mushroom.webp","echo-chasm/round-rocky-pit.webp","echo-chasm/turquoise-veined-enchanted-rock.webp","moonstone-refuge/ground.webp","moonstone-refuge/lavender-luminous-mushrooms.webp","moonstone-refuge/moonstone-cluster.webp","moonstone-refuge/sprout-sanctuary.webp","resonance-hall/crystal-gate.webp","resonance-hall/crystal-switch-activated.webp","resonance-hall/crystal-switch-inactive.webp","resonance-hall/gold-veined-enchanted-rock.webp","resonance-hall/ground.webp","underground-lake/glowing-water-pool.webp","underground-lake/glowing-water-tile.webp","underground-lake/gold-flowered-lily-pads.webp","underground-lake/ground.webp","underground-lake/lake-shore-crescent.webp","underground-lake/riverbank-bend.webp","underground-lake/riverbank-straight.webp","underground-lake/turquoise-water-ripples.webp"];const caveArt={};for(const file of caveFiles){const im=new Image();im.src='./cavern-art/'+file;caveArt[file]=im}
const caveRegions=['crystal-entrance','echo-chasm','resonance-hall','moonstone-refuge','underground-lake','crystal-nursery'];
function caveReady(k){return !!(caveArt[k]?.complete&&caveArt[k].naturalWidth)}
function caveSprite(k,x,y,size,angle=0){if(!caveReady(k))return false;if(x+size<cx||x-size>cx+VW||y+size<cy||y-size>cy+VH)return true;const im=caveArt[k],s=size/Math.max(im.naturalWidth,im.naturalHeight);c.save();c.translate(x,y);c.rotate(angle);c.drawImage(im,-im.naturalWidth*s/2,-im.naturalHeight*s/2,im.naturalWidth*s,im.naturalHeight*s);c.restore();return true}
let caveGroundCache=null;
function caveGround(){if(!caveGroundCache&&caveRegions.every(n=>caveReady(n+'/ground.webp'))){const layer=document.createElement('canvas');layer.width=caverns.width;layer.height=WH;const g=layer.getContext('2d');const tile=document.createElement('canvas');tile.width=layer.width;tile.height=WH;const q=tile.getContext('2d',{willReadFrequently:true});const pixels=caveRegions.map(n=>{q.clearRect(0,0,tile.width,WH);q.fillStyle='#231e37';q.fillRect(0,0,tile.width,WH);q.fillStyle=q.createPattern(caveArt[n+'/ground.webp'],'repeat');q.fillRect(0,0,tile.width,WH);return q.getImageData(0,0,tile.width,WH).data});const image=g.createImageData(layer.width,WH),out=image.data;for(let y=0;y<WH;y++)for(let x=0,i=0;x<layer.width;x++){while(i+1<caveRegions.length&&x>=caverns.regions[i+1][0]+132)i++;const off=(y*layer.width+x)*4,t=i+1<caveRegions.length?blendWeight(x,y,caverns.regions[i+1][0],i+1):0,a=pixels[i],b=pixels[Math.min(i+1,pixels.length-1)];for(let k=0;k<3;k++)out[off+k]=Math.round(a[off+k]*(1-t)+b[off+k]*t);out[off+3]=255}g.putImageData(image,0,0);caveGroundCache=layer}if(caveGroundCache){c.drawImage(caveGroundCache,0,0);return true}return false}
const caveCrystalSprites=['echo-chasm/turquoise-veined-enchanted-rock.webp','echo-chasm/midnight-luminous-mushroom.webp','crystal-entrance/amethyst-crystal-cluster.webp','resonance-hall/gold-veined-enchanted-rock.webp','moonstone-refuge/moonstone-cluster.webp','moonstone-refuge/lavender-luminous-mushrooms.webp','crystal-entrance/turquoise-crystal-cluster.webp','crystal-nursery/turquoise-luminous-mushrooms.webp','crystal-nursery/lavender-crystal-bloom.webp','crystal-nursery/amethyst-geode.webp'];
const caveDecor=[['crystal-entrance/amethyst-crystal-cluster.webp',105,85,100,30],['crystal-entrance/turquoise-crystal-cluster.webp',310,565,90,27],['echo-chasm/midnight-luminous-mushroom.webp',420,85,85,27],['resonance-hall/gold-veined-enchanted-rock.webp',1050,550,105,32],['moonstone-refuge/sprout-sanctuary.webp',1520,575,130,42],['crystal-nursery/moonlit-succulent.webp',2850,95,100,32],['crystal-nursery/turquoise-cavern-fern.webp',3100,90,95,30],['crystal-nursery/turquoise-luminous-mushrooms.webp',3340,540,95,30]];
function caveWall(a,b,w,h){const vertical=h>w,len=vertical?h:w,gate=a===caverns.gate[0],k=gate?'resonance-hall/crystal-gate.webp':'crystal-entrance/cavern-wall-straight.webp';if(gate&&crystalLit)return;const im=caveArt[k];if(!caveReady(k)){c.fillStyle=gate?'#ba87e3':'#6b578a';c.fillRect(a,b,w,h);return}const segment=gate?96:80;for(let t=0;t<len;t+=segment){const s=Math.min(segment,len-t);c.save();c.translate(vertical?a+w/2:a+t+s/2,vertical?b+t+s/2:b+h/2);if(vertical)c.rotate(Math.PI/2);c.drawImage(im,-s/2,-(gate?32:26)/2,s,gate?32:26);c.restore()}}
function caveGap(a,b,w,h,water){const k=water?'underground-lake/glowing-water-tile.webp':null;if(k&&caveReady(k)){c.save();c.beginPath();c.rect(a,b,w,h);c.clip();const im=caveArt[k];for(let y=b;y<b+h;y+=w)c.drawImage(im,a,y,w,w);c.restore()}const edge=water?'underground-lake/riverbank-straight.webp':'echo-chasm/crystal-chasm-edge-straight.webp';for(let i=0;i<2;i++)for(let y=b+40;y<b+h;y+=80)caveSprite(edge,i?a+w:a,y,85,i?Math.PI/2:-Math.PI/2);}
function caveHole(p,i){const k=i%2?'echo-chasm/deep-basalt-pit.webp':'echo-chasm/round-rocky-pit.webp';if(!caveSprite(k,...p,44)){dot(...p,18,'#6d567e');dot(...p,14,'#100d1c')}}
function cavernCrystal(a,b,r){glow(a,b,r*2,'#b67aff55');for(let i=0;i<3;i++){const ang=(i-1)*.7;c.save();c.translate(a+(i-1)*r*.43,b);c.rotate(ang);c.beginPath();c.moveTo(0,-r);c.lineTo(r*.48,-r*.25);c.lineTo(r*.4,r*.55);c.lineTo(-r*.4,r*.55);c.lineTo(-r*.48,-r*.25);c.closePath();const g=c.createLinearGradient(-r/2,0,r/2,0);g.addColorStop(0,'#483676');g.addColorStop(.5,'#d9b5fc');g.addColorStop(1,'#7750a9');c.fillStyle=g;c.fill();c.strokeStyle='#d6bbef';c.lineWidth=1;c.stroke();c.restore()}}
const caveBundleV34=window.CAVERNS_V34||{};
function caveRigsV34(section){const b=caveBundleV34[section]||{rigs:{},assets:{}};return Object.fromEntries(Object.entries(b.rigs).map(([name,rig])=>{const order=rig.runtimeLayers||rig.drawOrder;return [name,{...rig,drawOrder:order,images:order.map(part=>{const im=new Image(),v=rig.layers[part];im.src=b.assets[typeof v==='string'?v:v.file];return im})}]}))}
const caveSceneryV34=caveRigsV34('scenery'),caveCreaturesV34=caveRigsV34('creatures'),caveEffectsV34=caveRigsV34('effects');
const caveSceneryByPathV34=Object.fromEntries(Object.values(caveSceneryV34).map(f=>[f.gameSource,f]));
const caveHaloByPathV34=Object.fromEntries(Object.values(caveEffectsV34).filter(f=>f.runtimeLayers&&f.approvedSource).map(f=>[f.approvedSource.replace(/\.png$/,'.webp'),f]));
function caveRigReadyV34(f){return !!f&&f.images.every(im=>im.complete&&im.naturalWidth===f.canvasPx[0]&&im.naturalHeight===f.canvasPx[1])}
function caveOpacityV34(keys,t){const q=Math.max(0,Math.min(1,t))*(keys.length-1),i=Math.min(keys.length-2,Math.floor(q));return keys[i]+(keys[i+1]-keys[i])*(q-i)}
function caveAnimatedSceneryV34(k,a,b,size){const f=caveSceneryByPathV34[k];if(!caveRigReadyV34(f))return caveSprite(k,a,b,size);if(a+size<cx||a-size>cx+VW||b+size<cy||b-size>cy+VH)return true;const [w,h]=f.canvasPx,sc=size/Math.max(w,h);c.save();c.translate(a-w*sc/2,b-h*sc/2);c.scale(sc,sc);for(let i=0;i<f.drawOrder.length;i++){const part=f.drawOrder[i],spec=f.layers[part],im=f.images[i];c.save();if(spec.pivotPx&&spec.maxSwayDegrees){const [px,py]=spec.pivotPx;c.translate(px,py);c.rotate(spec.maxSwayDegrees*Math.PI/180*Math.sin(elapsed*1.2+a*.017+i*.8));c.translate(-px,-py)}if(spec.opacityRange){const [lo,hi]=spec.opacityRange,t=.5+.5*Math.sin(2*Math.PI*(elapsed/(spec.pulseSeconds||5)+(spec.phaseTurns||0))+a*.01);c.globalAlpha=lo+(hi-lo)*t}c.drawImage(im,0,0);c.restore()}const halo=caveHaloByPathV34[k];if(caveRigReadyV34(halo)&&halo.canvasPx[0]===w&&halo.canvasPx[1]===h){for(let i=0;i<halo.drawOrder.length;i++){const part=halo.drawOrder[i],period=(halo.periodSeconds[0]+halo.periodSeconds[1])/2,t=(elapsed/period+(halo.phaseTurns?.[part]||0)+a*.003)%1;c.globalAlpha=.65*caveOpacityV34(halo.opacityKeyframes,t);c.drawImage(halo.images[i],0,0)}}c.restore();return true;}
const caveRoutesV34=[['shard',105,450,170,475,0],['gecko',730,420,790,415,2],['pebble',1080,440,1140,455,1],['shard',1510,110,1565,125,3],['gecko',1910,110,1960,115,1],['pebble',2430,425,2490,440,2],['shard',2780,350,2820,345,3],['gecko',3200,390,3260,395,0]];
function caveEffectV34(name,a,b,size,t,scale=1){const f=caveEffectsV34[name];if(!caveRigReadyV34(f))return;const [w,h]=f.canvasPx,sc=size*scale/Math.max(w,h);c.save();c.translate(a,b);c.rotate((f.rotationDegrees||0)*Math.PI/180*Math.sin(t*Math.PI*2));c.globalAlpha=caveOpacityV34(f.opacityKeyframes||[0,1,0],t);for(const im of f.images)c.drawImage(im,-w*sc/2,-h*sc/2,w*sc,h*sc);c.restore()}
function caveAtmosphereV34(){drawAmbientV31(caveRoutesV34,caveCreaturesV34);const moth=caveCreaturesV34.moth;if(caveRigReadyV34(moth)){for(const [a,b,phase] of [[235,160,0],[1200,100,2],[1770,470,4],[3050,250,6]]){const px=a+22*Math.sin(elapsed*.65+phase),py=b+12*Math.cos(elapsed*.85+phase);if(px<cx-40||px>cx+VW+40||py<cy-40||py>cy+VH+40)continue;const [w,h]=moth.canvasPx,sc=90*moth.suggestedVisibleHeightRelativeToBiscuit/h;c.save();c.translate(px,py);c.scale(sc,sc);c.translate(-w/2,-h/2);for(let i=0;i<moth.drawOrder.length;i++){const spec=moth.layers[moth.drawOrder[i]];c.save();if(spec.pivotPx&&spec.suggestedLimitDegrees){const [jx,jy]=spec.pivotPx;c.translate(jx,jy);c.rotate(spec.suggestedLimitDegrees*Math.PI/180*Math.sin(elapsed*5+phase+2*Math.PI*(spec.phaseTurns||0)));c.translate(-jx,-jy)}c.drawImage(moth.images[i],0,0);c.restore()}c.restore()}}for(let a=Math.floor(cx/155)*155;a<cx+VW+155;a+=155)for(let b=Math.floor(cy/170)*170;b<cy+VH+170;b+=170){const i=Math.abs(Math.floor(a/155)*7+Math.floor(b/170)*3),t=(elapsed/8+i*.137)%1;const px=a+50+13*Math.sin(t*Math.PI*2+i),py=b+50-25*t;if(px<0||py<0||px>world.width||py>WH)continue;caveEffectV34(['dust-amethyst','dust-gold','dust-violet-cluster'][i%3],px,py,19,t)}}
function caveWaterV34(a,b,w,h){c.save();c.beginPath();c.rect(a,b,w,h);c.clip();for(let i=0;i<5;i++){const px=a+w*(.22+.56*((i*7)%5)/4),py=b+h*(i+.65)/5,t=(elapsed/4.5+i*.213)%1;if(t<.27)caveEffectV34(i%2?'droplet-violet':'droplet-turquoise',px,py-45*(1-t/.27),13,t/.27);else{const p=(t-.27)/.73;caveEffectV34('lake-ripple',px,py,50,p,.64+.62*p)}}c.restore()}
function drawCaverns(){c.fillStyle='#231e37';c.fillRect(cx,cy,VW,VH);caveGround();for(const [a,b,r] of world.crystals)sceneryShadowV35(a,b,r);for(const [,a,b,,r] of caveDecor)sceneryShadowV35(a,b,r);world.crystals.forEach(([a,b,r],i)=>{if(!caveAnimatedSceneryV34(caveCrystalSprites[i%caveCrystalSprites.length],a,b,r*2.7))cavernCrystal(a,b,r)});for(const [k,a,b,s] of caveDecor)caveAnimatedSceneryV34(k,a,b,s);caveAtmosphereV34();const [a,b]=world.switch;glow(a,b,55,crystalLit?'#81e6ca70':'#b68aee70');if(!caveSprite('resonance-hall/crystal-switch-'+(crystalLit?'activated':'inactive')+'.webp',a,b,64)){dot(a,b,26,'#654987');star(a,b,18,crystalLit?'#aeffe2':'#e3c5ff')}c.fillStyle='#ead5ff';c.font='12px system-ui';c.textAlign='center';void 0}
function windAt(w,x,y){let fx=0,fy=0;for(const [a,b,ww,hh,dx,dy] of w.winds||[]){if(x<a||x>a+ww||y<b||y>b+hh)continue;const edge=Math.min(1,(x-a)/24,(a+ww-x)/24,(y-b)/24,(b+hh-y)/24);fx+=dx*edge;fy+=dy*edge}return [fx,fy]}
const islandArt={};for(const k of ["celestial-refuge/celestial-sprout-sanctuary.webp","celestial-refuge/ground.webp","celestial-refuge/hex-storybook-npc.webp","celestial-refuge/island-edge-curved.webp","celestial-refuge/luminous-moonbells.webp","celestial-refuge/starbud-shrub.webp","cloudsea-crossing/cloudsea-tile.webp","cloudsea-crossing/enchanted-floating-platform.webp","cloudsea-crossing/ground.webp","cloudsea-crossing/lavender-stardust-motes.webp","cloudsea-crossing/turquoise-glow-flowers.webp","cloudshore-landing/gold-veined-boulder.webp","cloudshore-landing/golden-starflowers.webp","cloudshore-landing/ground.webp","cloudshore-landing/island-edge-outer-corner.webp","cloudshore-landing/island-edge-straight.webp","cloudshore-landing/smooth-stone-cluster.webp","cloudshore-landing/starleaf-tree.webp","sky-sprout-garden/celestial-seedlings.webp","sky-sprout-garden/celestial-unicorn.webp","sky-sprout-garden/crescent-garden-barrier.webp","sky-sprout-garden/glass-petal-succulent.webp","sky-sprout-garden/ground.webp","sky-sprout-garden/luminous-star-shoot.webp","starlight-leap/golden-stardust-motes.webp","starlight-leap/ground.webp","starlight-leap/moonstone-boulder.webp","starlight-leap/rubble-ridge-barrier.webp","starlight-leap/small-floating-islet.webp","windwhisper-terraces/enchanted-stone-barrier.webp","windwhisper-terraces/ground.webp","windwhisper-terraces/island-edge-inner-corner.webp","windwhisper-terraces/island-edge-narrow.webp","windwhisper-terraces/lavender-fern.webp","windwhisper-terraces/wind-east-frames.webp","windwhisper-terraces/windswept-celestial-tree.webp"]){const im=new Image();im.src='./island-art/'+k;islandArt[k]=im}
for(const k of ["characters/biscuit-storybook.webp","characters/dex-storybook.webp","characters/geny-storybook.webp","characters/ninja-storybook.webp","characters/toast-storybook.webp"]){const im=new Image();im.src='./island-art/'+k;islandArt[k]=im}
const islandCrew=[['characters/geny-storybook.webp',205,220,124,.5,.91,12],['characters/dex-storybook.webp',800,580,124,.52,.91,13],['characters/ninja-storybook.webp',1860,220,124,.5,.91,13],['characters/biscuit-storybook.webp',2980,190,90,.51,.85,22],['characters/toast-storybook.webp',3380,235,83,.58,.85,19]];
function groundShadow(x,y,rx,ry,opacity=.32){if(x+rx*2<cx||x-rx*2>cx+VW||y+ry*2<cy||y-ry*2>cy+VH)return;c.save();c.translate(x,y);c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(9,10,29,'+opacity+')');g.addColorStop(.48,'rgba(9,10,29,'+(opacity*.8)+')');g.addColorStop(1,'rgba(9,10,29,0)');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()}
const characterLayersV29 = Object.entries({"biscuit":{"width":512,"height":450,"anchor":[0.51,0.85],"layers":[["stardust-tail",124,224,2,0.95],["ear-far",417,77,2.5,1.7],["ear-near",298,147,2.5,1.9],["body",0,0,0,0]]},"toast":{"width":512,"height":425,"anchor":[0.58,0.85],"layers":[["tail",169,271,2,1.05],["wing-far",292,197,1.8,1.8],["wing-near",253,211,2.1,1.8],["body",0,0,0,0]]}}).map(([name,spec])=>({name,...spec,images:spec.layers.map(([part])=>{const im=new Image();const src=(window.STARDUST_CHARACTERS_V29||{})[name+'/'+part+'.png'];if(src)im.src=src;return im;})}));
function layeredCharacterV29(k,x,y,size){const f=characterLayersV29.find(q=>k==='characters/'+q.name+'-storybook.webp');if(!f||!f.images.every(im=>im.complete&&im.naturalWidth===f.width&&im.naturalHeight===f.height))return false;const scale=size/Math.max(f.width,f.height),w=f.width*scale,h=f.height*scale,left=x-f.anchor[0]*w,top=y-f.anchor[1]*h;groundShadow(x+8,y+6,Math.max(17,w*.52),Math.max(9,w*.23),.58);groundShadow(x+2,y+1,Math.max(9,w*.30),Math.max(5,w*.12),.65);for(let i=0;i<f.layers.length;i++){const [part,px,py,deg,rate]=f.layers[i],im=f.images[i];if(!deg){c.drawImage(im,left,top,w,h);continue;}const phase=part.endsWith('far')?.35:0;const wave=part.startsWith('ear')?Math.sin(elapsed*rate+phase)*Math.pow(.5+.5*Math.cos(elapsed*.75+phase),3):Math.sin(elapsed*rate+phase);c.save();c.translate(left+px*scale,top+py*scale);c.rotate(deg*Math.PI/180*wave);c.drawImage(im,-px*scale,-py*scale,w,h);c.restore();}return true;}
function islandPerson(k,x,y,size,ax,ay){if(layeredCharacterV29(k,x,y,size))return;if(!islandReady(k))return;const im=islandArt[k],s=size/Math.max(im.naturalWidth,im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;groundShadow(x+8,y+6,Math.max(17,w*.52),Math.max(9,w*.23),.58);groundShadow(x+2,y+1,Math.max(9,w*.30),Math.max(5,w*.12),.65);const breath=1+.027*Math.sin(elapsed*1.7+x*.023);c.drawImage(im,x-ax*w,y-ay*h*breath,w,h*breath)}
const islandRegions=['cloudshore-landing','starlight-leap','windwhisper-terraces','celestial-refuge','cloudsea-crossing','sky-sprout-garden'];
const islandDecor=[['cloudshore-landing/starleaf-tree.webp',105,100,135,44],['cloudshore-landing/gold-veined-boulder.webp',180,560,95,33],['cloudshore-landing/golden-starflowers.webp',280,85,82,25],['starlight-leap/moonstone-boulder.webp',735,95,106,35],['windwhisper-terraces/windswept-celestial-tree.webp',1010,550,120,39],['windwhisper-terraces/lavender-fern.webp',1400,100,90,30],['celestial-refuge/hex-storybook-npc.webp',1750,95,110,30],['celestial-refuge/celestial-sprout-sanctuary.webp',1840,565,140,45],['celestial-refuge/luminous-moonbells.webp',1940,90,85,24],['cloudsea-crossing/turquoise-glow-flowers.webp',2120,90,88,28],['sky-sprout-garden/celestial-unicorn.webp',3070,110,138,40],['sky-sprout-garden/glass-petal-succulent.webp',3000,545,90,27],['sky-sprout-garden/celestial-seedlings.webp',3450,110,95,28]];
function islandReady(k){return !!(islandArt[k]?.complete&&islandArt[k].naturalWidth)}
function islandSprite(k,x,y,size,angle=0){if(!islandReady(k))return false;const im=islandArt[k],s=size/Math.max(im.naturalWidth,im.naturalHeight);c.save();c.translate(x,y);c.rotate(angle);c.drawImage(im,-im.naturalWidth*s/2,-im.naturalHeight*s/2,im.naturalWidth*s,im.naturalHeight*s);c.restore();return true}
let islandGroundCache=null;
function islandGround(){if(!islandGroundCache&&islandRegions.every(n=>islandReady(n+'/ground.webp'))){const layer=document.createElement('canvas');layer.width=islands.width;layer.height=WH;const g=layer.getContext('2d');const tile=document.createElement('canvas');tile.width=layer.width;tile.height=WH;const q=tile.getContext('2d',{willReadFrequently:true});const pixels=islandRegions.map(n=>{q.clearRect(0,0,tile.width,WH);q.fillStyle='#273257';q.fillRect(0,0,tile.width,WH);q.fillStyle=q.createPattern(islandArt[n+'/ground.webp'],'repeat');q.fillRect(0,0,tile.width,WH);return q.getImageData(0,0,tile.width,WH).data});const image=g.createImageData(layer.width,WH),out=image.data;for(let y=0;y<WH;y++)for(let x=0,i=0;x<layer.width;x++){while(i+1<islandRegions.length&&x>=islands.regions[i+1][0]+132)i++;const off=(y*layer.width+x)*4,t=i+1<islandRegions.length?blendWeight(x,y,islands.regions[i+1][0],i+1):0,a=pixels[i],b=pixels[Math.min(i+1,pixels.length-1)];for(let k=0;k<3;k++)out[off+k]=Math.round(a[off+k]*(1-t)+b[off+k]*t);out[off+3]=255}g.putImageData(image,0,0);islandGroundCache=layer}if(islandGroundCache)c.drawImage(islandGroundCache,0,0)}
const islandWallShadowCache=new Map();
function islandWallShadow(k,im,w,h){const key=k+':'+w+':'+h;if(islandWallShadowCache.has(key))return islandWallShadowCache.get(key);const pad=12,cv=document.createElement('canvas');cv.width=Math.ceil(w)+pad*2;cv.height=Math.ceil(h)+pad*2;const g=cv.getContext('2d');g.drawImage(im,pad,pad,w,h);g.globalCompositeOperation='source-in';g.fillStyle='#090a1d';g.fillRect(0,0,cv.width,cv.height);g.globalCompositeOperation='source-over';const soft=document.createElement('canvas');soft.width=cv.width;soft.height=cv.height;const q=soft.getContext('2d');q.filter='blur(4px)';q.globalAlpha=.38;q.drawImage(cv,0,0);islandWallShadowCache.set(key,soft);return soft}
function islandWall(a,b,w,h){const k=a<950?'starlight-leap/rubble-ridge-barrier.webp':a<2900?'windwhisper-terraces/enchanted-stone-barrier.webp':'sky-sprout-garden/crescent-garden-barrier.webp';if(!islandReady(k))return false;const im=islandArt[k],v=h>w,len=v?h:w;for(let pass=0;pass<2;pass++)for(let t=0;t<len;t+=64){const s=Math.min(64,len-t);c.save();c.translate(v?a+w/2:a+t+s/2,v?b+t+s/2:b+h/2);if(pass===0)c.translate(4,5);if(v)c.rotate(Math.PI/2);if(pass===0){const shadow=islandWallShadow(k,im,s,28);c.drawImage(shadow,-s/2-12,-14-12)}else c.drawImage(im,-s/2,-14,s,28);c.restore()}return true}
function islandGap(a,b,w,h){const k='cloudsea-crossing/cloudsea-tile.webp';if(islandReady(k)){c.save();c.beginPath();c.rect(a,b,w,h);c.clip();const drift=(elapsed*7)%w;for(let y=b-w+drift;y<b+h;y+=w)c.drawImage(islandArt[k],a,y,w,w);c.restore()}for(let i=0;i<2;i++)for(let y=b+40;y<b+h;y+=80)islandSprite('cloudshore-landing/island-edge-straight.webp',i?a+w:a,y,84,i?Math.PI/2:-Math.PI/2)}
function collideIsland(){for(const [a,b,r] of [...islandDecor.map(([,a,b,s,r])=>[a,b,r]),...islandCrew.map(([,a,b,s,ax,ay,r])=>[a,b,r])]){const dx=x-a,dy=y-b,d=Math.hypot(dx,dy),lim=r+R;if(d<lim){const nx=d?dx/d:1,ny=d?dy/d:0;x=a+nx*lim;y=b+ny*lim;const v=vx*nx+vy*ny;if(v<0){if(v<-12){window.adventureSfx?.('bounce');window.biscuitPlayerEvent?.('obstacleBounce');}vx-=1.2*v*nx;vy-=1.2*v*ny}}}}
const foliageLayers=new Map([["cloudshore-landing/starleaf-tree",0.490868,0.589074,2],["windwhisper-terraces/windswept-celestial-tree",0.349169,0.520107,1.8],["cloudshore-landing/golden-starflowers",0.52027,0.780303,1.15],["cloudsea-crossing/turquoise-glow-flowers",0.51049,0.799401,1.2],["windwhisper-terraces/lavender-fern",0.489703,0.90107,1.8],["celestial-refuge/starbud-shrub",0.479452,0.779661,1.25],["sky-sprout-garden/luminous-star-shoot",0.488,0.75873,1.25],["celestial-refuge/luminous-moonbells",0.458667,0.780556,1.25],["sky-sprout-garden/glass-petal-succulent",0.511002,0.76,1],["sky-sprout-garden/celestial-seedlings",0.53125,0.769231,1.25]].map(([name,px,py,degrees])=>{const base=new Image(),moving=new Image();const bundle=window.STARDUST_FOLIAGE_V28||{};base.src=bundle[name+'/static-base.png']||'./foliage-layers/'+name+'/static-base.png';moving.src=bundle[name+'/moving-foliage.png']||'./foliage-layers/'+name+'/moving-foliage.png';return [name+'.webp',{base,moving,px,py,degrees}]}));
function drawLayeredFoliage(k,x,y,size){const f=foliageLayers.get(k);if(!f||!f.base.complete||!f.moving.complete||!f.base.naturalWidth||!f.moving.naturalWidth)return false;const sc=size/Math.max(f.base.naturalWidth,f.base.naturalHeight),w=f.base.naturalWidth*sc,h=f.base.naturalHeight*sc,left=x-w/2,top=y-h/2,px=f.px*w,py=f.py*h;c.save();c.translate(left+px,top+py);c.rotate(f.degrees*Math.PI/180*Math.sin(elapsed*1.4+x*.017));c.drawImage(f.moving,-px,-py,w,h);c.restore();c.drawImage(f.base,left,top,w,h);return true;}
const bloomStates=new Map(),bloomParticles=[];
function updateBlooms(dt){if((world!==islands&&!world.newIsland)||won)return;for(const [k,a,b,size,r] of (world.newIsland?world.decor:islandDecor)){if(!/flowers|moonbells|succulent|seedlings/.test(k))continue;let f=bloomStates.get(k);if(!f){f={level:0,near:false,last:-10};bloomStates.set(k,f)}const d=Math.hypot(x-a,y-b),near=d<r+65;f.level+=( (near?1:0)-f.level)*(1-Math.exp(-dt*(near?3.5:1.25)));if(near&&!f.near&&elapsed-f.last>2){f.last=elapsed;window.adventureSfx?.('stardust');for(let i=0;i<9;i++){const angle=i*2.399+a*.01;const speed=9+i%4*3;bloomParticles.push({x:a+Math.cos(angle)*size*.22,y:b+Math.sin(angle)*size*.18,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-11,start:elapsed,life:1.5+i%4*.22,r:1.6+i%3*.65});}}f.near=near;}for(let i=bloomParticles.length-1;i>=0;i--)if(elapsed-bloomParticles[i].start>=bloomParticles[i].life)bloomParticles.splice(i,1);}
function bloomGlow(k,a,b,size){const f=bloomStates.get(k);if(!f||f.level<.015)return;c.save();c.globalAlpha=f.level*.72;glow(a,b-size*.08,size*.68,'#ffe2a380');c.restore();}
function drawBloomParticles(){for(const p of bloomParticles){const age=elapsed-p.start,t=age/p.life;if(t<0||t>=1)continue;const px=p.x+p.vx*age,py=p.y+p.vy*age;if(px<cx-8||px>cx+VW+8||py<cy-8||py>cy+VH+8)continue;c.save();c.globalAlpha=Math.min(1,t*8)*Math.pow(1-t,1.3)*.9;glow(px,py,p.r*2.8,'#ffd78288');star(px,py,p.r,'#fff1b9');c.restore();}}
const ambientV31=window.STARDUST_AMBIENT_V31||{creatures:{},assets:{}};
const ambientRigsV31=Object.fromEntries(Object.entries(ambientV31.creatures).map(([name,rig])=>[name,{...rig,images:rig.drawOrder.map(part=>{const im=new Image();im.src=ambientV31.assets[rig.layers[part].file];return im})}]));
// Short, ground-only routes away from walls, gaps, holes and scenery.
const ambientRoutesV31=[['sprout',120,420,175,435,0],['mouse',680,430,740,420,2.4],['bug',1170,325,1240,330,1.2],['bird',1740,125,1680,145,3.1],['mouse',2090,465,2160,480,.8],['bug',2550,500,2610,550,3.8],['sprout',2980,375,3050,370,2.8],['bird',3420,390,3500,410,1.7]];
function drawAmbientV31(routes=ambientRoutesV31,rigs=ambientRigsV31,enqueue=null){for(const [name,ax,ay,bx,by,offset] of routes){const rig=rigs[name];if(!rig||!rig.images.every(im=>im.complete&&im.naturalWidth===rig.canvasPx[0]&&im.naturalHeight===rig.canvasPx[1]))continue;
const walkTime=Math.hypot(bx-ax,by-ay)/13,pause=2.1,half=walkTime+pause,t=(elapsed+offset)%(2*half),back=t>=half,local=t%half,walking=local<walkTime,u=Math.min(1,local/walkTime),p=back?1-u:u,px=ax+(bx-ax)*p,py=ay+(by-ay)*p;if(px<cx-40||px>cx+VW+40||py<cy-40||py>cy+VH+40)continue;
const [w,h]=rig.canvasPx,[gx,gy]=rig.groundAnchorPx,sc=90*rig.suggestedVisibleHeightRelativeToBiscuit/h,cycle=local*2*Math.PI/1.05,bob=walking?Math.abs(Math.sin(cycle))*.8:0,facing=(bx>=ax?1:-1)*(back?-1:1);
groundShadow(px,py+1,Math.max(5,w*sc*.37),Math.max(3,w*sc*.17),.35);
const paint=()=>{c.save();c.translate(px,py-bob);c.scale(facing*sc,sc);c.translate(-gx,-gy);
for(let i=0;i<rig.drawOrder.length;i++){const part=rig.drawOrder[i],spec=rig.layers[part],im=rig.images[i];if(!spec.pivotPx||!spec.suggestedLimitDegrees){c.drawImage(im,0,0);continue}const [jx,jy]=spec.pivotPx,phase=2*Math.PI*(spec.phaseTurns||0),wave=spec.motion==='walk'?(walking?Math.sin(cycle+phase):0):Math.sin(elapsed*1.8+offset+phase)*(walking?.75:.45);c.save();c.translate(jx,jy);c.rotate(spec.suggestedLimitDegrees*Math.PI/180*wave);c.drawImage(im,-jx,-jy);c.restore()}c.restore();};
if(enqueue)enqueue({y:py,height:h*sc,kind:"ambient"},paint);else paint();}}
const woodlandBundleV32=window.WOODLANDS_V32||{};
const woodlandCreaturesV32=woodlandBundleV32.creatures||{rigs:{},assets:{}};
const woodlandRigsV32=Object.fromEntries(Object.entries(woodlandCreaturesV32.rigs).map(([name,rig])=>[name,{...rig,images:rig.drawOrder.map(part=>{const im=new Image();im.src=woodlandCreaturesV32.assets[rig.layers[part].file];return im})}]));
const woodlandRoutesV32=[['moss',120,460,170,480,0],['moon',730,180,790,195,2],['beetle',1100,310,1160,320,1],['fox',1510,480,1580,490,3],['moss',1920,120,1990,135,2],['beetle',2420,530,2490,540,1],['moon',2780,170,2840,185,3],['fox',3180,530,3250,540,0]];
const woodlandEffectsV32=woodlandBundleV32.effects||{rigs:{},assets:{}};
const woodlandFxV32=Object.entries(woodlandEffectsV32.rigs).filter(([name])=>!name.includes('mushrooms-glow')).map(([name,rig])=>({name,...rig,images:rig.drawOrder.map(part=>{const im=new Image();im.src=woodlandEffectsV32.assets[rig.layers[part]];return im})}));
function drawWoodlandV32(){drawAmbientV31(woodlandRoutesV32,woodlandRigsV32);if(!woodlandFxV32.length)return;for(let a=Math.floor(cx/140)*140;a<cx+VW+140;a+=140)for(let b=Math.floor(cy/155)*155;b<cy+VH+155;b+=155){const i=Math.abs(Math.floor(a/140)*7+Math.floor(b/155)*3),f=woodlandFxV32[i%woodlandFxV32.length];if(!f.images.every(im=>im.complete&&im.naturalWidth))continue;const leaf=f.name.includes('leaf'),period=(f.loopSeconds[0]+f.loopSeconds[1])/2,t=((elapsed+i*.73)%period)/period,fade=Math.sin(Math.PI*t),px=a+45+12*Math.sin(t*Math.PI*2+i),py=b+45+(leaf?55*t:10*Math.cos(t*Math.PI*2+i));if(px<0||py<0||px>world.width||py>WH)continue;const size=(f.suggestedDisplayPx[0]+f.suggestedDisplayPx[1])/2;c.save();c.translate(px,py);c.rotate(f.maxRotationDegrees*Math.PI/180*Math.sin(t*Math.PI*2));for(let j=0;j<f.drawOrder.length;j++){const range=f.opacityRange[f.drawOrder[j]];c.globalAlpha=(range[0]+(range[1]-range[0])*fade)*fade;c.drawImage(f.images[j],-size/2,-size/2,size,size)}c.restore();}}
function drawIslands(){c.fillStyle='#1d2445';c.fillRect(cx,cy,VW,VH);for(let a=Math.floor(cx/160)*160;a<cx+VW;a+=160)for(let b=Math.floor(cy/160)*160;b<cy+VH;b+=160){glow(a+80,b+80,115,'#6379ab55')}islandGround();for(const [k,a,b,s,r] of islandDecor){if(islandReady(k)){groundShadow(a+r*.42,b+r*.62,r*1.85,r*.92,.58);groundShadow(a+2,b+r*.30,r*1.12,r*.48,.62)}}for(const [k,a,b,s] of islandDecor){bloomGlow(k,a,b,s);if(drawLayeredFoliage(k,a,b,s))continue;if(/tree|flowers|fern|moonbells|succulent|seedlings/.test(k)&&islandReady(k)){const im=islandArt[k],sc=s/Math.max(im.naturalWidth,im.naturalHeight),w=im.naturalWidth*sc,h=im.naturalHeight*sc;c.save();c.translate(a,b+h*.38);c.rotate(.05*Math.sin(elapsed*1.4+a*.017));c.drawImage(im,-w/2,-h*.88,w,h);c.restore()}else if(/npc|unicorn/.test(k)&&islandReady(k)){const im=islandArt[k],sc=s/Math.max(im.naturalWidth,im.naturalHeight),w=im.naturalWidth*sc,h=im.naturalHeight*sc,breath=1+.027*Math.sin(elapsed*1.6+a*.02);c.drawImage(im,a-w/2,b+h/2-h*breath,w,h*breath)}else islandSprite(k,a,b,s)}drawAmbientV31();for(const p of islandCrew)islandPerson(...p);for(let a=Math.floor(cx/115)*115;a<cx+VW+115;a+=115)for(let b=Math.floor(cy/120)*120;b<cy+VH+120;b+=120){const phase=a*.071+b*.039,px=a+35*Math.sin(phase)+8*Math.sin(elapsed*.55+phase),py=b+30*Math.cos(phase)+7*Math.cos(elapsed*.67+phase),alpha=.11+.46*Math.pow(.5+.5*Math.sin(elapsed*1.3+phase),3);c.save();c.globalAlpha=alpha;star(px,py,3.6,'#ffe5a8');c.restore()}for(const [a,b,w,h,dx,dy] of world.winds){c.save();c.beginPath();c.rect(a,b,w,h);c.clip();const angle=Math.atan2(dy,dx),k='windwhisper-terraces/wind-east-frames.webp';if(islandReady(k)){const im=islandArt[k],fw=im.naturalWidth/6,fh=im.naturalHeight/4,frame=Math.floor(elapsed*1000/65)%24;const across=dx!==0?w:h,cross=dx!==0?h:w;for(let row=0;row<cross;row+=72){c.save();c.translate(a+w/2,b+h/2);c.rotate(angle);c.drawImage(im,(frame%6)*fw,Math.floor(frame/6)*fh,fw,fh,-across/2,row-cross/2,across,Math.min(88,cross-row+16));c.restore()}}else{c.fillStyle='#b6e9ff13';c.fillRect(a,b,w,h);const angle=Math.atan2(dy,dx);for(let u=0;u<w+48;u+=48)for(let v=0;v<h+48;v+=48){const px=a+((u+elapsed*dx*.14)%w+w)%w,py=b+((v+elapsed*dy*.14)%h+h)%h;c.save();c.translate(px,py);c.rotate(angle);c.strokeStyle='#c6efff88';c.lineWidth=1.6;c.beginPath();c.moveTo(-12,0);c.lineTo(9,0);c.lineTo(3,-5);c.moveTo(9,0);c.lineTo(3,5);c.stroke();c.restore()}}c.restore();c.fillStyle='#d5edff';c.font='11px system-ui';c.textAlign='center';void 0}}
// V35: shared depth lighting; decorative only.
function sceneryShadowV35(a,b,r){groundShadow(a+r*.42,b+r*.62,r*1.85,r*.92,.58);groundShadow(a+2,b+r*.30,r*1.12,r*.48,.62)}
function wallShadowV35(a,b,w,h){if(a+w+20<cx||a-20>cx+VW||b+h+20<cy||b-20>cy+VH)return;const vertical=h>w,len=vertical?h:w;for(let t=8;t<len+8;t+=15){const q=Math.min(t,len);groundShadow((vertical?a+w/2:a+q)+5,(vertical?b+q:b+h/2)+6,vertical?15:19,vertical?19:13,.43)}}
function islandHoleV35(p,index){const [a,b]=p;if(a+30<cx||a-30>cx+VW||b+30<cy||b-30>cy+VH)return;c.save();c.translate(a,b);const rim=c.createRadialGradient(-4,-5,5,0,0,24);rim.addColorStop(0,'#090d25');rim.addColorStop(.55,'#121a37');rim.addColorStop(.67,'#363451');rim.addColorStop(.83,'#8d83ad');rim.addColorStop(.93,'#b9a17e');rim.addColorStop(1,'#5d5679');dot(0,0,23,rim);const inner=c.createRadialGradient(1,5,1,-2,-3,17);inner.addColorStop(0,'#060a1a');inner.addColorStop(.65,'#11162d');inner.addColorStop(1,'#393658');dot(0,0,16.7,inner);c.strokeStyle='#e0cba180';c.lineWidth=1.2;c.beginPath();c.arc(0,0,20.5,Math.PI*1.08,Math.PI*1.84);c.stroke();for(let i=0;i<9;i++){const t=i*2*Math.PI/9+index*.48,rr=21+1.1*Math.sin(i*8.1+index);const xx=Math.cos(t)*rr,yy=Math.sin(t)*rr;c.save();c.translate(xx,yy);c.rotate(t+Math.PI/2);c.fillStyle=['#a39ac4','#c3ad89','#716f9b'][i%3];c.beginPath();c.moveTo(-3,-1);c.lineTo(-1.8,-3.5);c.lineTo(2.3,-3);c.lineTo(3.5,1);c.lineTo(.8,2.8);c.lineTo(-2.8,1.6);c.closePath();c.fill();c.restore()}c.restore();}
function islandScenerySolid(x,y,r) {
  return window.stardustRockCollision.occupied(world,x,y,r) ||
    world.decor.some(([key,a,b,s,old])=>old>0 &&
      !window.stardustRocks.spec(world,key,a,b,s) && Math.hypot(x-a,y-b)<old+r);
}
function collideNewIsland(oldX,oldY) {
  for(const [key,a,b,s,r] of world.decor){
    if((world.floorCells&&r<=0)||window.stardustRocks.spec(world,key,a,b,s))continue;
    const dx=x-a,dy=y-b,d=Math.hypot(dx,dy),lim=r+R;
    if(d>=lim)continue;
    const nx=d?dx/d:1,ny=d?dy/d:0;x=a+nx*lim;y=b+ny*lim;
    const v=vx*nx+vy*ny;
    if(v<0){
      if(v<-12){window.adventureSfx?.('bounce');window.biscuitPlayerEvent?.('obstacleBounce');}
      vx-=1.2*v*nx;vy-=1.2*v*ny;
    }
  }
  const solid=window.stardustRockCollision;
  const push=solid.resolve(world,x,y,R);
  if(!push.hits.length)return;
  // Never push Biscuit through a wall or off safe ground while squeezing
  // between a stone and the edge of a path.
  if(solid.occupied(world,push.x,push.y,R) || onHazard(push.x,push.y) ||
     world.walls.some(wall=>wallDist(push.x,push.y,wall)<R-.04)){
    if(!solid.occupied(world,oldX,oldY,R)){x=oldX;y=oldY;}
    vx=vy=0;
    return;
  }
  x=push.x;y=push.y;
  let impact=false;
  for(const {nx,ny} of push.hits){
    const v=vx*nx+vy*ny;
    if(v<0){impact ||= v<-90;vx-=1.04*v*nx;vy-=1.04*v*ny;}
  }
  if(impact){window.adventureSfx?.('bounce');window.biscuitPlayerEvent?.('obstacleBounce');}
}
const playerHost = $('player3d');
// Composite scenery and actors together: a texture, a tile from WebGL,
    // a fallback sheet, and a character never get separate foreground passes.
const islandScene = [];
const scenicDepthCache = new WeakMap();
function scenicProfile(prop) {
  let profile = scenicDepthCache.get(prop);
  if (profile) return profile;
  const [key,x,y,size,r] = prop;
  const rock = window.stardustRocks.spec(world,key,x,y,size);
  const plant = rock ? null : window.stardustScenery.plantProfile(key,x,y,size);
  if (rock) {
    // Boulder crowns carry some volume; flat scattered stones stay low.
    profile = {x,y,height:rock.model.height*rock.width,width:rock.width,
      kind:rock.model.height<.42?'lowRock':'rock'};
  } else if (plant) {
    profile = {...plant,kind:plant.canopy?'canopy':plant.height>plant.width*.55?'bush':'plant'};
  } else {
    // The few legacy sprites are painted around their visual centers.
    // Infer a stable contact line without depending on which images loaded.
    const tree = /tree|pine|willow/.test(key);
    const shrub = /shrub|bush|seedlings|shoot/.test(key);
    const flat = /pad|water|pool/.test(key);
    profile = {x,y:y+(tree?.16:shrub?.14:flat?0:.10)*size,width:size,
       height:size*(tree?.83:shrub?.52:flat?0:.29),kind:tree?'canopy':shrub?'bush':'plant'};
  }
  scenicDepthCache.set(prop,profile);
  return profile;
}
function islandDepth(p) {
  // Overhanging branches and bush leaves reach toward the viewer; pebbles
  // are grounded. This is a world-space depth key, not a 2D/3D priority.
  const factors={canopy:.51,bush:.30,rock:.13,lowRock:-.10,plant:.21,actor:.44,ambient:.12};
  return p.y + clamp(p.height*(factors[p.kind]??0),-8,82);
}
function enqueueIsland(prop,paint) {
  islandScene.push({depth:islandDepth(prop),ground:prop.y,paint});
}
function drawIslandDecor([key,a,b,size]) {
  if(window.stardustRocks.draw(c,world,key,a,b,size))return;
  bloomGlow(key,a,b,size);
  if (!window.stardustScenery.drawPlant(c,world,key,a,b,size,x,y,Math.hypot(vx,vy),flight,elapsed) &&
      !drawLayeredFoliage(key,a,b,size)) islandSprite(key,a,b,size);
}
function drawIslandPlayer(height) {
  const sprite = playerHost.querySelector('canvas');
  if (window.biscuitPlayerReady && sprite) {
    c.save();
    c.resetTransform();
    c.drawImage(sprite,0,0,canvas.width,canvas.height);
    c.restore();
  } else if(!won){
    c.save();c.translate(x,y);
    if(rearOn())c.rotate(look.yaw);
    c.scale(1,1/cameraGroundY());c.translate(-x,-y);
    if(!drawBiscuitLite(x,y-height*cameraGroundY()))dot(x,y-height*cameraGroundY(),11*(1+height/95),'#ffdb83');
    c.restore();
  }
}
function compositeIsland(height,sprout) {
  if (sprout) enqueueIsland({y:sprout.y,height:sprout.height||0,kind:'actor'},drawCompanion);
  enqueueIsland({y,height,kind:'actor'},()=>drawIslandPlayer(height));
  islandScene.sort((a,b)=>a.depth-b.depth||a.ground-b.ground);
  for (const layer of islandScene) layer.paint();
}
function paintOutdoorLight(){window.stardustOutdoorLight.paint(c,cx,cy,VW,VH,elapsed);}
function islandLightShadow(...args){window.stardustOutdoorLight.shadow(groundShadow,...args);}
function drawNewIsland(){
  const decor=window.stardustRocks.decor(world), bounds=[cx,cy,VW,VH];
  const hasCasts=window.stardustScenery.projectPlants(world,...bounds,elapsed,
    window.stardustRocks.visible(world,decor,[cx-70,cy-70,VW+140,VH+140]),c);
  const contact=hasCasts?groundShadow:islandLightShadow;
  islandScene.length = 0;
  for (const prop of decor) {
    const [key,a,b,size,r] = prop;
    if (a+size<cx || a-size>cx+VW || b+size<cy || b-size*(world.newIsland?2.45:1)>cy+VH) continue;
    if (!window.stardustRocks.shadow(contact,world,key,a,b,size) && !window.stardustScenery.drawPlantContact(contact,key,a,b,size) && r>0) {
      sceneryShadowV35(a,b,r);
    }
    enqueueIsland(scenicProfile(prop),()=>drawIslandDecor(prop));
  }
  if (world.expanded) drawAmbientV31(world.ambient,ambientRigsV31,enqueueIsland);
  for(const [a,b,w,h,dx,dy] of world.winds){c.save();c.beginPath();c.rect(a,b,w,h);c.clip();const k='windwhisper-terraces/wind-east-frames.webp',angle=Math.atan2(dy,dx);if(islandReady(k)){const im=islandArt[k],fw=im.naturalWidth/6,fh=im.naturalHeight/4,frame=Math.floor(elapsed*1000/65)%24,across=dx!==0?w:h,cross=dx!==0?h:w;c.translate(a+w/2,b+h/2);c.rotate(angle);for(let row=0;row<cross;row+=56)c.drawImage(im,(frame%6)*fw,Math.floor(frame/6)*fh,fw,fh,-across/2,row-cross/2,across,Math.min(76,cross-row+14));}else{c.strokeStyle='#c6efff66';for(let i=0;i<12;i++){const t=(elapsed*.65+i/12)%1,px=a+w*(dx>=0?t:1-t),py=b+h*((i*.618)%1);c.beginPath();c.moveTo(px-12,py);c.quadraticCurveTo(px,py-5,px+12,py);c.stroke()}}c.restore()}}// V59: feathered union mask generated once per room in world space; no Safari canvas-filter dependency.
let maskWorld=null,maskRoom=-2,roomFog=null;
function roomFogV59(){if(maskWorld===world&&maskRoom===visibleRoom&&roomFog)return roomFog;maskWorld=world;maskRoom=visibleRoom;const cv=document.createElement('canvas');cv.width=Math.ceil(WW);cv.height=WH;const g=cv.getContext('2d');const rooms=world.rooms[visibleRoom]||[];const m=g.createImageData(cv.width,cv.height);const w=cv.width,h=cv.height,distances=new Float32Array(w*h);if(world.floorCells){for(const [a,b,rw,rh] of rooms){const left=Math.max(0,Math.floor(a)-1),right=Math.min(w-1,Math.ceil(a+rw)+1);for(let yy=Math.max(0,Math.floor(b)-1);yy<=Math.min(h-1,Math.ceil(b+rh)+1);yy++)distances.fill(1e6,yy*w+left,yy*w+right+1);}}else for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)distances[yy*w+xx]=rooms.some(([a,b,rw,rh])=>xx>=a&&xx<=a+rw&&yy>=b&&yy<=b+rh)?1e6:0;const diagonal=Math.SQRT2;for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const i=yy*w+xx;if(distances[i]===0)continue;distances[i]=Math.min(distances[i],xx?distances[i-1]+1:1,yy?distances[i-w]+1:1,xx&&yy?distances[i-w-1]+diagonal:1,xx<w-1&&yy?distances[i-w+1]+diagonal:1)}for(let yy=h-1;yy>=0;yy--)for(let xx=w-1;xx>=0;xx--){const i=yy*w+xx;if(distances[i]===0)continue;distances[i]=Math.min(distances[i],xx<w-1?distances[i+1]+1:1,yy<h-1?distances[i+w]+1:1,xx<w-1&&yy<h-1?distances[i+w+1]+diagonal:1,xx&&yy<h-1?distances[i+w-1]+diagonal:1)}for(let i=0;i<distances.length;i++){const t=1-Math.min(1,distances[i]/26);m.data[i*4]=25;m.data[i*4+1]=22;m.data[i*4+2]=46;m.data[i*4+3]=Math.round(255*t*t*(3-2*t))}g.putImageData(m,0,0);roomFog=cv;return cv}
let expandedFog=null,expandedFogWorld=null,expandedFogRoom=-2,expandedFogBounds=null;
function drawExpandedFog(){const rr=world.rooms[visibleRoom]||[];if(expandedFogWorld!==world||expandedFogRoom!==visibleRoom){expandedFogWorld=world;expandedFogRoom=visibleRoom;const l=Math.min(...rr.map(r=>r[0]))-4,t=Math.min(...rr.map(r=>r[1]))-4,r=Math.max(...rr.map(r=>r[0]+r[2]))+4,b=Math.max(...rr.map(r=>r[1]+r[3]))+4;const s=.25;const cv=expandedFog=document.createElement('canvas');cv.width=Math.max(1,Math.ceil((r-l)*s));cv.height=Math.max(1,Math.ceil((b-t)*s));expandedFogBounds=[l,t,cv.width/s,cv.height/s];const gg=cv.getContext('2d'),ww=cv.width,hh=cv.height,im=gg.createImageData(ww,hh),dd=new Float32Array(ww*hh);for(const [a,y,w,h] of rr)for(let j=Math.max(0,Math.floor((y-t)*s)-1);j<=Math.min(hh-1,Math.ceil((y+h-t)*s)+1);j++)dd.fill(1e6,j*ww+Math.max(0,Math.floor((a-l)*s)-1),j*ww+Math.min(ww,Math.ceil((a+w-l)*s)+2));for(let j=0;j<hh;j++)for(let i=0;i<ww;i++){let n=j*ww+i;if(dd[n])dd[n]=Math.min(dd[n],i?dd[n-1]+1:1,j?dd[n-ww]+1:1);}for(let j=hh-1;j>=0;j--)for(let i=ww-1;i>=0;i--){let n=j*ww+i;if(dd[n])dd[n]=Math.min(dd[n],i<ww-1?dd[n+1]+1:1,j<hh-1?dd[n+ww]+1:1);let u=1-Math.min(1,dd[n]/12);im.data[n*4]=25;im.data[n*4+1]=22;im.data[n*4+2]=46;im.data[n*4+3]=Math.round(255*u*u*(3-2*u));}gg.putImageData(im,0,0);}const [l,t,w,h]=expandedFogBounds;c.fillStyle='#19162e';if(cx<l)c.fillRect(cx,cy,l-cx+1,VH);if(cx+VW>l+w)c.fillRect(l+w-1,cy,cx+VW-l-w+1,VH);if(cy<t)c.fillRect(cx,cy,VW,t-cy+1);if(cy+VH>t+h)c.fillRect(cx,t+h-1,VW,cy+VH-t-h+1);c.drawImage(expandedFog,l,t,w,h);}
let crossingFogV67=null;function drawRoomShadowV58(){if(world.expanded){drawExpandedFog();return;}const fog=roomFogV59();if(world.floorCells&&(flight||ride)){const cv=crossingFogV67||(crossingFogV67=document.createElement('canvas'));if(cv.width!==canvas.width||cv.height!==canvas.height){cv.width=canvas.width;cv.height=canvas.height;}const g=cv.getContext('2d'),d=canvas.width/VW;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.setTransform(d,0,0,d*cameraGroundY(),-cx*d,-cy*d*cameraGroundY());g.drawImage(fog,0,0);g.globalCompositeOperation='destination-out';const glow=g.createRadialGradient(x,y,22,x,y,100);glow.addColorStop(0,'rgba(0,0,0,1)');glow.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=glow;g.fillRect(x-100,y-100,200,200);g.globalCompositeOperation='source-over';c.drawImage(cv,cx,cy,VW,VH);}else c.drawImage(fog,0,0);c.fillStyle='#19162e';const bleed=2;c.fillRect(cx,cy,Math.max(0,-cx+bleed),VH);c.fillRect(cx,cy,VW,Math.max(0,-cy+bleed));if(cx+VW>WW)c.fillRect(WW-bleed,cy,cx+VW-WW+bleed,VH);if(cy+VH>WH)c.fillRect(cx,WH-bleed,VW,cy+VH-WH+bleed)}
let tileSourceV59=null,tileV59=null;function islandFloorV59(){const im=islandArt['cloudshore-landing/ground.webp'];if(!im?.complete||!im.naturalWidth)return;if(tileSourceV59!==im){tileSourceV59=im;const tile=tileV59=document.createElement('canvas');tile.width=tile.height=256;const g=tile.getContext('2d');g.drawImage(im,0,0,256,256);const strip=24;const tmp=document.createElement('canvas');tmp.width=tmp.height=256;const q=tmp.getContext('2d');q.drawImage(tile,0,0);for(let n=0;n<strip;n++){g.globalAlpha=.5*(1-n/strip);g.drawImage(tmp,255-n,0,1,256,n,0,1,256);g.drawImage(tmp,n,0,1,256,255-n,0,1,256)}g.globalAlpha=1;q.clearRect(0,0,256,256);q.drawImage(tile,0,0);for(let n=0;n<strip;n++){g.globalAlpha=.5*(1-n/strip);g.drawImage(tmp,0,255-n,256,1,0,n,256,1);g.drawImage(tmp,0,n,256,1,0,255-n,256,1)}g.globalAlpha=1}c.fillStyle=c.createPattern(tileV59,'repeat');c.fillRect(cx,cy,VW,VH)}
let cameraRoomV59=-2,cameraWorldV59=null;// V61: fixed player root, scrolling world. Room fit still determines zoom.
const pitchY=Math.SQRT1_2;
// The map never rotates during tilt play. Only the stationary look mode
// rotates it, and movement stays disabled until the board is aligned again.
const look={mode:'play',blend:0,yaw:0,heading:Math.PI*.5,width:0,ax:.5,ay:.5,leadX:0,leadY:0};
const lookReduced=matchMedia('(prefers-reduced-motion: reduce)');
const lookStage=()=>world.expanded&&world.name==='Starflower Crossing';
const lookLocked=()=>look.mode!=='play';
const rearOn=()=>lookStage()&&lookLocked();
const cameraButton=$('lookBehind');
const lookUnavailable=()=>Boolean(flight||ride||passage||won||playerFallTimer);
function syncLookButton(){
  const show=lookStage(), peek=look.mode==='peek';
  const unavailable=look.mode==='return'||(!peek&&lookUnavailable());
  const label=peek?'Resume play':'Look behind Biscuit';
  if(cameraButton.hidden===show)cameraButton.hidden=!show;
  if(cameraButton.disabled!==unavailable)cameraButton.disabled=unavailable;
  if(cameraButton.title!==label){
    cameraButton.title=label;
    cameraButton.setAttribute('aria-label',label);
    cameraButton.setAttribute('aria-pressed',String(peek));
  }
}
function clearLook(){
  look.mode='play';look.blend=look.yaw=look.leadX=look.leadY=0;
  look.heading=Math.PI*.5;
  $('playViewStatus').hidden=true;$('playViewStatus').textContent='Look mode · tap camera to resume';
}
function startLook(){
  if(!lookStage()||lookLocked()||paused||lookUnavailable())return;
  look.mode='peek';keys.clear();vx=vy=0;tilt=[0,0];
  $('playViewStatus').hidden=false;syncLookButton();
}
function endLook(){
  if(look.mode!=='peek')return;
  look.mode='return';syncLookButton();
  $('playViewStatus').textContent='Returning to play view';
}
cameraButton.onclick=e=>{e.stopPropagation();if(look.mode==='peek')endLook();else startLook();};
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&look.mode==='peek'){e.preventDefault();endLook();}});
function cameraInput(ax,ay){return [ax,ay];}
function lookFit(dt){
  const reduced=lookReduced.matches;
  if(look.mode==='play'&&!paused&&!flight&&!ride&&Math.hypot(vx,vy)>9)look.heading=Math.atan2(vx,-vy);
  if(look.mode==='peek')look.blend=Math.min(1,look.blend+(reduced?1:dt/.48));
  if(look.mode==='return'){
    look.blend=Math.max(0,look.blend-(reduced?1:dt/.48));
    if(look.blend===0){
      look.mode='play';keys.clear();tilt=[0,0];vx=vy=0;
      $('playViewStatus').hidden=true;$('playViewStatus').textContent='Look mode · tap camera to resume';
    }
  }
  const b=look.blend*look.blend*(3-2*look.blend),ca=Math.cos(look.heading*b),sa=Math.sin(look.heading*b);
  look.yaw=look.heading*b;
  const smooth=1-Math.exp(-4.4*dt);
  const sx=!paused&&!lookLocked()&&!reduced?clamp(vx/150,-1,1)*.075:0;
  const sy=!paused&&!lookLocked()&&!reduced?clamp(vy/150,-1,1)*.095:0;
  look.leadX+=(sx-look.leadX)*smooth;look.leadY+=(sy-look.leadY)*smooth;
  const ax=look.ax=.5-look.leadX*(1-b);
  const ay=look.ay=.5-look.leadY*(1-b)+b*.12;
  const aspect=canvas.width/canvas.height, winW=look.width=Math.max(340,Math.min(900,480*aspect));
  const winH=winW/aspect/pitchY;
  const dx=(.5-ax)*winW,dy=(.5-ay)*winH;
  const midX=x+ca*dx-sa*dy,midY=y+sa*dx+ca*dy;
  VW=Math.abs(ca)*winW+Math.abs(sa)*winH;
  VH=Math.abs(sa)*winW+Math.abs(ca)*winH;
  cx=midX-VW/2;cy=midY-VH/2;
}
function gameTransform(context,d){
  if(!lookStage()){context.setTransform(d,0,0,d*cameraGroundY(),-cx*d,-cy*d*cameraGroundY());return;}
  const ca=Math.cos(look.yaw),sa=Math.sin(look.yaw),vd=d*pitchY;
  context.setTransform(d*ca,-vd*sa,d*sa,vd*ca,
    canvas.width*look.ax-d*(ca*x+sa*y),canvas.height*look.ay-vd*(-sa*x+ca*y));
}
function rearSpriteFrame(){
  if(!lookStage())return {};
  return {anchorX:look.ax,anchorY:look.ay,cameraYaw:look.yaw,
     poseYaw:lookLocked()?Math.PI-(look.heading-look.yaw):null};
}

function cameraGroundY(){return world.newIsland?pitchY:1;}
function roomCameraV59(dt){if(!canvas.width||!canvas.height)return;if(lookStage()){lookFit(dt);return;}const aspect=canvas.width/canvas.height;if(world.expanded){VW=Math.max(340,Math.min(900,480*aspect));VH=VW/aspect/cameraGroundY();cx=x-VW/2;cy=y-VH/2;return;}if(world.newIsland){const rr=world.rooms[visibleRoom]||[];if(rr.length){const left=Math.min(...rr.map(r=>r[0])),right=Math.max(...rr.map(r=>r[0]+r[2])),top=Math.min(...rr.map(r=>r[1])),bottom=Math.max(...rr.map(r=>r[1]+r[3]));const targetW=Math.max(right-left+64,(bottom-top+64)*aspect*cameraGroundY(),150);const fresh=cameraWorldV59!==world||cameraRoomV59===-2;const k=fresh?1:1-Math.exp(-dt*9);cameraWorldV59=world;cameraRoomV59=visibleRoom;VW+=(targetW-VW)*k;}}VH=VW/aspect/cameraGroundY();cx=x-VW/2;cy=y-VH/2;}


// A fixed root and successively delayed links let turns travel to the tip.
// Work in board-plane angles before projecting into the overhead camera.
window.createBiscuitTailRibbon=function(){
 const count=9, headings=new Float64Array(count);
 let ready=false,motion=0,restFor=0,phase=0;
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 return {
  reset(){ready=false;motion=restFor=phase=0;},
  tick(yaw,speed,dt,scale,root){
   dt=Math.min(.07,Math.max(0,dt||0));
   if(!ready){headings.fill(yaw);ready=true;}
   const target=Math.min(1,Math.max(0,(speed-5)/90));
   motion+=(target-motion)*(1-Math.exp(-dt*(target>motion?11:16)));
   restFor=speed<=5?restFor+dt:0;
   const settled=restFor>=.34;
   if(settled){headings.fill(yaw);motion=0;}
   phase+=dt*(5+3.1*motion);
   const mix=Math.min(1,motion*1.5);
   const sx=-Math.sin(yaw)*scale*.052, sy=(-Math.cos(yaw)*(world.newIsland?Math.SQRT1_2:.906)*.052-.088)*scale;
   let px=sx+(root[0]-sx)*mix,py=sy+(root[1]-sy)*mix;
   const points=[[px,py]],span=scale*(.66+.055*motion)/count;
   for(let i=0;i<count;i++){
    const u=(i+.5)/count;
    if(!settled){
     const targetYaw=i===0?yaw:headings[i-1];
     const e=wrap(targetYaw-headings[i]);
     headings[i]+=e*(1-Math.exp(-dt*(restFor>0?32:22)));
    }
    const lag=wrap(headings[i]-yaw);
    const safeLag=Math.min(1.33,Math.max(-1.33,lag));
    const wave=motion*(.037+.32*u*u)*Math.sin(phase-u*5.7);
    const angle=yaw+(settled?0:safeLag)+wave;
    px-=Math.sin(angle)*span;
    py-=Math.cos(angle)*span*(world.newIsland?Math.SQRT1_2:.906);
    points.push([px,py]);
   }
   return {points,motion};
  }
 };
};

const biscuitLite=new Image();
biscuitLite.src='data:image/png;base64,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';
let liteFacing=0,liteTick=-1;const liteRibbon=window.createBiscuitTailRibbon();
function drawBiscuitLite(px,py){
 if(!biscuitLite.complete||!biscuitLite.naturalWidth)return false;
 const speed=paused||won?0:Math.hypot(vx,vy);
 if(rearOn())liteFacing=(Math.round(rearSpriteFrame().poseYaw*4/Math.PI)+8)%8;else if(speed>5)liteFacing=(Math.round(Math.atan2(vx,vy)*4/Math.PI)+8)%8;
 const pose=speed<=5?0:1+Math.floor(elapsed*(speed>115?13:8))%4;
 const z=canvas.clientWidth/(lookStage()?look.width:VW)||1, shown=Math.max(32,Math.min(96,44*z))/z;
 const size=shown*112/85.05;
 // The compact player uses the same delayed ribbon, with its own pose cache.
 const a=liteFacing*Math.PI/4,fx=Math.sin(a),fy=Math.cos(a);
 const dt=liteTick<0?0:elapsed-liteTick;
 if(liteTick<0||dt>.15||dt<0)liteRibbon.reset();
 liteTick=elapsed;
 const points=liteRibbon.tick(a,speed,dt,shown,[-fx*shown*.052,(-fy*.906*.052-.088)*shown]).points;
 const sample=(t,axis)=>{
   const f=Math.max(0,Math.min(1,t))*(points.length-1),i=Math.min(points.length-2,Math.floor(f));
   return points[i][axis]+(points[i+1][axis]-points[i][axis])*(f-i);
 };
 const tailX=t=>px+sample(t,0),tailY=t=>py+sample(t,1);
 for(let i=0;i<13;i++){
  const t=(i+.5)/13,d=shown*(.04+.23*Math.sin(Math.PI*t)**.64);
  c.save();c.globalAlpha=.44*(1-.63*t);glow(tailX(t),tailY(t),d,i%3===0?'#ffe9b657':'#a7c7ff60');c.restore();
 }
 for(let i=0;i<28;i++){
  const phase=i*.618+elapsed*.065,t=phase-Math.floor(phase),k=Math.sin(i*4.99+elapsed*2.7),d=.12*shown*Math.sin(Math.PI*t)*k;
  const ax=tailX(t)+fy*d,ay=tailY(t)-fx*d;
  c.save();c.globalAlpha=(1-t*.71)*(.49+.43*k*k);
  if(i%6===1)star(ax,ay,shown*.046,'#ffe5a0');
  else dot(ax,ay,shown*.014,i%3===1?'#ffe9bf':'#c8dcff');
  c.restore();
 }
 c.drawImage(biscuitLite,liteFacing*72,pose*72,72,72,px-size*.5,py-size*86/112,size,size);
 return true;
}

function draw(){const d=canvas.width/(lookStage()?look.width:VW);gameTransform(c,d);c.fillStyle='#302741';c.fillRect(cx,cy,VW,VH);if(!world.newIsland&&ready('floor'))for(let a=Math.floor(cx/320)*320;a<cx+VW;a+=320)for(let b=Math.floor(cy/320)*320;b<cy+VH;b+=320)c.drawImage(imgs.floor,a,b,320,320);if(world===woodlands){sceneryGround();paintOutdoorLight();sceneryDecor();drawWoodlandV32()}if(world===caverns)drawCaverns();if(world===islands)drawIslands();if(world.newIsland){if(world.floorCells){const sea=islandArt['cloudsea-crossing/cloudsea-tile.webp'];if(sea?.complete&&sea.naturalWidth){c.fillStyle=c.createPattern(sea,'repeat');c.fillRect(cx,cy,VW,VH);}c.save();c.beginPath();for(const [a,b,w,h] of world.floorCells)c.rect(a,b,w,h);c.clip();islandFloorV59();paintOutdoorLight();c.restore();}else {islandFloorV59();paintOutdoorLight();}window.stardustScenery.drawPools(c,world,cx,cy,VW,VH,elapsed);drawNewIsland();}for(const [a,b,w,h] of (world.floorCells&&!world.expanded?[]:(world.gaps||[]))){const g=c.createLinearGradient(a,b,a+w,b);const water=world!==islands&&(world.ferries||[]).some(f=>f.south[0]<a&&f.north[0]>a+w);g.addColorStop(0,world===islands?'#273257':water?'#273b59':'#171326');g.addColorStop(.5,world===islands?'#101b38':water?'#405a80':'#080717');g.addColorStop(1,world===islands?'#273257':water?'#273b59':'#171326');c.fillStyle=g;c.fillRect(a,b,w,h);c.strokeStyle='#bb956d';c.lineWidth=3;for(const xx of [a,a+w]){c.beginPath();c.moveTo(xx,b);c.lineTo(xx,b+h);c.stroke()}if(world===woodlands)sceneryGap(a,b,w,h,water);if(world===caverns){caveGap(a,b,w,h,water);if(water)caveWaterV34(a,b,w,h)}if(world===islands||world.expanded)islandGap(a,b,w,h)}drawFerries();drawSecrets();for(const p of world.pads||[]){c.save();c.translate(...p.at);c.rotate(Math.atan2(p.land[1]-p.at[1],p.land[0]-p.at[0])+Math.PI/2);const drawn=art('launch',0,0,66);if(!drawn){glow(0,0,34,'#e6b9ff99');star(0,0,20,'#edcbff')}c.restore();c.fillStyle='#ffe1ae';c.textAlign='center';c.font='11px system-ui';void 0}if(world.newIsland&&window.stardustScenery.drawWalls(c,world,cx,cy,VW,VH)){}else {if(world!==islands)for(const [a,b,w,h] of world.walls){if(world===caverns&&crystalLit&&a===world.gate[0])continue;wallShadowV35(a,b,w,h)}for(const [a,b,w,h] of world.walls){if(world.expanded&&(a+w+40<cx||a-40>cx+VW||b+h+40<cy||b-40>cy+VH))continue;if(world===caverns){caveWall(a,b,w,h);continue}if(world===woodlands){woodlandWall(a,b,w,h);continue}if((world===islands||world.newIsland)&&islandWall(a,b,w,h))continue;c.fillStyle='#b4895b';c.fillRect(a,b,w,h);if(ready('wall')){if(h>w){c.save();c.translate(a+w,b);c.rotate(Math.PI/2);c.drawImage(imgs.wall,0,0,h,w);c.restore()}else c.drawImage(imgs.wall,a,b,w,h)}}}for(const p of world.holes){if(world===caverns){caveHole(p,world.holes.indexOf(p));continue}if(world===woodlands){woodlandHole(p);continue}if(world===islands||world.newIsland){islandHoleV35(p,world.holes.indexOf(p));continue}dot(...p,18,'#976c5c');dot(...p,14,'#140f22');dot(p[0],p[1]+3,10,'#0d0a16')}for(let i=0;i<world.stars.length;i++){if(found.has(i))continue;const [a,b]=world.stars[i],p=1+.1*Math.sin(elapsed*2+i);if(!art('collectible',a,b,36*p)){glow(a,b,24,'#efc77180');star(a,b,12*p,'#ffda80');star(a,b,7*p,'#fff4c6')}}for(const point of (world.checkpoints||[world.checkpoint])){const [qx,qy]=point,lit=activeCheckpoint===point;if(!art(lit?'checkpointOn':'checkpointOff',qx,qy,62)){glow(qx,qy,38,lit?'#85f0ca77':'#ad9bfa66');dot(qx,qy,22,'#ac8753');dot(qx,qy,19,lit?'#356e66':'#554477');star(qx,qy,13,lit?'#b6ffe3':'#e6caff')}}c.textAlign='center';c.font='12px system-ui';c.fillStyle='#f7e5c4';void 0;const [gx,gy]=world.goal;glow(gx,gy,40,'#94caff77');if(!art('goal',gx,gy,66)){if(ready('basket'))c.drawImage(imgs.basket,gx-23,gy-23,46,46);else{dot(gx,gy,20,'#6d99d9');star(gx,gy,10,'#fff1c4')}}if(world===islands||world.newIsland)drawBloomParticles();drawEffects();const height=flight?42*Math.sin(Math.PI*flight.t):0,ballY=y-height,ballSize=22*(1+height/95);groundShadow(x+5,y+6,19+height*.16,11+height*.085,Math.max(.19,.67-height*.009));if(!world.newIsland&&!window.biscuitPlayerReady){c.save();if(passage)c.globalAlpha=Math.abs(1-2*passage.t);if(!drawBiscuitLite(x,ballY))dot(x,ballY,ballSize/2,'#ffdb83');c.restore();}const sproutPoint = world.sprout && (rescued ? window.stardustSprout.position() : {x:world.sprout[0],y:world.sprout[1],height:0});
if(world.sprout&&!world.newIsland)drawCompanion();
if(world.newIsland){
  compositeIsland(height,sproutPoint);
  if(flight||ride){
    // Retain the clear crossing while the travel animation is blended in.
    // Don't repaint Biscuit above the scene: exclude only the immediate
    // actor area from this decorative room overlay while in transit.
    c.save();c.beginPath();c.rect(cx,cy,VW,VH);
    c.ellipse(x,y-height*.42,49,60+height*.45,0,0,Math.PI*2);
    c.clip('evenodd');
  }
  drawRoomShadowV58(d);
  const fade=Math.max(0,1-(elapsed-roomChanged)/.24);
  if(fade>0){c.save();c.globalAlpha=fade*.6;c.fillStyle='#19162e';c.fillRect(cx,cy,VW,VH);c.restore()}
  if(flight||ride)c.restore();
}if(won){c.fillStyle='#22172edd';c.fillRect(cx,cy,VW,VH);c.fillStyle='#ffe2a0';c.font='24px Georgia';c.textAlign='center';c.fillText(world.sprout?'Sprout safely home!':'Adventure complete!',cx+VW/2,cy+VH/2)}}
let last=performance.now();function frame(t){const dt=Math.min(.045,(t-last)/1000);last=t;if(!paused){elapsed+=dt;msgTime=Math.max(0,msgTime-dt);if(!msgTime)$('message').textContent='';for(let i=0;i<3;i++)step(dt/3);updateBlooms(dt)}if(playerFallTimer>0&&!paused){playerFallTimer-=dt;if(playerFallTimer<=0)window.biscuitPlayerEvent?.('respawned')}roomCameraV59(dt);syncLookButton();window.stardustRearYaw=rearOn()?look.yaw:0;updateCompanion(dt);playerHost.classList.toggle('composited-player',Boolean(world.newIsland));window.biscuitPlayerFrame?.({vx:paused||won?0:vx,vy:paused||won?0:vy,dt,zoom:canvas.clientWidth/(lookStage()?look.width:VW),...rearSpriteFrame(),worldX:x,worldY:y,air:flight?42*Math.sin(Math.PI*flight.t):0,groundYScale:cameraGroundY(),visible:true});draw();window.stardustScenery.updateMarker(x,y,WW,WH);requestAnimationFrame(frame)}const requested=requestedIsland();
loadCourseProgress(requested||progress.course||$('course').value);
if(requested){
 progress.course=requested;
 if(writeProgress())try{const u=new URL(location.href);u.searchParams.delete('stage');history.replaceState(null,'',u.href);}catch{}
}
controls();if(typeof ResizeObserver!=='undefined')new ResizeObserver(layout).observe($('view'));requestAnimationFrame(frame);
