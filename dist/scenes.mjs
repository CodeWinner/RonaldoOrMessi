// Full-screen result scene: trophy, winner celebrating, MVP, top fans of each side, session tally.
import {P,clamp,back,ease} from './kit.mjs';
import {TEAMS} from './teams.mjs';
import {STR} from './i18n.mjs';
import {PHASE_MS} from './engine.mjs';

export function resultScene(k,s){
 const L=STR[s.lang]||STR.vi,c=k.c,W=720;const res=s.lastResult||{winner:s.winner,by:s.winBy,score:s.score,pens:s.pens,top:{R:[],M:[]},mvp:null,kicks:[]};
 const age=PHASE_MS.result-(s.deadline-k.now);const w=res.winner;const T=w?TEAMS[w]:null;
 c.fillStyle=T?k.rad(360,380,60,900,[T.color,T.dark,[1,'#05070f']]):k.rad(360,380,60,900,['#3b4570','#141a33',[1,'#05070f']]);c.fillRect(0,0,W,1280);
 if(!k.reduced){c.save();c.translate(360,330);c.rotate(k.time/2400);for(let i=0;i<18;i++){c.rotate(Math.PI/9);k.poly([[0,0],[900,-60],[900,60]],'#ffffff0d')}c.restore()}
 if(w)k.confetti('result'+s.round,clamp(age/PHASE_MS.result)*2.2,[0,0,W,1280],140);
 const pop=back(clamp(age/500));
 c.save();c.translate(360,72);c.scale(pop,pop);k.title(w?L.victory:L.draw,0,0,72,P.gold,P.ink,'center',640);c.restore();
 if(w)k.title(T.name,360,146,62,'#fff',P.ink,'center',640);else k.title(`${TEAMS.R.name} = ${TEAMS.M.name}`,360,146,44,'#fff',P.ink,'center',640);
 const by=w?{goals:L.byGoals,shootout:L.byShootout,fans:L.byFans,power:L.byPower}[res.by]||'':L.drawSub;k.text(by,360,196,22,'#ffffffee','center','Be Vietnam Pro',800,640);
 // trophy + stars
 const tk=back(clamp((age-250)/600));c.save();c.translate(360,0);c.scale(tk,tk);k.glow(0,320,170,P.gold,.45);k.trophy(0,380,1.35);c.restore();
 if(w){k.footballer(w,190,640,1.1,{pose:'celebrate',dir:1});k.footballer(w==='R'?'M':'R',560,640,.85,{pose:'sad',dir:-1})}
 else{k.footballer('R',190,640,1,{pose:'idle',dir:1});k.footballer('M',530,640,1,{pose:'idle',dir:-1})}
 // score line
 k.rect(110,664,500,56,'#05070fcc',28);
 const pens=res.kicks?.length?` (${L.shootout.toLowerCase()} ${res.pens.R}–${res.pens.M})`:'';
 k.text(`${TEAMS.R.name} ${res.score.R} – ${res.score.M} ${TEAMS.M.name}${pens}`,360,693,26,'#fff','center','Barlow Condensed',800,480);
 // MVP
 if(res.mvp){const mk=back(clamp((age-700)/500));c.save();c.translate(360,780);c.scale(mk,mk);k.rect(-250,-46,500,92,'#05070fdd',24);k.stroke(-250,-46,500,92,P.gold,3,24);k.badge(res.mvp,-196,0,36,res.mvp.team,{ring:1});k.crown(-196,-44,34);
  k.text(L.mvp,-146,-18,16,P.gold,'left','Barlow Condensed',800,380,1.5);k.text(res.mvp.name,-146,14,28,'#fff','left','Be Vietnam Pro',800,380);c.restore()}
 // top fans per side
 for(const [t,x0] of [['R',20],['M',366]]){const TT=TEAMS[t];k.rect(x0,850,334,236,'#05070fcc',20);k.stroke(x0,850,334,236,TT.color,2,20);
  k.text(`${L.topFans} · ${TT.name}`,x0+167,876,18,TT.light,'center','Barlow Condensed',800,300,1.5);
  const list=res.top?.[t]||[];if(!list.length)k.text('—',x0+167,960,30,'#ffffff66','center');
  list.forEach((p,i)=>{const y=924+i*56;const a=clamp((age-900-i*180)/300);c.save();c.globalAlpha=a;k.text(String(i+1),x0+22,y,22,i===0?P.gold:'#fff','center','Lilita One',400);k.badge(p,x0+62,y,22,t,{ring:i+1});
   k.text(p.name,x0+94,y-9,17,'#fff','left','Be Vietnam Pro',800,180);k.text(`${p.goals?'⚽×'+p.goals+' · ':''}${p.power} ♥`,x0+94,y+13,14,'#ffffffaa','left','Barlow Condensed',800,180);c.restore()})}
 // session tally
 const tl=s.tally||{R:0,M:0,D:0};k.rect(20,1100,680,84,'#05070fcc',20);k.text(L.session,360,1122,16,'#ffffffaa','center','Barlow Condensed',800,600,2);
 k.text(`${TEAMS.R.name} ${tl.R} ${L.wins}`,200,1156,26,TEAMS.R.light,'center','Lilita One',400,260);k.text(`${tl.D} ${L.draws}`,360,1156,20,'#fff','center','Be Vietnam Pro',800,120);k.text(`${TEAMS.M.name} ${tl.M} ${L.wins}`,520,1156,26,TEAMS.M.light,'center','Lilita One',400,260);
 const left=Math.max(0,Math.ceil((s.deadline-k.now)/1000));k.text(`${L.nextMatch} ${left}s`,360,1210,18,'#ffffffcc','center','Be Vietnam Pro',800);
}
