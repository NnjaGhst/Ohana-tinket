(() => {
  const size=128, padding=16, caches=new WeakMap();
  const cell=(x,y)=>Math.floor(x/size)+':'+Math.floor(y/size);
  function build(stage) {
    const grid=new Map();
    const all=[];
    for(const [key,x,y,w] of window.stardustRocks.decor(stage)){
      const p=window.stardustRocks.spec(stage,key,x,y,w);
      if(!p)continue;
      for(const outline of window.stardustRockOutlines[p.name]||[]){
        const pts=outline.map(([u,v])=>[x+u*p.width,y+v*p.width]);
        const l=Math.min(...pts.map(p=>p[0])),r=Math.max(...pts.map(p=>p[0]));
        const t=Math.min(...pts.map(p=>p[1])),b=Math.max(...pts.map(p=>p[1]));
        const poly={pts,l,r,t,b,name:p.name};
        all.push(poly);
        for(let cy=Math.floor((t-padding)/size);cy<=Math.floor((b+padding)/size);cy++){
          for(let cx=Math.floor((l-padding)/size);cx<=Math.floor((r+padding)/size);cx++){
            const k=cx+':'+cy;
            if(!grid.has(k))grid.set(k,[]);
            grid.get(k).push(poly);
          }
        }
      }
    }
    const result={grid,all};caches.set(stage,result);return result;
  }
  const lookup=stage=>caches.get(stage)||build(stage);
  function overlap(poly,x,y,radius){
    if(x<poly.l-radius||x>poly.r+radius||y<poly.t-radius||y>poly.b+radius)return null;
    const ring=poly.pts;
    let dist2=Infinity,bx=0,by=0,margin=Infinity,ex=0,ey=0,inside=true;
    for(let i=0;i<ring.length;i++){
      const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length],u=c-a,v=d-b,l2=u*u+v*v;
      if(l2<.0000001)continue;
      const t=((x-a)*u+(y-b)*v)/l2, clamp=Math.max(0,Math.min(1,t));
      const xx=x-a-clamp*u,yy=y-b-clamp*v,sq=xx*xx+yy*yy;
      if(sq<dist2){dist2=sq;bx=xx;by=yy;}
      const l=Math.sqrt(l2),signed=(u*(y-b)-v*(x-a))/l;
      if(signed<0)inside=false;
      if(signed<margin){margin=signed;ex=v/l;ey=-u/l;}
    }
    if(inside)return {nx:ex,ny:ey,depth:radius+margin};
    if(dist2>=radius*radius)return null;
    const d=Math.sqrt(dist2);
    return d>1e-8?{nx:bx/d,ny:by/d,depth:radius-d}:{nx:ex,ny:ey,depth:radius};
  }
  function occupied(stage,x,y,r){
    return (lookup(stage).grid.get(cell(x,y))||[]).some(p=>overlap(p,x,y,r));
  }
  function resolve(stage,x,y,r){
    // Solve the individual convex footprints, not the cluster's outer box.
    // Requery after a push in case a neighboring stone is now in range.
    let hits=[];
    for(let i=0;i<6;i++){
      let nearest=null;
      for(const p of lookup(stage).grid.get(cell(x,y))||[]){
        const m=overlap(p,x,y,r);
        if(m&&(!nearest||m.depth>nearest.depth))nearest=m;
      }
      if(!nearest)break;
      hits.push(nearest);
      x+=nearest.nx*(nearest.depth+.01);y+=nearest.ny*(nearest.depth+.01);
    }
    return {x,y,hits};
  }
  window.stardustRockCollision=Object.freeze({occupied,resolve,lookup,overlap});
})();
