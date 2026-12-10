(() => {
  'use strict';
  // Camera stays perpendicular to the board. Height produces parallax from a
  // shared pinhole: ground points stay exact, raised points project radially.
  const source='../preview/adventure-v100/', stoneSource=source, palette='../preview/adventure-v96/';
  const crowns='../preview/adventure-v101/crown-leaves.webp';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const unit=64, columns=24, rows=18, capacity=64; // a fixed 1536 x 1152 atlas
  let lastLayout=null;
  const isTree=n=>/Maple|Pine|Willow|Birch/.test(n);
  const bufferScale=(w)=>document.getElementById('board')?.width/w || Math.min(3,devicePixelRatio||1);
  const tiles=new Map();
  let renderer=null, loadStarted=false, loaded=null;

  const vertex=`
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    attribute vec3 aPosition,aNormal;
    attribute vec2 aUV;
    attribute vec4 aMaterial;
    attribute float aGlow;
    uniform vec2 uOffset,uTileCenter,uHalf,uForward;
    uniform float uLift,uWind,uHeight;
    varying vec2 uv;
    varying vec3 normal, color, surface;
    varying float tile, height, glow;
    void main() {
      vec3 p=aPosition*2.0;
      surface=p;
      float z=clamp(p.z,0.0,uHeight);
      float bend=pow(z/max(0.01,uHeight),2.0)*uWind;
      p.xy += vec2(bend,bend*0.42);
      // Height projects toward the top of the map at an elevation of 45 degrees.
      p.xy+=uForward*z;
      float nearAmount=z*uLift;
      float w=1.0-nearAmount;
      vec2 xy=(p.xy+uOffset*nearAmount-uTileCenter*w)/uHalf;
      gl_Position=vec4(xy.x,-xy.y, -(-dot(p.xy,uForward)+2.0*z)*.35, w);
      height=clamp(z/max(0.01,uHeight),0.0,1.0);
      normal=aNormal;
      glow=aGlow;
      uv=aUV;
      color=aMaterial.rgb;
      tile=floor(aMaterial.a*255.0+0.5)-1.0;
    }`;
  const fragment=`
    #ifdef SHARP_EDGES
    #extension GL_OES_standard_derivatives : enable
    #endif
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform sampler2D uColors,uCrownTexture;
    uniform float uCrownStyle,uMaterialCell,uNatural;
    uniform vec2 uAtlas;
    varying vec2 uv;
    varying vec3 normal,color,surface;
    varying float tile,height,glow;
    void main() {
      vec4 c=vec4(color,1.0);
      if(tile>=0.0){
        vec2 cell=vec2(mod(tile,8.0),floor(tile/8.0));
        c=texture2D(uColors,(cell*uMaterialCell+vec2(0.5)+vec2(uv.x,1.0-uv.y)*(uMaterialCell-1.0))/uAtlas);
      }
      // Filter the narrow opacity transition instead of alpha-testing every
      // leaf at a single pixel cutoff. Leave solid materials entirely opaque.
      float feather=0.15;
      #ifdef SHARP_EDGES
      feather=clamp(0.11+fwidth(c.a)*0.45,0.12,0.29);
      #endif
      float coverage=smoothstep(0.42-feather,0.42+feather,c.a);
      if(coverage<=0.015) discard;
      vec3 n=normalize(normal+vec3(0.0,0.0,0.0001));
      // Only crowns get this material. The texture holds leaf relief,
      // tint and fine veins; project it in model coordinates to avoid
      // any flat decal, camera swim or new mesh weight.
      bool solidCrown=uCrownStyle>1.5 && tile<0.0 && color.g>color.r+0.08;
      bool uvCrown=uCrownStyle>0.5 && (tile==1.0||tile==3.0||tile==6.0||tile==12.0||tile==14.0);
      if(solidCrown||uvCrown){
        vec3 a=n*n;
        a=a*a; a/=max(a.x+a.y+a.z,0.001);
        vec3 p=surface*(solidCrown?1.00:0.91);
        vec3 mat=a.z*texture2D(uCrownTexture,p.xy+vec2(.17,.21)).rgb+
                 a.y*texture2D(uCrownTexture,p.xz+vec2(.32,.08)).rgb+
                 a.x*texture2D(uCrownTexture,p.yz+vec2(.48,.37)).rgb;
        float gain=solidCrown?1.0:0.54;
        float grain=smoothstep(.22,.82,mat.r);
        float shadedLeaf=mix(.66,1.22,grain);
        vec3 shifts=mix(vec3(.84,.89,1.03),vec3(1.13,1.06,.90),smoothstep(.20,.80,mat.g));
        vec3 leaf=c.rgb*shifts*shadedLeaf+vec3(.041,.060,.048)*mat.b;
        c.rgb=mix(c.rgb,leaf,gain);
      }
      float key=max(0.0,dot(n,normalize(vec3(-0.55,-0.48,0.68))));
      float hemi=clamp(0.5+0.5*n.z,0.0,1.0);
      vec3 bounced=vec3(0.63,0.65,0.82);
      vec3 sky=vec3(0.82,0.91,1.04);
      vec3 light=mix(bounced,sky,hemi)+key*vec3(0.39,0.36,0.28);
      float emitted=glow;
      if(uNatural>0.5 && glow>0.0){
        float openSky=glow;
        float lit=smoothstep(.22,.96,openSky);
        bool woody=uNatural<1.5 && !(solidCrown||uvCrown);
        // Keep the moon direction. This saved per-point exposure is what a
        // fuller layer of leaves blocks, regardless of the moving camera.
        vec3 leafShade=mix(vec3(.40,.44,.61),vec3(.99,.97,1.0),lit);
        if(uNatural>2.5){
          // The seed heads in the reported opening flat-lit white on the
          // live mesh. Preserve a blue-violet shaded core and pale tips.
          float tip=smoothstep(.15,.83,lit);
          float detail=smoothstep(.28,.78,texture2D(uCrownTexture,surface.xy*2.7+surface.z*.33).r);
          leafShade=mix(vec3(.30,.39,.61),vec3(.94,.97,.99),tip);
          leafShade*=mix(.71,1.08,detail);
        } else if(uNatural>1.5){
          float luma=dot(c.rgb,vec3(.23,.66,.11));
          if(tile==4.0){
            // Slot 4 contains four flowers above two leaves; their hue
            // ramps should be assigned by part, not by glTF pixel color.
            float tone=clamp((luma-.62)*.54,-.17,.18);
            vec3 petals=vec3(.86,.76,.75);
            vec3 leaves=vec3(.36,.49,.54);
            c.rgb=mix(leaves,petals,smoothstep(.214,.246,uv.y))+tone;
          }else{
            c.rgb=mix(c.rgb,vec3(luma),.27);
            bool bloom=c.r>c.g*.99 && c.r>c.b*.94;
            c.rgb*=bloom?vec3(1.11,1.03,.96):vec3(.76,.81,.82);
          }
          leafShade=mix(vec3(.52,.61,.72),vec3(1.02,1.01,1.0),lit);
        } else if(woody){
          leafShade=mix(vec3(.63,.65,.76),vec3(.96,.95,.98),lit);
        }
        c.rgb*=leafShade;
        emitted=0.0;
      }
      vec3 shaded=c.rgb*light*mix(0.87,1.0,smoothstep(0.0,0.58,height));
      gl_FragColor=vec4(mix(shaded,c.rgb*1.04,emitted)*coverage,coverage);
    }`;
  function setup(pack){
    const sheet=document.createElement('canvas');
    sheet.width=unit*columns;sheet.height=unit*rows;
    const gl=sheet.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
    if(!gl)return;
    const compile=(kind,src)=>{
      const shader=gl.createShader(kind);gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      return shader;
    };
    const program=gl.createProgram();
        const feather=gl.getExtension('OES_standard_derivatives');
    const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,(feather?'#define SHARP_EDGES 1\n':'')+fragment);
    gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.deleteShader(vs);gl.deleteShader(fs);
    gl.useProgram(program);
    const uniforms=Object.fromEntries(['Offset','TileCenter','Lift','Half','Wind','Height','Colors','Atlas','CrownTexture','CrownStyle','MaterialCell','Natural','Forward'].map(n=>[n,gl.getUniformLocation(program,'u'+n)]));
    const attribs=Object.fromEntries(['Position','UV','Normal','Material','Glow'].map(n=>[n,gl.getAttribLocation(program,'a'+n)]));
    const a=gl.createBuffer(), b=gl.createBuffer(), t=gl.createTexture();
    gl.bindBuffer(gl.ARRAY_BUFFER,a);
    gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(pack.bytes,0,pack.data.indexOffset),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(pack.bytes,pack.data.indexOffset),gl.STATIC_DRAW);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pack.image);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
    gl.uniform1i(uniforms.Colors,0);gl.uniform2f(uniforms.Atlas,pack.image.width,pack.image.height);
    gl.uniform1f(uniforms.MaterialCell,pack.image.width/8);
    if(pack.crown){
      const texture=gl.createTexture();
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pack.crown);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.activeTexture(gl.TEXTURE0);
    }
    gl.uniform1i(uniforms.CrownTexture,pack.crown?1:0);
    for(const loc of Object.values(attribs))gl.enableVertexAttribArray(loc);
    gl.clearColor(0,0,0,0);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const instance={sheet,gl,crownReady:Boolean(pack.crown),uniforms,attribs,models:meshBounds(pack.data,pack.bytes)};
    renderer=instance;
    sheet.addEventListener('webglcontextlost',event=>{
      event.preventDefault();
      if(renderer===instance){renderer=null;tiles.clear();}
    });
    sheet.addEventListener('webglcontextrestored',()=>{
      if(!renderer&&loaded)try{setup(loaded)}catch(_){}
    },{once:true});
  }
  function join(plantIndex,plantBytes,rocks){
    if(plantBytes.byteLength!==plantIndex.byteLength)throw Error('Unexpected mesh data length');
    if(!rocks)return {data:plantIndex,bytes:plantBytes};
    const [rockIndex,rockBytes]=rocks;
    if(rockBytes.byteLength!==rockIndex.byteLength)return {data:plantIndex,bytes:plantBytes};
    const plantV=new Uint8Array(plantBytes,0,plantIndex.indexOffset);
    const plantI=new Uint8Array(plantBytes,plantIndex.indexOffset);
    const rockV=new Uint8Array(rockBytes,0,rockIndex.indexOffset);
    const rockI=new Uint8Array(rockBytes,rockIndex.indexOffset);
    const indexOffset=plantV.length+rockV.length;
    const merged=new Uint8Array(indexOffset+plantI.length+rockI.length);
    merged.set(plantV,0);merged.set(rockV,plantV.length);
    merged.set(plantI,indexOffset);merged.set(rockI,indexOffset+plantI.length);
    const models=[...plantIndex.models,...rockIndex.models.map(m=>({...m,offset:m.offset+plantV.length/18,start:m.start+plantI.length/2}))];
    return {data:{...plantIndex,indexOffset,byteLength:merged.length,models},bytes:merged.buffer};
  }
  async function unpack(url){
    const r=await fetch(url);
    if(!r.ok)throw Error('Missing 3D meshes');
    const bytes=await r.arrayBuffer();
    const p=new Uint8Array(bytes,0,2);
    if(p[0]!==31||p[1]!==139)return bytes;
    if(!window.DecompressionStream && window.stardustGunzip) return window.stardustGunzip(new Uint8Array(bytes)).buffer;
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  function load(){
    if(loadStarted)return;
    loadStarted=true;
    const image=new Image();
    const texture=new Promise((res,rej)=>{
      image.onload=res;
      image.onerror=()=>{image.onerror=rej;image.src=palette+'garden-colors.webp';};
      image.src='../preview/adventure-v105/garden-colors-256.webp';
    });
    const crown=new Image();
    const crownTexture=new Promise(res=>{crown.onload=()=>res(crown);crown.onerror=()=>res(null);crown.src=crowns;});
    const json=fetch(source+'garden-meshes.json').then(r=>{if(!r.ok)throw Error('Missing 3D index');return r.json();});
    const baked=fetch('../preview/adventure-v107/plant-light.bin').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
    const blob=unpack(source+'garden-meshes.bin.gz');
    const rockPack=Promise.all([
      fetch(stoneSource+'rocks.json').then(r=>{if(!r.ok)throw Error('Missing rock index');return r.json();}),
      unpack(stoneSource+'rocks.bin.gz')
    ]).catch(()=>null);
    Promise.all([json,blob,texture,rockPack,crownTexture,baked]).then(([data,bytes,_,rocks,crown,bake])=>{
      const exposure=bake && new Uint8Array(bake);
      if(exposure?.length===data.indexOffset/18){
        // Plants previously reserve this attribute; rocks still keep their own emissive byte.
        const v=new Uint8Array(bytes);
        for(let i=0;i<exposure.length;i++)v[i*18+17]=exposure[i];
      }
      loaded={...join(data,bytes,rocks),image,crown};setup(loaded);
    }).catch(err=>console.warn('Stardust foliage: using the existing sprite fallback.',err));
  }
  function projection(camera,x,y,width,model) {
    // Limit peripheral enlargement on short/zoomed boards without changing
    // the ground projection. At (0,0) an upright trunk has no side lean.
    const deltaX=(x-camera.x)/width,deltaY=(y-camera.y)/width;
    const tree=isTree(model.name);
    // Stand nearer the tree canopy in perspective while keeping its base at
    // the same world location. Ground, collisions and camera remain unchanged.
    const lift=Math.min(width/camera.elevation*(tree?1.55:1), (tree?.38:.27)/Math.max(.05,model.height));
    const near=model.height*lift, w=1-near;
    // Center each offscreen tile around the projected prop, not the wide
    // empty margin next to a tree viewed from the side. Every ground point
    // still composites back to its original world position.
    const tileX=deltaX*near/w*.5,tileY=deltaY*near/w*.5;
    const half=(model.extent+.046)/w+Math.max(Math.abs(tileX),Math.abs(tileY));
    return {deltaX,deltaY,lift,half,tileX,tileY};
  }
  // Calculate compact per-axis geometry bounds once. Project their eight
  // corners each frame; narrow trees no longer waste most of a square tile.
  function meshBounds(data,bytes){
    const v=new DataView(bytes), models=new Map();
    for(let i=0;i<data.models.length;i++){
      const m=data.models[i],end=data.models[i+1]?.offset??data.indexOffset/18;
      let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
      for(let j=m.offset*18;j<end*18;j+=18){
        const x=v.getInt16(j,true)/16383.5,y=v.getInt16(j+2,true)/16383.5;
        minX=Math.min(minX,x);maxX=Math.max(maxX,x);
        minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      }
      models.set(m.name,{...m,minX,maxX,minY,maxY});
    }
    return models;
  }
  function fit(camera,x,y,width,model){
    const {deltaX,deltaY,lift}=projection(camera,x,y,width,model);
    const near=model.height*lift, den=1-near;
    // Allow full wind displacement and several atlas pixels of padding, so
    // bilinear interpolation at cell edges cannot sample neighboring props.
    const d=.047;
    const xShift=camera.fx*model.height, yShift=camera.fy*model.height;
    const minX=Math.min(model.minX,(model.minX+xShift+deltaX*near)/den)-d;
    const maxX=Math.max(model.maxX,(model.maxX+xShift+deltaX*near)/den)+d;
    const minY=Math.min(model.minY,(model.minY+yShift+deltaY*near)/den)-d;
    const maxY=Math.max(model.maxY,(model.maxY+yShift+deltaY*near)/den)+d;
    return {deltaX,deltaY,lift,tileX:(minX+maxX)*.5,tileY:(minY+maxY)*.5,
      halfX:(maxX-minX)*.5,halfY:(maxY-minY)*.5};
  }
  function packTiles(items){
    // Use 64 px blocks, from 128 to 320 px per axis. The first attempt
    // prefers output-resolution tiles. Only a crowded scene falls back
    // through smaller sizes; all 64 props still fit at the 128 px floor.
    const key=items.map(p=>p.bw+'/'+p.bh).join(',');
    if(lastLayout?.key===key)return lastLayout.entries;
    for(let limit=5;limit>=2;limit--){
      const busy=new Uint8Array(columns*rows), entries=new Array(items.length);
      const order=items.map((p,i)=>({i,bw:Math.min(limit,p.bw),bh:Math.min(limit,p.bh)}))
        .sort((a,b)=>Math.max(b.bw,b.bh)-Math.max(a.bw,a.bh)||b.bw*b.bh-a.bw*a.bh);
      for(const {i,bw,bh} of order){
        outer: for(let y=0;y<=rows-bh;y++)for(let x=0;x<=columns-bw;x++){
          let clear=true;
          for(let by=y;clear&&by<y+bh;by++)for(let bx=x;bx<x+bw;bx++){
            if(busy[by*columns+bx]){clear=false;break;}
          }
          if(!clear)continue;
          for(let by=y;by<y+bh;by++)busy.fill(1,by*columns+x,by*columns+x+bw);
          entries[i]={l:x*unit,t:y*unit,w:bw*unit,h:bh*unit};
          break outer;
        }
      }
      if(entries.filter(Boolean).length===items.length){
        lastLayout={key,entries};return entries;
      }
    }
    return [];
  }
  const id=(name,x,y)=>name+':'+x+':'+y;
  function begin(stage,cx,cy,w,h,time,props){
    tiles.clear();
    if(!renderer){load();return;}
    const {sheet,gl,models,crownReady,uniforms:u,attribs:a}=renderer;
    if(gl.isContextLost())return;
    const yaw=window.stardustRearYaw||0;
    const camera={x:cx+w/2,y:cy+h/2,elevation:Math.max(w,h)*.95,fx:Math.sin(yaw),fy:-Math.cos(yaw)};
    gl.uniform2f(u.Forward,camera.fx,camera.fy);
    const px=bufferScale(w), items=[], visited=new Set();
    for(const p of props){
      const {name,x,y,width}=p;
      const model=models.get(name), tag=id(name,x,y);
      if(!model || visited.has(tag))continue;
      if(items.length>=capacity)break;
      visited.add(tag);
      const lens=fit(camera,x,y,width,model);
      const tree=isTree(name);
      const oversample=tree?1.38:1.04;
      const floor=tree?3:2;
      const blocks=n=>Math.min(6,Math.max(floor,Math.ceil(n*2*width*px*oversample/unit)));
      items.push({p,tag,model,lens,tree,bw:blocks(lens.halfX),bh:blocks(lens.halfY)});
    }
    const placements=packTiles(items);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    for(let i=0;i<placements.length;i++){
      const {p,tag,model,lens,tree}=items[i];
      const {name,width,phase}=p;
      const {deltaX,deltaY,lift,halfX,halfY,tileX,tileY}=lens;
      const {l,t,w,h}=placements[i];
      gl.viewport(l,sheet.height-t-h,w,h);
      const o=model.offset*18;
      gl.vertexAttribPointer(a.Position,3,gl.SHORT,true,18,o);
      gl.vertexAttribPointer(a.UV,2,gl.UNSIGNED_SHORT,true,18,o+6);
      gl.vertexAttribPointer(a.Normal,3,gl.BYTE,true,18,o+10);
      gl.vertexAttribPointer(a.Material,4,gl.UNSIGNED_BYTE,true,18,o+13);
      gl.vertexAttribPointer(a.Glow,1,gl.UNSIGNED_BYTE,true,18,o+17);
      gl.uniform2f(u.Offset,deltaX,deltaY);gl.uniform2f(u.TileCenter,tileX,tileY);
      gl.uniform1f(u.Lift,lift);gl.uniform2f(u.Half,halfX,halfY);gl.uniform1f(u.Height,model.height);
      gl.uniform1f(u.Wind,(model.rock||reduce.matches)?0:Math.sin(time*1.95+phase*.032)*(tree?.017:.009));
      gl.uniform1f(u.CrownStyle,!crownReady?0:name==='Willow'?2:tree?1:0);
      gl.uniform1f(u.Natural,name==='Floating_Seed_Puffs'?3:tree?1:/Starblossom_Bush|Berry_Bush|Leafy_Bush|Moonbell_Flowers/.test(name)?2:0);
      gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_SHORT,model.start*2);
      tiles.set(tag,{l,t,w,h,spanX:halfX*width,spanY:halfY*width,x:tileX*width,y:tileY*width});
    }
  }
  function draw(ctx,name,x,y){
    const tile=tiles.get(id(name,x,y));
    if(!tile||!renderer)return false;
    const {l,t,w,h,spanX,spanY,x:tx,y:ty}=tile;
    ctx.drawImage(renderer.sheet,l,t,w,h,x+tx-spanX,y+ty-spanY,spanX*2,spanY*2);
    return true;
  }
  window.stardustPerspective=Object.freeze({begin,draw,projection,join});
})();
