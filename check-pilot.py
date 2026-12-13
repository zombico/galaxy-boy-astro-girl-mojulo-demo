"""Run from the demo root with Python Playwright and Chromium installed."""
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright


def instrument(route):
    html = Path('levels/gba-level-first-0.html').read_text()
    marker = '  window.__mojCapture = {'
    assert html.count(marker) == 1
    route.fulfill(body=html.replace(marker, '  window.readInput = __readInput;\n' + marker),
                  content_type='text/html')


def check(browser, port, pilot):
    page = browser.new_page(viewport={'width': 1280, 'height': 720})
    errors = []
    page.on('pageerror', lambda e: (print(str(e)[:150],flush=True) if not errors else None, errors.append(str(e))))
    page.add_init_script("""window.pad = {index:0, connected:true, id:'Xbox 360 Controller',
      mapping:'standard', axes:[0,0,0,0], buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
      navigator.getGamepads = () => [pad];""")
    page.route('**/gba-level-first-0.html*', instrument)
    page.goto(f'http://127.0.0.1:{port}/levels/gba-level-first-0.html?room=combat&pilot={pilot}')
    page.wait_for_function('()=>window.__mojCapture?.ready && window.combatLab', timeout=90000)
    page.evaluate("""id=>{
      window.w = __mojCtrl.world;
      window.B = __mojBus.state;
      window.step = n => {while(n--) __mojCapture.step({dt:1/60,input:{},draw:false})};
      combatLab.select(id,0);
      step(3);
    }""", pilot)
    page.wait_for_function('()=>window.__mojHud?.state?.sm')
    page.evaluate('if(window.__mojMenuOpen) __mojHud.rt.close()')
    page.wait_for_function('()=>!window.__mojMenuOpen && !__mojHud.state.sm.ready')
    controls = page.evaluate("""()=>{
      readInput();
      function press(i) {
        pad.buttons[i]={pressed:true,value:1};
        const a=readInput();
        pad.buttons[i]={pressed:false,value:0};
        readInput();
        return a;
      }
      const move=a=>a.turn+a.strafe;
      pad.axes[0]=.9;
      const stick=move(readInput());
      pad.axes[0]=0;
      return [stick>.7,move(press(14))===-1,move(press(15))===1,
              !!press(0).jump,!!press(2).fire,!!press(7).fire,!!press(3).boost,!!press(6).boost];
    }""")
    assert all(controls), controls
    result = page.evaluate("""()=>{
      const p=w.byId[w.pilotId], d=w.camera.rule.zones[2].gantry[2];
      pad.buttons[2]={pressed:true,value:1};
      window.step = n => {while(n--) __mojCapture.step({dt:1/60,input:readInput(),draw:false})};
      step(64);
      p.transform.pos=[0,d.s0+d.pulse.offset+.5,d.top];
      p.vel=[0,0,0]; p.grounded=true;
      w.time=4.2*Math.ceil(w.time/4.2)+2.94;
      step(2);
      const start=B.vars.energy;
      step(10);
      combatLab.draw(null,2,16);
      return [p.id,p.lastHitBy,start,B.vars.energy,B.vars.lives];
    }""")
    assert result == [pilot, 'relay', 28, 24, 3], result
    page.wait_for_function('()=>__mojHud.state.sm.energy===24')
    assert '24 / 28' in page.locator('.pilot-hud').inner_text()
    gauge = page.locator('.pilot-hud aside meter').first
    if pilot.endswith('-full'):
        assert gauge.is_visible() and gauge.evaluate('m=>m.value') == 1/8
    else:
        assert not gauge.is_visible()
    if os.getenv('CAPTURE'):
        page.screenshot(path=f"{os.environ['CAPTURE']}/{pilot}.png")
    recovery = page.evaluate("""()=>{
      const p=w.byId[w.pilotId];
      const charge=()=>p.busterT || p.ssHold || 0;
      const saved=charge(), invincible=p.invincible;
      // Local API loss must neither fire nor build up extra charge.
      navigator.getGamepads=()=>{throw new DOMException('blocked','SecurityError')};
      step(18);
      const kept=charge();
      const replacement={...pad,index:2};
      navigator.getGamepads=()=>[null,null,replacement];
      step(2);
      const resumed=charge();
      pad.buttons[2]={pressed:false,value:0};
      step(1);
      const released=charge();
      const shot=p.lastShot?.charged;
      const cut=p.mvMove?.id || p.mvMove;
      // A second active strip contact inside the window must be harmless.
      const d=w.camera.rule.zones[2].gantry[2];
      function contact(){
        p._pulseHits={};
        p.transform.pos=[0,d.s0+d.pulse.offset+.5,d.top];
        p.vel=[0,0,0]; p.grounded=true;
        w.time=4.2*Math.ceil(w.time/4.2)+3.1;
        step(1);
        return [p.hits,p.invincible,p.mercyT,B.vars.energy];
      }
      const early=contact();
      step(35);
      const late=contact();
      return {saved,kept,resumed,released,invincible,early,late,shot,cut};
    }""")
    print(pilot, recovery, flush=True)
    assert recovery['invincible'] and recovery['early'][0] == 1 and recovery['late'][0] == 2
    if pilot != 'costar':
        assert recovery['saved'] == recovery['kept'] > 0
        assert recovery['resumed'] > recovery['kept'] and recovery['released'] == 0
    if pilot.startswith('hero'):
        assert recovery['shot']
    if pilot == 'costar-full':
        assert recovery['cut'] == 'saber-charged'
    # Isolate the lethal hit from the relay's cooldown.
    death = page.evaluate("""()=>{
      const p=w.byId[w.pilotId];
      B.vars.energy=4;
      p.hits++;
      step(180);
      return [B.vars.energy,B.vars.lives,p.transform.pos[2]>-100];
    }""")
    assert death == [28, 2, True], death
    assert not errors, errors
    print(pilot, 'pad, relay, HUD and respawn passed', flush=True)
    page.close()


with ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
                                 args=['--enable-unsafe-swiftshader', '--disable-gpu'])
    for pilot in ['costar-full', 'hero', 'costar', 'hero-full']:
        check(browser, server.server_port, pilot)
    browser.close()
    server.shutdown()
