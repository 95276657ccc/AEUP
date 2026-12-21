// One original score arranged for seven scenes. One step = a sixteenth note.
let musicOn=true,bus,nextBeat=0,step=0,drums,track='',driveStep=0;
const tracks={
 title:  {bpm:104,gain:.73,bass:[29,31,33,36,29,31,33,33]},
 tour:   {bpm:120,gain:.65,bass:[26,29,33,31,26,29,31,28]},
 garage: {bpm:88, gain:.78,bass:[33,26,31,36,29,28,26,28]},
 count:  {bpm:120,gain:.52,bass:[33,28]},
 drive:  {bpm:148,gain:.72},
 pause:  {bpm:74, gain:.57,bass:[29,33,26,28]},
 finish: {bpm:112,gain:.74,bass:[36,31,33,29,36,31,29,31]}
};
function initMusic(){
 drums=ac.createBuffer(1,Math.ceil(ac.sampleRate*.24),ac.sampleRate);
 const sample=drums.getChannelData(0);
 for(let i=0;i<sample.length;i++)sample[i]=Math.random()*2-1
}
function voice(time,note,len,level,shape,detune=0,attack=.006){
 const o=ac.createOscillator(),a=ac.createGain();
 o.type=shape;
 o.frequency.value=440*2**((note-69+detune)/12);
 if(note===-1){o.frequency.setValueAtTime(165,time);o.frequency.exponentialRampToValueAtTime(41,time+.09)}
 a.gain.setValueAtTime(.0001,time);
 a.gain.linearRampToValueAtTime(level,time+attack);
 a.gain.exponentialRampToValueAtTime(.001,time+len);
 o.connect(a).connect(bus);o.start(time);o.stop(time+len+.004)
}
function drum(time,snare,level=1){
 const o=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain(),len=snare?.176:.067;
 o.buffer=drums;f.type='highpass';f.frequency.value=snare?1300:8500;
 a.gain.setValueAtTime((snare?.23:.15)*level,time);
 a.gain.exponentialRampToValueAtTime(.001,time+len);
 o.connect(f).connect(a).connect(bus);o.start(time);o.stop(time+len)
}
function raceBeat(time){
   let n=step%16,m=floor(step/16)%16,root=[33,29,36,31,33,29,31,28,29,31,33,36,29,31,28,28][m],minor=[33,28].includes(root);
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
}
// Open voicings over a shared A minor / C major palette. The bass moves independently.
const chords={
 26:[53,60,64,69],28:[55,59,62,66],29:[53,60,64,69],
 31:[55,59,62,69],33:[55,60,64,71],36:[55,59,64,67]
};
const melodies={
 title:[[76,79,81,84],[83,79,74,76],[76,72,69,72],[71,72,76,79]],
 garage:[[72,71,67,64],[65,69,72,76],[74,71,69,67],[64,67,72,71]],
 finish:[[79,84,83,79],[74,79,81,83],[84,88,86,84],[81,79,76,72]]
};
function sceneBeat(time,scene,tick){
 const n=step%16,m=floor(step/16)%16,root=scene.bass[m%scene.bass.length],notes=chords[root];
 const rest=track==='pause',garage=track==='garage',tour=track==='tour';
 if(track==='count'){
   if(!n)voice(time,root,1.9,.27,'triangle');
   if(n%2===0||step>16)voice(time,notes[n%4]+12,.18,.06+step*.004,'triangle');
   return
 }
 // Detuned, slowly swelling pad. Let it ring over the following bar.
 if(n===0){
   for(const note of notes){
     voice(time,note,tick*22,.088,'triangle',-.045,.17);
     voice(time,note,tick*18,.065,'sine',.04,.24)
   }
   voice(time,root,tick*13,.31,'sine')
 }
 if(rest){
   if(n===4||n===12)voice(time,notes[(m+n/4)%4]+12,2,.08,'sine',0,.11);
   return
 }
 const swing=garage&&n%4===2?.039:0;
 if((tour||track==='finish')?n%4===0:n===0||n===10||n===7&&m%2)voice(time,-1,.29,garage?.32:.43,'sine');
 if(n%8===4){drum(time,true,garage?.31:.52);voice(time,51,.13,.12,'triangle')}
 if(n%4===2||tour&&n%2===0)drum(time+swing,false,.36);
 if([0,6,10,14].includes(n))voice(time+swing,root+(n===14?12:0),4*tick,.25,'triangle');
 if(tour){
   if(n%2===0){
     const note=notes[[0,1,2,1,3,2,1,2][n/2]]+(m%4===3?12:0);
     voice(time,note,.37,.14,'triangle');voice(time+tick*3,note,.3,.05,'sine')
   }
   if(n===0&&m%2===0)voice(time,notes[2]+12,1.7,.13,'sine',0,.12);
   return
 }
 const hit=(garage?[2,7,10,14]:[0,6,9,12]).indexOf(n);
 if(hit<0||m%4===3&&hit>1||m>=8&&m<12&&hit%2)return;
 const note=melodies[track][m%4][hit]-(m>=8&&m<12?12:0),t=time+swing;
 voice(t,note,garage?1.18:.79,.16,garage?'sine':'triangle',0,.015);
 voice(t,note+12,.36,.043,'sine',.05);
 voice(t+tick*3,note,.53,.058,'sine');
 if(m%8>=4)voice(t,note-12,.65,.084,'triangle')
}
function backing(){
 const sceneMode=mode==='guide'?(practice.paused||practice.stopped?'pause':'drive'):mode;
 const now=ac.currentTime,want=musicOn&&!muted&&!document.hidden?sceneMode:'';
 if(track!==want){
   if(track==='drive')driveStep=step;
   if(bus)bus.gain.setTargetAtTime(0,now,want?.105:.022);
   track=want;
   if(!track)return;
   if(!drums)initMusic();
   // A fresh gain node isolates the release tails of the outgoing arrangement.
   bus=ac.createGain();bus.gain.value=0;bus.connect(master);
   bus.gain.setTargetAtTime(tracks[track].gain,now,track==='drive'?.04:.14);
   step=track==='drive'?driveStep:0;nextBeat=now+.015
 }
 if(!track)return;
 const scene=tracks[track],tick=15/scene.bpm;
 if(nextBeat<now)nextBeat=now+.012;
 while(nextBeat<now+.16){
   if(track==='drive')raceBeat(nextBeat);else sceneBeat(nextBeat,scene,tick);
   step++;nextBeat+=tick
 }
}
