import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {bisquitSteering} from './steering.mjs';
import {createBiscuitTailTrail} from './biscuit-tail-trail.mjs';
const host=document.getElementById('player3d');
try {
 const gltf=await new GLTFLoader().loadAsync(new URL('./Biscuit_Neko_Animations_V3.glb',import.meta.url).href);
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setClearColor(0,0);renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));renderer.outputColorSpace=THREE.SRGBColorSpace;host.appendChild(renderer.domElement);
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,100),pitch=65*Math.PI/180;
 camera.position.set(0,15*Math.sin(pitch),15*Math.cos(pitch));camera.lookAt(0,0,0);
 scene.add(new THREE.HemisphereLight(0xffeed9,0x6a659d,2.1));const light=new THREE.DirectionalLight(0xffedd6,2.4);light.position.set(-4,8,-3);scene.add(light);
 const model=gltf.scene;const sz=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());const modelScale=1/Math.max(sz.x,sz.y,sz.z,.001);model.scale.setScalar(modelScale);scene.add(model);
 const mixer=new THREE.AnimationMixer(model),steer=bisquitSteering({deadZone:5,fullSpeed:165,turnHalfLife:.15,maxTurnRate:7});
 const actions={};for(const name of ['Idle','Walk','Run','JumpInPlace','Bounce']){const clip=gltf.animations.find(c=>c.name===name);if(!clip)throw Error('Missing '+name);const a=actions[name]=mixer.clipAction(clip);if(name==='JumpInPlace'||name==='Bounce'){a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;}}
 const trail=createBiscuitTailTrail({THREE,scene,model,renderer,scale:modelScale});let active='Idle',special=null,bounceCooldown=0,prevW=0,prevH=0,lastPosition=null;
 actions.Idle.play();
 function play(name,rate=1){if(name===active)return;const old=actions[active],next=actions[name];next.reset().setEffectiveTimeScale(rate).setEffectiveWeight(1).play();next.crossFadeFrom(old,.10,false);active=name;}
 window.biscuitPlayerEvent=(event)=>{switch(event){case 'jumpAccepted':special='JumpInPlace';play(special,1.2/.85);break;case 'touchedGround':if(special==='JumpInPlace')special=null;break;case 'obstacleBounce':if(!special&&bounceCooldown<=0){special='Bounce';bounceCooldown=.6;play(special);}break;case 'fell':case 'respawned':special=null;trail.reset();lastPosition=null;play('Idle');break;case 'stageCleared':special=null;play('Idle');break;}};
 mixer.addEventListener('finished',e=>{if(e.action===actions.Bounce&&special==='Bounce')special=null;});
 window.biscuitPlayerFrame=({vx=0,vy=0,dt=0,zoom=1,air=0,visible=true,worldX,worldY})=>{
  const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
  if(w!==prevW||h!==prevH){renderer.setSize(w,h,false);prevW=w;prevH=h;}
  const pose=steer.tick(vx,vy,dt),speed=Math.hypot(vx,vy);model.rotation.y=pose.yaw;bounceCooldown=Math.max(0,bounceCooldown-dt);
  if(!special)play(speed<5?'Idle':speed>115?'Run':'Walk');
  const pixels=Math.max(32,Math.min(96,44*zoom)),halfH=h/(2*pixels),halfW=w/(2*pixels);camera.left=-halfW;camera.right=halfW;camera.top=halfH;camera.bottom=-halfH;camera.updateProjectionMatrix();
  // JumpInPlace already animates height. Gameplay owns horizontal motion.
  model.position.set(0,special==='JumpInPlace'?0:air*zoom/pixels/Math.cos(pitch),0);
  mixer.update(dt);scene.updateMatrixWorld(true);
  let delta;if(Number.isFinite(worldX)&&Number.isFinite(worldY)){if(lastPosition){const dx=worldX-lastPosition[0],dy=worldY-lastPosition[1];if(Math.hypot(dx,dy)>100)trail.reset();else delta=new THREE.Vector3(-dx*zoom/pixels,0,-dy*zoom/(pixels*Math.sin(pitch)));}lastPosition=[worldX,worldY];}
  const mode=special==='JumpInPlace'?'jump':special==='Bounce'?'bounce':active.toLowerCase();trail.update(dt,{mode,worldScrollDelta:delta});
  host.style.visibility=visible?'visible':'hidden';if(visible)renderer.render(scene,camera);
 };
 window.biscuitPlayerReady=true;
 renderer.domElement.addEventListener('webglcontextlost',()=>{window.biscuitPlayerReady=false;host.style.visibility='hidden';});
} catch(e){console.warn('Biscuit V3 unavailable; using original ball',e);window.biscuitPlayerReady=false;host.style.visibility='hidden';}
