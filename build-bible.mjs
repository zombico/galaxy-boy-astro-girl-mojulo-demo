import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
const repo=resolve(process.argv[2]||'../mojulo');
const url=path=>pathToFileURL(resolve(repo,'control',path)).href;
const {registerMojuloLoader}=await import(url('scripts/register-loader.mjs'));
await registerMojuloLoader();
const root='lib/graph/gameworld/';
// Until Studio lands on the gameplay branch, borrow just the book modules in memory.
if(!existsSync(resolve(repo,'control',root,'bible-studio.js'))){
  const rev='b8276ebededa9119db75788214482eb305a70e1e';
  const books=new Map(['bible-html','book-skin','bible-studio','script-book'].map(name=>{
    const file=root+name+'.js';
    return [url(file),execFileSync('git',['-C',repo,'show',rev+':control/'+file],{encoding:'utf8'})];
  }));
  registerHooks({
    resolve(s,c,next){if(s==='./bible-studio.js')return {url:url(root+'bible-studio.js'),shortCircuit:true};return next(s,c)},
    load(u,c,next){return books.has(u)?{format:'module',source:books.get(u),shortCircuit:true}:next(u,c)}
  });
}
const {platformerGame}=await import(url(root+'platformer-game.js'));
const {gameworldBibleHtml}=await import(url(root+'bible-html.js'));
const game={id:'gba',name:'Galaxy Boy & Astro Girl',...platformerGame({pole:'galaxy-boy'}).words,book:{layout:'studio',skin:'dispatch'}};
const [level]=Object.values(game.levels);
const zones=level.sidemap.zones;
const yard=zones.find(z=>z.panorama?.theme==='relay');
const campaign=JSON.parse(readFileSync('recipe/campaign.json'));
assert.equal(campaign.worlds.length,8);
assert.equal(campaign.opening.boss,level.sidemap.boss);
assert.equal(campaign.opening.mini,zones.find(z=>z.mini).mini);
const native=gameworldBibleHtml(game);
assert(native.includes('class="studio-index"') && native.includes('id="sidemaps"'));
console.log(native.length,zones.map(z=>z.place));
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const label=s=>esc(s.replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase()));
const picture=(file,caption)=>`<figure><img alt="${esc(caption)}" src="data:image/${file.endsWith('png')?'png':'jpeg'};base64,${readFileSync('docs/bible/'+file).toString('base64')}"><figcaption>${esc(caption)}</figcaption></figure>`;
const [entry,car,dock]=yard.gantry;
const {shuttle:q}=car,{pulse:p}=dock;
const cycle=['rest','warning','active','cool'];
const sum=cycle.reduce((a,k)=>a+p[k],0);
const insights={
  2:`<div class="folio-pair">${picture('Yard-Warning.jpg','In game  /  Astro Girl • warning')}${picture('Yard-Arc.jpg','In game  /  Galaxy Boy • active')}</div>
  <p>Shuttle • ${car.end-car.start} m wide · ${q.travel} m travel · ${q.seconds} s each way · ${q.dwell} s at each stop. The first rise from the launch deck is ${(car.rise-entry.rise).toFixed(2)} m.</p>
  <div class="folio-clock" aria-label="Relay cycle in seconds">${cycle.map(k=>`<span style="flex:${p[k]}">${k}<br>${p[k]} s</span>`).join('')}</div>
  <p>One cycle takes ${sum.toFixed(2)} s. The ${p.width} m strip leaves ${p.offset} m to land before it and ${(dock.end-dock.start-p.offset-p.width).toFixed(2)} m beyond it.</p>`,
  4:`<ol class="folio-grid">${zones.map(z=>`<li>${label(z.place.replace(/^the /,''))}</li>`).join('')}</ol>`,
  5:`<ol class="folio-grid roster">${campaign.worlds.map(w=>`<li><strong>${label(w.id)}</strong><br>${label(w.boss)}<br><small>${label(w.reward)}</small></li>`).join('')}</ol>`
};
// Bounds of the large side elevations in the 1536 × 1024 concept sheet.
const sheet=readFileSync('docs/bible/carriages.png');
assert.equal(sheet.readUInt32BE(16),1536);
assert.equal(sheet.readUInt32BE(20),1024);
const sheetURL='data:image/png;base64,'+sheet.toString('base64');
const studies=`<figure><img src="${sheetURL}" alt="Skimmer, Line Runner and Loadmaster side views with illustrative yard scenes"><figcaption>AY-02A / Concept art • vignette scale varies</figcaption></figure>
<figure><svg viewBox="0 0 1280 140" role="img" aria-label="Three equal-width painted deck silhouettes at the nominal camera scale" style="width:100%">
<defs><image id="ay-plate" width="1536" height="1024" href="${sheetURL}"/></defs>
${[[30,245,854,'Skimmer'],[44,506,660,'Line Runner'],[34,793,660,'Loadmaster']].map(([x,y,w,name],i)=>{
  const px=1280*(car.end-car.start)/23.751;
  return `<svg x="${(i+.5)*1280/3-px/2}" y="10" width="${px}" height="${[132,166,188][i]*px/w}" viewBox="${x} ${y} ${w} ${[132,166,188][i]}"><use href="#ay-plate"/></svg><text x="${(i+.5)*1280/3}" y="116" text-anchor="middle" fill="#acf9f4" font-size="24">${name}</text>`;
}).join('')}</svg><figcaption>Width study / A 4 m deck spans about 216 px in a 1280 px view at the nominal 23.751 m camera width. These are scaled illustrations.</figcaption></figure>`;
const blocks=readFileSync('GAME-BIBLE.md','utf8').split(/^## /m).slice(1);
const nav=blocks.map((b,i)=>`<a href="#folio-${i}">${esc(b.split('\n')[0].split(' / ')[1])}</a>`).join('');
const pages=blocks.map((b,i)=>{
  const [heading,...lines]=b.trim().split('\n');
  const copy=lines.filter(Boolean).map(line=>{
    const key=line.match(/^(?:AY|DR|BW)-\d+[A-Z]?/)?.[0];
    const pair=(a,b)=>`<div class="folio-pair">${picture(...a)}${picture(...b)}</div>`;
    const plate=key==='AY-03'?pair(['warn.jpg','Amber / Open circuit'],['arc.jpg','Closed circuit / 0.55 seconds']):
      key==='BW-01'?pair(['bthrow.jpg','Lift / Watch the clamps'],['bjump.jpg','Release / Run under the rock']):
      key==='BW-02'?picture('bopen.jpg','Open conduit / 1.6 seconds'):
      key==='BW-03'?pair(['bcut.jpg','Counter / First hit'],['bclose.jpg','Amber / Back away']):
      key==='DR-01'?picture('lock.jpg','Drake / Bait the strike'):
      key==='DR-02'?pair(['escape.jpg','Move during the warning'],['window.jpg','Cyan / Approach the lowered head']):
      key==='AY-02'?picture('dock.png','Scene 01  /  Boarding and discharge • proportions illustrative'):
      key==='AY-02A'?studies:
      key==='AY-02B'?`<div class="folio-pair"><figure><svg viewBox="25 390 688 288" style="width:100%"><use href="#ay-plate"/></svg><figcaption>B / Painted reference</figcaption></figure>
      <figure><svg viewBox="85 135 1270 530" style="width:100%"><image width="1440" height="810" href="data:image/jpeg;base64,${readFileSync('docs/bible/runner.jpg').toString('base64')}"/></svg><figcaption>AY-02B / Rendered geometry</figcaption></figure></div>
      <div class="folio-pair">${picture('Astro-Runner.jpg','Astro Girl / Outbound')}${picture('Galaxy-Runner.jpg','Galaxy Boy / Returning')}</div>
      ${picture('Yard-Scale.jpg','Full camera width / Scripted ride without enemies')}`: key==='AY-02C'?`<div class="folio-pair">${picture('load.jpg','Astro Girl / First landing')}${picture('brake.jpg','Galaxy Boy / Far stop')}</div>`: key==='AY-02D'?picture('relay-hit.jpg','Powered Astro Girl / One relay hit, one eighth of Crush'):key==='AY-02F'?`<div class="folio-pair">${picture('cell.png','Lower roof / 24 HP')}${picture('renew.png','On contact / 28 HP')}</div>`:key==='AY-04'?picture('roof.png','Scene 02  /  Lower recovery route • step placement under review'):'';
    return `<p${key?' id="'+key+'"':''}>${esc(line)}</p>`+(key==='AY-01'?insights[2]:'')+plate;
  }).join('');
  return `<section id="folio-${i}"><h2>${esc(heading)}</h2>${copy}${i===2?'':insights[i]||''}</section>`;
}).join('');
const intro=`<article class="folio"><header><small>GBA  /  WORLD 00  /  DESIGN REVIEW 09</small><h1>Galaxy Boy &amp; Astro Girl</h1><strong>Relay City  /  Antenna Yard</strong></header>
<nav>${nav}<a href="#cover">Studio report ↘</a><a href="#sidemaps">Level map ↘</a></nav>${pages}</article>`;
const css=`<style>
.folio{background:#091528;color:#edf6ff;padding:clamp(13px,3vw,38px);font:16px/1.55 system-ui,sans-serif}
.folio header{border-left:5px solid #72ffed;padding:16px 4%;background:linear-gradient(115deg,#152f52,#091528)}
.folio h1,.folio h2{color:#f4f9ff;font:bold clamp(24px,4vw,54px)/1.08 system-ui;margin:12px 0;letter-spacing:-.035em}
.folio h2{font-size:clamp(22px,3vw,34px)}.folio small,.folio figcaption,.folio header strong{color:#72ffed;font:700 13px/1.6 monospace}
.folio p{max-width:78ch;color:#d3e2ef;margin:16px 0}.folio nav{display:flex;gap:9px 20px;flex-wrap:wrap;margin:24px 0}
.folio nav a{color:#82f4ff;font:600 14px system-ui}.folio section{border-top:1px solid #355174;padding:20px 0;scroll-margin-top:16px}
.folio figure{margin:15px 0}.folio img{width:100%;display:block;margin-bottom:6px}
.folio-grid,.folio-pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:12px;padding:0}
.folio-grid li{background:#152942;padding:12px;list-style:decimal-leading-zero inside}.folio-grid li::marker{color:#74ebf5;font:13px monospace}
.folio-clock{display:flex;text-align:center;color:#071225;font:bold 13px/1.6 monospace;text-transform:uppercase;gap:3px;flex-wrap:wrap}
.folio-clock span{min-width:65px;padding:9px 0;background:#7ed5df}.folio-clock span:nth-child(2){background:#ffcd66}.folio-clock span:nth-child(3){background:#ff9082}
@media screen and (max-width:700px){.bible-studio .side-level,.bible-studio #sidemaps{min-width:0;max-width:100%;overflow-x:auto}.bible-studio .side-level table{display:block;overflow-x:auto}.bible-studio .side-plate{overflow-x:auto}}
@media print{.folio figure,.folio li{break-inside:avoid}.folio *{color:black!important}.folio nav{display:none}}
</style>`;
const html=native.replace('</head>',()=>css+'</head>').replace('<div class="mast">',()=>intro+'<div class="mast">');
assert(html.includes('id="AY-04"'));
writeFileSync(process.argv[3]||'Relay-City-Bible.html',html);
