import {bisquitSteering} from '../../adventure/player/steering.mjs';

const host = document.getElementById('player3d');
const canvas = document.createElement('canvas');
canvas.dataset.renderer = 'biscuit-rendered';
const ctx = canvas.getContext('2d');
const scratch = document.createElement('canvas');
const blend = scratch.getContext('2d');
const PI2 = 2*Math.PI;
const rates = {Idle:[19,3],Walk:[39,7],Run:[63,12],JumpInPlace:[81,18],Bounce:[91,20]};
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const random=(a,b)=>a+(b-a)*Math.random();
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const cell=224, anchor=[112,193], unitPixels=174;
// Sprite sheet order is N, NE, E, SE, S, SW, W, NW.
const atlasOrder=[4,3,2,1,0,7,6,5];
try {
  const response=await fetch(new URL('./biscuit-eight.json',import.meta.url));
  if(!response.ok)throw Error('Missing eight-direction metadata');
  const poses=await response.json();
  const atlas=new Image();
  atlas.src=new URL('./biscuit-eight.webp',import.meta.url).href;
  await atlas.decode();
  if(atlas.naturalWidth!==cell*4||atlas.naturalHeight!==cell*2)throw Error('Invalid Biscuit atlas');
  canvas.width=canvas.height=1;
  scratch.width=scratch.height=cell;
  canvas.dataset.renderer='biscuit-eight';
  host.appendChild(canvas);
  const steer=bisquitSteering({deadZone:5,fullSpeed:165,turnHalfLife:.045,maxTurnRate:22});
  let active='Idle',special=null,age=0,clock=0,bounceCooldown=0;
  let direction=0,previousYaw=0,gait=0,walkWeight=0,turnLean=0;
  let prevW=0,prevH=0,prevDpr=0,lastPosition=null,priorAnchor=null,zoomOld=1;
  let dustCredit=0,starCredit=0;
  const wake=[];
  const ribbon=window.createBiscuitTailRibbon();
  function reset(){
    wake.length=0;lastPosition=null;priorAnchor=null;dustCredit=starCredit=0;ribbon.reset();
    gait=0;turnLean=0;walkWeight=0;
  }
  function play(name){
    if(name===active)return;
    active=name;age=0;
  }
  // Deform only the lowest part of the supplied image. Opposite paw groups
  // alternate lifting without slicing out or inventing extra limbs.
  function paintPose(index,phase,weight){
    const sx=index%4*cell,sy=Math.floor(index/4)*cell;
    const [left,top,right,bottom]=poses[index].bbox;
    const split=Math.round(top+(bottom-top)*.72);
    blend.clearRect(0,0,cell,cell);
    blend.drawImage(atlas,sx,sy,cell,split,0,0,cell,split);
    for(let col=left;col<right;col+=4){
      const width=Math.min(4,right-col);
      const side=clamp((col+width*.5-anchor[0])/((right-left)*.24),-1,1);
      const lift=weight*4.2*(.5+.5*Math.sin(phase+side*Math.PI*.5));
      blend.drawImage(atlas,sx+col,sy+split,width,bottom-split,
        col,split,width,bottom-split-lift);
    }
  }
  function dustStamp(star,cool){
    const can=document.createElement('canvas'); can.width=can.height=48;
    const pen=can.getContext('2d'), rgb=cool?'157,197,255':'255,216,120';
    const c=24,glow=pen.createRadialGradient(c,c,0,c,c,23);
    glow.addColorStop(0,'rgba('+rgb+',1)');glow.addColorStop(.24,'rgba('+rgb+',.72)');
    glow.addColorStop(.6,'rgba('+rgb+',.18)');glow.addColorStop(1,'rgba('+rgb+',0)');
    pen.fillStyle=glow;pen.fillRect(0,0,48,48);
    if(star){
      pen.beginPath();for(let i=0;i<10;i++){let a=-Math.PI*.5+i*Math.PI*.2,r=i%2?7.4:20;
        pen[i?'lineTo':'moveTo'](c+Math.cos(a)*r,c+Math.sin(a)*r);}
      pen.closePath();pen.fillStyle=cool?'#dceaff':'#ffe6a0';pen.fill();
    }
    return can;
  }
  const stamps=[[dustStamp(false,false),dustStamp(false,true)],[dustStamp(true,false),dustStamp(true,true)]];
  function particle(cx,cy,a,d,star,cool,rot=0){
    if(a<.018)return;
    ctx.globalAlpha=Math.min(1,a);
    const stamp=stamps[Number(star)][Number(cool)];
    if(star){ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.drawImage(stamp,-d*.5,-d*.5,d,d);ctx.restore();}
    else ctx.drawImage(stamp,cx-d*.5,cy-d*.5,d,d);
  }
  function emit(tail,pixels,weight,star){
    if(wake.length>=150)wake.shift();
    const tip=tail.at(-1), root=tail[0], dx=tip[0]-root[0],dy=tip[1]-root[1], range=Math.hypot(dx,dy)||1;
    // Keep an attached origin, then let particles fan sideways as they age.
    const side=random(-1,1)*(.12+.48*weight), along=random(.15,.43);
    const u=random(0,1),base=priorAnchor||tip;
    const spread=pixels*(.022+.018*weight);
    wake.push({x:lerp(base[0],tip[0],u)+random(-spread,spread),y:lerp(base[1],tip[1],u)+random(-spread,spread),
      vx:pixels*(dx/range*along-dy/range*side),vy:pixels*(dy/range*along+dx/range*side)-pixels*.05,
      size:star?random(.09,.17):random(.036,.103),age:0,life:random(.88,1.65),star,cool:!star&&Math.random()>.43,phase:random(0,PI2)});
  }
  function linePoint(t,k){
    const i=Math.min(k.length-2,Math.floor(t*(k.length-1)));
    const u=t*(k.length-1)-i,b=k[i],c=k[i+1],a=k[Math.max(0,i-1)],d=k[Math.min(k.length-1,i+2)];
    const cubic=j=>.5*((2*b[j])+(-a[j]+c[j])*u+(2*a[j]-5*b[j]+4*c[j]-d[j])*u*u+(-a[j]+3*b[j]-3*c[j]+d[j])*u*u*u);
    return [cubic(0),cubic(1)];
  }
  function orbit(cx,cy,tail,pixels,weight,front){
    for(let i=0;i<28;i++){
      const t=((i/28)+clock*(.20+.04*weight))%1;
      const theta=PI2*(t*2.7+clock*.79)+(i%3)*.65+nudge(i);
      if ((Math.sin(theta)>0)!==front)continue;
      const k=linePoint(t,tail), l=linePoint(Math.min(1,t+.019),tail);
      let dx=l[0]-k[0],dy=l[1]-k[1], rr=Math.hypot(dx,dy); if(rr<.01){dx=1;dy=0;rr=1;}
      const r=pixels*(.065+.053*Math.sin(Math.PI*t)+.014*weight);
      const ox=r*Math.cos(theta)*(-dy/rr)+r*.45*Math.sin(theta)*dx/rr;
      const oy=r*Math.cos(theta)*dx/rr+r*.45*Math.sin(theta)*dy/rr;
      const star=i%5===0, cool=i%3===0;
      particle(cx+k[0]+ox,cy+k[1]+oy,(front?.78:.45)*(.78+.22*Math.sin(clock*9+i)),pixels*(star?.13:.067),star,cool,theta*.22);
    }
  }
  const nudge=i=>.17*Math.sin(i*9.3);
  // Wisps and star points form the entire tail; nothing opaque sits underneath.
  function tailCloud(cx,cy,tail,pixels,weight){
    const n=19;
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,k=linePoint(t,tail);
      const round=Math.sin(Math.PI*t)**.62;
      const d=pixels*(.085+.43*round), fade=(1-t*.54)*(.45+.55*round);
      particle(cx+k[0],cy+k[1],.27*fade,d,false,true);
      if(i%2===0)particle(cx+k[0]+Math.sin(i*2.7+clock)*d*.21,cy+k[1]+Math.cos(i*1.8-clock)*d*.18,.12*fade,d*.84,false,false);
    }
    for(let i=0;i<76;i++){
      const t=(((i*.61803398875)+clock*(.055+.018*weight))%1);
      const p=linePoint(t,tail),q=linePoint(Math.min(1,t+.02),tail);
      const dx=q[0]-p[0],dy=q[1]-p[1],m=Math.hypot(dx,dy)||1;
      const width=pixels*(.02+.155*Math.sin(Math.PI*t)**.62);
      const theta=i*2.39996323+clock*(.65+(i%5)*.11);
      const side=Math.sin(theta)*(0.35+0.65*((i*.2718)%1))*width;
      const along=Math.cos(theta)*width*.36;
      const star=i%11===1,cool=i%4!==1;
      const a=(1-t*.72)*(.50+.45*Math.sin(i*8.33+clock*3.1)**2);
      const size=pixels*(star?(.115+(i%3)*.022):(.023+(i%4)*.011));
      particle(cx+p[0]+(-dy*side+dx*along)/m,cy+p[1]+(dx*side+dy*along)/m,a,size,star,cool&&!star,theta*.23);
    }
  }
  window.biscuitPlayerEvent=(event)=>{
    switch(event){
      case 'jumpAccepted':special='JumpInPlace';play(special);break;
      case 'touchedGround':if(special==='JumpInPlace')special=null;break;
      case 'obstacleBounce':if(!special&&bounceCooldown<=0){special='Bounce';bounceCooldown=.6;play(special);}break;
      case 'fell':case 'respawned':special=null;bounceCooldown=0;reset();play('Idle');break;
      case 'stageCleared':special=null;play('Idle');break;
    }
  };
  window.biscuitPlayerFrame=({vx=0,vy=0,dt=0,zoom=1,air=0,groundYScale=1,visible=true,worldX,worldY})=>{
    dt=Math.max(0,dt||0);
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    const dpr=Math.min(2,window.devicePixelRatio||1);
    if(w!==prevW||h!==prevH||dpr!==prevDpr){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);prevW=w;prevH=h;prevDpr=dpr;}
    const v=steer.tick(vx,vy,dt),speed=Math.hypot(vx,vy);
    bounceCooldown=Math.max(0,bounceCooldown-dt);
    if(special==='Bounce'&&age>=.25)special=null;
    if(!special)play(speed<5?'Idle':speed>115?'Run':'Walk');
    age+=dt;clock+=dt;
    const angle=wrap(v.yaw-direction*Math.PI/4);
    if(Math.abs(angle)>Math.PI/8+.075)direction=((Math.round(v.yaw/(Math.PI/4))%8)+8)%8;
    const index=atlasOrder[direction];
    const targetWeight=air>0?0:clamp((speed-5)/90,0,1);
    walkWeight+=(targetWeight-walkWeight)*(1-Math.exp(-dt*12));
    gait+=dt*(5+speed*.068);
    const turn=wrap(v.yaw-previousYaw);
    previousYaw=v.yaw;
    turnLean+=(clamp(turn*1.25,-.055,.055)-turnLean)*(1-Math.exp(-dt*16));
    const step=Math.sin(gait*2);
    const pixels=clamp(44*zoom,32,96),ratio=pixels/unitPixels;
    const bob=walkWeight*(1+step)*pixels*.026;
    const breath=Math.sin(clock*3.1)*.012*(1-walkWeight);
    const land=active==='Bounce'?Math.sin(clamp(age/.25,0,1)*Math.PI)*.055:0;
    const stretchX=1+breath+land+walkWeight*step*.012;
    const stretchY=1-breath-land-walkWeight*step*.018;
    const tilt=turnLean+Math.sin(gait)*walkWeight*.022;
    const cx=w*.5,cy=h*.5-air*zoom*groundYScale-bob;
    const raw=poses[index].root;
    const rx=raw[0]*ratio*stretchX,ry=raw[1]*ratio*stretchY;
    const root=[rx*Math.cos(tilt)-ry*Math.sin(tilt),rx*Math.sin(tilt)+ry*Math.cos(tilt)];
    const ribbonPose=ribbon.tick(v.yaw,speed,dt,pixels,root);
    const weight=ribbonPose.motion;
    const tail=ribbonPose.points.map(([x,y])=>[x,y+cy-h*.5]);
    let dx=0,dy=0;
    if(Number.isFinite(worldX)&&Number.isFinite(worldY)){
      if(lastPosition){dx=worldX-lastPosition[0];dy=worldY-lastPosition[1];}
      if(Math.hypot(dx,dy)>100||Math.abs(zoom-zoomOld)>.8){reset();dx=dy=0;}
      lastPosition=[worldX,worldY];zoomOld=zoom;
    }
    for(let i=wake.length-1;i>=0;i--){
      const p=wake[i];p.age+=dt;
      if(p.age>=p.life){wake.splice(i,1);continue;}
      p.x+=p.vx*dt-dx*zoom;p.y+=p.vy*dt-dy*zoom*groundYScale;p.vx*=Math.exp(-dt*.5);p.vy*=Math.exp(-dt*.5);
    }
    if(priorAnchor){priorAnchor[0]-=dx*zoom;priorAnchor[1]-=dy*zoom*groundYScale;}
    if(visible){const [dust,stars]=rates[active];dustCredit+=dust*dt;starCredit+=stars*dt;
      for(;dustCredit>=1;dustCredit--)emit(tail,pixels,weight,false);
      for(;starCredit>=1;starCredit--)emit(tail,pixels,weight,true);
    }
    priorAnchor=tail.at(-1).slice();
    host.style.visibility=visible?'visible':'hidden';
    if(!visible)return;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    for(const p of wake){
      const frac=p.age/p.life, a=(1-frac)**1.43 * Math.min(1,(p.age+.023)*13) * (.79+.21*Math.sin(p.phase+p.age*13));
      particle(cx+p.x,h*.5+p.y,a*.84,pixels*p.size*(1-.32*frac),p.star,p.cool,p.phase+p.age);
    }
    const towardViewer=Math.cos(direction*Math.PI/4)<-.35;
    function drawTail(){
      tailCloud(cx,h*.5,tail,pixels,weight);
      orbit(cx,h*.5,tail,pixels,weight,false);
      orbit(cx,h*.5,tail,pixels,weight,true);
    }
    // The rear-facing pose has its rump on the viewer's side of the body.
    if(!towardViewer)drawTail();
    paintPose(index,gait,walkWeight);
    ctx.globalAlpha=1;
    ctx.save();
    ctx.translate(cx,cy);ctx.rotate(tilt);ctx.scale(stretchX,stretchY);
    ctx.drawImage(scratch,-anchor[0]*ratio,-anchor[1]*ratio,cell*ratio,cell*ratio);
    ctx.restore();
    if(towardViewer)drawTail();
    canvas.dataset.direction=['S','SE','E','NE','N','NW','W','SW'][direction];
    ctx.globalAlpha=1;
  };
  window.biscuitPlayerReady=true;
} catch(e){
  console.warn('Biscuit rendered player unavailable; using original ball',e);
  window.biscuitPlayerReady=false;host.style.visibility='hidden';
}
