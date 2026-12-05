// GOAT Derby rules. Pure logic, no DOM: runs in the Node server (LIVE) and in the browser (demo).
// Ball x runs from -100 (Ronaldo's goal, left) to +100 (Messi's goal, right).
// Ronaldo's fans push the ball right (+), Messi's fans push it left (-).
import {profileImages,demoAvatar} from './profiles.mjs';
import {TEAMS,TEAM_IDS,other,teamFromText,isCheer,giftTier} from './teams.mjs';
export {TEAMS,TEAM_IDS};
export const VERSION='goatderby-1.0.0';
// Kick-off and shootout intro are sized to the recorded commentator lines (tests/audio.test.mjs checks this).
export const PHASE_MS={lobby:20000,kickoff:5200,goal:5000,fulltime:3500,shootoutIntro:4000,kick:3000,result:12000};
export const SHOOTOUT_KICKS=5;
export const STOPPAGE_MS=30000;
const TAU=2200;            // energy decay time constant (ms)
const VMAX=24;             // ball units per second at total dominance
const K=25;                // resistance: a lone fan moves the ball slowly
const LIKE_CAP=80;         // likes that count per fan per 5 s
const CHEER_MS=2000;       // one counted comment per fan per 2 s
const IMPULSE_CAP=40;      // gift impulse per side per 5 s (gifts never score by themselves)
const GIFT_LINE=92;        // a gift impulse never carries the ball past this line
const DEMO_NAMES=['Minh','Lan','Tuấn','Hà','Khoa','Vy','Bảo','Ngọc','Alex','Sofia','Diego','Ana','Luca','Mia','Nam','Thảo'];

export class Derby{
 constructor({now=Date.now,history={},rng=Math.random}={}){
  this.now=now;this.rng=rng;this.history=normHistory(history);
  this.users=new Map();this.seen=new Map();this.events=[];this.serial=0;this.order=0;
  this.mode='demo';this.auto=true;this.paused=false;this.lang='vi';this.duration=120;
  this.round=1;this.lastTick=now();this.lastDemo=0;this.lastHint=0;this.lastWelcome=0;
  this.lastResult=null;this.resetRound();this.phase='lobby';this.deadline=now()+PHASE_MS.lobby;
 }
 resetRound(){
  this.score={R:0,M:0};this.pens={R:0,M:0};this.ball={x:0,v:0};this.energy={R:0,M:0};this.golden={R:0,M:0};
  this.impulse={R:[],M:[]};this.kicks=[];this.kickWindow={R:0,M:0};this.matchLeft=this.duration*1000;this.matchEnd=0;
  this.stoppage=false;this.winner=null;this.winBy='';
  for(const p of this.users.values()){p.power=0;p.goals=0;p.switchedRound=0;p.coins=0}
 }
 emit(type,data={}){this.events.push({seq:++this.serial,type,at:this.now(),round:this.round,...data});if(this.events.length>40)this.events.shift()}
 dedup(key){if(!key)return true;key=String(key);if(this.seen.has(key))return false;this.seen.set(key,this.now());while(this.seen.size>20000)this.seen.delete(this.seen.keys().next().value);return true}
 user(data){
  const id=String(data.id||data.userId||data.uniqueId||'');if(!id)return null;let p=this.users.get(id);let fresh=false;
  if(!p){if(this.users.size>=3000)return null;fresh=true;p={id,name:'Fan',avatar:'',avatarUrls:[],order:++this.order,team:null,autoTeam:false,switchedRound:0,power:0,goals:0,coins:0,recent:0,recentAt:0,lastCheer:-1e9,lastHeart:-1e9,likeStart:-1e9,likeCount:0,active:-1e9,followed:false};this.users.set(id,p)}
  p.name=String(data.nickname||data.name||data.uniqueId||p.name).slice(0,48);
  const urls=profileImages(data);if(urls.length){p.avatar=urls[0];p.avatarUrls=urls}
  p.fresh=fresh;return p}
 face(p){return {id:p.id,name:p.name,avatar:p.avatar,avatarUrls:p.avatarUrls,team:p.team}}
 fans(team){let n=0;for(const p of this.users.values())if(p.team===team)n++;return n}
 active(team){const n=this.now();let k=0;for(const p of this.users.values())if(p.team===team&&n-p.active<30000)k++;return k}
 join(p,team,auto=false){
  if(p.team===team){p.autoTeam=false;return false}
  if(p.team&&!p.autoTeam){if(p.switchedRound===this.round)return false;p.switchedRound=this.round}
  const switched=!!p.team&&!p.autoTeam;p.team=team;p.autoTeam=auto;p.active=this.now();
  this.emit('join',{...this.face(p),switched,auto});return true}
 // A viewer who likes or gifts before picking a side is placed on the smaller side; typing 7/10 moves them freely once.
 ensureTeam(p){if(!p.team){const r=this.fans('R'),m=this.fans('M');this.join(p,r<m?'R':m<r?'M':(p.order%2?'R':'M'),true)}return p.team}
 multiplier(team){
  let m=1;const n=this.now();if(this.golden[team]>n)m*=2;
  if(this.phase==='play'&&this.stoppage)m*=1.5;
  if(this.score[other(team)]-this.score[team]>=2)m*=1.25;return m}
 push(p,amount){
  const team=p.team;if(!team||!(amount>0))return;const n=this.now();const a=amount*this.multiplier(team);
  this.energy[team]+=a;p.power+=amount;p.active=n;
  p.recent=p.recent*Math.exp(-(n-p.recentAt)/4000)+amount;p.recentAt=n;
  if(this.phase==='shootout'&&this.kickIndex>=0)this.kickWindow[team]+=a}
 kick(team,size){
  // Gift impulse: an instant shove of the ball, capped so the free path still decides goals.
  if(this.phase!=='play')return 0;const n=this.now();const list=this.impulse[team]=this.impulse[team].filter(i=>n-i.at<5000);
  const used=list.reduce((a,i)=>a+i.size,0);const s=Math.max(0,Math.min(size,IMPULSE_CAP-used));if(!s)return 0;list.push({at:n,size:s});
  const dir=team==='R'?1:-1;const x=this.ball.x;const target=x+dir*s;
  this.ball.x=dir>0?Math.max(x,Math.min(GIFT_LINE,target)):Math.min(x,Math.max(-GIFT_LINE,target));return s}

