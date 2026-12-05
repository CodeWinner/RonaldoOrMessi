import {test} from 'node:test';import assert from 'node:assert/strict';
import {Derby} from '../dist/engine.mjs';
import {profileImages,demoAvatar} from '../dist/profiles.mjs';
import {userFrom} from '../gifts.mjs';
test('connector profile keeps the string ID and high-resolution avatars first',()=>{
 const p=userFrom({user:{id:'90071992547409931',nickname:'Mây',avatarLarge:{url_list:['https://example.com/large.jpg']},avatarThumb:{urlList:['https://example.com/thumb.jpg']}}});
 assert.equal(p.id,'90071992547409931');assert.equal(p.avatar,'https://example.com/large.jpg');assert.equal(p.avatarUrls.length,2)});
test('each fan keeps their own avatar in roster, goal scorer and result top list',()=>{
 let t=1e6;const g=new Derby({now:()=>t});g.auto=false;
 g.event('chat',{id:'a',name:'A',avatar:'https://example.com/a.jpg'},{text:'7'});g.event('chat',{id:'b',name:'B',avatar:'https://example.com/b.jpg'},{text:'10'});
 const s=g.snapshot();assert.equal(s.roster.R[0].avatar,'https://example.com/a.jpg');assert.equal(s.roster.M[0].avatar,'https://example.com/b.jpg');
 g.event('chat',{id:'a',avatar:'https://example.com/new-a.jpg'},{text:'go'});assert.equal(g.snapshot().roster.R[0].avatar,'https://example.com/new-a.jpg');
 g.event('chat',{id:'b'},{text:'go'});assert.equal(g.users.get('b').avatar,'https://example.com/b.jpg','an event without avatar keeps the old one');
 g.phase='play';g.goal('R');const e=g.events.findLast(e=>e.type==='goal');assert.equal(e.scorer.avatar,'https://example.com/new-a.jpg');
 g.toResult();assert.equal(g.lastResult.top.R[0].avatar,'https://example.com/new-a.jpg')});
test('demo avatar identity is stable; unsafe avatar URLs are rejected; demo fans use local avatars',()=>{
 assert.equal(demoAvatar('same-id'),demoAvatar('same-id'));assert.deepEqual(profileImages({avatar:'javascript:alert(1)'}),[]);assert.deepEqual(profileImages({avatar:'http://external/image.png'}),[]);
 const g=new Derby();g.auto=false;g.command('demo');assert.equal(g.users.size,8);assert.ok([...g.users.values()].every(p=>/^\/avatars\/crew-[0-7]\.svg$/.test(p.avatar)));assert.equal(g.fans('R')+g.fans('M'),8)});
