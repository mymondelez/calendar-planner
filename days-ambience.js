/* Days: quiet, foreground-only music. No third-party requests. */
(()=>{
 const URL='./days-ambience-128.mp3';
 const LEVEL=.0245, FADE_IN=.9, FADE_OUT=.4;
 let ctx,buffer,loading,active,retiring,attemptedAt=-Infinity,leaving=false;
 const musicButton=document.getElementById('musicToggle');
 const soundButton=musicButton||document.getElementById('soundToggle');
 function enabled(){
  if(document.hidden||leaving)return false;
  if(musicButton){return musicButton.getAttribute('aria-pressed')==='true'}
  if(soundButton?.textContent==='Audio OFF'||soundButton?.textContent==='Attiva suoni')return false;
  if(soundButton?.textContent==='Audio ON')return true;
  try{return localStorage.getItem('planner_sounds_muted')!=='true'}catch{return true}
 }
 function release(item){
  if(!item)return;
  try{item.source.stop()}catch{}
  try{item.source.disconnect();item.gain.disconnect()}catch{}
 }
 function stop(){
  if(!active)return;
  const item=active;active=null;
  release(retiring);retiring=item;
  try{
   const t=ctx.currentTime,p=item.gain.gain;
   if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(t);
   else{p.cancelScheduledValues(t);p.setValueAtTime(p.value,t)}
   p.linearRampToValueAtTime(0,t+FADE_OUT);
   item.source.stop(t+FADE_OUT+.015);
  }catch{release(item);retiring=null}
 }
 function play(){
  if(!enabled()||!ctx||ctx.state!=='running'||!buffer||active)return;
  release(retiring);retiring=null;
  try{
   const source=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime;
   source.buffer=buffer;source.loop=true;
   gain.gain.setValueAtTime(0,t);
   gain.gain.linearRampToValueAtTime(LEVEL,t+FADE_IN);
   source.connect(gain);gain.connect(ctx.destination);
   const item={source,gain};
   source.onended=()=>{
    if(active===item)active=null;
    if(retiring===item)retiring=null;
    try{source.disconnect();gain.disconnect()}catch{}
   };
   active=item;source.start(t);
  }catch{release(active);active=null}
 }
 function start(){
  if(!enabled())return;
  try{
   const Audio=window.AudioContext||window.webkitAudioContext;
   if(!Audio)return;
   if(!ctx||ctx.state==='closed'){
    release(active);release(retiring);active=retiring=null;
    ctx=new Audio();buffer=null;loading=null;attemptedAt=-Infinity;
    ctx.onstatechange=()=>{if(ctx?.state==='running')play()};
   }
   if(ctx.state!=='running')ctx.resume()?.then(play).catch(()=>{});
   if(!buffer&&!loading&&Date.now()-attemptedAt>10000){
    attemptedAt=Date.now();
    const owner=ctx;
    loading=fetch(URL,{cache:'force-cache',credentials:'same-origin'})
     .then(res=>{if(!res.ok)throw Error('audio');return res.arrayBuffer()})
     .then(bytes=>new Promise((resolve,reject)=>{
      // Callback form works with older Safari too; handle promise rejection if returned.
      try{owner.decodeAudioData(bytes,resolve,reject)?.then(resolve,reject)}catch(e){reject(e)}
     }))
     .then(decoded=>{
      if(ctx!==owner)return;
      buffer=decoded;play();
     })
     .catch(()=>{})
     .finally(()=>{if(ctx===owner)loading=null});
   }
   play();
  }catch{}
 }
 // A user action unlocks audio on browsers that prohibit sound on launch.
 for(const type of ['pointerdown','touchend','click','keydown']){
  document.addEventListener(type,()=>{if(enabled())start()},{capture:true,passive:true});
 }
 // Listen after the original toggle changes its stored preference.
 soundButton?.addEventListener('click',()=>{if(enabled())start();else stop()});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)stop();
  else{leaving=false;start()}
 });
 window.addEventListener('pagehide',()=>{leaving=true;stop()});
 window.addEventListener('pageshow',()=>{leaving=false;start()});
 window.addEventListener('online',()=>{attemptedAt=-Infinity;start()});
 start();
})();
