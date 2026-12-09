BISQUIT · 360° WALK PROTOTYPE · STARDUST ADVENTURE

Ninja’s idea is for Bisquit to replace the ball in Stardust Adventure, not
Classic Labyrinth. This is a separate art and motion prototype. No game
or repo change was made. It includes a real 3D turnable character rather
than an illustration that rotates flat or switches between 8 angles.

Bisquit_360_Walker.glb: self-contained glTF 2.0 model.
  • Two looping clips: Walk and Idle. Model forward is local +Z; up is +Y.
  • Root sits at ground level, centred between all four paws.
  • Geometry poses for the four paws, head, body and see-through star tail.
  • Orthographic preview camera was pitched down at roughly 43°.

Put Bisquit’s ground root at the existing ball’s world coordinates. Map
the board’s x and y to model world x and z. Keep collisions, tilt, camera,
puzzle mechanics and stage progression unchanged for this trial. Render
the model in a transparent WebGL pass with the same board projection
and zoom so it does not float or slide when the camera moves. Keep the
existing 2D board. A production render should participate in the board's
fog and occlusion.

steering.mjs is engine-independent. Feed it actual world velocity and
elapsed seconds each display frame. Assign yaw to model.rotation.y.
Play the Walk/Idle clips continuously; use walkPhase/idlePhase times
each clip’s duration, and crossfade with walkWeight/idleWeight. If using
Three.js, advance on one clock only: set action.time from these phases
and update the mixer with delta 0. Never restart Walk to change heading.
Turn through the shortest arc (even across ±180°); hold facing under
the dead zone. Tune deadZone and fullSpeed in game velocity units.
Phone target: test 90° corners, quick direction reversal, stop/start,
and a full turn at the normal board zoom. Use one viewer/renderer per
scene; dispose it on teardown, not on direction changes.

This is the walk/stand motion test, not a finished replacement for the
approved mascot art. No run, leap, playable fall or player celebration
clips yet. Keep the existing mascot reactions and Classic Labyrinth.
Preview branch only when Ninja is ready to try it in the game.
