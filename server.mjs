// GOAT Derby LIVE server: loopback only, SSE snapshots, static whitelist, TikTok connector.
// The key comes only from the launcher (START-LIVE.ps1) through an environment variable; it is never logged or sent.
import http from 'node:http';
import {readFile,mkdir,writeFile,rename} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Derby,VERSION} from './dist/engine.mjs';
import {normalizeGift,userFrom,eventId} from './gifts.mjs';
const root=path.dirname(fileURLToPath(import.meta.url));const port=Number(process.env.PORT)||8810;const origin=`http://127.0.0.1:${port}`;
const DATA=path.join(root,'data'),FILE=path.join(DATA,'derby-live-v1.json');
let saved={};try{saved=JSON.parse(await readFile(FILE,'utf8'))}catch{}
let game=new Derby(),connection=null,connecting=false,generation=0,liveUser='';
// live.status / live.giftStatus are codes; the browser shows them in the selected language.
let live={connected:false,status:'demo',giftStatus:'',username:'',catalog:0};const clients=new Set(),catalog=new Map();let persistQueued=false;
const snapshot=()=>({...game.snapshot(),live,keyConfigured:Boolean(process.env.SIGN_API_KEY)});
function broadcast(){const payload='data: '+JSON.stringify(snapshot())+'\n\n';for(const c of clients)c.write(payload)}
async function persist(){if(persistQueued||game.mode!=='live')return;persistQueued=true;try{await mkdir(DATA,{recursive:true});await writeFile(FILE+'.tmp',JSON.stringify(game.history));await rename(FILE+'.tmp',FILE)}catch{live.status='save-fail'}finally{persistQueued=false}}
function safeError(err){const n=String(err?.name||'')+String(err?.constructor?.name||'');if(n.includes('MissingTokens'))return 'sign-tokens';if(n.includes('Offline'))return 'offline';if(n.includes('RateLimit'))return 'rate';return 'connect-fail'}
async function connect(username){
 username=String(username||'').trim().replace(/^@+/,'');if(!/^[\w.]{2,50}$/.test(username))throw Error('bad-username');if(connecting)throw Error('connecting');if(connection)throw Error('switch-room');
 if(!process.env.SIGN_API_KEY?.trim())throw Error('no-key');
 connecting=true;live.status='connecting';broadcast();let c;const gen=++generation;
 try{const {TikTokLiveConnection,WebcastEvent}=await import('tiktok-live-connector');
  c=new TikTokLiveConnection(username,{signApiKey:process.env.SIGN_API_KEY.trim(),processInitialData:false,enableExtendedGiftInfo:false});connection=c;
  const valid=()=>connection===c&&generation===gen;
  const on=(event,fn)=>c.on(event,e=>{if(!valid()||game.mode!=='live')return;try{fn(e)}catch{live.giftStatus='skipped'}});
  on(WebcastEvent.MEMBER,e=>{const u=userFrom(e);const id=eventId(e);game.event('member',u,{key:id?'member:'+id:(u.id?'member-user:'+username+':'+u.id:undefined)})});
  on(WebcastEvent.CHAT,e=>game.event('chat',userFrom(e),{text:e.comment,key:eventId(e)?'chat:'+eventId(e):undefined}));
  on(WebcastEvent.FOLLOW,e=>{const id=eventId(e);if(id)game.event('follow',userFrom(e),{key:'follow:'+id})});
  on(WebcastEvent.LIKE,e=>{const count=Number(e.count??e.likeCount);if(Number.isSafeInteger(count)&&count>0)game.event('like',userFrom(e),{count,key:eventId(e)?'like:'+eventId(e):undefined})});
  on(WebcastEvent.GIFT,e=>{const gift=normalizeGift(e,catalog);if(gift)game.event('gift',gift.user,gift);else live.giftStatus='gift-partial'});
  c.on('disconnected',()=>{if(!valid())return;live.connected=false;live.status='disconnected';if(!game.paused)game.pause();broadcast()});
  c.on('error',()=>{if(valid()){live.status='conn-error';broadcast()}});
  await c.connect();if(!valid())throw Error('Connection changed');
  if(game.mode!=='live'){const serial=game.serial,lang=game.lang,duration=game.duration;game=new Derby({history:saved});game.serial=serial;game.lang=lang;game.duration=duration;game.matchLeft=duration*1000;game.mode='live';game.auto=false}
  else if(game.paused)game.pause();
  liveUser=username;live={connected:true,status:'connected',giftStatus:'gift-loading',username,catalog:0};catalog.clear();
  Promise.resolve().then(()=>c.fetchAvailableGifts()).then(data=>{if(!valid())return;const gifts=Array.isArray(data)?data:data?.gifts??data?.data?.gifts;if(!Array.isArray(gifts))throw Error();
   for(const g of gifts){const price=Number(g.diamondCount??g.diamond_count);if(g.id&&Number.isSafeInteger(price)&&price>0)catalog.set(String(g.id),{price,type:g.type??g.giftType})}
   live.catalog=catalog.size;live.giftStatus='gift-ready';broadcast()}).catch(()=>{if(valid()){live.giftStatus='gift-none';broadcast()}});
 }catch(e){if(connection===c){connection=null;try{await c?.disconnect()}catch{}}live.connected=false;const code=e?.message&&/^[a-z-]+$/.test(e.message)&&e.message!=='connecting'?e.message:safeError(e);live.status=code;throw Error(code)}
 finally{connecting=false;broadcast()}}
