// Local synthesized previews. No recordings from the presentation.
const tracks = [
  ['First Light','Bright bells and rising chords',[293.66,369.99,440,554.37,659.25],.012],
  ['Daydream','Slow, drifting harmonies',[174.61,261.63,329.63,392,523.25],.038],
  ['Moonbeam','Soft tones over white noise',[130.81,196,246.94,293.66,392],.11]
];
let audio, master, voice, playing=false, track=0, volume=.42;
const media=new Audio();
media.loop=true;
function pauseSound(){media.pause();playing=false}
function silence(){pauseSound();media.currentTime=0;voice=null}
function playSound(index){
 if(!audio){
  audio=new AudioContext();
  master=audio.createGain();
  audio.createMediaElementSource(media).connect(master).connect(audio.destination);
 }
 audio.resume();
 master.gain.value=volume;
 if(voice?.index!==index){
  media.src='music/'+tracks[index][0].replace(' ','-')+'.mp3';
  voice={index};
 }
 track=index;
 playing=true;
 media.play().catch(err=>{
  if(err.name==='AbortError'||voice?.index!==index)return;
  playing=false;
  player();
  if(panel==='playlist')show('playlist');
  console.error(err);
 });
}
