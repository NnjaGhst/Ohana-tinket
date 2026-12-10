(() => {
  const {kit, sprites} = window.stardustArtSpec;
  const path = '../preview/adventure-v82/art/';
  const images = new Map();
  function image(name) {
    if (!images.has(name)) {
      const sprite = new Image();
      sprite.src = path + name;
      images.set(name, sprite);
    }
    const sprite = images.get(name);
    return sprite.naturalWidth ? sprite : null;
  }

  const marker = document.getElementById('biscuitMapPosition');
  const [mapLeft,mapTop,mapRight,mapBottom] = kit.minimap.portrait.marker_bounds_xyxy;
  const clamp01 = value => Math.max(0, Math.min(1, value));
  function updateMarker(x,y,width,height) {
    const left = (mapLeft + (mapRight-mapLeft)*clamp01(x/width))/288;
    const top = (mapTop + (mapBottom-mapTop)*clamp01(y/height))/180;
    marker.style.transform = `translate(${left*100}%,${top*100}%)`;
  }

  const [tileWidth,tileHeight] = kit.wall_canvas_px;
  const [offsetX,offsetY] = kit.draw_offset_px;
  const wallKeys = Object.keys(kit.walls);
  const halfTile = kit.grid_px/2;
  const wallScale = 0.60;
  const jointLength = halfTile*wallScale;
  const stageWalls = new WeakMap();

  function buildWalls(walls) {
    const segments = walls.map(([x,y,w,h]) => {
      const vertical = h>w;
      return {
        vertical,
        cross: vertical ? x+w/2 : y+h/2,
        ends: vertical ? [y,y+h] : [x,x+w],
        thickness: Math.min(w,h),
        joins: [null,null],
      };
    });
    const caps = [];
    const direction = (segment,end) => (segment.vertical ? 'sn' : 'ew')[end];
    function connect(segment,end,other,cross) {
      segment.ends[end] = cross;
      segment.joins[end] = other;
    }
    for (const h of segments.filter(segment => !segment.vertical)) {
      for (const v of segments.filter(segment => segment.vertical)) {
        const hEnd = Math.abs(h.ends[0]-v.cross)<Math.abs(h.ends[1]-v.cross) ? 0 : 1;
        const vEnd = Math.abs(v.ends[0]-h.cross)<Math.abs(v.ends[1]-h.cross) ? 0 : 1;
        const nearH = Math.abs(h.ends[hEnd]-v.cross)<=v.thickness/2+6;
        const nearV = Math.abs(v.ends[vEnd]-h.cross)<=h.thickness/2+6;
        const insideH = v.cross>=h.ends[0] && v.cross<=h.ends[1];
        const insideV = h.cross>=v.ends[0] && h.cross<=v.ends[1];
        if (nearH && nearV && !h.joins[hEnd] && !v.joins[vEnd]) {
          const key = 'corner_'+direction(v,vEnd)+direction(h,hEnd);
          const scale = Math.min(wallScale,(h.ends[1]-h.ends[0])/kit.grid_px,(v.ends[1]-v.ends[0])/kit.grid_px);
          caps.push(tile(key,v.cross,h.cross,scale,scale));
          connect(h,hEnd,{inset:halfTile*scale},v.cross);
          connect(v,vEnd,{inset:halfTile*scale},h.cross);
        } else {
          if (nearH && insideV && !h.joins[hEnd]) connect(h,hEnd,{inset:0},v.cross);
          if (nearV && insideH && !v.joins[vEnd]) connect(v,vEnd,{inset:0},h.cross);
        }
      }
    }
    const strips = [];
    for (const [index,segment] of segments.entries()) {
      const {vertical,cross,ends,joins} = segment;
      if (ends[1]<=ends[0]) continue;
      const place = (key,center,stretch) => tile(key,vertical?cross:center,vertical?center:cross,
        vertical?wallScale:stretch,vertical?stretch:wallScale);
      const capScale = Math.min(wallScale,(ends[1]-ends[0])/kit.grid_px);
      const length = halfTile*capScale;
      for (let end=0;end<2;end++) {
        if (joins[end]) continue;
        caps.push(place('end_open_'+direction(segment,end),ends[end],capScale));
        joins[end] = {inset:length};
      }
      const start = ends[0]+joins[0].inset;
      const span = ends[1]-joins[1].inset-start;
      if (span<=0) continue;
      const count = Math.ceil(span/(jointLength*2));
      const step = span/count;
      for (let part=0;part<count;part++) {
        const key = `straight_${vertical?'ns':'ew'}_${1+(index+part)%4}`;
        strips.push(place(key,start+(part+0.5)*step,(step+0.8)/kit.grid_px));
      }
    }
    return {tiles:[...strips,...caps], chunks:new Map()};
  }

  function tile(key,x,y,sx,sy) {
    const ports = Object.values(kit.walls[key].ports);
    const centerX = ports.find(([a])=>a>0 && a<kit.grid_px)?.[0] ?? halfTile;
    const centerY = ports.find(([,b])=>b>0 && b<kit.grid_px)?.[1] ?? halfTile;
    return {
      index:wallKeys.indexOf(key),
      x:x+(offsetX-centerX)*sx, y:y+(offsetY-centerY)*sy,
      w:tileWidth*sx, h:tileHeight*sy,
    };
  }
  function inView(box,x,y,w,h) {
    return box.x+box.w>x && box.y+box.h>y && box.x<x+w && box.y<y+h;
  }
  function drawTile(context,atlas,box,x=0,y=0) {
    context.drawImage(atlas,box.index%4*tileWidth,Math.floor(box.index/4)*tileHeight,tileWidth,tileHeight,
      box.x-x,box.y-y,box.w,box.h);
  }

  const chunkSize = 256;
  function shadowChunk(shadows,layout,left,top) {
    const key = left+','+top;
    if (layout.chunks.has(key)) return layout.chunks.get(key);
    const tiles = layout.tiles.filter(box=>inView(box,left,top,chunkSize,chunkSize));
    if (!tiles.length) return null;
    const chunk = document.createElement('canvas');
    chunk.width = chunk.height = chunkSize;
    const context = chunk.getContext('2d',{willReadFrequently:true});
    context.fillStyle = '#000';
    context.fillRect(0,0,chunkSize,chunkSize);
    context.globalCompositeOperation = 'lighten';
    for (const box of tiles) drawTile(context,shadows,box,left,top);
    const pixels = context.getImageData(0,0,chunkSize,chunkSize);
    for (let i=0;i<pixels.data.length;i+=4) {
      pixels.data[i+3] = pixels.data[i]*0.65;
      pixels.data[i] = 17;
      pixels.data[i+1] = 10;
      pixels.data[i+2] = 35;
    }
    context.putImageData(pixels,0,0);
    if (layout.chunks.size>=24) layout.chunks.delete(layout.chunks.keys().next().value);
    layout.chunks.set(key,chunk);
    return chunk;
  }
  function drawWalls(context,stage,x,y,w,h) {
    const walls = image('walls.webp');
    const shadows = image('shadows.webp');
    if (!walls || !shadows) return false;
    if (!stageWalls.has(stage)) stageWalls.set(stage,buildWalls(stage.walls));
    const layout = stageWalls.get(stage);
    for (let top=Math.floor(y/chunkSize)*chunkSize;top<y+h;top+=chunkSize) {
      for (let left=Math.floor(x/chunkSize)*chunkSize;left<x+w;left+=chunkSize) {
        const shadow = shadowChunk(shadows,layout,left,top);
        if (shadow) context.drawImage(shadow,left,top);
      }
    }
    for (const box of layout.tiles) if (inView(box,x,y,w,h)) drawTile(context,walls,box);
    return true;
  }

  // Ambient foliage is based on Quaternius’ CC0 Ultimate Stylized Nature Pack.
  const foliage = {
    'cloudshore-landing/starleaf-tree.webp': ['Moonveil_Maple','Silvermist_Pine','Birch','Willow','Moonveil_Maple_Original_Colors','Silvermist_Pine_Original_Colors'],
    'windwhisper-terraces/lavender-fern.webp': ['Fern','Berry_Bush','Leafy_Bush'],
    'celestial-refuge/luminous-moonbells.webp': ['Moonbell_Flowers','Starblossom_Bush'],
    'cloudshore-landing/golden-starflowers.webp': ['Grass_Tufts','Floating_Seed_Puffs','Starblossom_Bush'],
    'sky-sprout-garden/glass-petal-succulent.webp': ['Mushroom','Sleepy_Mushrooms'],
  };
  // The atlas pivot is a placement reference, not always the exact center of the stem.
  // Measured across the last visible rows of each source atlas' resting pose.
  const plantContacts = {
    Moonveil_Maple: [116,.075], Silvermist_Pine: [81,.067],
    Birch: [93,.062], Willow: [90,.066],
    Moonveil_Maple_Original_Colors: [116,.075], Silvermist_Pine_Original_Colors: [81,.067],
    Fern: [96,.068], Berry_Bush: [100,.103], Leafy_Bush: [87,.114],
    Moonbell_Flowers: [104,.106], Starblossom_Bush: [94,.112], Grass_Tufts: [100,.133],
    Floating_Seed_Puffs: [78,.092], Mushroom: [113,.079], Sleepy_Mushrooms: [81,.093],
  };
  function plantSpec(key,x,y) {
    const choices = foliage[key];
    if (!choices) return null;
    const phase = Math.round(x*13+y*7);
    const name = choices[(phase%choices.length+choices.length)%choices.length];
    const spec = sprites[name];
    return spec ? {name,phase,spec} : null;
  }
  // Height and silhouette footprint share the same root as the mesh renderer.
  const meshHeight={Moonveil_Maple:.895,Silvermist_Pine:1.154,Starblossom_Bush:.666,
    Willow:.813,Birch:1.356,Berry_Bush:.702,Leafy_Bush:.739,Fern:.266,Grass_Tufts:.31,
    Mushroom:.608,Moonveil_Maple_Original_Colors:.895,Silvermist_Pine_Original_Colors:1.154,
    Sleepy_Mushrooms:.284,Floating_Seed_Puffs:.221,Moonbell_Flowers:.305};
  function plantProfile(key,x,y,size) {
    const plant=plantSpec(key,x,y);
    if(!plant)return null;
    const {name,spec}=plant,w=size*1.35;
    return {x:x+(plantContacts[name][0]-spec.previewPivotPx[0])*w/spec.frameWidth,
      y:y-w/spec.frameHeight,width:w,height:w*meshHeight[name],
      canopy:/Maple|Pine|Willow|Birch/.test(name)};
  }
  function drawPlantContact(shadow,key,x,y,size) {
    const plant = plantSpec(key,x,y);
    if (!plant) return false;
    const {name,spec} = plant;
    const [pivotX] = spec.previewPivotPx;
    const [contactX,span] = plantContacts[name];
    const width = size*1.35;
    const rootX = x+(contactX-pivotX)/spec.frameWidth*width;
    const rootY = y-width/spec.frameHeight;
    const rx = Math.max(2,width*span), ry = Math.max(1.6,rx*.36);
    // Compact low-contrast ambient grounding first, then a small soft contact kernel.
    // Avoid a detached hard ellipse; let the plant silhouette cover its darkest point.
    shadow(rootX+rx*.16,rootY+ry*.17,rx*1.85,ry*1.72,.19);
    shadow(rootX,rootY,rx,ry,.44);
    return true;
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const reactions = new WeakMap();
  function drawSheet(context,sheet,frame,columns,frameWidth,frameHeight,x,y,w,h) {
    context.drawImage(sheet,frame%columns*frameWidth,Math.floor(frame/columns)*frameHeight,
      frameWidth,frameHeight,x,y,w,h);
  }
  function drawPlant(context,stage,key,x,y,size,px,py,speed,flight,time) {
    const plant = plantSpec(key,x,y);
    if (!plant) return false;
    const {name,phase,spec} = plant;
    let frame = still.matches ? 0 : Math.floor(time*spec.fps+phase)%spec.frames;
    if (!spec.loop && !still.matches) {
      if (!reactions.has(stage)) reactions.set(stage,new Map());
      const states = reactions.get(stage);
      const id = x+','+y;
      const isSeed = spec.activation === 'jump touches seed head';
      const isMushroom = spec.activation === 'nearby run by';
      const active = isSeed
        ? Boolean(flight) && Math.hypot(px-x,py-y)<42
        : !flight && Math.hypot(px-x,py-y)<(isMushroom?58:36) && speed>(isMushroom?110:3);
      const state = states.get(id) || {start:-Infinity,near:false};
      if (active && !state.near && time-state.start>=spec.frames/spec.fps) state.start = time;
      state.near = active;
      states.set(id,state);
      const age = Math.floor((time-state.start)*spec.fps);
      frame = age<spec.frames ? age : 0;
    }
    const [pivotX,pivotY] = spec.previewPivotPx;
    const width = size*1.35;
    const [contactX] = plantContacts[name];
    const rootX = x+(contactX-pivotX)/spec.frameWidth*width;
    const rootY = y-width/spec.frameHeight;
    if ((spec.loop || frame===0) &&
        (window.stardustPerspective?.draw(context,name,rootX,rootY) ||
         (!still.matches && window.stardustPlantViews?.draw(context,stage,name,rootX,rootY,width,px,py,time,phase)))) return true;
    const sheet=image(spec.image);
    if(!sheet) return false;
    drawSheet(context,sheet,frame,spec.columns,spec.frameWidth,spec.frameHeight,
      x-pivotX/spec.frameWidth*width,y-pivotY/spec.frameHeight*width,width,width);
    return true;
  }

  // Set next to existing landing points on safe ground, clear of the transport lane.
  const pools = {
    'Starleaf Bend':{name:'Moonwell_Pool',x:525,y:1992,size:152},
    'Moonbell Nooks':{name:'Silver_Bend_Pool',x:468,y:2158,size:158},
  };
  const ripples = new WeakMap();
  const buffer = document.createElement('canvas');
  buffer.width = buffer.height = 192;
  const rippleContext = buffer.getContext('2d');
  function land(stage,x,y,time) {
    const pool = pools[stage.name];
    if (still.matches || !pool || Math.hypot(pool.x-x,pool.y-y)>110) return;
    if (time-(ripples.get(stage)?.time ?? -Infinity)<1.2) return;
    const dx = x-pool.x, dy = y-pool.y, distance = Math.hypot(dx,dy);
    const inset = Math.min(1,15/(distance||1));
    ripples.set(stage,{time,x:96+dx*inset,y:96+dy*inset});
  }
  function drawPools(context,stage,x,y,w,h,time) {
    const pool = pools[stage.name];
    if (!pool) return;
    const {name,size} = pool;
    const left = pool.x-size/2, top = pool.y-size/2;
    if (!inView({x:left,y:top,w:size,h:size},x,y,w,h)) return;
    const base = image(name+'.webp');
    if (base) context.drawImage(base,left,top,size,size);
    const lily = sprites.Lily_Pad;
    const lilySheet = image(lily.image);
    if (lilySheet) drawSheet(context,lilySheet,still.matches?0:Math.floor(time*lily.fps)%lily.frames,
      lily.columns,lily.frameWidth,lily.frameHeight,pool.x-16,pool.y-18,24,24);
    const ripple = ripples.get(stage);
    const mask = image(name+'_Water_Mask.webp');
    const sheet = image('Landing_Ripple.webp');
    if (!ripple || !mask || !sheet || still.matches) return;
    const frame = Math.floor((time-ripple.time)*20);
    if (frame<0 || frame>=24) return;
    rippleContext.clearRect(0,0,192,192);
    drawSheet(rippleContext,sheet,frame,6,192,192,ripple.x-78,ripple.y-78,156,156);
    rippleContext.globalCompositeOperation = 'destination-in';
    rippleContext.drawImage(mask,0,0,192,192);
    rippleContext.globalCompositeOperation = 'source-over';
    context.drawImage(buffer,left,top,size,size);
  }
  const shadowFloorPaths=new WeakMap();
  function projectPlants(stage,left,top,w,h,time,extra=[],context=null) {
    const plants=[...extra];
    for(const [key,x,y,size] of stage.decor) {
      // Match the existing compositor's visibility and the contact point.
      if(x+size<left || x-size>left+w || y+size<top || y-size*2.45>top+h)continue;
      const p=plantSpec(key,x,y);
      if(!p)continue;
      const {name,spec,phase}=p, width=size*1.35;
      plants.push({name,phase,width,
        x:x+(plantContacts[name][0]-spec.previewPivotPx[0])/spec.frameWidth*width,
        y:y-width/spec.frameHeight});
    }
    let cast=false;
    if(context && window.stardustCastShadows){
      context.save();
      if(stage.floorCells && typeof Path2D !== 'undefined'){
        let floor=shadowFloorPaths.get(stage);
        if(!floor){
          floor=new Path2D();
          for(const [a,b,c,d] of stage.floorCells)floor.rect(a,b,c,d);
          shadowFloorPaths.set(stage,floor);
        }
        context.clip(floor);
      }
      cast=window.stardustCastShadows.paint(context,plants,left,top,w,h);
      context.restore();
    }
    window.stardustPerspective?.begin(stage,left,top,w,h,time,plants);
    return cast;
  }
  window.stardustScenery = {projectPlants,plantProfile,drawWalls,drawPlant,drawPlantContact,drawPools,land,updateMarker};
})();
