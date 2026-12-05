// Maps game events to commentator lines and sound effects.
// Spoken clip ids are `${lang}-${line}` and must exist in audio/manifest.json (tools/build-audio.py).
export function cueForEvent(e,s){
 const L=s.lang==='en'?'en':'vi';const id=x=>`${L}-${x}`;
 switch(e.type){
  case 'newround':return {id:id('lobby'),priority:90,ttl:6000,group:'call'};
  case 'kickoff':return {id:id('kickoff'),priority:120,ttl:2500,group:'call'};
  case 'goal':return {id:id('goal-'+e.team),priority:110,ttl:3000,group:'call'};
  case 'stoppage':return {id:id('stoppage'),priority:90,ttl:4000,group:'call'};
  case 'fulltime':return {id:id('fulltime'),priority:110,ttl:2500,group:'call'};
  case 'shootout':return {id:id('shootout'),priority:100,ttl:4000,group:'call'};
  case 'result':return {id:id(e.winner?'win-'+e.winner:'draw'),priority:110,ttl:5000,group:'call'};
  case 'gift':return {id:id('gift'+e.tier),priority:e.tier>=3?60:30,ttl:3000,group:e.tier>=3?'biggift':'gift'};
  case 'golden':return {id:id('gift4'),priority:70,ttl:3500,group:'biggift'};
  case 'follow':return {id:id('follow'),priority:10,ttl:3000,group:'social'};
  case 'join':return e.auto?null:{id:id('join-'+e.team),priority:5,ttl:2000,group:'social'};
  default:return null}
}
// Event → effect clip (WAV). Arrays play together.
export function effectsFor(e){
 switch(e.type){
  case 'kickoff':return [];            // the countdown voice carries the whistle at "kick off"
  case 'play':case 'restart':return ['whistle'];
  case 'goal':return ['net','roar'];
  case 'fulltime':return ['whistle-long'];
  case 'shootout':return ['drum'];
  case 'kick':return e.R||e.M?['kick','net']:['kick'];
  case 'gift':return e.tier>=3?['kick','sparkle']:['sparkle'];
  case 'golden':return ['golden'];
  case 'stoppage':return ['drum'];
  case 'result':return ['fanfare'];
  case 'join':case 'follow':return ['pop'];
  default:return []}
}
export class CueQueue{
 constructor(now=Date.now){this.now=now;this.items=[];this.lastGroup=new Map()}
 push(cue,round){const now=this.now();const cool={gift:5000,biggift:2500,social:4000}[cue.group]??0;
  if(cue.priority<80&&now-(this.lastGroup.get(cue.group)??-Infinity)<cool)return false;this.lastGroup.set(cue.group,now);
  this.items.push({...cue,round,expires:now+cue.ttl});this.items.sort((a,b)=>b.priority-a.priority);this.items=this.items.slice(0,6);return true}
 next(round){const now=this.now();this.items=this.items.filter(j=>j.round===round&&j.expires>=now);return this.items.shift()}
 clear(){this.items=[];this.lastGroup.clear()}
}
