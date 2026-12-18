function lens(q){
 return (mode==='title'||mode==='garage')?1850:935
}
function projectLocal(X,Y,Z,q){
 const h=sqrt(1-q*q),k=1/(1-(Y*h+Z*q)/lens(q));
 return [X*k,(Y*q-Z*h)*k]
}
function stampSurface(stage,vol,{M,bx,by,bz,partId},{squash:q,lift:h}){
 const {surf:t,rgb}=vol,{zBuf,buf32,idBuf,aw}=stage;
 const inv=1/lens(q),tag=partId<<7;
 // Project the visible shell and fill a subpixel footprint in the shared z buffer.
 // A distance bias chooses the nearest texel between adjacent overlapping samples.
 for(let n=0;n<t.count;n++){
   const x=t.x[n],y=t.y[n],z=t.z[n];
   const X=bx+x*M[0]+y*M[1]+z*M[2],Y=by+x*M[3]+y*M[4]+z*M[5],Z=bz+x*M[6]+y*M[7]+z*M[8];
   const d=Y*h+Z*q,k=1/(1-d*inv),sx=ax+X*k,sy=ay+(Y*q-Z*h)*k;
   const u=sx|0,v=sy|0,i=u+v*aw,dx=sx-u,dy=sy-v;
   const r=t.vi[n]*3,rgba=pigment(rgb[r],rgb[r+1],rgb[r+2]);
   const a=d-2.4*(dx*dx+dy*dy),b=a+4.8*dx-2.4,c=a+4.8*dy-2.4,e=c+4.8*dx-2.4;
   if(a>zBuf[i]){zBuf[i]=a;buf32[i]=rgba;idBuf[i]=tag}
   if(b>zBuf[i+1]){zBuf[i+1]=b;buf32[i+1]=rgba;idBuf[i+1]=tag}
   if(c>zBuf[i+aw]){zBuf[i+aw]=c;buf32[i+aw]=rgba;idBuf[i+aw]=tag}
   if(e>zBuf[i+aw+1]){zBuf[i+aw+1]=e;buf32[i+aw+1]=rgba;idBuf[i+aw+1]=tag}
 }
}
// Draw the small registration at screen resolution. The baked plate remains visible
// in the ghost, reflections and at grazing angles where the bumper hides the plate.
const plate=canvas(128,48);
{
 const c=plate.getContext('2d');
 c.fillStyle='#fff1d5';c.fillRect(0,0,128,48);
 c.fillStyle='#d7c7c1';c.fillRect(0,0,128,6);
 c.fillStyle='#172836';c.font='bold 43px "Arial"';c.textAlign='center';
 c.fillText('13-954',64,41,114)
}
function lettering(pt,sa,ca,display){
 if(ca<-.46){
   const [x,y]=pt(16.5,-159,44.5),[X,Y]=pt(-16.5,-159,44.5),[u,v]=pt(16.5,-159,30.5);
   g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
   g.transform((X-x)/128,(Y-y)/128,(u-x)/48,(v-y)/48,x,y);
   g.drawImage(plate,0,0);g.restore()
 }
 if(!display||abs(sa)<.48)return;
 const side=Math.sign(sa);
 const [x,y]=pt(side*63,5,49.5),[X,Y]=pt(side*63,5-side*45,49.5),[x2,y2]=pt(side*63,5,43);
 g.save();
 g.transform((X-x)/90,(Y-y)/90,(x2-x)/13,(y2-y)/13,x,y);
 const painted=mode==='garage'?previewPaint:profile.wearing[0];
 g.fillStyle=painted?'#ffd64d':'#d5d1dd';
 g.fillRect(-91,-14,182,28);
 g.font='bold 22px "Yu Gothic","Microsoft YaHei",sans-serif';g.textAlign='center';g.textBaseline='middle';
 g.fillStyle='#141324';g.fillText('峠   /   PASS CLUB',0,2,168);g.restore()
}
