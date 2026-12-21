"""Run with python tools/test.py checks/touch.py."""
errors=[]
mobile=b.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)
mobile.on("pageerror",lambda e: errors.append(str(e)))
mobile.goto(Path('index.html').resolve().as_uri())
mobile.wait_for_function('()=>ready')
mobile.set_default_timeout(6500)
assert not mobile.locator('#pause').is_visible()
assert not mobile.locator('#full').is_visible()
mobile.evaluate("""()=>{window.fullRequests=0;
 document.documentElement.requestFullscreen=()=>{fullRequests++;window.dispatchEvent(new Event('blur'))}
}""")
mobile.locator('#start').tap()
assert mobile.evaluate("mode==='guide' && profile.stats.starts===0")
mobile.locator('#leaveGuide').tap()
mobile.wait_for_function("()=>mode==='drive' && car.v>14")
assert mobile.evaluate("key.size===0 && throttleOpen() && $('hint').textContent.includes('自动加速')")
if len(sys.argv)>2:
    mobile.screenshot(path=sys.argv[2])
buttons=mobile.locator('#touch button')
assert buttons.evaluate_all('bs=>bs.map(b=>b.dataset.k)')==['ArrowLeft','ArrowRight','ArrowDown','Space']
left,right,brake,drift=[button.bounding_box() for button in buttons.all()]
assert brake['x']+brake['width']<drift['x']
scale=390/900
for box,expected in [(brake,(288,17,120,108)),(drift,(53,26,198,196))]:
    actual=(844-box['x']-box['width'],390-box['y']-box['height'],box['width'],box['height'])
    assert all(abs(px/scale-design)<1 for px,design in zip(actual,expected)),actual
rev=mobile.locator('#rev').bounding_box()
assert rev['y']+rev['height']<drift['y']

session=mobile.context.new_cdp_session(mobile)
def touch(*boxes):
    points=[dict(x=r['x']+r['width']/2,y=r['y']+r['height']/2,id=i) for i,r in enumerate(boxes)]
    session.send('Input.dispatchTouchEvent',dict(type='touchStart' if points else 'touchEnd',touchPoints=points))

touch(right,drift)
mobile.wait_for_function("()=>car.slip>.25 && car.steer>0 && key.size===2")
assert mobile.locator('#touch .active').count()==2
touch()
mobile.wait_for_function("()=>key.size===0")
touch(brake)
mobile.wait_for_function("()=>car.v===0 && car.brake && !throttleOpen()")
mobile.wait_for_timeout(200)
assert mobile.evaluate("car.v===0 && !$('call').textContent.includes('油门')")
touch()
mobile.wait_for_function("()=>car.v>3 && !car.brake")
touch(left)
mobile.wait_for_function("()=>car.steer<0")
session.send('Input.dispatchTouchEvent',dict(type='touchCancel',touchPoints=[]))
mobile.wait_for_function("()=>!key.size && !document.querySelector('#touch .active')")
mobile.locator('#pause').tap()
assert mobile.evaluate("mode==='pause'")
mobile.locator('#resume').tap()
mobile.wait_for_function("()=>mode==='drive' && throttleOpen()")
mobile.evaluate("()=>{$('full').click()}")
mobile.keyboard.press('f')
assert mobile.evaluate("fullRequests===0 && mode==='drive'")
for w,h in [(844,390),(932,430),(780,320),(640,360),(1024,768),(390,844),(844,390)]:
    mobile.set_viewport_size(dict(width=w,height=h))
    mobile.wait_for_function("""([w,h])=>{
        const r=C.getBoundingClientRect();
        return Math.abs(r.width-w)<1 && Math.abs(r.height-h)<1 && Math.abs(r.x)<1 && Math.abs(r.y)<1
    }""",arg=[w,h])
    for button in buttons.all():
        box=button.bounding_box()
        assert box['x']>=0 and box['y']>=0 and box['x']+box['width']<=w and box['y']+box['height']<=h
mobile.evaluate("()=>window.dispatchEvent(new Event('blur'))")
assert mobile.evaluate("mode==='pause'")
mobile.locator('#resume').tap()
mobile.wait_for_function("()=>mode==='drive'")
assert mobile.evaluate("""()=>{
 for(let i=0;i<60;i++)renderCar(Math.PI+i/60-.5,chaseTilt,0,i,0,.009);
 return chaseFrames.size<=38 && carImage.width===400
}""")
assert not errors,errors
mobile.close()

# Keyboard users must still accelerate manually.
ev("()=>{launch();setMode('drive')}")
p.wait_for_timeout(300)
assert ev("car.v===0 && !throttleOpen() && !touchControls.matches")
p.keyboard.down('w')
p.wait_for_function('()=>car.v>1')
p.keyboard.up('w')
assert ev('!throttleOpen()')
print('Mobile auto throttle, brake, drift, steering, cancellation, resume and desktop controls OK')

