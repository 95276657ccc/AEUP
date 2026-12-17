from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as engine:
    b=engine.chromium.launch(channel='chrome',headless=True)
    p=b.new_page(viewport={'width':1440,'height':810})
    p.on('pageerror',lambda err: print("ERR",err))
    p.on('console',lambda e:print(e.text))
    p.goto(Path('index.html').resolve().as_uri())
    p.wait_for_timeout(450)
    def snap(name):
        p.screenshot(path='checks/'+name+'.png')
    ev=p.evaluate
    if len(sys.argv)>1:
        exec(Path(sys.argv[1]).read_text('utf8'))
    else:
        snap('title')
        print(ev('''()=>{let t=performance.now();for(let i=0;i<40;i++)renderCar(3+.003*i,.35,0,.1*i,0,0);return (performance.now()-t)/40}'''))
    b.close()
