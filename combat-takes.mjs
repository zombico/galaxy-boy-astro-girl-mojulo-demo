// Deterministic combat-room inputs. Each move receives eight idle ticks first.
export function take(clip, saber) {
  if (clip==='wall') return {distance:0,view:[null,1,5.6,true,10],end:120,input(f){
    return {strafe:f>=8 && f<36 ? 1 : f>=36 && f<54 ? -1 : 0,jump:f===10 || f===36,jumpHeld:(f>=10 && f<13) || (f>=36 && f<50)};
  }};
  if (clip==='stride') return { distance:0, view:[null,1,5.1,true,14], end:240, input(f) {
    return {strafe:f>=30 && f<67 ? 1 : f>=80 && f<101 ? -1 : f>=105 && f<164 ? 1 : 0,
      jump:f===110, jumpHeld:f>=110 && f<129, boost:f>=192 && f<201};
  }};
  const hold=({tap:1,green:33,gold:93,galaxy:153,wave:60})[clip] || 0;
  const dash=clip==='dash'||clip==='boost', dive=clip==='dive', rise=clip==='rise';
  const air=clip==='air'||clip==='boost'||dive, ultimate=clip==='ultimate';
  const distance=dash||clip==='scrape'||clip==='portrait' ? 0 : dive ? 4.2 : ultimate ? 2.9 : rise ? .92 : saber && clip!=='wave' ? 1.45 : 3.7;
  const view=clip==='portrait' ? [0,saber?1.27:1.32,1.86] : clip==='scrape' ? [.69,.75,5.4] : ultimate ? [.65,1.75,10] : dive ? [2.45,1.9,9.5] : rise ? [.35,2.25,9.4,true] :
    [dash?2:distance*.46,air?1.75:1.06,air?8:dash?7:distance<2?5.6:7.3];
  return { distance, view, end:ultimate?125:Math.max(100,hold+63), input(frame) {
    const t=frame-8, boostAt=dive?18:air?12:0;
    return {
      fire:clip==='scrape' ? t===0 : clip==='combo' ? [0,14,28].includes(t) : clip==='air' ? t===7 : t>=0 && t<hold,
      jump:air&&t===0, jumpHeld:air&&t>=0&&t<(dive?19:13),
      strafe:(dash&&t>=0&&t<30)||(rise&&t===0)?1:0,
      forward:(rise&&t===0)||(dive&&t===boostAt)?-1:0,
      special:rise&&t===0, boost:(dash||dive)&&t>=boostAt&&t<boostAt+9,
      transform:ultimate&&t===0,
    };
  }};
}
