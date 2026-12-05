import {Kit,P,clamp,ease,back,seeded} from './kit.mjs';
import {TEAMS} from './teams.mjs';
import {STR} from './i18n.mjs';
import {PHASE_MS,SHOOTOUT_KICKS} from './engine.mjs';
import {resultScene} from './scenes.mjs';

const W=720,H=1280;
// Pitch geometry (shared with scenes): ball x -100..100 maps between the two goal lines.
export const PITCH={top:300,bot:722,left:70,right:650,ballY:604,goalTop:470,goalH:120};
export const ballScreenX=x=>360+x*(PITCH.right-360)/100;
const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};

export class Renderer extends Kit{
 constructor(canvas){super(canvas);this.offset=0;this.last=null;this.bx=0;this.spin=0;this.prevFrame=0;this.crowdLayer=null;
  if(typeof document!=='undefined'&&document.fonts)for(const f of ['400 40px "Lilita One"','800 30px "Barlow Condensed"','700 20px "Be Vietnam Pro"','800 20px "Be Vietnam Pro"'])document.fonts.load(f).catch(()=>{})}
 L(){return STR[this.state?.lang]||STR.vi}
 phaseLeft(s){return s.deadline-this.now}
 recent(s,type,ms){return s.events.filter(e=>e.type===type&&this.now-e.at<ms&&e.round===s.round)}

