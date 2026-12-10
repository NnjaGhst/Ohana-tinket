(() => {
  'use strict';
  const unit=92/112, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const Counts={idle:6,walk:8,run:8,happy:21,jump:9};
  // For each clip, eight directional rows in atlas order; each frame stores
  // root, center and tip (112px cell coordinates), followed by tracking confidence.
  // These were traced from the existing WEBP alpha; no replacement art is needed.
  const Tracks={"idle":"1b161k0y1x0t2i1b161d0x1g0q2i1b161l0y1y0s2i1b161l0y1x0t2i1b161d0v1g0p2i1b161m0x1y0s2i1q1c23162m1a2i1q1c1z132a0z2i1q1c23172o1a2i1q1c23162m1a2i1q1c20132d0y2i1q1c23172n1a2i1u1q2b1l2p1y2i1u1q2d1h2u1m2i1u1q2c1m2q202i1u1q2b1l2p1y2i1u1q2c1h2u1m2i1u1q2c1m2q202i1w1u2823252i2i1w1u2c212j2c2i1w1u2624242k2i1w1u2823252i2i1w1u2c212j2c2i1w1u2623242k2i1k241h2g172m2i1k241q2i1o2p2i1k241g2f162m2i1k241h2g172m2i1k241q2i1n2q2i1k241g2f152m2i1a210x270h252i1a21112b0p2h2i1a210x260g252i1a210x270h252i1a21102b0p2h2i1a210x260g252i1a1r0v1t0e1h2i1a1r0t1v0a1s2i1a1r0v1t0e1g2i1a1r0v1t0e1h2i1a1r0t1v0a1t2i1a1r0u1s0e1g2i1c1l0z1g0y0y2i1c1l0w1h0l142i1c1l101f0z0w2i1c1l0z1g0y0y2i1c1l0w1h0l142i1c1l101f0z0v2i","walk":"1b161k0x1v0s2i1b161i0w1o0q2i1b161f0w1k0p2i1b161g0v1j0p2i1b161i0w1p0p2i1b161l0y1v0r2i1b161m0y200t2i1b161m0y200u2i1q1c23152m182i1q1c22142j132i1q1c21132g102i1q1c21132g102i1q1c23152j132i1q1c23162m172i1q1c24172n1b2i1q1c24162n1b2i1u1q2b1k2q1x2i1u1q2c1j2t1t2i1u1q2b1i2u1p2i1u1q2d1i2u1o2i1u1q2c1k2t1s2i1u1q2b1l2s1y2i1u1q2c1m2o202i1u1q2a1m2o202i1w1u2822262j2i1w1u2a222d2g2i1w1u2a202h2e2i1w1u2a212h2e2i1w1u29222d2f2i1w1u2723272j2i1w1u2624222j2i1w1u2624222j2i1k241h2g182n2i1k241k2i1f2p2i1k241n2i1k2p2i1k241n2h1k2q2i1k241l2h1f2p2i1k241h2g182n2i1k241e2g142l2i1k241f2f142k2i1a210x270h272i1a210z290k2c2i1a21102a0n2f2i1a210z2a0n2f2i1a210y280k2c2i1a210w260g272i1a210w250g232i1a210x260g232i1a1r0u1u0e1j2i1a1r0u1u0b1m2i1a1r0u1v0a1q2i1a1r0u1v0a1q2i1a1r0u1u0a1m2i1a1r0u1s0c1h2i1a1r0v1t0f1e2i1a1r0w1t0f1f2i1c1l0y1f0x0x2i1c1l0x1g0r0z2i1c1l0w1g0n112i1c1l0w1g0n122i1c1l0x1f0q0z2i1c1l0z1f0w0x2i1c1l101f100w2i1c1l0z1f100x2i","run":"1b161j0v1s0n2i1b161j0v1s0m2i1b161j0v1s0m2i1b161j0v1s0m2i1b161j0v1s0m2i1b161j0v1r0o2i1b161k0w1s0p2i1b161j0v1s0o2i1q1c22132i102i1q1c22122h0z2i1q1c21122f0y2i1q1c22122g0y2i1q1c23122i0z2i1q1c22142k112i1q1c23142k132i1q1c21142l122i1u1q2c1i2q1p2i1u1q291h2n1m2i1u1q291g2l1k2i1u1q291h2l1l2i1u1q2b1i2o1n2i1u1q2b1j2r1r2i1u1q2c1k2r1t2i1u1q2c1i2r1s2i1w1u2721282a2i1w1u261x26262i1w1u261w24242c1w1u261x25242i1w1u271z27282i1w1u2821292d2i1w1u2821292f2i1w1u2822292d2i1k241g2c1b2g2i1k241h2a192c191k241g2g162q101k241g2g162q101k241i2c1b2e1r1k241h2e1b2i2i1k241i2f1b2l2i1k241h2f1b2k2i1a210x220k212i1a210x1z0m1w2i1a210x1x0n1u2i1a210x1y0p1v2i1a210w210l1z2i1a210x250j242i1a210y260i272i1a210x250j252i1a1r0v1q0e1d2i1a1r0x1p0h192i1a1r0y1q0k192i1a1r0x1p0j192i1a1r0v1r0f1c2i1a1r0v1s0d1f2i1a1r0u1t0c1h2i1a1r0v1s0c1g2i1c1l0z1e0w0t2i1c1l101f0y0s2i1c1l101e0z0s2i1c1l101e0y0s2i1c1l0z1f0w0t2i1c1l0y1g0v0v2i1c1l0y1f0u0w2i1c1l0z1f0u0v2i","happy":"1b161k0y1x0t2i1b161k0y1x0t2i1b161l0y1x0s2i1b161k0w1x0q2i1b161l0t1y0p2i1b161l0s200q2i1b161l0t1y0q2i1b161k0v1t0q2i1b161i0y1q0s2i1b161k0y1v0s2i1b161n0z220w2i1b161o0w220v2i1b161m0t1x0r2i1b161l0s1s0o2i1b161k0t1s0p2i1b161k0y1x0t2i1b161l0z200v2i1b161l0y1y0u2i1b161k0y1x0t2i1b161k0y1x0t2i1b161k0y1x0t2i1q1c23162m1a2i1q1c23162n1a2i1q1c24162n192i1q1c24132n162i1q1c24122n162i1q1c24112n182i1q1c24112m172i1q1c23122m152i1q1c22152l152i1q1c23162n182i1q1c24182o1e2i1q1c24152m1e2i1q1c25122m182i1q1c24102l132i1q1c22122i132i1q1c23162n1a2i1q1c24172n1c2i1q1c23162m1b2i1q1c23162m1a2i1q1c23162n1a2i1q1c23162m1a2i1u1q2b1l2p1y2i1u1q2c1l2q202i1u1q2d1l2r202i1u1q2c1j2q1w2i1u1q2c1h2p1x2i1u1q2c1h2m1w2i1u1q2d1h2n1w2i1u1q2c1h2r1u2i1u1q2b1k2u1w2i1u1q2c1l2t1z2i1u1q2a1n2n222i1u1q2b1l2k202i1u1q2c1i2n1x2i1u1q2c1g2r1s2i1u1q2c1h2s1u2i1u1q2c1l2r202i1u1q2c1m2p222i1u1q2b1l2p202i1u1q2a1l2p1y2i1u1q2b1l2p1y2i1u1q2b1l2p1y2i1w1u2823252i2i1w1u2823252j2i1w1u2823262l2i1w1u2821262h2i1w1u2620232e2i1w1u2620202e2i1w1u2720222e2i1w1u2920282h2i1w1u2a232d2k2i1w1u2824282l2i1w1u2623202k2i1w1u25221y2g2i1w1u2720222f2i1w1u2921292e2i1w1u29222a2f2i1w1u2824262l2i1w1u2724232l2i1w1u2723232j2i1w1u2723252i2i1w1u2723252i2i1w1u2823252i2i1k241h2g172m2i1k241h2g172n2i1k241i2h172o2i1k241g2e172k2i1k241f2b142h2i1k241e2a132f2i1k241f2b152g2i1k241i2f1a2m2i1k241l2k1d2s2i1k241i2i192q2i1k241f2f122l2i1k241e2c112f2i1k241f2c152h2i1k241h2f1b2k2i1k241j2g1b2n2i1k241i2h172p2i1k241g2h142o2i1k241g2g152m2i1k241h2g172m2i1k241h2g172m2i1k241h2g172m2i1a210x270h252i1a210x270g262i1a210x280g272i1a210x250h242i1a210x210g1z2i1a210x200h1x2i1a210x220h1z2i1a210y260i272i1a210z2b0i2e2i1a210z290f292i1a210x260f222i1a210x230h1x2i1a210x230h202i1a210y240i252i1a210y260i282i1a210x280g282i1a210x280f262i1a210y270g242i1a210x270h252i1a210x270h252i1a210x270h252i1a1r0v1t0e1h2i1a1r0v1u0e1h2i1a1r0u1v0c1i2i1a1r0u1r0e1f2i1a1r0v1p0f1b2i1a1r0w1n0h192i1a1r0x1p0g1c2i1a1r0v1s0d1i2i1a1r0t1w091o2i1a1r0t1u0b1j2i1a1r0v1u0h1e2i1a1r0w1r0j1b2i1a1r0w1q0g1c2i1a1r0v1r0d1g2i1a1r0v1s0c1i2i1a1r0u1u0c1i2i1a1r0t1u0e1g2i1a1r0u1u0f1g2i1a1r0v1u0f1h2i1a1r0v1t0e1h2i1a1r0v1t0e1h2i1c1l0z1g0y0y2i1c1l0y1f0y0x2i1c1l0x1g0x0x2i1c1l0z1f0x0w2i1c1l0z1c0y0v2i1c1l101b0z0v2i1c1l101c0z0v2i1c1l0y1f0v0w2i1c1l0v1h0r102i1c1l0x1f0v0y2i1c1l101g120y2i1c1l101e110y2i1c1l101d0z0v2i1c1l0y1d0u0w2i1c1l0y1e0t0w2i1c1l0y1g0x0x2i1c1l0z1g0z0y2i1c1l0z1g100x2i1c1l0z1g0y0y2i1c1l0z1g0y0y2i1c1l0z1g0y0y2i","jump":"1b161k0w1s0r2i1b161i0w1s0m2i1b161i0v1s0m2i1b161l0y1x0t121b161l0y1x0t121b161i0y1s0r2i1b161i0w1s0n2i1b161k0x1s0s2i1b161k0w1s0r2i1q1c22152m152i1q1c21122h0z2i1q1c21122h0z2i1q1c261h2f1p2i1q1c231d2i1l2i1q1c22152l152i1q1c21132i112i1q1c23152k172i1q1c22152m152i1u1q2c1k2t1v2i1u1q2b1h2o1n2i1u1q2a1h2n1m2i1u1q2a1r2k292i1u1q2b1p2n272i1u1q2c1k2t1w2i1u1q2b1h2p1p2i1u1q2c1k2t1x2i1u1q2c1k2t1v2i1w1u28232a2i2i1w1u261z26272i1w1u261y26262i1w1u2727252s2i1w1u2826272r2i1w1u2822292h2i1w1u261z27292i1w1u28232a2j2i1w1u28232a2i2i1k241i2h1b2p2i1k241f2b1a2d2i1k241f2b1a2c2i1k241m2l1c2z2i1k241m2l1b2y2i1k241i2g1b2n2i1k241f2c1a2f2i1k241j2i1b2q2i1k241i2h1b2p2i1a210y280i2a2i1a210y200l1y2i1a210y200l1x2i1a21122f0n2m2i1a21112e0l2k2i1a210y270i292i1a210x210k212i1a210y280i2b2i1a210y280i2a2i1a1r0u1t0b1k2i1a1r0w1q0g1b2i1a1r0w1q0h1b2i1a1r0w200i1z2h1a1r0v1z0f1w2i1a1r0v1t0c1j2i1a1r0w1p0f1d2i1a1r0u1u0b1l2i1a1r0u1t0b1k2i1c1l0y1g0t0y2i1c1l101e0x0t2i1c1l101e0x0s2i1c1l0v1n0v1f1w1c1l0y1k0v1c2i1c1l0y1g0u0x2i1c1l101f0w0u2i1c1l0y1g0u102i1c1l0y1g0t0y2i"};
  const curves=Object.fromEntries(Object.entries(Tracks).map(([name,data])=>
    [name,Uint8Array.from(data.match(/../g),n=>parseInt(n,36))]));
  const tau=Math.PI*2;
  const hash=n=>{const x=Math.sin(n*127.1+31.7)*43758.5453;return x-Math.floor(x);};
  function glow() {
    if (typeof document==='undefined') return null;
    const c=document.createElement('canvas');
    c.width=c.height=64;
    const g=c.getContext('2d');
    if (!g) return null;
    const x=g.createRadialGradient(32,32,1,32,32,31.5);
    x.addColorStop(0,'rgba(239,217,255,.92)');
    x.addColorStop(.24,'rgba(221,184,255,.68)');
    x.addColorStop(.56,'rgba(186,134,249,.30)');
    x.addColorStop(.81,'rgba(177,127,245,.08)');
    x.addColorStop(1,'rgba(177,127,245,0)');
    g.fillStyle=x;g.fillRect(0,0,64,64);
    return c;
  }
  let halo;
  function goldStar(g,x,y,r,angle,alpha) {
    g.globalAlpha=clamp(alpha,0,1);
    g.fillStyle='#ffe2a0';
    g.beginPath();
    for(let i=0;i<10;i++) {
      const t=angle+i*tau/10, s=i%2?r*.41:r;
      const a=x+Math.cos(t)*s,b=y+Math.sin(t)*s;
      if (i===0) g.moveTo(a,b); else g.lineTo(a,b);
    }
    g.closePath();g.fill();
    g.globalAlpha=clamp(alpha*.78,0,1);
    g.fillStyle='#fff4d9';
    g.fillRect(x-.54,y-.54,1.08,1.08);
  }
  window.createSproutTailFx=()=>{
    const cap=96;
    const wake=Array.from({length:cap},()=>({age:Infinity}));
    let next=0, clock=null, last=null, dustCredit=0, starCredit=0, serial=0;
    function reset(){
      for(const p of wake) p.age=Infinity;
      next=serial=0;clock=last=null;dustCredit=starCredit=0;
    }
    function drawBehind(g,{x,y,height=0,time,direction=0,speed=0,found=false,clip='idle',frame=0,ribbonPoints}={}) {
      if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(time)) return;
      const row=((Math.round(direction)%8)+8)%8;
      if(!Counts[clip]) clip='idle';
      const n=Counts[clip], i=(row*n+clamp(frame|0,0,n-1))*7;
      const tr=curves[clip];
      let rootX=x+(tr[i]-56)*unit, rootY=y-height+(tr[i+1]-74)*unit;
      let midX=x+(tr[i+2]-56)*unit, midY=y-height+(tr[i+3]-74)*unit;
      let x0=x+(tr[i+4]-56)*unit, y0=y-height+(tr[i+5]-74)*unit;
      const quality=ribbonPoints?.length>1 ? 1 : tr[i+6]/90;
      const ribbon=ribbonPoints?.length>1?ribbonPoints:null;
      if(ribbon) {
        [rootX,rootY]=ribbon[0];[midX,midY]=ribbon[Math.floor(ribbon.length*.54)];[x0,y0]=ribbon.at(-1);
      }
      const handleX=2*midX-(rootX+x0)*.5,handleY=2*midY-(rootY+y0)*.5;
      const endX=ribbon?ribbon.at(-2)[0]:handleX,endY=ribbon?ribbon.at(-2)[1]:handleY;
      const norm=Math.hypot(x0-endX,y0-endY)||1;
      const u=(x0-endX)/norm,v=(y0-endY)/norm;
      // The new taper continues from the old tail instead of drawing a second silhouette.
      const reach=ribbon?5.8:2.2+5.9*quality;
      const tipX=x0+u*reach,tipY=y0+v*reach;
      const path=(t,off)=>{
        if(ribbon && t<=1) {
          const f=clamp(t,0,1)*(ribbon.length-1), k=Math.min(ribbon.length-2,Math.floor(f)), q=f-k;
          const a=ribbon[Math.max(0,k-1)], b=ribbon[k], c=ribbon[k+1], d=ribbon[Math.min(ribbon.length-1,k+2)];
          const v=(i)=>.5*(2*b[i]+(-a[i]+c[i])*q+(2*a[i]-5*b[i]+4*c[i]-d[i])*q*q+(-a[i]+3*b[i]-3*c[i]+d[i])*q*q*q);
          const dx=c[0]-b[0],dy=c[1]-b[1],l=Math.hypot(dx,dy)||1;
          return [v(0)-off*dy/l,v(1)+off*dx/l];
        }
        if(t<=1){
          const q=1-t;
          const tx=q*(handleX-rootX)+t*(x0-handleX);
          const ty=q*(handleY-rootY)+t*(y0-handleY);
          const l=Math.hypot(tx,ty)||1;
          return [q*q*rootX+2*t*q*handleX+t*t*x0-ty/l*off,
                  q*q*rootY+2*t*q*handleY+t*t*y0+tx/l*off];
        }
        const w=clamp((t-1)*4,0,1);
        return [x0+w*reach*u-v*off,y0+w*reach*v+u*off];
      };
      let dt=clock===null?0:time-clock;
      if(dt<0) {reset();dt=0;}
      clock=time;
      const motion=last?Math.hypot(x-last.x,y-last.y):0;
      const teleport=motion>Math.max(52,dt*330)||dt>.32||last&&last.found!==found;
      if(teleport){
        for(const p of wake) p.age=Infinity;
        last=null;dt=dustCredit=starCredit=0;
      }
      for(const p of wake) {if(p.age<p.life)p.age+=dt;}
      const jumping=clip==='jump';
      const advance=found && last && dt>0 && motion>dt*11 && (speed>11||jumping);
      if(advance){
        const intensity=jumping?1.38:clamp((speed-105)/104+.62,.56,1.18);
        dustCredit+=(26+24*intensity)*dt+motion*.016;
        starCredit+=(4+7*intensity)*dt;
        const dust=Math.min(8,Math.floor(dustCredit)),stars=Math.min(3,Math.floor(starCredit));
        dustCredit-=dust;starCredit-=stars;
        const interpolate=(ribbon||last.row===row) && Math.hypot(tipX-last.tipX,tipY-last.tipY)<24;
        function push(star,k) {
          const p=wake[next];next=(next+1)%cap;
          const s=++serial,a=hash(s*8+1),b=hash(s*8+2),c=hash(s*8+3),
            f=hash(s*8+4),z=hash(s*8+5),o=hash(s*8+6);
          const spread=(jumping?8:4)+(star?0:2.2)+2*intensity;
          const off=(a-.5)*spread;
          p.x=(interpolate?last.tipX+(tipX-last.tipX)*k:tipX)-v*off;
          p.y=(interpolate?last.tipY+(tipY-last.tipY)*k:tipY)+u*off;
          p.age=0;p.life=(star?.62:.49)+c*(jumping?.77:.54);
          p.vx=u*(4+f*10)-v*(b-.5)*(jumping?35:23);
          p.vy=v*(4+f*10)+u*(b-.5)*(jumping?35:23)-1.4;
          p.size=star?1.8+z*1.65:.58+z*1.31;
          p.star=star;p.angle=o*tau;p.tint=s%6;
        }
        for(let j=0;j<dust;j++)push(false,(j+1)/dust);
        for(let j=0;j<stars;j++)push(true,(j+1)/stars);
      }
      last={x,y,tipX,tipY,row,found};

      g.save();
      const colors=['#d7acf8','#eac3ff','#e1b4ff','#c6bdff','#ffd9ad','#fce6d0'];
      // Detached wake stays in world space, beneath the tail and actor. The
      // blur and alpha both fall away near its end instead of forming a line.
      for(const p of wake){
        if(!(p.age<p.life)) continue;
        const q=p.age/p.life, fade=(1-q)**1.85;
        const a=p.x+p.vx*p.age,b=p.y+p.vy*p.age;
        if(p.star) {
          goldStar(g,a,b,p.size*(1+q*.17),p.angle+p.age,.8*fade);
        } else {
          g.globalAlpha=.6*fade;
          g.fillStyle=colors[p.tint];
          g.beginPath();g.arc(a,b,p.size*(1+q*.42),0,tau);g.fill();
        }
      }

      if(halo===undefined) halo=glow();
      // Skin is translucent: balanced lavender cores and soft feathered edges.
      for(let j=0;j<10;j++){
        const t=(ribbon?.06:.14)+j*.12;
        const [a,b]=path(t,Math.sin(t*7-time*3.1)*.52);
        const r=(3.1+(ribbon?8.2:4.4)*Math.sin(Math.PI*clamp(t/1.26,0,1))**1.25)*(.82+.18*quality);
        g.globalAlpha=((ribbon?.122:.091)+.13*quality)*Math.min(1,(1.31-t)*6.1);
        if(halo) g.drawImage(halo,a-r,b-r,r*2,r*2);
        else {g.fillStyle='#c19be8';g.beginPath();g.arc(a,b,r*.63,0,tau);g.fill();}
      }
      for(let j=0;j<24;j++){
        const s=ribbon?j:j+row*33, phase=(hash(s+50)+time*(.095+hash(s+60)*.035))%1;
        const t=.15+phase*1.07;
        const off=(Math.sin(s*3.08+time*2.35)+.32*Math.sin(s*1.17-time*2))*
          (1.3+(ribbon?3.7:2.6)*Math.sin(Math.PI*clamp(t/1.24,0,1)));
        const [a,b]=path(t,off);
        const pulse=.44+.34*Math.sin(time*(2.5+hash(s+4)*3.1)+s);
        g.globalAlpha=(.2+quality*.63)*pulse*Math.min(1,phase*9,(1-phase)*8);
        g.fillStyle=colors[j%6];
        g.beginPath();g.arc(a,b,.38+hash(s+87)*1.01,0,tau);g.fill();
      }
      for(let j=0;j<4;j++){
        const t=.32+j*.247 + .057*Math.sin(time*1.8+j*1.27);
        const [a,b]=path(t,Math.sin(time*3.4+j*2.14)*(1.6+j*.37));
        goldStar(g,a,b,1.75+1.05*(.5+.5*Math.sin(time*2.8+j*2.14)),-time*.5+j,
          (.29+.62*quality)*(.62+.33*Math.sin(time*3.8+j*1.67)));
      }
      g.restore();
    }
    reset();
    return {reset,drawBehind};
  };
})();
