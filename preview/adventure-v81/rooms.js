// Map coordinates grow together so doors, island edges and crossings stay aligned.
// Player-sized items retain their original artwork, collision radii and forces.
(() => {
  const scale = 6;
  const point = coords => coords.map(value => value * scale);
  const props = [
    ['cloudshore-landing/starleaf-tree.webp', 92, 20],
    ['windwhisper-terraces/lavender-fern.webp', 78, 13],
    ['starlight-leap/moonstone-boulder.webp', 62, 18],
    ['celestial-refuge/luminous-moonbells.webp', 78, 0],
    ['cloudshore-landing/golden-starflowers.webp', 68, 0],
  ];

  function expand(stage) {
    for (const key of ['start', 'goal', 'checkpoint', 'sprout']) stage[key] = point(stage[key]);
    stage.checkpoints = (stage.checkpoints || []).map(point);
    if (!stage.checkpoints.length) stage.checkpoints.push(stage.checkpoint);
    for (const key of ['stars', 'walls', 'holes', 'gaps']) stage[key] = stage[key].map(point);
    for (const item of [...stage.pads, ...stage.ferries, ...stage.secrets]) {
      for (const key of Object.keys(item)) item[key] = point(item[key]);
    }
    stage.decor = stage.decor.map(([art, x, y, size, radius]) => [art, x*scale, y*scale, size, radius]);
    stage.winds = stage.winds.map(([x, y, w, h, dx, dy]) => [...point([x,y,w,h]), dx, dy]);
    stage.rooms = stage.rooms.map(room => room.map(point));
    // Original map coordinates round each cell independently. Carry their seam
    // tolerance into world space so rounding cannot split an open doorway.
    stage.floorCells = stage.rooms.flat().map(([x,y,w,h]) => [x-3,y-3,w+6,h+6]);
    stage.width *= scale;
    stage.height = (stage.height || 640) * scale;
    stage.expanded = true;
    stage.ambient = [];
  }

  function furnish(stage, index) {
    const reserved = [stage.start, stage.goal, stage.sprout, ...stage.stars, ...stage.checkpoints,
      ...stage.holes, ...stage.decor.map(item => item.slice(1,3)),
      ...[...stage.pads, ...stage.ferries, ...stage.secrets].flatMap(Object.values)];
    const blocked = [...stage.walls, ...stage.gaps];
    let seed = 811 + index;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    // Reserve the entire activity footprint, including approaches and exits.
    function spot(rect, rx, ry) {
      const [x,y,w,h] = rect;
      if (w < 2*(rx+44) || h < 2*(ry+44)) return;
      for (let attempt=0; attempt<40; attempt++) {
        const a = x+rx+44+random()*(w-2*(rx+44));
        const b = y+ry+44+random()*(h-2*(ry+44));
        if (blocked.some(([l,t,d,e]) => a+rx>l && a-rx<l+d && b+ry>t && b-ry<t+e)) continue;
        if (reserved.some(([px,py]) => Math.abs(px-a)<rx+55 && Math.abs(py-b)<ry+55)) continue;
        blocked.push([a-rx,b-ry,2*rx,2*ry]);
        return [a,b];
      }
    }
    stage.rooms.forEach((room, i) => {
      const largest = room.reduce((a,b) => a[2]*a[3] >= b[2]*b[3] ? a : b);
      const kind = (i+index)%4;
      const center = spot(largest, 170, 105);
      if (center) {
        const [x,y] = center;
        if (kind < 2) {
          stage.gaps.push([x-52,y-72,104,144]);
          if (kind === 0) {
            stage.pads.push({at:[x-90,y],land:[x+142,y]}, {at:[x+90,y],land:[x-142,y]});
          } else {
            stage.ferries.push({south:[x-90,y],north:[x+90,y],landSouth:[x-142,y],landNorth:[x+142,y]});
          }
        } else if (kind === 2) {
          stage.winds.push([x-150,y-70,300,140,index%2 ? 110 : -110,0]);
        } else {
          stage.holes.push([x-58,y-30],[x+65,y+36]);
        }
      }
      for (const rect of room) {
        const count = Math.ceil(rect[2]*rect[3]/105000);
        for (let j=0; j<count; j++) {
          const p = spot(rect, 34, 34);
          if (!p) continue;
          const [art,size,radius] = props[(i+j+index)%props.length];
          stage.decor.push([art,...p,size,radius]);
        }
      }
      const route = spot(largest, 52, 25);
      if (route) stage.ambient.push([['mouse','bug','bird','sprout'][i%4],route[0]-40,route[1],route[0]+40,route[1],i]);
    });
  }

  window.ISLAND_STAGES_V56.forEach((stage, index) => {
    if (index === 1) return; // Moonbell Nooks is the approved size and camera benchmark.
    expand(stage);
    furnish(stage, index);
  });
})();
