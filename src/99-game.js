function resize(){
 const portrait=innerWidth<innerHeight;
 const w=portrait?innerHeight:innerWidth,h=portrait?innerWidth:innerHeight;
 $('frame').style.transform='translate(-50%,-50%) '+(portrait?'rotate(90deg) ':'')+'scale('+min(w/1600,h/900)+')'
}
window.onresize=resize;resize();
function readData(){
 try{
   let s=JSON.parse(localStorage.getItem('akina86-v1'));
   if(s&&Number.isFinite(s.best)){best=s.best;ghost=s.ghost||[]}
   musicOn=localStorage.getItem('akina-bgm')!=='no';
   muted=localStorage.getItem('akina-muted')==='yes';
   if(localStorage.getItem('akina-motion'))reduced=localStorage.getItem('akina-motion')==='yes'
 }catch{}
}
function save(k,v){try{localStorage.setItem(k,v)}catch{}}
function music(){
 musicOn=!musicOn;save('akina-bgm',musicOn?'yes':'no');labels();
 if(mode==='drive')notify('配乐 '+(musicOn?'开启':'关闭'))
}
$('music').onclick=music;
function labels(){
 $('music').textContent='比赛配乐　'+(musicOn?'开':'关')+'　 B';
 document.querySelectorAll('.best').forEach(el=>el.textContent=best?format(best):'--:--.---');
 $('waves').style.display=muted?'none':'inline';$('mute').style.display=muted?'inline':'none';
 $('motion').textContent='减少镜头晃动　'+(reduced?'开':'关')
}
function setMode(m){
 key.clear();document.querySelectorAll('#touch button').forEach(b=>b.classList.remove('active'));mode=m;$('frame').dataset.mode=m;
 document.activeElement?.blur();labels();mixSound()
}
let ready=false;
function launch(){
 if(!ready)return;
 audio();resetCar();accum=0;count=3;setMode('count');tone(440,.19)
}
function pause(){
 if(!['drive','count'].includes(mode))return;
 previous=mode;setMode('pause');
 $('overline').textContent='PAUSED';$('status').textContent='比赛暂停';$('stats').textContent='W 加速　 S 刹车　 A / D 转向　 空格漂移';
 $('resume').textContent='继续比赛';$('restart').style.display='flex'
}
function finish(){
 const c=car, pb=!best||c.time<best;oldBest=best;
 if(pb){best=c.time;ghost=record;save('akina86-v1',JSON.stringify({best,ghost}))}
 setMode('finish');tone(659,.41,988);
 $('overline').textContent=(pb?'NEW BEST   /   ':'FINISH   /   ')+(c.time<79?'金牌':c.time<92?'银牌':'铜牌');
 $('status').textContent=format(c.time);
 $('stats').textContent='极速 '+round(c.top*3.6)+' km/h　 ·　 漂移 '+round(c.drift)+' m　 ·　 '+(oldBest?'上次最佳 '+format(oldBest):'金牌目标 01:19.000');
 $('resume').textContent='再跑一次';$('restart').style.display='none'
}
function resume(){
 audio();
 if(mode==='pause')setMode(previous);
 else if(mode==='finish'||mode==='title'||mode==='garage')launch()
}
function home(){setMode('title')}
function garage(){if(!ready)return;turnAngle=.94;setMode('garage')}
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
 drag=axis(e);$('garage').setPointerCapture(e.pointerId)
};
$('garage').onpointermove=e=>{if(drag!==null){turnAngle+=(axis(e)-drag)*.01;drag=axis(e);hold=4}};
$('garage').onlostpointercapture=()=>drag=null;
document.querySelectorAll('[data-k]').forEach(btn=>{
 btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);key.add(btn.dataset.k);btn.classList.add('active')};
 btn.onlostpointercapture=()=>{key.delete(btn.dataset.k);btn.classList.remove('active')}
});
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 const code=e.code;
 if(e.target.tagName==='BUTTON'&&(code==='Enter'||code==='Space')&&e.target.matches(':focus-visible'))return;
 if(['Space','Enter','ArrowUp','ArrowLeft','ArrowRight','ArrowDown'].includes(code))e.preventDefault();
 key.add(code);if(e.repeat)return;
 if(code==='Enter'||(mode==='title'&&code==='Space'))resume();
 if(code==='KeyG'&&mode==='title')garage();
 if(code==='KeyM')sound();
 if(code==='KeyB')music();
 if(code==='KeyF')full();
 if(code==='KeyR'&&!['garage','title'].includes(mode))launch();
 if(code==='Escape'||code==='KeyP'){
   if(mode==='garage'||mode==='finish')home();else if(mode==='pause')resume();else pause()
 }
});
window.addEventListener('keyup',e=>key.delete(e.code));
window.addEventListener('blur',()=>{key.clear();pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
document.addEventListener('pointerup',e=>{if(e.target.closest('button'))e.target.closest('button').blur()});
let last=0,accum=0;
function loop(now){
 let dt=min(.1,(now-last)/1000);last=now;clock+=dt;
 if(mode==='garage'||mode==='title'){
   let dir=+held('ArrowRight','KeyD')-held('ArrowLeft','KeyA');
   if(dir){turnAngle+=dir*dt*1.85;hold=4}
   hold=max(0,hold-dt);if(mode==="garage"&&!hold&&drag===null&&!reduced)turnAngle+=dt*.31;
   title()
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
setup().then(()=>{ready=true;last=performance.now();requestAnimationFrame(loop)})
