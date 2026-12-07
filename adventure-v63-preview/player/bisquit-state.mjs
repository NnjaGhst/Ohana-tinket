import {bisquitSteering} from './steering.mjs';

export const BISQUIT_CLIPS=Object.freeze({
  Idle:2, Walk:20/24, Jump:14/24, Land:12/24, Fall:20/24, Celebrate:30/24
});
const lanes=Object.keys(BISQUIT_CLIPS);
const blendFor={ground:.13,jump:.095,land:.080,fall:.105,celebrate:.13};
const nameFor={jump:'Jump',land:'Land',fall:'Fall',celebrate:'Celebrate'};
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const ease=t=>t*t*(3-2*t);

// All units are seconds. Physics owns jump height, falling displacement, position, and resets.
// This controller never reads input buttons directly and never mutates gameplay.
export function makeBisquitState(opts={}){
  const steer=bisquitSteering({...opts,walkDuration:BISQUIT_CLIPS.Walk});
  let state='ground',elapsed=0,fade=1,fadeMs=.13,lastIds=new Map();
  let weights=Object.fromEntries(lanes.map(n=>[n,n==='Idle'?1:0]));
  let times=Object.fromEntries(lanes.map(n=>[n,0]));
  let from={...weights};
  function begin(next){
    from={...weights};state=next;elapsed=0;fade=0;fadeMs=blendFor[next];
    const name=nameFor[next];if(name)times[name]=0;
  }
  function change(event,id){
    if(id!==undefined&&lastIds.get(event)===id)return false;
    let next;
    switch(event){
      case 'jumpAccepted':if(state==='ground'||state==='land')next='jump';break;
      case 'touchedGround':if(state==='jump')next='land';break;
      case 'fell':if(state!=='fall'&&state!=='celebrate')next='fall';break;
      case 'stageCleared':if(state!=='fall'&&state!=='celebrate')next='celebrate';break;
      case 'respawned':if(state!=='ground')next='ground';break;
      default:throw new Error('Unknown Bisquit event: '+event);
    }
    if(!next)return false;
    if(id!==undefined)lastIds.set(event,id);
    // Consume a new jump activation even if it is still blending from Land.
    begin(next);return true;
  }
  function update(dt,{vx=0,vz=0}={}){
    dt=clamp(Number.isFinite(dt)?dt:0,0,.05);
    const v=steer.tick(vx,vz,dt);
    elapsed+=dt;
    if((state==='land'||state==='celebrate')&&elapsed>=BISQUIT_CLIPS[nameFor[state]])begin('ground');
    fade=Math.min(1,fade+dt/fadeMs);
    const k=ease(fade);
    times.Idle=v.idlePhase*BISQUIT_CLIPS.Idle;
    times.Walk=v.walkPhase*BISQUIT_CLIPS.Walk;
    const active=nameFor[state];
    if(active)times[active]=Math.min(elapsed,BISQUIT_CLIPS[active]);
    for(const n of lanes){
      const target=active?+(active===n):(n==='Idle'?v.idleWeight:n==='Walk'?v.walkWeight:0);
      weights[n]=from[n]*(1-k)+target*k;
    }
    return {state,yaw:v.yaw,weights:{...weights},times:{...times}};
  }
  return {change,update};
}

// Adapter for the caller's existing Three.js instance, with no bundled CDN or dependency.
export function bindBisquitClips(THREE,mixer,clips){
  const names=new Map(clips.map(c=>[c.name,c]));
  const actions={};
  for(const name of lanes){
    const c=names.get(name);
    if(!c)throw new Error('Missing Bisquit animation: '+name);
    const a=actions[name]=mixer.clipAction(c);
    // One-shots hold their last pose; the controller owns the time and transitions.
    a.setLoop(name==='Idle'||name==='Walk'?THREE.LoopRepeat:THREE.LoopOnce,
      name==='Idle'||name==='Walk'?Infinity:0);
    a.clampWhenFinished=true;a.play();a.paused=true;a.enabled=true;
  }
  return function apply(pose){
    for(const name of lanes){
      const a=actions[name];
      a.enabled=true;a.paused=true;a.time=pose.times[name];
      a.setEffectiveWeight(pose.weights[name]);
    }
    mixer.update(0);
  };
}
