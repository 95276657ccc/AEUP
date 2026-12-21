// Keep UI units stable. Expand the road camera instead of stretching the car.
let widePad=0,viewPad=0,menuCarScale=1,ready=false;
function sizeScene(){
 const onRoad=['drive','count','pause','finish','guide'].includes(mode);
 viewPad=onRoad?widePad:0;
 if(C.width===800+2*viewPad)return;
 C.width=800+2*viewPad;
 g.imageSmoothingEnabled=false;
 g.translate(viewPad,0);
 if(mode==='guide')practice.dirty=true;
 if(ready&&mode==='pause')raceScene(0);
 if(mode==='finish'&&finale)finale.drawn=false
}
function resize(){
 const viewport=window.visualViewport;
 const width=viewport?.width||innerWidth,height=viewport?.height||innerHeight;
 const portrait=width<height,mobile=touchControls.matches;
 const w=max(width,height),h=min(width,height),scale=min(w/1600,h/900);
 if(!scale)return;
 const frame=$('frame'),transform=(portrait?'rotate(90deg) ':'')+'scale('+scale+')';
 const extraX=mobile?max(0,(w/scale-1600)/2):0,extraY=mobile?max(0,(h/scale-900)/2):0;
 // The menu background fills by cropping. Keep the vehicle inside the UI.
 menuCarScale=1/max(1+extraX/800,1+extraY/450);
 const safe=getComputedStyle(document.documentElement);
 const inset=edge=>(parseFloat(safe.getPropertyValue('--safe-'+edge))||0)/scale;
 const left=inset(portrait?'top':'left'),right=inset(portrait?'bottom':'right');
 frame.style.setProperty('--extra-x',extraX+'px');
 frame.style.setProperty('--extra-y',extraY+'px');
 frame.style.setProperty('--left-pad',max(65,left+16)+'px');
 frame.style.setProperty('--right-pad',max(53,right+16)+'px');
 frame.style.setProperty('--bottom-pad',max(0,inset(portrait?'left':'bottom')-10)+'px');
 frame.style.setProperty('--top-pad',max(40,inset(portrait?'right':'top')+8)+'px');
 $('summary').style.transform=$('trial').style.transform=transform;
 frame.style.transform='translate(-50%,-50%) '+transform;
 widePad=min(220,round(extraX/2));
 sizeScene()
}
window.addEventListener('resize',resize);
window.visualViewport?.addEventListener('resize',resize);
touchControls.addEventListener?.('change',()=>{
 if(mode==='guide'&&!touchControls.matches)home();
 resize()
});
resize();
let showGhost=true;
function readData(){
 loadTour();
 try{
   musicOn=localStorage.getItem('akina-bgm')!=='no';
   muted=localStorage.getItem('akina-muted')==='yes';
   showGhost=localStorage.getItem('akina-ghost')!=='no';
   if(localStorage.getItem('akina-motion'))reduced=localStorage.getItem('akina-motion')==='yes'
 }catch{}
}
function save(k,v){try{localStorage.setItem(k,v)}catch{}}
function waitingForMusic(){
 return musicOn&&!muted&&!!window.AudioContext&&ac?.state!=='running'
}
function music(){
 // The first press of B has the same effect as the "播放配乐" button.
 if(waitingForMusic()){audio();return}
 musicOn=!musicOn;save('akina-bgm',musicOn?'yes':'no');
 if(musicOn)audio();
 labels();mixSound();
 if(mode==='drive')notify('配乐 '+(musicOn?'开启':'关闭'))
}
$('music').onclick=$('radio').onclick=music;
function radioLabel(){
 const btn=$('radio'),waiting=waitingForMusic();
 btn.dataset.waiting=waiting;
 btn.setAttribute('aria-pressed',String(musicOn));
 btn.querySelector('span').textContent=waiting?'播放配乐':'配乐 '+(musicOn?'开':'关')
}
// A local file can autoplay on permissive browsers. Otherwise unlock on the first gesture,
// even with the score disabled so garage sound effects still work.
function wakeAudio(e){
 if(e.code==='KeyB'||e.code==='KeyM'||e.target.closest?.('#radio,#music,#sound'))return;
 if(!muted&&ac?.state!=='running')audio()
}
for(const event of ['keydown','pointerdown','touchend','click'])document.addEventListener(event,wakeAudio,true);
function labels(){
 clubLabels();radioLabel();
 $('music').textContent='背景配乐　'+(musicOn?'开':'关')+'　 B';
 document.querySelectorAll('.best').forEach(el=>el.textContent=best?format(best):'--:--.---');
 $('waves').style.display=muted?'none':'inline';$('mute').style.display=muted?'inline':'none';
 $('frame').classList.toggle('reduced',reduced);
 $('motion').textContent='减少动态效果　'+(reduced?'开':'关');
 $('ghostToggle').textContent='最佳成绩车影　'+(showGhost?'开':'关');
 $('ghostToggle').setAttribute('aria-pressed',String(showGhost))
}
function setMode(m){
 if(mode==='guide')clearGuide();
 if(mode==='finish'&&m!=='finish')rewardVideo.leave();
 if(m!=='finish'){finale=tally=null;$('frame').classList.remove('coasting')}
 if(m!=='garage')endDelivery();
 key.clear();document.querySelectorAll('#touch button').forEach(b=>b.classList.remove('active'));mode=m;$('frame').dataset.mode=m;
 sizeScene();document.activeElement?.blur();labels();mixSound()
}
function launch(){
 if(!ready||rewardVideo.playing)return;
 if($('trial').open||$('summary').open)return;
 if(touchControls.matches&&!profile.runs&&!guideSeen)return openGuide(false);
 profile.stats.starts++;
 if(profile.awaitStart){profile.awaitStart=false;profile.stats.after++}
 checkDay();persist();bill=null;
 audio();resetCar();accum=0;count=3;setMode('count');driveStep=0;tone(440,.19)
}
function pause(){
 if(!['drive','count'].includes(mode))return;
 previous=mode;setMode('pause');
 $('overline').textContent='PAUSED';$('status').textContent='比赛暂停';$('stats').textContent='顺弯转向 5 次可领完赛奖　·　漂移亮起加速提示后松手';
 $('resume').textContent='继续比赛';$('restart').style.display='flex'
}
function finish(){
 if(car.settled)return;
 settle(car);beginFinale()
}
function resume(){
 audio();
 if(mode==='pause')setMode(previous);
 else if(mode==='finish'&&!finale.shown)revealResult();
 else if(mode==='finish'||mode==='title'||mode==='garage')launch()
}
function home(){setMode('title')}
function garage(){if(!ready)return;turnAngle=.94;setMode('garage');openFleet()}
function sound(){muted=!muted;save('akina-muted',muted?'yes':'no');audio();labels();mixSound();if(!muted)tone(660,.12)}
// The mobile host owns its native window. Never hand a touch session over
// to requestFullscreen, which can suspend the embedded WebView.
async function full(){
 if(touchControls.matches||!document.fullscreenEnabled)return;
 try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else await document.documentElement.requestFullscreen()
 }catch{resize()}
}
$('start').onclick=launch;$('showCar').onclick=garage;$('sound').onclick=sound;$('full').onclick=full;
$('pause').onclick=pause;$('resume').onclick=resume;$('restart').onclick=launch;
$('motion').onclick=()=>{reduced=!reduced;save('akina-motion',reduced?'yes':'no');labels()};
$('ghostToggle').onclick=()=>{showGhost=!showGhost;save('akina-ghost',showGhost?'yes':'no');labels()};
document.querySelectorAll('.back').forEach(el=>el.onclick=home);
document.querySelector('.launch').onclick=launch;
let drag=null,hold=0;
const axis=e=>innerWidth<innerHeight?e.clientY:e.clientX;
$('garage').onpointerdown=e=>{
 if(e.target.closest('button'))return;
 endDelivery();
 drag=axis(e);$('garage').setPointerCapture(e.pointerId)
};
$('garage').onpointermove=e=>{if(drag!==null){turnAngle+=(axis(e)-drag)*.01;drag=axis(e);hold=4}};
$('garage').onlostpointercapture=()=>drag=null;
document.querySelectorAll('[data-k]').forEach(btn=>{
 btn.onpointerdown=e=>{
   if(btn.classList.contains('active'))return;
   btn.setPointerCapture(e.pointerId);key.add(btn.dataset.k);btn.classList.add('active')
 };
 btn.onpointercancel=()=>{if(mode==='guide')cancelGuideInput()};
 btn.onlostpointercapture=()=>{key.delete(btn.dataset.k);btn.classList.remove('active')}
});
window.addEventListener('keydown',e=>{
 if(rewardVideo.playing||$('trial').open||$('summary').open)return;
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 const code=e.code;
 if(e.target.tagName==='BUTTON'&&(code==='Enter'||code==='Space')&&e.target.matches(':focus-visible'))return;
 if(mode==='guide'){
   if(code==='Escape')$('leaveGuide').click();
   return
 }
 if(['Space','Enter','ArrowUp','ArrowLeft','ArrowRight','ArrowDown'].includes(code))e.preventDefault();
 key.add(code);if(e.repeat)return;
 if(code==='Enter'||(mode==='title'&&code==='Space'))resume();
 if(code==='KeyT'&&mode==='title')tour();
 if(code==='KeyG'&&mode==='title')garage();
 if(code==='KeyM')sound();
 if(code==='KeyB')music();
 if(code==='KeyF')full();
 if(code==='KeyR'&&!['garage','title','tour'].includes(mode))launch();
 if(code==='Escape'||code==='KeyP'){
   if(mode==='garage'||mode==='finish'||mode==='tour')home();else if(mode==='pause')resume();else pause()
 }
});
window.addEventListener('keyup',e=>key.delete(e.code));
function suspend(){key.clear();if(mode==='guide')pauseGuide();else pause()}
window.addEventListener('blur',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();mixSound()});
document.addEventListener('pointerup',e=>{if(e.target.closest('button'))e.target.closest('button').blur()});
let last=0,accum=0,lastMenuPaint=-Infinity;
function loop(now){
 let dt=min(.1,(now-last)/1000);last=now;clock+=dt;
 if(mode==='garage'||mode==='title'){
   let dir=+held('ArrowRight','KeyD')-held('ArrowLeft','KeyA');
   if(dir){endDelivery();turnAngle+=dir*dt*1.85;hold=4}
   hold=max(0,hold-dt);if(mode==="garage"&&!hold&&drag===null&&!reduced&&!delivery)turnAngle+=dt*.31;
   if(!touchControls.matches||mode==='garage'||now-lastMenuPaint>=32){
     title();lastMenuPaint=now
   }
 }else if(mode==='guide'){
   guideFrame(dt)
 }else if(mode==='finish'){
   runout(dt)
 }else if(mode==='drive'||mode==='count'){
   flash=max(0,flash-dt);
   if(mode==='count'){
     const prev=Math.ceil(count);count-=dt;
     if(count<=0){mode='drive';$('frame').dataset.mode=mode;startSignal()}
     else if(Math.ceil(count)<prev)tone(440,.19)
   }else{
     accum+=dt;
     while(accum>=1/120&&mode==='drive'){update(1/120);accum-=1/120}
   }
   raceScene(dt)
 }
 mixSound();requestAnimationFrame(loop)
}
readData();resetCar();labels();
setup().then(()=>{
 ready=true;last=performance.now();requestAnimationFrame(loop);
 if(musicOn&&window.AudioContext)audio();
 radioLabel()
})
