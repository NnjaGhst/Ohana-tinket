'use strict';
window.OhanaMaze = (()=>{
 const sy=624/420, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function obstacleGeometry(o){return o.points?{...o,points:o.points.map(([x,y])=>[x,y*sy])}:{...o,y:o.y*sy}}
 function obstacleDistance(o,x,y){if(!o.points)return Math.hypot(x-o.x,y-o.y);let d=Infinity;for(let j=1;j<o.points.length;j++){const [a,b]=o.points[j-1],[c,e]=o.points[j],dx=c-a,dy=e-b,t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1),0,1);d=Math.min(d,Math.hypot(x-a-t*dx,y-b-t*dy))}return d}
 function geometry(s){return {rotors:(s.rotors||[]).map(o=>({...o,at:[o.at[0],o.at[1]*sy]})),switches:(s.switches||[]).map(p=>({...p,at:[p.at[0],p.at[1]*sy]})),gates:(s.gates||[]).map(g=>{const [a,b,w,h]=g.rect;return {...g,rect:w<h?[a+3,b*sy,8,h*sy]:[a,(b+7)*sy-4,w,8]}}),portals:(s.portals||[]).map(p=>({...p,a:[p.a[0],p.a[1]*sy],b:[p.b[0],p.b[1]*sy]})),obstacles:(s.obstacles||[]).map(obstacleGeometry),start:[s.start[0],s.start[1]*sy],goal:[s.goal[0],s.goal[1]*sy],holes:s.holes.map(([x,y])=>[x,y*sy]),walls:s.walls.map(([a,b,w,h])=>w<h?[a+3,b*sy,8,h*sy]:[a,(b+7)*sy-4,w,8])}}
 function route(b){
 const switches=b.switches||[],gates=b.gates||[];
 const bits=new Map([...new Set(switches.map(s=>s.id))].map((id,i)=>[id,1<<i]));
 const hit=(x,y,[a,c,w,h])=>Math.hypot(x-clamp(x,a,a+w),y-clamp(y,c,c+h))<9;
 const blocked=(x,y,mask)=>x<9||x>351||y<9||y>615||b.walls.some(w=>hit(x,y,w))||gates.some(g=>!(mask&(bits.get(g.id)||0))&&hit(x,y,g.rect))||(b.rotors||[]).some(o=>Math.hypot(x-o.at[0],y-o.at[1])<o.length+o.r+9)||(b.obstacles||[]).some(o=>obstacleDistance(o,x,y)<o.r+9)||b.holes.some(([a,c])=>Math.hypot(x-a,y-c)<12);
 const activate=(x,y,mask)=>{for(const s of switches)if(Math.hypot(x-s.at[0],y-s.at[1])<s.r)mask|=bits.get(s.id);return mask};
 const initial=[...b.start,activate(...b.start,0)],q=[initial],seen=new Set([initial.join(',')]);if(blocked(...initial))return false;
 const add=(x,y,mask)=>{const n=[x,y,activate(x,y,mask)],k=n.join(',');if(!seen.has(k)){seen.add(k);q.push(n)}};
 for(let i=0;i<q.length;i++){const [x,y,mask]=q[i];if(Math.hypot(x-b.goal[0],y-b.goal[1])<16)return true;
 for(const p of b.portals||[])for(const [a,z] of [[p.a,p.b],[p.b,p.a]])if(Math.hypot(x-a[0],y-a[1])<p.r&&!blocked(...z,mask))add(...z,mask);
 for(const [dx,dy] of [[3,0],[-3,0],[0,3],[0,-3]])if(!blocked(x+dx,y+dy,mask)&&!blocked(x+dx/2,y+dy/2,mask))add(x+dx,y+dy,mask);
 }return false;
 }
 // Extend only endpoints that are almost touching a perpendicular wall.
 function join(b){
  const walls=b.walls.map(w=>w.slice()),original=b.walls;
  for(let i=0;i<walls.length;i++){let [x,y,w,h]=original[i],vertical=w<h,lo=vertical?y:x,hi=lo+(vertical?h:w),mid=vertical?x+w/2:y+h/2;
   let low=lo,high=hi;
   for(let j=0;j<original.length;j++){if(i===j)continue;let [a,c,d,e]=original[j];if((d<e)===vertical)continue;
    let cross=vertical?c+e/2:a+d/2,span=vertical?a:c,len=vertical?d:e;
    if(mid<span-4||mid>span+len+4)continue;
    if(Math.abs(cross-lo)<=10)low=Math.min(low,cross);
    if(Math.abs(cross-hi)<=10)high=Math.max(high,cross);
   }
   walls[i]=vertical?[x,low,w,high-low]:[low,y,high-low,h];
  }
  return {...b,walls};
 }
 function safeGeometry(s){let b=geometry(s),j=join(b);return JSON.stringify(b.walls)===JSON.stringify(j.walls)||route(j)?j:b}
 // Place obstacles in open space and retain a verified route.
 function attachCorner(s,random=Math.random){
 const b=safeGeometry(s), candidates=[];
 for(const [a,y,w,h] of b.walls){if(w>=h)continue;
 for(const [u,v,p,q] of b.walls){if(p<=q)continue;
 const x=a+w/2,z=v+q/2,near=(t,l,r)=>Math.min(Math.abs(t-l),Math.abs(t-r))<=4;
 if(!near(x,u,u+p)||!near(z,y,y+h)||x<u||x>u+p||z<y||z>y+h)continue;
 const dx=u+p/2>x?1:-1,dy=y+h/2>z?1:-1;
 const len=Math.min(30,Math.abs((dx>0?u+p:u)-x),Math.abs((dy>0?y+h:y)-z));
 if(len<18)continue;
 const o={type:'thorn-corner',r:5,points:[[x,(z+dy*len)/sy],[x,z/sy],[x+dx*len,z/sy]]};
 if((s.obstacles||[]).some(o2=>obstacleDistance(obstacleGeometry(o2),x,z)<o2.r+20))continue;
 candidates.push(o);
 }}
 while(candidates.length){const o=candidates.splice(Math.floor(random()*candidates.length),1)[0],trial={...s,obstacles:[...(s.obstacles||[]),o]};if(route(safeGeometry(trial)))return trial;}
 return s;
 }
 function decorate(s,types,random=Math.random){
  const b=safeGeometry(s), obstacles=(s.obstacles||[]).slice(), runtime=obstacles.map(obstacleGeometry);
  const distWall=(x,y,w)=>Math.hypot(x-clamp(x,w[0],w[0]+w[2]),y-clamp(y,w[1],w[1]+w[3]));
  for(const type of types.filter(t=>t!=='thorn-corner')){
   const r=type==='star'?19:type==='amethyst'?23:5;
   for(let attempt=0;attempt<160;attempt++){
    const x=Math.round(25+random()*310),y=Math.round(20+random()*380);
    const sx=random()<.5?-1:1,sygn=random()<.5?-1:1;
    const o=type==='thorn'?{type,r,points:random()<.5?[[x-20,y],[x+20,y]]:[[x,y-15],[x,y+15]]}:type==='thorn-corner'?{type,r,points:[[x,y+sygn*22],[x,y],[x+sx*30,y]]}:{type,r,x,y};
    const ob=obstacleGeometry(o),pts=ob.points?[]:[[ob.x,ob.y]];
    if(ob.points)for(let i=1;i<ob.points.length;i++){const a=ob.points[i-1],c=ob.points[i],n=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/4);for(let j=0;j<=n;j++)pts.push([a[0]+(c[0]-a[0])*j/n,a[1]+(c[1]-a[1])*j/n]);}
    if(!pts.every(([a,c])=>a>=r+10&&a<=360-r-10&&c>=r+10&&c<=624-r-10&&b.walls.every(w=>distWall(a,c,w)>=r+7)&&b.holes.every(p=>Math.hypot(a-p[0],c-p[1])>=r+24)&&[b.start,b.goal].every(p=>Math.hypot(a-p[0],c-p[1])>=r+30)&&runtime.every(p=>obstacleDistance(p,a,c)>=r+p.r+10)))continue;
    if(!route({...b,obstacles:[...runtime,ob]})||!route(safeGeometry({...s,obstacles:[...obstacles,o]})))continue;
    obstacles.push(o);runtime.push(ob);break;
   }
  }
  const result={...s,obstacles};return types.includes('thorn-corner')?attachCorner(result,random):result;
 }
 function generate(difficulty='medium'){
  const configs={easy:[3,4,2],medium:[4,5,5],hard:[5,6,9]},[cols,rows,holeCount]=configs[difficulty]||configs.medium;
  const cw=360/cols,ch=420/rows, total=cols*rows;
  const center=i=>[(i%cols+.5)*cw,(Math.floor(i/cols)+.5)*ch];
  const edge=(a,b)=>a<b?a+':'+b:b+':'+a;
  for(let attempt=0;attempt<12;attempt++){
   let start=Math.floor(Math.random()*total),visited=new Set([start]),stack=[start],open=new Set(),parent=new Map(),depth=new Map([[start,0]]),goal=start;
   while(stack.length){let i=stack[stack.length-1],x=i%cols,y=Math.floor(i/cols),n=[x>0?i-1:-1,x<cols-1?i+1:-1,y>0?i-cols:-1,y<rows-1?i+cols:-1].filter(j=>j>=0&&!visited.has(j));
    if(!n.length){stack.pop();continue}let j=n[Math.floor(Math.random()*n.length)];open.add(edge(i,j));visited.add(j);parent.set(j,i);depth.set(j,depth.get(i)+1);if(depth.get(j)>depth.get(goal))goal=j;stack.push(j)}
   let walls=[],holes=[],path=new Set();for(let p=goal;p!==undefined;p=parent.get(p))path.add(p);
   for(let i=0;i<total;i++){let x=i%cols,y=Math.floor(i/cols);
    if(x<cols-1&&!open.has(edge(i,i+1)))walls.push([(x+1)*cw-7,y*ch,14,ch]);
    if(y<rows-1&&!open.has(edge(i,i+cols)))walls.push([x*cw,(y+1)*ch-7,cw,14]);
   }
   let candidates=Array.from({length:total},(_,i)=>i).filter(i=>i!==start&&i!==goal);
   for(let k=candidates.length-1;k>0;k--){let j=Math.floor(Math.random()*(k+1));[candidates[k],candidates[j]]=[candidates[j],candidates[k]]}
   for(let i of candidates.slice(0,holeCount)){let [x,y]=center(i);if(path.has(i))x+=cw*.28;holes.push([x,y])}
   let s={id:'random',name:'Random · '+difficulty,start:center(start),goal:center(goal),walls,holes};
   if(route(safeGeometry(s)))return decorate(s,({easy:['star'],medium:['star','amethyst','thorn'],hard:['star','amethyst','thorn','thorn-corner','star']}[difficulty]||['star','amethyst','thorn']));
  }
  return {id:'random',name:'Random · '+difficulty,start:[35,35],goal:[325,385],walls:[],holes:[]};
 }
 return {geometry,safeGeometry,route,generate,decorate,attachCorner};
})();
