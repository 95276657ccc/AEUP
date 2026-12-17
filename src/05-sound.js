let ac,master,rev,engine,skid,air,muted=false;
function audio(){
 if(!window.AudioContext||muted)return;
 if(ac){if(ac.state==='suspended')ac.resume();return}
 ac=new AudioContext();master=ac.createGain();master.gain.value=.32;master.connect(ac.destination);
 const buffer=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate), data=buffer.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 function noise(f,q){
   let s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();g.gain.value=0;
   s.buffer=buffer;s.loop=true;b.type='bandpass';b.frequency.value=f;b.Q.value=q;
   s.connect(b).connect(g).connect(master);s.start();return g
 }
 skid=noise(1650,3.4);air=noise(380,.65);
 engine=ac.createGain();engine.gain.value=0;engine.connect(master);
 rev=[1,2,3.01,4.01,6,8.02].map((k,j)=>{
    const o=ac.createOscillator(),g=ac.createGain();g.gain.value=[.33,.38,.2,.26,.1,.04][j];
    o.connect(g).connect(engine);o.start();return [o,k]
 })
}
function gear(){return 1+[13,23,33,43].filter(v=>car.v>v).length}
function rpm(){return sat(.16+.84*car.v/[0,13,23,33,43,57][gear()])}
function tone(f,t,end=f){
 if(!ac)return;
 const o=ac.createOscillator(),a=ac.createGain(),n=ac.currentTime;
 o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,n+t);
 a.gain.setValueAtTime(.35,n);a.gain.exponentialRampToValueAtTime(.001,n+t);
 o.connect(a).connect(master);o.start();o.stop(n+t)
}
function collision(){tone(112,.27,28);tone(247,.13,31)}
function mixSound(){
 if(!ac)return;
 backing();
 const live=mode==='drive'||mode==='count',t=ac.currentTime;
 const ramp=(p,v)=>p.setTargetAtTime(v,t,.045);
 ramp(master.gain,muted?0:.32);
 ramp(engine.gain,live?(held('KeyW','ArrowUp')?.38:.19):0);
 ramp(skid.gain,live?car.slip*.85:0);
 ramp(air.gain,live?car.v*.006+car.hit*.85:0);
 if(live)for(const [o,k] of rev)ramp(o.frequency,(rpm()*119+car.slip*7+sin(clock*28)*1.2)*k)
}
