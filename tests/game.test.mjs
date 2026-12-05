import {test} from 'node:test';import assert from 'node:assert/strict';
import {Derby,PHASE_MS,SHOOTOUT_KICKS,normHistory} from '../dist/engine.mjs';
import {teamFromText,normalizeText,giftTier} from '../dist/teams.mjs';
import {normalizeGift} from '../gifts.mjs';
const fixture=()=>{let t=1_000_000;const g=new Derby({now:()=>t,rng:()=>.5});g.auto=false;return {g,advance:(ms,step=100)=>{for(let i=0;i<ms;i+=step){t+=step;g.tick()}},set:v=>t=v,get t(){return t}}};
const toPlay=f=>{f.advance(PHASE_MS.lobby+100);f.advance(PHASE_MS.kickoff+100);assert.equal(f.g.phase,'play')};

test('keywords pick a side with or without diacritics; both sides or none is ignored',()=>{
 assert.equal(teamFromText('7'),'R');assert.equal(teamFromText('CR7 !!!'),'R');assert.equal(teamFromText('Siuuu'),'R');assert.equal(teamFromText('team Messi'),'M');assert.equal(teamFromText(' 10 '),'M');
 assert.equal(teamFromText('7 hay 10'),null);assert.equal(teamFromText('xin chào'),null);assert.equal(teamFromText('m ơi'),null);assert.equal(normalizeText('Vào!!! Đi'),'vao di')});

test('chat joins a team; one real switch per round; auto-assigned fans move freely once',()=>{
 const {g}=fixture();g.event('chat',{id:'a'},{text:'7'});assert.equal(g.users.get('a').team,'R');
 g.event('chat',{id:'a'},{text:'10'});assert.equal(g.users.get('a').team,'M');
 g.event('chat',{id:'a'},{text:'7'});assert.equal(g.users.get('a').team,'M','second switch in the same round is refused');
 g.event('like',{id:'b'},{count:5});const auto=g.users.get('b').team;assert.ok(auto);
 g.event('chat',{id:'b'},{text:auto==='R'?'10':'7'});assert.notEqual(g.users.get('b').team,auto);
 assert.equal(g.users.get('b').switchedRound,0,'leaving an auto team is not a switch');
 g.newRound();g.event('chat',{id:'a'},{text:'7'});assert.equal(g.users.get('a').team,'R','new round allows a switch again')});

test('comment without a side only hints (rate limited) and adds no power',()=>{
 const {g}=fixture();g.event('chat',{id:'a'},{text:'hello'});g.event('chat',{id:'b'},{text:'hi'});
 assert.equal(g.events.filter(e=>e.type==='hint').length,1);assert.equal(g.energy.R+g.energy.M,0);assert.equal(g.users.get('a').team,null)});

test('duplicate events do not count twice; likes read count and are capped per 5 s',()=>{
 const {g,advance}=fixture();g.event('chat',{id:'a'},{text:'7'});const base=g.users.get('a').power;
 g.event('like',{id:'a'},{count:30,key:'L1'});g.event('like',{id:'a'},{count:30,key:'L1'});assert.equal(g.users.get('a').power-base,30);
 g.event('like',{id:'a'},{count:500,key:'L2'});assert.equal(g.users.get('a').power-base,80);
 advance(5100);g.event('like',{id:'a'},{count:10,key:'L3'});assert.equal(g.users.get('a').power-base,90)});

test('comment cheer has a per-fan cooldown',()=>{
 const {g,advance}=fixture();g.event('chat',{id:'a'},{text:'7'});const p=g.users.get('a');const v=p.power;
 g.event('chat',{id:'a'},{text:'go'});assert.equal(p.power,v);advance(2100);g.event('chat',{id:'a'},{text:'go go'});assert.equal(p.power,v+8)});

test('gift tiers by coins of a single event; impulse never scores by itself and is capped',()=>{
 assert.equal(giftTier(1).tier,1);assert.equal(giftTier(9).tier,1);assert.equal(giftTier(10).tier,2);assert.equal(giftTier(99).tier,3);assert.equal(giftTier(299).tier,4);assert.equal(giftTier(0),null);
 const f=fixture();const {g}=f;g.event('chat',{id:'a'},{text:'7'});toPlay(f);
 for(let i=0;i<20;i++)g.event('gift',{id:'a'},{coins:99,key:'G'+i});
 assert.ok(g.ball.x<=92,'gift alone cannot cross the goal line');assert.ok(g.ball.x<=40+1,'impulse budget per 5 s');assert.equal(g.score.R,0);
 g.event('gift',{id:'a'},{coins:NaN,key:'bad'});g.event('gift',{id:'a'},{coins:99,key:'G0'});assert.equal(g.users.get('a').coins,20*99)});

