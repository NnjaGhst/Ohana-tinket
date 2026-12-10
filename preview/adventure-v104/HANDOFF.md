# Starflower Crossing · V104
V103 remains the gameplay baseline. V104 adds fixed, hand-planted garden scenes for Stage 3 after its deliberate crossing layout is loaded. Room silhouettes vary between groves, terraces, shore plants, and quieter rescue gardens. Most vegetation is passable for clear lanes; new 3D rock clusters use existing mesh hitboxes. Stage geometry, gaps, objectives, pads, ferry schedule, camera, star count, and checkpoint/save key are inherited unchanged. The other fourteen stages are untouched.

- `gardens.js`: Stage 3 only; eight room-specific scene lists, reused plant and stone assets, ambient creature paths, and safety clearances at objectives and crossings.
- `index.html`: Adds the garden layer; all gameplay still references the V103 engine.

Validation: 23 clear and reachable stage anchors in a collision-aware grid with jump, pad, and ferry edges; 14 other stage objects unchanged; opening jump checked by driving the actual V103 and V104 game in Chrome with phone viewport sizes. Physical iPhone Safari was not tested.
