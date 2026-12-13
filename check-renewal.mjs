import assert from 'node:assert/strict';
import {collectCell} from './renewal-study.mjs';
import {readFileSync} from 'node:fs';
const html=readFileSync('levels/gba-level-first-0.html','utf8');
const raw=html.split('const __world = __CW.createWorld({ entities: ')[1];
const entities=JSON.parse(raw.split(', camera: ')[0]);
const camera=JSON.parse(raw.split(', camera: ')[1].split(', pilot:')[0]);
const yard=camera.zones.find(z=>z.panorama?.theme==='relay');
const deck=yard.gantry.find(g=>g.pulse);
const y=deck.s1-1;
const floor=yard.panorama.floors.find(([a,b])=>a<=y && y<b)[3];
const pilots=entities.filter(e=>e.pilotable);
assert.equal(pilots.length,4);
for(const p of pilots){
  const cell={y,floor,amount:4};
  const touch=(hp,z=floor,dy=0)=>{
    p.transform.pos=[0,y+dy,z];
    return collectCell(cell,p,hp,28,1);
  };
  assert.equal(touch(24,deck.top),0);
  assert.equal(touch(24,floor,1),0);
  assert.equal(touch(0),0);
  assert.equal(touch(28),0);
  assert.equal(touch(24),4);
  assert.equal(touch(20),0);
  const fresh={y,floor,amount:4};
  assert.equal(collectCell(fresh,p,27,28,2),1);
  console.log(p.id,'correct route, cap, one use, no revival');
}
