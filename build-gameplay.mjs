// Refresh the encounter layer of this baked level. Keep the existing geometry,
// pilot assets, player rules, audio, camera and shell. Run from the demo root.
import { createHash } from 'node:crypto';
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

const { panoramaScript } = await graph('scene/channels/controllable/panorama-view');
const { gantryScript } = await graph('scene/channels/controllable/gantry-view');
const { buildSideMap } = await graph('worlds/controllable/sidemap');
const { buildRulesPlatform } = await graph('worlds/controllable/rules-platform');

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
// Repack the two independent workbot rigs and refresh the loader's byte counts.
const { workbotFigure } = await graph('workbots/index');
for (const id of ['mini-bulwark','boss-drake']) {
  const entity = foes.find(e=>e.id===id);
  const old = html.match(new RegExp('assets/figures/'+id+'-[a-f0-9]{8}[.]json'))[0];
  const fig = workbotFigure({card:id.split('-')[1]});
  assert.equal(fig.workbot.height, JSON.parse(readFileSync(old)).workbot.height);
  assert.equal(entity.body.scale, entities.find(e=>e.id===id).body.scale);
  const data = JSON.stringify(fig);
  const hash = createHash('sha256').update(data).digest('hex').slice(0,8);
  const path = 'assets/figures/'+id+'-'+hash+'.json';
  if (process.argv.includes('--check')) assert.equal(readFileSync(path,'utf8'),data);
  else writeFileSync(path,data);
  const size = readFileSync(old).length;
  assert.ok(html.includes(old+'":'+size));
  html = html.replace(old+'":'+size,path+'":'+Buffer.byteLength(data)).replaceAll(old,path);
}
html = html.replace(/\/\* bot trim start \*\/[\s\S]*?\/\* bot trim end \*\/\n/, '').replace(hook + call, hook);
assert.equal(html.split(marker).length, 2);
assert.equal(html.split(hook).length, 2);
html = html.replace(marker, () => '/* bot trim start */\n' + botTrimScript() + '/* bot trim end */\n' + marker)
  .replace(hook, hook + call);

// One-way surfaces are read by the pilot and the renderer from the same
// camera recipe. They must never enter the baked ground raycast.
for (const [i, zone] of camera.zones.entries()) {
  delete zone.gantry;
  if (map.layout.zones[i].gantry) zone.gantry = map.layout.zones[i].gantry;
}
const { sideMapPlay } = await graph('gameworld/side-map/play');
const resolved = sideMapPlay(map.layout, { stature: 1.67 }).camera;
for (const [i, zone] of camera.zones.entries()) {
  delete zone.panorama;
  const p = resolved.zones[i].panorama;
  if (p) zone.panorama = { ...p, image: 'sky/' + p.theme + '.webp' };
}
const cameraStart = html.indexOf(', camera: ', start) + ', camera: '.length;
html = html.slice(0, cameraStart) + JSON.stringify(camera) + html.slice(html.indexOf(', pilot:', cameraStart));
function replaceBuilder(builder, next) {
  const a = html.indexOf('function ' + builder.name + '(E) {'), b = html.indexOf(next, a);
  assert.ok(a > 0 && b > a, 'Missing engine block ' + builder.name);
  html = html.slice(0,a) + builder.toString() + html.slice(b);
}
replaceBuilder(buildRulesPlatform, ',\nfunction buildWall(E)');
replaceBuilder(buildSideMap, '\n]);\n' + prefix);
const tick = '    for (const e of __world.entities) __syncEntity(e, dt);';
html = html.replace(/\/\* gantries start \*\/[\s\S]*?\/\* gantries end \*\/\n/, '')
  .replace('    __updateGantries();\n' + tick, tick);
assert.equal(html.split(tick).length, 2);
html = html.replace('/* bot trim start */', () => '/* gantries start */\n' + panoramaScript() + gantryScript() + '/* gantries end */\n/* bot trim start */')
  .replace(tick, '    __updateGantries();\n' + tick);

