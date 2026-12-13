// Optional design study. A cell belongs to one run of the level, not a pilot.
export function collectCell(cell, pilot, hp, max, now) {
  if (cell.taken != null || !(hp > 0 && hp < max) || !pilot || pilot.gone || pilot.downed) return 0;
  const [,y,z] = pilot.transform.pos, feet=z-(pilot.rule.eye || 0);
  if (Math.abs(y-cell.y) > .58 || feet < cell.floor-.35 || feet > cell.floor+1.08) return 0;
  cell.taken=now;
  return Math.min(max-hp,cell.amount);
}

function mountCell(T,scene,world,collect) {
  const yard=world.camera.rule.zones.find(z=>z.panorama?.theme==='relay');
  const relay=yard.gantry.find(g=>g.pulse);
  const y=relay.s1-1;
  const floor=yard.panorama.floors.find(([a,b])=>a<=y && y<b)[3];
  const cell={floor,y,amount:4};
  const root=new T.Group(),body=new T.Group();
  root.position.set(0,y,floor);
  scene.add(root);
  root.add(body);
  function part(group,geo,color,x,y,z){
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide}));
    group.add(m);m.position.set(x,y,z);
    return m;
  }
  function plate(r,color,x,start=0,span=Math.PI*2){
    const disk=part(body,new T.CircleGeometry(r,48,start,span),color,x,0,0);
    disk.rotation.order='ZXY';disk.rotation.x=Math.PI/2;disk.rotation.z=Math.PI/2;
    return disk;
  }
  function box(group,x,y,z,w,h,color){
    return part(group,new T.BoxGeometry(.04,w,h),color,x,y,z);
  }
  // Dark gasket, pearl ceramic caps and a recessed glass face. Never turn the
  // emblem edge-on. Side lugs carry the same bevel as the Line Runner.
  plate(.41,0x041731,0);
  plate(.387,0x648ba7,.014);
  plate(.377,0xe3f8ff,.024,.27,Math.PI-.54);
  plate(.377,0xadcadb,.024,Math.PI+.27,Math.PI-.54);
  plate(.357,0xffffff,.029,.62,1.85);
  plate(.306,0x0c253e,.04);
  plate(.275,0x30ffae,.054);
  plate(.249,0x00534d,.062);
  plate(.225,0x047261,.071);
  for(const sign of [-1,1]){
    box(body,.033,sign*.366,0,.125,.199,0x08223e);
    box(body,.062,sign*.365,0,.078,.122,0x50ffbc);
    box(body,.042,0,sign*.346,.125,.032,0x5e8ba3);
  }
  for(const [w,h] of [[.388,.147],[.147,.388]]){
    box(body,.101,0,0,w,h,0x62ffc3);
    box(body,.148,0,0,w-.044,h-.044,0xf3fff3);
  }
  const shadow=part(root,new T.CircleGeometry(.39,32),0x0b2139,0,0,.024);
  shadow.scale.x=.46;
  const halo=part(root,new T.CircleGeometry(.28,32),0x60ffbd,0,0,.031);
  halo.scale.x=.34;
  const flecks=Array.from({length:8},(_,i)=>{
    const f=new T.Group();root.add(f);
    box(f,0,0,0,.14,.038,0x91ffbd);
    box(f,0,0,0,.038,.18,0xffffff);
    return f;
  });
  const cue=['E5','B5','E6'].map((note,i)=>({type:'sweep',wave:'sine',from:note,to:note,dur:.15,at:.062*i,vol:.23}));
  return function update(vars) {
    const t=world.time, p=world.byId[world.pilotId];
    if (vars && !window.__mojMenuOpen && !window.__mojFreeze) {
      const gain=collect(cell,p,vars.energy,28,t);
      if(gain){
        vars.energy+=gain;
        if(typeof __beatsCue==='function') __beatsCue(cue,.7);
      }
    }
    const age=t-cell.taken, taken=cell.taken!=null;
    root.visible=!taken || age<.48;
    if(!root.visible)return;
    const bob=Math.sin(t*3.8);
    body.position.z=.81+.075*bob;
    body.rotation.x=.058*Math.sin(t*2.6);
    shadow.visible=halo.visible=!taken;
    body.visible=!taken || age<.16;
    if(taken) body.scale.setScalar(Math.max(.001,1-age/.16));
    flecks.forEach((f,i)=>{
      if(!taken){
        f.visible=i<3;
        const a=(i/3+t*.67)%1;
        f.position.set(.16,(i%2?1:-1)*(.47+.08*Math.cos(6*a+i)),.4+a);
        f.scale.setScalar(.56*Math.sin(Math.PI*a));
      } else {
        f.visible=true;
        const a=age/.48, angle=i*Math.PI/4, r=.26+.63*Math.sin(a*Math.PI);
        f.position.set(.52,r*Math.cos(angle),.8+r*Math.sin(angle)+a*.87);
        f.scale.setScalar(Math.max(.001,(1-a)*1.55));
      }
    });
  };
}

export function renewalStudy(level) {
  function inject(anchor,source) {
    if(level.split(anchor).length!==2) throw Error('Missing or repeated hook '+anchor);
    level=level.replace(anchor,()=>source);
  }
  inject('const __updateGantries = ',`const updateCell=(${mountCell})(THREE,scene,__world,${collectCell});
const __updateGantries = `);
  inject('    __updateGantries(); __updateDecks();','    __updateGantries(); __updateDecks(); updateCell();');
  inject('  __syncBus(); __syncHud(t, incoming);','  if (typeof updateCell === "function") updateCell(__busState.vars);\n  __syncBus(); __syncHud(t, incoming);');
  inject('      loss.hidden = !hit;',`      const heal = !hit && prev > 0 && s.lives === lastLives;
      loss.hidden = !(hit || heal);
      loss.style.color = heal ? '#76ffbf' : '';
      if (heal) {
        loss.textContent = '+' + (s.energy-prev);
        timer = setTimeout(() => loss.hidden = true,850);
      }`);
  inject('  let prev, pilot, timer;', '  let prev, pilot, timer, lastLives;');
  inject('    prev = s.energy;', '    prev = s.energy; lastLives = s.lives;');
  return level;
}
