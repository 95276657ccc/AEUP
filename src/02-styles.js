// Read the six exposed faces from a horizontal Z stack. No interior RGB, material
// or normal buffers are needed by the software renderer.
function surfaceStrip({data,width,height},{w,l,h}){
 if(width!==w*h||height!==l)throw Error('Wrong voxel strip dimensions');
 const layer=w*4,row=width*4;
 const exposed=(p,x,y,z)=>data[p]>127&&(
   !x||!y||!z||x===w-1||y===l-1||z===h-1||
   !data[p-4]||!data[p+4]||!data[p-row]||!data[p+row]||!data[p-layer]||!data[p+layer]);
 let count=0;
 for(let y=0;y<l;y++)for(let z=0;z<h;z++)for(let x=0;x<w;x++){
   if(exposed(row*y+layer*z+x*4+3,x,y,z))count++
 }
 const surf={count,x:new Uint16Array(count),y:new Uint16Array(count),z:new Uint16Array(count),vi:new Int32Array(count)};
 const rgb=new Uint8Array(count*3);
 let i=0;
 for(let y=0;y<l;y++)for(let z=0;z<h;z++)for(let x=0;x<w;x++){
   const p=row*y+layer*z+x*4;
   if(!exposed(p+3,x,y,z))continue;
   surf.x[i]=x;surf.y[i]=y;surf.z[i]=z;surf.vi[i]=i;
   rgb[i*3]=data[p];rgb[i*3+1]=data[p+1];rgb[i*3+2]=data[p+2];i++
 }
 return {surf,rgb}
}
function displayRide(){return mode==='garage'?preview:profile.ride}
const liveries=[];
function bodyMesh(){
 const i=displayRide(),src=meshes[i].body;
 if(!(mode==='garage'?previewPaint:profile.wearing[i]))return src;
 if(liveries[i])return liveries[i];
 const surf=src.surf,rgb=src.rgb.slice(),part=rigs[i].parts[0];
 const [ox,oy,oz]=part.offset;
 for(let j=0;j<surf.count;j++){
   const x=surf.x[j]+ox-80,y=surf.y[j]+oy,z=surf.z[j]+oz,p=j*3;
   const r=rgb[p],g=rgb[p+1],b=rgb[p+2];
   if(!i&&z>32&&r>143&&g>125&&b>110){
     rgb[p+1]=g*.81;rgb[p+2]=b*.15
   }else if(i===1&&(y>5||z>50)&&r>65&&r>g*1.5&&g>15&&b<165){
     rgb[p+1]=g*.65+r*.33;rgb[p+2]=r*.72
   }else if(i===2&&b>79&&b>r*1.65&&g>48&&g>b*.37){
     rgb[p]=r*.84;rgb[p+1]=b;rgb[p+2]=b*.82
   }else continue;
   if(abs(x+22)<6&&(y>225||z>88||y<23))rgb.set([34,45,56],p)
 }
 return liveries[i]={surf,rgb}
}
