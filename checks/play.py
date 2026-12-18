# Exercise the keyboard bindings and the real-time game over a complete course.
p.keyboard.press("Enter")
p.keyboard.down("ArrowUp")
p.wait_for_timeout(3390)
assert ev('mode')=='drive'
p.keyboard.press("Escape")
assert ev('mode')=='pause'
p.keyboard.up('ArrowUp')
snap('pause')
p.keyboard.press("Enter")
p.keyboard.down('ArrowUp')
ev("""()=>{window.pilot={frames:0,hits:0,boost:0,maxX:0,still:true};
let lastHit=0;
function control(){
  let {x,v,vx,d,slip,charge}=car,k=kappa(d+v*.19);
  let target=k*v*.268/.242-x*.18-vx*.058;
  let drift=Math.abs(k)>.014&&Math.abs(target)>.45&&Math.abs(x)<2.6;
  for(let [code,down] of [['ArrowLeft',target<-.38],['ArrowRight',target>.38],['Space',drift]]){
    if(held(code)!==down)window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
  }
  if(lastHit<car.hit)pilot.hits++;
  lastHit=car.hit;
  if(car.boost>0)pilot.boost++;
  pilot.maxX=Math.max(pilot.maxX,Math.abs(x));
  pilot.frames++;
  if(mode==='drive')requestAnimationFrame(control);
}
control()}""")
for d in [152,448,762,1032,1398,1580,1772,1856,2200,2970]:
    p.wait_for_function("d=>car.d>d",arg=d,timeout=38000)
    snap('run'+str(d))
p.wait_for_function("()=>mode==='finish'",timeout=10000)
p.wait_for_function("()=>finale.age>.35")
assert ev("!finale.shown && car.settled && JSON.parse(localStorage.getItem(slot)).coins===bill.total")
snap('coasting')
p.wait_for_function("()=>finale.shown && !tally && finale.age>3.15")
assert ev("$('status').textContent===format(car.time) && $('gain').textContent==='+'+bill.total")
snap('finish')
print(ev('({pilot,car,best,frames:record.length})'))
p.reload()
p.wait_for_function('()=>ready')
assert ev("best>0&&ghost.length>100")
p.keyboard.press("Enter")
p.wait_for_timeout(4800)
snap('ghost')
p.keyboard.press("r")
assert ev('mode==="count"&&car.d===0')
print("Completed keyboard drive, pause, PB persistence, restart")
