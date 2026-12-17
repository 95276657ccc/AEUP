'use strict';
const $=id=>document.getElementById(id), C=$('scene'), g=C.getContext('2d',{alpha:false}), art={};
const {sin,cos,PI,abs,min,max,round,floor,exp,sqrt}=Math, sat=(v,a=0,b=1)=>max(a,min(b,v));
const mix=(a,b,t)=>a+(b-a)*t, approach=(a,b,k,dt)=>mix(a,b,1-exp(-k*dt));
let clock=0,mode='title',reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))}
function poly(c,...v){
 g.fillStyle=c;g.beginPath();g.moveTo(v[0],v[1]);
 for(let i=2;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);g.closePath();g.fill()
}
function line(c,w,...v){
 g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(v[0],v[1]);
 for(let i=2;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);g.stroke()
}
function gradient(x,y,X,Y,...cols){let gr=g.createLinearGradient(x,y,X,Y);cols.forEach((c,i)=>gr.addColorStop(i/(cols.length-1),c));return gr}
function bloom(x,y,w,h,c,a=1){
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=a;g.translate(x,y);g.scale(w,h);
 const f=g.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,c);f.addColorStop(.35,c+'66');f.addColorStop(1,c+'00');g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore()
}
let seed=88;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const carCanvas=canvas(252,186), carG=carCanvas.getContext('2d'), stage=SS.createStage(252,186),
 pix=new ImageData(new Uint8ClampedArray(stage.buf32.buffer),252,186), volumes={};
