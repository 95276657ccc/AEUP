// TapTap H5 selects the placement for this game and orientation.
const rewardVideo=(()=>{
 let ad,request=null,waitingForClose=false;
 function available(){
  return !waitingForClose&&typeof window.tap?.createRewardedVideoAd==='function'
 }
 async function play(receipt,button){
  if(request||!available()||mode!=='finish'||receipt!==bill||!receipt.offer||receipt.choice||!saveOK)return;
  const current=request={playing:false,cancel:()=>end()};
  button.disabled=true;button.textContent='广告加载中…';
  let timer=setTimeout(()=>end('empty'),10000);
  function detach(){
   ad?.offClose?.(closed);ad?.offError?.(failed)
  }
  function end(choice){
   if(request!==current)return;
   clearTimeout(timer);request=null;
   $('frame').inert=false;mixSound();
   if(!waitingForClose)detach();
   if(choice)settleSponsor(receipt,choice)
  }
  function closed(result){
   if(!current.playing)return;
   if(request!==current){
    if(current.expired){current.expired=false;waitingForClose=false;detach()}
    return
   }
   end(result?.isEnded===true?'complete':'cancel')
  }
  function failed(error){
   if(request!==current)return;
   const code=Number(error?.errCode??error?.errno);
   if(Number.isFinite(code))console.warn('TapTap 激励视频',code);
   end('empty')
  }
  try{
   if(!ad)ad=window.tap.createRewardedVideoAd({orientation:'landscape'});
   ad.onClose(closed);ad.onError(failed);
   await ad.load();
   if(request!==current)return;
   if(document.hidden||mode!=='finish'||receipt!==bill)return end('cancel');
   clearTimeout(timer);
   current.playing=true;
   $('frame').inert=true;mixSound();
   button.textContent='广告播放中…';
   // A lost native close event must not freeze the game. The singleton
   // cannot safely show another video until that old close has arrived.
   timer=setTimeout(()=>{
    current.expired=waitingForClose=true;end('empty')
   },180000);
   await ad.show()
  }catch(error){failed(error)}
 }
 return {available,play,get playing(){return !!request?.playing},leave(){request?.cancel()}}
})();
