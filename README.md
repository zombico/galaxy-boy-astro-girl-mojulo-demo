# Galaxy Boy & Astro Girl

![Astro Girl leading Galaxy Boy above the planet](assets/ui/orbit.webp)

A side-scrolling run and gun made with mojulo: pick Galaxy Boy or Astro Girl, Regular or Fully Powered, and play the Demo Level.

Play: https://zombico.github.io/galaxy-boy-astro-girl-mojulo-demo/

Controls: A / D run · Space jump · S drop through a catwalk · F dash · J fire or cut (hold: charge) · Enter menu.

## Upper routes

Jump through a cyan platform in the antenna yard and land on it from above. In the neon market, use the upper platforms to cross a gap in smaller jumps.

On the sky bridge, keep moving across the four amber panels. Each shakes, drops after 0.82 seconds and resets four seconds after contact. The roof below catches you. At the last cyan edge, Regular Galaxy Boy can dash into a jump. Astro Girl can jump first and dash in the air.

## Rebuild the menus

From this directory, run `node build-ui.mjs ../mojulo` with the [Mojulo UI branch](https://github.com/zombico/mojulo/tree/1212-astra-recos-mana-ui) checked out alongside the demo. The script reads the existing play configuration from `index.html`, applies `recipe/ui.json` and the styles in `assets/ui/`, and checks the level and selection contracts before overwriting the shell. Keep the existing HTML as the build input.

The illustrations ship with the game. Playing and rebuilding require no image generation.

## Rebuild the opening encounters

Run `node build-gameplay.mjs ../mojulo --simulate` from this checkout with the same Mojulo branch and its control dependencies installed. The script rebuilds the opening enemy cast from the Galaxy Boy starter, checks the baked platform and crate geometry, and installs the robot parts, upper routes and matching movement code. It uses the existing level HTML as a template. The build also regenerates Bulwark and Drake from Mojulo’s workbot cards, including the hashed figure files and loading sizes. Changes to the baked floor layout, boss roster or other figure assets require a full level export.

Use `node build-gameplay.mjs ../mojulo --check` to check for drift without writing. Add `--simulate` to play all four pilot and mode combinations with Mojulo's side-map bot. The check requires a Drake defeat with lives left and a clear first charge. Separate movement checks visit each of the three upper routes with all four configurations without enemies. The bot exercises the common traversal route and basic attacks. It does not optimize the full-power abilities.

## Outdoor artwork

The antenna yard and sky bridge use the starter's `relay` and `sunrise` panoramas. The demo adds two painted skies under `levels/sky/`. Keep that directory beside the level HTML when hosting. If either image fails to load, the renderer retains its procedural sky. The moving suspension cables, steel panels and falling bridge sections render independently of the images. No generation service runs in the game.

## Combat room

Serve this directory over HTTP and open [combat-room.html](combat-room.html). The room runs the level in capture mode with a fixed camera in the antenna yard. Choose a pilot, suit and action. Use **Original ink** and **Rim light** to compare the same move. Pause and step by one simulation frame, or replay at full, half or quarter speed. Replay reloads the level to reset the rig, particles and target.

The room uses scripted inputs. Its stationary patrol bot has 60 HP for the three-cut string and 30 HP for ranged shots. Dash demonstrations remove the target. These changes only apply inside the room. Normal runs use the original enemies and the new pilot rim lighting.

Choose the full suit to see Galaxy Shot and Galaxy Crush for Galaxy Boy, or Crescent Wave, Lightning Step, Moondragon and Astral Severance for Astro Girl. For either ultimate, pause around frame 51 and step forward to see the hit. Only the ultimate replay fills the meter in advance. The Moondragon replay hides the overhead deck so you can see the entire ascent. [combat-takes.mjs](combat-takes.mjs) sets the inputs and framing for each replay.
