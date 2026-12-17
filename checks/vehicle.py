"""Run with python tools/test.py checks/vehicle.py after rebuilding index.html."""
import base64
from io import BytesIO
from PIL import Image

p.wait_for_function('()=>ready')
p.keyboard.press('g')
result = ev("""()=>{
  hold=60;
  const board=canvas(1200,800),ctx=board.getContext('2d');
  const samples=[],bounds=[];
  for(let i=0;i<=360;i+=2){
    turnAngle=i*PI/180;
    renderCar(turnAngle,.29,0,0,0,0);
    let n=0,edge=false;
    for(let j=0;j<stage.buf32.length;j++)if(stage.buf32[j]){
      n++;
      if(j%frameW<2||j%frameW>=frameW-2||j<frameW*2||j>=frameW*(frameH-2))edge=true;
    }
    if(edge||n<10000)bounds.push(i);
    samples.push(n);
    if(i%30===0&&i<360){
      title();
      const j=i/30;
      ctx.drawImage(C,100,137,600,300,(j%3)*400,floor(j/3)*200,400,200);
    }
  }
  return {bounds,samples,board:board.toDataURL()}
}""")
assert not result['bounds'], result['bounds']
sizes=result['samples']
assert sizes[0]==sizes[-1] and all(abs(a-b)<.09*a for a,b in zip(sizes,sizes[1:]))
Path('checks/turntable.png').write_bytes(base64.b64decode(result['board'].split(',')[1]))
print('Full rotation OK', len(sizes), min(sizes), max(sizes))

# Freeze the simulation between captures by stepping in one browser task.
frames=ev("""()=>{
  resetCar();setMode('drive');
  const frames=[];
  function shot(){raceScene(0);frames.push(C.toDataURL())}
  car.d=52;car.time=4;car.v=32;shot();
  car.brake=true;shot();car.brake=false;
  for(const side of [-1,1]){
    resetCar();car.d=side>0?448:740;car.v=35;car.time=20;
    key.clear();key.add(side>0?'KeyD':'KeyA');key.add('Space');key.add('KeyW');
    for(let i=0;i<74;i++){update(1/120);effects(1/120)}
    if(!skids.length||!smoke.length||car.charge<=.44)throw Error('No drift');
    shot();key.clear();update(1/120);
    if(!car.boost)throw Error('No boost');
    shot()
  }
  resetCar();car.d=1526;car.v=40;car.time=42;shot();car.brake=true;shot();
  setMode('title');return frames
}""")
board=Image.new('RGB',(900,840))
for i,url in enumerate(frames):
    frame=Image.open(BytesIO(base64.b64decode(url.split(',')[1])))
    board.paste(frame.crop((175,200,625,410)),(450*(i%2),210*(i//2)))
board.save('checks/feedback.png')
print('Brake, drift, boost and tunnel captures OK')
