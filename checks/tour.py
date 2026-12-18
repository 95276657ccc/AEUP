"""Run with python tools/test.py checks/tour.py. Uses isolated browser contexts only."""
errors=[]
p.on('pageerror',lambda e:errors.append(str(e)))
p.set_default_timeout(5000)
p.wait_for_function('()=>ready')
url=p.url
def reload_game():
    p.reload()
    p.wait_for_function('()=>ready')

pilot="""()=>{launch();setMode('drive');key.add('ArrowUp');
for(let j=0;j<66000&&mode==='drive';j++){
 if(j%12===0){
   let {x,v,vx,d}=car,k=kappa(d+.19*v);
   const target=k*v*.268/.242-x*.18-vx*.058;
   const drift=Math.abs(k)>.014&&Math.abs(target)>.45&&Math.abs(x)<2.6;
   for(let [code,down] of [['ArrowLeft',target<-.38],['ArrowRight',target>.38],['Space',drift]])down?key.add(code):key.delete(code)
 }
 update(1/120)
}
return [car.time,car.hits,car.turns,bill.total,profile.coins,bill.offer,profile.wins]}"""
# Legacy PB migration, no rewards for simply holding down the throttle.
ev("""localStorage.setItem('akina86-v1',JSON.stringify({best:99,ghost:[[0,0,0]]}))""")
reload_game()
assert ev('best===99&&ghost.length===1')
for turn in ['','ArrowLeft']:
    ev("""turn=>{launch();setMode('drive');key.add('KeyW');key.add(turn);
    for(let i=0;i<30000&&mode==='drive';i++)update(1/120)}""",turn)
    assert ev("mode==='finish'&&profile.coins===0&&!bill.active&&!bill.offer")
assert ev('profile.runs===0')
assert not ev(pilot)[5]
assert ev("profile.runs===1&&unlocked(1)&&!unlocked(2)&&bill.first")
assert ev(pilot)[5]
assert ev("!bill.first&&bill.total===200&&profile.stats.offers===1")
before=ev("profile.coins")
p.locator('#sponsor').click()
p.keyboard.press('r')
assert ev("mode==='finish'&&$('trial').open")
p.locator('#complete').click()
ev("()=>{trialChoice('complete');finish()}")
assert ev("profile.coins")==before+120
p.locator('#nextGarage').click()
assert ev("preview===1")
p.locator('#equip').click()
assert ev('profile.ride===1&&best===0&&profile.coins')==before+120-600
reload_game()
assert ev("profile.owned[1]&&profile.ride===1&&profile.claims===1&&best===0")
p.keyboard.press('t')
p.locator('.route1').click()
assert ev("profile.course===1&&profile.stats.after===1&&mode==='count'")
assert not ev(pilot)[5]
assert ev('profile.wins[1]&&unlocked(2)')
p.locator('#nextTrack').click()
p.locator('.route2').click()
assert ev(pilot)[5]
assert ev("profile.wins.every(Boolean)&&Object.keys(profile.records).length===3")
for choice in ['cancel','empty']:
    amount=ev('profile.coins')
    p.locator('#sponsor').click()
    p.locator('#'+choice).click()
    assert ev("profile.coins")==amount
    assert not ev(pilot)[5]
    assert ev(pilot)[5]
assert ev("profile.stats.cancel===1&&profile.stats.empty===1")
p.locator('#sponsor').click()
p.keyboard.press("Escape")
assert ev("!$('trial').open&&bill.choice==='cancel'&&mode==='finish'")
# Isolate the daily limit from purchases by using slower bronze finishes.
bronze="""()=>{launch();setMode('drive');Object.assign(car,{turns:5,time:97,hits:4,splits:[34,68]});finish();return bill.offer}"""
ev("()=>{profile=newProfile();syncRecord();selectCourse(0);persist()}")
for n in range(4):
    assert not ev(bronze)
    assert ev(bronze)
    p.locator('#sponsor').click()
    p.locator('#complete').click()
    reload_game()
assert ev('profile.claims===4&&profile.coins===1440&&profile.runs===8')
assert not ev(bronze) and not ev(bronze)
ev('profile.day--')
assert ev(bronze) and ev("profile.claims===0")
p.locator('#nextGarage').click()
p.locator('#fleet button').nth(2).click()
p.locator('#equip').click()
p.locator('#previewPaint').click()
p.locator('#paint').click()
assert ev('profile.ride===2&&profile.paints[2]&&profile.wearing[2]&&profile.coins===150')
ev("persist()")
ev("localStorage.setItem(slot,'broken')")
reload_game()
assert ev("profile.ride===2&&profile.wearing[2]&&profile.coins===150&&$('saveNote').textContent.length>0")
ev('profile.coins=remainingCost();profile.lastOffer=0')
assert not ev(bronze)
ev("localStorage.setItem(slot,JSON.stringify({version:99}))")
reload_game()
assert not ev(bronze) and ev("lockedSave&&JSON.parse(localStorage.getItem(slot)).version===99")
# Control group from a separate slot. Buy every vehicle and paint with driving alone.
p.goto(url+'?trial=off')
p.wait_for_function('()=>ready')
assert ev('!localTrial&&profile.coins===0')
for n in range(27):
    assert not ev(bronze)
assert ev('profile.coins===3240&&unlocked(2)&&profile.claims===0')
ev('garage()')
for i in range(3):
    ev("""i=>{preview=i;purchase(false);purchase(true)}""",i)
assert ev("profile.coins===90&&remainingCost()===0&&goal()===''")
for i in range(3):
    for j in range(3):
        ev("""([i,j])=>{profile.ride=i;profile.course=j;selectCourse(j);syncRecord()}""",[i,j])
        result=ev(pilot)
        assert not result[5] and result[2]>=5 and result[6][j], (i,j,result)
reload_game()
assert ev('Object.keys(profile.records).length===9&&profile.stats.offers===0')
print('Control group: all cars, paints, routes, 9 records & rivals reachable without offers')
# Simulated touch, landscape and portrait, including dialog placement.
for w,h in [(844,390),(390,844)]:
    m=b.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
    m.on('pageerror',lambda e:errors.append(str(e)))
    m.set_default_timeout(5000)
    m.goto(url)
    m.wait_for_function('()=>ready')
    m.evaluate(pilot)
    m.evaluate(pilot)
    m.locator('#sponsor').tap()
    m.locator('#empty').tap()
    m.locator('#nextTrack').tap()
    m.locator('#review').tap()
    m.locator('#closeReview').tap()
    m.locator('.route1').tap()
    assert m.evaluate("mode==='count'&&profile.course===1")
    m.close()
assert not errors, errors
print('Tour, choices, frequency cap, persistence, recovery, rotation & touch OK')
