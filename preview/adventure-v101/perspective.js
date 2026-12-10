(() => {
  'use strict';
  // Camera stays perpendicular to the board. Height produces parallax from a
  // shared pinhole: ground points stay exact, raised points project radially.
  const source='../preview/adventure-v100/', stoneSource=source, palette='../preview/adventure-v96/';
  const crowns='../preview/adventure-v101/crown-leaves.webp';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const size=144, columns=8, rows=8, capacity=columns*rows;
  const tiles=new Map();
  let renderer=null, loadStarted=false, loaded=null;

  const vertex=`
    attribute vec3 aPosition,aNormal;
    attribute vec2 aUV;
    attribute vec4 aMaterial;
    attribute float aGlow;
    uniform vec2 uOffset,uTileCenter;
    uniform float uLift,uHalf,uWind,uHeight;
    varying vec2 uv;
    varying vec3 normal, color, surface;
    varying float tile, height, glow;
    void main() {
      vec3 p=aPosition*2.0;
      surface=p;
      float z=clamp(p.z,0.0,uHeight);
      float bend=pow(z/max(0.01,uHeight),2.0)*uWind;
      p.xy += vec2(bend,bend*0.42);
      float nearAmount=z*uLift;
      float w=1.0-nearAmount;
      vec2 xy=(p.xy+uOffset*nearAmount-uTileCenter*w)/uHalf;
      gl_Position=vec4(xy.x,-xy.y, -nearAmount*1.35, w);
      height=clamp(z/max(0.01,uHeight),0.0,1.0);
      normal=aNormal;
      glow=aGlow;
      uv=aUV;
      color=aMaterial.rgb;
      tile=floor(aMaterial.a*255.0+0.5)-1.0;
    }`;
  const fragment=`
    precision mediump float;
    uniform sampler2D uColors,uCrownTexture;
    uniform float uCrownStyle;
    uniform vec2 uAtlas;
    varying vec2 uv;
    varying vec3 normal,color,surface;
    varying float tile,height,glow;
    void main() {
      vec4 c=vec4(color,1.0);
      if(tile>=0.0){
        vec2 cell=vec2(mod(tile,8.0),floor(tile/8.0));
        c=texture2D(uColors,(cell*128.0+vec2(0.5)+vec2(uv.x,1.0-uv.y)*127.0)/uAtlas);
      }
      if(c.a<0.40) discard;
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
      vec3 shaded=c.rgb*light*mix(0.87,1.0,smoothstep(0.0,0.58,height));
      gl_FragColor=vec4(mix(shaded,c.rgb*1.04,glow),1.0);
    }`;
  function setup(pack){
    const sheet=document.createElement('canvas');
    sheet.width=size*columns;sheet.height=size*rows;
    const gl=sheet.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
    if(!gl)return;
    const compile=(kind,src)=>{
      const shader=gl.createShader(kind);gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      return shader;
    };
    const program=gl.createProgram();
    const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);
    gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.deleteShader(vs);gl.deleteShader(fs);
    gl.useProgram(program);
    const uniforms=Object.fromEntries(['Offset','TileCenter','Lift','Half','Wind','Height','Colors','Atlas','CrownTexture','CrownStyle'].map(n=>[n,gl.getUniformLocation(program,'u'+n)]));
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
    const instance={sheet,gl,crownReady:Boolean(pack.crown),uniforms,attribs,models:new Map(pack.data.models.map(m=>[m.name,m]))};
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
    const texture=new Promise((res,rej)=>{image.onload=res;image.onerror=rej;image.src=palette+'garden-colors.webp';});
    const crown=new Image();
    const crownTexture=new Promise(res=>{crown.onload=()=>res(crown);crown.onerror=()=>res(null);crown.src=crowns;});
    const json=fetch(source+'garden-meshes.json').then(r=>{if(!r.ok)throw Error('Missing 3D index');return r.json();});
    const blob=unpack(source+'garden-meshes.bin.gz');
    const rockPack=Promise.all([
      fetch(stoneSource+'rocks.json').then(r=>{if(!r.ok)throw Error('Missing rock index');return r.json();}),
      unpack(stoneSource+'rocks.bin.gz')
    ]).catch(()=>null);
    Promise.all([json,blob,texture,rockPack,crownTexture]).then(([data,bytes,_,rocks,crown])=>{
      loaded={...join(data,bytes,rocks),image,crown};setup(loaded);
    }).catch(err=>console.warn('Stardust foliage: using the existing sprite fallback.',err));
  }
  function projection(camera,x,y,width,model) {
    // Limit peripheral enlargement on short/zoomed boards without changing
    // the ground projection. At (0,0) an upright trunk has no side lean.
    const deltaX=(x-camera.x)/width,deltaY=(y-camera.y)/width;
    const tree=/Maple|Pine|Willow|Birch/.test(model.name);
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
  const id=(name,x,y)=>name+':'+x+':'+y;
  function begin(stage,cx,cy,w,h,time,props){
    tiles.clear();
    if(!renderer){load();return;}
    const {sheet,gl,models,crownReady,uniforms:u,attribs:a}=renderer;
    if(gl.isContextLost())return;
    const camera={x:cx+w/2,y:cy+h/2,elevation:Math.max(w,h)*.61};
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    let i=0;
    for(const p of props){
      const {name,x,y,width,phase}=p;
      const model=models.get(name);
      if(!model || tiles.has(id(name,x,y)))continue;
      if(i>=capacity)break;
      const {deltaX,deltaY,lift,half,tileX,tileY}=projection(camera,x,y,width,model);
      const l=i%columns*size, t=Math.floor(i/columns)*size;
      gl.viewport(l,sheet.height-t-size,size,size);
      const o=model.offset*18;
      gl.vertexAttribPointer(a.Position,3,gl.SHORT,true,18,o);
      gl.vertexAttribPointer(a.UV,2,gl.UNSIGNED_SHORT,true,18,o+6);
      gl.vertexAttribPointer(a.Normal,3,gl.BYTE,true,18,o+10);
      gl.vertexAttribPointer(a.Material,4,gl.UNSIGNED_BYTE,true,18,o+13);
      gl.vertexAttribPointer(a.Glow,1,gl.UNSIGNED_BYTE,true,18,o+17);
      gl.uniform2f(u.Offset,deltaX,deltaY);gl.uniform2f(u.TileCenter,tileX,tileY);
      gl.uniform1f(u.Lift,lift);gl.uniform1f(u.Half,half);gl.uniform1f(u.Height,model.height);
      gl.uniform1f(u.Wind,(model.rock||reduce.matches)?0:Math.sin(time*1.95+phase*.032)*(/Maple|Pine|Willow|Birch/.test(name)?.017:.009));
      gl.uniform1f(u.CrownStyle,!crownReady?0:name==='Willow'?2:/Maple|Pine|Birch/.test(name)?1:0);
      gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_SHORT,model.start*2);
      tiles.set(id(name,x,y),{l,t,span:half*width,x:tileX*width,y:tileY*width});
      i++;
    }
  }
  function draw(ctx,name,x,y){
    const tile=tiles.get(id(name,x,y));
    if(!tile||!renderer)return false;
    const {l,t,span,x:tx,y:ty}=tile;
    ctx.drawImage(renderer.sheet,l,t,size,size,x+tx-span,y+ty-span,span*2,span*2);
    return true;
  }
  window.stardustPerspective=Object.freeze({begin,draw,projection,join});
})();
