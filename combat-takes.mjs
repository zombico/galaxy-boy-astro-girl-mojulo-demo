// Deterministic combat-room inputs. Each move receives eight idle ticks first.
export function take(clip, saber) {
  const hold=({tap:1,green:33,gold:93,galaxy:153,wave:60})[clip] || 0;
  const dash=clip==='dash'||clip==='boost', dive=clip==='dive', rise=clip==='rise';
  const air=clip==='air'||clip==='boost'||dive, ultimate=clip==='ultimate';
  const distance=dash ? 0 : dive ? 4.2 : ultimate ? 2.9 : rise ? .92 : saber && clip!=='wave' ? 1.45 : 3.7;
  const view=ultimate ? [.65,1.75,10] : dive ? [2.45,1.9,9.5] : rise ? [.35,2.25,9.4,true] :
    [dash?2:distance*.46,air?1.75:1.06,air?8:dash?7:distance<2?5.6:7.3];
  return { distance, view, end:ultimate?125:Math.max(100,hold+63), input(frame) {
    const t=frame-8, boostAt=dive?18:air?12:0;
    return {
      fire:clip==='combo' ? [0,14,28].includes(t) : clip==='air' ? t===7 : t>=0 && t<hold,
      jump:air&&t===0, jumpHeld:air&&t>=0&&t<(dive?19:13),
      strafe:(dash&&t>=0&&t<30)||(rise&&t===0)?1:0,
      forward:(rise&&t===0)||(dive&&t===boostAt)?-1:0,
      special:rise&&t===0, boost:(dash||dive)&&t>=boostAt&&t<boostAt+9,
      transform:ultimate&&t===0,
    };
  }};
}
