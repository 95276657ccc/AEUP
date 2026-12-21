"""python tools/test.py checks/mountains.py -- geometry, render and full physics runs."""
import base64
from io import BytesIO
from PIL import Image

p.wait_for_function('()=>ready')
errors=[]
p.on('pageerror',lambda error:errors.append(str(error)))
# Namespacing leaves old 3 km scores recoverable without using them for the longer roads.
ev("""()=>{
 profile.owned.fill(true);profile.runs=4;
 profile.records['1-0']={best:64,ghost:[[0,0,0]]};
 profile.records['2-0']={best:65,ghost:[[0,0,0]]};
 profile.course=1;persist()
}""")
p.reload()
p.wait_for_function('()=>ready')
assert ev("best===0&&!ghost.length&&profile.records['1-0'].best===64")
assert ev("""()=>routes.every((r,i)=>{
 selectCourse(i);
 return lengthM===r.metres&&sectorM%4===0&&
 bends.every(([a,b,r],n)=>a<b&&a>(bends[n-1]?.[1]||0)&&b<lengthM&&r)&&
 curve.every(Number.isFinite)&&heading.every(Number.isFinite)
})""")
# Measure every two degrees, including the bounding rectangle used by the sprite blit.
p.keyboard.press("g")
board=Image.new('RGB',(1920,885))
for i in range(3):
    bounds=ev("""i=>{
     preview=i;previewPaint=false;hold=60;
     let outside=0,minimum=Infinity,maximum=0,last=0,jump=0;
     for(let angle=0;angle<=360;angle+=2){
       renderCar(angle*PI/180,.29,0,0,0,0);
       let area=0;
       for(let j=0;j<stage.buf32.length;j++)if(stage.buf32[j]){
          if(j%frameW<2||j%frameW>=frameW-2||j<2*frameW||j>=frameW*(frameH-2))outside++;
          area++
       }
       if(last)jump=max(jump,abs(area/last-1));
       last=area;minimum=min(minimum,area);maximum=max(maximum,area)
     }
     return [outside,minimum,maximum,jump]
    }""",i)
    print('body',i,'edge hits, min/max, worst area step',bounds)
    assert bounds[0]==0 and bounds[1]>9000 and bounds[3]<.09
    for j,yaw in enumerate([.35,1.57,2.55,3.14]):
        png=ev("""a=>{turnAngle=a;title();return C.toDataURL()}""",yaw)
        im=Image.open(BytesIO(base64.b64decode(png.split(',')[1])))
        board.paste(im.crop((235,78,715,373)),(j*480,i*295))
    assert ev("""()=>{const raw=bodyMesh();previewPaint=true;const painted=bodyMesh();
     return raw.surf===painted.surf&&raw.rgb.some((v,j)=>v!==painted.rgb)}""")
board.save('checks/fleet.png')
pilot="""()=>{launch();setMode('drive');key.add('ArrowUp');
for(let j=0;j<66000&&mode==='drive';j++){
 if(j%12===0){
   let {x,v,vx,d}=car,k=kappa(d+.19*v);
   const bend=bends.find(([a,b,r])=>b>d+12&&a-d<42&&abs(r)<(profile.course===2?36:38));
   const brake=bend&&v>1.20*cornerSpeed(1/bend[2],profile.course===2&&!tunnel(bend[0]),fleet[profile.ride]);
   if(brake)key.add('ArrowDown');else key.delete('ArrowDown');
   const target=k*v*.268/.242-x*.18-vx*.058;
   const drift=Math.abs(k)>.014&&Math.abs(target)>.45&&Math.abs(x)<2.6;
   for(let [code,down] of [['ArrowLeft',target<-.38],['ArrowRight',target>.38],['Space',drift]])down?key.add(code):key.delete(code)
 }
 update(1/120)
}
return [format(car.time),car.hits,car.perfect,car.boosts,car.splits.map(t=>round(t))]}"""
for i in range(3):
    for j in range(3):
        ev("([i,j])=>{profile.ride=j;profile.course=i;selectCourse(i);syncRecord()}",[i,j])
        result=ev(pilot)
        print('route',i,'ride',j,'time, hits, perfect, boosts, splits',result)
        assert ev("""mode==='finish'&&car.d===lengthM&&car.time>=lengthM/(fleet[profile.ride].limit/3.6)&&
            car.time>=[0,120,180][profile.course]&&
            car.splits.length===3&&car.splits[0]<car.splits[1]&&car.splits[1]<car.time&&
            car.top<=fleet[profile.ride].limit/3.6&&car.charge>=0&&bill.active&&bill.win&&ghost.length>car.time*9.9""")
