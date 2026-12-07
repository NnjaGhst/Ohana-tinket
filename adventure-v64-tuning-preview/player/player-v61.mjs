import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {makeBisquitState,bindBisquitClips} from './bisquit-state.mjs';
const host=document.getElementById('player3d');
try{
const gltf=await new GLTFLoader().loadAsync(new URL('./Bisquit_Fur_Sculpt_Player.glb',import.meta.url).href);
const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setClearColor(0,0);renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));renderer.outputColorSpace=THREE.SRGBColorSpace;host.appendChild(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,100);const pitch=65*Math.PI/180;camera.position.set(0,15*Math.sin(pitch),15*Math.cos(pitch));camera.lookAt(0,0,0);
scene.add(new THREE.HemisphereLight(0xffeed9,0x6a659d,2.1));const light=new THREE.DirectionalLight(0xffedd6,2.4);light.position.set(-4,8,-3);scene.add(light);
const model=gltf.scene;const bounds=new THREE.Box3().setFromObject(model),sz=bounds.getSize(new THREE.Vector3());const modelScale=1.0/Math.max(sz.x,sz.y,sz.z,.001);model.scale.setScalar(modelScale);scene.add(model);
const mixer=new THREE.AnimationMixer(model),state=makeBisquitState({deadZone:5,fullSpeed:165,turnHalfLife:.15,maxTurnRate:7}),apply=bindBisquitClips(THREE,mixer,gltf.animations);window.biscuitPlayerEvent=(event,id)=>state.change(event,id);
let prevW=0,prevH=0;window.biscuitPlayerFrame=({vx,vy,dt,zoom,air,visible})=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;if(w!==prevW||h!==prevH){renderer.setSize(w,h,false);prevW=w;prevH=h}const pose=state.update(dt,{vx,vz:vy});model.rotation.y=pose.yaw;apply(pose);const pixels=Math.max(32,Math.min(96,44*zoom)),halfH=h/(2*pixels),halfW=w/(2*pixels);camera.left=-halfW;camera.right=halfW;camera.top=halfH;camera.bottom=-halfH;camera.updateProjectionMatrix();model.position.set(0,air*zoom/pixels/Math.cos(pitch),0);host.style.visibility=visible?'visible':'hidden';if(visible)renderer.render(scene,camera);};window.biscuitPlayerReady=true;
renderer.domElement.addEventListener('webglcontextlost',()=>{window.biscuitPlayerReady=false;host.style.visibility='hidden'});
}catch(e){console.warn('Biscuit prototype unavailable; using original ball',e);window.biscuitPlayerReady=false;host.style.visibility='hidden'}
