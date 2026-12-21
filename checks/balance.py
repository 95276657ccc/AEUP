"""python tools/test.py checks/balance.py — same inputs at 120 Hz, on the dusk course."""
p.wait_for_function('()=>ready')
results=ev("""()=>fleet.map((spec,i)=>{
 profile.ride=i;
 function start(speed=0,d=0){
   resetCar();setMode('drive');car.v=speed;car.d=d
 }
 function run(frames,...keys){
   key.clear();keys.forEach(k=>key.add(k));
   for(let j=0;j<frames;j++)update(1/120)
 }
 start();
 key.add('KeyW');
 while(car.v<100/3.6&&car.time<6)update(1/120);
 const launch=car.time;
 start(120/3.6);run(24,'KeyD');
 const turn=car.x;
 start(120/3.6);run(300,'KeyS','KeyW');
 const brake=car.d;
 start(40,462);run(78,'KeyW','KeyD','Space');
 const angle=car.yaw;
 run(36,'KeyW');
 const tail=car.slip;
 run(54,'KeyW');
 const exit=car.v*3.6;
 // Approach the long left from the outside and release 10 m before its exit.
 start(spec.cruise/3.6,1523);car.x=1.5;
 run(1,'KeyW','Space','KeyA');
 while(car.d<1560&&car.time<1)update(1/120);
 key.delete('Space');key.delete('KeyA');
 for(let j=0;j<139;j++){
   if(car.x<-2.5)key.add('KeyD');
   if(car.x>-.9)key.delete('KeyD');
   update(1/120)
 }
 const peak=car.top*3.6,clean=car.perfect===1&&!car.hits;
 // Give the car enough straight road to settle back to its unboosted limit.
 start(spec.limit/3.6,0);run(24,'KeyW');
 const coast=car.v*3.6;
 start(spec.cruise/3.6-1,0);run(120,'KeyW');
 const cruise=car.v*3.6;
 return {name:spec.name,launch,turn,brake,angle,tail,exit,peak,cruise,
    limits:clean&&abs(peak-spec.limit)<.01&&abs(cruise-spec.cruise)<.01&&
      cruise<coast&&coast<peak&&gear()===6&&rpm()<1}
})""")
for row in results:
    print({k:round(v,3) if isinstance(v,float) else v for k,v in row.items()})
    assert row['limits'] and row['peak']>row['cruise']>209
base,rs,gt=results
assert gt['launch']<base['launch']<rs['launch']<5
assert gt['brake']<base['brake']<rs['brake']
assert base['turn']>1.25*max(gt['turn'],rs['turn'])
assert rs['angle']>base['angle']>gt['angle']
assert rs['tail']>base['tail']>gt['tail']
assert rs['exit']>max(gt['exit'],base['exit'])+10
assert rs['peak']>gt['peak']>base['peak']