 draw(s){
  if(!s)return;
  if(s!==this.last){this.last=s;this.offset=s.now-Date.now()}
  this.state=s;this.now=s.paused?s.now:Date.now()+this.offset;this.time=s.paused?s.now:Date.now();
  const dt=this.prevFrame?Math.min(100,this.time-this.prevFrame):0;this.prevFrame=this.time;
  // Ball display follows the server position smoothly; gift shoves glide instead of teleporting.
  const target=s.ball.x;if(this.reduced||Math.abs(target-this.bx)>60&&s.phase!=='play')this.bx=target;else this.bx+=(target-this.bx)*clamp(dt/140);
  this.spin+=(s.ball.v||0)*dt/900+(target-this.bx)*dt/4000;
  const c=this.c;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);
  if(s.phase==='result'){resultScene(this,s)}
  else{
   this.background(s);this.crowdBand(s);this.pitch(s);this.players(s);this.header(s);this.stands(s);this.legend(s);
   if(s.phase==='lobby')this.lobby(s);
   if(s.phase==='kickoff')this.kickoff(s);
   if(s.phase==='shootout')this.shootout(s);
   if(s.phase==='fulltime')this.fulltime(s);
   this.toasts(s);this.giftBanners(s);this.hearts(s);
   if(s.phase==='goal')this.goalOverlay(s);
   if(s.phase==='play'&&s.stoppage&&this.now-(this.recent(s,'stoppage',3500)[0]?.at??-1e9)<3500)this.stoppageBanner(s);
  }
  this.ticker(s);
  if(s.paused){this.rect(0,0,W,H,'#05081acc');this.title(this.L().paused,360,600,78,P.gold);this.text(this.L().pausedSub,360,670,22,'#d8def5','center')}
 }

 // ------------------------------------------------------------------ background + header
 background(s){
  const c=this.c;c.fillStyle=this.lin(0,0,0,H,['#0b1430','#101a3c',[.55,'#0e1631'],[1,'#080d1e']]);c.fillRect(0,0,W,H);
  c.save();c.globalAlpha=.5;c.fillStyle=this.lin(0,0,W,0,[TEAMS.R.dark+'aa','#0000',[.5,'#0000'],[1,TEAMS.M.dark+'aa']]);c.fillRect(0,0,W,H);c.restore()}
 header(s){
  const L=this.L(),R=TEAMS.R,M=TEAMS.M,c=this.c;
  // team plates
  for(const [T,x,align] of [[R,12,-1],[M,424,1]]){
   const w=284;this.rect(x,14,w,96,'#0007',18);this.rect(x,10,w,96,this.lin(x,0,x+w,0,align<0?[T.dark,T.color]:[T.color,T.dark]),18);
   this.stroke(x+1,11,w-2,94,'#ffffff44',2,18);
   const gold=s.golden[T.id]>this.now;if(gold){c.save();c.globalAlpha=.55+.35*Math.sin(this.time/120);this.stroke(x-2,8,w+4,100,P.gold,5,20);c.restore()}
   const hx=align<0?x+52:x+w-52;this.circle(hx,58,36,'#ffffff');this.circle(hx,58,32,T.color);
   c.save();c.beginPath();c.arc(hx,58,32,0,Math.PI*2);c.clip();this.footballer(T.id,hx,58+96,.55,{dir:align<0?1:-1});c.restore();this.ring(hx,58,34,'#fff',4);
   const tx=align<0?x+100:x+w-100;this.title(T.name,tx,46,34,'#fff',P.ink,align<0?'left':'right',170);
   this.text(`#${T.number} · ${s.fans[T.id]} ${L.fans}`,tx,84,17,'#ffffffdd',align<0?'left':'right','Barlow Condensed',800,170,1)}
  // centre score
  this.rect(296,6,128,108,'#05070f',18);this.stroke(296,6,128,108,'#ffffff30',2,18);
  this.text(String(s.score.R),330,50,56,'#fff','center','Barlow Condensed',800);this.text('–',360,48,36,'#8f9ab8','center','Barlow Condensed',800);this.text(String(s.score.M),390,50,56,'#fff','center','Barlow Condensed',800);
  let clockText,clockCol='#fff';
  if(s.phase==='lobby'){clockText=mmss(s.deadline-this.now);clockCol=P.green}
  else if(s.phase==='shootout'){clockText=`${s.pens.R} – ${s.pens.M}`;clockCol=P.gold}
  else{const ms=s.phase==='play'?s.clock-(this.now-s.now):s.clock;clockText=mmss(ms);if(s.stoppage)clockCol='#ff6b6b'}
  this.rect(318,84,84,24,s.stoppage&&s.phase!=='lobby'?'#3a0d14':'#1a2140',12);this.text(clockText,360,97,19,clockCol,'center','Barlow Condensed',800);
  // bars
  this.bar(124,L.moreFans,s.fans.R,s.fans.M,v=>`${v}`);
  this.bar(166,L.morePower,s.energy.R,s.energy.M,v=>`${Math.round(v)}`);
 }
 bar(y,label,a,b,fmt){
  const tot=a+b,k=tot>0?a/tot:.5;const x=12,w=696,h=32;const split=x+w*clamp(k,.04,.96);
  this.rect(x,y,w,h,'#0009',16);
  const c=this.c;c.save();c.beginPath();c.roundRect(x,y,w,h,16);c.clip();
  this.rect(x,y,split-x,h,this.lin(x,0,split,0,[TEAMS.R.dark,TEAMS.R.color]));this.rect(split,y,x+w-split,h,this.lin(split,0,x+w,0,[TEAMS.M.color,TEAMS.M.dark]));
  this.rect(x,y,w,h/2,'#ffffff1a');c.restore();
  this.poly([[split-7,y-3],[split+7,y-3],[split,y+6]],'#fff');this.poly([[split-7,y+h+3],[split+7,y+h+3],[split,y+h-6]],'#fff');
  this.text(fmt(a),x+16,y+h/2+1,20,'#fff','left','Barlow Condensed',800);this.text(fmt(b),x+w-16,y+h/2+1,20,'#fff','right','Barlow Condensed',800);
  const lw=150;this.rect(360-lw/2,y+3,lw,h-6,'#05070fcc',13);this.text(label,360,y+h/2+1,15,a>b?TEAMS.R.light:b>a?TEAMS.M.light:'#fff','center','Barlow Condensed',800,lw-12,1.5)}

 // ------------------------------------------------------------------ crowd band + pitch
 crowdBand(s){
  const c=this.c,y0=206,y1=PITCH.top;
  this.rect(0,y0,W,y1-y0,'#0c1229');
  if(!this.crowdLayer&&typeof document!=='undefined'){const cv=document.createElement('canvas');cv.width=W;cv.height=y1-y0;const g=cv.getContext('2d');const r=seeded('crowd');
   for(let row=0;row<5;row++)for(let i=0;i<46;i++){const x=i*16+(row%2)*8+r()*4,y=14+row*15+r()*3,left=x<360;const col=r()<.75?(left?['#e0263d','#b81d31','#1f9e55','#ffffff'][Math.floor(r()*4)]:['#5bb8f0','#ffffff','#3d8fd0','#1b2a4a'][Math.floor(r()*4)]):'#2a3150';g.fillStyle=col;g.beginPath();g.arc(x,y,6,0,Math.PI*2);g.fill();g.fillRect(x-6,y+4,12,8)}
   this.crowdLayer=cv}
  if(this.crowdLayer){const jumpR=clamp(s.energy.R/60),jumpM=clamp(s.energy.M/60);const amp=this.reduced?0:4;
   c.save();c.beginPath();c.rect(0,y0,360,y1-y0);c.clip();c.drawImage(this.crowdLayer,0,y0-Math.abs(Math.sin(this.time/140))*amp*jumpR);c.restore();
   c.save();c.beginPath();c.rect(360,y0,360,y1-y0);c.clip();c.drawImage(this.crowdLayer,0,y0-Math.abs(Math.sin(this.time/140+1))*amp*jumpM);c.restore()}
  // LED board
  this.rect(0,y1-26,W,26,'#05070f');const msg='GOAT DERBY LIVE  ★  RONALDO 7  ⚽  MESSI 10  ★  ';c.font=this.font(15,'Barlow Condensed',800);if('letterSpacing'in c)c.letterSpacing='2px';const mw=Math.ceil(c.measureText(msg).width)+4;if('letterSpacing'in c)c.letterSpacing='0px';const off=this.reduced?0:(this.time/22)%mw;
  c.save();c.beginPath();c.rect(0,y1-26,W,26);c.clip();for(let i=0;i<Math.ceil(W/mw)+2;i++)this.text(msg,i*mw-off,y1-12,15,i%2?'#ffd23f':'#7fe0ff','left','Barlow Condensed',800,0,2);c.restore()}
 pitch(s){
  const c=this.c,{top,bot,left,right}=PITCH;
  for(let i=0;i<12;i++)this.rect(i*60,top,60,bot-top,i%2?P.grass:P.grass2);
  c.save();c.globalAlpha=.25;c.fillStyle=this.lin(0,top,0,bot,['#000','#0000',[.3,'#0000'],[1,'#0006']]);c.fillRect(0,top,W,bot-top);c.restore();
  const lc='#ffffffcc';c.strokeStyle=lc;c.lineWidth=3;
  c.strokeRect(left,top+18,right-left,bot-top-36);this.line(360,top+18,360,bot-18,lc,3);this.ring(360,(top+bot)/2,62,lc,3);this.circle(360,(top+bot)/2,5,lc);
  c.strokeRect(left,top+110,90,bot-top-220);c.strokeRect(right-90,top+110,90,bot-top-220);
  // golden half glow
  for(const [t,x] of [['R',360],['M',0]])if(s.golden[t]>this.now){c.save();c.globalAlpha=.18+.1*Math.sin(this.time/150);this.rect(x,top,360,bot-top,P.gold);c.restore()}
  const shakeR=s.phase==='goal'&&s.score&&this.recent(s,'goal',900).some(e=>e.team==='M')?3:0,shakeM=s.phase==='goal'&&this.recent(s,'goal',900).some(e=>e.team==='R')?3:0;
  this.goal(left,PITCH.goalTop,PITCH.goalH,-1,shakeR);this.goal(right,PITCH.goalTop,PITCH.goalH,1,shakeM)}
 players(s){
  const bx=ballScreenX(this.bx);const by=PITCH.ballY;const lobby=['lobby','kickoff'].includes(s.phase);
  const goalEv=s.phase==='goal'?this.recent(s,'goal',PHASE_MS.goal+500).at(-1):null;
  // keepers dive toward the ball when it is close
  const kL=clamp((-this.bx-60)/40),kR=clamp((this.bx-60)/40);
  this.keeper(PITCH.left+14,by+6,.85,1,-kL*.5);this.keeper(PITCH.right-14,by+6,.85,-1,kR*.5);
  let rx,mx,rPose='idle',mPose='idle';
  if(lobby){rx=210;mx=510}
  else{rx=clamp(bx-62,96,560);mx=clamp(bx+62,160,624);rPose=mPose=s.phase==='play'||s.phase==='shootout'?'push':'idle'}
  if(goalEv){rPose=goalEv.team==='R'?'celebrate':'sad';mPose=goalEv.team==='M'?'celebrate':'sad';if(goalEv.team==='R'){rx=clamp(bx-150,96,520)}else{mx=clamp(bx+150,200,624)}}
  const run=s.phase==='play'&&Math.abs(s.ball.v||0)>2;
  const order=[['R',rx,rPose,1],['M',mx,mPose,-1]];
  if(this.bx>0)order.reverse();
  for(const [t,x,pose,dir] of order)this.footballer(t,x,by+18,.78,{pose,dir,run:run?1:0});
  let ballX=bx;if(s.phase==='goal'&&goalEv)ballX=goalEv.team==='R'?PITCH.right+24:PITCH.left-24;
  this.ball(ballX,by-2,17,this.spin)}

 // ------------------------------------------------------------------ stands (fans with avatars)
 stands(s){
  const L=this.L();const y0=730;
  for(const [t,x0] of [['R',10],['M',366]]){
   const T=TEAMS[t],w=344,c=this.c;
   this.rect(x0,y0,w,450,'#0008',20);this.rect(x0,y0,w,450,this.lin(0,y0,0,y0+450,[T.dark+'cc','#0c1229ee']),20);this.stroke(x0+1,y0+1,w-2,448,T.color+'88',2,20);
   this.rect(x0,y0,w,44,T.color,20);this.rect(x0,y0+24,w,20,T.color);
   this.title(`${L.side} ${T.name}`,x0+16,y0+23,26,'#fff',P.ink,'left',220);
   this.pill(`${s.fans[t]} ${L.fans}`,x0+w-104,y0+9,92,27,'#ffffffee',T.dark,16);
   const list=s.roster[t]||[];
   if(!list.length){this.text(L.noFans,x0+w/2,y0+130,18,'#ffffffaa','center');this.title(t==='R'?'7':'10',x0+w/2,y0+190,64,T.color)}
   // podium: top 3
   const podium=list.slice(0,3);const spots=[[x0+w/2,y0+100,40,1],[x0+w/2-108,y0+112,32,2],[x0+w/2+108,y0+112,32,3]];
   podium.forEach((p,i)=>{const [px,py,r,rank]=spots[i];this.badge(p,px,py,r,t,{ring:rank});if(rank===1)this.crown(px,py-r-8,34);
    this.text(this.fit(p.name,104,15,'Be Vietnam Pro',800),px,py+r+16,15,'#fff','center','Be Vietnam Pro',800);this.text(`${p.goals?'⚽'.repeat(Math.min(3,p.goals))+' ':''}${p.power}`,px,py+r+34,14,p.goals?P.gold:'#ffffffaa','center','Barlow Condensed',800,100)});
   // grid
   const rest=list.slice(3);const cols=6,gap=54;const gx=x0+w/2-(cols-1)*gap/2;
   rest.slice(0,21).forEach((p,i)=>{const col=i%cols,row=Math.floor(i/cols);const px=gx+col*gap,py=y0+198+row*46;const bob=this.reduced||!p.active?0:Math.sin(this.time/260+i)*2;this.badge(p,px,py+bob,17,t);
    this.text(this.fit(p.name,50,11),px,py+26,11,'#ffffffbb','center','Be Vietnam Pro',700)});
   const extra=s.fans[t]-list.length;if(extra>0)this.text(`+${extra} ${L.more}`,x0+w/2,y0+380,16,'#ffffffcc','center','Barlow Condensed',800);
   // call to action
   const pulse=this.reduced?0:Math.sin(this.time/300)*.04;c.save();c.translate(x0+w/2,y0+412);c.scale(1+pulse,1+pulse);
   this.rect(-130,-22,260,44,'#0006',22);this.rect(-130,-25,260,44,T.color,22);this.stroke(-130,-25,260,44,'#fff',2.5,22);
   this.text(`${t==='R'?L.type7:L.type10} ${L.toJoin}`,0,-2,19,'#fff','center','Be Vietnam Pro',800,236);c.restore()}}
 legend(s){
  const L=this.L();const items=[['1+',L.gift1,'#7fe0ff'],['10+',L.gift2,'#5ef0a0'],['99+',L.gift3,'#ff8ad8'],['299+',L.gift4,P.gold]];
  const y=1188,w=170;items.forEach(([coins,name,col],i)=>{const x=12+i*(w+4);this.rect(x,y,w,44,'#05070fcc',12);this.stroke(x,y,w,44,col+'99',1.5,12);
   this.text('🎁',x+20,y+22,18,'#fff','center');this.text(coins,x+40,y+15,13,col,'left','Barlow Condensed',800);this.text(name,x+40,y+31,14,'#fff','left','Be Vietnam Pro',800,w-48)})}
 ticker(s){
  const L=this.L();const y=1238;this.rect(0,y,W,42,'#05070f');this.rect(0,y,W,3,this.lin(0,0,W,0,[TEAMS.R.color,P.gold,TEAMS.M.color]));
  const lines=L.ticker;const i=Math.floor(this.time/6000)%lines.length;const k=(this.time%6000)/6000;const a=this.reduced?1:clamp(Math.min(k*8,(1-k)*8));
  this.c.save();this.c.globalAlpha=a;this.text(lines[i],360,y+22,18,'#fff','center','Be Vietnam Pro',700,690);this.c.restore()}

 // ------------------------------------------------------------------ phase overlays
 lobby(s){
  const L=this.L(),left=s.deadline-this.now;const c=this.c;
  // Gift banners take the same spot; the card steps back while one is showing.
  const busy=s.events.some(e=>(e.type==='gift'&&this.now-e.at<3200)||(e.type==='golden'&&this.now-e.at<2600));c.save();if(busy)c.globalAlpha=.15;
  this.rect(170,318,380,128,'#05070fd9',22);this.stroke(170,318,380,128,P.gold+'aa',2,22);
  const pop=this.reduced?1:1+.04*Math.sin(this.time/200);c.save();c.translate(360,362);c.scale(pop,pop);this.title(L.lobby,0,0,52,P.gold,P.ink,'center',350);c.restore();
  this.text(`${L.lobbySub} ${mmss(left)}`,360,418,20,'#fff','center','Be Vietnam Pro',800,350);c.restore();
  for(const [t,x] of [['R',210],['M',510]]){const T=TEAMS[t];this.rect(x-80,650,160,48,'#0007',24);this.rect(x-80,646,160,48,T.color,24);this.stroke(x-80,646,160,48,'#fff',3,24);this.text(t==='R'?L.type7:L.type10,x,671,24,'#fff','center','Be Vietnam Pro',800,140)}
  this.text('VS',360,560,54,'#fff','center','Lilita One',400)}
 kickoff(s){
  // 3-2-1 spread over the phase (matches the spoken countdown), then KICK-OFF for the last second.
  const L=this.L(),dur=PHASE_MS.kickoff,el=dur-(s.deadline-this.now),step=(dur-1100)/3;
  this.rect(0,PITCH.top,W,PITCH.bot-PITCH.top,'#0006');
  const idx=Math.floor(el/step);const label=idx<3?String(3-Math.max(0,idx)):L.kickoff;const k=idx<3?(el%step)/step:(el-3*step)/1100;
  const sc=back(k*2.2);this.c.save();this.c.translate(360,470);this.c.scale(sc,sc);this.title(label,0,0,label.length>2?84:150,P.gold);this.c.restore()}
 fulltime(s){
  const L=this.L();const k=ease((PHASE_MS.fulltime-(s.deadline-this.now))/500);
  this.rect(0,400,W,150*k,'#05070fdd');this.title(L.fulltime,360,450,72,'#fff');this.text(`${TEAMS.R.name} ${s.score.R} – ${s.score.M} ${TEAMS.M.name}`,360,515,26,P.gold,'center','Barlow Condensed',800)}
 stoppageBanner(s){const L=this.L();const a=clamp((3500-(this.now-this.recent(s,'stoppage',3500)[0].at))/600);this.c.save();this.c.globalAlpha=a;this.rect(60,330,600,58,'#3a0d14ee',29);this.stroke(60,330,600,58,'#ff6b6b',2.5,29);this.text('⏱ '+L.stoppage,360,360,22,'#fff','center','Be Vietnam Pro',800,560);this.c.restore()}
 shootout(s){
  const L=this.L();const c=this.c;
  this.rect(84,312,552,214,'#05070fe6',24);this.stroke(84,312,552,214,P.gold+'aa',2,24);
  this.title(L.shootout,360,346,44,P.gold);
  for(const [t,y] of [['R',398],['M',448]]){const T=TEAMS[t];this.text(T.name,110,y,22,T.light,'left','Lilita One',400,140);
   for(let i=0;i<SHOOTOUT_KICKS;i++){const x=300+i*58,k=s.kicks[i];const cur=i===s.kicks.length&&s.kickIndex>=0;
    this.circle(x,y,20,'#1a2140');if(k){if(k[t]){this.ball(x,y,17,i)}else{this.line(x-10,y-10,x+10,y+10,'#ff5a6e',5);this.line(x+10,y-10,x-10,y+10,'#ff5a6e',5)}}
    else if(cur){c.save();c.globalAlpha=.5+.5*Math.sin(this.time/120);this.ring(x,y,20,P.gold,4);c.restore()}else this.ring(x,y,20,'#ffffff40',2)}
   this.text(String(s.pens[t]),600,y,30,'#fff','center','Barlow Condensed',800)}
  let sub=L.shootoutSub;if(s.kickIndex>=0){const left=clamp((s.nextKick-this.now)/PHASE_MS.kick);sub=`${L.kickN} ${Math.min(SHOOTOUT_KICKS,s.kicks.length+1)}/${SHOOTOUT_KICKS} · ${L.shootoutSub}`;this.rect(110,504,500,8,'#ffffff22',4);this.rect(110,504,500*left,8,P.gold,4)}
  this.text(sub,360,484,14,'#cfd6ee','center','Be Vietnam Pro',700,500)}
 goalOverlay(s){
  const e=this.recent(s,'goal',PHASE_MS.goal+600).at(-1);if(!e)return;const L=this.L(),T=TEAMS[e.team];const age=this.now-e.at;const k=clamp(age/PHASE_MS.goal);const c=this.c;
  const fade=clamp(Math.min(age/250,(PHASE_MS.goal-age)/400));c.save();c.globalAlpha=fade;
  c.fillStyle=this.rad(360,520,40,620,[T.color+'f0',T.dark+'ee',[1,'#05070fee']]);c.fillRect(0,206,W,820);
  // rays
  if(!this.reduced){c.save();c.translate(360,470);c.rotate(this.time/1800);for(let i=0;i<16;i++){c.rotate(Math.PI/8);this.poly([[0,0],[700,-50],[700,50]],'#ffffff10')}c.restore()}
  this.confetti('goal'+e.seq,k,[0,206,W,820],110);
  const sc=back(clamp(age/450))*(1+(this.reduced?0:.03*Math.sin(this.time/90)));c.save();c.translate(360,330);c.scale(sc,sc);c.rotate(-.04);this.title(L.goal,0,0,112,'#fff',P.ink,'center',660);c.restore();
  // scorer card
  const cardK=back(clamp((age-300)/500));c.save();c.translate(360,520);c.scale(cardK,cardK);
  this.rect(-260,-80,520,160,'#05070fcc',28);this.stroke(-260,-80,520,160,P.gold,3,28);
  const scorer=e.scorer||{name:L.crowdScorer,id:'crowd'};this.badge(scorer,-178,0,56,e.team,{ring:1});
  this.text(scorer.name,-104,-24,34,'#fff','left','Be Vietnam Pro',800,330);this.text(`${T.name} ${L.scores}`,-104,24,26,P.gold,'left','Lilita One',400,330);c.restore();
  this.text(`${TEAMS.R.name} ${e.score.R} – ${e.score.M} ${TEAMS.M.name}`,360,648,30,'#fff','center','Barlow Condensed',800);
  if(e.equalizer)this.pill(L.equalizer,250,676,220,40,P.gold,P.ink,22,'Lilita One',400);
  this.footballer(e.team,360,1010,1.15,{pose:'celebrate',dir:e.team==='R'?1:-1});
  c.restore()}

 // ------------------------------------------------------------------ feedback: toasts, gifts, hearts
 toasts(s){
  const L=this.L();const list=s.events.filter(e=>['join','follow','welcome','hint'].includes(e.type)&&this.now-e.at<3600).slice(-4);
  const slots={R:0,M:0,N:0};
  for(const e of list.reverse()){
   const side=e.type==='join'?e.team:e.team||'N';if(side==='N'&&s.phase==='lobby')continue;const i=slots[side]++;if(i>1)continue;
   const age=this.now-e.at;const a=clamp(Math.min(age/200,(3600-age)/400));const slide=(1-ease(age/300))*60;
   let text;if(e.type==='join')text=`${e.name} ${e.auto?L.autoJoined:e.switched?L.switched:L.joined} ${TEAMS[e.team].name}`;else if(e.type==='follow')text=`${e.name} · ${L.follow}`;else if(e.type==='welcome')text=`${L.welcome} ${e.name}!`;else text=L.hint;
   const w=330,h=38;const x=side==='M'?W-12-w+slide:side==='R'?12-slide:(W-w)/2;const y=side==='N'?PITCH.bot-52-i*44:212+i*44;
   this.c.save();this.c.globalAlpha=a;const col=e.team?TEAMS[e.team].color:'#3b4570';this.rect(x,y,w,h,'#05070fe0',19);this.stroke(x,y,w,h,col,2,19);
   if(e.type!=='hint')this.badge(e,x+20,y+19,14,e.team||'R');this.text(text,e.type==='hint'?x+w/2:x+42,y+20,15,'#fff',e.type==='hint'?'center':'left','Be Vietnam Pro',800,e.type==='hint'?w-20:w-52);this.c.restore()}}
 giftBanners(s){
  const L=this.L();const g=s.events.filter(e=>(e.type==='gift'&&this.now-e.at<3200)).slice(-1)[0];
  if(g){const age=this.now-g.at;const T=TEAMS[g.team];const k=back(clamp(age/350));const a=clamp((3200-age)/400);const name=[L.gift1,L.gift2,L.gift3,L.gift4][g.tier-1];const col=['#7fe0ff','#5ef0a0','#ff8ad8',P.gold][g.tier-1];
   const c=this.c;c.save();c.globalAlpha=a;c.translate(360,PITCH.top+70);c.scale(k,k);
   this.rect(-250,-44,500,88,'#05070fee',22);this.stroke(-250,-44,500,88,col,3,22);this.badge(g,-202,0,32,g.team,{ring:g.tier>=3?1:0});
   this.title(name,-154,-14,34,col,P.ink,'left',390);this.text(`${g.name} · ${g.coins} ${L.coins} · ${T.name}`,-154,22,16,'#fff','left','Be Vietnam Pro',700,390);c.restore();
   // sparkles flying toward the ball
   if(!this.reduced){const r=seeded('g'+g.seq);for(let i=0;i<10+g.tier*6;i++){const t=clamp(age/900+r()*.2);const sx=360+(r()-.5)*400,sy=PITCH.top+70;const ex=ballScreenX(this.bx),ey=PITCH.ballY;this.star(sx+(ex-sx)*ease(t),sy+(ey-sy)*ease(t),6+r()*6,col);}}}
  const gold=s.events.filter(e=>e.type==='golden'&&this.now-e.at<2600).at(-1);
  if(gold){const age=this.now-gold.at;const k=back(clamp(age/400));this.c.save();this.c.globalAlpha=clamp((2600-age)/400);this.c.translate(360,PITCH.top+170);this.c.scale(k,k);this.title('✨ '+L.golden+' ✨',0,0,46,P.gold,P.ink,'center',660);this.text(TEAMS[gold.team].name,0,42,24,'#fff','center','Lilita One',400);this.c.restore()}}
 hearts(s){
  for(const e of s.events){if(e.type!=='heart'||this.now-e.at>1700)continue;const r=seeded('h'+e.seq);const age=this.now-e.at;const k=age/1700;const n=Math.min(5,1+Math.floor(e.count/8));
   for(let i=0;i<n;i++){const x0=(e.team==='M'?380:20)+r()*320,y0=1060-r()*200;const x=x0+Math.sin(k*6+i)*16,y=y0-k*260-i*14;this.c.save();this.c.globalAlpha=clamp(1-k);this.heart(x,y,16+r()*10,e.team==='M'?'#7fd0ff':'#ff4f7a');this.c.restore()}}}
}
