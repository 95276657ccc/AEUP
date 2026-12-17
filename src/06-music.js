// Original 148 BPM sequence. Schedule with the audio clock, independent of render Hz.
let musicOn=true,bus,nextBeat=0,step=0,drums;
const tickSec=60/148/4;
function initMusic(){
 bus=ac.createGain();bus.gain.value=0;bus.connect(master);
 drums=ac.createBuffer(1,Math.ceil(ac.sampleRate*.24),ac.sampleRate);
 const sample=drums.getChannelData(0);
 for(let i=0;i<sample.length;i++)sample[i]=Math.random()*2-1
}
function voice(time,note,len,level,shape,detune=0){
 const o=ac.createOscillator(),a=ac.createGain();
 o.type=shape;
 o.frequency.value=440*2**((note-69+detune)/12);
 if(note===-1){o.frequency.setValueAtTime(165,time);o.frequency.exponentialRampToValueAtTime(41,time+.09)}
 a.gain.setValueAtTime(.0001,time);
 a.gain.linearRampToValueAtTime(level,time+.006);
 a.gain.exponentialRampToValueAtTime(.001,time+len);
 o.connect(a).connect(bus);o.start(time);o.stop(time+len+.004)
}
function drum(time,snare){
 const o=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain(),len=snare?.176:.067;
 o.buffer=drums;f.type='highpass';f.frequency.value=snare?1300:8500;
 a.gain.setValueAtTime(snare?.23:.15,time);
 a.gain.exponentialRampToValueAtTime(.001,time+len);
 o.connect(f).connect(a).connect(bus);o.start(time);o.stop(time+len)
}
function backing(){
 if(!bus)initMusic();
 const now=ac.currentTime,active=musicOn&&mode==='drive'&&!muted;
 bus.gain.setTargetAtTime(active?.72:0,now,.06);
 if(!active){nextBeat=0;if(mode==='count')step=0;return}
 if(nextBeat<now)nextBeat=now+.012;
 while(nextBeat<now+.14){
   let n=step%16,m=floor(step/16)%16,root=[33,29,36,31,33,29,31,28,29,31,33,36,29,31,28,28][m],minor=[33,28].includes(root);
   const time=nextBeat;
   if(n%4===0)voice(time,-1,.24,.72,'sine');
   if(n%8===4){drum(time,true);voice(time,50,.14,.19,'triangle')}
   if(n%4===2||m%4===3&&n>12)drum(time,false);
   if(n%4!==0)voice(time,root+(n%4===3?12:0),.137,.35,'triangle');
   if(n===2||n===6||n===10||n===13){
     for(const k of [0,minor?3:4,7])voice(time,root+24+k,.27,.065,'sawtooth')
   }
   const keynotes=[[76,76,79,81,84,83,81,79],[76,77,81,84,81,79,76,72],[74,76,79,83,86,83,81,79],[76,80,83,86,83,80,76,71]];
   if(m>=4&&n%2===0&&n!==6&&n!==12){
     let note=keynotes[root===29?1:root===31?2:root===28?3:0][(n/2+(m>7?3:0))%8];
     voice(time,note,.34,.14,'triangle');voice(time,note,.28,.048,'sawtooth',-.1);voice(time+.306,note,.29,.044,'triangle')
   }
   step++;nextBeat+=tickSec
 }
}
