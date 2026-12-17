// A surface-only projection of runtime.js's decoded strips for the fast chase camera.
// Interior voxels cannot be seen. One shared depth buffer handles the four moving wheels.
function stampSurface(stage,vol,{M,bx,by,bz,partId},{originX,originY,squash:q,lift:h}){
 const {surf:t,rgb}=vol,{zBuf,buf32,idBuf,aw}=stage;
 for(let n=0;n<t.count;n++){
   let x=t.x[n],y=t.y[n],z=t.z[n];
   let X=bx+x*M[0]+y*M[1]+z*M[2],Y=by+x*M[3]+y*M[4]+z*M[5],Z=bz+x*M[6]+y*M[7]+z*M[8];
   let i=((originX+.5+X)|0)+aw*((originY+.5+Y*q-Z*h)|0),d=Y*h+Z*q;
   // Cover the second cell only when the sample straddles a pixel boundary.
   if(abs((originX+X)-round(originX+X))>.32){
     const j=i+(originX+X>round(originX+X)?1:-1);
     if(d-1.4>zBuf[j]){const r=t.vi[n]*3;zBuf[j]=d-1.4;buf32[j]=pigment(rgb[r],rgb[r+1],rgb[r+2]);idBuf[j]=partId<<7}
   }
   if(d>zBuf[i]){
     const r=t.vi[n]*3;
     zBuf[i]=d;buf32[i]=pigment(rgb[r],rgb[r+1],rgb[r+2]);idBuf[i]=partId<<7
   }
 }
}
function seal(){
 const {zBuf,buf32,idBuf,aw}=stage;
 for(let i=aw+1;i<idBuf.length-aw-1;i++){
   if(!idBuf[i-1]||!idBuf[i+1]||!idBuf[i-aw]||!idBuf[i+aw])continue;
   if(zBuf[i-aw]-zBuf[i]>6&&zBuf[i+aw]-zBuf[i]>6){
     const j=zBuf[i-aw]<zBuf[i+aw]?i+aw:i-aw;
     idBuf[i]=idBuf[j];buf32[i]=buf32[j];zBuf[i]=zBuf[j]
   }else if(zBuf[i-1]-zBuf[i]>4&&zBuf[i+1]-zBuf[i]>4){
     const j=zBuf[i+1]<zBuf[i-1]?i+1:i-1;
     idBuf[i]=idBuf[j];buf32[i]=buf32[j];zBuf[i]=zBuf[j]
   }
 }
}
function lettering(x,y,s,sa,ca,q){
 if(s<1.5||abs(sa)<.57)return;
 const side=Math.sign(sa);
 g.save();
 g.translate(x+s*(42*side*ca-3*sa),y+s*((42*side*sa+3*ca)*q-36.5*sqrt(1-q*q)));
 g.transform(s*abs(sa),-s*side*ca*q,0,s*sqrt(1-q*q),0,0);
 g.fillStyle='#e6e3ed';g.fillRect(-31,-5,62,10);
 g.font='bold 24px "Yu Gothic","Microsoft YaHei",sans-serif';g.textAlign='center';g.textBaseline='middle';g.scale(.36,.37);g.fillStyle='#161323';g.fillText('藤原とうふ店 (自家用)',0,2,161);g.restore()
}
