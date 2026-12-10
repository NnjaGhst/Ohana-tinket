(() => {
  const size = 112;
  const scale = 92 / size;
  const base = '../preview/adventure-v90/';
  const tailFx=window.createSproutTailFx?.();
  let ribbon;
  const clips = {
    idle: [6, 2],
    walk: [8, .8],
    run: [8, .53],
    happy: [21, 1.75],
    jump: [9, 1],
  };
  const sheets = new Map();
  function sheet(name) {
    if (!sheets.has(name)) {
      const image = new Image();
      image.src = base + 'sprout-' + name + '.webp';
      sheets.set(name, image);
    }
    return sheets.get(name);
  }
  // Start loading the discovery animation as soon as the preview opens.
  sheet('idle');
  sheet('happy');
  sheet('walk');
  sheet('run');

  const spacing = 83;
  const maxTrail = 192;
  let mode, position, trail, needsLink, age, direction, motion, ferryRide;
  let roamGoal, roamNext, roamClock, lastPlayer, heading, playerSpeed;
  let speed, poseSpeed, gait, viewDirection, lastDraw, flank, flankAt, displayedRow, gaitClip;
  const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));
  const ease = (lo,hi,x) => {
    const t=clamp((x-lo)/(hi-lo),0,1);
    return t*t*(3-2*t);
  };
  const wrap = (n,m) => ((n%m)+m)%m;
  function reset() {
    tailFx?.reset();
    ribbon?.reset();
    window.sproutRig3D?.reset();
    mode = 'waiting';
    position = null;
    trail = [];
    needsLink = true;
    age = 0;
    direction = 0;
    viewDirection = null;
    displayedRow = null;
    gaitClip = 'idle';
    lastDraw = null;
    speed = poseSpeed = gait = 0;
    flank = 1;
    flankAt = 0;
    motion = 'idle';
    ferryRide = null;
    roamGoal = null; roamNext = roamClock = playerSpeed = 0; lastPlayer = null; heading = null;
  }
  reset();

  function face(dx,dy) {
    if (Math.hypot(dx,dy)>.12) direction = wrap(Math.atan2(-dx,dy)*4/Math.PI,8);
  }
  function discover([x,y], playerX,playerY) {
    reset();
    position = {x,y,height:0,transit:null};
    mode = 'happy';
    face(playerX-x,playerY-y);
  }
  function restore(player, canWalk) {
    position = null;
    for (const [dx,dy] of [[-spacing,0],[spacing,0],[0,spacing],[0,-spacing],[0,0]]) {
      const x = player.x+dx, y = player.y+dy;
      const candidate = {x,y,height:0,transit:null};
      if (canWalk(x,y) && linkSafe(candidate,player,canWalk)) {
        position = candidate;
        break;
      }
    }
    mode = 'following';
  }
  function linkSafe(from, to, canWalk) {
    if (to.transit) return false;
    const steps = Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/4));
    for (let i=1;i<=steps;i++) {
      if (!canWalk(from.x+(to.x-from.x)*i/steps,from.y+(to.y-from.y)*i/steps)) return false;
    }
    return true;
  }
  function setMotion(next) {
    if (motion!==next) {
      // Only restart the one-shot on a genuine jump transition.
      if (next==='jump') age=0;
      motion=next;
    }
  }
  function pace(goal,room,dt) {
    // Limit acceleration and brake before the target, rather than snapping
    // between fixed walk/run speeds on every path replan.
    const desired=Math.min(goal,Math.sqrt(2*515*Math.max(0,room)));
    speed+=clamp(desired-speed,-515*dt,405*dt);
    return speed;
  }
  function observePlayer(dt, player) {
    roamClock+=dt;
    if (lastPlayer && dt>0) {
      const dx=player.x-lastPlayer.x, dy=player.y-lastPlayer.y;
      const len=Math.hypot(dx,dy), blend=1-Math.exp(-7*dt);
      playerSpeed+=(Math.min(260,len/dt)-playerSpeed)*blend;
      if (len>.30 && !player.transit) {
        const nx=dx/len, ny=dy/len;
        if (!heading) heading={x:nx,y:ny};
        else {
          heading.x+=(nx-heading.x)*blend;
          heading.y+=(ny-heading.y)*blend;
        }
      }
    }
    lastPlayer={x:player.x,y:player.y};
  }
  function roam(dt,player,canWalk) {
    // Independent routes are for walkable ground. Preserve recorded jumps and ferry crossings.
    if (position.transit || player.transit || trail.some(p=>p.transit)) {
      roamGoal=null; roamNext=0;
      return false;
    }
    const gap=Math.hypot(player.x-position.x,player.y-position.y);
    if (roamClock>=roamNext) {
      roamNext=roamClock+.24;
      roamGoal=null;
      if (gap>=64 && gap<=116 && playerSpeed<11 && linkSafe(position,player,canWalk)) {
        roamGoal={...position};
      } else {
        const forward=heading && Math.hypot(heading.x,heading.y)>.2
          ? Math.atan2(heading.y,heading.x)
          : Math.atan2(player.y-position.y,player.x-position.x);
        const side=flank;
        const radius=87+14*Math.sin(roamClock*1.04);
        const drift=.32*Math.sin(roamClock*1.41);
        // Try a loose flank first, then wider rear and opposite flank alternatives.
        for (const offset of [side*1.78+drift,side*2.35,Math.PI,-side*1.82,-side*2.42]) {
          const angle=forward+offset;
          const p={x:player.x+Math.cos(angle)*radius,y:player.y+Math.sin(angle)*radius,height:0,transit:null};
          if (canWalk(p.x,p.y) && linkSafe(position,p,canWalk) && linkSafe(p,player,canWalk)) {
            roamGoal=p;
            // Keep the chosen flank stable until obstacles make the other side useful.
            const newSide=Math.sign(offset);
            if (Math.abs(offset)<2.8 && newSide!==flank && roamClock>=flankAt) {
              flank=newSide;flankAt=roamClock+2;
            }
            break;
          }
        }
      }
      // When both ends of a shortcut are safe, keep it as the first breadcrumb
      // so loss of line of sight can return to the verified path without backtracking.
      if (roamGoal) {
        trail=[roamGoal,player];
        needsLink=false;
      }
    }
    if (!roamGoal) return false;
    const dx=roamGoal.x-position.x, dy=roamGoal.y-position.y;
    const len=Math.hypot(dx,dy);
    if (len<.45) { pace(0,0,dt);setMotion('idle');return true; }
    const goal=132+84*Math.max(ease(113,169,gap),ease(86,148,len));
    const s=Math.min(1,pace(goal,len-.25,dt)*dt/len);
    const next={x:position.x+s*dx,y:position.y+s*dy,height:0,transit:null};
    if (!linkSafe(position,next,canWalk)) { roamGoal=null; roamNext=0; return false; }
    face(dx,dy);
    setMotion('walk');
    position=next;
    return true;
  }
  function advance(dt, player, canWalk, visible, platform) {
    observePlayer(dt, player);
    if (mode==='waiting') restore(player, canWalk);
    if (!position) {
      restore(player, canWalk);
      if (!position) return;
    }
    const last = trail.at(-1);
    if (needsLink && linkSafe(position,player,canWalk)) needsLink = false;
    if (!needsLink && (!last || last.transit!==player.transit ||
        Math.hypot(last.x-player.x,last.y-player.y,last.height-player.height)>=6)) {
      trail.push(player);
      if (trail.length>maxTrail) {
        trail.length=0;
        needsLink = true;
        if (!visible(position) && !player.transit && !ferryRide) restore(player,canWalk);
      }
    }
    age += dt;
    if (mode==='happy') {
      if (age<clips.happy[1]) return;
      mode = 'following';
      age = 0;
    }

    if (ferryRide) {
      pace(0,0,dt);
      const pose = platform(ferryRide.ferry);
      position = {x:pose.x,y:pose.y,height:0,transit:'ferry'};
      if (pose.dock && pose.dock!==ferryRide.dock) {
        const {ferry} = ferryRide;
        const landing = pose.dock==='north'
          ? ferry.landNorth || [pose.x+42,pose.y]
          : ferry.landSouth || [pose.x-42,pose.y];
        if (canWalk(...landing)) position = {x:landing[0],y:landing[1],height:0,transit:null};
        while (trail[0]?.ferry===ferry) trail.shift();
        if (!trail.length) needsLink = true;
        ferryRide = null;
      }
      return;
    }
    if (roam(dt,player,canWalk)) return;
    let distance = 0;
    let pending = position;
    for (const next of trail) {
      distance += Math.hypot(next.x-pending.x,next.y-pending.y);
      pending = next;
    }
    const allowance = distance-(trail.some(p=>p.transit)?32:spacing);
    const target = trail[0];
    if (target?.ferry) {
      pace(0,0,dt);
      setMotion('idle');
      const pose = platform(target.ferry);
      if (pose.dock===target.dock && Math.hypot(pose.x-position.x,pose.y-position.y)<33) {
        ferryRide = {ferry:target.ferry,dock:target.dock};
      }
      return;
    }
    const takeTransit = position.transit || target?.transit;
    const canLeave = target && (takeTransit || linkSafe(position,target,canWalk));
    const advancing = canLeave && (allowance>1 || position.transit);
    setMotion(advancing ? (takeTransit==='jump'?'jump':'walk') : 'idle');
    if (!advancing) { pace(0,0,dt);return; }

    const urgency=ease(37,103,allowance);
    const drivingSpeed=takeTransit ? 178 : 135+70*urgency;
    let budget=Math.min(pace(drivingSpeed,takeTransit?Infinity:allowance,dt)*dt,
      position.transit ? Infinity : allowance);
    while (trail.length && budget>0) {
      const point = trail[0];
      if (point.ferry) break;
      if (!position.transit && !point.transit && !linkSafe(position,point,canWalk)) break;
      const dx = point.x-position.x, dy = point.y-position.y;
      const segment = Math.hypot(dx,dy,point.height-position.height);
      face(dx,dy);
      if (segment<=budget) {
        position = trail.shift();
        budget -= segment;
      } else {
        const part = budget/segment;
        position = {x:position.x+dx*part,y:position.y+dy*part,
          height:position.height+(point.height-position.height)*part,
          transit:position.transit || point.transit};
        break;
      }
    }
  }
  const pointIsWalking=(before,after)=>before.transit!=='ferry' && after.transit!=='ferry';
  function update(dt, player, canWalk, visible, platform) {
    const before=position;
    advance(dt,player,canWalk,visible,platform);
    const travel=before&&position?Math.hypot(position.x-before.x,position.y-before.y):0;
    // Teleports/respawns and ferry motion should not animate paws.
    const step=travel<=245*dt && !position?.transit && !before?.transit && motion!=='jump' ? travel : 0;
    const measured=dt>0?step/dt:0;
    if (before && position && travel>.22 && travel<=270*dt && pointIsWalking(before,position)) {
      // Use her actual motion, not the instantaneous direction of each waypoint.
      face(position.x-before.x,position.y-before.y);
    }
    if (motion!=='jump' && !position?.transit) speed=Math.min(speed,measured+3);
    poseSpeed+=(measured-poseSpeed)*(1-Math.exp(-dt*12));
    gait=wrap(gait+step/(102+15*ease(106,192,poseSpeed)),1);
  }
  function draw(context, groundX, groundY, time, found, playerX, playerY, groundScale=1,cameraYaw=0) {
    const point = found ? position : {x:groundX,y:groundY,height:0};
    if (!point) return false;
    if (!found || mode==='happy') face(playerX-point.x,playerY-point.y);
    const dt=lastDraw===null?0:clamp(time-lastDraw,0,.09);
    lastDraw=time;
    if (viewDirection===null) viewDirection=direction;
    const turn=wrap(direction-viewDirection+4,8)-4;
    viewDirection=wrap(viewDirection+clamp(turn*(1-Math.exp(-14*dt)),-18*dt,18*dt),8);
    if (displayedRow===null || Math.abs(wrap(viewDirection-displayedRow+4,8)-4)>.60) {
      displayedRow=wrap(Math.round(viewDirection),8);
    }

    // Only one clip, one pose and one direction are drawn per frame.
    // Hysteresis prevents idle/walk/run from flipping back and forth at a boundary.
    if (!found || point.transit==='ferry') gaitClip='idle';
    else if (gaitClip==='idle' && poseSpeed>25) gaitClip='walk';
    else if (gaitClip==='walk') {
      if (poseSpeed<12) gaitClip='idle';
      else if (poseSpeed>166) gaitClip='run';
    } else if (gaitClip==='run' && poseSpeed<138) gaitClip='walk';
    let clip=found && mode==='happy' ? 'happy'
      : found && motion==='jump' ? 'jump' : gaitClip;
    const air=point.height || 0;
    const project=context.getTransform?.();
    if(project&&context.canvas){
      const x=project.a*point.x+project.c*(point.y-air)+project.e;
      const y=project.b*point.x+project.d*(point.y-air)+project.f;
      const pad=(Math.abs(project.a)+Math.abs(project.d))*60;
      if(x < -pad || y < -pad || x > context.canvas.width+pad || y > context.canvas.height+pad) {
        ribbon?.reset();
        return true;
      }
    }
    const yaw=-viewDirection*Math.PI/4+cameraYaw;
    const rigPose=window.sproutRig3D?.project(clip,yaw,dt,time,poseSpeed);
    if(rigPose){
      if(!ribbon) ribbon=window.createBiscuitTailRibbon?.();
      const p=ribbon?.tick(yaw,poseSpeed,dt,51,[rigPose.ax,rigPose.ay]).points;
      // Anchor the shared ribbon at the Sprout’s actual animated tail bone.
      const co=Math.cos(cameraYaw),si=Math.sin(cameraYaw);
      const projectPoint=(u,v)=>[point.x+co*u-si*v,point.y+si*u+co*v];
      const ribbonPoints=p&&p.map(([x,y])=>projectPoint(rigPose.ax+x-p[0][0],-air+(rigPose.ay+y-p[0][1])/groundScale));
      context.save();
      shadow(context,point,air);
      tailFx?.drawBehind(context,{x:point.x,y:point.y,height:air,time,direction:viewDirection,speed:poseSpeed,found,clip,frame:0,ribbonPoints});
      context.translate(point.x,point.y);context.rotate(cameraYaw);
      context.drawImage(rigPose.surface,rigPose.left,-air+rigPose.top/groundScale,rigPose.w,rigPose.w/groundScale);
      context.restore();
      return true;
    }
    let atlas=sheet(clip);
    if (!atlas.complete || !atlas.naturalWidth) {
      clip='idle';atlas=sheet(clip);
    }
    const [frames,seconds]=clips[clip];
    const phase=clip==='walk'||clip==='run' ? gait
      : clip==='idle' ? wrap(time/seconds,1) : clamp(age/seconds,0,1);
    const frame=Math.min(frames-1,Math.floor(phase*frames));
    const width=size*scale, left=point.x-width/2, top=point.y-air-74*scale;
    context.save();
    shadow(context,point,air);
    if (!atlas.complete || !atlas.naturalWidth) { context.restore();return false; }
    tailFx?.drawBehind(context,{x:point.x,y:point.y,height:air,time,direction:displayedRow,speed:poseSpeed,found,clip,frame});
    context.translate(point.x,point.y);context.rotate(cameraYaw);context.translate(-point.x,-point.y);
    const cameraRow=wrap(Math.round(displayedRow-cameraYaw*4/Math.PI),8);
    context.drawImage(atlas,frame*size,cameraRow*size,size,size,left,top,width,width);
    window.drawSproutFurGlints?.(context,{clip,frame,row:displayedRow,left,top,scale,time});
    context.restore();
    return true;
  }

  function shadow(context,point,air) {
    const shade=context.createRadialGradient(point.x+2,point.y+2,1,point.x+2,point.y+2,14+air*.12);
    shade.addColorStop(0,'rgba(24,16,43,'+Math.max(.10,.48-air*.009)+')');
    shade.addColorStop(.55,'rgba(24,16,43,'+Math.max(.03,.24-air*.005)+')');
    shade.addColorStop(1,'rgba(24,16,43,0)');
    context.fillStyle=shade;
    context.beginPath();
    context.ellipse(point.x+2,point.y+2,14+air*.12,5+air*.035,0,0,Math.PI*2);
    context.fill();
  }
  window.stardustSprout = {reset,discover,update,draw,position:()=>position};
})();
