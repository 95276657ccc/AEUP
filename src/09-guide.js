// The first three bends are a separate rolling lesson on the selected course.
// Movement, steering, brake force and drift release all use update() at 120 Hz.
const guideKey=slot+'-guide-v2';
let guideSeen=false,practice;
try{guideSeen=localStorage.getItem(guideKey)==='yes'}catch{}
const pads=Array.from(document.querySelectorAll('#touch button'));
for(const pad of pads){
 const tip=document.createElement('span');
 tip.className='cue';tip.setAttribute('aria-hidden','true');pad.append(tip)
}
function rememberGuide(){
 guideSeen=true;save(guideKey,'yes')
}
function openGuide(replay){
 if(!ready)return;
 resetCar();car.v=12;driveStep=0;accum=0;
 practice={replay,paused:false,step:1,turnMetres:0,braked:false,rate:1,tries:0};
 setMode('guide');
 hudText('leaveGuide',replay?'返回主菜单':'跳过引导  ›');
 $('leaveGuide').hidden=false;
 $('guide').classList.remove('paused','cleared');
 guideHud()
}
function clearGuide(){
 for(const pad of pads)pad.querySelector('.cue').textContent='';
 $('touch').classList.remove('perfect');
 practice=null
}
function cancelGuideInput(){
 key.clear();
 for(const pad of pads)pad.classList.remove('active');
 car.charge=0;car.charged=false
}
function pauseGuide(){
 if(practice.step===4)return;
 cancelGuideInput();practice.paused=true;
 $('guide').classList.add('paused')
}
$('guidePause').onclick=pauseGuide;
$('guideResume').onclick=()=>{
 practice.paused=false;
 $('guide').classList.remove('paused')
};
$('learn').onclick=()=>openGuide(true);
$('leaveGuide').onclick=()=>{
 if(practice.replay)return home();
 rememberGuide();launch()
};
$('guideStart').onclick=launch;

