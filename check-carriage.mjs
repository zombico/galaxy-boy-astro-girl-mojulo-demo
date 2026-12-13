// Exercise the rendered buffers against the Three.js revision shipped in the level.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const graph=path=>import(pathToFileURL(resolve(process.argv[2]||'../mojulo','control/lib/graph',path+'.js')));
const {composeLive}=await graph('worlds/controllable/compose');
const {buildLineRunner,runnerClock}=await graph('scene/channels/controllable/line-runner');
const game=readFileSync('levels/gba-level-first-0.html','utf8');
const T=await import(JSON.parse(game.match(/<script type="importmap">(.*?)<\/script>/)[1]).imports['three-core']);
const camera=JSON.parse(game.split('const __world = __CW.createWorld({ entities: ')[1].split(', camera: ')[1].split(', pilot:')[0]);
const d=camera.zones.flatMap(z=>z.gantry||[]).find(d=>d.shuttle);
const q=d.shuttle, engine=composeLive(), m=buildLineRunner(T,d.s1-d.s0,q.travel);
const pos=m.shell.getObjectByName('Deck and bogies').geometry.attributes.position.array;
const rest=pos.slice();
const calls=[];
const advance=(t,foot=null)=>m.update(t,engine.shuttleOffset(q,t),runnerClock(q,t),foot,cue=>calls.push({t,cue}));
advance(0);
advance(.1,.95);
advance(.15,.95);
let left=0,right=0;
for(let i=2;i<rest.length;i+=3){
  if(rest[i]>-.1) assert.equal(pos[i],rest[i],'tread moved');
  if(rest[i-1]<0) left=Math.max(left,rest[i]-pos[i]);
  else right=Math.max(right,rest[i]-pos[i]);
}
assert(right>left && left>.01,'landing must load the nearby spring more');
let moving=false;
const period=2*(q.seconds+q.dwell);
for(let i=10;i<=Math.round(60*period);i++){
  advance(i/60);
  if(i===90) moving=pos.some((v,j)=>j%3===1 && rest[j+1]<-.8 && Math.abs(v-rest[j])>.08);
}
assert(moving,'treads did not rotate');
assert.deepEqual(pos,rest,'cycle drift');
assert.equal(calls.length,2);
assert(calls.every(c=>c.cue.length>0));
advance(period);advance(0);advance(q.seconds+q.dwell*.55);
assert.equal(calls.length,2,'replayed sound after seek');
console.log('Deck, differential compression, wheel rotation, cycle closure, two cues and seek suppression passed.');
