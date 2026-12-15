const tracks = ['Morning','Afternoon','Evening'];
// Each recording belongs to one mode and level, shared by both pumps.
function recording(index){
 const [left,right]=pumps;
 const {mode,level}=left;
 if(mode!==right.mode || level!==right.level)return null;
 const name=modes[mode];
 if(!(name==='Expression' && (level===1 || level===6)) &&
    !(name==='Stimulation' && level===12))return null;
 const suffix=index===1 && level===12?'-pump':'';
 return tracks[index]+'-'+level+suffix+'.mp3';
}
let audio, master, voice, playing=false, track=0, volume=.42;
const buffers=new Map();
let requestId=0, nativePlayer=null, playbackFailed=false;
const appleMobile=/iPhone|iPad|iPod/.test(navigator.userAgent) ||
 (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
function requestPlayback(){
 try{
  if(navigator.audioSession){
   navigator.audioSession.type='playback';
   return navigator.audioSession.type==='playback';
  }
 }catch(error){console.warn(error)}
 return false;
}
const embeddedTracks=JSON.parse(document.getElementById('audio-bundle').textContent);
const urls=new Map();
function localAudio(file){
 if(!urls.has(file)){
  const data=atob(embeddedTracks[file]);
  const bytes=new Uint8Array(data.length);
  for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i);
  urls.set(file,URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'})));
 }
 return urls.get(file);
}
let loadingAudio=false, failureMessage='', watchdog;
function updatePlayback(){
 player();
 if(panel==='playlist')show('playlist');
}
function playbackError(id,error){
 if(id!==requestId)return;
 pauseSound();
 playbackFailed=true;
 failureMessage=error.name==='NotAllowedError'?'Playback blocked. Tap play to retry.':
  error.name==='TimeoutError'?'Audio stalled. Tap play to retry.':'Audio unavailable. Tap play to retry.';
 previewing=false;
 musicEnabled=false;
 updatePlayback();
 if(!panel)show('playlist');
 console.error(error);
}
async function playNative(index,id){
 const file=recording(index);
 try{
  nativePlayer??=document.getElementById('sound-output');
  nativePlayer.muted=false;
  nativePlayer.loop=true;
  try{nativePlayer.volume=volume}catch{}
  const retry=!!nativePlayer.error;
  if(retry||nativePlayer.dataset.track!==file){
   nativePlayer.src=retry?'music/'+file:localAudio(file);
   nativePlayer.dataset.track=file;
   nativePlayer.load();
  }
  voice={index,file};
  loadingAudio=true;
  const from=nativePlayer.currentTime;
  clearTimeout(watchdog);
  watchdog=setTimeout(()=>playbackError(id,{name:'TimeoutError'}),8000);
  nativePlayer.ontimeupdate=()=>{
   if(id!==requestId||!loadingAudio||nativePlayer.paused||nativePlayer.currentTime===from)return;
   clearTimeout(watchdog);
   loadingAudio=false;
   updatePlayback();
  };
  nativePlayer.onerror=()=>playbackError(id,nativePlayer.error||{name:'MediaError'});
  await nativePlayer.play();
 }catch(error){playbackError(id,error)}
}
function loadLoop(file){
 if(!buffers.has(file)){
  const path=location.protocol==='file:'?localAudio(file):'music/'+file;
  buffers.set(file,fetch(path).then(response=>{
   if(!response.ok)throw Error('Audio unavailable: '+response.status);
   return response.arrayBuffer();
  }).then(data=>audio.decodeAudioData(data)).then(decoded=>{
   // Blend the tail into the head to absorb encoder padding at the wrap.
   const overlap=Math.round(decoded.sampleRate*.08);
   const length=decoded.length-overlap;
   const loop=audio.createBuffer(decoded.numberOfChannels,length,decoded.sampleRate);
   for(let c=0;c<decoded.numberOfChannels;c++){
    const input=decoded.getChannelData(c),output=loop.getChannelData(c);
    output.set(input.subarray(0,length));
    for(let n=0;n<overlap;n++){
     const angle=n/(overlap-1)*Math.PI/2;
     output[n]=input[length+n]*Math.cos(angle)+input[n]*Math.sin(angle);
    }
   }
   return loop;
  }).catch(error=>{buffers.delete(file);throw error}));
 }
 return buffers.get(file);
}
function pauseSound(){
 clearTimeout(watchdog);
 loadingAudio=false;
 requestId++;
 playing=false;
 nativePlayer?.pause();
 if(audio)audio.suspend().catch(console.warn);
}
function silence(){
 pauseSound();
 voice?.source?.stop();
 if(nativePlayer)nativePlayer.currentTime=0;
 voice=null;
}
function wakeAudio(){
 if(!playing)return;
 requestPlayback();
 if(nativePlayer){if(nativePlayer.paused)playNative(track,requestId);return}
 if(audio&&audio.state!=='running')audio.resume().catch(console.error);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wakeAudio()});
window.addEventListener('pageshow',wakeAudio);
async function playSound(index){
 const id=++requestId;
 track=index;
 playing=true;
 playbackFailed=false;
 requestPlayback();
 if(appleMobile||nativePlayer)return playNative(index,id);
 try{
  if(!audio){
   audio=new AudioContext();
   master=audio.createGain();
   master.connect(audio.destination);
   audio.onstatechange=()=>{if(audio.state==='interrupted')wakeAudio()};
  }
  master.gain.value=volume;
  const file=recording(index);
  if(voice?.file!==file)voice={index,file,source:voice?.source};
  const ready=audio.resume();
  const timer=setTimeout(()=>{
   if(id===requestId && audio.state!=='running')useNative(index,id);
  },2200);
  ready.then(()=>clearTimeout(timer),()=>clearTimeout(timer));
  const [buffer]=await Promise.all([loadLoop(file),ready]);
  if(id!==requestId)return;
  if(voice.source?.buffer===buffer)return;
  const source=audio.createBufferSource();
  source.buffer=buffer;
  source.loop=true;
  source.connect(master);
  voice.source?.stop();
  source.start();
  voice={index,file,source};
 }catch(error){
  if(id!==requestId)return;
  console.warn(error);
  useNative(index,id);
 }
}

function useNative(index,id){
 if(requestId!==id)return;
 voice?.source?.stop();
 if(audio)audio.suspend().catch(console.warn);
 playNative(index,++requestId);
}
