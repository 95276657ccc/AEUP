let car, smoke=[],skids=[], count=0, previous, best=0,flash=0, notice='', ghost=[], record=[], oldBest;
const key=new Set(),held=(...a)=>a.some(k=>key.has(k));
function resetCar(){
 car={x:0,v:0,vx:0,d:0,steer:0,pan:0,slip:0,yaw:0,spin:0,boost:0,charge:0,hit:0,time:0,top:0,drift:0,brake:false,sector:0,shake:0};
 smoke=[];skids=[];travel=flash=0;record=[]
}
function format(sec){
 const n=round(sec*1000),pad=(n,l=2)=>String(n).padStart(l,0);
 return pad(floor(n/60000))+':'+pad(floor(n/1000)%60)+'.'+pad(n%1000,3)
}
function notify(t,len=1.1){notice=t;flash=len}
function update(dt){
 const c=car;
 const gas=held('KeyW','ArrowUp'), stop=held('KeyS','ArrowDown'), turn=+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft');
 const k=kappa(c.d), dir=Math.sign(k);
 c.time+=dt;c.brake=stop;
 c.steer=approach(c.steer,turn,turn?8:11,dt);
 const hand=held('Space')&&c.v>13,slide=hand&&abs(c.steer)>.18;
 c.slip=approach(c.slip,slide?1:0,slide?6:4,dt);
 c.boost=max(0,c.boost-dt);c.hit=max(0,c.hit-dt);c.shake=max(0,c.shake-3.8*dt);
 if(slide&&dir*turn>0&&abs(k)>.006){
   c.charge=min(1.6,c.charge+dt);c.drift+=dt*c.v
 }else if(!hand&&c.charge>0){
   if(c.charge>.44&&!stop&&!c.hit){c.boost=.42+c.charge*.52;notify('出弯加速',.85);tone(610,.11,960)}
   c.charge=0
 }
 const speed=c.v;
 const acc=(gas?9.6:0)-1.3-.00293*speed*speed-(stop?16:0)-(hand?4.3:0)+(c.boost>0?9:0);
 c.v=sat(c.v+dt*acc,0,58);
 // The assisted steering follows the road tangent. Inertia still pushes the rear outward.
 const side=c.steer*c.v*(.242+c.slip*.044)-k*c.v*c.v*(.268-.081*c.slip);
 c.vx=approach(c.vx,side,6.9-c.slip*2.6,dt);
 c.x+=c.vx*dt;
 if(abs(c.x)>4.86){
   const sign=Math.sign(c.x);c.x=4.84*sign;
   if(c.hit<=0&&c.v>5){
     c.v*=.68;c.hit=.75;c.boost=c.charge=0;c.shake=1;collision();notify('擦碰护栏',.63)
     for(let i=0;i<12;i++)particle(sign,true,c.x+sign*.9,c.d)
   }
   c.vx=-sign*max(1.7,abs(c.vx)*.45)
 }
 c.yaw=approach(c.yaw,(c.steer*(.15+.48*c.slip)+k*2.3)*sat(c.v/11),8,dt);
 c.pan=approach(c.pan,reduced?0:c.steer*.43,4,dt);
 c.d+=dt*c.v*(1-.033*abs(c.steer)-.03*c.slip);
 c.spin=(c.spin-dt*c.v/.31)%(PI/4);c.top=max(c.top,c.v);travel=c.d;
 if(c.slip>.36||stop&&c.v>21){
    if(!skids.length||c.d-skids[skids.length-1].d>.63){
       // Recover each wheel's road coordinates from its projected contact point.
       const contacts=[];
       for(const s of [-1,1]){
         const [X,Y]=projectLocal(s*56.5*cos(c.yaw)-95*sin(c.yaw),s*56.5*sin(c.yaw)+95*cos(c.yaw),0,chaseTilt);
         const z=1/(1+Y/(unitsPerMetre*cameraHeight));
         const x=c.x+X*z/unitsPerMetre,d=c.d+cameraDistance*(z-1);
         contacts.push({x,d});
         particle(s,false,x,d)
       }
       skids.push({d:c.d,contacts})
    }
 }
 while(skids.length&&(skids.length>50||skids[0].d<c.d-8))skids.shift();
 if(c.d>=lengthM){c.d=lengthM;finish();return}
 if(floor(c.d/1000)>c.sector){c.sector++;notify('SECTOR 0'+(c.sector+1)+'   /   '+format(c.time),1.65);tone(880,.19,1030)}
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
   if(m.d-prev.d>1.12)continue;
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
function raceScene(dt){
 const c=car;
 g.save();
 if(c.shake&&!reduced)g.translate(round(c.shake**2*sin(clock*102)*5),round(c.shake**2*cos(clock*146)*4));
 drawRoad();
 const a=project(c.d),x=a.x+c.x*a.u,y=a.y;
 if(!tunnel(c.d))petals(true,c.v);
 if(ghost.length&&mode==='drive'){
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
    bloom(x,y+25,99,29,'#27bcff',.83);
    if(!reduced)for(let i=0;i<14;i++){
      let u=((clock*1.9+i*.219)%1),s=i%2?1:-1;
      line('#ffa97499',1,400+s*(180+u*310),192+u*(i*21-91),400+s*(215+u*334),192+(u+.13)*(i*21-91))
    }
 }
 effects(dt);
 vehicle(x,y,a.u/43,PI+c.yaw,chaseTilt,{brake:c.brake||c.slip>.37,boost:c.boost>0,steer:c.steer*.26,spin:c.spin,roll:c.steer*.026,pitch:c.v>2?(c.brake?-.022:.009):0});
 g.restore();
 hud()
}
function hud(){
 const c=car;
 $('time').textContent=format(c.time);$('speed').textContent=round(c.v*3.6);
 $('gear').textContent=gear();$('rev').firstElementChild.style.width=round(rpm()*100)+'%';
 $('distance').textContent=(c.d/1000).toFixed(2)+'  /  3.00 KM';$('fill').style.width=c.d/30+'%';
 const next=bends.find(([a,b])=>a-c.d<max(85,c.v*2.6)&&b>c.d+8);
 const sign=$('direction');
 sign.style.display=next&&mode==='drive'?'flex':'none';
 if(next){
   const [a,b,r]=next;
   sign.innerHTML='<b>'+(r>0?'↱':'↰')+'</b>'+(a>c.d?Math.ceil((a-c.d)/5)*5+' m':(abs(r)<60?'急弯':'弯道'));
   sign.classList.toggle('tight',abs(r)<60)
 }
 $('call').textContent=mode==='count'?String(Math.ceil(count)):c.time<.72?'GO!':c.v<.1?(matchMedia('(pointer:coarse)').matches?'按住油门加速':'按 W 或 ↑ 加速'):'';
 $('call').classList.toggle('long',$('call').textContent.length>4);
 $('drift').textContent=flash>0?notice:c.charge>.1?'DRIFT  '+round(c.charge*62.5)+'%':'';
}
