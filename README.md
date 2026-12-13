# Galaxy Boy & Astro Girl

![Astro Girl leading Galaxy Boy above the planet](assets/ui/orbit.webp)

A side-scrolling run and gun made with mojulo: pick Galaxy Boy or Astro Girl, Regular or Fully Powered, and play the Demo Level.

Play: https://zombico.github.io/galaxy-boy-astro-girl-mojulo-demo/

Controls: A / D run · Space jump · S drop through a catwalk · F dash · J fire or cut (hold: charge) · Enter menu.

## Decks and arenas

The 15 zones use eight deck profiles. Look for exposed trusses in the antenna yard, swept ivory panels on the sky bridge, twin fans behind Bulwark and a rotating reactor behind Drake. The decks follow the existing platforms. The outdoor views retain procedural skies when the optional artwork is unavailable.

Watch the deck during a charge, a shot or a blade strike. The top plates carry a moving highlight and the supports pick up softer colour. The two ultimates peak on the existing hit event.

## Upper routes

Jump through a cyan platform in the antenna yard and land on it from above. In the neon market, use the upper platforms to cross a gap in smaller jumps.

On the sky bridge, keep moving across the four amber panels. Each shakes, drops after 0.82 seconds and resets four seconds after contact. The roof below catches you. At the last cyan edge, Regular Galaxy Boy can dash into a jump. Astro Girl can jump first and dash in the air.

## Rebuild the menus

