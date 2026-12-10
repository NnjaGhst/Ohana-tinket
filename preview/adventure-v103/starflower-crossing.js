(() => {
  const stage = window.ISLAND_STAGES_V56[2];
  if (stage?.name !== 'Starflower Crossing' || !stage.expanded) {
    throw new Error('Starflower Crossing requires its expanded V102 map');
  }

  // Keep the sixfold map, openings, objectives and original three props.
  // Replace the generated furnishing only for this stage.
  stage.decor = stage.decor.slice(0, 3);
  stage.ambient = [];
  stage.holes = [];
  stage.gaps = [
    [870, 1143, 54, 501],  // Start ledge: a short crossing with a clear landing.
    [2176, 425, 1545, 126], // North terrace: the paired pads reach both banks.
    [1128, 2220, 1050, 120], // Lower flower beds: the ferry serves both stars.
  ];
  stage.pads = [
    {at: [3040, 620], land: [3040, 350]},
    {at: [3040, 382], land: [3040, 664]},
  ];
  stage.ferries = [
    {south: [1900, 2184], north: [1900, 2376], landSouth: [1900, 2142], landNorth: [1900, 2418]},
  ];
  stage.winds = [
    // The drift crosses the ferry approach, then drops off at the dock.
    [1680, 2010, 486, 142, -108, 0],
  ];

  const flowers = 'cloudshore-landing/golden-starflowers.webp';
  const moonbells = 'celestial-refuge/luminous-moonbells.webp';
  stage.decor.push(
    [moonbells, 838, 1330, 66, 0],
    [moonbells, 954, 1330, 66, 0],
    // The northwest nook is a quiet search around the original reactive flowers.
    [flowers, 964, 799, 92, 0],
    [flowers, 1296, 445, 83, 0],
    [moonbells, 2980, 620, 68, 0],
    [moonbells, 3100, 620, 68, 0],
    // The east room opens onto the checkpoint, with flowers marking the descent.
    [flowers, 3400, 1870, 80, 0],
    [moonbells, 3650, 1705, 72, 0],
    // The lower loop keeps both original entrances to the quiet rescue room.
    [flowers, 3016, 3050, 82, 0],
    [moonbells, 4250, 3190, 64, 0],
    [flowers, 4520, 3310, 88, 0],
    [moonbells, 4780, 1970, 74, 0],
  );
})();
