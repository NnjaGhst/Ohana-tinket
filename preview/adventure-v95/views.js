(() => {
  // One alternate-angle render at a time: no blending two silhouettes.
  const data = {"Moonveil_Maple":{"size":136,"px":68,"py":99,"ratio":1.49,"group":0,"file":"views-0.webp"},"Silvermist_Pine":{"size":136,"px":68,"py":107,"ratio":1.49,"group":1,"file":"views-0.webp"},"Birch":{"size":136,"px":68,"py":104,"ratio":1.49,"group":2,"file":"views-0.webp"},"Willow":{"size":136,"px":68,"py":108,"ratio":1.49,"group":3,"file":"views-0.webp"},"Moonveil_Maple_Original_Colors":{"size":136,"px":68,"py":99,"ratio":1.49,"group":4,"file":"views-0.webp"},"Silvermist_Pine_Original_Colors":{"size":136,"px":68,"py":107,"ratio":1.49,"group":0,"file":"views-1.webp"},"Starblossom_Bush":{"size":136,"px":68,"py":102,"ratio":1.49,"group":1,"file":"views-1.webp"},"Berry_Bush":{"size":136,"px":68,"py":108,"ratio":1.49,"group":2,"file":"views-1.webp"},"Leafy_Bush":{"size":136,"px":68,"py":104,"ratio":1.49,"group":3,"file":"views-1.webp"},"Fern":{"size":136,"px":68,"py":100,"ratio":1.49,"group":4,"file":"views-1.webp"},"Grass_Tufts":{"size":136,"px":68,"py":100,"ratio":1.49,"group":0,"file":"views-2.webp"},"Mushroom":{"size":136,"px":68,"py":101,"ratio":1.82,"group":1,"file":"views-2.webp"},"Sleepy_Mushrooms":{"size":136,"px":68,"py":89,"ratio":1.31,"group":2,"file":"views-2.webp"},"Floating_Seed_Puffs":{"size":136,"px":68,"py":81,"ratio":1.31,"group":3,"file":"views-2.webp"},"Moonbell_Flowers":{"size":136,"px":68,"py":90,"ratio":1.31,"group":4,"file":"views-2.webp"}};
  const sheets=new Map(), worlds=new WeakMap();
  const base='../preview/adventure-v95/';
  function getSheet(file) {
    if(!sheets.has(file)){
      const im=new Image();im.decoding='async';im.src=base+file;sheets.set(file,im);
    }
    const im=sheets.get(file);return im.complete&&im.naturalWidth?im:null;
  }
  const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
  const relative=(x,y,px,py)=>({
    yaw:32*Math.tanh((px-x)/162),
    pitch:10*Math.tanh((py-y)/134)
  });
  function draw(context,stage,name,rootX,rootY,width,px,py,time,phase) {
    const m=data[name];if(!m)return false;
    const im=getSheet(m.file);if(!im)return false;
    const target=relative(rootX,rootY,px,py);
    const yaw=target.yaw/16+2,pitch=target.pitch/10+1;
    let states=worlds.get(stage);
    if(!states){states=new Map();worlds.set(stage,states);}
    const id=rootX+','+rootY+','+name;
    let s=states.get(id);
    if(!s || time<s.t || time-s.t>.65) {
      s={col:clamp(Math.round(yaw),0,4),row:clamp(Math.round(pitch),0,2),yaw,pitch,t:time};
      states.set(id,s);
    }
    const f=1-Math.exp(-12*Math.max(0,time-s.t));
    s.yaw+=(yaw-s.yaw)*f;
    s.pitch+=(pitch-s.pitch)*f;
    s.t=time;
    if(Math.abs(s.yaw-s.col)>.60)s.col=clamp(Math.round(s.yaw),0,4);
    if(Math.abs(s.pitch-s.row)>.60)s.row=clamp(Math.round(s.pitch),0,2);
    // Keep roots fixed; preserve a small breeze and use a sub-view bias
    // between adjacent rendered camera positions.
    const tree=/Maple|Pine|Willow|Birch/.test(name);
    const wind=Math.sin(time*1.9+phase*.032)*(tree?.018:.012);
    const shear=wind+(s.yaw-s.col)*.043;
    const depth=1+(s.pitch-s.row)*.051;
    const dw=width*m.ratio, p=m.size;
    context.save();
    context.translate(rootX,rootY);
    context.transform(1,0,shear,depth,0,0);
    context.drawImage(im,s.col*p,(m.group*3+s.row)*p,p,p,-m.px/p*dw,-m.py/p*dw,dw,dw);
    context.restore();
    return true;
  }
  window.stardustPlantViews={draw,relative};
})();
