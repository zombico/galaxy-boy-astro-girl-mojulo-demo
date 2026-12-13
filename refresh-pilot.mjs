import { readFileSync } from 'node:fs';
export async function refreshPilot(html, graph, load) {
  const { pilotSelection, padMovement } = await graph('scene/channels/controllable/side-pilot');
  function update(start, end, source) {
    const a = html.indexOf(start), b = html.indexOf(end, a + start.length);
    if (a < 0 || b < 0 || b-a > 650000) throw Error('Missing pilot hook ' + start);
    html = html.slice(0,a + start.length) + '\n' + source + '\n' + html.slice(b);
  }
  update('    nxt.rule = nxt.pilotRule;', '    if (__world.camera && __world.camera.rule && cur', pilotSelection);
  const marker = '  const [lx, ly] = __padStick(g.axes[2]';
  const before = html.lastIndexOf('  const pb = (id, quiet)', html.indexOf(marker));
  update(html.slice(before, html.indexOf('\n', before)), marker, padMovement);
  const { buildCombatHit } = await graph('worlds/controllable/combat-hit');
  const bonus = buildCombatHit.toString().split('  function comboDamage(tg, dmg) {')[1].split('    const C = tg.comboCfg;')[0];
  update('  function comboDamage(tg, dmg) {', '    const C = tg.comboCfg;', bonus.trimEnd().slice(1));
  const guards = buildCombatHit.toString().split('  function breakGuards(e) {')[1].split('  // boostStunFactor(tg)')[0];
  update('  function breakGuards(e) {', '  // boostStunFactor(tg)', guards.trimEnd().slice(1) + '\n');
  const { livePads, sidePadPoll } = await graph('controls/live-pads');
  const reader = '<script>window.__mojReadPads = ' + livePads.toString() + ';</script>';
  html = html.replace(/<script>window\.__mojReadPads = [\s\S]*?<\/script>/, '')
    .replaceAll('navigator.getGamepads()', 'window.__mojReadPads()')
    .replaceAll('navigator.getGamepads', 'window.__mojReadPads')
    .replace('</head>', () => reader + '</head>');
  update('  const __tp = __touchPad();', '  if (!g && __tp) g = __tp;',
    sidePadPoll);
  html = html.replace("light: pb('light', rb), heavy:", "light: pb('light', rb) || (!rb && pb('fire')), heavy:");
  const fire = '    fire: __fireDown || (__pad && (__pad.light) && !__veh) ? 1 : 0,';
  if (!html.includes('    padLost: __usePad && !__pad,')) {
    if (!html.includes(fire)) throw Error('Missing fire binding');
    html = html.replace(fire, '    padLost: __usePad && !__pad,\n' + fire);
  }
  const { mountPilotHud } = await load('lib/mana-ui/pilot-hud.js');
  const pilots = {};
  for (const [index,id,name,color] of [[0,'hero','Galaxy Boy','#aaff65'],[1,'costar','Astro Girl','#dfadff']]) {
    const portrait = 'data:image/webp;base64,' + readFileSync('assets/ui/hero-'+index+'.webp','base64');
    pilots[id] = { name, color, portrait, form:'Base' };
    pilots[id+'-full'] = { name, color, portraitOf:id, form:'Powered' };
  }
  const labels = {hp:'HP',low:'Low HP',crush:'Crush',ready:'Crush ready',weapon:'Weapon',boss:'Boss'};
  update('  window.__mojHud = { rt: rt, state: st };', '  // the keys and the pad drive',
    `  const paintPilot = (${mountPilotHud.toString()})(root,SMF,${JSON.stringify(pilots)},${JSON.stringify(labels)},7);
  const padHints = [{action:'← →',label:'run'}, {action:'',label:'jump'}, {action:'',label:'dash'}, {action:'',label:'fire or cut'}];`);
  update('    } else st.sm.bossMax = SMF.boss ? SMF.boss.hp : 1;', "    // (the touch layer's word",
    `    paintPilot(st.sm,me,smMini == null ? SMF.boss : SMF.minis[smMini],smUp);
    if (st.sm.keysOn) {
      const pad = __usePad && __padOn && __padSeen;
      if (pad) {
        padHints[1].action = window.__mojCtrl.label('jump');
        padHints[2].action = window.__mojCtrl.label('boost');
        padHints[3].action = window.__mojCtrl.label('light');
      }
      st.sm.keys = pad ? padHints : SMF.keys;
    }`);
  return html;
}