test('299+ gift starts a golden window that doubles power, capped at 20 s ahead',()=>{
 const f=fixture();const {g}=f;g.event('chat',{id:'a'},{text:'10'});toPlay(f);
 g.event('gift',{id:'a'},{coins:299,key:'x1'});g.event('gift',{id:'a'},{coins:299,key:'x2'});g.event('gift',{id:'a'},{coins:299,key:'x3'});
 assert.ok(g.golden.M-f.t<=20000);assert.ok(g.golden.M-f.t>=19000);assert.equal(g.multiplier('M'),2);assert.equal(g.multiplier('R'),1)});

test('a gift before choosing a side places the fan on the smaller side',()=>{
 const {g}=fixture();g.event('chat',{id:'a'},{text:'7'});g.event('chat',{id:'b'},{text:'7'});g.event('gift',{id:'c'},{coins:5,key:'g'});assert.equal(g.users.get('c').team,'M')});

test('full match: lobby → kickoff → play → goal → restart → fulltime → result → next round',()=>{
 const f=fixture();const {g,advance}=f;g.duration=60;g.matchLeft=60000;g.event('chat',{id:'a',name:'An'},{text:'7'});
 assert.equal(g.phase,'lobby');advance(PHASE_MS.lobby+100);assert.equal(g.phase,'kickoff');advance(PHASE_MS.kickoff+100);assert.equal(g.phase,'play');
 for(let i=0;i<400&&g.phase==='play';i++){if(i%10===0)g.event('like',{id:'a'},{count:16,key:'l'+i});advance(100)}
 assert.equal(g.phase,'goal');assert.equal(g.score.R,1);const ev=g.events.findLast(e=>e.type==='goal');assert.equal(ev.scorer.name,'An');assert.equal(g.users.get('a').goals,1);
 const clock=g.matchLeft;advance(PHASE_MS.goal+100);assert.equal(g.phase,'play');assert.ok(Math.abs(g.ball.x)<3);assert.ok(clock-(g.matchEnd-f.t)>=0&&clock-(g.matchEnd-f.t)<1300,'clock frozen during goal');
 for(let i=0;i<2000&&['play','goal'].includes(g.phase);i++)advance(100);assert.equal(g.phase,'fulltime');advance(PHASE_MS.fulltime+100);
 assert.equal(g.phase,'result');assert.equal(g.winner,'R');assert.equal(g.history.tally.R,1);assert.equal(g.history.fans.a.goals>=1,true);
 advance(PHASE_MS.result+100);assert.equal(g.phase,'lobby');assert.equal(g.round,2);assert.deepEqual(g.score,{R:0,M:0});assert.equal(g.users.get('a').team,'R','team kept');assert.equal(g.users.get('a').power,0,'round power reset');assert.equal(g.history.tally.R,1,'tally kept')});

test('stoppage time triggers once in the last 30 s and multiplies power',()=>{
 const f=fixture();const {g,advance}=f;g.duration=60;g.matchLeft=60000;toPlay(f);advance(29000);assert.equal(g.stoppage,false);advance(1500);assert.equal(g.stoppage,true);
 assert.equal(g.events.filter(e=>e.type==='stoppage').length,1);assert.equal(g.multiplier('R'),1.5)});

test('draw goes to shootout; the side that pushes harder each window scores',()=>{
 const f=fixture();const {g,advance}=f;g.duration=60;g.matchLeft=60000;g.event('chat',{id:'a'},{text:'7'});g.event('chat',{id:'b'},{text:'10'});toPlay(f);
 g.matchEnd=f.t;advance(200);assert.equal(g.phase,'fulltime');advance(PHASE_MS.fulltime+100);assert.equal(g.phase,'shootout');
 advance(PHASE_MS.shootoutIntro+100);
 for(let k=0;k<SHOOTOUT_KICKS;k++){g.event('like',{id:'a'},{count:k<3?40:5,key:`sa${k}`});g.event('like',{id:'b'},{count:5,key:`sb${k}`});advance(PHASE_MS.kick)}
 advance(200);assert.equal(g.phase,'result');assert.equal(g.kicks.length,5);assert.equal(g.winner,'R');assert.equal(g.winBy,'shootout');assert.deepEqual(g.score,{R:0,M:0});assert.ok(g.pens.R>g.pens.M)});

