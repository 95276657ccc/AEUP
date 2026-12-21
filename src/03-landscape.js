// Bake the two alternate surfaces once. All three still use the same scan-line projection.
const asphalt=[];
function prepareAsphalt(){
 asphalt.push(art.road);
 for(const wet of [false,true]){
   const tile=canvas(768,1024),ctx=tile.getContext('2d');
   ctx.drawImage(art.road,0,0);
   const im=ctx.getImageData(0,0,768,1024),data=im.data;
   for(let y=0;y<1024;y++)for(let x=0;x<768;x++){
     const j=(y*768+x)*4,dist=abs(x-384),light=data[j]-55;
     if(dist<9&&!wet&&y%512<210){data.set([34,35,61],j);continue}
     if(light>65){
       if(dist<9&&!wet)data.set([174,223,252],j);
       continue
     }
     const sheen=wet?max(0,1-abs(dist-208)/100)*(17+sin(y*.11)*3+sin(y*1.25)*5):0;
     const value=light+sheen;
     data[j]=max(8,(wet?35:31)+value);
     data[j+1]=(wet?49:33)+value;
     data[j+2]=(wet?62:60)+value
   }
   ctx.putImageData(im,0,0);asphalt.push(tile)
 }
}
function panorama(yaw,pan){
 const offset=sin(yaw*.83);
 if(!courseIndex){
   const sun=round(427-128*offset-pan*24),w=max(1248,C.width+40);
   const x=round(sat(sun-718*w/1248,800+viewPad-w,-viewPad));
   g.drawImage(art.valley,0,0,1600,640,x,horizon-211,w,499);
   return x+718*w/1248
 }
 const sea=courseIndex===1,im=sea?art.harbor:art.gorge;
 const w=max(1110,C.width+100),x=round(sat(-132+111*offset-20*pan-(w-1110)/2,804+viewPad-w,-4-viewPad)),y=horizon-197;
 g.drawImage(im,x,y,w,im.height);
 // Extend the water below the guard rail in steep switchbacks.
 g.drawImage(im,0,333,1110,37,x,y+370,w,120);
 rect(-viewPad,0,C.width,450,sea?'#100c3633':'#11264129')
}
// Reuse the exact asphalt rows. In a hairpin one distant row can shift sideways
// by many pixels. Only rows nearer than the object should hide branches and piers.
const roadLeft=new Int32Array(C.height),roadWidth=new Int32Array(C.height);
function clipRoad(u,bottom,left,right){
 // Most props don't cross the road. Build a clip only for overlapping rows.
 let path;
 const end=min(C.height,Math.ceil(bottom)+1);
 for(let y=Math.ceil(horizon+cameraHeight*u);y<end;y++){
   if(left>=roadLeft[y]+roadWidth[y]||right<=roadLeft[y])continue;
   if(!path){
     path=new Path2D();
     path.rect(-viewPad,0,C.width,C.height)
   }
   path.rect(roadLeft[y],y,roadWidth[y],1)
 }
 if(path)g.clip(path,'evenodd')
}
function landmark(kind,height,x,y,u,side,offset=6.4,foot=false){
 const sprite=art[kind],h=height*u,w=h*sprite.width/sprite.height;
 const cx=x+side*(offset*u+w*.5);
 if(cx+w*.5 < -viewPad||cx-w*.5>800+viewPad||h<2)return;
 if(foot){
   const l=cx-w*.59,r=cx+w*.59;
   const depth=courseIndex===1?4.55:3.5;
   g.save();clipRoad(u,y+depth*u,l-1.5*u-1,r+1.5*u+1);
   if(courseIndex===1){
     rect(l,y-1,r-l,u*.7+2,'#222440');
     rect(l,y-1,r-l,1+u*.12,'#807092');
     for(let j=-2;j<=2;j++)rect(cx+w*j*.23-u*.21,y+.55*u,u*.46,4*u,'#111830')
   }else{
     const base=courseIndex?'#203946':'#251c39';
     poly(base,l,y-1,r,y-1,r+.7*u,y+1.3*u,r+1.5*u,y+3.5*u,l-u,y+3.5*u,l-u*.7,y+2*u);
     rect(l,y-1,r-l,.25*u+1,courseIndex?'#465757':'#a85457')
   }
 }
 g.drawImage(sprite,round(cx-w/2),round(y-h),round(w),round(h));
 if(foot)g.restore();
 if(kind==='lantern')bloom(cx,y-h*.58,h*.31,h*.29,'#ff9336',.74);
 if(kind==='beacon')bloom(cx,y-h*.81,h*.43,h*.16,'#ffb44d',.62+.23*sin(clock*3))
}
function scenery(D,x,y,u,s,cliff,span){
 const tx=x+s*8.65*u,base=y-(cliff?2.95:0)*u;
 if(courseIndex===1){
   // Interleave working docks with stretches of open sea.
   if(span){
     if((D===624||D===4960||D===6760)&&s===-1)landmark('beacon',20,x,y+u*3,u,s,20,true);
     return
   }
   if(!cliff){
     if(D===36||D===2624||D===5528)landmark('beacon',13,x,y,u,s,9,true);
     if(D%192===96)landmark('crane',14,x,y,u,s,13,true)
   }else{
     if(D%144===32)landmark('crane',15,x,base,u,s);
     if(D%48===16||D%48===8)landmark('cargo',D%96<48?4:6,x,base,u,s)
   }
   return
 }
 if(span)return;
 if(courseIndex===2){
   if(cliff&&D%8===0||!cliff&&D%124===64){
     landmark('firs',9+2.4*sin(D*.5),x,base+.48*u,u,s,5.9,!cliff)
   }
   if(cliff&&D%44===28)landmark('lantern',2.4,x,base,u,s,6);
   if(!cliff&&(D===36||D===1092||D===3360||D===6052||D===8236||D===10608))landmark('pagoda',12,x,y,u,s,8,true);
   if(!cliff&&D%32===16)landmark('lantern',2.7,x,y,u,s,6.05,true);
   return
 }
 // The shop fronts, vending machines and shrine gates occupy clearings between trees.
 if(!cliff){
   const pos=D%320;
   if(pos===24||pos===20)landmark('vending',2.6,x,y,u,s,6.4,true);
   if(pos===36)landmark('shop',7.5,x,y,u,s,6.4,true);
   if(pos===196)landmark('torii',7,x,y,u,s,6.4,true);
   if(pos<48||abs(pos-196)<14)return
 }
 if(cliff||D%44===0||D%44===4||D%76===0){
   const kind=D%28===0?'sakura':D%12===4?'shade':'cedar',
    k=kind==='cedar',w=(k?4.6:9.8)*u,h=(k?12:9)*u*(1+sin(D)*.16);
   if(tx+w*.5 > -viewPad&&tx-w*.5<800+viewPad)
     g.drawImage(art[kind],round(tx-w/2),round(y-h-(cliff?1.6:.15)*u),round(w),round(h+.1*u))
 }
 if(!cliff){
   const w=6.2*u;
   if(tx+w > -viewPad&&tx-w<800+viewPad)g.drawImage(art.shade,0,0,258,100,round(tx-w/2),round(y-1.24*u),round(w),max(1,round(1.24*u)))
 }
}
const surrounds=[
 {wall:'wall',trim:'#d26058',rail:'#ffd1a3',beam:'#ff9942',lamp:'#ffe092',glow:'#ff6031'},
 {wall:'steel',trim:'#6099c5',rail:'#72edff',beam:'#27bbee',lamp:'#a5faff',glow:'#395aff'},
 {wall:'stone',trim:'#738c8a',rail:'#c34832',beam:'#56b0a3',lamp:'#dafff4',glow:'#49c3ae'}
];