async function setup(){
 await Promise.all(Object.entries(maps).map(async ([k,v])=>{const im=new Image;im.src=v;await im.decode();art[k]=im}));
 for(const part of rig.parts){
    const im=art[part.slices.split('.')[0]],c=canvas(im.width,im.height).getContext('2d');
    c.drawImage(im,0,0);volumes[part.name]=SS.decodeStripVolume(c.getImageData(0,0,im.width,im.height),part)
 }
 g.imageSmoothingEnabled=false; drawTitleBase()
}
function pigment(r,g,b){return (0xff000000|b<<16|g<<8|r)>>>0}
let lastRender='';
function renderCar(yaw,q,steer,spin,roll,pitch){
 const key=[mode,yaw,q,steer,spin,roll,pitch].join('/');
 if(lastRender===key)return;
 lastRender=key;
 const states={body:{ry:roll,rx:pitch}};
 for(const p of rig.parts.slice(1))states[p.name]={rx:spin,rz:p.pivot[1]>106?steer:0}
 const parts=SS.composeHierarchy(rig.parts,states,rig.center), turn=SS.rotAxis('z',yaw);
 stage.clear(0);
 const params={originX:126,originY:119,squash:q,lift:sqrt(1-q*q),light:SS.makeLight([0,-1,1],q),shadeFn:pigment};
 let id=0;
 for(const p of rig.parts){
   const node=parts.get(p.name),[bx,by,bz]=SS.mulVec3(turn,...node.base);
   (mode==="title"||mode==="garage"?SS.drawVolumeInverse:stampSurface)(stage,volumes[p.name],{M:SS.mul3(turn,node.R),bx,by,bz,partId:++id},params)
 }
 seal();SS.applyOutlines(stage,{outlineCol:0xff190e10});
 carG.putImageData(pix,0,0)
}
// All ground shadows, light sources and reflections use the car's local coordinates.
function vehicle(x,y,s,yaw,q,{brake=false,steer=0,spin=0,roll=0,pitch=0,display=false}={}){
 renderCar(yaw,q,steer,spin,roll,pitch);
 const ca=cos(yaw),sa=sin(yaw);
 function pt(u,v,z=0){return [x+s*(u*ca-v*sa),y+s*((u*sa+v*ca)*q-z*sqrt(1-q*q))]}
 if(display){
   g.save();g.globalAlpha=.11;
   for(let i=0;i<95;i++){
     const height=round((119-i)*.86);
     g.drawImage(carCanvas,0,height,252,1,round(x-s*126+sin(i)*2),round(y+s*i*.88),252*s,2)
   }
   g.restore()
 }
 for(let i=4;i>=0;i--){
   const a=39+2*i,l=96+2*i;
   poly(i===0?'#080612ed':'#10092640',...pt(-a,-l),...pt(a,-l),...pt(a,l),...pt(-a,l))
 }
 for(const u of [-26,26]){
    let [tx,ty]=pt(u,-105);
    if(ca<0)bloom(tx,ty+6*s,31*s,14*s,'#fb112e',brake?.9:.42)
    let [hx,hy]=pt(u,104);
    if(display)bloom(hx,hy,64*s,9*s,'#ff9d46',.58)
 }
 g.drawImage(carCanvas,round(x-s*126),round(y-s*119),round(252*s),round(186*s));
 lettering(x,y,s,sa,ca,q);
 for(const u of [-26,26]){
   if(ca<-.04){
      const [tx,ty]=pt(u,-106,35);
      bloom(tx,ty,s*31,s*14,'#ff1122',brake?1.15:display?.69:.44);
      bloom(tx,ty,s*49,1.2*s,'#ff1a14',brake?.85:.3)
   }else if(ca>.08){
      const [hx,hy]=pt(u,98,41);
      bloom(hx,hy,31*s,20*s,'#ffbf57',.8);bloom(hx,hy,57*s,s,'#ffde80',.85)
   }
 }
}
function pole(x,y,s){
 g.save();g.translate(x,y);g.scale(s,s);
 const dk='#16132d';
 rect(-4,-301,9,301,dk);rect(-4,-296,1,294,'#803659');
 for(const h of [-283,-261,-232]){
    rect(-31,h,62,3,dk);
    for(let u of [-28,-17,17,28]){rect(u,h-7,3,7,dk);rect(u-1,h-5,5,2,'#302149')}
    line(dk,2,-23,h,0,h+17,23,h)
 }
 rect(-16,-220,12,25,dk);rect(-17,-219,2,22,'#58234b');
 rect(3,-214,7,13,dk);
 for(let i=0;i<6;i++){rect(-6,-188+22*i,13,2,'#271635');rect(-4,-52+i*7,9,3,'#e06842')}
 g.restore()
}
const base=canvas(800,450);
function drawTitleBase(){
 seed=91;g.drawImage(art.valley,-402,0);
 // Motorway turnout, rippled reflections in the asphalt
 rect(0,281,800,169,gradient(0,280,0,450,'#744464','#3c2b50','#211a38','#17142b'));
 bloom(513,289,268,103,'#ff502a',.35);
 for(let i=0;i<5600;i++){
    let y=rand()**1.4*170+280;
    rect(rand()*800,y,1+rand()*rand()*31,1,rand()<.55?'#160f2e44':'#ef8aa41e')
 }
 for(let i=0;i<860;i++){
   const y=rand()**2*132;
   rect(501+(rand()-.5)*(290+y),282+y,3+rand()*32,1,rand()<.5?'#ff966b25':'#ff806229')
 }
 poly('#e19d91',0,314,800,289,800,291,0,318);
 poly('#bc5972',0,431,800,357,800,362,0,439);
 poly('#ffac78',0,427,800,354,800,357,0,431);
 for(let x=0;x<=800;x+=24)g.drawImage(art.shade,x,238+rand()*22,86,59)
 for(let i=0;i<5;i++)g.drawImage(art.cedar,rand()*142-50,54+rand()*70,123,242);
 // sagging telephone cables
 for(const [x,y,s,X,Y,S] of [[-42,317,1.5,200,302,.79],[200,302,.79,359,294,.43],[359,294,.43,450,291,.29],[450,291,.29,508,288,.2]]){
   for(let j=0;j<6;j++){
     const u=(j%2?28:-28),h=290-23*floor(j/2);
     g.beginPath();g.moveTo(x+u*s,y-s*h);g.quadraticCurveTo((x+X+u*(s+S))/2,(y+Y-h*(s+S))/2+36*s,X+u*S,Y-h*S);
     g.lineWidth=max(.5,s*.9);g.strokeStyle='#211531';g.stroke()
   }
   pole(X,Y,S)
 }
 pole(684,287,1.13);
 for(let j=0;j<7;j++){
   const x=684+(j%2?-29:31),y=-40+floor(j/2)*28;
   g.strokeStyle='#19132d';g.lineWidth=1.25;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(511,y+99,249,y-112);g.stroke()
 }
 g.drawImage(art.shade,606,6,352,313);
 g.drawImage(art.sakura,564,-84,453,402);
 g.drawImage(art.sakura,-172,138,234,202);
 for(let i=0;i<21;i++){
    const x=i*43,y=306-.024*x;
    rect(x,y-31,5,32,'#181329');rect(x,y-31,1,31,'#c96a75');
    if(i%3===0){rect(x+1,y-39,2,10,'#1a122b');rect(x,y-40,5,5,'#ffde91');bloom(x+2,y-38,11,9,'#ff542b',.7)}
 }
 for(let h of [273,287]){
   poly('#19142f',0,h,800,h-19,800,h-9,0,h+10);
   poly('#814663',0,h,800,h-19,800,h-16,0,h+3);
   line('#ff9975',1,0,h,800,h-19)
 }
 for(let x=0;x<800;x+=43)rect(x+1,277-x*.024,2,2,'#674266')
 // Road shield, enamel face
 rect(730,153,5,136,'#261738');rect(730,153,1,136,'#db7287')
 for(let k=0;k<2;k++){
    g.save();g.translate(732,154);g.scale(1-.09*k,1-.09*k);
    poly(k?'#234297':'#ffe4cd',-20,-19,20,-19,24,-12,18,9,7,21,-7,21,-18,9,-24,-12);g.restore()
 }
 g.textAlign='center';g.fillStyle='#fff1e7';g.font='bold 6px Arial';g.fillText('国 道',732,145);g.font='bold 19px Arial';g.fillText('86',732,161);g.font='bold 5px Arial';g.fillText('ROUTE',732,168)
 for(let i=0;i<90;i++)rect(rand()*800,294+rand()*150,rand()*3+1,1,'#e77085');
 rect(0,0,800,450,gradient(0,0,421,0,'#110e27c9','#1d113877','#190f3200'));
 rect(0,0,800,450,gradient(0,0,0,450,'#110b292e','#110b2900','#110b2900','#0a081b99'));
 base.getContext('2d').drawImage(C,0,0)
}
function petals(racing=false,speed=0){
 seed=986;
 for(let i=0;i<(racing?56:68);i++){
   let t=reduced?0:clock, k=rand(),f=1+3*k, a=rand()*9+t*3;
   let x=(rand()*1200+t*11*f+sin(a*.6)*7)%1200-240;
   let y=(rand()*560+t*9*f+sin(a)*4)%560-90;
   if(racing){
     let p=((travel*.009+rand())%1)**2;
     x=400+(x-400)*p*2.1;y=198+(y-198)*p*1.85;f*=p;
     if(p<.1)continue
   }
   const c=i%3?'#ff93ac':'#ffe2bc';
   line(c,max(1,f*.43),x,y,x+f*cos(a)+(racing?(x-400)*speed*.00025:0),y+f*sin(a*.5))
 }
}
let turnAngle=2.29;
function title(){
 g.drawImage(base,0,0);
 const garage=mode==='garage';
 vehicle(garage?400:538,garage?342:336,garage?2.26:2.02,garage?turnAngle:2.29,garage?.29:.225,{display:true});
 petals()
}

