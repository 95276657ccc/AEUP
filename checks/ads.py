"""Run with python checks/ads.py [H5 zip] [optional screenshot directory]."""
from pathlib import Path
import sys
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

archive = sys.argv[1] if len(sys.argv)>1 else 'dist/暮岭漂移-H5.zip'
with ZipFile(archive) as package:
    assert package.namelist()==['drift/index.html']
    game=package.read('drift/index.html')

mock="""()=>{
 window.testAd={
   creates:0,loads:0,shows:0,
   onClose(fn){this.close=fn}, offClose(fn){if(this.close===fn)this.close=null},
   onError(fn){this.fail=fn}, offError(fn){if(this.fail===fn)this.fail=null},
   load(){
     this.loads++;
     if(this.defer)return new Promise(resolve=>this.ready=resolve);
     if(this.rejectLoad)return Promise.reject({errno:'2004'});
     return Promise.resolve()
   },
   show(){
     this.shows++;
     if(this.rejectShow)throw {errCode:2004};
     return Promise.resolve()
   }
 };
 window.tap={createRewardedVideoAd(options){
   testAd.creates++;testAd.options=options;return testAd
 }}
}"""
race="""()=>{launch();setMode('drive');
 Object.assign(car,{turns:5,time:97,hits:4,splits:[34,68]});
 finish();return bill.offer}"""
errors=[]
with sync_playwright() as engine:
    b=engine.chromium.launch(channel='chrome')
    p=b.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True,reduced_motion='reduce')
    p.set_default_timeout(5000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('**/*',lambda r:r.fulfill(body=game,content_type='text/html; charset=utf-8'))
    p.goto('https://test.invalid/drift/index.html?trial=on')
    ev=p.evaluate
    def snap(name):
        if len(sys.argv)>2:
            p.screenshot(path=Path(sys.argv[2])/(name+'.png'))
    def reset():
        ev("()=>{profile=newProfile();profile.done=true;syncRecord();persist()}")
    def offer():
        assert not ev(race) and ev(race)
        assert ev("!$('trial').open&&$('sponsor').textContent.includes('完整观看广告')")
    def tap():
        p.locator('#sponsor').tap()
    p.wait_for_function('()=>ready')
    # This suite exercises settlement directly, after the pre-race tutorial.
    ev("rememberGuide()")
    assert not ev('localTrial') and not ev(race) and not ev(race)
    assert ev("!$('sponsor')&&profile.coins===240&&slot==='akina-tour-free-v1'")
    p.add_init_script('('+mock+')()')
    p.reload()
    p.wait_for_function('()=>ready')
    assert ev('profile.coins===240&&profile.runs===2')
    reset()
    ev('profile.coins=320')
    offer()
    assert ev("testAd.creates===0&&profile.coins===560&&$('sponsor').getBoundingClientRect().bottom<$('nextActions').getBoundingClientRect().top")
    snap('offer')
    tap()
    ev("$('sponsor').click()")
    p.keyboard.press('r')
    assert ev("""mode==='finish'&&testAd.creates===1&&testAd.shows===1&&testAd.loads===1&&
        testAd.options.orientation==='landscape'&&profile.coins===560&&profile.stats.opens===1""")
    p.wait_for_function('()=>master&&master.gain.value<.001')
    ev("()=>{window.late=testAd.close;late({isEnded:true});late({isEnded:true})}")
    p.wait_for_function('()=>master.gain.value>.25')
    assert ev("!rewardVideo.playing&&profile.coins===680&&profile.claims===1&&$('gain').textContent==='+240'")
    snap('reward')
    p.reload()
    p.wait_for_function('()=>ready')
    assert ev('profile.coins===680&&profile.claims===1')
    ev('garage()')
    p.locator('#fleet button').nth(1).tap()
    snap('garage')
    for i,price in [(1,660),(2,1320)]:
        ev("([i,n])=>{preview=i;profile.coins=n-1;showFleet();purchase(false)}",[i,price])
        assert ev("i=>!profile.owned[i]&&$('equip').disabled",i)
        ev("()=>{profile.coins++;showFleet()}")
        p.locator('#equip').tap()
        assert ev('i=>profile.owned[i]&&profile.coins===0',i)

    reset()
    for event in ['{isEnded:false}','{}','{isEnded:"true"}']:
        offer()
        before=ev('profile.coins')
        tap()
        ev("()=>{window.late=testAd.close;late("+event+");late({isEnded:true})}")
        assert ev("bill.choice==='cancel'&&profile.coins")==before
    for flag in ['rejectLoad','rejectShow','onError']:
        offer()
        before=ev('profile.coins')
        if flag!='onError':
            ev('k=>testAd[k]=true',flag)
        tap()
        if flag=='onError':
            ev("testAd.fail({errCode:'2004'})")
        else:
            ev('k=>testAd[k]=false',flag)
        assert ev("bill.choice==='empty'&&!$('frame').inert&&profile.coins")==before
    offer()
    ev("testAd.defer=true")
    before=ev('testAd.shows')
    tap()
    p.locator('#resume').tap()
    ev("()=>{testAd.ready();testAd.defer=false}")
    assert ev("mode==='count'&&testAd.shows")==before
    reset()
    for n in range(4):
        offer()
        tap()
        ev("late({isEnded:true})")
        assert ev('!bill.choice&&profile.claims')==n
        ev("testAd.close({isEnded:true})")
    assert not ev(race) and not ev(race)
    assert ev('profile.claims===4&&profile.coins===1680&&testAd.creates===1')
    reset()
    ev("""()=>{const original=window.setTimeout;
      window.setTimeout=(fn,ms,...args)=>{
        if(ms===10000||ms===180000){window.expire=fn;return}
        return original(fn,ms,...args)
      }}""")
    offer()
    ev('testAd.defer=true')
    before=ev('testAd.shows')
    tap()
    ev('()=>{expire();testAd.ready();testAd.defer=false}')
    assert ev("bill.choice==='empty'&&profile.coins===240&&testAd.shows")==before
    offer()
    tap()
    ev('expire()')
    assert ev("!rewardVideo.available()&&!$('frame').inert&&bill.choice==='empty'")
    ev('testAd.close({isEnded:true})')
    assert ev("rewardVideo.available()&&profile.claims===0&&profile.coins===480")
    assert not errors,errors
    print('H5 ZIP: touch, opt-in, audio, close, duplicate, errors, navigation, daily cap, prices and persistence OK')
    b.close()
