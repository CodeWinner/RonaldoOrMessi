import {AudioDirector} from './audio.mjs';
import {Derby,VERSION} from './engine.mjs';
import {Renderer} from './render.mjs';
import {TEAMS} from './teams.mjs';
import {STR,t as tr,fmt} from './i18n.mjs';
const $=id=>document.getElementById(id),renderer=new Renderer($('game'));
let state,local,remote=false,seq=0,uiSig='',toastTimer,liveConnected=false,lang='vi',appliedLang='';
const T=key=>tr(lang,key);
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),4500)}
const errText=m=>{const e=STR[lang].ui.errors[m];return e||m};
const audioDirector=new AudioDirector({onStatus:(code,text)=>{$('audioStatus').textContent=code==='voice'?'🎙 '+text:T('ui.'+code);syncSoundButton()},
 getSettings:()=>({volume:Number($('volume').value)/100,effects:Number($('effectsVolume').value)/100,music:Number($('musicVolume').value)/100,crowd:Number($('crowdVolume').value)/100,speech:$('speech').checked})});
function syncSoundButton(){$('sound').textContent=audioDirector.enabled?T('ui.mute'):T('ui.sound')}

// ---- language: every [data-i18n] text, placeholders and HTML rule lines
function applyLang(l){
 lang=l==='en'?'en':'vi';if(appliedLang===lang)return;appliedLang=lang;document.documentElement.lang=lang;
 for(const el of document.querySelectorAll('[data-i18n]'))el.textContent=T(el.dataset.i18n);
 for(const el of document.querySelectorAll('[data-i18n-ph]'))el.placeholder=T(el.dataset.i18nPh);
 for(const el of document.querySelectorAll('[data-i18n-html]'))el.innerHTML=T(el.dataset.i18nHtml); // static strings from i18n.mjs only, never viewer text
 $('langVi').classList.toggle('active',lang==='vi');$('langEn').classList.toggle('active',lang==='en');
 $('sayGo').textContent=lang==='en'?'go!':'vào!';$('audioStatus').textContent=audioDirector.enabled?T('ui.audioReady'):T('ui.audioOff');
 $('durationLabel').textContent=$('duration').value+' '+T('ui.seconds');syncSoundButton();if(state)update(state,true)}
function phaseName(s){const L=STR[lang];return {lobby:L.lobby,kickoff:L.kickoff,play:s.stoppage?L.stoppage:L.play,goal:L.goal,fulltime:L.fulltime,shootout:L.shootout,result:s.winner?L.victory:L.draw}[s.phase]||''}
function logLine(e,s){
 const Lg=STR[lang].log,name=id=>TEAMS[id]?.name||'';const score=x=>x?`${x.R}–${x.M}`:'';
 if(e.type==='join')return fmt(e.switched?Lg.switch:Lg.join,{n:e.name,t:name(e.team)});
 if(e.type==='goal')return fmt(Lg.goal,{t:name(e.team),s:score(e.score)});
 if(e.type==='gift')return fmt(Lg.gift,{n:e.name,c:e.coins,g:STR[lang]['gift'+e.tier]});
 if(e.type==='golden')return fmt(Lg.golden,{t:name(e.team)});
 if(e.type==='result')return e.winner?fmt(Lg.result,{t:name(e.winner),s:score(e.score)}):fmt(Lg.draw,{s:score(e.score)});
 if(e.type==='kickoff')return fmt(Lg.kickoff,{r:s.round});
 if(e.type==='shootout')return Lg.shootout;
 if(e.type==='follow')return fmt(Lg.follow,{n:e.name});
 return ''}
