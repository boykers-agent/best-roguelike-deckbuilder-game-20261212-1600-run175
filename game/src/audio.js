// audio.js — WebAudio synth for the Sungrain Caravan: oud-ish plucks on a
// hijaz scale, drum thumps, coin chimes and a solar-flare whoosh. No files,
// no network; starts on first user gesture. M toggles mute.
let ctx=null, muted=false;
export function toggleMute(){ muted=!muted; return muted; }
export function isMuted(){ return muted; }
function ac(){ if(!ctx){ try{ ctx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} }
  if(ctx&&ctx.state==='suspended') ctx.resume(); return ctx; }
function tone(freq,dur=0.15,type='triangle',vol=0.16,slideTo=null,delay=0){
  if(muted) return; const c=ac(); if(!c) return;
  const t=c.currentTime+delay, o=c.createOscillator(), g=c.createGain();
  o.type=type; o.frequency.setValueAtTime(freq,t);
  if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t+dur+0.02);
}
function noise(dur=0.2,vol=0.2,delay=0,low=400){
  if(muted) return; const c=ac(); if(!c) return;
  const t=c.currentTime+delay, len=Math.floor(c.sampleRate*dur);
  const buf=c.createBuffer(1,len,c.sampleRate), d=buf.getChannelData(0);
  for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*(1-i/len);
  const src=c.createBufferSource(); src.buffer=buf;
  const f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=low;
  const g=c.createGain(); g.gain.value=vol;
  src.connect(f).connect(g).connect(c.destination); src.start(t);
}
const HIJAZ=[293.66,311.13,369.99,392.0,440.0,466.16,523.25,587.33]; // D hijaz
export const sfx={
  card(){ noise(0.08,0.12,0,2400); tone(HIJAZ[4],0.1,'triangle',0.08); },
  hit(){ noise(0.16,0.28,0,700); tone(110,0.18,'sine',0.25,55); },
  hurt(){ tone(220,0.25,'sawtooth',0.14,110); noise(0.2,0.18,0,500); },
  block(){ tone(523,0.12,'square',0.07); tone(784,0.16,'square',0.06,null,0.05); },
  coin(){ tone(1318,0.1,'sine',0.14); tone(1760,0.22,'sine',0.14,null,0.07); },
  potion(){ tone(392,0.15,'sine',0.14,587); tone(784,0.2,'sine',0.1,null,0.1); },
  flare(){ noise(0.6,0.3,0,3000); tone(880,0.5,'sawtooth',0.1,1760); tone(1760,0.4,'sine',0.12,null,0.1); },
  storm(){ noise(0.9,0.22,0,900); },
  turn(){ tone(HIJAZ[0],0.12,'triangle',0.1); tone(HIJAZ[3],0.14,'triangle',0.1,null,0.08); },
  draft(){ [0,2,4,7].forEach((n,i)=>tone(HIJAZ[n],0.22,'triangle',0.13,null,i*0.09)); },
  win(){ [0,2,4,5,7,4,7].forEach((n,i)=>tone(HIJAZ[n]*2,0.3,'triangle',0.14,null,i*0.14)); },
  lose(){ [4,3,2,1,0].forEach((n,i)=>tone(HIJAZ[n],0.4,'triangle',0.14,null,i*0.2)); },
  click(){ tone(660,0.06,'triangle',0.07); },
};
