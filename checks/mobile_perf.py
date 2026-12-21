"""Compare H5 builds with identical camera poses and simulated CPU pressure.
Usage: python checks/mobile_perf.py old.zip index.html
"""
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
import sys

def load(path):
    if path.suffix == '.zip':
        with ZipFile(path) as z:
            return z.read(next(name for name in z.namelist() if name.endswith('/index.html')))
    return path.read_bytes()

with sync_playwright() as engine:
    browser=engine.chromium.launch(channel='chrome')
    for path in map(Path,sys.argv[1:] or ['index.html']):
        html=load(path)
        p=browser.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)
        p.route('**/*',lambda route: route.fulfill(body=html,content_type='text/html; charset=utf-8'))
        p.add_init_script("""window.scheduleFrame=window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame=cb=>{if(cb.name!=='loop')return scheduleFrame(cb)}""")
        p.goto('https://game.test/')
        p.wait_for_function('()=>ready')
        session=p.context.new_cdp_session(p)
        session.send('Emulation.setCPUThrottlingRate',{'rate':4})
        print(path,flush=True)
        for course in range(3):
            result=p.evaluate("""async course=>{
              muted=true;profile.course=course;selectCourse(course);resetCar();setMode('drive');
              const frames=[],cost=[];
              let previous;
              for(let i=-20;i<=120;i++){
                const now=await new Promise(scheduleFrame);
                if(i>0)frames.push(now-previous);
                previous=now;
                const j=i+20;
                Object.assign(car,{d:60+j*.8,v:48,time:4+j/60,yaw:.082*sin(j*.08),steer:.52*sin(j*.08),spin:-j*1.32});
                clock=car.time;
                const start=performance.now();
                raceScene(1/60);
                if(i>=0&&i<120)cost.push(performance.now()-start)
              }
              const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
              return {fps:+(1000/avg(frames)).toFixed(1),ms:+avg(cost).toFixed(2),
                p95:+frames.sort((a,b)=>a-b)[113].toFixed(1),over33:frames.filter(t=>t>34).length}
            }""",course)
            print(course,result,flush=True)
        p.close()
    browser.close()
