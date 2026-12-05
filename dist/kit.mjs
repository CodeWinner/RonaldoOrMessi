// Drawing kit: primitives, original chibi footballers, ball, goal, trophy, avatars.
import {TEAMS} from './teams.mjs';
export const P={ink:'#10162b',night:'#0b1020',panel:'#141c36',gold:'#ffd23f',white:'#ffffff',cream:'#fff7e2',grass:'#2f9b4a',grass2:'#2a8c43',line:'#e9fbe9',heart:'#ff4f7a',green:'#5ef0a0'};
const images=new Map();
export function avatarImage(url){if(!url)return null;if(!images.has(url)){const i=new Image();i.referrerPolicy='no-referrer';i.src=url;images.set(url,i)}const i=images.get(url);return i.complete&&i.naturalWidth?i:null}
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
export const ease=t=>{t=clamp(t);return 1-Math.pow(1-t,3)};
export const back=t=>{t=clamp(t);const c=1.70158;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
export function seeded(key){let h=2166136261;for(const ch of String(key))h=Math.imul(h^ch.charCodeAt(0),16777619);return ()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);h^=h>>>16;return (h>>>0)/4294967296}}

export class Kit{
 constructor(canvas){this.canvas=canvas;this.c=canvas.getContext('2d');this.time=0;this.reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches}
 rect(x,y,w,h,fill,r=0){const c=this.c;c.fillStyle=fill;c.beginPath();if(r)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.fill()}
 stroke(x,y,w,h,color,width=2,r=0){const c=this.c;c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.roundRect(x,y,w,h,r);c.stroke()}
 circle(x,y,r,fill){const c=this.c;c.beginPath();c.arc(x,y,Math.max(0,r),0,Math.PI*2);c.fillStyle=fill;c.fill()}
 ring(x,y,r,color,width=2){const c=this.c;c.beginPath();c.arc(x,y,Math.max(0,r),0,Math.PI*2);c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 line(x,y,xx,yy,color,width=2,cap='round'){const c=this.c;c.strokeStyle=color;c.lineWidth=width;c.lineCap=cap;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke()}
 poly(points,fill){const c=this.c;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill()}
 ellipse(x,y,rx,ry,fill,rot=0){const c=this.c;c.beginPath();c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,Math.PI*2);c.fillStyle=fill;c.fill()}
 lin(x,y,xx,yy,stops){const g=this.c.createLinearGradient(x,y,xx,yy);stops.forEach((s,i)=>g.addColorStop(Array.isArray(s)?s[0]:i/(stops.length-1),Array.isArray(s)?s[1]:s));return g}
 rad(x,y,r0,r1,stops){const g=this.c.createRadialGradient(x,y,r0,x,y,r1);stops.forEach((s,i)=>g.addColorStop(Array.isArray(s)?s[0]:i/(stops.length-1),Array.isArray(s)?s[1]:s));return g}
 font(size,family='Be Vietnam Pro',weight=700){return `${weight} ${size}px "${family}",sans-serif`}
 text(t,x,y,size=20,color=P.ink,align='left',family='Be Vietnam Pro',weight=700,max=0,spacing=0){
  const c=this.c;t=String(t);c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;let s=size;c.font=this.font(s,family,weight);
  if('letterSpacing'in c)c.letterSpacing=spacing+'px';
  if(max){while(c.measureText(t).width>max&&s>9){s--;c.font=this.font(s,family,weight)}}
  c.fillText(t,x,y);if('letterSpacing'in c)c.letterSpacing='0px';return s}
 // Truncate with an ellipsis so long viewer names never overlap neighbours.
 fit(t,max,size=12,family='Be Vietnam Pro',weight=700){const c=this.c;t=String(t);c.font=this.font(size,family,weight);if(c.measureText(t).width<=max)return t;while(t.length>1&&c.measureText(t+'…').width>max)t=t.slice(0,-1);return t+'…'}
 // Chunky outlined banner text.
 title(t,x,y,size,fill,outline=P.ink,align='center',width=0,family='Lilita One'){
  const c=this.c;c.save();c.textAlign=align;c.textBaseline='middle';let s=size;c.font=this.font(s,family,400);
  if(width){while(c.measureText(t).width>width&&s>12){s--;c.font=this.font(s,family,400)}}
  c.lineJoin='round';c.strokeStyle=outline;c.lineWidth=s*.2;c.strokeText(t,x,y+s*.07);c.strokeText(t,x,y);c.fillStyle=fill;c.fillText(t,x,y);c.restore();return s}
 pill(t,x,y,w,h,bg,fg,size=15,family='Be Vietnam Pro',weight=800){this.rect(x,y,w,h,bg,h/2);this.text(t,x+w/2,y+h/2+1,size,fg,'center',family,weight,w-16)}
 glow(x,y,r,color,alpha=.6){const c=this.c;c.save();c.globalAlpha=alpha;c.fillStyle=this.rad(x,y,0,r,[color,color+'00']);c.fillRect(x-r,y-r,r*2,r*2);c.restore()}
 star(x,y,r,fill,stroke){const pts=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;pts.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr])}this.poly(pts,fill);if(stroke){const c=this.c;c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke()}}
 heart(x,y,s,fill=P.heart){const c=this.c;c.save();c.translate(x,y);c.scale(s/20,s/20);c.beginPath();c.moveTo(0,6);c.bezierCurveTo(-14,-4,-8,-16,0,-8);c.bezierCurveTo(8,-16,14,-4,0,6);c.fillStyle=fill;c.fill();c.restore()}
 crown(x,y,w){const h=w*.5;this.poly([[x-w*.5,y+h*.45],[x-w*.56,y-h*.5],[x-w*.25,y-h*.05],[x,y-h*.7],[x+w*.25,y-h*.05],[x+w*.56,y-h*.5],[x+w*.5,y+h*.45]],'#ffcf2e');const c=this.c;c.strokeStyle='#b07a00';c.lineWidth=2;c.stroke();this.circle(x,y-h*.7,w*.07,'#ff5b7f');this.rect(x-w*.5,y+h*.2,w,h*.25,'#ffb300',2)}

 // Viewer avatar clipped in a circle; falls back to an initial on a colour hashed from the ID (never someone else's face).
 face(p,x,y,r){
  const c=this.c;const urls=[...new Set([p?.avatar,...(p?.avatarUrls||[])].filter(Boolean))];let img=null;for(const u of urls){const i=avatarImage(u);if(i){img=i;break}}
  c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();
  if(img){const side=Math.min(img.naturalWidth,img.naturalHeight);c.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,x-r,y-r,r*2,r*2)}
  else{const hue=[...String(p?.id||p?.name||'?')].reduce((a,ch)=>a+ch.charCodeAt(0)*7,0)%360;c.fillStyle=`hsl(${hue} 45% 45%)`;c.fillRect(x-r,y-r,r*2,r*2);this.text((p?.name||'?').trim().slice(0,1).toUpperCase()||'?',x,y+r*.05,r*1.05,'#fff','center')}
  c.restore()}
 badge(p,x,y,r,team,{ring=0}={}){const T=TEAMS[team]||TEAMS.R;this.circle(x,y+r*.12,r+3,'#0006');this.circle(x,y,r+3,ring===1?P.gold:ring===2?'#d9e1ee':ring===3?'#e0965a':'#fff');this.face(p,x,y,r);this.ring(x,y,r+1.5,T.color,2.5)}

 // Football. (x,y) centre, r radius, spin angle.
 ball(x,y,r,spin=0){
  const c=this.c;this.ellipse(x+r*.15,y+r*1.05,r*.95,r*.3,'#0004');
  c.save();c.translate(x,y);c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip();
  c.fillStyle=this.rad(-r*.35,-r*.4,r*.1,r*1.2,['#ffffff','#e8ecf2','#b9c2d0']);c.fillRect(-r,-r,r*2,r*2);
  c.rotate(spin);const pent=(px,py,s)=>{const pts=[];for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5;pts.push([px+Math.cos(a)*s,py+Math.sin(a)*s])}this.poly(pts,'#1b2033')};
  pent(0,0,r*.36);for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5;pent(Math.cos(a)*r*.95,Math.sin(a)*r*.95,r*.3);this.line(Math.cos(a)*r*.36,Math.sin(a)*r*.36,Math.cos(a)*r*.7,Math.sin(a)*r*.7,'#1b2033',r*.07)}
  c.restore();this.ring(x,y,r,'#2a3045',1.5)}

 // Side goal seen from the pitch. side -1 = left, 1 = right.
 goal(x,top,h,side,shake=0){
  const c=this.c,d=46*side;c.save();c.translate(shake?Math.sin(this.time/30)*shake:0,0);
  this.poly([[x,top],[x+d,top+18],[x+d,top+h+10],[x,top+h]],'#ffffff22');
  c.strokeStyle='#ffffff55';c.lineWidth=1;for(let i=0;i<=8;i++){const yy=top+i*h/8;c.beginPath();c.moveTo(x,yy);c.lineTo(x+d,yy+18-8*i/8+i*0);c.stroke()}
  for(let i=0;i<=4;i++){const xx=x+d*i/4;c.beginPath();c.moveTo(xx,top+18*i/4);c.lineTo(xx,top+h+10*i/4);c.stroke()}
  this.line(x,top,x,top+h,'#ffffff',7);this.line(x,top,x+d,top+18,'#f3f3f3',5);this.line(x+d,top+18,x+d,top+h+10,'#dcdcdc',4);c.restore()}

 trophy(x,y,s){
  const c=this.c;c.save();c.translate(x,y);c.scale(s,s);
  const gold=this.lin(-40,0,40,0,['#b8860b','#ffe680','#ffd23f','#c8920f']);
  c.lineWidth=9;c.strokeStyle='#d9a521';c.beginPath();c.arc(-44,-58,20,Math.PI*.5,Math.PI*1.5,false);c.stroke();c.beginPath();c.arc(44,-58,20,-Math.PI*.5,Math.PI*.5,false);c.stroke();
  c.beginPath();c.moveTo(-46,-92);c.lineTo(46,-92);c.quadraticCurveTo(44,-20,0,-8);c.quadraticCurveTo(-44,-20,-46,-92);c.fillStyle=gold;c.fill();
  this.rect(-8,-12,16,30,'#d9a521');this.rect(-30,16,60,14,gold,4);this.rect(-38,30,76,20,'#3a2a12',5);this.star(0,-56,14,'#fff6c8');
  c.restore()}

 confetti(seedKey,progress,area=[0,0,720,1280],count=90){
  const r=seeded(seedKey);const [x0,y0,w,h]=area;const cols=['#ffd23f','#ff4f7a','#5bb8f0','#5ef0a0','#ffffff','#e0263d'];
  for(let i=0;i<count;i++){const x=x0+r()*w,sp=.5+r(),rot=r()*6;const y=y0-40+((r()*h*.4)+progress*h*sp)%(h+80);this.c.save();this.c.translate(x+Math.sin(progress*8+i)*14,y);this.c.rotate(rot+progress*10*sp);this.rect(-5,-3,10,6,cols[i%cols.length]);this.c.restore()}}

 // Original chibi footballer. (x,y) = feet line centre; about 190 px tall at k=1.
 // pose: idle | push (leaning into the ball) | celebrate | sad ; dir: 1 faces right, -1 faces left.
 footballer(team,x,y,k=1,{pose='idle',dir=1,run=0}={}){
  const T=TEAMS[team],c=this.c,t=this.time;c.save();c.translate(x,y);c.scale(k*dir,k);
  const step=run&&!this.reduced?Math.sin(t/90):0;const bob=pose==='celebrate'&&!this.reduced?-Math.abs(Math.sin(t/160))*14:(this.reduced?0:Math.sin(t/500)*1.5)-Math.abs(step)*3;
  const lean=pose==='push'?.16:pose==='sad'?-.05:0;
  this.ellipse(0,2,46,10,'#0005');c.translate(0,bob);
  // legs
  const leg=(lx,a,front)=>{c.save();c.translate(lx,-62);c.rotate(a);this.rect(-9,0,18,34,T.skin,6);this.rect(-10,22,20,30,T.socks,5);if(T.socks==='#ffffff')this.rect(-10,24,20,4,T.color);this.rect(-12,46,30,13,'#14171f',6);this.rect(10,48,8,4,front?T.color:'#2b3040',2);c.restore()};
  const kickA=pose==='push'?-.55-step*.25:step*.5;leg(-12,-kickA*.4+(pose==='celebrate'?.15:0),false);leg(12,kickA,true);
  // shorts
  this.rect(-27,-74,54,26,T.shorts,8);this.rect(-2,-70,4,18,'#0003');
  c.save();c.translate(0,-74);c.rotate(lean);
  // torso + jersey
  const jw=60,jh=62;c.save();c.beginPath();c.roundRect(-jw/2,-jh,jw,jh+6,16);c.clip();c.fillStyle=T.color;c.fillRect(-jw/2,-jh,jw,jh+6);
  if(T.id==='M'){for(let i=-2;i<=2;i++)this.rect(i*16-4,-jh,9,jh+6,'#ffffff')}else{this.rect(-jw/2,-jh,jw,9,T.dark);this.rect(-jw/2+2,-6,jw-4,6,T.trim)}
  c.restore();
  this.poly([[-10,-jh+1],[0,-jh+12],[10,-jh+1]],T.id==='M'?T.dark:T.trim);
  c.save();c.scale(dir,1);this.text(String(T.number),0,-jh*.45,26,T.id==='M'?'#13315a':'#fff','center','Lilita One',400);c.restore();
  // arms
  const arm=(ax,a,up)=>{c.save();c.translate(ax,-jh+12);c.rotate(a);this.rect(-8,0,16,20,T.id==='M'?'#ffffff':T.color,6);if(T.id==='M')this.rect(-8,0,16,6,T.color,3);this.rect(-6.5,16,13,22,T.skin,6);this.circle(0,40,8,T.skin);c.restore()};
  let la=.25+step*.4,ra=-.25-step*.4;
  if(pose==='push'){la=-1.15;ra=-1.45}
  if(pose==='celebrate'){if(T.id==='R'){la=.9+Math.sin(t/180)*.05;ra=-.9}else{la=2.6;ra=-2.6}}
  if(pose==='sad'){la=.05;ra=-.05}
  arm(-jw/2+2,la);arm(jw/2-2,ra);
  // head
  c.translate(0,-jh-34);const hr=36;
  this.rect(-9,22,18,14,T.skin,4);
  this.circle(0,0,hr,T.skin);this.ellipse(-hr+3,4,6,9,T.skin);this.ellipse(hr-3,4,6,9,T.skin);
  if(T.hairStyle==='slick'){this.poly([[-hr-2,-4],[-hr+2,-hr*.7],[-hr*.4,-hr-10],[hr*.3,-hr-14],[hr+4,-hr*.6],[hr+2,-2],[hr*.6,-hr*.45],[-hr*.6,-hr*.5]],T.hair);this.ellipse(hr*.2,-hr-4,hr*.6,12,T.hair,-.15)}
  else{this.poly([[-hr-3,2],[-hr,-hr*.75],[-hr*.2,-hr-6],[hr*.7,-hr*.85],[hr+3,-hr*.2],[hr+2,4],[hr*.7,-hr*.4],[-hr*.2,-hr*.55],[-hr*.7,-hr*.2]],T.hair)}
  if(T.beard){c.beginPath();c.arc(0,4,hr*.95,.15*Math.PI,.85*Math.PI);c.lineTo(-hr*.5,hr*.25);c.quadraticCurveTo(0,hr*.55,hr*.5,hr*.25);c.closePath();c.fillStyle=T.hair;c.fill();this.ellipse(0,hr*.52,hr*.42,hr*.25,T.hair)}
  // face
  const blink=!this.reduced&&(Math.floor(t/120+(T.id==='M'?13:0))%38===0);
  const ey=-2;if(pose==='sad'){this.line(-15,ey,-7,ey+2,'#1b1b24',3);this.line(7,ey+2,15,ey,'#1b1b24',3)}
  else if(blink){this.line(-16,ey,-6,ey,'#1b1b24',3);this.line(6,ey,16,ey,'#1b1b24',3)}else{this.ellipse(-11,ey,4.5,6,'#1b1b24');this.ellipse(11,ey,4.5,6,'#1b1b24');this.circle(-10,ey-2,1.6,'#fff');this.circle(12,ey-2,1.6,'#fff')}
  this.line(-17,ey-12,-6,ey-14+(pose==='push'?3:0),T.hair,3.5);this.line(6,ey-14+(pose==='push'?3:0),17,ey-12,T.hair,3.5);
  this.ellipse(-20,10,6,3.5,'#ff8a8a55');this.ellipse(20,10,6,3.5,'#ff8a8a55');
  if(pose==='celebrate'){c.beginPath();c.arc(0,12,10,0,Math.PI);c.fillStyle='#7a1c26';c.fill()}
  else if(pose==='push'){this.rect(-7,13,14,5,'#fff',2);this.ring(0,15.5,0,'#000',0)}
  else if(pose==='sad'){c.beginPath();c.arc(0,20,7,Math.PI*1.1,Math.PI*1.9);c.strokeStyle='#5a2a2a';c.lineWidth=3;c.stroke()}
  else{c.beginPath();c.arc(0,10,8,.15*Math.PI,.85*Math.PI);c.strokeStyle='#7a2a2a';c.lineWidth=3;c.stroke()}
  c.restore();c.restore()}

 // Small generic goalkeeper (not one of the two stars).
 keeper(x,y,k,dir,dive=0){
  const c=this.c;c.save();c.translate(x,y);c.scale(k*dir,k);this.ellipse(0,2,22,5,'#0004');c.rotate(dive);
  this.rect(-8,-34,7,30,'#333a4a',3);this.rect(2,-34,7,30,'#333a4a',3);this.rect(-15,-70,30,40,'#f2c230',8);this.circle(0,-82,14,'#e7b48f');this.ellipse(0,-90,14,7,'#3a2a1a');
  this.line(-14,-62,-24,-80,'#f2c230',8);this.line(14,-62,24,-80,'#f2c230',8);this.circle(-25,-82,6,'#2b6fe0');this.circle(25,-82,6,'#2b6fe0');c.restore()}
}
