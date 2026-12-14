// Local synthesized previews. No recordings from the presentation.
const tracks = [
  ['First Light','Bright bells and rising chords',[293.66,369.99,440,554.37,659.25],.012],
  ['Daydream','Slow, drifting harmonies',[174.61,261.63,329.63,392,523.25],.038],
  ['Moonbeam','Soft tones over white noise',[130.81,196,246.94,293.66,392],.11]
];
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
function audioPath(index){return 'music/'+tracks[index][0].replace(' ','-')+'.mp3'}
const embeddedTracks=JSON.parse(document.getElementById('audio-bundle').textContent);
const urls=new Map();
function localAudio(index){
 if(!urls.has(index)){
  const data=atob(embeddedTracks[index]);
  const bytes=new Uint8Array(data.length);
  for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i);
  urls.set(index,URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'})));
 }
 return urls.get(index);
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
 try{
  nativePlayer??=document.getElementById('sound-output');
  nativePlayer.muted=false;
  nativePlayer.loop=true;
  try{nativePlayer.volume=volume}catch{}
  const retry=!!nativePlayer.error;
  if(retry||nativePlayer.dataset.track!==String(index)){
   nativePlayer.src=retry?audioPath(index):localAudio(index);
   nativePlayer.dataset.track=index;
   nativePlayer.load();
  }
  voice={index};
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
function loadLoop(index){
 if(!buffers.has(index)){
  const path=audioPath(index);
  buffers.set(index,fetch(path).then(response=>{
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
  }).catch(error=>{buffers.delete(index);throw error}));
 }
 return buffers.get(index);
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
  if(voice?.index!==index)voice={index,source:voice?.source};
  const ready=audio.resume();
  const timer=setTimeout(()=>{
   if(id===requestId && audio.state!=='running')useNative(index,id);
  },2200);
  ready.then(()=>clearTimeout(timer),()=>clearTimeout(timer));
  const [buffer]=await Promise.all([loadLoop(index),ready]);
  if(id!==requestId)return;
  if(voice.source?.buffer===buffer)return;
  const source=audio.createBufferSource();
  source.buffer=buffer;
  source.loop=true;
  source.connect(master);
  voice.source?.stop();
  source.start();
  voice={index,source};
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
