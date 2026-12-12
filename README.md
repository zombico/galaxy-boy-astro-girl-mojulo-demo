# Galaxy Boy & Astro Girl

![Galaxy Boy and Astro Girl flying above the planet](assets/ui/orbit.webp)

A side-scrolling run and gun made with mojulo: pick Galaxy Boy or Astro Girl, Regular or Fully Powered, and play the Demo Level.

Play: https://zombico.github.io/galaxy-boy-astro-girl-mojulo-demo/

Controls: A / D run · Space jump · F dash · J fire or cut (hold: charge) · Enter menu.

## Rebuild the menus

From this directory, run `node build-ui.mjs ../mojulo` with the [Mojulo UI branch](https://github.com/zombico/mojulo/tree/1212-astra-recos-mana-ui) checked out alongside the demo. The script reads the existing play configuration from `index.html`, applies `recipe/ui.json` and the styles in `assets/ui/`, and checks the level and selection contracts before overwriting the shell. Keep the existing HTML as the build input.

The illustrations ship with the game. Playing and rebuilding require no image generation.
