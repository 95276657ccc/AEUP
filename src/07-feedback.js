// The finish is already settled. Only the camera and a display pose continue past the line.
let finale=null,tally=null,delivery=null;
const smooth=t=>t*t*(3-2*t);
function beginFinale(){
 finale={age:0,shown:false};
 $('frame').classList.add('coasting');
 $('lineTime').textContent=format(car.time);
 $('resume').textContent='再跑一次';$('restart').style.display='none';
 setMode('finish');
 if(reduced)revealResult();
 else chime([60,67,72,76],.093)
}
function revealResult(){
 if(mode!=='finish'||finale.shown)return;
 finale.shown=true;finale.age=max(finale.age,1.45);
 $('frame').classList.remove('coasting');
 drawReceipt();
 chime(bill.active?(bill.pb||bill.first?[72,76,79,84]:[67,72,76]):[64,67],.065)
}
$('skip').onclick=revealResult;
function runout(dt){
 const f=finale;
 f.age+=dt;
 if(!f.shown&&f.age>=1.45)revealResult();
 // Integrate a linear coast analytically. Neither car nor the saved ghost changes.
 const t=reduced?1:sat(f.age/3.15),pan=reduced?1:smooth(sat((f.age-.37)/1.42));
 const distance=car.v*3.15*(t-.5*t*t);
 const pose={...car,d:car.d+distance,v:car.v*(1-t),spin:car.spin-distance/(profile.ride===2?.34:.32),
   pan:mix(car.pan,-4.1,pan),x:car.x*(1-pan),yaw:mix(car.yaw,-.73,pan),
   kick:0,boost:0,slip:0,steer:0,shake:0,brake:t>.16};
 if(!f.drawn||(!reduced&&!f.stopped))raceScene(dt,pose,pan);
 f.stopped=t===1;
 f.drawn=true;
 updateTally()
}
function startTally(price){
 const extra=bill.choice==='complete'?stipend:0;
 tally={price,amount:extra||bill.total,total:bill.total+extra,start:clock+(extra?0:.34),last:0};
 updateTally(reduced||!tally.amount)
}
function updateTally(instant=false){
 if(!tally)return;
 const {start,amount,total,price}=tally;
 const fraction=instant?1:sat((clock-start)/.81);
 const left=round(amount*(1-fraction)**2),wallet=profile.coins-left;
 $('gain').textContent='+'+(total-left);
 $('balance').textContent='余额　'+wallet+' 山币';
 const target=goal(wallet);
 $('toward').classList.toggle('affordable',!!target&&wallet>=price);
 $('collection').textContent=target||'车库已集齐　·　全车款及涂装';
 $('meter').firstElementChild.style.transform='scaleX('+(target?sat(wallet/price):1)+')';
 const tick=floor(fraction*8);
 if(!instant&&tick>tally.last){
   if(tick===8){
     chime(bill.opened||wallet>=price&&wallet-amount<price?[79,84,88]:[79,84],.064);
     $('coins').animate([{transform:'scale(1)'},{transform:'scale(1.09)'},{transform:'scale(1)'}],245)
   }else tone(830+tick*70,.083,990+tick*70,0,.116);
   tally.last=tick
 }
 if(fraction===1)tally=null
}
function deliver(paint,cost){
 delivery={start:clock,angle:turnAngle,paint};
 const el=$('delivery');
 el.querySelector('strong').textContent=(paint?'涂装入库　/　':'新车入库　/　')+(paint?fleet[preview].paint:fleet[preview].name);
 el.querySelector('span').textContent=(paint?'已装备':'已设为出战车辆')+'　·　−'+cost+' 山币';
 el.classList.add('live');
 if(!reduced)el.animate([{opacity:0,transform:'translateX(54px)'},{opacity:1,transform:'none'}],{duration:245,easing:'ease-out'});
 chime(paint?[72,76,79]:[60,67,72,76,79,84],.081)
}
function endDelivery(){
 delivery=null;$('delivery').classList.remove('live')
}
function spotlight(){
 const t=clock-delivery.start;
 if(t>=3.1){endDelivery();return}
 if(reduced)return;
 const alpha=sat(t*5)*sat(3-t);
 const tint=delivery.paint?'#4df9ff':'#ffb338';
 bloom(483,272,256,143,tint,.34*alpha);
 bloom(486,303,210,23,tint,.45*alpha);
 if(t<1.18){
   const p=1-(1-t/1.18)**3;
   turnAngle=delivery.angle+p*(delivery.paint?.52:1.53);
   for(let i=0;i<26;i++){
     const a=i*2.4,r=32+(118+i%5*26)*p;
     const x=483+cos(a)*r,y=255+sin(a)*r*.56+t*t*23;
     line(i%3?'#ffdc7a':'#fff7da',2,x,y,x+cos(a)*(1-p)*21,y+sin(a)*(1-p)*19)
   }
 }
}