 event(kind,data={},meta={}){
  if(!this.dedup(meta.key))return false;const p=this.user(data);if(!p)return false;const n=this.now();
  if(kind==='member'){if(p.fresh&&n-this.lastWelcome>1500){this.lastWelcome=n;this.emit('welcome',this.face(p))}return true}
  if(kind==='follow'){if(!p.followed){p.followed=true;this.emit('follow',this.face(p))}return true}
  if(kind==='chat'){
   const text=String(meta.text||'');const t=teamFromText(text);
   if(t){this.join(p,t)}
   else if(!p.team){if(n-this.lastHint>8000){this.lastHint=n;this.emit('hint',this.face(p))}return true}
   if(n-p.lastCheer>=CHEER_MS){p.lastCheer=n;const strong=isCheer(text);this.push(p,strong?8:4);if(strong)this.emit('cheer',this.face(p))}
   return true}
  if(kind==='like'){
   const count=Math.max(0,Math.min(10000,Math.floor(Number(meta.count)||0)));if(!count)return false;this.ensureTeam(p);
   if(n-p.likeStart>5000){p.likeStart=n;p.likeCount=0}const ok=Math.min(count,LIKE_CAP-p.likeCount);p.likeCount+=Math.max(0,ok);
   if(ok>0)this.push(p,ok);if(n-p.lastHeart>800){p.lastHeart=n;this.emit('heart',{id:p.id,team:p.team,count})}return true}
  if(kind==='gift'){
   const coins=meta.coins;if(!Number.isSafeInteger(coins)||coins<=0||coins>10000000)return false;const g=giftTier(coins);if(!g)return false;
   const team=this.ensureTeam(p);p.coins+=coins;this.push(p,g.impulse);const moved=this.kick(team,g.impulse);
   if(g.golden){this.golden[team]=Math.min(n+20000,Math.max(n,this.golden[team])+g.golden)}
   this.emit('gift',{...this.face(p),coins,tier:g.tier,moved});if(g.golden)this.emit('golden',{...this.face(p),until:this.golden[team]});
   return true}
  return false}