function json(res,data,status=200){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
async function body(req){let s='';for await(const b of req){s+=b;if(s.length>16384)throw Error('too-large')}return JSON.parse(s||'{}')}
const js=f=>[f,'text/javascript'];
const files={'/':['index.html','text/html'],'/index.html':['index.html','text/html'],'/style.css':['style.css','text/css'],
 '/app.mjs':js('app.mjs'),'/engine.mjs':js('engine.mjs'),'/teams.mjs':js('teams.mjs'),'/i18n.mjs':js('i18n.mjs'),'/profiles.mjs':js('profiles.mjs'),
 '/kit.mjs':js('kit.mjs'),'/render.mjs':js('render.mjs'),'/scenes.mjs':js('scenes.mjs'),'/audio.mjs':js('audio.mjs'),'/audio-rules.mjs':js('audio-rules.mjs')};
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,origin);if(req.headers.host!==`127.0.0.1:${port}`&&req.headers.host!==`localhost:${port}`)return json(res,{error:'Invalid host'},403);
 if(req.method==='GET'&&url.pathname==='/api/state')return json(res,snapshot());
 if(req.method==='GET'&&url.pathname==='/events'){res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache',Connection:'keep-alive'});res.write('data: '+JSON.stringify(snapshot())+'\n\n');clients.add(res);req.on('close',()=>clients.delete(res));return}
 if(req.method==='POST'){
  if(req.headers.origin!==origin&&req.headers.origin!==`http://localhost:${port}`)return json(res,{error:'Invalid origin'},403);const b=await body(req);
  if(url.pathname==='/api/connect'){
   // After a dropped LIVE, only the same room may resume the paused match.
   if(game.mode==='live'&&game.paused&&liveUser&&String(b.username||'').trim().replace(/^@+/,'').toLowerCase()!==liveUser.toLowerCase())throw Error('switch-room');
   await connect(b.username)}
  else if(url.pathname==='/api/action'){
   if(b.action==='disconnect'){++generation;const c=connection;connection=null;try{await c?.disconnect()}catch{}live.connected=false;live.status='manual-off';if(!game.paused)game.pause();await persist()}
   else{if(game.mode==='live'&&!live.connected&&!['lang','speed','resetTally'].includes(b.action))throw Error('reconnect-first');game.command(b.action,b);if(b.action==='resetTally')persist()}}
  else return json(res,{error:'Unknown route'},404);
  broadcast();return json(res,snapshot())}
 if(req.method==='GET'&&/^\/audio\/[A-Za-z0-9-]+\.(wav|mp3|json)$/.test(url.pathname)){const mime=url.pathname.endsWith('.wav')?'audio/wav':url.pathname.endsWith('.mp3')?'audio/mpeg':'application/json';const data=await readFile(path.join(root,'dist',url.pathname));res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-cache'});res.end(data);return}
 if(req.method==='GET'&&/^\/avatars\/crew-[0-7]\.svg$/.test(url.pathname)){const data=await readFile(path.join(root,'dist',url.pathname));res.writeHead(200,{'Content-Type':'image/svg+xml','Cache-Control':'public, max-age=86400'});res.end(data);return}
 if(req.method==='GET'&&files[url.pathname]){const [f,m]=files[url.pathname];const data=await readFile(path.join(root,'dist',f));res.writeHead(200,{'Content-Type':m+'; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});res.end(data);return}
 json(res,{error:'Not found'},404)
}catch(e){if(e?.code==='ENOENT')return json(res,{error:'Not found'},404);json(res,{error:e.message||'Action failed'},400)}});
let lastPhase='';const timer=setInterval(()=>{try{game.tick();if(game.phase==='result'&&lastPhase!=='result')persist();lastPhase=game.phase;broadcast()}catch{if(!game.paused)game.pause();live.status='loop-error';broadcast()}},100);
server.listen(port,'127.0.0.1',()=>console.log(`GOAT Derby LIVE ${VERSION}\nLocal: ${origin}\nBroadcast (OBS 720x1280): ${origin}/?broadcast=1\nKey configured: ${Boolean(process.env.SIGN_API_KEY)}`));
server.on('error',e=>{console.error(e.code==='EADDRINUSE'?`Port ${port} is in use. Close the previous GOAT Derby window before restarting.`:'Could not start the server');clearInterval(timer);process.exitCode=1});
process.on('SIGINT',async()=>{await persist();try{await connection?.disconnect()}catch{}server.close();clearInterval(timer);process.exit()});
