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

  function furnishStarleafBend(stage) {
    // Mark the first doorway with a ditch, then give each larger crossing its own role.
    stage.gaps = [
      [1120,1260,54,278],
      [2105,1772,146,284],
      [2098,3316,160,282],
    ];
    stage.pads = [
      {at:[2060,1914], land:[2300,1914]},
      {at:[2295,1984], land:[2015,1984]},
    ];
    stage.ferries = [
      {south:[2057,3460], north:[2299,3460], landSouth:[2014,3460], landNorth:[2342,3460]},
    ];
    stage.holes.push([508,1924], [1806,1935], [2940,2402], [3203,3486]);
    stage.winds.push([2630,790,268,187,78,0]);
    stage.decor.push(
      [props[0][0],290,1315,112,21],
      [props[4][0],395,1430,56,0],
      [props[1][0],692,1460,80,10],
      [props[3][0],1064,1342,58,0],
      [props[3][0],1225,1342,58,0],
      [props[2][0],1782,1402,70,20],
      [props[0][0],1275,388,140,23],
      [props[1][0],894,435,81,12],
      [props[2][0],1945,977,60,15],
      [props[0][0],2888,458,132,22],
      [props[4][0],3440,1310,65,0],
      [props[1][0],1998,2040,74,13],
      [props[1][0],2334,1975,76,13],
      [props[2][0],2880,2418,66,21],
      [props[3][0],2505,2292,55,0],
      [props[0][0],1020,2465,138,21],
      [props[0][0],1495,3427,131,21],
      [props[1][0],1990,3415,69,11],
      [props[1][0],2378,3540,76,11],
      [props[0][0],3195,3576,145,22],
      [props[3][0],3400,3434,75,0],
      [props[2][0],3606,2208,69,20],
    );
    stage.ambient.push(
      ['mouse',270,1396,340,1396,0],
      ['bird',1920,670,2000,670,1],
      ['bug',3138,3420,3250,3420,2],
    );
  }

  window.ISLAND_STAGES_V56.forEach((stage, index) => {
    if (index === 1) return; // Moonbell Nooks remains the room-size benchmark.
    expand(stage);
    if (index === 0) furnishStarleafBend(stage);
    else furnish(stage, index);
  });
})();
