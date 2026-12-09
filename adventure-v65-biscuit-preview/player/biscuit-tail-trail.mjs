/** Tail-following spiral and detached world-space wake. Pass the game's existing THREE namespace. */
export function createBiscuitTailTrail({
  THREE, scene, model, renderer, capacity = 146, scale = 1, opacity = 0.88,
  rates = {}, orbitCount = 28, random = Math.random,
} = {}) {
  const emitter = model?.getObjectByName('BiscuitTailEmitter');
  if (!THREE || !scene || !emitter) {
    throw new Error('Biscuit tail trail needs THREE, a scene, and a model with BiscuitTailEmitter.');
  }
  if (!(Number.isInteger(capacity) && capacity > 0 && Number.isFinite(scale) && scale > 0
    && Number.isInteger(orbitCount) && orbitCount >= 0)) {
    throw new Error('Trail capacity and scale must be positive, and orbitCount a non-negative integer.');
  }
  // [dust / second, stars / second]. The low Idle rate keeps a soft wake even while stopped.
  const emission = { idle: [15, 3], walk: [29, 7], run: [48, 12], jump: [67, 18],
    bounce: [76, 20], ...rates };
  const fullCapacity = capacity + orbitCount;
  const makeAttribute = (size) => new THREE.BufferAttribute(
    new Float32Array(fullCapacity * size), size,
  ).setUsage(THREE.DynamicDrawUsage);
  const position = makeAttribute(3);
  const look = makeAttribute(4); // diameter, opacity, angle, isStar
  const tone = makeAttribute(3); // linear RGB
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', position);
  geometry.setAttribute('particleLook', look);
  geometry.setAttribute('particleTone', tone);
  geometry.setDrawRange(0, 0);
  const viewport = new THREE.Vector2();
  const outputColor = THREE.ShaderChunk?.colorspace_fragment ? '#include <colorspace_fragment>'
    : THREE.ShaderChunk?.encodings_fragment ? '#include <encodings_fragment>' : '';
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true,
    uniforms: { uHeight: { value: 512 }, uMaxPoint: { value: 40 } },
    vertexShader: `
      attribute vec4 particleLook;
      attribute vec3 particleTone;
      uniform float uHeight;
      uniform float uMaxPoint;
      varying vec3 vTone;
      varying vec3 vLook;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float perspective = abs(projectionMatrix[3][3]) < 0.5 ? max(0.08,-mv.z) : 1.0;
        gl_PointSize = clamp(particleLook.x * 0.5 * uHeight * projectionMatrix[1][1]
                             / perspective, 1.0, uMaxPoint);
        vLook = particleLook.yzw;
        vTone = particleTone;
      }
    `,
    fragmentShader: `
      varying vec3 vTone;
      varying vec3 vLook;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float r = length(p);
        float coverage;
        if (vLook.z > 0.5) {
          // Fold into a single half tooth and intersect that ray with the true outer/inner edge.
          float halfTooth = 0.62831853;
          float a = abs(mod(atan(p.y, p.x + 0.000001) + vLook.y + halfTooth,
                            2.0 * halfTooth) - halfTooth);
          float inner = 0.202;
          float outer = 0.438;
          float edge = (outer * inner * sin(halfTooth)) /
                       (inner * sin(halfTooth - a) + outer * sin(a));
          coverage = (1.0 - smoothstep(edge - 0.021, edge + 0.014, r));
          coverage = max(coverage, 0.12 * (1.0 - smoothstep(0.10, 0.49, r)));
        } else {
          // A bright pinpoint, with soft edges instead of opaque circular dots.
          coverage = 0.70 * exp(-20.0 * r * r) * (1.0 - smoothstep(0.28, 0.5, r))
                     + 0.30 * (1.0 - smoothstep(0.02, 0.26, r));
        }
        float alpha = coverage * vLook.x;
        if (alpha < 0.007) discard;
        gl_FragColor = vec4(vTone, alpha);
        #include <tonemapping_fragment>
        ${outputColor}
      }
    `,
  });
  const points = new THREE.Points(geometry, mat);
  points.name = 'Biscuit • stardust trail';
  points.frustumCulled = false;
  points.visible = false;
  scene.add(points);

  const particles = Array.from({ length: capacity }, () => ({
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: Infinity, life: 0,
    size: 0, angle: 0, spin: 0, seed: 0, star: false, cool: false,
  }));
  const here = new THREE.Vector3();
  const prev = new THREE.Vector3();
  const local = new THREE.Vector3();
  const inv = new THREE.Matrix4();
  const chain=[1, 2, 3, 4, 5]
    .map(i=>model.getObjectByName('RigTail'+i)).filter(Boolean);
  chain.push(emitter);
  const knots=Array.from({length:Math.max(3,chain.length)},()=>new THREE.Vector3());
  const lengths=new Float32Array(knots.length);
  const center=new THREE.Vector3();
  const nextCenter=new THREE.Vector3();
  const axis = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const xReference = new THREE.Vector3(1, 0, 0);
  const frontReference = new THREE.Vector3(0, 0, 1);
  let orbitClock = 0;
  let orbitEnergy = 0.83;
  const warm = new THREE.Color(0xffdd85);
  const cool = new THREE.Color(0xbdd7ff);
  const bright = new THREE.Color(0xfff0b5);
  let cursor = 0;
  let dustCredit = 0;
  let starCredit = 0;
  let initialized = false;
  let wasEmitting = false;
  let disposed = false;

  function emit(star, k, activity) {
    // At full capacity replace the oldest slot, without reallocating GPU buffers.
    const p = particles[cursor];
    cursor = (cursor + 1) % capacity;
    const spread = star ? 0.058 : 0.090;
    p.x = prev.x + (here.x - prev.x) * k + (random() - 0.5) * spread * scale;
    p.y = prev.y + (here.y - prev.y) * k + (random() - 0.5) * spread * scale;
    p.z = prev.z + (here.z - prev.z) * k + (random() - 0.5) * spread * scale;
    const heading = random() * Math.PI * 2;
    const drift = (0.047 + random() * (star ? 0.165 : 0.285)) * scale * activity;
    p.vx = Math.cos(heading) * drift;
    p.vz = Math.sin(heading) * drift;
    p.vy = (0.022 + (random() - 0.48) * 0.19) * scale;
    p.age = 0;
    p.life = (star ? 1.02 : 0.98) + random() * (star ? 0.78 : 0.94);
    p.size = scale * (star ? 0.066 + random() * 0.040 : 0.018 + random() * 0.025);
    p.angle = random() * Math.PI * 2;
    p.spin = (random() - 0.5) * 3.2;
    p.seed = random() * Math.PI * 2;
    p.star = star;
    p.cool = !star && random() < 0.59;
  }

  function sampleTail(t,out,total) {
    const d=Math.min(1,Math.max(0,t))*total;
    let j=0;
    while(j<knots.length-2 && d>lengths[j+1])j++;
    const u=(d-lengths[j])/Math.max(1e-7,lengths[j+1]-lengths[j]);
    const v=Math.max(0,Math.min(1,u));
    const a=knots[j], b=knots[j+1], p=knots[Math.max(j-1,0)], q=knots[Math.min(j+2,knots.length-1)];
    const f0=2*v*v*v-3*v*v+1, f1=v*v*v-2*v*v+v, f2=-2*v*v*v+3*v*v, f3=v*v*v-v*v;
    return out.set(
      f0*a.x+f1*(b.x-p.x)*.5+f2*b.x+f3*(q.x-a.x)*.5,
      f0*a.y+f1*(b.y-p.y)*.5+f2*b.y+f3*(q.y-a.y)*.5,
      f0*a.z+f1*(b.z-p.z)*.5+f2*b.z+f3*(q.z-a.z)*.5
    );
  }

  function writeOrbit(count, activity) {
    if (!orbitCount) return count;
    if (chain.length>=3) {
      for(let i=0;i<chain.length-1;i++)chain[i].getWorldPosition(knots[i]);
      knots[knots.length-1].copy(here);
    } else {
      knots[0].copy(here).addScaledVector(frontReference,0.44*scale);
      knots[1].copy(here).addScaledVector(frontReference,0.20*scale);
      knots[2].copy(here);
    }
    for(let i=1;i<knots.length;i++){
      const a=knots[i-1],b=knots[i];
      lengths[i]=lengths[i-1]+Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
    }
    const total=lengths[lengths.length-1];
    // Each spark orbits the local bend between the animated base and tip.
    for (let j = 0; j < orbitCount; j++) {
      const star = j % 5 === 0;
      const branch = j % 2;
      const seed = j * 2.39996323;
      const n = Math.floor(j * 0.5);
      const nMax = Math.max(1, Math.ceil(orbitCount * 0.5) - 1);
      const along = Math.max(0.018,Math.min(0.995,0.025+0.95*n/nMax
        +0.038*Math.sin(seed+orbitClock*1.38)));
      const theta=orbitClock*(2.12+branch*.14)+branch*Math.PI+4.0*along
        +.27*Math.sin(seed+orbitClock*.96);
      sampleTail(along,center,total);
      sampleTail(along+.027,nextCenter,total);
      if(along>.973){
        sampleTail(along-.027,nextCenter,total);
        axis.subVectors(center,nextCenter);
      }else axis.subVectors(nextCenter,center);
      if(axis.lengthSq()<1e-8)axis.copy(frontReference);
      axis.normalize();
      right.crossVectors(axis,Math.abs(axis.y)<.985?worldUp:xReference).normalize();
      up.crossVectors(right,axis).normalize();
      const rootTaper=Math.min(1,0.73+1.23*along);
      const r=scale*(0.133+0.072*Math.sin(Math.PI*along*.86))*rootTaper
        *(star?1.01:.78+.24*Math.sin(seed))*(.84+.16*activity);
      local.copy(center)
        .addScaledVector(right,r*Math.cos(theta))
        .addScaledVector(up,r*Math.sin(theta)*.67)
        .addScaledVector(axis,r*.19*Math.sin(theta+.3))
        .applyMatrix4(inv);
      const twinkle = 0.79 + 0.21 * Math.sin(seed + orbitClock * (2.8 + (j % 4) * 0.29));
      const size = scale * (star ? 0.061 + 0.021 * twinkle : 0.015 + 0.015 * twinkle);
      position.setXYZ(count, local.x, local.y, local.z);
      look.setXYZW(count, size, opacity * twinkle * (star ? 0.96 : 0.66),
        seed + orbitClock * (star ? 0.55 : 0.8), star ? 1 : 0);
      const color = star ? bright : j % 6 < 3 ? cool : warm;
      tone.setXYZ(count, color.r, color.g, color.b);
      count++;
    }
    return count;
  }

  return {
    points,
    update(dt, { mode = 'idle', worldScrollDelta } = {}) {
      if (disposed || !Number.isFinite(dt) || dt < 0) return 0;
      // Keep tab resumes from spawning long particle streaks.
      const elapsed = dt;
      const frame = Math.min(dt, 0.10);
      if (renderer?.getDrawingBufferSize) {
        renderer.getDrawingBufferSize(viewport);
        if (viewport.y > 0) mat.uniforms.uHeight.value = viewport.y;
      }
      emitter.getWorldPosition(here);
      if (!initialized || elapsed > 0.35) {
        prev.copy(here);
        initialized = true;
      } else if (worldScrollDelta) {
        prev.add(worldScrollDelta);
      }

      for (const p of particles) {
        if (p.age >= p.life) continue;
        p.age += elapsed;
        if (p.age >= p.life) continue;
        p.x += p.vx * frame + (worldScrollDelta?.x ?? 0);
        p.y += p.vy * frame + (worldScrollDelta?.y ?? 0);
        p.z += p.vz * frame + (worldScrollDelta?.z ?? 0);
      }

      mode = typeof mode === 'string' ? mode.toLowerCase() : 'idle';
      if (mode === 'jumpinplace') mode = 'jump';
      const rate = emission[mode] ?? emission.idle;
      const activity = mode === 'bounce' ? 1.78 : mode === 'jump' ? 1.65
        : mode === 'run' ? 1.37 : mode === 'walk' ? 1.12 : 0.83;
      orbitClock += frame;
      orbitEnergy += (activity - orbitEnergy) * (1 - Math.exp(-7 * frame));
      const dustRate = Math.max(0, Math.min(256, Number(rate?.[0]) || 0));
      const starRate = Math.max(0, Math.min(128, Number(rate?.[1]) || 0));
      if ((dustRate || starRate) && frame > 0) {
        if (!wasEmitting) {
          // One immediate spark to visibly connect a newly active trail to the tip.
          if (dustRate) emit(false, 1, activity);
          if (starRate) starCredit = 0.45;
        }
        wasEmitting = true;
        dustCredit += dustRate * frame;
        starCredit += starRate * frame;
        const dustCount = Math.floor(dustCredit);
        const starCount = Math.floor(starCredit);
        for (let i = 0; i < dustCount; i++) emit(false, (i + 1) / dustCount, activity);
        for (let i = 0; i < starCount; i++) emit(true, (i + 1) / starCount, activity);
        dustCredit -= dustCount;
        starCredit -= starCount;
      } else if (!(dustRate || starRate)) {
        wasEmitting = false;
        dustCredit = starCredit = 0;
      }
      prev.copy(here);

      // Store coordinates relative to the render parent, not the emitter. This also handles a
      // transformed scene root correctly while old stars stay where they were shed.
      points.updateWorldMatrix(true, false);
      inv.copy(points.matrixWorld).invert();
      let count = 0;
      for (const p of particles) {
        if (p.age >= p.life) continue;
        const u = p.age / p.life;
        const fade = (1 - u) ** (p.star ? 1.65 : 1.95);
        const twinkle = 0.80 + 0.20 * Math.sin(p.seed + p.age * (p.star ? 8.5 : 5));
        const color = p.star ? bright : p.cool ? cool : warm;
        local.set(p.x, p.y, p.z).applyMatrix4(inv);
        position.setXYZ(count, local.x, local.y, local.z);
        look.setXYZW(count, p.size * (1 + u * (p.star ? 0.10 : 0.42)),
          opacity * (p.star ? 1 : 0.77) * fade * twinkle,
          p.angle + p.age * p.spin, p.star ? 1 : 0);
        tone.setXYZ(count, color.r, color.g, color.b);
        count++;
      }
      count = writeOrbit(count, orbitEnergy);
      geometry.setDrawRange(0, count);
      points.visible = count > 0;
      if (count) position.needsUpdate = look.needsUpdate = tone.needsUpdate = true;
      return count;
    },
    reset() {
      if (disposed) return;
      for (const p of particles) p.age = Infinity;
      cursor = 0;
      orbitClock = 0;
      orbitEnergy = 0.83;
      dustCredit = starCredit = 0;
      initialized = wasEmitting = false;
      geometry.setDrawRange(0, 0);
      points.visible = false;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(points);
      geometry.dispose();
      mat.dispose();
    },
  };
}
