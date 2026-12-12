// Refresh the encounter layer of this baked level. Keep the existing geometry,
// rig assets, player rules, audio, camera and shell. Run from the demo root.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const control = resolve(process.argv.slice(2).find(a => !a.startsWith('--')) || '../mojulo', 'control');
const load = file => import(pathToFileURL(resolve(control, file)));
const { registerMojuloLoader } = await load('scripts/register-loader.mjs');
await registerMojuloLoader();
const graph = file => load('lib/graph/' + file + '.js');
const { platformerGame } = await graph('gameworld/platformer-game');
const { readGameworld } = await graph('gameworld/world');
const { gameStages, stageLevelOrder } = await graph('gameworld/levels');
const { hostileCast } = await graph('gameworld/foes');
const { composeExtras } = await graph('gameworld/stage-figures');
const { sideMapBossCast } = await graph('gameworld/side-map/boss-cast');
const { sideMapOf } = await graph('gameworld/side-map/scene');
const { botTrimScript } = await graph('scene/channels/controllable/bot-trim');

const file = 'levels/gba-level-first-0.html';
const original = readFileSync(file, 'utf8');
const prefix = 'const __world = __CW.createWorld({ entities: ';
const start = original.indexOf(prefix) + prefix.length;
const end = original.indexOf(', camera: ', start);
assert.ok(start >= prefix.length && end > start);
const entities = JSON.parse(original.slice(start, end));
const pilots = entities.filter(e => e.pilotable);
assert.deepEqual(pilots.map(e => e.id), ['hero', 'costar', 'hero-full', 'costar-full']);

const game = readGameworld({ id: 'gba', name: 'Galaxy Boy & Astro Girl', ...platformerGame({ pole: 'galaxy-boy' }).words });
const [stage] = gameStages(game);
const refs = Object.fromEntries(Object.keys(game.foes).map(k => [k, 'gba-foes-' + k]));
const extra = composeExtras(
  ends => hostileCast(game, stage.level, ends, { refs, hero: true }),
  ends => sideMapBossCast(game, ends, { refs: { drake: 'gba-foe-boss' }, stature: 1.67 })
);
const { manifest } = stageLevelOrder(game, stage, { heroRef: 'gba-hero', heroStature: 1.67, ref: 'lvl', extra }).args;
const map = sideMapOf(manifest);
assert.deepEqual(map.laws.filter(l => !l.holds), []);
// Reject geometry changes. Those require a full export with new baked scenery.
const camera = JSON.parse(original.slice(end + ', camera: '.length, original.indexOf(', pilot:', end)));
assert.deepEqual(camera.zones.map(z => z.rect), map.layout.zones.map(z => z.rect));
const world = original.slice(end, original.indexOf('\n', end));
const baked = JSON.parse(world.split(', colliders: ')[1].split(', breakables: ')[0]);
const crates = JSON.parse(world.split(', breakables: ')[1].split(', match: ')[0]);
assert.deepEqual([...baked, ...crates].map(({min,max}) => [min,max]), manifest.colliders.map(({min,max}) => [min,max]));
const foes = manifest.entities.filter(e => e.team === 'foes');
assert.deepEqual(foes.map(e => e.id), entities.filter(e => e.team === 'foes').map(e => e.id));
for (const foe of foes) {
  const target = entities.find(e => e.id === foe.id);
  assert.equal(foe.body.figure, target.body.figure);
  if (!foe.id.startsWith('foe-')) continue;
  target.rule = foe.rule;
  target.transform = foe.transform;
  if (foe.weapon) target.weapon = foe.weapon;
  else delete target.weapon;
}

const marker = 'function __syncEntity(e, dt) {';
const hook = 'if (m.userData.toonKey) __toonKeyOf(e, m);';
const call = ' __botTrim(THREE, e, m);';
let html = original.slice(0, start) + JSON.stringify(entities) + original.slice(end);
html = html.replace(/\/\* bot trim start \*\/[\s\S]*?\/\* bot trim end \*\/\n/, '').replace(hook + call, hook);
assert.equal(html.split(marker).length, 2);
assert.equal(html.split(hook).length, 2);
html = html.replace(marker, () => '/* bot trim start */\n' + botTrimScript() + '/* bot trim end */\n' + marker)
  .replace(hook, hook + call);

if (process.argv.includes('--simulate')) {
  const { resolveWorldScene } = await graph('worlds/world-scene');
  const { simLevel } = await graph('game/level-sim');
  const { faceGround, pageGroundFaces, SIM_DT } = await graph('game/level-equivalence');
  const { playSideMap } = await graph('gameworld/side-map/bot');
  const zero = { forward: 0, strafe: 0, turn: 0, jump: 0, jumpHeld: 0, boost: 0, fire: 0 };
  for (const pilot of pilots) {
    const m = structuredClone(manifest);
    m.figures = {};
    m.entities = [{...m.entities[0], rule: pilot.rule, pilotRule: pilot.rule, body: { type: 'none' }},
      ...entities.filter(e => !e.pilotable).map(e => ({ ...e, body: { ...e.body, type: 'none' } }))];
    const { payload } = await resolveWorldScene({ manifest: m });
    const sim = simLevel({ entities: payload.entities, events: payload.events, colliders: payload.colliders,
      camera: payload.camera, world: payload }, { ground: faceGround(pageGroundFaces(payload.faces)) });
    let rush = 0;
    const result = playSideMap(map.layout, map.reach, {
      stature: 1.67, seconds: 300,
      drive: { world: sim.world, dt: SIM_DT, step(input) {
        Object.assign(sim.input, zero, input);
        sim.frame(SIM_DT);
        rush = Math.max(rush, sim.world.byId['foe-rammer-1'].foeRun || 0);
      } },
    });
    const { done, time, falls, downed } = result;
    console.log(pilot.id, { done, time, falls, downed, lives: sim.bus.vars.lives, rush: rush.toFixed(1) });
    assert.ok(done && sim.bus.vars.lives > 0 && sim.bus.log.some(e => e.type === 'all:defeated'), pilot.id);
    assert.ok(rush > 2, pilot.id + ' first rush was cut short');
  }
}
if (process.argv.includes('--check')) assert.ok(original === html, 'Rebuild encounters first');
else writeFileSync(file, html);