function events(s){for(const e of s.events){if(e.seq<=seq)continue;seq=e.seq;audioDirector.handle(e,s);const msg=logLine(e,s);if(msg){const d=document.createElement('div');d.textContent=msg;$('log').prepend(d);while($('log').children.length>8)$('log').lastChild.remove()}}}
function update(s,force=false){
 state=s;applyLang(s.lang);audioDirector.sync(s);liveConnected=!!s.live?.connected;if(!force)events(s);
 $('fansR').textContent=s.fans.R;$('fansM').textContent=s.fans.M;$('scoreLine').textContent=`${s.score.R}–${s.score.M}`;
 $('phaseLabel').textContent=$('phaseLabel2').textContent=phaseName(s);
 $('pause').textContent=s.paused?T('ui.resume'):T('ui.pause');$('next').disabled=!['lobby','play'].includes(s.phase)||s.paused;
 $('stageMode').textContent=s.mode==='live'?T('ui.live'):T('ui.demo');$('auto').checked=s.auto;$('auto').disabled=s.mode==='live';$('simulator').hidden=s.mode==='live';
 $('connection').textContent=remote?(liveConnected?T('ui.connected'):T('ui.serverReady')):T('ui.browserDemo');$('connectionDot').style.background=liveConnected?'#5ef0a0':'#f3c844';
 const st=s.live?.status?fmt(T('ui.st.'+s.live.status),{u:s.live.username}):'';const gs=s.live?.giftStatus?fmt(T('ui.st.'+s.live.giftStatus),{u:s.live.catalog}):'';$('liveInfo').textContent=[st,gs].filter(Boolean).join(' · ');
 if(document.activeElement!==$('duration')&&Number($('duration').value)!==s.duration){$('duration').value=s.duration;$('durationLabel').textContent=s.duration+' '+T('ui.seconds')}
 const people=[...s.roster.R,...s.roster.M];const sig=people.map(p=>p.id+p.name+p.team).join('|');
 if(sig!==uiSig){uiSig=sig;const old=$('person').value;$('person').replaceChildren(new Option(lang==='en'?'New viewer':'Người xem mới','demo-me'),...people.map(p=>new Option(`${p.name} · ${TEAMS[p.team].name}`,p.id)));if([...$('person').options].some(o=>o.value===old))$('person').value=old}
 $('connect').textContent=liveConnected?T('ui.disconnect'):T('ui.connect')}
