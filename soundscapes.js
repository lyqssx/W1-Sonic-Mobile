// Local synthesized previews. No recordings from the presentation.
const tracks = [
  ['First Light','Bright bells and rising chords',[293.66,369.99,440,554.37,659.25],.012],
  ['Daydream','Slow, drifting harmonies',[174.61,261.63,329.63,392,523.25],.038],
  ['Moonbeam','Soft tones over white noise',[130.81,196,246.94,293.66,392],.11]
];
let audio, master, voice, playing=false, track=0, volume=.42;
const buffers=new Map();
let requestId=0;
function loadLoop(index){
 if(!buffers.has(index)){
  const path='music/'+tracks[index][0].replace(' ','-')+'.mp3';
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
 requestId++;
 playing=false;
 if(audio)audio.suspend();
}
function silence(){
 pauseSound();
 voice?.source?.stop();
 voice=null;
}
function wakeAudio(){
 if(playing&&audio&&audio.state!=='running')audio.resume().catch(console.error);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wakeAudio()});
window.addEventListener('pageshow',wakeAudio);
async function playSound(index){
 const id=++requestId;
 track=index;
 playing=true;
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
  silence();
  player();
  if(panel==='playlist')show('playlist');
  console.error(error);
 }
}