function retryBend(){
 const p=practice;
 cancelGuideInput();resetCar();
 car.d=bends[p.step-1][0]-(p.step===2?90:55);
 car.v=p.step===2?32:24;
 p.turnMetres=0;p.braked=false;p.tries++;p.rate=.65;
 p.retryUntil=car.time+.9;
 tone(360,.17,290)
}
function advanceLesson(){
 const p=practice;
 p.step++;p.turnMetres=0;p.retryUntil=0;
 cancelGuideInput();
 if(p.step===4){
   p.coastAt=car.time+max(.9,car.boost);rememberGuide();$('leaveGuide').hidden=!p.replay
 }else chime([72,76],.075)
}
function guideTick(dt){
 const p=practice,c=car;
 if(p.step===4){
   if(c.time>=p.coastAt){
     c.v=max(0,c.v-32*dt);
     if(c.v===0){p.stopped=true;$('guide').classList.add('cleared');chime([72,76,79],.08);return}
   }
   update(dt);return
 }
 const [start,end,r]=bends[p.step-1],dir=Math.sign(r);
 const before=c.d,speed=c.v,boosts=c.boosts;
 if(p.step===3&&before<start){c.charge=0;c.charged=false}
 update(dt);
 if(p.step===2&&!p.braked){
   // Count a real deceleration in the approach, never a tap at rest.
   if(c.brake&&speed>80/3.6&&c.v<=80/3.6){
     p.braked=true;tone(740,.10,920)
   }else if(c.d>start+16)retryBend();
   return
 }
 if(p.step<=2){
   const target=p.step===1?9:6;
   if(dir*kappa(before)>.006&&dir*c.steer>.18&&held(dir>0?'ArrowRight':'ArrowLeft')){
     const done=p.turnMetres>=target;
     p.turnMetres+=c.d-before;
     if(!done&&p.turnMetres>=target)tone(620,.12,910)
   }
   if(c.d>=end-20&&p.turnMetres>=target)advanceLesson();
   else if(c.d>=end-6)retryBend()
 }else{
   // The driving model alone decides whether the release earned a boost.
   if(c.boosts>boosts&&c.lastTurn===2&&c.d<=end+10)advanceLesson();
   else if(c.d>=end+10)retryBend()
 }
}
function guideFrame(dt){
 const p=practice;
 if(!p.paused&&!p.stopped){
   const [start,end]=bends[min(p.step,3)-1];
   const focus=(p.step===2&&!p.braked)||(car.d>start-18&&car.d<end+10&&p.step<4);
   const rate=focus?(p.step===3?.53:.65):1;
   p.rate=approach(p.rate,rate,5,dt);
   accum+=dt*p.rate;
   while(accum>=1/120&&!p.stopped){
     guideTick(1/120);accum-=1/120
   }
   guideHud();p.dirty=true
 }
 if(p.dirty){raceScene(p.paused?0:dt*p.rate);p.dirty=false}
}
function guideHud(){
 const p=practice,c=car,n=p.step;
 const [start,end,r]=bends[min(n,3)-1],right=r>0,side=right?'右':'左',turn=right?'ArrowRight':'ArrowLeft';
 const metres=max(0,Math.ceil((start-c.d)/5)*5),speed=round(c.v*3.6);
 const arrow=right?'↱':'↰',target=n===1?9:6;
 const ready=c.d>=start&&Math.sign(r)*kappa(c.d)>.006;
 const sweet=c.charged&&c.d>=end-17&&c.d<=end+10&&abs(c.x)<3.5&&!c.brake;
 $('touch').classList.toggle('perfect',sweet);
 if($('guide').dataset.step!==String(n)){
   $('guide').dataset.step=n;
   $('guideStep').querySelector('span').textContent=n===4?'完成':'0'+n+' / 03'
 }
 hudText('speed',speed);hudText('gear',gear());
 $('rev').firstElementChild.style.width=round(rpm()*100)+'%';
 function tell(sign,action,tip,bar=0,steer='',brake='',drift=''){
   hudText('guideSign',sign);hudText('guideAction',action);hudText('guideTip',tip);
   $('guideMeter').style.transform='scaleX('+sat(bar)+')';
   for(const pad of pads){
     const k=pad.dataset.k,el=pad.querySelector('.cue');
     const cue=k===turn?steer:k==='ArrowDown'?brake:k==='Space'?drift:'';
     if(el.textContent!==cue)el.textContent=cue
   }
 }
 if(n===4)return tell('✓',p.stopped?'训练完成':c.perfect?'完美出弯！':'出弯加速！',
   p.stopped?'正赛中顺向转过 5 个不同的弯，冲线得 '+stipend+' 山币':'漂移键变青时松手，可以获得更久的加速',1);
 if(c.brake&&(p.braked||c.v<80/3.6))return tell('✓','松开刹车',side+'弯在前方，松手恢复自动加速',1,'','松开');
 if(c.time<p.retryUntil)return tell(arrow,'再练一次',n===1?'进入弯道后再按方向键':n===2?'先刹到 80 km/h，再顺弯转向':'在弯中蓄力，听到提示音就松开漂移');
 if(n===2&&!p.braked)return tell('!','刹到 80 km/h','前方'+side+'弯，按住刹车减速，达标后松开',
   (32-c.v)/(32-80/3.6),'','刹车');
 if(n<=2&&p.turnMetres>=target)return tell('✓',n===1?'转向成功':'减速过弯成功',
   n===1?'松开方向，下个弯前练习刹车':'松开方向，下个弯练习双指漂移',1,held(turn)?'松开':'');
 if(n===3&&c.charged)return tell(arrow,'松开漂移键！',sweet?'现在松手，完美出弯':'蓄力已满，松开漂移键触发加速',1,'','','松开');
 if(!ready&&c.d<start+20)return tell(arrow,metres?metres+' 米后'+side+'转':'准备'+side+'转',
   n===1?'赛车自动加速，进弯后跟着箭头转向':n===2?'减速完成，进弯后轻按'+side+'键':'进弯后，同时按住'+side+'键和漂移键');
 if(n===3)return tell(arrow,'按住'+side+'键和漂移键','顺弯漂移蓄力，进度条满后松手',
   c.charge/fleet[profile.ride].chargeTime,'按住','','按住');
 tell(arrow,'向'+side+'转弯','短按'+side+'键调整路线，进度条满后松手',p.turnMetres/target,'转向')
}
