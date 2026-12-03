// Short, synthesized effects only. No audio files, music, or network calls.
const MUTE_KEY="silver-rush-muted";
const STEP_SPACING=1.45;
export function footsteps(){
  let distance=0;
  return {
    reset(){distance=0;},
    moved(units){
      if(units<=0)return false;
      distance+=units;
      if(distance<STEP_SPACING)return false;
      distance%=STEP_SPACING;return true;
    }
  };
}
export function createSound(button){
  let context,bus,noiseBuffer,muted=false,unavailable=false,pending=false;
  try{muted=localStorage.getItem(MUTE_KEY)==="1";}catch{/* Optional preference. */}
  const Audio=globalThis.AudioContext??globalThis.webkitAudioContext;
  function paint(){
    button.textContent=!Audio||unavailable?"Sound unavailable":muted?"Sound: Off":"Sound: On";
    button.disabled=!Audio||unavailable;
    button.setAttribute("aria-pressed",String(Boolean(Audio&&!unavailable&&!muted)));
  }
  function unlock(){
    if(muted||!Audio||unavailable)return;
    try{
      if(!context){
        context=new Audio();bus=context.createGain();bus.gain.value=.28;bus.connect(context.destination);
      }
      if(context.state==="suspended"&&!pending){
        pending=true;context.resume().catch(()=>{}).finally(()=>{pending=false;});
      }
    }catch{unavailable=true;paint();}
  }
  button.addEventListener("click",()=>{
    muted=!muted;paint();
    try{localStorage.setItem(MUTE_KEY,muted?"1":"0");}catch{/* Optional preference. */}
    if(bus)bus.gain.setValueAtTime(muted?0:.28,context.currentTime);
    if(!muted)unlock();
  });
  paint();
  function shape(source,node,time,life,volume){
    const gain=context.createGain();
    gain.gain.setValueAtTime(.001,time);
    gain.gain.linearRampToValueAtTime(volume,time+.009);
    gain.gain.exponentialRampToValueAtTime(.001,time+life);
    source.connect(node??gain);
    if(node)node.connect(gain);
    gain.connect(bus);source.start(time);source.stop(time+life+.012);
    source.onended=()=>{source.disconnect();node?.disconnect();gain.disconnect();};
  }
  function tone(from,to,time,life,volume,type="sine"){
    const osc=context.createOscillator();osc.type=type;
    osc.frequency.setValueAtTime(from,time);osc.frequency.exponentialRampToValueAtTime(to,time+life);
    shape(osc,null,time,life,volume);
  }
  function rustle(time,life,freq,volume){
    if(!noiseBuffer){
      noiseBuffer=context.createBuffer(1,Math.ceil(context.sampleRate*.2),context.sampleRate);
      const samples=noiseBuffer.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    }
    const noise=context.createBufferSource();noise.buffer=noiseBuffer;
    const filter=context.createBiquadFilter();filter.type="bandpass";filter.frequency.value=freq;filter.Q.value=.7;
    shape(noise,filter,time,life,volume);
  }
  function play(kind){
    if(muted||unavailable||context?.state!=="running")return;
    const t=context.currentTime;
    if(kind==="step")rustle(t,.095,440+Math.random()*300,.092);
    if(kind==="mine"){
      rustle(t,.05,1850,.12);
      tone(1230,910,t,.105,.16,"triangle");tone(1860,1650,t+.016,.14,.08);
    }
    if(kind==="heart"){tone(520,720,t,.095,.12);tone(880,980,t+.07,.15,.09);}
    if(kind==="chick"){tone(950,1370,t,.085,.11);tone(1160,1480,t+.087,.095,.09);}
    if(kind==="coop")tone(640,790,t,.15,.11,"triangle");
    if(kind==="lens"){tone(720,980,t,.09,.14);tone(1180,1180,t+.08,.14,.09);}
    if(kind==="lit"){
      rustle(t,.05,1040,.13);
      tone(392,392,t+.035,.16,.15,"triangle");
      tone(523,523,t+.13,.18,.12);
      tone(784,784,t+.24,.26,.11);
    }
    if(kind==="shooHit"){
      rustle(t,.075,880,.13);tone(320,190,t,.09,.10,"triangle");
    }
    if(kind==="shooed"){
      rustle(t,.13,640,.19);
      tone(250,460,t,.09,.12,"triangle");tone(440,710,t+.07,.13,.095);
    }
  }
  return {unlock,play};
}
