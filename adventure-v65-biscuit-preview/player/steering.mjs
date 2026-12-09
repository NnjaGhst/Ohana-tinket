// Pure input-to-pose helper. No dependencies and no changes to game physics.
// Default world convention: x = right, z = down, GLB model faces local +Z.
const TAU=Math.PI*2;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const mix=(x,y,k)=>x+(y-x)*k;
export function bisquitSteering({yaw=0,deadZone=.08,fullSpeed=1,turnHalfLife=.047,maxTurnRate=19,walkDuration=.833333}={}){
 let gait=0,weight=0,idle=0,lastTurn=1, filteredX=0,filteredZ=0;
 return {
  tick(vx,vz,dt){
   dt=Math.min(.05,Math.max(0,Number.isFinite(dt)?dt:0));
   vx=Number.isFinite(vx)?vx:0;vz=Number.isFinite(vz)?vz:0;
   // Actual movement velocity, not tilt jitter, determines the heading.
   const filter=1-Math.exp(-dt*29);
   filteredX=mix(filteredX,vx,filter);filteredZ=mix(filteredZ,vz,filter);
   const speed=Math.hypot(filteredX,filteredZ),walking=speed>deadZone;
   if(walking){
    let delta=wrap(Math.atan2(filteredX,filteredZ)-yaw);
    if(Math.abs(Math.abs(delta)-Math.PI)<.00001)delta=Math.PI*lastTurn;
    if(Math.abs(delta)>.001)lastTurn=Math.sign(delta);
    const step=delta*(1-Math.pow(.5,dt/turnHalfLife));
    yaw+=Math.min(maxTurnRate*dt,Math.max(-maxTurnRate*dt,step));
   }
   weight=mix(weight,walking?1:0,1-Math.exp(-dt*16));
   if(walking){
    const norm=Math.min(1.45,Math.max(.35,speed/fullSpeed));
    gait=(gait+dt*norm/walkDuration)%1;
   }
   idle=(idle+dt/2)%1;
   return {yaw,walkWeight:weight,idleWeight:1-weight,walkPhase:gait,idlePhase:idle};
  }
 };
}
