"""Run python checks/guide.py <H5 zip> [screenshot directory]."""
from pathlib import Path
import sys
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

with ZipFile(sys.argv[1]) as archive:
    game = archive.read('drift/index.html')

with sync_playwright() as engine:
    browser = engine.chromium.launch(channel='chrome')
    p = browser.new_page(viewport=dict(width=844, height=390), has_touch=True, is_mobile=True)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    p.set_default_timeout(6000)
    p.route('**/*', lambda r: r.fulfill(body=game, content_type='text/html; charset=utf-8'))
    session = p.context.new_cdp_session(p)
    ev = p.evaluate

    def load():
        p.goto('https://test.invalid/drift/index.html')
        p.wait_for_function('()=>ready')

    def snap(name):
        if len(sys.argv) > 2:
            p.screenshot(path=Path(sys.argv[2]) / (name + '.png'))

    def tap(selector):
        p.locator(selector).tap()

    def press(*keys):
        points = []
        for i, k in enumerate(keys):
            r = p.locator('[data-k=' + k + ']').bounding_box()
            points.append(dict(x=r['x']+r['width']/2, y=r['y']+r['height']/2, id=i))
        session.send('Input.dispatchTouchEvent', dict(type='touchStart' if keys else 'touchEnd', touchPoints=points))

    load()
    tap('#start')
    assert ev("mode==='guide' && practice.step===1 && !guideSeen")
    tap('[data-k=ArrowLeft]')
    assert ev("practice.step===1")
    for w, h in [(640,360),(780,320),(1024,768),(390,844),(844,390)]:
        p.set_viewport_size(dict(width=w, height=h))
        p.wait_for_function("""([w,h])=>{
            let r=C.getBoundingClientRect();
            return Math.abs(r.width-w)<1 && Math.abs(r.height-h)<1
        }""", arg=[w,h])
        for el in p.locator('#leaveGuide,#coach,#touch button').all():
            r = el.bounding_box()
            assert r['x']>=0 and r['y']>=0 and r['x']+r['width']<=w and r['y']+r['height']<=h
        snap('turn'+str(w))
    def wait(condition):
        p.wait_for_function('()=>'+condition, timeout=13000)
    wait('car.d>110')
    assert ev("car.v>20 && car.time>2 && !practice.turnMetres")
    snap('enter')
    tap('#guidePause')
    distance = ev('car.d')
    p.wait_for_timeout(250)
    assert ev('car.d') == distance
    tap('#guideResume')
    press('ArrowRight')
    wait('practice.turnMetres>=9')
    press()
    snap('steer')
    wait('practice.step===2')
    snap('brake')
    press('ArrowDown')
    wait('practice.braked')
    assert ev('car.v*3.6<=80')
    press()
    wait('car.d>290')
    press('ArrowLeft')
    wait('practice.turnMetres>=6')
    press()
    wait('practice.step===3')
    wait('car.d>438')
    snap('slide')
    press('ArrowRight','Space')
    wait('car.charge>0')
    session.send('Input.dispatchTouchEvent', dict(type='touchCancel', touchPoints=[]))
    assert ev("!key.size && !car.charge && practice.step===3")
    press('ArrowRight','Space')
    wait('car.charged')
    ev("window.dispatchEvent(new Event('blur'))")
    press()
    assert ev("!key.size && !car.charge && practice.step===3 && practice.paused")
    tap('#guideResume')
    press('ArrowRight','Space')
    wait("$('touch').classList.contains('perfect')")
    snap('charged')
    press()
    wait('practice.step===4')
    assert ev("!profile.stats.starts && !profile.coins && car.d>480 && car.boosts===1 && !record.length")
    wait("car.v>35")
    snap('boost')
    wait('practice.stopped')
    print(ev("({distance:car.d,turns:car.turns,drift:car.drift,perfect:car.perfect,retries:practice.tries})"))
    assert ev("!practice.tries && car.turns===3")
    snap('cleared')
    tap('#guideStart')
    assert ev("mode==='count' && profile.stats.starts===1 && !key.size && guideSeen && !car.time && !car.d")
    assert p.locator('#touch button:visible').count()==4
    p.wait_for_function("()=>mode==='drive' && car.v>15")
    press('ArrowRight','Space')
    p.wait_for_function('()=>car.slip>.3 && car.steer>0')
    press()
    snap('racing')
    load()
    tap('#start')
    assert ev("mode==='count' && profile.stats.starts===2")
    ev('localStorage.clear()')
    load()
    tap('#showCar')
    tap('.launch')
    tap('#leaveGuide')
    load()
    tap('#choose')
    tap('.route0')
    assert ev("mode==='count' && profile.stats.starts===2")
    ev("()=>{localStorage.removeItem(guideKey);profile.runs=2;profile.course=1;persist()}")
    load()
    tap('#start')
    assert ev("mode==='count' && !guideSeen")
    load()
    tap('#learn')
    assert ev("bends[0][2]<0 && practice.replay")
    snap('harbor')
    tap('[data-k=ArrowLeft]')
    assert ev("practice.step===1 && !practice.turnMetres")
    tap('#leaveGuide')
    assert ev("mode==='title' && profile.runs===2 && profile.stats.starts===3")
    # Miss each checkpoint once. The preceding bends must stay completed.
    for route in range(3):
        result = ev("""i=>{
          selectCourse(i);profile.course=i;profile.ride=i;openGuide(true);
          const run=practice;
          for(let j=0;j<16000&&!run.stopped;j++){
            const step=run.step;
            key.clear();
            if(step<=3 && run.tries>=step){
              const [start,end,r]=bends[step-1];
              if(step===2&&!run.braked)key.add('ArrowDown');
              if(car.d>start+14&&car.d<end-13){
                key.add(r>0?'ArrowRight':'ArrowLeft');
                if(step===3)key.add('Space')
              }
            }
            guideTick(1/120)
          }
          const out=[run.step,run.tries,!!run.stopped,car.boosts,profile.stats.starts];
          home();return out
        }""", route)
        assert result == [4,3,True,1,3], (route,result)
    assert not errors, errors
    print('Guide ZIP OK: rotation, multi-touch, cancel, blur, race controls, reload, skip, replay and existing saves')
    browser.close()
