// One data table for both sides. Engine (keywords, sides), renderer (colours, kit) and
// tools/build-audio.py (spoken names) all read from here.
// Characters are original cartoon footballers; no photos, crests or sponsor marks are used.
export const TEAMS={
 R:{id:'R',name:'RONALDO',number:7,side:-1,
  keywords:['7','cr7','ronaldo','cristiano','siu','siuu','siuuu','suii'],
  color:'#e0263d',dark:'#8c0f22',light:'#ff8a96',trim:'#1f9e55',shorts:'#1f9e55',socks:'#e0263d',
  skin:'#e9b48c',hair:'#2a1a12',hairStyle:'slick',beard:false},
 M:{id:'M',name:'MESSI',number:10,side:1,
  keywords:['10','m10','messi','leo','lionel'],
  color:'#5bb8f0',dark:'#1d5f97',light:'#bfe5ff',trim:'#ffffff',shorts:'#1b2a4a',socks:'#ffffff',
  skin:'#f0c39c',hair:'#6b3f22',hairStyle:'side',beard:true}
};
export const TEAM_IDS=['R','M'];
export const other=t=>t==='R'?'M':'R';
// Cheer words count as an extra push for a fan who already has a side.
export const CHEER_WORDS=['go','sut','vao','goal','gol','goool','shoot','push','day','len','co len','tien len','fight'];
// Gift tiers by coins of ONE gift event (price x repeatCount of the final combo frame).
export const GIFT_TIERS=[
 {min:299,tier:4,impulse:22,golden:10000},
 {min:99,tier:3,impulse:26},
 {min:10,tier:2,impulse:14},
 {min:1,tier:1,impulse:6}
];
export const giftTier=coins=>GIFT_TIERS.find(g=>coins>=g.min)||null;
// Lowercase, strip Vietnamese diacritics and punctuation, so "Vào!!" == "vao".
export function normalizeText(text){
 return String(text||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d')
  .replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
}
// Returns 'R' | 'M' | null. A message naming both sides is ignored.
export function teamFromText(text){
 const n=normalizeText(text);if(!n)return null;const words=n.split(' ');const hit=new Set();
 for(const id of TEAM_IDS)for(const k of TEAMS[id].keywords)if(words.includes(k))hit.add(id);
 return hit.size===1?[...hit][0]:null;
}
export function isCheer(text){const n=normalizeText(text);return CHEER_WORDS.some(w=>n===w||n.startsWith(w+' ')||n.endsWith(' '+w)||n.includes(' '+w+' '))}
