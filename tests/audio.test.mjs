import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {cueForEvent,effectsFor,CueQueue} from '../dist/audio-rules.mjs';
import {PHASE_MS} from '../dist/engine.mjs';
import {VOICE,STR,LANGS} from '../dist/i18n.mjs';
const manifest=JSON.parse(fs.readFileSync(new URL('../dist/audio/manifest.json',import.meta.url)));
const exists=f=>fs.existsSync(new URL(`../dist/audio/${f}`,import.meta.url));
const EVENTS=[{type:'newround'},{type:'kickoff'},{type:'goal',team:'R'},{type:'goal',team:'M'},{type:'stoppage'},{type:'fulltime'},{type:'shootout'},{type:'result',winner:'R'},{type:'result',winner:'M'},{type:'result',winner:null},
 {type:'gift',tier:1},{type:'gift',tier:2},{type:'gift',tier:3},{type:'gift',tier:4},{type:'golden'},{type:'follow'},{type:'join',team:'R'},{type:'join',team:'M'}];

test('every spoken event maps to an existing clip in BOTH languages',()=>{
 for(const lang of LANGS)for(const e of EVENTS){const cue=cueForEvent(e,{lang});assert.ok(cue,e.type);assert.ok(cue.id.startsWith(lang+'-'),cue.id);assert.ok(manifest[cue.id],cue.id);assert.ok(manifest[cue.id].duration>0);assert.ok(exists(manifest[cue.id].file),manifest[cue.id].file)}});
test('voice table is complete and identical in keys for vi and en; manifest text matches',()=>{
 assert.deepEqual(Object.keys(VOICE.vi).sort(),Object.keys(VOICE.en).sort());for(const lang of LANGS)for(const [k,text] of Object.entries(VOICE[lang]))assert.equal(manifest[`${lang}-${k}`].text,text)});
test('every effect referenced by the rules is a valid PCM WAV',()=>{
 const ids=new Set(['music','crowd']);for(const e of [...EVENTS,{type:'play'},{type:'restart'},{type:'kick',R:true},{type:'kick'}])for(const id of effectsFor(e))ids.add(id);
 for(const id of ids){assert.ok(manifest[id],id);const b=fs.readFileSync(new URL(`../dist/audio/${manifest[id].file}`,import.meta.url));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WAVE');assert.ok(b.length>1000)}});
test('calls fit their phases (spoken audio ends before the next phase)',()=>{
 for(const lang of LANGS){const d=id=>manifest[`${lang}-${id}`].duration*1000;
  assert.ok(d('kickoff')<=PHASE_MS.kickoff+500,'kickoff '+lang);assert.ok(d('goal-R')<PHASE_MS.goal&&d('goal-M')<PHASE_MS.goal);assert.ok(d('fulltime')<PHASE_MS.fulltime);assert.ok(d('lobby')<PHASE_MS.lobby);
  assert.ok(d('win-R')<PHASE_MS.result&&d('draw')<PHASE_MS.result)}});
test('big calls outrank chatter; gift/social cooldowns stop endless queues',()=>{
 let now=1000;const q=new CueQueue(()=>now);q.push({id:'vi-join-R',priority:5,ttl:2000,group:'social'},1);q.push({id:'vi-goal-R',priority:110,ttl:3000,group:'call'},1);assert.equal(q.next(1).id,'vi-goal-R');
 assert.equal(q.push({id:'vi-gift1',priority:30,ttl:3000,group:'gift'},1),true);for(let i=0;i<50;i++)assert.equal(q.push({id:'vi-gift1',priority:30,ttl:3000,group:'gift'},1),false);now+=5000;assert.equal(q.push({id:'vi-gift1',priority:30,ttl:3000,group:'gift'},1),true);
 assert.equal(q.next(2),undefined,'previous round jobs are dropped')});
test('auto-assigned joins stay silent; UI strings exist in both languages',()=>{
 assert.equal(cueForEvent({type:'join',team:'R',auto:true},{lang:'vi'}),null);
 const keys=o=>Object.entries(o).flatMap(([k,v])=>v&&typeof v==='object'&&!Array.isArray(v)?keys(v).map(x=>k+'.'+x):[k]);assert.deepEqual(keys(STR.vi).sort(),keys(STR.en).sort());assert.equal(STR.vi.ticker.length,STR.en.ticker.length)});
test('late audio decode cannot restart speech after pause; mute stays silent',async()=>{
 const pf=globalThis.fetch,pw=globalThis.window,pl=globalThis.localStorage;globalThis.fetch=async()=>({ok:true,json:async()=>({})});globalThis.localStorage={getItem:()=>null,setItem(){},removeItem(){}};
 const {AudioDirector}=await import('../dist/audio.mjs');const d=new AudioDirector();
 try{await d.loading;let resolve,started=0;d.ctx={createBufferSource(){started++;throw Error('stale')}};d.master={gain:{value:.6}};d.enabled=true;d.round=1;d.state={round:1,paused:false};d.buffer=()=>new Promise(r=>resolve=r);
  await d.preview('vi-goal-R');d.pause();resolve({duration:1});await Promise.resolve();await Promise.resolve();assert.equal(started,0);d.disable();d.sync({round:1,paused:false,phase:'play'});assert.equal(d.master.gain.value,0)}
 finally{clearInterval(d.lease);globalThis.fetch=pf;globalThis.window=pw;globalThis.localStorage=pl}});
test('every clip file name is served by the static audio route in server.mjs',()=>{
 // Pull the literal route regex out of server.mjs (between "/^\/audio\/" and "$/") so a narrower pattern fails here, not on stage.
 const src=fs.readFileSync(new URL('../server.mjs',import.meta.url),'utf8');const head='/^\\/audio\\/';const a=src.indexOf(head);assert.ok(a>=0,'audio route found');
 const body=src.slice(a+head.length,src.indexOf('$/',a));const re=new RegExp('^'+body+'$');
 for(const v of Object.values(manifest))assert.ok(re.test(v.file),v.file);assert.ok(!re.test('../server.mjs'))});
