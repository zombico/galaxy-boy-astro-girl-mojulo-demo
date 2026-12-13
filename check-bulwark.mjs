import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const graph=path=>import(pathToFileURL(resolve(process.argv[2]||'../mojulo','control/lib/graph',path+'.js')));
const {composeLive}=await graph('worlds/controllable/compose');
import {bulwarkStudy} from './bulwark-study.mjs';
const engine=composeLive();
const original=readFileSync('levels/gba-level-first-0.html','utf8');
const spec=s=>s.split('const __world = __CW.createWorld({ entities: ')[1];
const actors=s=>JSON.parse(spec(s).split(', camera: ')[0]);
const boss=es=>es.find(e=>e.id==='mini-bulwark');
assert.equal(boss(actors(original)).rule.foe.rock.conduit,undefined);
const level=bulwarkStudy(original), es=actors(level);
const camera=JSON.parse(spec(level).split(', camera: ')[1].split(', pilot:')[0]);
const room=camera.zones.findIndex(z=>z.gate);
const floor=camera.zones[room].checkpoint[1];
function fight(id,action,bonus) {
  const h=structuredClone(es.find(e=>e.id===id)), b=structuredClone(boss(es));
  h.transform.pos=[0,585,floor]; b.transform.pos=[0,591,floor];
  h.id='hero';
  b.rule.foe.rock.conduit.bonus=bonus;
  const w=engine.createWorld({entities:[h,b],camera:structuredClone(camera),pilot:'hero',
    colliders:[{min:[-3,575,12],max:[3,599,floor]}]});
  w.camera._zoneAt=room;
  const p=w.byId.hero,d=w.byId[b.id];
  d.foeRockT=5;
  let first=-1, parked, duration=0, damage;
  for(let i=0;i<240;i++){
    if(action==='break' && d.conduitShot!=null) {
      // Emulate the buster destroying the in-flight rock.
      w.projectiles=w.projectiles.filter(q=>q.id!==d.conduitShot);
    }
    const strafe=action==='dodge' && i>55 && i<82;
    const fire=action==='dodge' && first>=0 && i-first>12 && i-first<30;
    engine.stepWorld(w,{strafe:+strafe,fire:+fire},1/60,{ground:()=>floor});
    if(d.conduit){
      if(first===-1){first=i;parked=d.transform.pos[1];}
      duration++;
      assert.ok(Math.abs(d.transform.pos[1]-parked)<.01);
      assert.equal(p.hits,0);
      if(i-first===60){
        damage=280-d.body.hp;
        if(action==='dodge')assert.equal(d.conduit.bonus,0);
      }
    }
  }
  if(action==='hit'){
    assert.equal(first,-1);
    assert.ok(p.hits>=1);
  }else{
    assert.ok(first>=0);
    assert.equal(duration,96);
    assert.equal(d.conduit,null);
    assert.notEqual(d.transform.pos[1],parked);
  }
  return damage;
}
for(const id of ['hero','costar','hero-full','costar-full']){
  fight(id,'hit',28);
  fight(id,'break',28);
  const base=fight(id,'dodge',0), total=fight(id,'dodge',28);
  assert.equal(total-base,28);
  console.log(id,'hit, break, dodge, 96 frames, counter',base,total);
}