From this directory, run `node build-ui.mjs ../mojulo` with the [Mojulo UI branch](https://github.com/zombico/mojulo/tree/1212-astra-recos-mana-ui) checked out alongside the demo. The script reads the existing play configuration from `index.html`, applies `recipe/ui.json` and the styles in `assets/ui/`, and checks the level and selection contracts before overwriting the shell. Keep the existing HTML as the build input.

The illustrations ship with the game. Playing and rebuilding require no image generation.

## Rebuild the opening encounters

Run `node build-gameplay.mjs ../mojulo --simulate` from this checkout with the same Mojulo branch and its control dependencies installed. The script rebuilds the opening enemy cast from the Galaxy Boy starter, checks the baked platform and crate geometry, and installs the robot parts, upper routes and matching movement code. It uses the existing level HTML as a template. The build rebakes the pilots’ helmets, necks, torsos, shoulders, waists, hips, thighs and knee folds against their original joints and preserves their existing animation clips. It also regenerates Bulwark and Drake from Mojulo’s workbot cards, including the hashed figure files and loading sizes. Changes to the baked floor layout, boss roster or other figure assets require a full level export.

Use `node build-gameplay.mjs ../mojulo --check` to check for drift without writing. Add `--simulate` to play all four pilot and mode combinations with Mojulo's side-map bot. The check requires a Drake defeat with lives left and a clear first charge. Separate movement checks visit each of the three upper routes with all four configurations without enemies. The bot exercises the common traversal route and basic attacks. It does not optimize the full-power abilities.

## Outdoor artwork

The antenna yard and sky bridge use the starter's `relay` and `sunrise` panoramas. The demo adds two painted skies under `levels/sky/`. Keep that directory beside the level HTML when hosting. If either image fails to load, the renderer retains its procedural sky. The moving suspension cables, steel panels and falling bridge sections render independently of the images. No generation service runs in the game.

## Combat room

Serve this directory over HTTP and open [combat-room.html](combat-room.html). The room runs the level in capture mode with a fixed camera in the antenna yard. Choose a pilot, suit and action. Use **Original ink** and **Rim light** to compare the same move. Pause and step by one simulation frame, or replay at full, half or quarter speed. Replay reloads the level to reset the rig, particles and target.

The room uses scripted inputs. Its stationary patrol bot has 60 HP for the three-cut string and 30 HP for ranged shots. Dash demonstrations remove the target. These changes only apply inside the room. Normal runs use the original enemies and the new pilot rim lighting.

Choose the full suit to see Galaxy Shot and Galaxy Crush for Galaxy Boy, or Crescent Wave, Lightning Step, Moondragon and Astral Severance for Astro Girl. For either ultimate, pause around frame 51 and step forward to see the hit. Only the ultimate replay fills the meter in advance. The Moondragon replay hides the overhead deck so you can see the entire ascent. [combat-takes.mjs](combat-takes.mjs) sets the inputs and framing for each replay.

Choose **Astro Girl → Metal contact** in either suit to scrape the raised deck without a target. Step through frames 14–24 to see the blade meet the edge. In **Three cuts**, compare the patrol bot after the first and second hits around frames 22 and 40. The damaged plates keep their glowing seams as the robot moves.

Choose **Helmet study** to inspect the open necklines, helmets and shoulder joints of both suits. Drag **View angle** from the side to the front, including while paused.

Choose **Movement study** in the combat room for a four-second replay of idle, acceleration, braking, turns, a running jump, landing and dash. Pick either pilot and suit. Pause and step to compare the same input frame. The camera tracks the pilot during this replay.

In **Movement study**, watch Astro Girl's ponytails through the reversal, landing and dash. The ties stay attached to the helmet while the lengths follow with a delay. Both suits use the same motion layer.

Choose **First charge** to see Galaxy Boy brace his cannon and absorb the shot. In **Three cuts**, Astro Girl reverses her shoulders on the second strike and leans farther into the third. **Wall kick** follows either pilot through a short jump, slide and push-off. Try stopping at the lip of a platform in the game to see the balance pose.

Select Astro Girl and **Metal contact** to review the wrist and shoulder response, local reflected light and camera impulse. In gameplay, contact sounds share the game's audio level and mute control. Reduced motion removes the impulse and softens the flash.

In **Metal contact**, watch the striped fabric marker and grit near Astro Girl’s feet. The deck responds to scrapes, hard landings and blasts. Scenery is decorative and leaves the platform boundaries unchanged.

## Offline game and saber preview

With the matching Mojulo checkout alongside this repository, run `node build-gameplay.mjs ../mojulo`, then `node build-ui.mjs ../mojulo`, then `node build-offline.mjs`. Open the generated Galaxy-Boy-Astro-Girl.html in a modern WebGL 2 browser with gzip DecompressionStream support. The offline build embeds the level, both skies, figures, menus and music. Keyboard controls remain available if the browser blocks gamepad input.

The gameplay rebuild also refreshes the arc, blade trail, charged wave and directional contact marks from Mojulo. In the hosted combat room, choose Astro Girl and Three cuts. Replay in Regular and Fully Powered with the same camera. The charged Crescent Wave is available in Fully Powered.

## Relay City playtest — the Antenna Yard

The first optional high route has a rail carriage and an electrical strip.
Board when the carriage is coming towards you. Ride to the right stop and
jump to the clear edge of the far deck. Amber means the gap is charging.
Jump the discharge or wait until it cools. Press S to return to the roof.

Run `node build-offline.mjs ../Antenna-Yard.html --yard` for a playtest
entrance on the first catwalk after pilot selection. Omit --yard for the
normal starting roof. Both use the same level. The simulation samples 22
arrival times per pilot configuration, with enemies removed for traversal.

The opening side map lives in Mojulo's control/lib/graph/gameworld/side-map/opening.js.
For another world, place a gantry above a continuous floor. Give a horizontal
shuttle a travel distance in metres, seconds per leg and dwell per stop.
On a fixed deck use pulse with a local offset and width in metres and
rest, warning, active and cool durations in seconds. Keep at least one metre
clear at each end. The rail path reserves its entire width.

The eight rows in recipe/campaign.json are design slots. Only the opening
has game content. Run `node check-campaign.mjs ../mojulo` to exercise
selection and unlock rules independently of the current demo menu.

## Game bible

Start with [the design decisions](GAME-BIBLE.md) and [the campaign roster](recipe/campaign.json).
Run `node build-bible.mjs ../mojulo ../Relay-City-Bible.html` on Node 22.15+ with the gameplay checkout used above.
If that checkout predates Game Bible Studio, fetch its pinned book modules once with
`git -C ../mojulo fetch origin b8276ebededa9119db75788214482eb305a70e1e`.
The builder reads those four files in memory, keeping the active gameplay checkout intact.
The PNG sheets under docs/bible are concepts. The JPGs show the rendered model and game.

### Inspect the Line Runner

Run `node inspect-carriage.mjs ../mojulo ../Line-Runner.html` from this directory.
The offline viewer uses the level's embedded Three.js modules and the same
carriage builder as the game. Drag to orbit, zoom to inspect the bogies and
toggle the rail or wireframe. Use Land to load the springs, enable Sound for the stops and choose quarter speed to inspect the wheels. The yard playtest
uses the live shuttle clock and reverses the arrows at each dock.
Run `node check-carriage.mjs ../mojulo` to check the animated mesh, wheel travel and docking cues against the embedded renderer.

Run `python check-pilot.py` from this directory with Python Playwright and Chromium installed. Set `CHROMIUM` for a custom browser path or `CAPTURE` for an existing screenshot directory. The check uses a simulated standard gamepad and the real relay in the combat room. It covers both pilots in both forms, followed by an injected lethal hit to verify life loss and respawn.

For the optional AY-02F Renewal Cell study, run `node check-renewal.mjs` and `node build-offline.mjs Renewal-Cell.html --renewal`. This starts Antenna Yard one segment short. Take the lower roof past the gunner to the mint cross below the far end of the relay. The default game and ordinary yard export keep their original spawn health and item layout.

### Ground current review

Run `node build-offline.mjs Yard.html --renewal` to try the Antenna Yard warning with the optional Renewal Cell. Run `node build-offline.mjs Drake.html --drake` separately to enter the summit after pilot selection. The boss study alternates fire volleys and floor attacks. Ordinary exports retain the standard boss. Use `node check-relay.mjs ../mojulo` to exercise the four pilot configurations against the isolated floor attack.

For the section 04 Bulwark study, use `node build-offline.mjs Bulwark.html --bulwark` on its own. After pilot selection the game starts inside the foundry. Dodge the overhead rock and watch the shutters above the treads. Cyan gives you one enhanced hit. Back away when the strip turns amber. Run `node check-bulwark.mjs ../mojulo` for the isolated timing checks. The standard campaign keeps the original encounter.
