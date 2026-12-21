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
// Perspective sprite stacks. The same projection drives the shadow, lights and decals.
// The stage is in native voxel units, 1.5 times the original grid resolution.
const frameW=400, frameH=264, ax=200, ay=174, density=1.5;
const chaseTilt=.175, unitsPerMetre=43*density;
const carCanvas=canvas(frameW,frameH), carG=carCanvas.getContext('2d'), stage=SS.createStage(frameW,frameH),
 pix=new ImageData(new Uint8ClampedArray(stage.buf32.buffer),frameW,frameH), meshes=[];
async function setup(){
 await Promise.all(Object.entries(maps).map(async ([k,v])=>{const im=new Image;im.src=v;await im.decode();art[k]=im}));
 // Retain only visible voxels. Reuse one staging canvas for all 15 parts.
 const sheet=canvas(1,1);
 for(const model of rigs){
   const parts={};
   for(const part of model.parts){
     const im=art[part.image];
     sheet.width=im.width;sheet.height=im.height;
     const ctx=sheet.getContext('2d',{willReadFrequently:true});
     ctx.drawImage(im,0,0);
     parts[part.name]=surfaceStrip(ctx.getImageData(0,0,im.width,im.height),part);
     delete art[part.image]
   }
   meshes.push(parts)
 }
 sheet.width=sheet.height=1;
 // Cover the baked lettering under the club decal, including oblique views.
 const body=meshes[0].body,surface=body.surf;
 for(let n=0;n<surface.count;n++){
  const {x,y,z,vi}=surface;
  if(abs(x[n]-75)>57&&y[n]>=118&&y[n]<=210&&z[n]>=39&&z[n]<=50)
   body.rgb.set([214,209,221],vi[n]*3)
 }
 for(const key of ['valley','harbor','gorge'])$('tour').style.setProperty('--'+key,'url('+maps[key]+')');
 prepareAsphalt();
 g.imageSmoothingEnabled=false; drawTitleBase()
}
function pigment(r,g,b){return (0xff000000|b<<16|g<<8|r)>>>0}
let lastRender='',bodyPose,carImage=carCanvas;
// Rear chase views revisit the same poses frequently. Keep a bounded LRU
// (at most 16 MiB of RGBA) and draw lights, particles and decals live.
const chaseFrames=new Map();
function renderCar(yaw,q,steer,spin,roll,pitch){
 const bore=mode==='drive'&&tunnel(car.d);
 const shade=bore?sat(min(car.d-bore[0]+2,bore[1]+2-car.d)/8):0;
 if(touchControls.matches&&(mode==='drive'||mode==='guide')&&q===chaseTilt){
   const angle=round((yaw-PI)*56),light=round(shade*4);
   const lean=round(roll/.026),tilt=pitch<0?-1:pitch>0?1:0;
   const key=((((profile.ride*2+Number(profile.wearing[profile.ride]))*5+light)*3+tilt)*3+lean)*256+angle;
   let entry=chaseFrames.get(key);
   if(entry)chaseFrames.delete(key);
   else{
     if(chaseFrames.size>=38){
       const first=chaseFrames.keys().next().value;
       entry=chaseFrames.get(first);chaseFrames.delete(first)
     }else entry={image:canvas(frameW,frameH)};
     // A fixed wheel phase avoids invalidating the whole rear view each tick.
     rasterCar(PI+angle/56,q,lean*.26,0,lean*.026,tilt<0?-.022:tilt*.009,light/4);
     const dst=entry.image.getContext('2d');
     dst.globalCompositeOperation='copy';dst.drawImage(carCanvas,0,0);
     entry.body=bodyPose;
     lastRender=''
   }
   chaseFrames.set(key,entry);bodyPose=entry.body;carImage=entry.image;
   return
 }
 carImage=carCanvas;
 const key=[mode,profile.ride,profile.wearing[profile.ride],preview,previewPaint,yaw,q,steer,spin,roll,pitch,shade].join('/');
 if(lastRender===key)return;
 lastRender=key;
 rasterCar(yaw,q,steer,spin,roll,pitch,shade)
}
function rasterCar(yaw,q,steer,spin,roll,pitch,shade){
 const index=displayRide(),rig=rigs[index],volumes=meshes[index];
 const states={body:{ry:roll,rx:pitch}};
 for(const p of rig.parts.slice(1))states[p.name]={rx:spin,rz:p.pivot[1]>160?steer:0}
 const parts=SS.composeHierarchy(rig.parts,states,rig.center), turn=SS.rotAxis('z',yaw);
 stage.clear(0);
 const params={squash:q,lift:sqrt(1-q*q)};
 let id=0;
 for(const p of rig.parts){
   const node=parts.get(p.name),[bx,by,bz]=SS.mulVec3(turn,...node.base);
   const pose={M:SS.mul3(turn,node.R),bx,by,bz,partId:++id};
   if(p.name==='body')bodyPose=pose;
   stampSurface(stage,p.name==='body'?bodyMesh():volumes[p.name],pose,params)
 }
 SS.applyOutlines(stage,{outlineCol:0xff190e10});
 carG.putImageData(pix,0,0);
 if(shade){
   carG.save();carG.globalCompositeOperation='source-atop';
   carG.fillStyle='rgba(22,12,53,'+(.36*shade)+')';
   carG.fillRect(0,0,frameW,frameH);carG.restore()
 }
}
// One projection for the model and ground contact under all camera angles.
function blitCar(x,y,s){
 const k=s/density;
 g.save();g.imageSmoothingEnabled=k<1;
 g.drawImage(carImage,round(x-k*ax),round(y-k*ay),round(frameW*k),round(frameH*k));
 g.restore()
}
function vehicle(x,y,s,yaw,q,{brake=false,steer=0,spin=0,roll=0,pitch=0,display=false,boost=false}={}){
 renderCar(yaw,q,steer,spin,roll,pitch);
 const ca=cos(yaw),sa=sin(yaw),k=s/density,index=displayRide(),rig=rigs[index];
 function pt(u,v,z=0){
   const [U,V]=projectLocal(u*ca-v*sa,u*sa+v*ca,z,q);
   return [x+k*U,y+k*V]
 }
 // Voxel positions relative to the chassis centre use the same suspension as the mesh.
 function body(u,v,z){
   const {M,bx,by,bz}=bodyPose,[ox,oy,oz]=rig.parts[0].offset;
   const [X,Y,Z]=SS.mulVec3(M,u+rig.center[0]-ox,v+rig.center[1]-oy,z-oz);
   const [U,V]=projectLocal(X+bx,Y+by,Z+bz,q);
   return [x+k*U,y+k*V]
 }
 if(display){
   g.save();g.globalAlpha=.115;
   for(let i=0;i<128;i++){
     const height=round((ay-i)*.91);
     g.drawImage(carCanvas,0,height,frameW,1,round(x-k*ax+sin(i)*2),round(y+k*i*.81),frameW*k,2)
   }
   g.restore()
 }
 for(let i=5;i>=0;i--){
   const a=60+i*2.4,l=114+i*6;
   poly(i===0?'#080612ea':'#0b061c39',...pt(-a,-l+10),...pt(-a+12,-l),...pt(a-12,-l),...pt(a,-l+10),...pt(a,l-10),...pt(a-12,l),...pt(-a+12,l),...pt(-a,l-10))
 }
 for(const u of [-41,41]){
    let [tx,ty]=pt(u,-154);
    if(ca<0)bloom(tx,ty,47*k,16*k,'#ff132c',brake?.88:.29)
    let [hx,hy]=pt(u,154);
    if(display)bloom(hx,hy,78*k,13*k,'#ff9d46',.54)
 }
 blitCar(x,y,s);
 if(index===0)lettering(body,sa,ca,display);
 if(boost){
   const [ex,ey]=body(39,-161,13);
   const [fx,fy]=body(39,-187-9*sin(clock*67),12);
   bloom(fx,fy,19*k,15*k,'#317cff',.96);
   poly('#56dcff',ex-4*k,ey,ex+4*k,ey,fx,fy+6*k);
   bloom(ex,ey,9*k,7*k,'#bbffff',1)
 }
 for(const u of [-41,41]){
   if(ca<-.11){
      const [tx,ty]=body(u,-158,index===1?40:46);
      const f=sat((-ca-.11)*1.85);
      if(brake&&index===1){
        for(const offset of [31,48]){
          const [a,b]=body(Math.sign(u)*offset,-160,40);
          bloom(a,b,k*10,k*10,'#ff693f',f)
        }
      }else if(brake){
        for(const [l,r] of [[26,43],[46,60]]){
          const a=Math.sign(u)*l,b=Math.sign(u)*r;
          poly('#ffab78',...body(a,-158,45),...body(b,-158,45),...body(b,-158,48),...body(a,-158,48))
        }
      }
      bloom(tx,ty,k*40,k*16,'#ff0921',f*(brake?1:.38));
      bloom(tx,ty,k*62,1.9*k,'#ff3021',f*(brake?.89:.25))
   }else if(ca>.12){
      const [hx,hy]=index===1?body(u,133,48):body(u,158,index===2?43:24);
      bloom(hx,hy,26*k,14*k,'#ffaf4c',.78);bloom(hx,hy,47*k,1.4*k,'#ffb23f',.65)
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
 g.textAlign='center';g.fillStyle='#fff1e7';g.font='bold 6px Arial';g.fillText('赛 道',732,145);g.font='bold 19px Arial';g.fillText('86',732,161);g.font='bold 5px Arial';g.fillText('ROUTE',732,168)
 for(let i=0;i<90;i++)rect(rand()*800,294+rand()*150,rand()*3+1,1,'#e77085');
 rect(0,0,800,450,gradient(0,0,421,0,'#110e27c9','#1d113877','#190f3200'));
 rect(0,0,800,450,gradient(0,0,0,450,'#110b292e','#110b2900','#110b2900','#0a081b99'));
 base.getContext('2d').drawImage(C,0,0)
}
function petals(racing=false,speed=0,distance=travel){
 seed=986;
 for(let i=0;i<(racing?56:68);i++){
   let t=reduced?0:clock, k=rand(),f=1+3*k, a=rand()*9+t*3;
   let x=(rand()*1200+t*11*f+sin(a*.6)*7)%1200-240;
   let y=(rand()*560+t*9*f+sin(a)*4)%560-90;
   if(racing){
     let p=((distance*.009+rand())%1)**2;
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
 if(garage&&delivery)spotlight();
 vehicle(garage?475:532,garage?286:329,(garage?1.87:1.94)*menuCarScale,garage?turnAngle:2.29,garage?.29:.225,{display:true});
 petals()
}