p.reload()
p.wait_for_function('()=>ready')
assert ev("profile.records['2-0'].best===65&&profile.records[recordId()].best>180&&ghost.length>1800")
# Exercise geometry prior to each portal, all three timing gates and the rain/night HUD.
p.set_viewport_size({'width':1280,'height':720})
board=Image.new('RGB',(1600,900))
for i in (1,2):
    ev("""i=>{profile.ride=profile.course=i;selectCourse(i);syncRecord();launch();setMode('drive');
      car.turns=12;car.v=50;
      for(const d of [...bores[i].flatMap(([a,b])=>[a-48,a+8,b-24,b+10]),sectorM-32,sectorM*2-32,lengthM-32]){
       car.d=d;car.sector=floor(d/sectorM);car.time=d/45;raceScene(0);
       if(!$('distance').textContent.includes((lengthM/1000).toFixed(2)))throw Error('HUD distance');
      }
    }""",i)
    for j,d in enumerate(([450,2974] if i==1 else [5075,10204])):
        ev("""d=>{car.d=d;car.sector=floor(d/sectorM);car.time=d/42;car.v=51;car.x=0;car.yaw=0;
            raceScene(0);pause();$('frame').dataset.mode='drive'}""",d)
        im=Image.open(BytesIO(p.screenshot())).resize((800,450),Image.Resampling.LANCZOS)
        board.paste(im,(800*j,450*(i-1)))
        ev("setMode('drive')")
board.save('checks/mountains.jpg',quality=93,subsampling=0)
# Same camera on all three roads. Include close passes by a shop, a beacon and a pagoda.
board=Image.new('RGB',(1600,1350))
for i,spots in enumerate([(0,170),(0,510),(0,1070)]):
    for j,d in enumerate(spots):
        data=ev("""([i,d])=>{
            profile.course=i;profile.ride=0;selectCourse(i);resetCar();setMode('count');
            car.d=d;car.v=30;raceScene(0);return C.toDataURL()
        }""",[i,d])
        board.paste(Image.open(BytesIO(base64.b64decode(data.split(',')[1]))),(800*j,450*i))
board.save('checks/locations.jpg',quality=94,subsampling=0)
# On a switchback the near lane must occlude the bottom of a lower landmark.
# Render each prop alone so guardrails and other scenery cannot hide a regression.
for route, pos, landmark_m, side in [(1,480,624,-1),(2,9384,9488,1)]:
    visible, covered=ev("""([route,pos,D,side])=>{
        profile.course=route;selectCourse(route);resetCar();setMode('count');
        Object.assign(car,{d:pos,x:-3.9,v:50});drawRoad();
        const a=project(D);
        g.clearRect(0,0,C.width,C.height);
        scenery(D,a.x,a.y,a.u,side,false,bridge(D));
        const rgba=g.getImageData(0,0,C.width,C.height).data;
        let visible=0,covered=0;
        for(let y=0;y<C.height;y++){
            const p=y>a.y?project(eye+heightF/(y-horizon)):null;
            for(let x=0;x<C.width;x++){
                if(!rgba[4*(y*C.width+x)+1])continue;
                if(y<a.y)visible++;
                if(p&&abs(x+.5-p.x)<4.86*p.u)covered++
            }
        }
        return [visible,covered]
    }""",[route,pos,landmark_m,side])
    print('landmark',landmark_m,'visible pixels, pixels on near lane',visible,covered)
    assert visible>0 and covered==0, (route,pos,visible,covered)
assert not errors, errors
print('All three models and nine vehicle/course pairs OK')
