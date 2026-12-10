import {
  AnimationMixer, Color, DirectionalLight, Group, HemisphereLight,
  LoopOnce, OrthographicCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderer, GLTFLoader,
} from '../adventure-v99/sprout-render-core.mjs';

// A small offscreen stage, composited once into the existing map draw order.
const surface=document.createElement('canvas'), SIZE=144, VIEW=1.36;
const canvasOptions={canvas:surface,alpha:true,antialias:true,powerPreference:'low-power'};
try {
  const renderer=new WebGLRenderer(canvasOptions);
  renderer.setSize(SIZE,SIZE,false);
  renderer.setClearColor(0,0);
  renderer.outputColorSpace=SRGBColorSpace;
  const scene=new Scene(), facing=new Group();
  scene.add(facing);
  const camera=new OrthographicCamera(-VIEW/2,VIEW/2,VIEW/2,-VIEW/2,.01,8);
  camera.position.set(0,1.94,1.79);
  camera.lookAt(0,.15,0);
  camera.updateMatrixWorld();
  const sky=new HemisphereLight('#d5ddff','#645076',2.24);
  const moon=new DirectionalLight('#e1e9ff',.93);
  moon.position.set(-2.8,4,-2.3);
  scene.add(sky,moon);
  const warmKey=new DirectionalLight('#ffdaf3',.31);
  warmKey.position.set(1.2,.7,2);
  scene.add(warmKey);
  const {scene:model,animations}=await new GLTFLoader().loadAsync(new URL('../adventure-v99/sprout-v99.glb',import.meta.url).href);
  facing.add(model);
  const root=model.getObjectByName('Root');
  const tail=model.getObjectByName('Tail_1');
  const shimmer=[];
  model.traverse(o=>{
    if(!o.isMesh)return;
    o.frustumCulled=false;
    const m=o.material;
    if(m.name==='cat_mat') {
      m.metalness=0; m.roughness=.82;
      m.emissive=new Color('#50306d');m.emissiveIntensity=.08;
    }
    if(/twinkle|champagne sparkle/.test(m.name))shimmer.push([m,m.emissiveIntensity,shimmer.length]);
  });
  const rig=new AnimationMixer(model), actions={};
  for(const key of ['idle','walk','run','happy_found','jump']){
    const clip=animations.find(a=>a.name===key);
    if(!clip)throw new Error('Sprout clip missing: '+key);
    if(key==='jump') {
      // The path already owns jump height; keep just the legs, curl and ears.
      clip.tracks=clip.tracks.filter(t=>!(t.name==='Root.position' || t.name==='Root.scale'));
    }
    const a=actions[key]=rig.clipAction(clip);
    a.setEffectiveWeight(key==='idle'?1:0).play();
    if(key==='happy_found'||key==='jump'){a.setLoop(LoopOnce,1);a.clampWhenFinished=true;}
  }
  let action='idle', disposed=false;
  surface.addEventListener('webglcontextlost',event=>{
    event.preventDefault();disposed=true;
  },false);
  surface.addEventListener('webglcontextrestored',()=>{
    disposed=false;
  },false);
  const p=new Vector3(), ground=new Vector3(0,0,0).project(camera);
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  function reset(){
    rig.stopAllAction();
    for(const [key,a] of Object.entries(actions))a.reset().setEffectiveWeight(key==='idle'?1:0).play();
    action='idle';
  }
  const screenSize=100;
  window.sproutRig3D={
    reset,
    project(clip,yaw,dt,time,speed){
      if(disposed||renderer.getContext().isContextLost())return null;
      const name=clip==='happy'?'happy_found':clip;
      if(name!==action){
        const prev=actions[action], a=actions[name];
        const fromGait=action==='walk'||action==='run';
        const toGait=name==='walk'||name==='run';
        const sync=fromGait&&toGait?prev.time/prev.getClip().duration:null;
        a.reset().setEffectiveWeight(1).play();
        if(sync!==null)a.time=sync*a.getClip().duration;
        // Blend joint transforms, not alpha: only one body is ever painted.
        prev.crossFadeTo(a, toGait&&fromGait?.19:.14,false);
        action=name;
      }
      actions.walk.setEffectiveTimeScale(clamp(speed/112,.39,1.48));
      actions.run.setEffectiveTimeScale(clamp(speed/190,.69,1.27));
      dt=clamp(dt,0,.052);
      rig.update(dt);
      facing.rotation.y=yaw;
      for(const [m,intensity,i] of shimmer){
        m.emissiveIntensity=intensity*(.80+.20*Math.sin(time*(4.4+i*.7)+i*2.7));
      }
      const light=window.stardustOutdoorLight?.sproutPalette;
      if(light){
        if(light.sky) sky.color.set(light.sky);
        if(light.ground) sky.groundColor.set(light.ground);
        if(light.key) moon.color.set(light.key);
        if(light.direction) moon.position.set(...light.direction);
      }
      facing.updateMatrixWorld(true);
      tail.getWorldPosition(p).project(camera);
      // The tail attaches to the actual posed model, including during both happy hops.
      const ax=(p.x-ground.x)*screenSize*.5;
      const ay=(ground.y-p.y)*screenSize*.5;
      renderer.render(scene,camera);
      return {surface,ax,ay,w:screenSize,left:-screenSize*(ground.x+1)*.5,top:-screenSize*(1-ground.y)*.5};
    }
  };
} catch (error) {
  console.info('Sprout using sprite fallback:',error.message);
}