const { crushViewScript } = await graph('scene/channels/controllable/crush-view');
const crushStart = html.indexOf('// GALAXY CRUSH SEEN (crush-view.js)');
const crushEnd = html.indexOf('window.__mojCtrl = {', crushStart);
assert.ok(crushStart > 0 && crushEnd > crushStart && html.slice(crushStart, crushEnd).trim().endsWith('})();'));
html = html.slice(0,crushStart) + crushViewScript() + html.slice(crushEnd);
const { rockScript } = await graph('scene/channels/controllable/rock-view');
const rockStart=html.indexOf('// THE ROCK (rock-view.js)');
const rockEnd=html.indexOf('\n',html.indexOf('stepControllable = (dt, inputOverride) => { __rockStep0',rockStart));
assert.ok(rockStart>0 && rockEnd>rockStart);
html=html.slice(0,rockStart)+rockScript().trim()+html.slice(rockEnd);
// Keep the presentation hooks in sync with the side-map channel.
const { combatViewScript } = await graph('scene/channels/controllable/combat-view');
function hookOnce(anchor, upgraded) {
  if (html.includes(upgraded)) return;
  assert.equal(html.split(anchor).length, 2, 'Missing or repeated combat hook ' + anchor);
  html = html.replace(anchor, () => upgraded);
}
html = html.replace(/\/\* combat start \*\/[\s\S]*?\/\* combat end \*\/\n/, '');
hookOnce('/* gantries start */', '/* combat start */\n'+combatViewScript(true)+"const __roomInk = new URLSearchParams(location.search).get('room') === 'combat' && new URLSearchParams(location.search).get('look') === 'ink';\n"+'/* combat end */\n/* gantries start */');
hookOnce("if (typeof __inkBuild === 'function') __inkRigPart", "if ((__roomInk || !__combat.light(mesh, b.figure)) && typeof __inkBuild === 'function') __inkRigPart");
hookOnce('__syncRigEntity(e, m, rigFig, dt);', '__syncRigEntity(e, m, rigFig, dt); if (rigFig.fig.workbot) __workMotion(THREE, e, rigFig);');
hookOnce('    __updateFx();', '    __combat.tick(__bodies);\n    __updateFx();');
hookOnce('__TRAIL.wheel : __TRAIL.life;', '__TRAIL.wheel : (e.mvRole === "finisher" ? .29 : e.rule.starSaber ? .23 : .19);');
// A replay only needs the chosen rig and the stationary target. Avoid loading
// all the other figures and allocating their ink geometry on every restart.
hookOnce('const __FIGPOOL = await', `const __previewParams = new URLSearchParams(location.search);
const __practice = __previewParams.get('room') === 'combat';
const __previewId = __previewParams.get('pilot');
const __needed = new Set(__world.entities.filter(e => e.id === 'foe-patrol-1' ||
  (e.pilotable && (!__previewId || e.id === __previewId))).map(e => e.body.figure));
const __FIGPOOL = await`);
hookOnce('}).map(async (e) => [e[0], await __mojGet(e[1])]', '}).filter(([key])=>!__practice || __needed.has(key)).map(async (e) => [e[0], await __mojGet(e[1])]');
hookOnce('const m = __makeBody(e); if (m) __bodies[e.id] = m;', 'if (__practice && !__needed.has(e.body?.figure)) continue; const m = __makeBody(e); if (m) __bodies[e.id] = m;');
hookOnce('const _capture = false;', "const _capture = new URLSearchParams(location.search).get('room') === 'combat';");
html = html.replace(/  \/\* room start \*\/[\s\S]*?\/\* room end \*\/\n/, '');
hookOnce('  window.__mojCapture = {', `  /* room start */
  const yard = __world.camera.rule.zones.findIndex(z=>z.panorama?.theme==='relay');
  const zone = __world.camera.rule.zones[yard];
  const start = zone.gantry[1].s0+1;
  const floor = zone.panorama.floors.find(([a,b])=>start>=a && start<b)[3];
  window.combatLab = {
    select(id, distance) {
      __msParamsHooked = true;
      __applyMatchParams({pilot:id});
      const p = __world.byId[__world.pilotId];
      p.transform.pos = [0,start,floor+.015];
      __world.camera._zoneAt=yard;
      __world.camera._cut=true;
      for (const e of [...__world.entities]) {
        if (e.team !== 'foes') continue;
        if (e.id !== 'foe-patrol-1' || !distance) { __msDespawn(e.id); continue; }
        e.rule = { type:'none' };
        delete e.weapon; e.ambientRule = e.rule;
        e.transform.pos = [0,start+distance,floor+.012];
        e.body.hp = distance < 2 ? 60 : 30;
      }
    },
    prime() {
      const state = __world.byId[__world.pilotId].crush;
      if (state) state.fill=1;
    },
    draw(offset,height,width,clearOverhead=false) {
      if (clearOverhead) for (const obj of scene.children) {
        if (obj.name.startsWith("gantry-")) obj.visible=false;
      }
      const y=start+offset, z=floor+height;
      camera.up.set(0,0,1);
      camera.position.set(12,y,z+.38);
      camera.lookAt(0,y,z);
      camera.fov=360/Math.PI*Math.atan(width/(24*camera.aspect));
      camera.updateProjectionMatrix();
      window.__mojCrush.tick();
      renderer.render(scene,camera);
    }
  };
  /* room end */
  window.__mojCapture = {`);

