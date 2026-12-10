(() => {
  'use strict';
  const s = window.ISLAND_STAGES_V56?.[2];
  if (!s?.expanded || s.name !== 'Starflower Crossing') return;
  const T='cloudshore-landing/starleaf-tree.webp';
  const F='cloudshore-landing/golden-starflowers.webp';
  const M='celestial-refuge/luminous-moonbells.webp';
  const L='windwhisper-terraces/lavender-fern.webp';
  const S='sky-sprout-garden/glass-petal-succulent.webp';
  const A='stardust-rock:Amethyst_Geode', H='stardust-rock:Starfall_Outcrop';
  const B='stardust-rock:Mossveil_Boulder', P='stardust-rock:Moonwash_Pebble';
  // Room-specific planting palettes. Set pieces are fixed, not random.
  // Non-solid foliage softens walls and silhouettes without adding invisible barriers.
  const beds={
    grove:[[T,0,0,132],[L,-52,49,82],[M,32,55,72],[F,-29,95,58],[L,63,24,66]],
    meadow:[[M,0,0,81],[F,-46,38,64],[F,36,-38,75],[L,51,35,65],[F,-4,69,55]],
    sheltered:[[T,0,0,141],[M,-48,42,76],[S,43,38,78],[M,14,80,61],[L,-44,93,57]],
    terrace:[[A,0,0,80],[M,-39,-12,69],[F,49,16,75],[L,-34,53,60]],
    bank:[[S,0,0,83],[L,-46,17,80],[M,41,22,70],[F,10,57,65]],
    outcrop:[[H,0,0,94],[L,-50,20,78],[M,40,44,74],[S,-25,59,68]],
    stepping:[[B,0,0,58],[P,-53,17,36],[F,44,7,67],[L,38,53,64]],
    trail:[[M,0,0,64],[F,-42,25,60],[M,45,35,55]],
  };
  // Each room has a distinct silhouette, with clusters along its walkable
  // edges and landmarks near turns, rather than evenly spaced filler.
  const rooms=[
    [[765,280,'sheltered'],[1110,345,'outcrop',-1],[1480,520,'grove'],[785,650,'meadow',-1],[1000,915,'grove'],[1550,755,'terrace',-1],[1860,850,'meadow'],[2020,1030,'trail',-1]],
    [[2325,280,'bank'],[2720,260,'terrace',-1],[3285,235,'bank'],[3530,620,'meadow',-1],[2310,716,'grove'],[2665,877,'bank',-1],[2936,730,'trail'],[2930,973,'outcrop',-1],[3095,1025,'meadow']],
    [[3320,776,'sheltered'],[3780,776,'terrace',-1],[4140,798,'grove'],[4510,897,'bank',-1],[2880,1378,'stepping'],[3250,1290,'meadow'],[3560,1450,'grove',-1],[4038,1420,'terrace'],[4520,1410,'grove',-1]],
    [[265,1312,'grove'],[395,1532,'meadow'],[600,1280,'stepping',-1],[740,1500,'bank',-1],[1015,1260,'sheltered',-1],[1052,1442,'trail']],
    [[1255,1410,'grove',-1],[1497,1235,'meadow'],[1715,1445,'outcrop'],[1960,1240,'trail'],[2240,1370,'sheltered',-1],[2460,1470,'bank'],[1295,1850,'sheltered'],[1445,2080,'bank',-1],[1755,1840,'grove'],[2050,1870,'meadow',-1],[1275,2480,'bank'],[1600,2510,'outcrop',-1],[1980,2510,'bank']],
    [[4900,1300,'meadow'],[5065,1510,'sheltered',-1],[4435,1820,'grove'],[4662,1950,'trail',-1],[5045,1920,'bank'],[4745,2055,'meadow',-1]],
    [[2305,1840,'grove'],[2590,2005,'terrace'],[2990,1810,'bank',-1],[3370,1850,'grove'],[3630,2000,'meadow',-1],[3960,1800,'terrace'],[4100,2020,'bank',-1],[2320,2520,'sheltered'],[2620,2480,'outcrop'],[2980,2300,'meadow',-1],[2360,2820,'stepping',-1],[2580,2990,'bank'],[2985,2950,'grove',-1],[3875,2320,'grove'],[4200,2500,'outcrop',-1],[4590,2530,'bank',-1]],
    [[3390,2840,'sheltered'],[3700,2870,'meadow'],[3990,2950,'grove',-1],[4505,2830,'terrace'],[4580,3050,'bank',-1],[2840,3375,'meadow'],[3315,3450,'terrace',-1],[3525,3240,'grove'],[3750,3380,'sheltered'],[3980,3530,'meadow',-1],[4155,3200,'meadow'],[4545,3465,'sheltered',-1]],
  ];
  const reserved=[s.start,s.goal,s.sprout,...s.stars,...s.checkpoints,...s.pads.flatMap(p=>[p.at,p.land]),
    ...s.ferries.flatMap(p=>[p.south,p.north,p.landSouth,p.landNorth])];
  const walls=[...s.walls,...s.gaps];
  const props=[...s.decor];
  const inside=(x,y,[l,t,w,h],pad=0)=>x>=l-pad&&x<=l+w+pad&&y>=t-pad&&y<=t+h+pad;
  for(const [x,y,kind,flip=1] of rooms.flat()){
    for(const [key,dx,dy,size] of beds[kind]){
      const px=x+flip*dx,py=y+dy, isStone=key.startsWith('stardust-rock:');
      const cap=isStone?size*.54:key===T?22:14;
      if(!s.floorCells.some(c=>inside(px,py,c,-12))||walls.some(r=>inside(px,py,r,cap)))continue;
      if(reserved.some(([ax,ay])=>Math.hypot(ax-px,ay-py)<(isStone?cap+56:key===T?90:36)))continue;
      if(props.some(([,ax,ay,sz])=>Math.hypot(ax-px,ay-py)<(isStone?34+sz*.18:25)))continue;
      props.push([key,px,py,size,0]);
    }
  }
  s.decor=props;
  s.ambient=[
    ['mouse',330,1470,430,1460,0],['bug',1160,415,1300,455,1],
    ['bird',2475,840,2650,810,2],['bug',3350,1360,3460,1400,3],
    ['mouse',1310,1925,1410,1880,5],['bird',4750,1820,4830,1770,6],
    ['bug',2750,2170,2880,2185,7],['mouse',3890,3350,4010,3325,8],
  ];
})();
