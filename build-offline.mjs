// Run in the demo root after build-gameplay and build-ui. Keep the level in
// its original iframe so the shell can use the same message protocol offline.
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';

const read=path=>readFileSync(path,'utf8');
const data=path=>'data:'+(path.endsWith('.wav')?'audio/wav':'image/webp')+';base64,'+readFileSync(path).toString('base64');
const levelPath='levels/gba-level-first-0.html';
let level=read(levelPath);
if(process.argv.includes('--bulwark')) level=(await import('./bulwark-study.mjs')).bulwarkStudy(level);
if(process.argv.includes('--drake')) level=(await import('./drake-study.mjs')).drakeStudy(level);
// Optional playtest entrance. The default game still opens at the landing roof.
const renewal=process.argv.includes('--renewal');
if(renewal || process.argv.includes('--yard')){
  const hook = '__applyMatchParams(p);';
  assert.equal(level.split(hook).length,2);
  level=level.replace(hook,hook+`
      if (!__world.yardEntered) {
        const cam=__world.camera;
        const i=cam.rule.zones.findIndex(z=>z.gantry?.some(d=>d.shuttle));
        const entry=cam.rule.zones[i].gantry[0];
        const pilot=__world.byId[__world.pilotId];
        pilot.transform.pos=[0,entry.s0+1,entry.top+.02];
        pilot.vel=[0,0,0];
        cam._zoneAt=i;
        cam._cut=true;
        __world.yardEntered=true;
      }`);
}
if(renewal){
  const {renewalStudy}=await import('./renewal-study.mjs');
  level=renewalStudy(level).replace('__world.yardEntered=true;', '__world.yardEntered=true; __busState.vars.energy=24;');
}
assert.ok(level.includes('window.__mojReadPads = '));
const packs={};
for(const [url] of level.matchAll(/\.\.\/assets\/(?:geometry|figures)\/[\w-]+\.json/g)){
  if(packs[url])continue;
  packs[url]=gzipSync(readFileSync('levels/'+url),{level:6}).toString('base64');
}
assert.ok(Object.keys(packs).length>0);
assert.equal(level.split('const r = await fetch(u);').length,2);
level=level.replace('const __mojGet =',()=>`const packed=${JSON.stringify(packs)};
const __mojGet =`).replace('const r = await fetch(u);',`const bytes = Uint8Array.from(atob(packed[u]),c=>c.charCodeAt(0));
    const r = new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')));`);
level=level.replace(/sky\/[\w-]+\.webp/g,url=>data('levels/'+url));
let shell=read('index.html').replace(/assets\/(?:ui\/[\w-]+\.webp|[\w-]+\.wav)/g,data);
assert.equal(shell.match(/frame\.src = (pre\.)?src;/g)?.length,2);
shell=shell.replace('</head>',()=>'<script>window.packedLevel='+JSON.stringify(level).replaceAll('<','\\u003c')+';</script></head>')
  .replace(/frame\.src = (pre\.)?src;/g,'frame.srcdoc = window.packedLevel;');
assert.ok(shell.includes('window.packedLevel='));
writeFileSync(process.argv[2]||'Galaxy-Boy-Astro-Girl.html',shell);
