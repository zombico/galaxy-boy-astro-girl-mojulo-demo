// Only the encounter review starts at the summit. Ordinary runs retain the
// authored three-fireball pattern until the alternative has been playtested.
export function drakeStudy(level) {
  const marker='const __world = __CW.createWorld({ entities: ';
  const start=level.indexOf(marker)+marker.length, end=level.indexOf(', camera: ',start);
  const entities=JSON.parse(level.slice(start,end));
  const boss=entities.find(e=>e.id==='boss-drake');
  const camera=JSON.parse(level.slice(end+10,level.indexOf(', pilot:',end)));
  const zone=camera.zones.at(-1);
  boss.rule.foe.rock.relay={left:zone.shut.at,right:zone.rect[1]-1,width:3.6,
    rest:0,warning:1,active:.55,cool:1.05};
  const html=level.slice(0,start)+JSON.stringify(entities)+level.slice(end);
  const hook='__applyMatchParams(p);';
  if(html.split(hook).length!==2)throw Error('Missing encounter entrance');
  return html.replace(hook,hook+`
      if (!__world.summitEntered) {
        const cam=__world.camera, room=cam.rule.zones.at(-1);
        const pilot=__world.byId[__world.pilotId];
        pilot.transform.pos=[0,room.shut.at+1,room.checkpoint[1]+.02];
        pilot.vel=[0,0,0];
        cam._zoneAt=cam.rule.zones.length-1;
        cam._cut=true;
        __world.summitEntered=true;
      }`);
}
