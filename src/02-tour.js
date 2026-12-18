const fleet=[
 {name:'白隼 86',type:'均衡型',info:'转向灵活，适合熟悉路线',price:0,paint:'柠檬汽水',power:9.6,response:6.9,grip:1,boost:9,drag:4.3},
 {name:'赤焰 RS',type:'漂移型',info:'侧滑更久，出弯加速更强',price:600,paint:'樱花霞',power:9.35,response:6.3,grip:.97,boost:12,drag:3.6},
 {name:'蓝潮 GT',type:'抓地型',info:'湿地稳定，适合短按修正',price:1200,paint:'薄荷冰',power:9.45,response:8,grip:1.09,boost:7,drag:5}
];
const routes=[
 {name:'秋名山',metres:3000,sky:'黄昏',rival:'莲',pace:[30,56,82],gold:72,silver:88},
 {name:'星港岭',metres:7200,sky:'夜色',rival:'澪',pace:[57,115,173],gold:158,silver:190},
 {name:'雾川峠',metres:10800,sky:'阵雨',rival:'凛',pace:[88,180,274],gold:254,silver:305}
];
const orders=[
 {name:'完成 2 次出弯加速',test:c=>c.boosts>=2},
 {name:'顺弯转向 9 次',test:c=>c.turns>=9},
 {name:'有效漂移 80 米',test:c=>c.drift>=80}
];
const localTrial=location.protocol==='file:'&&new URLSearchParams(location.search).get('trial')!=='off';
const slot=localTrial?'akina-tour-local-v1':'akina-tour-free-v1',paintCost=450,stipend=120,dailyMax=4;
let profile,lockedSave=false,saveOK=true,bill=null,preview=0,previewPaint=false;
function dayNumber(){
 const d=new Date();
 return floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)
}
function newProfile(){
 return {version:1,coins:0,runs:0,course:0,ride:0,owned:[true,false,false],paints:[false,false,false],
  wearing:[false,false,false],wins:[false,false,false],records:{},day:dayNumber(),done:false,claims:0,lastOffer:0,
  stats:{starts:0,finishes:0,offers:0,opens:0,complete:0,cancel:0,empty:0,buys:0,after:0},awaitStart:false}
}
function checkDay(){
 const day=dayNumber();
 if(profile.day!==day){profile.day=day;profile.claims=0;profile.done=false}
 return orders[day%orders.length]
}
function validRecord(r){
 return r&&Number.isFinite(r.best)&&r.best>0&&Array.isArray(r.ghost)&&
  r.ghost.every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite))&&
  (!r.splits||Array.isArray(r.splits)&&r.splits.length===3&&r.splits.every(Number.isFinite))
}
function validProfile(p){
 const count=n=>Number.isSafeInteger(n)&&n>=0;
 return p?.version===1&&[p.ride,p.course,p.coins,p.runs,p.day,p.claims,p.lastOffer].every(count)&&
  p.course<3&&p.ride<3&&[p.owned,p.wins,p.paints,p.wearing].every(a=>
   Array.isArray(a)&&a.length===3&&a.every(b=>typeof b==='boolean'))&&p.owned[0]&&p.owned[p.ride]&&
  p.records&&typeof p.records==='object'&&!Array.isArray(p.records)&&Object.values(p.records).every(validRecord)&&
  [p.done,p.awaitStart].every(v=>typeof v==='boolean')&&Object.keys(newProfile().stats).every(k=>count(p.stats?.[k]))
}
function persist(){
 if(lockedSave)return false;
 try{
  const previous=localStorage.getItem(slot);
  if(previous&&validProfile(JSON.parse(previous)))localStorage.setItem(slot+'-bak',previous);
  localStorage.setItem(slot,JSON.stringify(profile));
  if(!saveOK)$('saveNote').textContent='';
  saveOK=true;return true
 }catch{
  saveOK=false;$('saveNote').textContent='本地保存失败 · 本次进度可能丢失';return false
 }
}
function loadTour(){
 profile=newProfile();
 try{
  const raw=localStorage.getItem(slot),bak=localStorage.getItem(slot+'-bak');
  const parse=s=>{try{return JSON.parse(s)}catch{return null}};
  const data=parse(raw);
  if(data?.version>1)throw Error('新版存档受保护');
  if(validProfile(data))profile=data;
  else if(validProfile(parse(bak))){
   profile=parse(bak);
   localStorage.setItem(slot,bak);
   $('saveNote').textContent='已恢复上一次本地备份'
  }else if(raw||bak)throw Error('存档异常，已保留原件');
  else{
   const old=parse(localStorage.getItem('akina86-v1'));
   if(validRecord(old))profile.records['0-0']={best:old.best,ghost:old.ghost}
  }
 }catch(e){
  lockedSave=true;saveOK=false;
  $('saveNote').textContent=(e.name==='Error'?e.message:'存储不可用')+' · 本次仅临时游玩'
 }
 checkDay();selectCourse(profile.course);syncRecord()
}
// Retain legacy 3 km PBs in storage but never race a short ghost on a long stage.
function recordId(i=profile.course){
 return i+'-'+profile.ride+(i?'-'+routes[i].metres:'')
}
function syncRecord(){
 const r=profile.records[recordId()];
 best=r?.best||0;ghost=r?.ghost||[]
}
function unlocked(i){return !i||profile.runs>=i*2||profile.wins[i-1]}
function gap(n,wallet=profile.coins){return n>wallet?'还差 '+(n-wallet)+' 山币':'可以入手'}
function remainingCost(){
 return fleet.reduce((n,v,i)=>n+(profile.owned[i]?0:v.price)+(profile.paints[i]?0:paintCost),0)
}
function goal(wallet=profile.coins){
 const i=profile.owned.indexOf(false);
 if(i>=0)return fleet[i].name+' · '+gap(fleet[i].price,wallet);
 const j=profile.paints.indexOf(false);
 if(j>=0)return fleet[j].paint+' · '+gap(paintCost,wallet);
 return ''
}
function delta(n){return (n>0?'+':n<0?'−':'±')+abs(n).toFixed(3)+' s'}
function settle(c){
 if(c.settled)return;
 c.settled=true;
 const order=checkDay(),p=profile,i=p.course,r=routes[i],prev=p.records[recordId()];
 const active=c.turns>=5,win=active&&c.time<r.pace[2],first=win&&!p.wins[i];
 const tier=c.time<r.gold?2:c.time<r.silver?1:0;
 const nowOpen=[1,2].filter(unlocked);
 c.splits.push(c.time);oldBest=best;
 const pb=!best||c.time<best;
 if(pb){
  best=c.time;ghost=record;
  p.records[recordId()]={best,ghost,splits:c.splits.slice()}
 }
 const items=[];
 p.stats.finishes++;
 if(active){
  p.runs++;
  items.push(['完赛',stipend]);
  if(tier)items.push([tier===2?'金牌':'银牌',tier*30]);
  if(c.hits<=3)items.push(['稳驾',20]);
  if(first){items.push(['首胜',100]);p.wins[i]=true}
  if(!p.done&&order.test(c)){items.push(['委托',60]);p.done=true}
 }
 const total=items.reduce((s,a)=>s+a[1],0);
 p.coins+=total;
 const offer=localTrial&&saveOK&&active&&p.runs-p.lastOffer>=2&&p.claims<dailyMax&&p.coins<remainingCost();
 if(offer){p.lastOffer=p.runs;p.stats.offers++}
 bill={active,win,first,tier,pb,items,total,previous:prev?.splits,
  opened:[1,2].find(n=>unlocked(n)&&!nowOpen.includes(n)),offer,choice:''};
 if(!persist())bill.offer=false
}
// This is an offline choice simulator only. It is never enabled on a hosted page.
function trialChoice(choice){
 if(!$('trial').open||!localTrial||mode!=='finish'||!bill?.offer||bill.choice||!saveOK)return;
 if(!['complete','cancel','empty'].includes(choice))return;
 checkDay();bill.choice=choice;
 profile.stats[choice]++;
 if(choice==='complete'&&profile.claims<dailyMax){
  profile.coins+=stipend;profile.claims++;profile.awaitStart=true
 }
 $('trial').close();persist();drawReceipt()
}
