import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const graph=path=>import(pathToFileURL(resolve(process.argv[2]||'../mojulo','control/lib/graph',path+'.js')));
const {composeLive}=await graph('worlds/controllable/compose');
import {drakeStudy} from './drake-study.mjs';
const engine=composeLive(), game=readFileSync('levels/gba-level-first-0.html','utf8');
const split=s=>s.split('const __world = __CW.createWorld({ entities: ')[1];
const actors=s=>JSON.parse(split(s).split(', camera: ')[0]);
const camera=JSON.parse(split(game).split(', camera: ')[1].split(', pilot:')[0]);
const original=actors(game), study=actors(drakeStudy(game));
const boss=list=>list.find(e=>e.id==='boss-drake');
assert.equal(boss(original).rule.foe.rock.relay,undefined);
const rules=boss(study).rule.foe.rock.relay;
const pulse=camera.zones[2].gantry.find(g=>g.pulse).pulse;
assert.equal(rules.warning,pulse.warning);
assert.equal(rules.active,pulse.active);
assert.equal(rules.warning+rules.active+rules.cool,2.6);
const pilots=study.filter(e=>e.pilotable);
assert.equal(pilots.length,4);
for(const {id,rule} of pilots) {
  for(const action of ['stay','run','jump','close']) {
    // Isolate the floor pattern. Fireballs, slopes and other rooms are
    // deliberately absent from the collision check.
    const d=structuredClone(boss(study));
    d.transform.pos=[0,740,46.648];
    const h={id:'hero',rule:structuredClone(rule),body:{type:'none'},pilotable:true,
      transform:{pos:[0,732,46.648],heading:Math.PI/2}};
    const w=engine.createWorld({entities:[h,d],camera:structuredClone(camera),pilot:'hero'});
    w.camera._zoneAt=camera.zones.length-1;
    const p=w.byId.hero,b=w.byId[d.id];
    b.relayTurn=true;b.foeRockT=3.4;
    let cool=false;
    for(let i=0;i<160;i++) {
      const jump=action==='jump' && i===52;
      const strafe=action==='run' && i>=36 && i<76 || action==='close' && i>=37 && i<119;
      engine.stepWorld(w,{strafe:+strafe,jump:+jump,jumpHeld:action==='jump'&&i>=52},1/60,{ground:()=>46.648});
      const r=b.foeRock?.relay;
      if(r)assert.equal(r.y,732);
      if(i<59)assert.equal(p.hits||0,0);
      if(i===75)assert.equal(r.phase,'active');
      if(r?.phase==='cool' && Math.abs(p.transform.pos[1]-b.transform.pos[1])<1.25)cool=true;
      if(i===140){
        assert.equal(p.hits||0,action==='stay'?1:0,id+' '+action);
        if(action==='close')assert.ok(cool);
      }
    }
    assert.ok(!b.foeRock);
    assert.equal(b.relayTurn,false);
  }
  console.log(id,'hold, run, jump, close-range window passed');
}