 tick(){
  const n=this.now();const dt=Math.max(0,Math.min(250,n-this.lastTick));this.lastTick=n;if(this.paused)return;
  if(this.mode==='demo'&&this.auto)this.demoBots(n);
  // Crowd presence: the bigger active crowd hums a little louder, so "more fans" matters by itself.
  for(const t of TEAM_IDS){this.energy[t]=this.energy[t]*Math.exp(-dt/TAU)+Math.sqrt(this.active(t))*0.9*dt/1000*(this.phase==='play'?1:0)}
  if(this.phase==='lobby'){if(n>=this.deadline)this.toKickoff()}
  else if(this.phase==='kickoff'){if(n>=this.deadline){this.phase='play';this.matchEnd=n+this.matchLeft;this.emit('play')}}
  else if(this.phase==='play')this.play(n,dt);
  else if(this.phase==='goal'){if(n>=this.deadline){this.ball={x:0,v:0};this.phase='play';this.matchEnd=n+this.matchLeft;this.emit('restart')}}
  else if(this.phase==='fulltime'){if(n>=this.deadline){if(this.score.R===this.score.M)this.toShootout();else this.toResult()}}
  else if(this.phase==='shootout')this.shootout(n);
  else if(this.phase==='result'){if(n>=this.deadline)this.newRound()}
 }
 play(n,dt){
  const left=this.matchEnd-n;this.matchLeft=Math.max(0,left);
  if(!this.stoppage&&left<=STOPPAGE_MS){this.stoppage=true;this.emit('stoppage')}
  const R=this.energy.R,M=this.energy.M,d=(R-M)/(R+M+K);let v=VMAX*Math.sign(d)*Math.abs(d)**.6;const x=this.ball.x;
  if((v>0&&x>75)||(v<0&&x<-75))v*=.65; // the goalkeeper resists near the line
  this.ball.v=v;this.ball.x=x+v*dt/1000;
  if(this.ball.x>=100)return this.goal('R');if(this.ball.x<=-100)return this.goal('M');
  if(left<=0){this.phase='fulltime';this.deadline=n+PHASE_MS.fulltime;this.emit('fulltime',{score:{...this.score}})}
 }
 goal(team){
  const n=this.now();this.score[team]++;let best=null,bestV=0;
  for(const p of this.users.values())if(p.team===team){const v=p.recent*Math.exp(-(n-p.recentAt)/4000);if(v>bestV){bestV=v;best=p}}
  if(best)best.goals++;
  this.ball.x=team==='R'?100:-100;this.ball.v=0;this.matchLeft=Math.max(0,this.matchEnd-n);
  for(const t of TEAM_IDS)this.energy[t]*=.3;
  this.phase='goal';this.deadline=n+PHASE_MS.goal;
  const equalizer=this.score.R===this.score.M;this.emit('goal',{team,scorer:best?this.face(best):null,score:{...this.score},equalizer})}
 toKickoff(){this.phase='kickoff';this.deadline=this.now()+PHASE_MS.kickoff;this.ball={x:0,v:0};this.matchLeft=this.duration*1000;this.emit('kickoff')}
 toShootout(){const n=this.now();this.phase='shootout';this.kicks=[];this.kickIndex=-1;this.kickWindow={R:0,M:0};this.nextKick=n+PHASE_MS.shootoutIntro;this.deadline=this.nextKick+SHOOTOUT_KICKS*PHASE_MS.kick;this.emit('shootout')}
 shootout(n){
  if(this.kickIndex<0){if(n>=this.nextKick){this.kickIndex=0;this.kickWindow={R:0,M:0};this.nextKick=n+PHASE_MS.kick}return}
  if(n<this.nextKick)return;
  // Each kick: the side that pushed harder in its 3 s window scores; a close window (within 20 %) means both score.
  const {R,M}=this.kickWindow;const res={R:R>0&&R>=M*.8,M:M>0&&M>=R*.8};this.kicks.push(res);
  if(res.R)this.pens.R++;if(res.M)this.pens.M++;
  this.emit('kick',{i:this.kicks.length,R:res.R,M:res.M,pens:{...this.pens}});
  if(this.kicks.length>=SHOOTOUT_KICKS)return this.toResult();
  this.kickIndex++;this.kickWindow={R:0,M:0};this.nextKick=n+PHASE_MS.kick}
 toResult(){
  const n=this.now();let w=this.score.R>this.score.M?'R':this.score.M>this.score.R?'M':null;let by=w?'goals':'';
  if(!w&&this.kicks.length&&this.pens.R!==this.pens.M){w=this.pens.R>this.pens.M?'R':'M';by='shootout'}
  if(!w){const r=this.fans('R'),m=this.fans('M');if(r!==m){w=r>m?'R':'M';by='fans'}}
  if(!w){const r=this.teamPower('R'),m=this.teamPower('M');if(r!==m){w=r>m?'R':'M';by='power'}}
  this.winner=w;this.winBy=by;this.phase='result';this.deadline=n+PHASE_MS.result;
  const h=this.history;h.tally[w||'D']++;h.goals.R+=this.score.R;h.goals.M+=this.score.M;h.matches++;
  const top={R:this.top('R',3),M:this.top('M',3)};const mvp=w?top[w][0]||null:null;
  for(const p of this.users.values()){if(!p.team||(!p.power&&!p.goals))continue;const f=h.fans[p.id]??{name:p.name,team:p.team,matches:0,wins:0,goals:0,power:0,mvp:0};
   f.name=p.name;f.team=p.team;f.matches++;if(p.team===w)f.wins++;f.goals+=p.goals;f.power+=Math.round(p.power);if(mvp&&mvp.id===p.id)f.mvp++;h.fans[p.id]=f}
  const ids=Object.keys(h.fans);if(ids.length>5000){ids.sort((a,b)=>h.fans[a].power-h.fans[b].power);for(const id of ids.slice(0,ids.length-5000))delete h.fans[id]}
  this.lastResult={round:this.round,winner:w,by,score:{...this.score},pens:{...this.pens},kicks:this.kicks.slice(),top,mvp};
  this.emit('result',{winner:w,by,score:{...this.score},pens:{...this.pens},mvp})}
 newRound(){this.round++;this.resetRound();this.phase='lobby';this.deadline=this.now()+PHASE_MS.lobby;this.emit('newround')}
 teamPower(t){let s=0;for(const p of this.users.values())if(p.team===t)s+=p.power;return s}
 top(team,k){return [...this.users.values()].filter(p=>p.team===team&&(p.power>0||p.goals>0)).sort((a,b)=>b.goals-a.goals||b.power-a.power||a.order-b.order).slice(0,k).map(p=>({...this.face(p),power:Math.round(p.power),goals:p.goals}))}
 demoBots(n){
  const r=this.rng;
  if(n-this.lastDemo<450)return;this.lastDemo=n;
  const bots=[...this.users.values()].filter(p=>p.id.startsWith('demo-'));
  if(bots.length<36&&r()<.18){const id='demo-'+(++this.order);this.event('member',{id,name:DEMO_NAMES[this.order%DEMO_NAMES.length],avatar:demoAvatar(id)});this.event('chat',{id},{text:r()<.5?'7':'10'})}
  if(!bots.length)return;const p=bots[Math.floor(r()*bots.length)];
  const x=r();if(x<.62)this.event('like',{id:p.id},{count:5+Math.floor(r()*20)});else if(x<.9)this.event('chat',{id:p.id},{text:r()<.5?'go':'vào'});else if(x<.985)this.event('gift',{id:p.id},{coins:[1,1,5,10,30,99][Math.floor(r()*6)],key:'demo-gift-'+(++this.serial)});else this.event('gift',{id:p.id},{coins:299,key:'demo-gift-'+(++this.serial)})}
 pause(){
  const n=this.now();if(!this.paused){this.paused=true;this.pauseAt=n}
  else{const d=n-this.pauseAt;this.deadline+=d;this.matchEnd+=d;if(this.nextKick)this.nextKick+=d;for(const t of TEAM_IDS)if(this.golden[t]>this.pauseAt)this.golden[t]+=d;this.paused=false;this.lastTick=n}
  this.emit('pause',{paused:this.paused})}
 addDemoFans(k=8){for(let i=0;i<k;i++){const id='demo-'+(++this.order);this.event('member',{id,avatar:demoAvatar(id),name:DEMO_NAMES[this.order%DEMO_NAMES.length]});this.event('chat',{id},{text:i%2?'10':'7'})}}
 command(action,b={}){
  if(action==='pause')this.pause();
  else if(action==='lang'){if(!['vi','en'].includes(b.lang))throw Error('Invalid language');this.lang=b.lang;this.emit('lang',{lang:b.lang})}
  else if(action==='speed'){this.duration=Math.max(60,Math.min(300,Math.round(Number(b.duration)||120)));if(this.phase==='lobby')this.matchLeft=this.duration*1000}
  else if(action==='next'){
   if(this.paused)throw Error('paused');
   if(this.phase==='lobby')this.deadline=this.now();
   else if(['play'].includes(this.phase))this.matchEnd=this.now();
   else throw Error('busy');this.tick()}
  else if(action==='auto')this.auto=!!b.enabled;
  else if(action==='resetTally'){this.history.tally={R:0,M:0,D:0};this.history.goals={R:0,M:0};this.history.matches=0}
  else if(action==='demo'){if(this.mode!=='demo')throw Error('demo-only');this.addDemoFans(8)}
  else if(action==='event'){if(this.mode!=='demo')throw Error('demo-only');this.event(b.kind,b.user,{coins:Number(b.coins),count:Number(b.count)||15,text:b.text,key:'manual-'+(++this.serial)})}
  else throw Error('Invalid action')}
 snapshot(){
  const n=this.paused?this.pauseAt:this.now();
  const fans={R:this.fans('R'),M:this.fans('M')};
  const list=t=>[...this.users.values()].filter(p=>p.team===t).sort((a,b)=>b.goals-a.goals||b.power-a.power||a.order-b.order).slice(0,24).map(p=>({...this.face(p),power:Math.round(p.power),goals:p.goals,order:p.order,active:n-p.active<30000}));
  return {version:VERSION,now:n,round:this.round,phase:this.phase,paused:this.paused,mode:this.mode,auto:this.auto,lang:this.lang,duration:this.duration,
   deadline:this.deadline,clock:this.phase==='play'?Math.max(0,this.matchEnd-n):this.matchLeft,stoppage:this.stoppage,
   score:{...this.score},pens:{...this.pens},ball:{...this.ball},energy:{R:Math.round(this.energy.R*10)/10,M:Math.round(this.energy.M*10)/10},
   golden:{...this.golden},fans,active:{R:this.active('R'),M:this.active('M')},kicks:this.kicks,kickIndex:this.phase==='shootout'?this.kickIndex:-1,nextKick:this.nextKick||0,
   roster:{R:list('R'),M:list('M')},viewers:this.users.size,winner:this.winner,winBy:this.winBy,lastResult:this.lastResult,
   tally:{...this.history.tally,goals:{...this.history.goals},matches:this.history.matches},
   hall:Object.entries(this.history.fans).sort((a,b)=>b[1].power-a[1].power).slice(0,10).map(([id,f])=>({id,...f})),
   events:this.events}}
}
export function normHistory(h={}){return {tally:{R:0,M:0,D:0,...(h.tally||{})},goals:{R:0,M:0,...(h.goals||{})},matches:h.matches||0,fans:h.fans&&typeof h.fans==='object'?h.fans:{}}}
