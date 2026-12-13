// Build an offline model review using the same renderer modules as the game.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const {composeLive}=await import(pathToFileURL(resolve(process.argv[2]||'../mojulo','control/lib/graph/worlds/controllable/compose.js')));
const offset=composeLive().shuttleOffset;
const {buildLineRunner,runnerClock}=await import(pathToFileURL(resolve(process.argv[2]||'../mojulo','control/lib/graph/scene/channels/controllable/line-runner.js')));
const game=readFileSync('levels/gba-level-first-0.html','utf8');
const imports=game.match(/<script type="importmap">.*?<\/script>/)[0];
const camera=JSON.parse(game.split('const __world = __CW.createWorld({ entities: ')[1].split(', camera: ')[1].split(', pilot:')[0]);
const car=camera.zones.flatMap(z=>z.gantry||[]).find(d=>d.shuttle);
writeFileSync(process.argv[3]||'Line-Runner.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Line Runner • AY-02C</title>
<style>*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 54% 32%,#20436a,#09192d 60%,#050c17);color:#edfaff;font:16px system-ui}canvas{width:100vw;height:100dvh;display:block;touch-action:none}header,footer{position:fixed;left:5vw;right:5vw}header{top:6vh;pointer-events:none}small{font:bold 13px monospace;letter-spacing:.15em;color:#67f4ff}h1{font:italic 900 clamp(23px,5vw,64px)/1 system-ui;letter-spacing:-.055em;margin:.15em 0}footer{bottom:5vh;display:flex;align-items:center;gap:8px;flex-wrap:wrap}button{background:#11283b;color:#bfeaff;border:1px solid #375979;padding:10px 15px;cursor:pointer;font-weight:bold}button:hover,button[aria-pressed=true]{color:#061828;background:#76f6ff}span{margin-left:auto;font:13px monospace;color:#bad1eb}@media(max-width:600px){span{width:100%}button{padding:8px}}</style>
${imports}
<header><small>AY–02C　/　ANTENNA YARD</small><h1>LINE RUNNER</h1></header>
<footer><button id="play">Pause</button><button id="land">Land</button><button id="slow" aria-pressed="false">¼ speed</button><button id="sound" aria-pressed="false">Sound</button><button id="side">Side</button><button id="angle">¾ view</button><button id="rail" aria-pressed="false">Guide rail</button><button id="wire" aria-pressed="false">Wireframe</button><span>Drag to orbit　/　Scroll to zoom</span></footer>
<script type="module">
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const model=(${buildLineRunner})(T,${car.s1-car.s0},${car.shuttle.travel});
const scene=new T.Scene(),cam=new T.PerspectiveCamera(29,1,.02,80);
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(2,devicePixelRatio));
document.body.append(renderer.domElement);
scene.add(model.guide,model.shell);model.guide.visible=false;
cam.up.set(0,0,1);
const ctl=new OrbitControls(cam,renderer.domElement);
ctl.enablePan=false;ctl.target.set(0,0,-.42);ctl.minDistance=1;ctl.maxDistance=30;
function draw(){renderer.render(scene,cam)}
ctl.addEventListener('change',draw);
function size(){
  renderer.setSize(innerWidth,innerHeight,false);
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
  view(true);
}
function view(angled){
  const distance=Math.max(5.9,(model.guide.visible?16:10)/cam.aspect);
  cam.position.set(1,angled?-.52:0,angled?.35:.045).normalize().multiplyScalar(distance).add(ctl.target);
  ctl.update();draw();
}
document.getElementById('angle').onclick=()=>view(true);
document.getElementById('side').onclick=()=>view(false);
document.getElementById('rail').onclick=e=>{model.guide.visible=!model.guide.visible;e.target.setAttribute('aria-pressed',model.guide.visible);view(false)};
document.getElementById('wire').onclick=e=>{const mat=model.shell.children[0].material;mat.wireframe=!mat.wireframe;e.target.setAttribute('aria-pressed',mat.wireframe);draw()};
const q=${JSON.stringify(car.shuttle)},clock=(${runnerClock}),clamp=(v,l,h)=>Math.max(l,Math.min(v,h)),offsetAt=(${offset});
let time=0,playing=true,speed=1,last=0,audio,land=-1;
const control=id=>document.getElementById(id);
function sound(cue){
  if(audio?.state!=='running') return;
  const hz=note=>440*2**((12*(Number(note[1])-4)+'C D EF G A B'.indexOf(note[0])-9)/12);
  for(const g of cue){
    const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+g.at;
    osc.type=g.wave;
    osc.frequency.setValueAtTime(hz(g.from),t);
    osc.frequency.exponentialRampToValueAtTime(hz(g.to),t+g.dur);
    gain.gain.setValueAtTime(.28*g.vol,t);
    gain.gain.exponentialRampToValueAtTime(.0001,t+g.dur);
    osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+g.dur);
  }
}
function sample(t,foot=null,play=sound){
  const offset=offsetAt(q,t);
  model.shell.position.y=offset-q.travel/2;
  model.update(t,offset,clock(q,t),foot,play);
  const follow=model.guide.visible ? 0 : model.shell.position.y;
  cam.position.y+=follow-ctl.target.y;ctl.target.y=follow;
  draw();
}
function tick(now){
  if(playing){
    time+=last ? Math.min(.09,(now-last)/1000)*speed : 0;
    sample(time,time<land ? .9 : null);
  }
  last=now;requestAnimationFrame(tick);
}
control('play').onclick=()=>{playing=!playing;control('play').textContent=playing?'Pause':'Play'};
control('land').onclick=()=>{if(!playing) control('play').click();land=time+.32};
control('slow').onclick=e=>{speed=speed===1?.25:1;e.target.setAttribute('aria-pressed',speed!==1)};
control('sound').onclick=async e=>{
  audio??=new AudioContext();
  if(e.target.getAttribute('aria-pressed')==='true')await audio.suspend();else await audio.resume();
  e.target.setAttribute('aria-pressed',audio.state==='running');
};
onresize=size;size();
window.review={model,renderer,cam,ctl,draw,T,sample,clock,q};
requestAnimationFrame(tick);

</script></html>`);
