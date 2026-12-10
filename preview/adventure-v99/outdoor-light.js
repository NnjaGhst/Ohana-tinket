(() => {
  'use strict';
  // A soft key from the northwest matches the mesh normals and all cast
  // shadows. A baked repeat (256px) keeps broad light fields world-anchored and
  // costs one blend per frame; no per-frame gradients, pixel reads or filters.
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const tileSize=1024, bakeSize=256, patterns=new WeakMap();
  const pools=[
    [87,88,235,172,.31,'207,225,249'],
    [423,193,201,133,.18,'163,203,235'],
    [170,424,232,140,.20,'188,217,248'],
    [811,618,288,177,.29,'200,221,248'],
    [512,878,262,200,.22,'199,214,254'],
    [365,389,190,224,.13,'43,53,92'],
    [831,171,249,178,.14,'41,52,90'],
  ];
  let tile=null;
  function bake() {
    tile=document.createElement('canvas');
    tile.width=tile.height=bakeSize;
    const c=tile.getContext('2d');
    const scale=bakeSize/tileSize;
    c.scale(scale,scale);
    c.fillStyle='rgba(82,108,164,.085)';
    c.fillRect(0,0,tileSize,tileSize);
    for(const [x,y,rx,ry,alpha,color] of pools) {
      for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) {
        const px=x+i*tileSize,py=y+j*tileSize;
        if(px+rx<0||px-rx>tileSize||py+ry<0||py-ry>tileSize) continue;
        c.save();c.translate(px,py);c.scale(rx,ry);
        const pool=c.createRadialGradient(0,0,0,0,0,1);
        pool.addColorStop(0,'rgba('+color+','+alpha+')');
        pool.addColorStop(.4,'rgba('+color+','+alpha*.74+')');
        pool.addColorStop(.76,'rgba('+color+','+alpha*.24+')');
        pool.addColorStop(1,'rgba('+color+',0)');
        c.fillStyle=pool;c.fillRect(-1,-1,2,2);
        c.restore();
      }
    }
  }
  function paint(ctx, x, y, w, h, phase) {
    if (w < 1 || h < 1) return;
    if(!tile)bake();
    let pattern=patterns.get(ctx);
    if(!pattern) {
      pattern=ctx.createPattern(tile,'repeat');
      if(!pattern)return;
      patterns.set(ctx,pattern);
    }
    const drift=reduced.matches?0:Math.sin(phase*.12)*14;
    const stretch=tileSize/bakeSize;
    ctx.save();
    ctx.imageSmoothingEnabled=true;
    ctx.translate(drift,drift*.25);ctx.scale(stretch,stretch);
    ctx.fillStyle=pattern;
    ctx.fillRect((x-drift)/stretch,(y-drift*.25)/stretch,w/stretch,h/stretch);
    ctx.restore();
  }

  // Reuse the game's own shadow kernel. Keep the contact point of scenery, but
  // stretch its soft outer falloff to the southeast, away from moonlight.
  function shadow(draw, x, y, rx, ry, opacity) {
    if (opacity < .3) {
      const length=Math.min(19,Math.max(1.8,rx*.47));
      draw(x+length*.79,y+length*.69,rx*1.35,ry*1.18,opacity*1.13);
    } else {
      draw(x,y,rx,ry,opacity*.84);
    }
  }
  const sproutPalette=Object.freeze({sky:'#d9e8ff',ground:'#645776',key:'#e6edff',direction:[-2.8,4,-2.3]});
  window.stardustOutdoorLight=Object.freeze({paint,shadow,sproutPalette});
})();
