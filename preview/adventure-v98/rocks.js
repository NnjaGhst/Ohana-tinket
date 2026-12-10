(() => {
  const local='../preview/adventure-v97/';
  const catalog=new Map([["Moonwash_Pebble",{"name":"Moonwash_Pebble","offset":0,"start":0,"count":756,"extent":0.52923583984375,"height":0.38525390625,"rock":true,"shadows":[[-0.0131,-0.0464,0.4648,0.3608]],"slot":0}],["Silverstream_Slate",{"name":"Silverstream_Slate","offset":695,"start":756,"count":690,"extent":0.51898193359375,"height":0.2183837890625,"rock":true,"shadows":[[-0.0192,-0.0228,0.4798,0.254]],"slot":1}],["Mossveil_Boulder",{"name":"Mossveil_Boulder","offset":1326,"start":1446,"count":1686,"extent":0.5494384765625,"height":0.70550537109375,"rock":true,"shadows":[[-0.0032,0.0093,0.4294,0.4239]],"slot":2}],["Duskstone_Spire",{"name":"Duskstone_Spire","offset":2685,"start":3132,"count":780,"extent":0.5455322265625,"height":1.49371337890625,"rock":true,"shadows":[[0.0894,-0.0137,0.4282,0.365]],"slot":3}],["Amethyst_Geode",{"name":"Amethyst_Geode","offset":3400,"start":3912,"count":918,"extent":0.50286865234375,"height":0.71282958984375,"rock":true,"shadows":[[-0.0278,-0.0051,0.4506,0.3548]],"slot":4}],["Silverwater_Scatter",{"name":"Silverwater_Scatter","offset":4121,"start":4830,"count":6774,"extent":0.5198974609375,"height":0.1552734375,"rock":true,"shadows":[[-0.1718,-0.0253,0.3048,0.156],[0.2999,-0.1326,0.1289,0.1376],[0.143,0.189,0.1143,0.0846],[-0.4417,0.1407,0.075,0.0704],[0.4083,0.0463,0.0687,0.0478],[-0.0386,-0.1966,0.05,0.056]],"slot":5}],["Starfall_Outcrop",{"name":"Starfall_Outcrop","offset":10190,"start":11604,"count":4998,"extent":0.510986328125,"height":0.5872802734375,"rock":true,"shadows":[[-0.1956,-0.1468,0.3027,0.2779],[0.2533,0.0434,0.1819,0.2063],[-0.2361,0.2339,0.1349,0.1122],[0.4089,0.1608,0.0766,0.0545]],"slot":6}]]);
  const fallbackSheet=new Image();
  fallbackSheet.decoding='async';fallbackSheet.src=local+'rocks-overhead.webp';
  const isRock=key=>key.startsWith('stardust-rock:');
  const short=slug=>'stardust-rock:'+slug;
  const placements={
    'Starleaf Bend':[
      ['Starfall_Outcrop',301,1549,95],
      ['Silverstream_Slate',549,1439,64],
      ['Mossveil_Boulder',535,1321,71],
      ['Moonwash_Pebble',588,1562,40],
      ['Silverwater_Scatter',389,1998,101],
      ['Duskstone_Spire',641,1252,63],
      ['Amethyst_Geode',799,1503,70],
    ],
    'Moonbell Nooks':[
      ['Silverwater_Scatter',573,2219,106],
      ['Starfall_Outcrop',567,2318,103],
      ['Moonwash_Pebble',323,2180,41],
    ],
  };
  const singles=['Mossveil_Boulder','Duskstone_Spire','Amethyst_Geode'];
  const cached=new WeakMap();
  function decor(stage){
    if(cached.has(stage))return cached.get(stage);
    const entries=[...stage.decor,...(placements[stage.name]||[]).map(([m,x,y,w])=>[short(m),x,y,w,0])];
    cached.set(stage,entries);
    return entries;
  }
  function spec(stage,key,x,y,size){
    const tagged=isRock(key);
    let name;
    if(tagged)name=key.substring('stardust-rock:'.length);
    else if(key.endsWith('/moonstone-boulder.webp') || key.endsWith('/gold-veined-boulder.webp')){
      const mix=Math.abs(Math.round(x*11+y*7));
      name=singles[mix%singles.length];
    }else if(key.endsWith('/smooth-stone-cluster.webp'))name='Silverwater_Scatter';
    else return null;
    const model=catalog.get(name);
    if(!model)return null;
    // Keep occupied footprints close to the legacy art. The original gameplay
    // decor array, including its radii, is never edited by the rock layer.
    return {name,model,x,y,width:tagged?size:size*.79,phase:0};
  }
  function visible(stage,entries,[left,top,w,h]){
    const results=[];
    for(const [key,x,y,size] of entries){
      if(x+size<left || x-size>left+w || y+size<top || y-size>top+h)continue;
      const model=spec(stage,key,x,y,size);
      if(model)results.push(model);
    }
    return results;
  }
  function draw(ctx,stage,key,x,y,size){
    const p=spec(stage,key,x,y,size);
    if(!p)return isRock(key);
    if(window.stardustPerspective?.draw(ctx,p.name,x,y))return true;
    if(!fallbackSheet.complete||!fallbackSheet.naturalWidth)return isRock(key);
    const span=p.width*1.7;
    ctx.drawImage(fallbackSheet,p.model.slot*144,0,144,144,x-span/2,y-span/2,span,span);
    return true;
  }
  function shadow(ground,stage,key,x,y,size){
    const p=spec(stage,key,x,y,size);
    if(!p)return false;
    for(const [dx,dy,rx,ry] of p.model.shadows){
      const a=x+dx*p.width,b=y+dy*p.width,w=rx*p.width,h=ry*p.width;
      ground(a+w*.09,b+h*.12,w*1.37,h*1.34,.20);
      ground(a,b,w,h,.42);
    }
    return true;
  }
  window.stardustRocks=Object.freeze({decor,visible,draw,shadow,spec});
})();
