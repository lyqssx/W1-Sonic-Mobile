const $=s=>document.querySelector(s);
const icon=(name,size=22)=>`<img width="${size}" height="${size}" src="assets/w1/img${name}.svg" alt="">`;
const chevron='<img class="chevron-right" src="assets/w1/chevron-right.svg" alt="">';
const button=(action,body,label='',cls='')=>`<button class="${cls}" data-action="${action}" ${label?'aria-label="'+label+'"':''}>${body}</button>`;
const clock=n=>[Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':');
const heatLabel=seconds=>seconds>0?Math.ceil(seconds/60)+' min':'';
const modes=['Stimulation','Expression','Mixed'];
const pumps=['L','R'].map((side,i)=>({side,level:6,mode:1,temp:38-i*2,heat:0,heating:false,seconds:0,on:false}));
let selected=0,sync=true,duration=20,started=false,screen='control',panel='';
const pair=fn=>pumps.map(fn).join('');
const targets=()=>sync?pumps:[pumps[selected]];
const product='<img class="product" src="assets/w1/imgStrokedImage.png" alt="W1">';
function pump(p,i){
 return button('select:'+i,`${product}<b>${p.side} <small>100</small></b><span id="time${i}">${clock(p.seconds)}</span>`, 'Select '+p.side,'pump '+(!sync&&selected===i?'chosen':''));
}
const levelPosition=level=>(level-1)/11*100;
function slider(i){
 const both=i===2,p=pumps[i],v=both?0:p.level;
 return `<div class="axis ${both?'both':''}"><span>${both?icon('IconLink',14)+' Both':p.side}</span>
 <div class="rail"><div class="ticks"></div>
 <div class="knob" style="bottom:${both?50:levelPosition(v)}%">${both?icon('Setting07StrokeRounded1',18):v}</div>
 <input type="range" aria-label="${both?'Adjust both':p.side+' level'}" min="${both?-3:1}" max="${both?3:12}" value="${v}" data-axis="${i}"></div></div>`;
}
const sessionBar=$('#session');
let holdTimer;
function cancelFinish(){
 clearTimeout(holdTimer);
 holdTimer=null;
 sessionBar.querySelector('.hold-end')?.classList.remove('finishing');
}
function beginFinish(e){
 const btn=e.target.closest('.hold-end');
 if(!btn||holdTimer||!started)return;
 if(e.type==='pointerdown'){
  if(!e.isPrimary||e.button!==0)return;
  btn.setPointerCapture(e.pointerId);
 }else{
  if(e.repeat||!['Enter',' '].includes(e.key))return;
  e.preventDefault();
 }
 btn.classList.add('finishing');
 holdTimer=setTimeout(()=>{
  cancelFinish();
  started=false;rememberChoice();silence();playing=false;
  pumps.forEach(q=>Object.assign(q,{seconds:0,on:false,heat:0,heating:false}));
  render();
 },900);
}
sessionBar.addEventListener('pointerdown',beginFinish);
sessionBar.addEventListener('keydown',beginFinish);
sessionBar.addEventListener('pointermove',e=>{
 if(!holdTimer)return;
 const r=sessionBar.querySelector('.hold-end').getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)cancelFinish();
});
for(const type of ['pointerup','pointercancel','lostpointercapture','keyup','focusout'])sessionBar.addEventListener(type,cancelFinish);
window.addEventListener('blur',cancelFinish);
document.addEventListener('visibilitychange',cancelFinish);
function render(){
 const home=screen==='home';
 $('header strong').textContent=home?'Momcozy W1':'Pump Control';
 $('header button').style.visibility=home?'hidden':'visible';
 $('footer').hidden=home;
 if(home){
  $('#content').innerHTML=`<section class="device">${product}<h2>Wellness 1</h2>Connected · L 100% &nbsp; R 100%<p>${button('control',started?'Return to Pump Control':'Pump Control','','primary')}</p>${button('playlist','♫ &nbsp; '+tracks[track]+' · Soundscapes')}</section>`;
  return;
 }
 $('#content').innerHTML=`<section>
 <div class="devices">${pump(pumps[0],0)}${button('sync',icon(sync?'Sync':'Frame1',20)+'<span>Sync</span>','Sync pumps',sync?'linked':'')}${pump(pumps[1],1)}</div>
 ${button('manual','<svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1" y="2" width="6" height="6" rx="2"/><rect x="1" y="11" width="6" height="6" rx="2"/><rect x="10" y="11" width="6" height="6" rx="2"/><path d="M13 1l4 4-4 4-4-4Z"/></svg>'+'Manual <span>more</span>'+chevron,'','row')}
 <div class="modes ${sync?'synced':''}">${modes.map((m,k)=>button('mode:'+k,(k===1?'<span class="drop-icon"><img src="assets/w1/expression.svg" alt=""></span>':icon(k===0?'Frame2147241391':'',22))+m + (!sync&&pumps[selected].mode===k?'<sup class="'+pumps[selected].side+'">'+pumps[selected].side+'</sup>':''),m,pumps[selected].mode===k?'active':'')).join('')}</div></section>
 <section><div class="row">${icon('Gauge',19)}Level <span>1~12</span></div>
 <div class="axes">${slider(0)+slider(2)+slider(1)}</div></section>
 <section><div class="row">${icon('Heater',20)}Heating</div>
 <div class="heaters">${pair((p,i)=>`<div>${button('heat:'+i,icon('Heater1')+'<span id="heat'+i+'" style="--remaining:'+p.heat/(duration*60)*100+'%">'+heatLabel(p.heat)+'</span>'+(p.heating?'ON':p.heat?'Resume':'OFF'),'Toggle heating '+p.side,p.heating?'hot':p.heat?'paused':'off')}${button('temp:'+i,p.temp+'°C','Temperature '+p.side)}</div>`)}</div>
 ${button('duration','Duration Setting <span>'+duration+' min</span>'+chevron,'','row heat-duration')}</section>`;
 const running=pumps.some(q=>q.on);
 const resume='<img class="resume-pump" src="assets/figma-home-r7/dock-play.svg" width="24" height="24" alt="">';
 if(!holdTimer)$('#session').innerHTML=started
  ? button('hold',icon('Session0',24),'Hold to finish','hold-end')+
    button('toggle',running?icon('Session1',24):resume,running?'Pause pumping':'Resume pumping')
  : button('start','Start Pumping','','primary');
 player();
}
function art(i){return '<em class="cover c'+i+'"></em>'}
let musicEnabled=true;
const preferenceKey='w1.soundscapes.v1';
let order=[0,1,2], smart=false, historyByPeriod={};
let manualChoice=false, heardChoice=null;
try{
 const saved=JSON.parse(localStorage.getItem(preferenceKey));
 if(saved?.order?.slice().sort().join() === '0,1,2'){
  ({order,smart=false,historyByPeriod={}}=saved);
 }
}catch{}
function saveMusic(){
 try{localStorage.setItem(preferenceKey,JSON.stringify({order,smart,historyByPeriod}))}catch{}
}
function period(){
 const h=new Date().getHours();
 return h<5?'Night':h<12?'Morning':h<18?'Afternoon':h<22?'Evening':'Night';
}
function preferred(){
 const recent=historyByPeriod[period()]||[];
 if(smart){
  const counts=tracks.map((_,i)=>recent.filter(n=>n===i).length);
  const best=Math.max(...counts);
  if(best>=2)return recent.find(i=>counts[i]===best);
 }
 return order[0];
}
function rememberChoice(){
 if(smart && heardChoice){
  const {slot,id}=heardChoice;
  historyByPeriod[slot]=[id,...(historyByPeriod[slot]||[])].slice(0,8);
  saveMusic();
 }
 heardChoice=null;
 manualChoice=false;
 track=preferred();
}
track=preferred();
function updateList(){
 if(!started&&!manualChoice&&!previewing)track=preferred();
 saveMusic();
 if(screen==='home')render();else player();
 if(panel==='playlist')show('playlist');
}
function moveTrack(id,to){
 if(to<0||to>=order.length||order.indexOf(id)===to)return;
 order.splice(order.indexOf(id),1);
 order.splice(to,0,id);
 updateList();
}
document.addEventListener('keydown',e=>{
 const grip=e.target.closest('[data-grip]');
 if(!grip||!['ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();
 const id=Number(grip.dataset.grip);
 moveTrack(id,order.indexOf(id)+(e.key==='ArrowUp'?-1:1));
 $('[data-grip="'+id+'"]').focus();
});
document.addEventListener('pointerdown',e=>{
 const grip=e.target.closest('[data-grip]');
 if(!grip||!e.isPrimary||e.button!==0)return;
 e.preventDefault();
 grip.setPointerCapture(e.pointerId);
 const row=grip.parentElement, list=row.parentElement;
 const id=Number(grip.dataset.grip), start=e.clientY;
 const from=order.indexOf(id), step=list.children[1].offsetTop-list.children[0].offsetTop;
 let to=from;
 row.classList.add('moving');
 grip.onpointermove=ev=>{
  const dy=ev.clientY-start;
  to=Math.max(0,Math.min(order.length-1,from+Math.round(dy/step)));
  Array.from(list.children).forEach((item,j)=>{
   const y=j===from?dy:j>from&&j<=to?-step:j<from&&j>=to?step:0;
   item.style.transform='translateY('+y+'px)';
  });
 };
 grip.onpointerup=()=>moveTrack(id,to);
 grip.onlostpointercapture=()=>{
  grip.onpointermove=null;
  row.classList.remove('moving');
  for(const item of list.children)item.style.transform='';
 };
});
let onlineLibrary=false;
function playlistBody(){
 const percent=Math.round(volume*100);
 const available=!!recording(track);
 const status=!available?'No soundscape for these settings':playbackFailed?failureMessage:loadingAudio?'Loading…':playing?'Now playing':voice?.index===track?'Paused':'Ready to play';
 return `<button class="handle" data-action="close" aria-label="Close player"></button>
 <div class="now"><h2>${tracks[track]}</h2><small>${status}</small></div>
 <div class="transport">
 ${button('previous',icon('AudioPrevious',32),'Previous track')}
 ${button('music',playing?icon('AudioPause',32):'<img src="assets/figma-home-r7/dock-play.svg" width="32" height="32" alt="">',playing?'Pause music':'Play music','play-key')}
 ${button('next',icon('AudioNext',32),'Next track')}
 </div>
 <label class="gain">${icon('AudioVolumeHigh',16)}<input aria-label="Volume" type="range" min="0" max="1" step=".01" value="${volume}" style="--gain:${percent}%"><output>${percent}%</output></label>
 <div class="library" role="group" aria-label="Soundscape source">
 <button data-action="local" aria-pressed="${!onlineLibrary}">Local</button>
 <button data-action="online" aria-pressed="${onlineLibrary}">Online</button></div>
 ${onlineLibrary?'<div class="empty-library"><h3>Online soundscapes</h3><small>No online library connected.</small></div>':`
 <h3>Soundscapes</h3>
 <div class="queue">${order.map(i=>`
 <div class="song ${i===track?'current':''}">
 <button class="track" data-action="track:${i}" aria-pressed="${i===track}">
 ${art(i)}${playing&&!loadingAudio&&i===track?'<span class="wave" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b></span>':''}${tracks[i]}${smart&&i===preferred()?'<span class="suggested">Suggested</span>':''}</button>
 <button data-grip="${i}" aria-label="Reorder ${tracks[i]} with up or down arrows">${icon('AudioGripVertical',24)}</button></div>`).join('')}</div>`}
 <div class="smart"><div>Auto-Select Suggested Soundscape<small>Start with a track suggested for this time of day based on your listening habits.</small></div><button role="switch" aria-label="Auto-Select Suggested Soundscape" aria-checked="${smart}" data-action="smart"><span></span></button></div>`;
}
let previewing=false;
function syncMusic(){
 const file=recording(track);
 if(!file){
  if(playing || voice)silence();
  return;
 }
 const audible=previewing || (musicEnabled && started);
 if(!audible){
  if(playing)pauseSound();
 }else if(!playing || voice?.file!==file){
  const newTrack=voice?.index!==track;
  playSound(track);
  if(!previewing && smart && manualChoice && (newTrack||!heardChoice))heardChoice={slot:period(),id:track};
 }
}
function player(){
 const dock=$('#disc');
 if(!dock.firstElementChild)dock.innerHTML=button('playlist',art(track),'Music controls','record');
 const record=dock.firstElementChild;
 record.setAttribute('aria-label',tracks[track]+', '+(playing?'Playing':musicEnabled?'Paused':'Music off'));
 record.setAttribute('aria-haspopup','dialog');
 record.classList.toggle('spinning',playing&&!loadingAudio);
 record.firstElementChild.className='cover c'+track;
}
function show(kind,side){
 const sheet=$('article');
 if(panel!==kind)sheet.scrollTop=0;
 panel=kind;
 sheet.classList.toggle('sound-sheet',kind==='playlist');
 sheet.setAttribute('aria-label',kind==='playlist'?'Soundscapes':kind);
 let title='',body='';
 if(kind==='playlist'){
  $('#overlay').hidden=false;
  sheet.dataset.cover=track;
  const scroll=sheet.querySelector(".sound-body")?.scrollTop||0;
  sheet.innerHTML='<div class="sound-body">'+playlistBody()+"</div>";
  sheet.querySelector('.play-key').disabled=!recording(track);
  sheet.firstElementChild.scrollTop=scroll;
  const handle=sheet.querySelector('.handle');
  handle.onpointerdown=e=>{
   const y=e.clientY;
   handle.setPointerCapture(e.pointerId);
   handle.onpointerup=up=>{if(up.clientY-y>35)closePanel()};
  };
  return;
 }else if(kind==='settings'){
  title='W1 Settings';
  body='<p>Wellness 1 · Connected</p>'+button('duration','Heating duration · '+duration+' min '+chevron)+button('playlist','Soundscapes '+chevron);
 }else if(kind==='manual'){
  title='Manual';
  body='<p>Turn off Sync to set a different pumping mode for each side. Sync applies the selected mode to both pumps. Adjust levels separately or use Both.</p>'+pair((p,i)=>button('select:'+i,p.side+' · '+modes[p.mode]+' · Level '+p.level));
 }else{
  const temp=kind==='temp';
  title=temp?'Temperature · '+pumps[side].side:'Heating duration';
  body=(temp?[36,38,40]:[10,15,20,30]).map(v=>button(temp?'setTemp:'+side+':'+v:'setDuration:'+v,v+(temp?'°C':' min'))).join('');
 }
 $('#overlay').hidden=false;
 $('article').innerHTML=button('close','<img src="./assets/stability-assistant/figma-r2/close-glyph.svg" alt="">','Close','v4-circle close')+'<h2>'+title+'</h2>'+body;
}
let tipTimer;
function syncTip(visible){
 clearTimeout(tipTimer);
 const tip=$('#sync-tip');
 tip.classList.toggle('visible',visible);
 tip.firstElementChild.textContent=visible?'Turn off Sync to choose a different pumping mode for each side.':'';
 if(visible)tipTimer=setTimeout(()=>syncTip(false),3200);
}
function closePanel(){

 panel='';$('#overlay').hidden=true;
 if(previewing){previewing=false;syncMusic();player()}
}
document.addEventListener('click',e=>{
 if(e.target===$('#overlay'))return closePanel();
 const action=e.target.closest('button')?.dataset.action;
 if(!action)return;
 const [key,arg,val]=action.split(':'),i=Number(arg),p=pumps[i];
 if(key==='hold')return;
 if(key==='select' && sync){
  closePanel();
  syncTip(true);
  return;
 }
 syncTip(false);
 if(['playlist','temp','duration','manual','settings'].includes(key))return show(key,i);
 if(key==='local'||key==='online'){
  onlineLibrary=key==='online';
  show('playlist');
  return;
 }
 if(key==='smart'){smart=!smart;heardChoice=null;updateList();return}
 if(['music','track','previous','next'].includes(key)){
  if(key==='music'){
   if(!recording(track))return;
   if(started)musicEnabled=!musicEnabled;
   else previewing=!previewing;
  }
  else{
   track=key==='track'?i:order[(order.indexOf(track)+(key==='next'?1:-1)+order.length)%order.length];
   manualChoice=true;
   if(!previewing&&smart&&playing)heardChoice={slot:period(),id:track};
  }
  syncMusic();
  player();
  if(panel)show('playlist');
  if(screen==='home')render();
  return;
 }
 closePanel();
 switch(key){
  case 'close':return;
  case 'home':case 'control':screen=key;$('#content').scrollTop=0;break;
  case 'select':selected=i;break;
  case 'sync':
   sync=!sync;
   if(sync)pumps.forEach(q=>{q.mode=pumps[selected].mode});
   break;
  case 'mode':targets().forEach(q=>q.mode=i);break;
  case 'heat':
   if(p.heating){
    p.heating=false;
    p.heat=0;
   }else{
    p.heat ||= duration*60;
    p.heating=true;
   }
   break;
  case 'setTemp':p.temp=Number(val);break;
  case 'setDuration':duration=i;pumps.forEach(q=>{if(q.heat)q.heat=i*60});break;
  case 'start':musicEnabled=true;if(!manualChoice)track=preferred();started=true;pumps.forEach(q=>q.on=true);break;
  case 'toggle':{
   const resume=!pumps.some(q=>q.on);
   pumps.forEach(q=>{
    q.on=resume;
    if(q.heat>0)q.heating=resume;
   });
   break;
  }
 }
 syncMusic();
 render();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closePanel()});
// The center control is relative to the levels at the start of each drag.
function centerBoth(el){
 el.value=0;
 el.base=null;
 el.previousElementSibling.style.bottom='50%';
}
document.addEventListener('pointerdown',e=>{
 const el=e.target;
 if(el.dataset.axis!=='2'||!e.isPrimary||e.button!==0)return;
 e.preventDefault();
 el.setPointerCapture(e.pointerId);
 const box=el.getBoundingClientRect();
 const travel=(box.height-el.previousElementSibling.offsetHeight)/2;
 const center=box.top+box.height/2;
 function move(event){
  const offset=Math.max(-travel,Math.min(travel,center-event.clientY));
  el.previousElementSibling.style.bottom='calc(50% + '+offset+'px)';
  el.value=Math.sign(offset)*Math.round(Math.abs(offset)*3/travel);
  el.dispatchEvent(new Event('input',{bubbles:true}));
 }
 el.addEventListener('pointermove',move);
 el.addEventListener('lostpointercapture',()=>{
  el.removeEventListener('pointermove',move);
  centerBoth(el);
 },{once:true});
 move(e);
});
document.addEventListener('input',({target:el})=>{
 const v=Number(el.value),i=Number(el.dataset.axis);
 if(el.closest('article')){
  volume=v;
  el.style.setProperty('--gain',Math.round(v*100)+'%');
  el.nextElementSibling.textContent=Math.round(v*100)+'%';
  if(nativePlayer){
   try{nativePlayer.volume=v}catch{}
   if(Math.abs(nativePlayer.volume-v)>.01){
    el.closest('label').textContent='Use the volume buttons on your device.';
   }
  }
  if(master)master.gain.setTargetAtTime(v,audio.currentTime,.03);
  return;
 }
 if(i===2){
  el.base??=pumps.map(p=>p.level);
  pumps.forEach((p,j)=>p.level=Math.min(12,Math.max(1,el.base[j]+v)));
 }else{
  pumps[i].level=v;
 }
 pumps.forEach((p,j)=>{
  const range=$('[data-axis="'+j+'"]'),knob=range.previousElementSibling;
  range.value=p.level;knob.textContent=p.level;knob.style.bottom=levelPosition(p.level)+'%';
 });
 syncMusic();
 player();
});
document.addEventListener('change',({target:el})=>{
 if(!el.matches('input[data-axis]'))return;
 if(el.dataset.axis==='2')centerBoth(el);
});
let last=Date.now();
setInterval(()=>{
 if(!previewing&&!started&&!manualChoice&&track!==preferred())updateList();
 const delta=Math.floor((Date.now()-last)/1000);
 if(delta<=0)return;
 last+=delta*1000;
 pumps.forEach((p,i)=>{
  if(p.on)p.seconds+=delta;
  if(p.heating){p.heat=Math.max(0,p.heat-delta);if(!p.heat){p.heating=false;render()}}
  if(screen==='control'){
   $('#time'+i).textContent=clock(p.seconds);
   const timer=$('#heat'+i);
   timer.textContent=heatLabel(p.heat);
   timer.style.setProperty('--remaining',p.heat/(duration*60)*100+'%');
  }
 });
},250);
render();
