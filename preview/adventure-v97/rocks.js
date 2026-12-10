(() => {
  const local='../preview/adventure-v97/';
  const catalog=new Map();
  const fallbackSheet=new Image();
  fallbackSheet.decoding='async';fallbackSheet.src=local+'rocks-overhead.webp';
  fetch(local+'rocks.json').then(r=>r.ok?r.json():null).then(m=>{
    for(const entry of m?.models||[])catalog.set(entry.name,entry);
  }).catch(()=>{});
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
