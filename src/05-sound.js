let ac,master,rev,engine,skid,air,muted=false;
let goBuffer,goSource;
function audio(){
 if(!window.AudioContext||muted)return;
 if(ac){if(ac.state!=='running')ac.resume();return}
 ac=new AudioContext();
 const bytes=Uint8Array.from(atob(goWav),c=>c.charCodeAt(0));
 ac.decodeAudioData(bytes.buffer).then(buffer=>{goBuffer=buffer}).catch(()=>console.warn('GO voice unavailable'));
 ac.onstatechange=()=>{initMixer();radioLabel()};
 initMixer()
}
function initMixer(){
 if(master||ac.state!=='running')return;
 master=ac.createGain();master.gain.value=.32;master.connect(ac.destination);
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
const shiftPoints=[13,23,33,43,54];
function gear(){return 1+shiftPoints.filter(v=>car.v>v).length}
function rpm(){
 const redline=shiftPoints[gear()-1]??fleet[profile.ride].limit/3.6;
 return sat(.16+.84*car.v/redline)
}
function tone(f,t,end=f,delay=0,level=.35){
 if(!master||muted||document.hidden)return;
 const o=ac.createOscillator(),a=ac.createGain(),n=ac.currentTime+delay;
 o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(end,n+t);
 a.gain.setValueAtTime(.0001,n);a.gain.linearRampToValueAtTime(level,n+.004);
 a.gain.exponentialRampToValueAtTime(.001,n+t);
 o.connect(a).connect(master);o.start(n);o.stop(n+t)
}
function startSignal(){
 if(!master||muted||document.hidden)return;
 if(!goBuffer)return tone(880,.52);
 tone(880,.24,880,0,.09);
 goSource=ac.createBufferSource();
 goSource.buffer=goBuffer;
 goSource.connect(master);
 goSource.onended=()=>{goSource=null};
 goSource.start()
}
function chime(notes,spacing=.077){
 notes.forEach((m,i)=>{
   const hz=440*2**((m-69)/12);
   tone(hz,i===notes.length-1?.55:.32,hz,i*spacing,.24);
   tone(hz*2,.15,hz*2.005,i*spacing,.065)
 })
}
function collision(){tone(112,.27,28);tone(247,.13,31)}
function mixSound(){
 if(!master)return;
 if(goSource&&(mode!=='drive'||muted||document.hidden))goSource.stop();
 backing();
 const live=mode==='drive'||mode==='count'||mode==='guide'&&!practice.paused&&!practice.stopped,t=ac.currentTime;
 const tail=mode==='finish'?sat(1-finale.age/1.35):0;
 const ramp=(p,v)=>p.setTargetAtTime(v,t,.045);
 ramp(master.gain,muted||document.hidden||rewardVideo.playing?0:.32);
 ramp(engine.gain,live?(mode!=='count'&&throttleOpen()?.38:.19):.29*tail);
 ramp(skid.gain,live?car.slip*.85:0);
 ramp(air.gain,live?car.v*.006+car.hit*.85:tail*car.v*.006);
 if(live||tail){
   const hz=rpm()*fleet[profile.ride].pitch+car.slip*7+sin(clock*28)*1.2;
   for(const [o,k] of rev)ramp(o.frequency,hz*k*(live?1:.35+.65*tail))
 }
}