test('empty room: a draw with no fans ends as a draw, not a crash',()=>{
 const f=fixture();const {g,advance}=f;g.duration=60;g.matchLeft=60000;toPlay(f);advance(61000);advance(PHASE_MS.fulltime+200);assert.equal(g.phase,'shootout');advance(PHASE_MS.shootoutIntro+SHOOTOUT_KICKS*PHASE_MS.kick+500);
 assert.equal(g.phase,'result');assert.equal(g.winner,null);assert.equal(g.history.tally.D,1)});

test('tie on goals and pens is broken by fan count',()=>{
 const f=fixture();const {g}=f;g.event('chat',{id:'a'},{text:'10'});g.event('chat',{id:'b'},{text:'10'});g.event('chat',{id:'c'},{text:'7'});g.toResult();assert.equal(g.winner,'M');assert.equal(g.winBy,'fans')});

test('pause shifts deadlines and match clock; no catch-up after resume',()=>{
 const f=fixture();const {g,advance}=f;toPlay(f);advance(5000);const end=g.matchEnd;g.pause();advance(60000);assert.equal(g.matchEnd,end);g.pause();assert.equal(g.matchEnd,end+60000);
 const before=g.matchEnd-f.t;advance(1000);assert.ok(Math.abs((g.matchEnd-f.t)-(before-1000))<5)});

test('LIVE forbids test events and demo fans; language is a shared command',()=>{
 const {g}=fixture();g.mode='live';assert.throws(()=>g.command('demo'));assert.throws(()=>g.command('event',{kind:'gift'}));
 g.command('lang',{lang:'en'});assert.equal(g.snapshot().lang,'en');assert.throws(()=>g.command('lang',{lang:'fr'}))});

test('demo bots run only in demo mode with auto on',()=>{
 let t=1e6;const g=new Derby({now:()=>t,rng:()=>.1});g.mode='live';for(let i=0;i<100;i++){t+=100;g.tick()}assert.equal(g.users.size,0);
 g.mode='demo';for(let i=0;i<100;i++){t+=100;g.tick()}assert.ok(g.users.size>0)});

test('memory limits: users ≤ 3000, dedup ≤ 20000, hall ≤ 5000; history is normalised',()=>{
 const {g}=fixture();for(let i=0;i<3100;i++)g.event('member',{id:'u'+i});assert.equal(g.users.size,3000);
 for(let i=0;i<20100;i++)g.dedup('k'+i);assert.equal(g.seen.size,20000);
 assert.deepEqual(normHistory({}).tally,{R:0,M:0,D:0});assert.equal(normHistory({fans:'bad'}).fans.constructor,Object)});

test('snapshot roster is limited and carries avatars; IDs stay strings',()=>{
 const {g}=fixture();for(let i=0;i<40;i++)g.event('chat',{id:String(90071992547409931n+BigInt(i)),name:'F'+i,avatar:'https://example.com/'+i+'.jpg'},{text:i%2?'10':'7'});
 const s=g.snapshot();assert.equal(s.roster.R.length,20);assert.equal(s.fans.R,20);assert.ok(s.roster.R.every(p=>typeof p.id==='string'&&p.avatar.startsWith('https://')))});

test('combo waits for the last frame; catalog fills a missing price',()=>{
 const e={user:{userId:'1'},gift:{id:5655,type:1,diamondCount:1},repeatCount:10,groupId:'x',msgId:'m'};assert.equal(normalizeGift(e),null);
 const n=normalizeGift({...e,repeatEnd:1});assert.equal(n.coins,10);assert.equal(n.key,'combo:1:5655:x');
 const cat=new Map([['12',{price:10,type:0}]]);assert.equal(normalizeGift({user:{id:'a'},giftId:12,msgId:'g',repeatCount:2},cat).coins,20);assert.equal(normalizeGift({user:{id:'a'},giftId:13,msgId:'g'},cat),null)});