if (process.argv.includes('--simulate')) {
  // Isolate movement from combat. Start each pilot on the real approach floor.
  const { composeLive } = await graph('worlds/controllable/compose');
  const { groundOf } = await graph('playscape/terrain');
  const engine = composeLive(), play = sideMapPlay(map.layout, { stature: 1.67 });
  const ground = groundOf(play.colliders, -1e4);
  const routes = camera.zones.filter(z => z.gantry);
  assert.deepEqual(routes.map(z => z.gantry.length), [3, 3, 8]);
  for (const { gantry: decks } of routes) for (const pilot of pilots) {
    const start = decks[0].s0 - 1.95;
    const world = engine.createWorld({
      entities: [{ id: 'hero', pilotable: true, rule: pilot.rule, body: { type: 'none' },
        transform: { pos: [0, start, ground([0, start, decks[0].top]) + .01], heading: Math.PI / 2 } }],
      camera, pilot: 'hero', colliders: play.colliders,
    });
    const hero = world.byId.hero, seen = new Set();
    let airAt = Infinity, boostUntil = 0, usedAir = false;
    for (let frame = 0; frame < 520; frame++) {
      const [, s, z] = hero.transform.pos;
      const i = decks.findIndex(d => s >= d.s0 && s < d.s1 && Math.abs(z - d.top) < .03);
      if (i >= 0 && hero.grounded) {
        seen.add(i);
        if (i === decks.length - 1) break;
      }
      const gap = i >= 0 && decks[i+1] ? decks[i+1].s0 - decks[i].s1 : 0;
      const left = i >= 0 ? decks[i].s1 - s : Infinity;
      const long = gap > 4;
      const jump = frame === 4 || (gap > .1 && left < (long ? .44 : .88) && hero.grounded);
      if (jump && long) {
        if (pilot.rule.dash.air) airAt = frame + 24;
        else boostUntil = frame + 12;
      }
      const boost = (long && left < 1.4 && !pilot.rule.dash.air) ||
        frame < boostUntil || (frame >= airAt && frame < airAt + 12);
      engine.stepWorld(world, { strafe: frame < 3 ? 0 : 1, jump, jumpHeld: true, boost }, 1/60, { ground });
      if (hero.dashAir && hero.dashT > 0) usedAir = true;
    }
    assert.equal(seen.size, decks.length, pilot.id + ' missed a deck at ' + start);
    assert.equal(world.sideFalls, 0);
    if (decks.some(d => d.delay)) {
      assert.equal(Object.keys(world.camera._deckTimes).length, 4);
      assert.equal(usedAir, !!pilot.rule.dash.air);
    }
  }
  console.log('Upper routes passed for all four pilot configurations');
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
