// Section 04. Keep the encounter local to the review build.
export function bulwarkStudy(level) {
  const marker='const __world = __CW.createWorld({ entities: ';
  const start=level.indexOf(marker)+marker.length, end=level.indexOf(', camera: ',start);
  const entities=JSON.parse(level.slice(start,end));
  const boss=entities.find(e=>e.id==='mini-bulwark');
  const camera=JSON.parse(level.slice(end+10,level.indexOf(', pilot:',end)));
  const index=camera.zones.findIndex(z=>z.gate && z.shut && boss.transform.pos[1]>=z.rect[0] && boss.transform.pos[1]<=z.rect[1]);
  if(index<0)throw Error('No Bulwark arena');
  boss.rule.foe.rock.conduit={seconds:1.6,bonus:28};
  const html=level.slice(0,start)+JSON.stringify(entities)+level.slice(end);
  const hook='__applyMatchParams(p);';
  if(html.split(hook).length!==2)throw Error('Missing encounter entrance');
  return html.replace(hook,hook+`
      if (!__world.bulwarkEntered) {
        const cam=__world.camera, room=cam.rule.zones[${index}];
        const pilot=__world.byId[__world.pilotId];
        pilot.transform.pos=[0,room.shut.at+1,room.checkpoint[1]+.02];
        pilot.vel=[0,0,0];
        cam._zoneAt=${index};
        cam._cut=true;
        __world.bulwarkEntered=true;
      }`);
}
