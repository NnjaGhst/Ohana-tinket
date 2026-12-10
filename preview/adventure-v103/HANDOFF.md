# Starflower Crossing · V103

Base: V102 at `a5cb125`. Stage 3 only. The original Stage 3 illustration and the sixfold room geometry are the design references, with Moonbell Nooks as the size benchmark. Resume here for any Stage 3 follow-up.

- `starflower-crossing.js` replaces Stage 3's generated obstacles with deliberate crossings and room landmarks using existing mechanics and artwork. Room connections, walls and objectives match V102.
- `index.html` loads the Stage 3 override and continues to use V102's interface and art.
- `adventure.js` is the V102 engine (from V99), with only the preview storage key and backup cookie name changed.

Verified in Chromium at 390 × 844 and 844 × 390. Browser automation drove the game physics from the start to the finish, tapped the jump button, rode the ferry both ways, collected all 11 stars, rescued the Sprout, and cleared the stage after a checkpoint reload that restored position and collected stars. A data comparison confirmed the other 14 stage objects match V102. A physical iPhone test is pending.