async function command(action,data={}){
 try{if(remote){const r=await fetch('/api/action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data})});const j=await r.json();if(!r.ok)throw Error(j.error||'Action failed');update(j)}
  else{local.command(action,data);local.tick();update(local.snapshot());if(action==='lang')try{localStorage.setItem('goatderby-lang',data.lang)}catch{}}}
 catch(e){toast(errText(e.message))}}
async function boot(){
 try{const r=await fetch('/api/state',{signal:AbortSignal.timeout(1500)});if(r.ok&&r.headers.get('content-type')?.includes('application/json')){const s=await r.json();if(s.version?.startsWith('goatderby')){remote=true;seq=s.events.at(-1)?.seq||0;update(s);
  const stream=new EventSource('/events');stream.onmessage=e=>{try{update(JSON.parse(e.data))}catch{}};stream.onerror=()=>{$('connection').textContent=T('ui.reconnecting')};return}}}catch{}
 // Static/offline page: the same engine runs in the browser as a demo.
 let history={};try{history=JSON.parse(localStorage.getItem('goatderby-demo-v1')||'{}')}catch{}
 local=new Derby({history});try{const l=localStorage.getItem('goatderby-lang');if(l==='en'||l==='vi')local.lang=l}catch{}local.addDemoFans(8);update(local.snapshot());
 let lastPhase='';setInterval(()=>{local.tick();const s=local.snapshot();update(s);if(s.phase==='result'&&lastPhase!=='result')try{localStorage.setItem('goatderby-demo-v1',JSON.stringify(local.history))}catch{}lastPhase=s.phase},100)}
function animate(){renderer.draw(state);requestAnimationFrame(animate)}

// ---- controls
for(const b of document.querySelectorAll('[data-lang]'))b.onclick=()=>command('lang',{lang:b.dataset.lang});
$('pause').onclick=()=>{audioDirector.pause();command('pause')};$('next').onclick=()=>command('next');$('add').onclick=()=>command('demo');
$('auto').onchange=e=>command('auto',{enabled:e.target.checked});
$('duration').oninput=e=>$('durationLabel').textContent=e.target.value+' '+T('ui.seconds');$('duration').onchange=e=>command('speed',{duration:Number(e.target.value)});
function person(){const id=$('person').value;const p=[...(state?.roster.R||[]),...(state?.roster.M||[])].find(p=>p.id===id);if(p)return p;const n=Math.floor(Math.random()*1e6);return {id:'demo-me-'+n,name:(lang==='en'?'Viewer ':'Khán giả ')+n%1000}}
document.querySelectorAll('[data-coins]').forEach(b=>b.onclick=()=>command('event',{kind:'gift',user:person(),coins:Number(b.dataset.coins)}));
$('follow').onclick=()=>command('event',{kind:'follow',user:person()});$('like').onclick=()=>command('event',{kind:'like',user:person(),count:15});
const say=text=>command('event',{kind:'chat',user:person(),text});$('say7').onclick=()=>say('7');$('say10').onclick=()=>say('10');$('sayGo').onclick=()=>say(lang==='en'?'go':'vào');
$('send').onclick=()=>{say($('chat').value);$('chat').value=''};$('chat').onkeydown=e=>{if(e.key==='Enter')$('send').click()};
$('sound').onclick=async()=>{try{if(audioDirector.enabled){audioDirector.disable();$('audioStatus').textContent=T('ui.audioOff')}else await audioDirector.enable();syncSoundButton()}catch{toast(T('ui.audioFail'))}};
$('previewVoice').onclick=()=>audioDirector.preview(`${lang}-goal-R`).catch(()=>toast(T('ui.audioFail')));
for(const id of ['volume','effectsVolume','musicVolume','crowdVolume','speech']){let saved;try{saved=localStorage.getItem('goatderby-audio-'+id)}catch{}if(saved!==null&&saved!==undefined){if(id==='speech')$(id).checked=saved==='true';else $(id).value=saved}
 $(id).addEventListener('change',()=>{try{localStorage.setItem('goatderby-audio-'+id,id==='speech'?$(id).checked:$(id).value)}catch{}audioDirector.updateBeds()})}
function toggleBroadcast(){document.body.classList.toggle('broadcast');const url=new URL(location.href);if(document.body.classList.contains('broadcast'))url.searchParams.set('broadcast','1');else url.searchParams.delete('broadcast');history.replaceState(null,'',url)}
$('broadcast').onclick=$('exitBroadcast').onclick=toggleBroadcast;if(new URLSearchParams(location.search).get('broadcast')==='1')document.body.classList.add('broadcast');
$('fullscreen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>toast(T('ui.fsFail')));
$('liveTab').onclick=()=>{$('liveForm').hidden=false;$('liveTab').classList.add('active');$('demoTab').classList.remove('active');if(!remote)toast(T('ui.needServer'))};
$('demoTab').onclick=()=>{if(liveConnected){toast(T('ui.disconnectFirst'));return}$('liveForm').hidden=true;$('demoTab').classList.add('active');$('liveTab').classList.remove('active')};
$('connect').onclick=async()=>{if(!remote)return toast(T('ui.needServer'));const b=$('connect');b.disabled=true;b.textContent=T('ui.connecting');
 try{if(liveConnected){await command('disconnect')}else{const r=await fetch('/api/connect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:$('username').value})});const j=await r.json();if(!r.ok)throw Error(j.error);update(j);toast(T('ui.connectedToast'))}}
 catch(e){toast(errText(e.message))}finally{b.disabled=false;b.textContent=liveConnected?T('ui.disconnect'):T('ui.connect')}};
$('hall').onclick=()=>{const s=state;const el=$('hallList');el.replaceChildren();const tl=s?.tally||{R:0,M:0,D:0};
 $('tallyLine').textContent=`${STR[lang].session}: RONALDO ${tl.R} ${STR[lang].wins} · ${tl.D} ${STR[lang].draws} · MESSI ${tl.M} ${STR[lang].wins}`;
 const list=s?.hall||[];if(!list.length)el.textContent=T('ui.hallEmpty');
 list.forEach((f,i)=>{const row=document.createElement('div');row.className='hall-entry';const a=document.createElement('span');a.textContent=`${i+1}. ${f.name}`;const b=document.createElement('span');b.className=f.team;b.textContent=`${TEAMS[f.team]?.name||''} · ⚽${f.goals} · ${f.power}♥ · ${f.wins}/${f.matches}`;row.append(a,b);el.append(row)});
 $('hallDialog').showModal()};
$('closeHall').onclick=()=>$('hallDialog').close();$('resetTally').onclick=()=>{if(confirm(T('ui.confirmReset')))command('resetTally')};
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('broadcast')});
applyLang('vi');boot();animate();
console.info(VERSION);
