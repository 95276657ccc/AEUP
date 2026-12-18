function resize(){
 const portrait=innerWidth<innerHeight;
 const w=portrait?innerHeight:innerWidth,h=portrait?innerWidth:innerHeight;
 $('summary').style.transform=$('trial').style.transform=(portrait?'rotate(90deg) ':'')+'scale('+min(w/1600,h/900)+')';
 $('frame').style.transform='translate(-50%,-50%) '+(portrait?'rotate(90deg) ':'')+'scale('+min(w/1600,h/900)+')'
}
window.onresize=resize;resize();
function readData(){
 loadTour();
 try{
   musicOn=localStorage.getItem('akina-bgm')!=='no';
   muted=localStorage.getItem('akina-muted')==='yes';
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
 $('motion').textContent='减少动态效果　'+(reduced?'开':'关')
}
function setMode(m){
 if(m!=='finish'){finale=tally=null;$('frame').classList.remove('coasting')}
 if(m!=='garage')endDelivery();
 key.clear();document.querySelectorAll('#touch button').forEach(b=>b.classList.remove('active'));mode=m;$('frame').dataset.mode=m;
 document.activeElement?.blur();labels();mixSound()
}
let ready=false;
function launch(){
 if(!ready)return;
 if($('trial').open||$('summary').open)return;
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
async function full(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}}
$('start').onclick=launch;$('showCar').onclick=garage;$('sound').onclick=sound;$('full').onclick=full;
$('pause').onclick=pause;$('resume').onclick=resume;$('restart').onclick=launch;
$('motion').onclick=()=>{reduced=!reduced;save('akina-motion',reduced?'yes':'no');labels()};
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
 btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);key.add(btn.dataset.k);btn.classList.add('active')};
 btn.onlostpointercapture=()=>{key.delete(btn.dataset.k);btn.classList.remove('active')}
});
window.addEventListener('keydown',e=>{
 if($('trial').open||$('summary').open)return;
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 const code=e.code;
 if(e.target.tagName==='BUTTON'&&(code==='Enter'||code==='Space')&&e.target.matches(':focus-visible'))return;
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
window.addEventListener('blur',()=>{key.clear();pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();mixSound()});
document.addEventListener('pointerup',e=>{if(e.target.closest('button'))e.target.closest('button').blur()});
let last=0,accum=0;
function loop(now){
 let dt=min(.1,(now-last)/1000);last=now;clock+=dt;
 if(mode==='garage'||mode==='title'){
   let dir=+held('ArrowRight','KeyD')-held('ArrowLeft','KeyA');
   if(dir){endDelivery();turnAngle+=dir*dt*1.85;hold=4}
   hold=max(0,hold-dt);if(mode==="garage"&&!hold&&drag===null&&!reduced&&!delivery)turnAngle+=dt*.31;
   title()
 }else if(mode==='finish'){
   runout(dt)
 }else if(mode==='drive'||mode==='count'){
   flash=max(0,flash-dt);
   if(mode==='count'){
     const prev=Math.ceil(count);count-=dt;
     if(count<=0){mode='drive';$('frame').dataset.mode=mode;tone(880,.52)}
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
