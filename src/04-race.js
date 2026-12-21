let car, smoke=[],skids=[], count=0, previous, best=0,flash=0, notice='', ghost=[], record=[], oldBest;
const key=new Set(),held=(...a)=>a.some(k=>key.has(k));
// Use the same input mode as the on-screen controls, including in WebViews.
const touchControls=matchMedia('(pointer:coarse)');
function throttleOpen(){
 return (touchControls.matches||held('KeyW','ArrowUp'))&&!held('KeyS','ArrowDown')&&!(courseIndex&&car.hit>0)
}
function resetCar(){
 car={kick:0,perfect:0,charged:false,hits:0,boosts:0,turns:0,lastTurn:-1,usedTurn:0,splits:[],x:0,v:0,vx:0,d:0,steer:0,pan:0,slip:0,yaw:0,spin:0,boost:0,charge:0,hit:0,time:0,top:0,drift:0,brake:false,sector:0,shake:0};
 smoke=[];skids=[];travel=flash=0;record=[]
}
function format(sec){
 const n=round(sec*1000),pad=(n,l=2)=>String(n).padStart(l,0);
 return pad(floor(n/60000))+':'+pad(floor(n/1000)%60)+'.'+pad(n%1000,3)
}
function notify(t,len=1.1){notice=t;flash=len}
function cornerSpeed(k,wet,spec){
 return sqrt(39*spec.grip/((wet?spec.wet:1)*max(.001,abs(k))))
}
function update(dt){
 const c=car;
 const stop=held('KeyS','ArrowDown'), turn=+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft');
 const k=kappa(c.d), dir=Math.sign(k),spec=fleet[profile.ride],wet=profile.course===2&&!tunnel(c.d);
 if(c.usedTurn!==turn)c.usedTurn=0;
 if(!c.usedTurn&&dir*turn>0&&abs(k)>.006){
   const j=bends.findIndex(([a,b])=>a<=c.d&&c.d<b);
   if(j>c.lastTurn){
     c.turns++;c.lastTurn=j;c.usedTurn=turn;
     if(c.turns===5){notify('达标 · 冲线可领 120 山币',1.45);chime([72,76],.07)}
   }
 }
 c.time+=dt;c.brake=stop;
 // Ease small corrections at speed, but react promptly to a deliberate reversal.
 const counter=c.steer*turn<0;
 const sensitivity=1-.22*sat((c.v-24)/26)*(1-abs(c.steer));
 const rate=counter?spec.steerRate+7:turn?spec.steerRate*sensitivity:spec.steerRate+6;
 c.steer=approach(c.steer,turn,rate,dt);
 c.kick=max(0,c.kick-3*dt);
 const hand=held('Space')&&c.v>13,slide=hand&&abs(c.steer)>.18;
 c.slip=approach(c.slip,slide?1:0,slide?spec.slideIn:spec.recover,dt);
 c.boost=max(0,c.boost-dt);c.hit=max(0,c.hit-dt);c.shake=max(0,c.shake-3.8*dt);
 if(slide&&dir*c.steer>.18&&dir*turn>0&&abs(k)>.006&&!c.hit){
   c.charge=min(1.6,c.charge+dt);c.drift+=dt*c.v;
   if(!c.charged&&c.charge>=spec.chargeTime){c.charged=true;tone(740,.075,920)}
 }else if(!hand&&c.charge>0){
   if(c.charged&&!stop&&!c.hit){
     const bend=bends[c.lastTurn],exit=bend&&c.d-bend[1];
     const precise=bend&&exit>=-17&&exit<=10&&abs(c.x)<3.5;
     c.boosts++;c.kick=precise?1:.6;
     c.boost=.42+c.charge*.52+(precise?.25:0);
     if(precise)c.perfect++;
     notify(precise?'完美出弯':'出弯加速',.85);tone(610,.14,precise?1360:960)
   }
   c.charge=0;c.charged=false
 }
 const speed=c.v,cruise=spec.cruise/3.6,limit=cornerSpeed(k,wet,spec);
 const throttle=throttleOpen();
 const resistance=1.3+.82*(spec.power-1.3)*(speed/cruise)**2;
 // Tyres scrub speed above the bend's grip limit. A controlled slide reduces the loss.
 const scrub=max(0,speed-limit*1.08)*(.94-.26*c.slip);
 const boost=c.boost>0&&!stop?spec.boost:0;
 const acc=(throttle?spec.power:0)+boost-resistance-scrub-(stop?spec.brake:0)-(hand?spec.drag:0);
 // Lift off the limiter smoothly after a boost, without snapping back to cruise.
 // Only the training run limits approach speed and adds lane assistance.
 const ceiling=mode==='guide'&&!boost?max(32,speed-5*dt):boost?spec.limit/3.6:max(cruise,speed-5*dt);
 c.v=sat(speed+dt*acc,0,ceiling);
 // The assisted steering follows the road tangent. Inertia still pushes the rear outward.
 // Tight radii in the two extended courses load the outside tyres above turn-in speed.
 const load=courseIndex?sat((abs(k)-1/50)*86):0;
 const excess=sat((c.v-limit)/12);
 const push=1+load*excess*(.22-.10*c.slip);
 const side=c.steer*c.v*(.242+c.slip*.044)-k*c.v*c.v*(.242-.055*c.slip)*(wet?spec.wet:1)*push/spec.grip;
 const lateral=mode==='guide'?side*.65-c.x*1.9:side;
 c.vx=approach(c.vx,lateral,spec.response-c.slip*2.6-(wet?1.1:0)+(counter?3:0),dt);
 c.x+=c.vx*dt;
 if(abs(c.x)>4.86){
   const sign=Math.sign(c.x);c.x=4.84*sign;
   if(c.hit<=0&&c.v>5){
     c.hits++;c.v*=courseIndex?.58:.68;c.hit=courseIndex?1.05:.75;c.boost=c.charge=c.kick=0;c.charged=false;c.shake=1;collision();notify('擦碰护栏',.63)
     for(let i=0;i<12;i++)particle(sign,true,c.x+sign*.9,c.d)
   }
   c.vx=-sign*max(1.7,abs(c.vx)*.45)
 }
 const yawRate=counter?13:!turn?mix(spec.steerRate,spec.recover,c.slip):spec.steerRate;
 c.yaw=approach(c.yaw,(c.steer*(.15+spec.angle*c.slip)+k*2.3)*sat(c.v/11),yawRate,dt);
 c.pan=approach(c.pan,reduced?0:c.steer*.43,4,dt);
 c.d+=dt*c.v*(1-.033*abs(c.steer)-.03*c.slip);
 c.spin=(c.spin-dt*c.v/(profile.ride===2?.34:.32))%(PI*2);c.top=max(c.top,c.v);travel=c.d;
 if(c.slip>.36||stop&&c.v>21){
    if(!skids.length||c.d-skids[skids.length-1].d>.63){
       // Recover each wheel's road coordinates from its projected contact point.
       const contacts=[];
       const rig=rigs[profile.ride];
       for(const wheel of rig.parts.slice(1,3)){
         const wx=wheel.pivot[0]-rig.center[0],wy=wheel.pivot[1]-rig.center[1],s=Math.sign(wx);
         const [X,Y]=projectLocal(wx*cos(c.yaw)+wy*sin(c.yaw),wx*sin(c.yaw)-wy*cos(c.yaw),0,chaseTilt);
         const z=1/(1+Y/(unitsPerMetre*cameraHeight));
         const x=c.x+X*z/unitsPerMetre,d=c.d+cameraDistance*(z-1);
         contacts.push({x,d});
         particle(s,false,x,d)
       }
       skids.push({d:c.d,contacts})
    }
 }
 while(skids.length&&(skids.length>50||skids[0].d<c.d-8))skids.shift();
 if(mode==='guide')return;
 if(c.d>=lengthM){c.d=lengthM;finish();return}
 if(floor(c.d/sectorM)>c.sector){
   const prior=profile.records[recordId()]?.splits?.[c.sector];
   c.splits.push(c.time);c.sector++;
   notify('S'+c.sector+'  '+(prior?delta(c.time-prior):format(c.time)),1.65);tone(880,.19,1030)
 }
 if(c.time*10>=record.length)record.push([round(c.d*10),round(c.x*100),round(c.yaw*100)])
}
// Soft-edged, irregular pixel clusters. Cache once instead of drawing circles per frame.
const puffs=Array.from({length:6},(_,i)=>{
 const canvasIm=canvas(48,32),ctx=canvasIm.getContext('2d'),img=ctx.createImageData(48,32);
 for(let y=0;y<32;y++)for(let x=0;x<48;x++){
   const X=(x-24)/22,Y=(y-16)/14,edge=sin(8*X+i+Y*4)*.13+cos(10*Y+i-X*6)*.08+sin(x+y*2+i)*.033;
   const f=sat(1-X*X-Y*Y+edge),j=(y*48+x)*4;
   img.data.set([246-30*Y,211-36*Y,212-11*Y,round(6*f*f)*36],j)
 }
 ctx.putImageData(img,0,0);return canvasIm
});
function particle(s,spark,x,d){
 const r=Math.random();
 smoke.push({age:0,t:spark?.24+r*.2:.39+r*.22,s,spark,r,x,d,
   vx:spark?-s*(1+5*r):car.vx*.35+s*(.65+2*r),v:car.v*(spark?.37:.65+Math.random()*.14)})
}
function effects(dt){
 for(let i=1;i<skids.length;i++){
   const prev=skids[i-1],m=skids[i];
   if(m.d-prev.d>1.35)continue;
   for(let j=0;j<2;j++){
      const left=prev.contacts[j],right=m.contacts[j],a=project(left.d),b=project(right.d);
      if(a.z<3)continue;
      const x=a.x+left.x*a.u,X=b.x+right.x*b.u;
      const w=a.u*.092,W=b.u*.092;
      poly('#19132c81',x-w,a.y+.5,x+w,a.y+.5,X+W,b.y-.5,X-W,b.y-.5)
   }
 }
 for(let p of smoke){
   p.age+=dt;
   const f=p.age/p.t;
   if(f>=1)continue;
   const a=project(p.d+p.v*p.age);
   if(a.z<2.8)continue;
   let x=a.x+(p.x+p.vx*p.age)*a.u,y=a.y-(.04+f*(.22+p.r*.48))*a.u;
   if(p.spark)line('#ffc358',2,x,y,x+4*f,y+13*f);
   else{
     const r=round((.23+.26*p.r+1.42*f)*a.u);
     g.globalAlpha=.48*(1-f)**1.6;
     g.drawImage(puffs[floor(p.r*puffs.length)],round(x-r),round(y-r*.72),2*r,round(r*1.45));
     g.globalAlpha=1
   }
 }
 smoke=smoke.filter(p=>p.age<p.t)
}
function raceScene(dt,c=car,closeup=0){
 g.save();
 if(c.shake&&!reduced)g.translate(round(c.shake**2*sin(clock*102)*5),round(c.shake**2*cos(clock*146)*4));
 drawRoad(c);
 const a=project(c.d),x=a.x+c.x*a.u,y=a.y-65*closeup;
 if(!profile.course&&!tunnel(c.d))petals(true,c.v,c.d);
 if(showGhost&&ghost.length&&mode==='drive'){
    const t=c.time*10,j=floor(t),m=ghost[j],n=ghost[j+1];
    if(m&&n){
       const z=mix(m[0],n[0],t-j)/10;
       if(z>c.d+3&&z<c.d+78){
         const p=project(z),tx=p.x+mix(m[1],n[1],t-j)*p.u*.01,s=p.u/44;
         renderCar(PI+mix(m[2],n[2],t-j)/100,chaseTilt,0,0,0,0);
         g.save();g.globalAlpha=.4;blitCar(tx,p.y,s);g.restore();
         poly('#76ffff',tx-4,p.y-97*s-4,tx+4,p.y-97*s-4,tx,p.y-97*s)
       }
    }
 }
 if(c.boost>0){
    if(!reduced&&c.kick>0)bloom(x,y+17,118,46,'#5befff',c.kick*.5);
    bloom(x,y+25,99,29,'#27bcff',.83);
    if(!reduced)for(let i=0;i<14;i++){
      let u=((clock*1.9+i*.219)%1),s=i%2?1:-1;
      line('#ffa97499',1,400+s*(180+u*310),192+u*(i*21-91),400+s*(215+u*334),192+(u+.13)*(i*21-91))
    }
 }
 effects(dt);
 vehicle(x,y,mix(a.u/43,1.48,closeup),PI+c.yaw,chaseTilt+.07*closeup,{brake:c.brake||c.slip>.37,boost:c.boost>0,steer:c.steer*.26,spin:c.spin,roll:c.steer*.026,pitch:c.v>2?(c.brake?-.022:.009):0});
 if(profile.course===2&&!tunnel(c.d)){
   g.beginPath();g.strokeStyle='#c1e1ff77';g.lineWidth=1.2;
   for(let i=0;i<148;i++){
     const x=(i*137+clock*82)%(C.width+32)-16-viewPad,y=(i*i*17+clock*495+c.d*3)%468-12;
     g.moveTo(x,y);g.lineTo(x-3,y+7+c.v*.14)
   }
   g.stroke()
 }
 g.restore();
 if(mode==='drive'||mode==='count'||mode==='pause')hud()
}
function hudText(id,value){
 const el=$(id),text=String(value);
 if(el.textContent!==text)el.textContent=text
}
let lastDirection='';
function hud(){
 const c=car;
 hudText('time',format(c.time));hudText('speed',round(c.v*3.6));
 hudText('gear',gear());$('rev').firstElementChild.style.width=round(rpm()*100)+'%';
 hudText('distance',(c.d/1000).toFixed(2)+'  /  '+(lengthM/1000).toFixed(2)+' KM');$('fill').style.width=round(440*c.d/lengthM)+'px';
 const next=bends.find(([a,b])=>a-c.d<max(85,c.v*2.6)&&b>c.d+8);
 const sign=$('direction');
 sign.style.display=next&&mode==='drive'?'flex':'none';
 if(next){
   const [a,b,r]=next;
   const limit=cornerSpeed(1/r,courseIndex===2&&!tunnel(a),fleet[profile.ride])*1.18;
   const brake=c.v>limit+1;
   const warning=brake?'　刹至 '+round(limit*3.6)+' km/h':'';
   const label='<b>'+(r>0?'↱':'↰')+'</b>'+(a>c.d?Math.ceil((a-c.d)/5)*5+' m':(abs(r)<60?'急弯':'弯道'))+warning;
   if(label!==lastDirection)sign.innerHTML=lastDirection=label;
   sign.classList.toggle('tight',abs(r)<60)
 }
 hudText('call',mode==='count'?Math.ceil(count):c.time<.72?'GO!':c.v<.1?(touchControls.matches?'松开刹车继续加速':'按 W 或 ↑ 加速'):'');
 $('call').classList.toggle('long',$('call').textContent.length>4);
 const can=c.charged&&!c.hit&&!c.brake;
 const finishD=bends[c.lastTurn]?.[1];
 const sweet=can&&abs(c.x)<3.5&&c.d>=finishD-17&&c.d<=finishD+10;
 $('touch').classList.toggle('perfect',sweet);
 $('drift').style.color=sweet?'#79ffed':'';
 hudText('drift',sweet?'现在松开 · 完美出弯':can?'松开漂移 · 加速 '+round(c.charge*62.5)+'%':flash>0?notice:c.charge>.1?'DRIFT  '+round(c.charge*62.5)+'%':'');
 const r=routes[profile.course],j=min(2,c.sector),prev=j?r.pace[j-1]:0;
 const t=(c.d-j*sectorM)/sectorM;
 const target=prev+(r.pace[j]-prev)*(j?t:t+.13*(1-t)*(1-exp(-t*12)));
 hudText('pace',r.rival+'  '+(c.d<180?'目标 '+format(r.pace[2]):delta(c.time-target)));
 hudText('lesson',c.turns<5?'顺弯转向  '+c.turns+' / 5':checkOrderLabel(c));
 let hint='';
 if(!profile.runs&&c.time<17){
   if(!touchControls.matches)hint=c.d<70?'按住油门 · 看到箭头后短按转向':c.d<260?'顺弯转向，按住漂移键':'出现加速提示时松开漂移键';
   else if(c.d<70)hint='自动加速 · 入弯时轻点方向';
   else if(next&&!can&&!flash&&!c.brake&&!c.charge){
     const [a,,r]=next,side=r>0?'右':'左';
     if(!c.turns)hint=a>c.d?'准备'+side+'转':'轻点'+side+'键，顺弯转向';
     else if(c.turns<5&&!c.boosts&&a<=c.d)hint='按住'+side+'键和漂移，蓄力后松开'
   }
 }
 hudText('hint',hint);
}
