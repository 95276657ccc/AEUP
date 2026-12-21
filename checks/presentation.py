"""python tools/test.py checks/presentation.py — audio, finish, rewards and motion."""
from io import BytesIO
from PIL import Image

errors = []
p.on('pageerror', lambda error: errors.append(str(error)))
p.set_default_timeout(6500)
p.wait_for_function('()=>ready')
p.set_viewport_size(dict(width=1280, height=720))

def audible(scene):
    # Measure the music bus itself. Engine, countdown and reward effects bypass it.
    p.wait_for_function("s=>ac.state==='running' && track===s && step>0", arg=scene)
    peak = ev("""async () => {
        const source=bus, analyser=ac.createAnalyser(), samples=new Float32Array(4096);
        analyser.fftSize=samples.length;source.connect(analyser);
        let peak=0;
        for(let i=0;i<8;i++){
          await new Promise(resolve=>setTimeout(resolve,60));
          analyser.getFloatTimeDomainData(samples);
          for(const sample of samples)peak=max(peak,abs(sample))
        }
        source.disconnect(analyser);
        return peak
    }""")
    assert peak > .001, (scene, peak)
    print(scene, 'peak', round(peak, 4))

if ev("waitingForMusic()"):
    p.keyboard.press('b')
audible('title')
p.keyboard.press('t')
audible('tour')
p.locator('#toGarage').click()
audible('garage')
p.keyboard.press('Enter')
audible('count')
p.wait_for_function("()=>mode==='drive'")
audible('drive')
p.keyboard.press('Escape')
audible('pause')
p.keyboard.press('Enter')
assert ev("track==='drive' && driveStep>0")
p.keyboard.press('m')
p.wait_for_function("()=>!track && master.gain.value<.001")
p.keyboard.press('m')
assert ev("track==='drive'")

# Cross the line in one physics tick, with a previous PB and a nearly affordable car.
ev("""()=>{
 profile.coins=380;profile.done=true;
 profile.records[recordId()]={best:73.1,splits:[24.7,46.5,73.1],ghost:[]};syncRecord();
 Object.assign(car,{d:lengthM-.1,v:49,time:68.273,turns:12,top:53,drift:331,perfect:5,splits:[23,47]});
 update(1/120)
}""")
assert ev("""mode==='finish' && !finale.shown && $('lineTime').textContent===format(car.time)
 && JSON.parse(localStorage.getItem(slot)).coins===680 && profile.runs===1""")
crossing = ev('JSON.stringify([car,record,profile])')
audible('finish')
p.wait_for_function('()=>finale.shown && tally && !tally.last')
assert ev("!$('toward').classList.contains('affordable')")
p.wait_for_function('()=>!tally && finale.age>3.15')
ev("()=>{finish();revealResult()}")
assert ev('JSON.stringify([car,record,profile])') == crossing
assert ev("""$('gain').textContent==='+300' && $('collection').textContent.includes('可以入手')
 && $('compared').textContent.includes('4.819') && $('progress').textContent.includes('星港岭')
 && $('segments').querySelectorAll('.ahead').length===2 && $('segments').querySelectorAll('.behind').length===1""")
board = Image.new('RGB', (1280, 1440))
board.paste(Image.open(BytesIO(p.screenshot())))
p.locator('#nextGarage').click()
p.locator('#equip').click()
assert ev("delivery && !delivery.paint && profile.coins===20 && profile.ride===1")
p.wait_for_function("()=>clock-delivery.start>.52")
board.paste(Image.open(BytesIO(p.screenshot())), (0, 720))
board.save('checks/rewards.jpg', quality=93, subsampling=0)
p.keyboard.down('ArrowRight')
p.wait_for_function('()=>!delivery')
p.keyboard.up('ArrowRight')
ev("()=>{profile.coins=450;showFleet()}")
p.locator('#paint').click()
assert ev("delivery.paint && profile.coins===0 && profile.wearing[1]")
p.locator('#paint').click()
assert ev("!delivery && !profile.wearing[1] && profile.stats.buys===2")

# Practice, skip, instant restart and reduced motion must never resettle a race.
ev("""()=>{launch();Object.assign(car,{time:70,turns:4,d:lengthM,splits:[23,46]});finish()}""")
p.locator('#skip').click()
assert ev("""!bill.active && finale.shown && $('turnCount').textContent==='4' &&
 $('earnings').textContent.includes('还差 1 个弯') && !$('coins').offsetWidth && profile.coins===0""")
p.keyboard.press('Enter')
assert ev("mode==='count' && !finale && !tally")
ev("""()=>{Object.assign(car,{time:99,turns:5,hits:8,d:lengthM,splits:[33,66]});finish()}""")
p.keyboard.press('r')
assert ev("mode==='count' && !finale && profile.coins===120 && profile.stats.finishes===3")
p.emulate_media(reduced_motion='reduce')
p.reload()
p.wait_for_function('()=>ready')
ev("""()=>{launch();Object.assign(car,{time:89,turns:9,d:lengthM,splits:[29,60],drift:2134,perfect:32,hits:12});finish()}""")
assert ev("""reduced && finale.shown && !tally && $('gain').textContent==='+'+bill.total &&
 $('stats').scrollWidth<=$('stats').clientWidth && $('toward').getBoundingClientRect().bottom <
 $('nextActions').getBoundingClientRect().top""")

# Start a fresh page with music disabled. A garage purchase still needs sound.
p.keyboard.press('Escape')
if ev("waitingForMusic()"):
    p.locator('#radio').click()
    p.wait_for_function("()=>track==='title'")
p.keyboard.press('b')
p.reload()
p.wait_for_function('()=>ready')
p.locator('#showCar').click()
p.wait_for_function("()=>!!master && ac.state==='running' && !musicOn && !track")
assert not errors, errors
print('Scene transitions, score, delivery, skip, restart and reduced motion OK')
