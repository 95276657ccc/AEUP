function checkOrderLabel(c){
 const order=orders[profile.day%orders.length];
 return profile.done?'巡回赛 · 已达标':order.test(c)?'委托达成 · 冲线领取':order.name
}
function clubLabels(){
 const p=profile;
 $('rideName').textContent=fleet[p.ride].name+'　/　'+p.coins+' 山币';
 $('homeGoal').textContent=routes[p.course].name+'　·　'+(p.runs?goal()||'全收藏 · 挑战最佳纪录':'顺弯转向 5 次，完赛得 120 山币');
 document.querySelectorAll('.wallet').forEach(el=>el.textContent=p.coins+' 山币')
}
function tour(){
 if(!ready)return;
 setMode('tour');title();
 const order=checkDay(),p=profile;
 $('routes').replaceChildren();
 $('review').hidden=location.protocol!=='file:';
 routes.forEach((r,i)=>{
  const b=document.createElement('button'),open=unlocked(i);
  b.disabled=!open;
  b.className='routeCard route'+i;
  const pb=p.records[recordId(i)]?.best;
  const status=p.wins[i]?'已战胜':open?'挑战':'未解锁';
  const tip=open?(pb?'最佳  '+format(pb):'金牌目标  '+format(r.gold)):'胜过'+routes[i-1].rival+' 或再完赛 '+(i*2-p.runs)+' 场';
  b.innerHTML='<small>0'+(i+1)+'　/　'+r.sky+'　'+(r.metres/1000).toFixed(1)+' km　'+layouts[i].length+' 弯</small><strong>'+r.name+'</strong>'+
   '<span>'+status+'　'+r.rival+'　'+format(r.pace[2])+'</span><span>'+tip+'</span><b>'+
   (open?(p.course===i?'当前路线 · 出发':'选择并出发')+'　❯':'待解锁')+'</b>';
  b.onclick=()=>{
   if(!unlocked(i))return;
   p.course=i;selectCourse(i);syncRecord();persist();launch()
  };
  $('routes').append(b)
 });
 $('mission').textContent='今日委托　/　'+order.name+' 并有效完赛　'+(p.done?'✓ 已领取':'＋60 山币')+'　　　当前车辆　'+fleet[p.ride].name
}
function openFleet(){
 preview=profile.ride;previewPaint=profile.wearing[preview];showFleet()
}
function showFleet(){
 const p=profile,i=preview,s=fleet[i],owned=p.owned[i];
 $('fleet').replaceChildren();
 fleet.forEach((v,j)=>{
  const b=document.createElement('button');
  b.classList.toggle('viewing',i===j);
  b.innerHTML='<small>0'+(j+1)+'</small>'+v.name+'<span>'+(p.ride===j?'出战':p.owned[j]?'已入库':v.price+' 山币')+'</span>';
  b.onclick=()=>{endDelivery();preview=j;previewPaint=p.wearing[j];showFleet()};
  $('fleet').append(b)
 });
 $('carName').textContent=s.name;
 $('handling').textContent=s.type+' · '+s.info+'　｜　极速 '+s.cruise+'　出弯加速 '+s.limit+' km/h';
 $('equip').disabled=owned?p.ride===i:p.coins<s.price;
 $('equip').textContent=owned?(p.ride===i?'当前出战':'切换出战'):(p.coins<s.price?gap(s.price):'购买并出战 · '+s.price);
 $('previewPaint').textContent=previewPaint?'预览原色':'试色 · '+s.paint;
 $('paint').disabled=!owned||(!p.paints[i]&&p.coins<paintCost);
 $('paint').textContent=p.paints[i]?(p.wearing[i]?'使用原色':'装备 '+s.paint):'购入 '+s.paint+' · '+paintCost;
 document.querySelector('.launch').textContent='驾驶 '+fleet[p.ride].name+'　❯';
 $('garageHelp').textContent=!owned?'入库后可购买涂装':!p.paints[i]?'涂装仅改变外观':'涂装已入库';
 clubLabels()
}
function purchase(paint){
 const p=profile,i=preview;
 if(mode!=='garage'||paint&&!p.owned[i])return;
 const inventory=paint?p.paints:p.owned,fresh=!inventory[i],cost=paint?paintCost:fleet[i].price;
 if(fresh){
  if(p.coins<cost)return;
  p.coins-=cost;inventory[i]=true;p.stats.buys++
 }
 if(paint)p.wearing[i]=!p.wearing[i];
 else p.ride=i;
 previewPaint=p.wearing[i];syncRecord();persist();labels();showFleet();
 if(fresh)deliver(paint,cost);
 else{endDelivery();chime([67,72])}
}
function drawReceipt(){
 const c=car,b=bill,p=profile,r=routes[p.course];
 $('overline').textContent='FINISH　/　'+r.name+'　·　'+fleet[p.ride].name;
 $('medal').dataset.tier=b.active?b.tier:'practice';
 $('medal').querySelector('strong').textContent=b.active?['铜牌','银牌','金牌'][b.tier]:'练习';
 $('status').textContent=format(c.time);
 $('compared').classList.toggle('bestRun',b.pb);
 $('compared').textContent=!oldBest?'首次完赛':b.pb?'新纪录　快 '+(oldBest-c.time).toFixed(3)+' 秒':
   c.time===oldBest?'追平最佳':'距最佳　'+delta(c.time-oldBest);
 $('rival').textContent=!b.active?'仅计时 · 未挑战对手':b.win?(b.first?'首次战胜 ':'战胜 ')+r.rival:
   '对手 '+r.rival+'　'+delta(c.time-r.pace[2]);
 $('stats').replaceChildren();
 for(const stat of ['极速 '+round(c.top*3.6)+' km/h','漂移 '+floor(c.drift)+' m','完美出弯 '+c.perfect+' 次','碰撞 '+c.hits+' 次']){
   const span=document.createElement('span');span.textContent=stat;$('stats').append(span)
 }
 $('segments').replaceChildren();
 for(let i=0;i<3;i++){
  const t=c.splits[i]-(c.splits[i-1]||0),prior=b.previous;
  const diff=prior?t-(prior[i]-(prior[i-1]||0)):0;
  const seg=document.createElement('span');
  seg.innerHTML='<small>S'+(i+1)+'</small> '+t.toFixed(3)+'<b class="'+(diff<=0?'ahead':'behind')+'">'+(prior?delta(diff):'首次记录')+'</b>';
  $('segments').append(seg)
 }
 $('payout').classList.toggle('practice',!b.active);
 $('turnCount').textContent=c.turns;
 $('earnings').textContent=b.active?b.items.map(([name,n])=>name+' +'+n).join('　'):
   '还差 '+(5-c.turns)+' 个弯　·　在 5 个不同弯内顺向转弯，完赛领 '+stipend+' 山币';
 const next=[1,2].find(i=>!unlocked(i));
 $('progress').classList.toggle('opened',!!b.opened);
 $('progress').textContent=b.opened?'新山路解锁　/　'+routes[b.opened].name:next?'再有效完赛 '+(next*2-p.runs)+' 场或战胜 '+routes[next-1].rival+' 解锁 '+routes[next].name:
  p.wins.every(Boolean)?'三山制霸　·　挑战全车最佳纪录':'已开放全部山路　·　已战胜 '+p.wins.filter(Boolean).length+' / 3 位车手';
 const goalRide=p.owned.indexOf(false);
 const price=goalRide>=0?fleet[goalRide].price:paintCost;
 $('nextGarage').textContent=goal()&&p.coins>=price?(goalRide>=0?'选购新车　❯':'选购涂装　❯'):'去车库';
 clubLabels();
 if(!b.choice||b.choice==='complete')startTally(price);
 const node=$('perk');node.replaceChildren();
 if(b.choice)node.textContent={
  complete:(localTrial?'模拟赞助':'观看奖励')+' +'+stipend+' 山币已到账',
  cancel:'已跳过 · 比赛奖金已保留',
  empty:(localTrial?'模拟无库存':'广告暂不可用')+' · 比赛奖金已保留'
 }[b.choice];
 else if(b.offer&&saveOK){
  const btn=document.createElement('button');btn.id='sponsor';
  const immediate=p.coins<price&&p.coins+stipend>=price;
  btn.textContent='▷　'+(localTrial?'模拟看广告':'完整观看广告')+' +'+stipend+' 山币　·　'+(immediate?'可立即购'+(goalRide>=0?'车':'涂装'):'今日余 '+(dailyMax-p.claims)+' 次');
  btn.onclick=()=>{
   if(btn.disabled||$('trial').open||mode!=='finish'||bill!==b||b.choice||!saveOK)return;
   updateTally(true);p.stats.opens++;
   if(localTrial){$('trial').showModal();$('cancel').focus()}
   else if(rewardVideo.available())rewardVideo.play(b,btn);
   else settleSponsor(b,'empty')
  };
  node.append(btn)
 }
}
$('previewPaint').onclick=()=>{endDelivery();previewPaint=!previewPaint;showFleet()};
$('paint').onclick=()=>purchase(true);
$('equip').onclick=()=>purchase(false);
$('choose').onclick=$('nextTrack').onclick=tour;
$('toGarage').onclick=garage;
$('nextGarage').onclick=()=>{
 garage();
 const carIndex=profile.owned.indexOf(false);
 const target=carIndex>=0?carIndex:profile.paints.indexOf(false);
 if(target>=0){
  preview=target;previewPaint=carIndex<0;showFleet()
 }
};
$('review').onclick=()=>{
 const s=profile.stats;
 $('sample').textContent=localTrial?'本地试玩 · 含模拟赞助':'本地试玩 · 纯免费组';
 $('reviewRows').replaceChildren();
 for(const [name,value] of [
  ['开跑 / 冲线',s.starts+' / '+s.finishes],['有效完赛',profile.runs],
  ['出现机会 / 打开',s.offers+' / '+s.opens],['完成 / 跳过 / 无库存',s.complete+' / '+s.cancel+' / '+s.empty],
  ['领奖后再次开跑',s.after],['购买车或涂装',s.buys]]){
   const line=document.createElement('div');
   line.textContent=name;
   const v=document.createElement('strong');v.textContent=value;line.append(v);$('reviewRows').append(line)
 }
 $('summary').showModal()
};
$('closeReview').onclick=()=>$('summary').close();
for(const id of ['complete','cancel','empty'])$(id).onclick=()=>trialChoice(id);
$('trial').oncancel=e=>{e.preventDefault();trialChoice('cancel')};
