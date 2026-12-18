// Coordinates in metres along the centre line. Radius sign gives the turn direction.
const layouts=[[
 [95,216,79],[275,374,-65],[425,504,48],[540,664,-86],[724,817,-52],
 [883,1005,78],[1100,1214,57],[1260,1380,-63],[1455,1570,-133],
 [1650,1788,147],[1840,1930,48],[2010,2115,-58],[2145,2244,68],
 [2290,2380,-46],[2460,2544,-55],[2590,2700,62],[2780,2895,-98]
],[
 // Star Harbor: breakwater sweepers, switchback climb, port sprint.
 [145,344,-140],[416,564,78],[592,734,-63],[790,989,111],[1060,1150,-45],
 [1180,1265,42],[1288,1404,-67],[1492,1738,135],[1788,1885,-38],
 [1920,2010,39],[2060,2220,-76],[2256,2365,60],
 [2470,2574,51],[2596,2700,-43],[2724,2818,35],[2850,2950,-38],
 [3030,3185,76],[3230,3350,52],[3400,3506,-36],[3536,3630,39],
 [3660,3762,-48],[3815,3952,85],[3992,4105,-52],[4170,4274,36],
 [4310,4410,-34],[4450,4554,44],[4625,4750,-70],
 [4890,5110,155],[5190,5350,-88],[5382,5478,39],[5510,5618,-41],
 [5680,5800,57],[5840,5946,-54],[5980,6072,-37],[6104,6202,36],
 [6240,6392,-70],[6460,6590,60],[6630,6736,-35],[6760,6862,38],
 [6900,7050,-82]
],[
 // Mist River: wet firs, twin gorges, steep final descent.
 [105,220,62],[248,370,-58],[395,492,41],[520,616,-39],[650,786,65],
 [850,955,-42],[980,1072,35],[1100,1200,-36],[1250,1415,75],
 [1480,1615,-65],[1650,1775,57],[1830,1920,-34],[1950,2040,33],
 [2064,2165,-46],[2200,2310,49],[2370,2540,-85],[2600,2708,42],
 [2740,2830,-34],[2850,2940,32],[2970,3070,-38],[3110,3222,53],
 [3252,3380,60],[3415,3525,-52],
 [3630,3750,-58],[3780,3880,40],[3910,4000,-32],[4025,4116,34],
 [4142,4235,-35],[4280,4404,54],[4480,4630,-71],[4688,4790,44],
 [4825,4915,-33],[4940,5035,36],[5060,5160,-41],[5210,5330,48],
 [5370,5490,50],[5520,5610,-32],[5635,5720,31],[5745,5840,-36],
 [5870,5980,46],[6020,6180,-76],[6230,6340,47],[6370,6470,-42],
 [6510,6598,30],[6624,6714,-32],[6750,6880,57],[6920,7090,-77],
 [7270,7410,62],[7460,7550,-36],[7572,7662,32],[7686,7776,-31],
 [7800,7890,33],[7940,8060,-51],[8112,8214,41],[8250,8390,-61],
 [8440,8540,40],[8570,8660,-32],[8680,8764,30],[8790,8880,-34],
 [8920,9050,55],[9080,9180,-42],[9220,9380,68],[9430,9520,-33],
 [9540,9626,31],[9650,9740,-34],[9770,9860,33],[9910,10040,-54],
 [10080,10200,57],[10250,10330,-30],[10352,10440,31],[10466,10556,-34],
 [10600,10710,54]
]];
let bends,lengthM,sectorM,curve,heading,courseIndex;
function selectCourse(index){
 courseIndex=index;lengthM=routes[index].metres;sectorM=lengthM/3;
 bends=layouts[index];curve=new Float32Array(lengthM+400);heading=new Float32Array(curve.length);
 for(const [a,b,r] of bends)for(let z=a;z<b;z++){
   const k=sat(min(z-a,b-z)/19);curve[z]=k*k*(3-2*k)/r
 }
 for(let i=1;i<curve.length;i++)heading[i]=heading[i-1]+curve[i];
}
function kappa(d){let j=max(0,floor(d));return mix(curve[j],curve[j+1],d-j)}
const centers=new Float32Array(262),cameraHeight=3.13,cameraDistance=9.4;
let focal,horizon,heightF,eye,cam,travel=0;
function project(d){
 const z=sat(d-eye,1,259),i=floor(z),u=focal/z;
 return {x:400+(mix(centers[i],centers[i+1],z-i)-cam)*u,y:horizon+heightF/z,u,z}
}
const bores=[
 [[1440,1800,'榛 名 隧 道']],
 [[3032,3376,'星 港 隧 道'],[5640,5940,'灯 塔 隧 道']],
 [[1440,1800,'雾 川 隧 道'],[4360,4720,'双 峡 西 洞'],[5160,5512,'双 峡 东 洞'],[8984,9360,'云 松 隧 道']]
];
function tunnel(d){
 for(const b of bores[courseIndex])if(d>=b[0]&&d<b[1])return b;
 return null
}
function bridge(d){
 if(courseIndex===1)return d>210&&d<1210||d>1850&&d<2470||d>4760&&d<5450||d>6310&&d<7150;
 if(courseIndex===2)return d>785&&d<935||d>2280&&d<2540||d>4760&&d<5140||d>6980&&d<7450||d>9800&&d<10120;
 return d>840&&d<1180||d>2250&&d<2450
}
function sideAt(d){
 if(courseIndex)return floor(d/(courseIndex===1?950:720))%2?-1:1;
 return d<830||d>=1440&&d<2350?1:-1
}
function rail(a,b,side){
 const p=a.u,q=b.u,x=a.x+side*5.96*p,X=b.x+side*5.96*q,y=a.y,Y=b.y;
 const bar=(h,H,col)=>poly(col,x,y-p*h,X,Y-q*h,X,Y-q*H,x,y-p*H);
 bar(-.02,.2,'#24182b');bar(.19,.23,'#935065');bar(.34,.87,'#1b152d');bar(.43,.54,'#755573');bar(.68,.78,'#a28191');bar(.78,.87,'#ffd1a3');
 if(p>4){
    const w=max(1,p*.105);
    rect(x-w/2,y-p*1.02,w,p*1.03,'#241933');
    rect(x-w/2,y-p*1.02,w*.27,p,'#b4777c');
    rect(x-w*.8,y-p*1.15,w*1.7,w*1.5,'#fb6641');
    rect(x-w*.62,y-p*1.13,w*1.28,w*.65,'#ffed98')
 }
}
function marker(x,y,s,dir){
 rect(x-s*.055,y-1.97*s,s*.11,1.98*s,'#231635')
 rect(x-.56*s,y-2.45*s,1.12*s,1.09*s,'#ffdd8c');
 rect(x-.51*s,y-2.4*s,1.02*s,.99*s,'#c22f39');
 for(let i=0;i<2;i++){
   let u=x+dir*(i*.43-.4)*s;
   poly('#fff49f',u,y-2.31*s,u+dir*.25*s,y-2.31*s,u+dir*.54*s,y-1.91*s,u+dir*.25*s,y-1.51*s,u,y-1.51*s,u+dir*.25*s,y-1.91*s)
 }
}
function lamp(x,y,u,side){
 const col='#16152e';line(col,max(1,u*.115),x,y,x,y-u*5.85,x-side*.68*u,y-u*6.6,x-side*1.55*u,y-u*6.6);
 rect(x-side*1.66*u-.56*u,y-u*6.62,1.12*u,.15*u,'#2e1c36');
 rect(x-side*1.66*u-.5*u,y-u*6.5,u,max(1,.093*u),'#fff5b3');
 bloom(x-side*1.66*u,y-u*6.48,u*1.4,u*.88,'#ff8045',.86)
}
function wall(a,b,side,high,d){
 let x=a.x+side*a.u*6.04,X=b.x+side*b.u*6.04;
 const ht=high?6.5:3.04;
 if(side>0?min(x,X)>801:max(x,X)<-1)return;
 const p=a.u,q=b.u;
 poly('#221933',x,a.y+2,X,b.y+2,X,b.y-ht*q-1,x,a.y-ht*p-1);
 let left=floor(min(x,X)),w=abs(X-x);
 if(w>2){
   let n=min(14,Math.ceil(w/6));
   for(let j=0;j<n;j++){
      let t=j/n,s=mix(p,q,t),u=mix(x,X,t),v=mix(a.y,b.y,t);
      let col=high?'#272033':'#36243f';
      const m=round(w/n)+2;
      if(!high)g.drawImage(art.wall,round(t*226),0,max(1,floor(226/n)),166,round(u)-(side>0?m:0),floor(v-ht*s),m,round(ht*s+2));
      else rect(u-(side>0?m:0),v-ht*s,m,ht*s+2,col)
   }
 }
 function band(l,h,c){poly(c,x,a.y-p*l,X,b.y-q*l,X,b.y-q*h,x,a.y-p*h)}
 band(0,.27,'#181124');band(.28,.32,'#ce846b');
 band(ht-.18,ht,'#160f27');band(ht-.06,ht,high?'#db5540':'#d26058');
 if(high){
   band(1.4,2,'#793135');band(1.6,1.78,'#ff9942');band(3.9,4,'#6d474e');
   if(d%16===0){band(4.35,4.54,'#ffe092');bloom((x+X)/2,(a.y+b.y)*.5-2.22*(p+q),p,p,'#ff6031',.65)}
   line('#160f25',max(1,.08*p),x,a.y,x,a.y-6.32*p)
 }
}
// Port suspension piers stand on both sides of the elevated road.
function viaduct(x,y,u){
 for(const side of [-1,1]){
  const px=x+side*6.7*u;
  rect(px-.44*u,y-12*u,.88*u,12.5*u,'#191430');
  rect(px-.22*u,y-12*u,.36*u,12*u,'#4e477e');
  rect(px-.42*u,y-12*u,.09*u,12*u,'#6dd9f2');
  line('#232038',max(1,u*.11),px,y-11.4*u,x+side*11*u,y);
  bloom(px,y-12*u,u*1.4,u*1.4,'#fd466f',.68);
  rect(px-.11*u,y-12.2*u,.22*u,.22*u,'#ffc6bd');
  line('#9274cb',max(1,u*.1),px,y-10*u,x+side*4*u,y-8*u)
 }
 rect(x-6.7*u,y-8.3*u,13.4*u,.72*u,'#1e1a3b');
 rect(x-6.7*u,y-7.64*u,13.4*u,.085*u,'#84d8ee')
}
function drawRoad(){
 const v=car.v, d=car.d;
 const speed=v/54;
 eye=d-cameraDistance;focal=reduced?430:459-48*speed-13*car.kick;cam=car.x*.64+car.pan;
 horizon=round(185+(reduced?0:6*sin(d/115)+4*sin(d/69)));heightF=focal*cameraHeight;
 let vel=0;
 for(let i=1;i<262;i++){
   vel+=kappa(eye+i)*.76;centers[i]=centers[i-1]+sat(vel,-.98,.98)
 }
 let yaw=heading[floor(d)]+kappa(d)*(d-floor(d));
 let skyX=round(427-128*sin(yaw*.83)-car.pan*24);
 g.drawImage(art.valley,0,0,1600,640,skyX-718,horizon-211,1248,499);

 if(profile.course){
   const night=profile.course===1;
   rect(0,0,800,450,gradient(0,0,0,horizon+55,...(night?['#070c30f5','#28206bab','#55307833']:['#202f53eb','#6a839ec9','#8899aa77'])));
   if(night){
    for(let j=0;j<74;j++)rect((j*123+skyX*.35)%800,j*j%114,1.5,1.5,'#ffe8c3cc');
    bloom(skyX+150,52,49,49,'#74c8ff',.32);
    g.beginPath();g.arc(skyX+150,52,12,0,PI*2);g.fillStyle='#ffeac1';g.fill()
   }
 }
 // Each horizontal row looks up the road texture at its true perspective depth.
 const first=horizon+floor(heightF/250);
 for(let y=first;y<450;y++){
   const z=min(259,heightF/(y-horizon)),i=floor(z),u=focal/z;
   const x=400+u*(mix(centers[i],centers[i+1],z-i)-cam);
   const sy=(floor(-(z+eye)*64)&1023);
   const w=6*u;
   g.drawImage(art.road,0,sy,768,1,round(x-w),y,round(w*2),1)
   if(abs(kappa(z+eye))>.015&&sy%256<91)rect(x-u*4.9,y,9.8*u,1,'#ed492938')
   if(tunnel(z+eye)){
      for(const s of [-1,1])rect(x+s*3.1*u-u*.41,y,.82*u,1,sy%23<11?'#ff80352b':'#ff812216')
   }
 }
 rect(0,horizon,800,270,gradient(0,horizon,0,400,'#ff957d00','#cb659109','#170e2300','#100b2655'));
 if(tunnel(eye))rect(0,horizon,800,300,'#120c2066');
 const beam=project(d+9);
 bloom(beam.x+(car.x+sin(car.yaw)*5)*beam.u,beam.y+12,128,40,'#ffaa44',tunnel(d)?.59:.17);
 if(!tunnel(d))bloom(410+70*sin(yaw),horizon+36,292,92,'#ff753c',.2);
 // Draw immutable course positions from back to front so poles and wires never swim.
 let prevPole;
 for(let D=floor((eye+248)/4)*4;D>eye+.1;D-=4){
   const a=project(D),b=project(D+4),{x,y,u,z}=a,high=tunnel(D);
   let cliff=sideAt(D);
   if(high){
      const h=6.32,Y=y-u*h,Y2=b.y-b.u*h;
      poly('#161126',x-6.3*u,Y-1,x+6.3*u,Y-1,b.x+6.3*b.u,Y2+1,b.x-6.3*b.u,Y2+1);
      for(let s of [-1,1]){
          wall(a,b,s,true,D);
          line('#59303d',max(1,.13*u),x+s*3*u,Y,b.x+s*3*b.u,Y2);
          if(D%12===0){
            line('#ffdb8c',max(1,.16*u),x+s*3*u,Y,b.x+s*3*b.u,Y2);
            bloom(x+s*3*u,Y,u*1.3,u*.6,'#ff7a2d',.83)
          }
      }
      if(D===high[0]){
        for(let j=-2;j<=2;j++){
           const sh=abs(j)*.85;
           g.drawImage(art[j===-1?'sakura':'shade'],x+(j*2.6-3.25)*u,Y-(10.6-sh)*u,6.5*u,(7-sh*.4)*u)
        }
        rect(x-u*8,Y-u*5.96,u*16,u*6,'#211933');
        for(let j=0;j<10;j++)rect(x-u*8,Y-(5.9-j*.38)*u,16*u,.085*u,'#3b2243');
        rect(x-u*8,Y-u*6,u*16,u*.14,'#db6750');
        for(const sign of [-1,1]){
          rect(x+sign*5*u,Y-u*1.2,.8*u,.14*u,'#ffcb64');
          bloom(x+sign*5*u,Y-u*1.2,1.2*u,.93*u,'#ff5924',.75)
        }
        for(let s of [-1,1])rect(x+(s>0?6:-8)*u,Y,2*u,6.5*u,'#181527');
        rect(x-u*6,Y-u*.22,u*12,.22*u,'#db6237');
        signText(x,Y-u*1.28,u,high[2])
      }
   }else{
      for(let s of [-1,1]){
        let isCliff=s===cliff&&!bridge(D);
        const tx=x+s*8.65*u;
        // The open side frames views into the valley, the other hugs the mountain.
        if(isCliff||(!bridge(D)&&(D%44===0||D%44===4||D%76===0))){
           const kind=D%28===0?'sakura':D%12===4?'shade':'cedar',
            k=kind==='cedar',w=(k?4.6:9.8)*u,h=(k?12:9)*u*(1+sin(D)*.16);
           if(tx+w*.5>0&&tx-w*.5<800)
             g.drawImage(art[kind],round(tx-w/2),round(y-h-(isCliff?1.6:.15)*u),round(w),round(h+.1*u))
        }
        if(!bridge(D)&&!isCliff){
          const w=6.2*u;
          if(tx+w>0&&tx-w<800)g.drawImage(art.shade,0,0,258,100,round(tx-w/2),round(y-1.24*u),round(w),max(1,round(1.24*u)))
        }
        if(isCliff)wall(a,b,s,false,D);
        else rail(a,b,s);
        if(s===-cliff&&D%36===0){
           const px=x+6.68*s*u,py=y;
           if(prevPole&&prevPole.s===s&&prevPole.D===D+36){
              for(let j=0;j<4;j++){
                 let f=7.8-j*.29,dx=(j%2-.5)*1.2;
                 g.strokeStyle='#17132ada';g.lineWidth=max(.72,u*.021);
                 g.beginPath();g.moveTo(px+u*dx,py-u*f);g.quadraticCurveTo((px+prevPole.px)/2,(py+prevPole.py-(f-.94)*(u+prevPole.u))/2,prevPole.px+prevPole.u*dx,prevPole.py-prevPole.u*f);g.stroke()
              }
           }
           if(px>-2*u&&px<800+2*u)pole(px,py,u*.027);
           prevPole={px,py,u,D,s}
        }
        if(s===cliff&&D%28===0)lamp(x+s*5.72*u,y,u,s);
        const k=kappa(D+5);
        if(k*s<-.006&&D%12===0)marker(x+s*5.6*u,y,u,-s)
      }
   }
   if(courseIndex===1&&bridge(D)&&D%160===0)viaduct(x,y,u);
   if(D%sectorM===0&&D>0&&D<=lengthM){
      const end=D===lengthM;
      for(const s of [-1,1])rect(x+s*5.63*u-u*.13,y-5.9*u,u*.26,6*u,'#181226');
      rect(x-5.83*u,y-6*u,11.66*u,1.48*u,end?'#da2041':'#27224c');
      rect(x-5.82*u,y-4.55*u,11.64*u,.08*u,'#ffbd6a');
      signText(x,y-5.25*u,u,end?'🏁  FINISH  🏁':'SECTOR   0'+(D/sectorM+1))
   }
   if(D===0||D===lengthM){
     for(let j=0;j<2;j++)for(let n=-10;n<10;n++)
       rect(x+n*u*.54,y+j*.16*u,.55*u,.17*u,(n+j)%2?'#efdbc6':'#20182a')
   }
 }
 if(!profile.course&&!tunnel(eye))bloom(skyX,horizon-104,165,150,'#ff6131',.17);
 if(profile.course){
   rect(0,0,800,450,profile.course===1?'#06174557':'#19324e4d');
   if(profile.course===2&&!tunnel(d))rect(0,horizon-92,800,210,gradient(0,horizon-92,0,horizon+118,'#9ac7d000','#a1c0d35c','#8abbee00'));
   bloom(400,284,150,72,'#b0e6ff',.24)
 }
 const bore=tunnel(eye);
 if(bore&&eye>bore[1]-60){const p=project(bore[1]);bloom(p.x,p.y-2*p.u,8*p.u,5*p.u,'#ff9766',.7)}
}
function signText(x,y,u,label){
 g.save();g.textAlign='center';g.textBaseline='middle';g.font='italic bold '+max(2,round(u*.85))+'px Arial,Microsoft YaHei';g.fillStyle='#fff5cc';g.fillText(label,x,y,10*u);g.restore()
}
