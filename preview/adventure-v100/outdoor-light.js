(() => {
  'use strict';
  // A soft key from the northwest matches the mesh normals and all cast
  // shadows. A baked repeat (256px) keeps broad light fields world-anchored and
  // costs one blend per frame; no per-frame gradients, pixel reads or filters.
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const tileSize=1024, bakeSize=256, patterns=new WeakMap();
  // Sky openings are neither circular spotlights nor repeating strips. The
  // broad luminous fields trail diagonally into interleaved blue-violet shade.
  const pools=[
    [93,100,258,146,.49,'213,237,255', .43],
    [460,91,226,122,.35,'172,213,250', .34],
    [114,412,230,121,.35,'204,231,255', .59],
    [342,620,287,145,.51,'213,231,252', .43],
    [825,642,232,133,.48,'218,232,255', .49],
    [675,951,281,142,.40,'194,224,255', .40],
    [357,314,213,166,.26,'39,44,82', .55],
    [813,180,255,170,.28,'33,41,77', .53],
    [122,755,202,166,.22,'41,46,87', .26],
    [607,528,168,137,.20,'51,44,92', .69],
  ];
  let tile=null;
  function bake() {
    tile=document.createElement('canvas');
    tile.width=tile.height=bakeSize;
    const c=tile.getContext('2d');
    const scale=bakeSize/tileSize;
    c.scale(scale,scale);
    c.fillStyle='rgba(76,106,166,.10)';
    c.fillRect(0,0,tileSize,tileSize);
    for(const [x,y,rx,ry,alpha,color,angle] of pools) {
      for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) {
        const px=x+i*tileSize,py=y+j*tileSize;
        const reach=Math.max(rx,ry);
        if(px+reach<0||px-reach>tileSize||py+reach<0||py-reach>tileSize) continue;
        c.save();c.translate(px,py);c.rotate(angle);c.scale(rx,ry);
        const pool=c.createRadialGradient(0,0,0,0,0,1);
        pool.addColorStop(0,'rgba('+color+','+alpha+')');
        pool.addColorStop(.28,'rgba('+color+','+alpha*.91+')');
        pool.addColorStop(.52,'rgba('+color+','+alpha*.58+')');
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
      const length=Math.min(43,Math.max(2.4,rx*.86));
      draw(x+length*.77,y+length*.64,rx*1.48,ry*1.38,opacity*1.54);
    } else {
      draw(x,y,rx,ry,opacity*.88);
    }
  }
  const sproutPalette=Object.freeze({sky:'#d9e8ff',ground:'#645776',key:'#e6edff',direction:[-2.8,4,-2.3]});
  window.stardustOutdoorLight=Object.freeze({paint,shadow,sproutPalette});
})();
