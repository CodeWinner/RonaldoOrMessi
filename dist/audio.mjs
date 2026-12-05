import {CueQueue,cueForEvent,effectsFor} from './audio-rules.mjs';
import {VOICE} from './i18n.mjs';

// Bed levels per phase: [music, crowd]. The crowd also swells with the current pushing power.
const PHASE_MIX={lobby:[1,.6],kickoff:[.8,.8],play:[.6,.9],goal:[.35,1.25],fulltime:[.5,1],shootout:[.45,1],result:[1,.8]};

export class AudioDirector{
 constructor({onStatus=()=>{},getSettings=()=>({}),text=k=>k}={}){
  this.onStatus=onStatus;this.getSettings=getSettings;this.textFor=text;this.queue=new CueQueue();this.enabled=false;this.state=null;this.round=0;this.token=0;this.playing=null;
  this.buffers=new Map();this.activeEffects=new Set();this.id=globalThis.crypto?.randomUUID?.()||String(Math.random());this.manifest={};this.beds=null;
  this.loading=fetch('audio/manifest.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(j=>this.manifest=j).catch(()=>{});
  this.lease=setInterval(()=>{if(!this.enabled)return;try{const lease=JSON.parse(localStorage.getItem('goatderby-audio-owner')||'null');if(lease&&lease.id!==this.id&&Date.now()-lease.at<3000){this.disable();this.onStatus('audioOther');return}localStorage.setItem('goatderby-audio-owner',JSON.stringify({id:this.id,at:Date.now()}))}catch{}},1000);
 }
 async enable(){
  this.ctx??=new AudioContext();this.master??=this.ctx.createGain();
  if(!this.connected){this.master.connect(this.ctx.destination);this.connected=true}
  await this.ctx.resume();this.enabled=true;this.master.gain.value=this.getSettings().volume??.6;
  try{localStorage.setItem('goatderby-audio-owner',JSON.stringify({id:this.id,at:Date.now()}))}catch{}
  await this.loading;this.startBeds();this.onStatus('audioReady');return true}
 disable(){this.enabled=false;this.cancel();if(this.master)this.master.gain.value=0;try{const lease=JSON.parse(localStorage.getItem('goatderby-audio-owner')||'null');if(lease?.id===this.id)localStorage.removeItem('goatderby-audio-owner')}catch{}}
 async startBeds(){
  if(this.beds||!this.ctx)return;const ctx=this.ctx;const music=ctx.createGain(),crowd=ctx.createGain();music.gain.value=0;crowd.gain.value=0;music.connect(this.master);crowd.connect(this.master);this.beds={music,crowd};
  for(const [id,node] of [['music',music],['crowd',crowd]]){try{const b=await this.buffer(id);const src=ctx.createBufferSource();src.buffer=b;src.loop=true;src.connect(node);src.start()}catch{}}
  this.updateBeds()}
 updateBeds(){
  if(!this.beds||!this.ctx)return;const s=this.state,set=this.getSettings(),t=this.ctx.currentTime;
  const [m,cr]=PHASE_MIX[s?.phase]||PHASE_MIX.lobby;const speaking=this.playing&&this.playing.source;const duck=speaking?(this.playing.priority>=80?.4:.65):1;const on=this.enabled&&!s?.paused?1:0;
  const power=s?Math.min(1,((s.energy?.R||0)+(s.energy?.M||0))/160):0;
  this.beds.music.gain.setTargetAtTime(on*m*duck*(set.music??.55)*.5,t,speaking?.08:.5);
  this.beds.crowd.gain.setTargetAtTime(on*cr*(.55+.6*power)*(speaking?.8:1)*(set.crowd??.65),t,.35)}
 cancel(){this.token++;this.queue.clear();for(const e of this.activeEffects){try{e.stop()}catch{}}this.activeEffects.clear();const p=this.playing;this.playing=null;try{p?.source?.stop()}catch{}clearTimeout(p?.timer);if(globalThis.speechSynthesis)speechSynthesis.cancel();this.updateBeds()}
 sync(s){if(this.round!==s.round||(!this.state?.paused&&s.paused))this.cancel();this.round=s.round;this.state=s;if(this.master)this.master.gain.value=this.enabled?(this.getSettings().volume??.6):0;this.updateBeds();if(s.paused)return;this.pump()}
 handle(e,s){
  if(!this.enabled||s.paused||(e.round!==undefined&&e.round!==s.round))return;
  const speech=this.getSettings().speech!==false;const cue=cueForEvent(e,s);
  // A more important call interrupts the one playing; cancel first so this event's effects survive.
  if(cue&&speech&&cue.priority>=80&&(this.playing?.priority??0)<cue.priority)this.cancel();
  for(const fx of effectsFor(e))this.effect(fx);
  if(cue&&speech){this.queue.push(cue,s.round);this.pump()}}
 async buffer(id){if(this.buffers.has(id))return this.buffers.get(id);const task=fetch(`audio/${this.manifest[id]?.file||id+'.wav'}`).then(r=>{if(!r.ok)throw Error('Missing audio');return r.arrayBuffer()}).then(b=>this.ctx.decodeAudioData(b));this.buffers.set(id,task);try{return await task}catch(e){this.buffers.delete(id);throw e}}
 async effect(id){
  if(!this.enabled)return;const token=this.token;
  try{const b=await this.buffer(id);if(!this.enabled||token!==this.token)return;const source=this.ctx.createBufferSource();source.buffer=b;const gain=this.ctx.createGain();
   gain.gain.value=(this.getSettings().effects??.6)*(['roar','fanfare'].includes(id)?1:this.playing?.priority>=80?.5:.8);
   source.connect(gain);gain.connect(this.master);this.activeEffects.add(source);source.onended=()=>this.activeEffects.delete(source);source.start()}
  catch{this.tone(id)}}
 tone(id){if(!this.enabled||!this.ctx)return;const o=this.ctx.createOscillator(),g=this.ctx.createGain(),t=this.ctx.currentTime;o.frequency.value=id.startsWith('whistle')?2400:id==='kick'?120:700;g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(g);g.connect(this.master);o.start();o.stop(t+.22)}
 async pump(){
  if(!this.enabled||this.playing||(this.state?.paused&&this.queue.items[0]?.group!=='preview'))return;
  const job=this.queue.next(this.round);if(!job)return;const token=this.token;this.playing={...job,token};
  try{const b=await this.buffer(job.id);if(!this.enabled||this.token!==token||this.playing?.id!==job.id)return;if(Date.now()>job.expires)return this.done(token);
   const source=this.ctx.createBufferSource();source.buffer=b;const gain=this.ctx.createGain();gain.gain.value=1.1;source.connect(gain);gain.connect(this.master);this.playing.source=source;
   this.onStatus('voice',this.manifest[job.id]?.text||job.id);source.onended=()=>this.done(token);source.start();this.updateBeds()}
  catch{if(token===this.token)this.speak(job,token)}}
 // Fallback when a clip is missing: browser speech in the selected language.
 speak(job,token){
  const synth=globalThis.speechSynthesis;if(!synth)return this.done(token);const [lang,...rest]=job.id.split('-');const text=VOICE[lang]?.[rest.join('-')];if(!text)return this.done(token);
  const u=new SpeechSynthesisUtterance(text);const voices=synth.getVoices().filter(v=>v.lang.startsWith(lang));u.voice=voices[0]||null;u.lang=lang==='vi'?'vi-VN':'en-GB';u.rate=1.08;u.volume=this.getSettings().volume??.6;
  let ended=false;const done=()=>{if(ended)return;ended=true;if(this.token===token)this.done(token)};const timer=setTimeout(()=>{if(token===this.token){synth.cancel();done()}},12000);if(this.playing)this.playing.timer=timer;u.onend=u.onerror=done;this.onStatus('voice',text);synth.speak(u)}
 done(token){if(token!==this.token)return;clearTimeout(this.playing?.timer);this.playing=null;this.updateBeds();this.pump()}
 async preview(id){if(!this.enabled)await this.enable();this.cancel();this.queue.push({id,priority:130,ttl:10000,group:'preview'},this.round);this.pump()}
 pause(){this.cancel()}
}
