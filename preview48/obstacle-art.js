'use strict';
// Artwork is independent of collision geometry. Missing images retain the original test graphics.
window.OhanaObstacleArt=(()=>{
 const images={};
 for(const name of ['star-bumper','amethyst','thornbranch','thorn-corner']){
  const im=new Image();im.src='./assets/labyrinth/'+name+'.webp?v=1';images[name]=im;
 }
 const ready=name=>images[name].complete&&images[name].naturalWidth>0;
 function segment(c,a,b,r){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(!len)return;
  c.save();c.translate(a[0],a[1]);c.rotate(Math.atan2(dy,dx));
  // Match the solid branch core to the capsule; leaves and thorns are decorative.
  const height=r*2.5, width=len+2*r;
  c.drawImage(images.thornbranch,-r,-height/2,width,height);c.restore();
 }
 function draw(c,o){
  if(!o.points){
   const name=o.type==='star'?'star-bumper':'amethyst';if(!ready(name))return false;
   const im=images[name],scale=2*o.r/Math.max(im.naturalWidth,im.naturalHeight);
   const w=im.naturalWidth*scale,h=im.naturalHeight*scale;
   c.drawImage(im,o.x-w/2,o.y-h/2,w,h);return true;
  }
  if(!ready('thornbranch'))return false;
  const pts=o.points;
  for(let j=1;j<pts.length;j++)segment(c,pts[j-1],pts[j],o.r);
  if(o.type==='thorn-corner'&&pts.length===3&&ready('thorn-corner')){
   const [a,m,b]=pts, arms=[a,b].map(p=>[p[0]-m[0],p[1]-m[1]]);
   const hor=arms.find(p=>p[1]===0&&p[0]!==0),ver=arms.find(p=>p[0]===0&&p[1]!==0);
   if(hor&&ver){
    const dx=Math.sign(hor[0]),dy=Math.sign(ver[1]);
    const size=Math.min(o.r*7,Math.abs(hor[0])/.84,Math.abs(ver[1])/.85);
    c.save();c.translate(...m);c.rotate(dx===1?(dy===-1?0:Math.PI/2):(dy===1?Math.PI:-Math.PI/2));
    const im=images['thorn-corner'],height=size*im.naturalHeight/im.naturalWidth;
    c.drawImage(im,-size*.161,-height*.847,size,height);c.restore();
   }
  }
  return true;
 }
 return {draw};
})();