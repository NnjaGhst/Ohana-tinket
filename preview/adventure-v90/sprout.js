(() => {
  const size = 112;
  const scale = 92 / size;
  const base = '../preview/adventure-v90/';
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

  const spacing = 42;
  const maxTrail = 192;
  let mode, position, trail, needsLink, age, direction, motion, ferryRide;
  function reset() {
    mode = 'waiting';
    position = null;
    trail = [];
    needsLink = true;
    age = 0;
    direction = 0;
    motion = 'idle';
    ferryRide = null;
  }
  reset();

  function face(dx,dy) {
    if (Math.hypot(dx,dy)>1) direction = (Math.round(Math.atan2(-dx,dy)*4/Math.PI)+8)%8;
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
  function update(dt, player, canWalk, visible, platform) {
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
    let distance = 0;
    let pending = position;
    for (const next of trail) {
      distance += Math.hypot(next.x-pending.x,next.y-pending.y);
      pending = next;
    }
    const allowance = distance-spacing;
    const target = trail[0];
    if (target?.ferry) {
      motion = 'idle';
      const pose = platform(target.ferry);
      if (pose.dock===target.dock && Math.hypot(pose.x-position.x,pose.y-position.y)<33) {
        ferryRide = {ferry:target.ferry,dock:target.dock};
      }
      return;
    }
    const takeTransit = position.transit || target?.transit;
    const canLeave = target && (takeTransit || linkSafe(position,target,canWalk));
    const advancing = canLeave && (allowance>1 || position.transit);
    const nextMotion = advancing
      ? (takeTransit==='jump' ? 'jump' : allowance>58 ? 'run' : 'walk')
      : 'idle';
    if (motion!==nextMotion) {
      motion = nextMotion;
      age = 0;
    }
    if (!advancing) return;

    let budget = Math.min((motion==='run'?205:148)*dt, position.transit ? Infinity : allowance);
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
  function draw(context, groundX, groundY, time, found, playerX, playerY) {
    const point = found ? position : {x:groundX,y:groundY,height:0};
    if (!point) return false;
    if (!found || mode==='happy') face(playerX-point.x,playerY-point.y);
    const clip = !found ? 'idle' : mode==='happy' ? 'happy' : motion;
    const atlas = sheet(clip);
    const [frames,seconds] = clips[clip];
    const progress = (found?age:time)/seconds;
    const frame = Math.min(frames-1,Math.floor((clip==='happy'||clip==='jump'
      ? Math.min(1,progress) : progress%1)*frames));
    const width = size*scale;
    const ready = atlas.complete && atlas.naturalWidth;
    context.save();
    context.fillStyle = '#21122b65';
    context.beginPath();
    context.ellipse(point.x,point.y+2,12,5,0,0,Math.PI*2);
    context.fill();
    if (ready) context.drawImage(atlas,frame*size,direction*size,size,size,
      point.x-width/2,point.y-point.height-74*scale,width,width);
    context.restore();
    return Boolean(ready);
  }

  window.stardustSprout = {reset,discover,update,draw,position:()=>position};
})();
