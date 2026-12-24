{
const $=i=>document.getElementById(i),T=40,cv=$('c'),g=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,TAU=Math.PI*2;
const rng=s=>()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0)>>>0)/4294967296;
/* ---------- saves: this browser at once, and the player's own account when available ---------- */
const KEY='gourdair.saves';
let slots=[null,null,null],cur=-1,cloud=null,saveNote='';
const local={read(){try{return JSON.parse(localStorage.getItem(KEY))||[]}catch{return[]}},write(){try{localStorage.setItem(KEY,JSON.stringify(slots));return true}catch{return false}}};
const good=s=>s&&typeof s.t==='number'&&(s.gone||typeof s.open==='number');
local.read().slice(0,3).forEach((s,i)=>{if(good(s))slots[i]=s});
const fresh=()=>({t:Date.now(),open:0,shells:0,best:{},up:{wing:0,lung:0,shell:0}});
const live=i=>slots[i]&&!slots[i].gone?slots[i]:null;
let chain=Promise.resolve();
const early=new Set(); // slots started before the account copy had loaded: combine them, never overwrite
function merge(a,b){a.open=Math.max(a.open,b.open);a.shells=Math.max(a.shells,b.shells);for(const k in a.up)a.up[k]=Math.max(a.up[k],b.up?.[k]||0);
  for(const k in b.best||{}){const x=a.best[k],y=b.best[k];a.best[k]=x?{st:Math.max(x.st,y.st),e:Math.max(x.e,y.e)}:y}a.t=Math.max(Date.now(),a.t,b.t)+1}
function save(i=cur){
  slots[i].t=Math.max(Date.now(),slots[i].t+1);const ok=local.write(),n=i+1;
  note(ok?`Saved in slot ${n} on this device.`:cloud?`Saving slot ${n}…`:'This browser is blocking saves, so keep the page open.');
  if(cloud){const copy=JSON.parse(JSON.stringify(slots[i]));
    chain=chain.then(()=>cloud(i).set(copy)).then(()=>note(`Saved in slot ${n}, on this device and in your account.`)).catch(()=>{if(!ok)note('That save did not go through. Keep the page open and try the next level.')})}
}
function note(t){saveNote=t;const e=$('saved');if(e)e.textContent=t}
(async()=>{try{
  const db=await window.claude?.use('db'),user=await window.claude?.use('user');if(!db||!user)return;
  const id=await user.id();if(!id)return;
  const ref=i=>db.doc(`data/users/${id}/slot${i+1}`),push=[];
  for(let i=0;i<3;i++){const s=await ref(i).get(),d=s.exists?JSON.parse(JSON.stringify(s.data())):null;
    if(good(d)&&!d.gone&&live(i)&&(i===cur||early.has(i))){merge(slots[i],d);push.push(i)}
    else if(good(d)&&(!slots[i]||d.t>slots[i].t)&&i!==cur)slots[i]=d;
    else if(slots[i]&&(!good(d)||slots[i].t>d.t)&&!s.metadata?.fromCache)push.push(i)}
  cloud=ref;local.write();if(!$('title').hidden)drawSlots();
  for(const i of push)chain=chain.then(()=>ref(i).set(JSON.parse(JSON.stringify(slots[i])))).catch(()=>{});
}catch{}})();
/* ---------- sound ---------- */
let ac,master,mute=false;try{mute=localStorage.getItem('gourdair.mute')==='1'}catch{}
function wakeAudio(){if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();master=ac.createGain();master.gain.value=mute?0:.5;master.connect(ac.destination);nextBeat=ac.currentTime+.1}if(ac.state!=='running')ac.resume().catch(()=>{})}
function tone(f,d,type='sine',v=.2,to=f,at=0){if(!ac)return;const t=(at||ac.currentTime),o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a);a.connect(master);o.start(t);o.stop(t+d)}
const sfx={flap:()=>tone(150,.09,'triangle',.1,90),horn:()=>{tone(196,.5,'sawtooth',.12,233);tone(294,.5,'triangle',.14,349)},pay:()=>[660,880,1175].forEach((f,i)=>ac&&tone(f,.18,'triangle',.16,f,ac.currentTime+i*.07)),hop:()=>tone(330,.12,'triangle',.15,520),hurt:()=>{tone(170,.3,'square',.13,60)},eat:()=>tone(420,.14,'sine',.2,760),win:()=>[392,494,587,784,988].forEach((f,i)=>ac&&tone(f,.35,'triangle',.18,f,ac.currentTime+i*.12)),crack:()=>tone(900,.12,'square',.05,200)};
let nextBeat=0,beat=0;const SC=[0,3,5,7,10];
function music(){if(!ac||ac.state!=='running')return;if(nextBeat<ac.currentTime)nextBeat=ac.currentTime+.05;
  while(nextBeat<ac.currentTime+.15){const a=G?G.L.area:0,r=rng(a*77+(beat>>5)%4*13+beat%32+5),root=[196,174.6,146.8,164.8][a];r();
    if(mode==='play'&&!paused){if(r()<(beat%4?.32:.75))tone(root*2**((SC[r()*5|0]+(r()<.3?12:0))/12),.28,'sine',.1,undefined,nextBeat);
    if(beat%8===0)tone(root/2*(beat%32>=24?.75:1),.5,'triangle',.16,undefined,nextBeat);if(beat%8===4)tone(90,.1,'sine',.18,50,nextBeat)}
    beat++;nextBeat+=.17}}
setInterval(music,60);
/* ---------- world ---------- */
let G=null,mode='title',paused=false,time=0;
const keys={},touch={l:0,r:0,flap:0,horn:0};
const HW=24,HH=22;
function load(n,up){
  const L=LEVELS[n],m=L.map,W=m[0].length,H=m.length,o={n,L,W,H,up,doors:{},fruit:[],teeth:[],vents:[],beasts:[],ppl:[],bits:[],t:0,q:L.fares.slice(),done:0,tips:0,earned:0,hearts:3+up.shell,max:3+up.shell,lost:0,e:100,horn:0,rider:null,shake:0,seed:1};
  o.solid=(c,r)=>c<0||c>=W||r>=H||r>=0&&m[r][c]==='#';
  o.ledge=(c,r)=>{let a=c,b=c;while(a>0&&o.solid(a-1,r+1)&&!o.solid(a-1,r))a--;while(b<W-1&&o.solid(b+1,r+1)&&!o.solid(b+1,r))b++;return{x0:a*T,x1:(b+1)*T,y:(r+1)*T}};
  m.forEach((row,r)=>[...row].forEach((k,c)=>{const x=(c+.5)*T,y=(r+1)*T;
    if(k==='S')o.c={x,y:y-HH,vx:0,vy:0,ground:1,face:1,fl:0,inv:0,ph:0,air:0};
    else if(/[A-E]/.test(k))o.doors[k]={k,x,...o.ledge(c,r)};
    else if(k==='o')o.fruit.push({x,y:y-T/2,off:0});
    else if(k==='v')o.teeth.push({x,y0:r*T,y:r*T,s:0,t:0,v:0});
    else if(k==='^')o.vents.push({x,y,h:(L.vent?.[1]||4)*T,per:L.vent?.[0]||4.5,ph:c*.7});
    else if(k==='t')o.beasts.push({k:'t',x,y:y-16,d:1,stun:0,...{l:o.ledge(c,r)}})}));
  (L.moths||[]).forEach(a=>o.beasts.push({k:'m',a,x:a[0]*T,y:a[1]*T,ph:0,stun:0,d:1}));
  o.cam={x:o.c.x,y:o.c.y};o.water=wy(o);return o}
const wy=o=>{const w=o.L.water;return w?T*(w[0]+(w[1]-w[0])*(.5-.5*Math.cos(o.t/w[2]*TAU))):1e9};
const ledgeAt=(o,c)=>c.ground&&Object.values(o.doors).find(d=>Math.abs(c.y+HH-d.y)<3&&c.x>d.x0-12&&c.x<d.x1+12);
function puff(o,x,y,col,n=6,v=90){for(let i=0;i<n;i++)o.bits.push({x,y,vx:(Math.random()-.5)*v*2,vy:-Math.random()*v,t:.7,col})}
function hurt(o){const c=o.c;if(c.inv>0)return;c.inv=2;o.hearts--;o.lost++;o.shake=.35;sfx.hurt();puff(o,c.x,c.y,'#f59a23',10,140);if(o.hearts<=0)o.over='crash'}
function step(o,I,dt){
  const c=o.c,L=o.L;o.t+=dt;o.water=wy(o);c.inv=Math.max(0,c.inv-dt);o.horn=Math.max(0,o.horn-dt);o.shake=Math.max(0,o.shake-dt);
  const lung=1-.2*o.up.lung,heavy=o.rider?.heavy,wet=c.y+HH>o.water+6;
  let ax=0,ay=300;const flap=I.flap&&o.e>0;
  if(flap){ay-=(620+60*o.up.wing)*(heavy?.88:1)*(wet?.8:1);o.e-=8.5*lung*dt;c.ph+=dt*17;if((c.fl+=dt)>.19){c.fl=0;sfx.flap()}}else{c.ph+=dt*(c.ground?0:5)}
  if(!flap&&I.flap)ay-=170;
  const lr=(I.r?1:0)-(I.l?1:0);if(lr)c.face=lr;
  if(c.ground&&!flap)c.vx+=(lr*70-c.vx)*Math.min(1,dt*12);else ax+=lr*430;
  if(!c.ground)for(const w of L.wind||[])if(c.x>w[0]*T&&c.x<(w[0]+w[2])*T&&c.y>w[1]*T&&c.y<(w[1]+w[3])*T){ax+=w[4];ay+=w[5]}
  if(wet){const d=clamp((c.y+HH-o.water)/30,0,1.6);ay-=430*d;c.vy*=1-2.2*dt;c.vx*=1-1.6*dt;o.e-=6*lung*dt;if(o.e<=0)hurt(o)}
  c.vx+=ax*dt;c.vy+=ay*dt;c.vx*=1-1.5*dt;c.vy*=1-.9*dt;c.vx=clamp(c.vx,-230,230);c.vy=clamp(c.vy,-215,250);
  // move one axis at a time against the rock
  const hit=(x,y)=>{for(let r=Math.floor((y-HH)/T);r<=Math.floor((y+HH-.01)/T);r++)for(let q=Math.floor((x-HW)/T);q<=Math.floor((x+HW-.01)/T);q++)if(o.solid(q,r))return[q,r]};
  let h,nx=c.x+c.vx*dt;if(h=hit(nx,c.y)){if(Math.abs(c.vx)>185)hurt(o);nx=c.vx>0?h[0]*T-HW-.02:(h[0]+1)*T+HW+.02;c.vx*=-.3}c.x=nx;
  let ny=c.y+c.vy*dt;const was=c.ground;c.ground=0;
  if(h=hit(c.x,ny)){if(c.vy>0){ny=h[1]*T-HH;if(c.vy>165)hurt(o);else if(!was&&c.vy>40)puff(o,c.x,ny+HH,'#fff6',4,50);c.vy=0;c.ground=was+dt}else{if(c.vy<-195)hurt(o);ny=(h[1]+1)*T+HH+.02;c.vy=30}}
  if(ny<HH+4){ny=HH+4;c.vy=Math.max(0,c.vy)}c.y=ny;
  if(c.ground&&!flap&&!wet)o.e+=16*(1+.25*o.up.lung)*dt;o.e=clamp(o.e,0,100);
  if(I.horn&&!o.horn&&o.e>4){o.horn=1.1;o.e-=4;o.ring=.5;sfx.horn();for(const b of o.beasts)if(Math.hypot(b.x-c.x,b.y-c.y)<190)b.stun=5}
  o.ring=Math.max(0,(o.ring||0)-dt);
  for(const f of o.fruit)if(f.off>0)f.off-=dt;else if(Math.hypot(f.x-c.x,f.y-c.y)<38&&o.e<97){f.off=14;o.e=Math.min(100,o.e+45);sfx.eat();puff(o,f.x,f.y,'#ff4a6b')}
  for(const b of o.beasts){b.stun=Math.max(0,b.stun-dt);
    if(!b.stun){if(b.k==='m'){b.ph+=dt/b.a[4]*Math.PI;const k=.5-.5*Math.cos(b.ph),x=T*(b.a[0]+(b.a[2]-b.a[0])*k);b.d=Math.sin(b.ph)*(b.a[2]-b.a[0])>0?1:-1;b.x=x;b.y=T*(b.a[1]+(b.a[3]-b.a[1])*k)+Math.sin(o.t*2.3)*14}
      else{b.x+=b.d*48*dt;if(b.x<b.l.x0+20)b.d=1;if(b.x>b.l.x1-20)b.d=-1}
      if(Math.abs(b.x-c.x)<HW+13&&Math.abs(b.y-c.y)<HH+11&&!c.inv){hurt(o);c.vy=-170;c.vx=c.x<b.x?-120:120}}}
  for(const s of o.teeth){s.t-=dt;
    if(s.s===0&&s.t<=0&&Math.abs(s.x-c.x)<46&&c.y>s.y0&&c.y<s.y0+420){s.s=1;s.t=.75;sfx.crack()}
    else if(s.s===1&&s.t<=0){s.s=2;s.v=0}
    else if(s.s===2){s.v+=620*dt;s.y+=s.v*dt;if(Math.abs(s.x-c.x)<HW+7&&Math.abs(s.y+22-c.y)<HH+20){hurt(o);s.v=1e9}
      if(s.v>1e8||o.solid(Math.floor(s.x/T),Math.floor((s.y+44)/T))||s.y+30>o.water){puff(o,s.x,Math.min(s.y+36,o.H*T),'#cfe',8,120);s.s=0;s.y=s.y0;s.t=7}}}
  for(const v of o.vents){const p=(o.t+v.ph)%v.per;v.on=p>v.per-1.5?Math.min(1,(p-v.per+1.5)*5,(v.per-p)*4):0;v.warn=!v.on&&p>v.per-2.6;
    if(v.on>.5&&Math.abs(c.x-v.x)<HW+8&&c.y>v.y-v.h*v.on&&c.y<v.y){c.vy-=700*dt;hurt(o)}}
  // passengers
  const at=ledgeAt(o,c);
  if(o.ppl.filter(p=>p.s==='wait'||p.s==='in').length<L.wait&&o.q.length&&!(o.gap>0)){
    let i=o.q.findIndex(f=>!o.ppl.some(p=>p.s==='wait'&&p.from===f[0]));if(i>=0){const f=o.q.splice(i,1)[0],d=o.doors[f[0]];o.ppl.push({from:f[0],to:f[1],heavy:f[2]==='H',x:d.x,y:d.y,s:'wait',pat:1,look:o.seed++,t:0});o.gap=1.2;sfx.hop()}}
  o.gap=(o.gap||0)-dt;
  for(const p of o.ppl){p.t+=dt;p.walk=0;
    if(p.s==='wait'||p.s==='in')p.pat=Math.max(0,p.pat-dt/60);
    if(p.s==='wait'){const d=o.doors[p.from],go=at===d&&!o.rider&&c.ground>.2;const tx=go?c.x:d.x;if(Math.abs(tx-p.x)>3){p.walk=Math.sign(tx-p.x);p.x+=p.walk*95*dt}
      if(go&&Math.abs(c.x-p.x)<HW){p.s='in';o.rider=p;sfx.hop();say(`${SIGN[p.to]} please!`,1.8)}}
    else if(p.s==='in'){if(at===o.doors[p.to]&&c.ground>.2){p.s='home';p.x=c.x;p.y=at.y;o.rider=null;o.done++;const tip=Math.round(p.pat*10);o.tips+=tip;o.earned+=10+tip;p.pay=10+tip;p.pt=1.6;sfx.pay();puff(o,c.x,c.y-20,'#ffe08a',8,110)}}
    else{const d=o.doors[p.to];p.pt-=dt;if(Math.abs(d.x-p.x)>4){p.walk=Math.sign(d.x-p.x);p.x+=p.walk*95*dt}else p.gone=(p.gone||0)+dt}}
  o.ppl=o.ppl.filter(p=>!(p.gone>1.2));
  for(const b of o.bits){b.t-=dt;b.vy+=260*dt;b.x+=b.vx*dt;b.y+=b.vy*dt}o.bits=o.bits.filter(b=>b.t>0);
  if(o.done===L.fares.length&&!o.over){o.wt=(o.wt||0)+dt;if(o.wt>1)o.over='win'}
}
const SIGN={A:'Sun ledge',B:'Moon ledge',C:'Fish ledge',D:'Leaf ledge',E:'Shell ledge'},SC2={A:'#ffb81f',B:'#7a5cff',C:'#1fb6d6',D:'#4faa2a',E:'#ff5d8f'};
// Everything is drawn at 16 pixels per map cell on a tiny canvas, then blown up without smoothing.
/* ---------- drawing ---------- */
const S=.4,PX=16,PAD=8,BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16),bay=(x,y)=>BAY[(x&3)+(y&3)*4];
let cw=0,ch=0,dpr=1,lw=0,lh=0,kk=1,rockCv,skyCv,hillCv=[],bgKey='',darkCv;
const R=v=>Math.round(v),hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c};
function resize(){const r=$('stage').getBoundingClientRect();cw=r.width;ch=r.height;dpr=devicePixelRatio||1;const W=cw*dpr,H=ch*dpr;
  kk=G?Math.max(1,R(Math.max(Math.min(W/(G.W*PX),H/(G.H*PX+24)),Math.min(W/236,H/216)))):Math.max(1,R(Math.min(W/118,H/150)));
  lw=Math.ceil(W/kk);lh=Math.ceil(H/kk);cv.width=lw;cv.height=lh;cv.style.width=lw*kk/dpr+'px';cv.style.height=lh*kk/dpr+'px';bgKey=''}
/* sprites from letters; o = automatic dark outline */
const INK='#180c1c';
function sprite(rows,pal,outline=true){const h=rows.length,w=Math.max(...rows.map(r=>r.length)),c=mk(w+2,h+2),q=c.getContext('2d'),on=(x,y)=>rows[y]?.[x]&&rows[y][x]!=='.';
  for(let y=-1;y<=h;y++)for(let x=-1;x<=w;x++){let col=on(x,y)?pal[rows[y][x]]:outline&&(on(x-1,y)||on(x+1,y)||on(x,y-1)||on(x,y+1))?INK:0;if(col){q.fillStyle=col;q.fillRect(x+1,y+1,1,1)}}return c}
/* letter grids can also be painted with shapes */
function grid(w,h,paint){const a=Array.from({length:h},()=>Array(w).fill('.')),set=(x,y,k)=>{if(x>=0&&y>=0&&x<w&&y<h)a[y][x]=k};
  paint({set,ell(cx,cy,rx,ry,k){for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)set(x,y,k)},
    poly(p,k){for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=0;for(let a=0,b=p.length-1;a<p.length;b=a++)if(p[a][1]>y!==p[b][1]>y&&x<(p[b][0]-p[a][0])*(y-p[a][1])/(p[b][1]-p[a][1])+p[a][0])i=!i;if(i)set(x,y,k)}},
    line(x0,y0,x1,y1,k){const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);for(let i=0;i<=n;i++)set(R(x0+(x1-x0)*i/n),R(y0+(y1-y0)*i/n),k)}});return a.map(r=>r.join(''))}
const blit=(c,x,y,flip)=>{x=R(x);y=R(y);if(flip){g.save();g.translate(x,y);g.scale(-1,1);g.drawImage(c,-(c.width>>1),-(c.height>>1));g.restore()}else g.drawImage(c,x-(c.width>>1),y-(c.height>>1))};
const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(R(x),R(y),w,h)};
const ICON={A:['....s....','.s.....s.','...sss...','..sssss..','s.sssss.s','..sssss..','...sss...','.s.....s.','....s....'],
B:['...sss...','..sss....','.sss.....','.sss.....','.sss.....','.ssss...s','..sssssss','...sssss.','.........'],
C:['.........','..sss...s','.sssss.ss','sksssssss','sssssssss','.sssss.ss','..sss...s','.........','.........'],
D:['.....ssss','...ssssss','..sssss.s','.sssss.ss','.ssss.sss','.sss.sss.','..s.sss..','.s.......','s........'],
E:['..s.s.s..','.ss.s.ss.','sss.s.sss','sss.s.sss','.ss.s.ss.','.sss.sss.','..sssss..','...sss...','....s....']};
const signs={};for(const k in ICON)signs[k]=sprite(grid(15,15,p=>{p.ell(7,7,7.2,7.2,'w');ICON[k].forEach((r,y)=>[...r].forEach((c,x)=>c!=='.'&&p.set(x+3,y+3,c)))}),{w:'#fcf4d8',s:SC2[k]=({A:'#d87000',B:'#6040d8',C:'#0088a8',D:'#208020',E:'#d02868'})[k],k:'#fff'});
const sign=(x,y,k)=>blit(signs[k],x,y);
const BODY=['......y.y.y...........','......yyyyy...........','.....HHHHHH...........','....HHHKKKKK..........','....HHKKWXKK..........','....HHKKKKKK..........','.....HHKKkk...........','...TTTTTTTT...........','..bbbbbbbbbbbbbbb.....','.oOOoOOOoOOOoOOo.g....','oOlOoOlOoOOOoOOOogg...','oOlOoOOOoOOOoOOoo.g...','oOOOoOOOoOOOoOOoo.....','.oOOoOOOoOOoooooo.....','..oooooooooooooo......','....b.......b.........','..bbbbbbbbbbbbbb......'];
const body=sprite(BODY,{y:'#fcd83c',H:'#503020',K:'#c87848',k:'#985030',W:'#fff',X:INK,T:'#20b0a0',b:'#70401c',o:'#b84c08',O:'#f08818',l:'#fccc70',g:'#308020'});
// four wing positions, tip height relative to the shoulder
const wings=[-11,-5,3,8].map(t=>[['#386818','#285010'],['#80c030','#c8f070']].map(([m,v])=>sprite(grid(20,26,p=>{const y=13+t;p.poly([[0,12],[6,Math.min(12,y)-3],[14,y-3],[19.5,y+1],[13,y+4],[8,Math.max(13,y)+3],[1,15]],'m');p.line(1,13,17,y+1,'v');p.line(9,R(13+t/2),11,R(13+t/2)-3,'v')}),{m,v})));
const HAIR=['#784018','#d8d0b8','#b83820','#302838','#d09820'],FUR=[['#c05080','#803058'],['#4078b8','#285080'],['#8858b8','#583880'],['#d08828','#905810'],['#389068','#206048']],SKIN=['#c88050','#885030','#e8b088','#a86838'];
const MAN=['..HHHHHHH..','..HHHHHHH..','..HHKKKKH..','..HKXKKXK..','..HKKKKKK..','...KBBBK...','..FFFFFFF..','.FFFfFFFFF.','.F.FFFFfF.F','.K.FfFFFF.K','.K.FFFFFF.K','...FfFFfF..'],
LEG=[['...K...K...','...K...K...','..KK..KK...'],['..KK...K...','..K.....K..','.KK.....KK.'],['....K.K....','....KK.....','....KK.K...']];
const men={};
function man(p,f,wave){const k=p.look%60,id=k+'|'+f+(p.heavy?'h':'')+(wave?'w':'');if(men[id])return men[id];
  let m=[...MAN,...LEG[f]].map(r=>r);if(wave){m[7]='.FFFfFFFFFF';m[8]='.F.FFFFfF.F'.replace(/F$/,'.');m[9]='.K.FfFFFF..';m[10]='.K.FFFFFF..';m[6]='..FFFFFFF.F';m[5]='...KBBBK..K';m[4]='..HKKKKKK.K'}
  if(k%2)m=['....HHH....','....HHH....',...m];
  if(p.heavy)m=m.map(r=>r.slice(0,5)+r[5]+r[5]+r[5]+r[5]+r[5]+r.slice(6));
  const[F,d]=FUR[k*3%5];return men[id]=sprite(m,{H:HAIR[k%5],K:SKIN[k%4],X:INK,B:k%3?SKIN[k%4]:HAIR[k%5],F,f:d})}
// x,y are pixels, y is the ground line
function person(x,y,p,walk){const f=walk?1+(R(p.t*9)&1):0,s=man(p,f,p.s==='wait'&&!walk&&(p.t*4&1));g.drawImage(s,R(x)-(s.width>>1),R(y)-s.height+1)}
function craft(x,y,face,ph,rider){x=R(x);y=R(y);const w=wings[[0,1,2,3,2,1][Math.floor(ph/TAU*6)%6]],l=face<0;g.save();g.translate(x,y);if(l)g.scale(-1,1);
  g.save();g.scale(-1,1);g.drawImage(w[0],4,-18);g.restore();
  if(rider){const s=man(rider,0);g.drawImage(s,0,0,s.width,s.height-7,-7-(s.width>>1),3-(s.height-7),s.width,s.height-7)}
  g.drawImage(body,rider?-9:-10,-10);g.drawImage(w[1],3,-18);g.restore()}
const mothS=[0,1].map(f=>[0,1].map(z=>sprite(grid(28,26,p=>{const u=f?3:0;p.poly([[9,16],[2,f?20:2],[9,f?22:0],[15,15]],'d');p.poly([[11,16],[10,f?21:1],[18,f?24:0],[21,f?20:7],[16,16]],'m');p.ell(15,f?20:6,2.2,2.2,'y');p.ell(10,16,8,3.6,'b');for(const x of[5,9,13])p.line(x,13,x,19,'d');p.ell(20,15,5,4.6,'c');p.poly([[18,17],[27,16],[26,20],[23,18],[21,20.5]],'w');p.line(20,10,23,7-u*0,'b');p.set(24,7,'b');
  p.ell(21,13,1.7,1.7,'w');if(z)p.line(20,13,22,13,'x');else p.set(22,13,'x')}),{d:'#782058',m:'#d04890',y:'#fcd050',b:'#401840',c:'#683068',w:'#fcf0d0',x:INK})));
const tuskS=[0,1].map(f=>[0,1].map(z=>sprite(grid(26,17,p=>{for(const x of[5,9,14,17])p.line(x+(f?(x%2?1:-1):0),12,x+(f?(x%2?1:-1):0),16,'d');p.poly([[2,9],[3,2],[6,7],[8,0],[11,6],[13,0],[15,7],[18,3],[19,9]],'l');p.ell(10,9.5,9,4.5,'m');p.line(4,12,16,12,'d');p.ell(19,9.5,4.5,4,'l');p.line(21,12,24,11,'w');p.line(24,10,24,7,'w');p.set(23,11,'w');p.ell(19,8,1.6,1.6,'w');if(z)p.line(18,8,20,8,'x');else p.set(20,8,'x')}),{d:'#302050',m:'#5c4090',l:'#9070d0',w:'#fcf0d0',x:INK})));
const berry=sprite(['......gg.','....ggGg.','...g..g..','.rrr.rrr.','rprrrprrr','rrrrrrrrr','rrrRrrrrR','.rRR.rRR.'],{g:'#308020',G:'#80c030',r:'#d82040',R:'#901030',p:'#fcb0b8'});
const F3={0:[7,5,5,5,7],1:[2,6,2,2,7],2:[7,1,7,4,7],3:[7,1,7,1,7],4:[5,5,7,1,1],5:[7,4,7,1,7],6:[7,4,7,5,7],7:[7,1,1,2,2],8:[7,5,7,5,7],9:[7,5,7,1,7],'+':[0,2,7,2,0]};
function digits(t,x,y,c){x=R(x)-t.length*2;y=R(y);for(const[dx,dy,k]of[[1,1,INK],[0,0,c]]){g.fillStyle=k;[...t].forEach((q,i)=>F3[q].forEach((b,r)=>{for(let j=0;j<3;j++)if(b&4>>j)g.fillRect(x+i*4+j+dx,y+r+dy,1,1)}))}}
/* backdrop: ordered dithering between a few flat colours, and stepped hills */
function backdrop(a){const key=a+'|'+lw+'|'+lh;if(bgKey===key)return;bgKey=key;const A=AREAS[a],cs=A.sky.map(hex);skyCv=mk(lw,lh);let q=skyCv.getContext('2d'),im=q.createImageData(lw,lh),N=5;
  const ramp=[];for(let i=0;i<=N*2;i++){const v=i/N,j=Math.min(1,v|0),f=v-j;ramp.push(cs[j].map((c,z)=>R((c+(cs[j+1][z]-c)*f)/12)*12))}
  const sx=R(lw*.74),sy=R(lh*.25),sr=R(Math.min(lw,lh)*.12),sun=hex(A.sun);
  for(let y=0;y<lh;y++)for(let x=0;x<lw;x++){const v=Math.min(1,y/lh/.85)*N*2,b=bay(x,y);let c=ramp[Math.min(N*2,Math.floor(v+b))];const d=Math.hypot(x-sx,y-sy);if(d<sr||d<sr*1.5&&(1.5-d/sr)*1.1>b)c=sun;const i=(x+y*lw)*4;im.data[i]=c[0];im.data[i+1]=c[1];im.data[i+2]=c[2];im.data[i+3]=255}
  q.putImageData(im,0,0);
  if(a===3){const r=rng(9);r();for(let i=0;i<60;i++){q.fillStyle=r()<.3?'#fff':'#a8a0e0';q.fillRect(R(r()*lw),R(r()*lh*.55),1,1)}}
  const w=Math.ceil(lw*1.3)+16;
  hillCv=A.hill.map((col,i)=>{const c=mk(w,lh),q=c.getContext('2d'),r=rng(a*31+i*7+3);r();const base=lh*(.52+i*.14),hi=A.hill[Math.max(0,i-1)],lo=A.hill[Math.min(2,i+1)];let x=0;
    while(x<w){const s=R(24+r()*44),t=r()*lh*(.24-.04*i)+6;for(let k=0;k<s&&x+k<w;k++){const u=k/s;let h=a===1?Math.sqrt(Math.max(0,1-(2*u-1)**2))*t:a===0?(u<.1?u*10:u>.88?(1-u)*8.3:1)*t:a===2?(u<.35?u/.35:u>.65?(1-u)/.35:.92)*t:(1-Math.abs(u-.45)/.55)*t;
        h=Math.max(0,R(h/2)*2+(r()*2|0));const y=R(base-h);q.fillStyle=col;q.fillRect(x+k,y,1,lh-y);
        if(i){q.fillStyle=hi;q.fillRect(x+k,y,1,1)}
        q.fillStyle=lo;for(let j=y+3;j<lh;j++){const m=(u>.6?.4:.06)+(j-base)/lh*.5;if(i<2&&bay(x+k,j)<m)q.fillRect(x+k,j,1,1)}
        if(a===3&&h>t*.72){q.fillStyle=i===0?'#d0c8f0':'#9890d8';q.fillRect(x+k,y,1,R((h-t*.72)*.7)+(r()*2|0))}}
      if(a<2&&r()<.8){const fx=x+R(r()*s),fy=R(base)+6;q.fillStyle=lo;for(let j=-3;j<4;j++)for(let k=0;k<9;k++)q.fillRect(fx+R(j*k*.42),fy-R(k*1.5-k*k*.055*Math.abs(j)*1.1),1,2);q.fillRect(fx,fy,1,12)}
      x+=s}return c})}
function sky(a,x,y){backdrop(a);g.drawImage(skyCv,0,0);hillCv.forEach((h,i)=>g.drawImage(h,-R(clamp(x*(i+1)*.08,0,lw*.3)),-R(y*(i+1)*.03)))}
/* rock: a wall of boulders, shaded in five flat tones, with rounded lips and a ragged top */
function bake(){resize();const o=G,A=AREAS[o.L.area],w=(o.W+PAD*2)*PX,h=(o.H+4)*PX,s=(c,r)=>r>=0?o.solid(c,r):o.solid(c,0);rockCv=mk(w,h);const q=rockCv.getContext('2d'),im=q.createImageData(w,h),D=new Uint32Array(im.data.buffer);
  const mix=(a,b,t)=>{const p=hex(a),z=hex(b),c=p.map((v,i)=>R(v+(z[i]-v)*t));return 255<<24|c[2]<<16|c[1]<<8|c[0]},ink=mix(A.rockD,'#000000',.45),tone=[mix(A.rockD,A.rockD,0),mix(A.rockD,A.rock,.55),mix(A.rock,A.rock,0),mix(A.rockL,A.rockL,0),mix(A.rockL,'#ffffff',.25)],tp=mix(A.top,A.top,0),td=mix(A.topD,A.topD,0),tl=mix(A.top,'#ffffff',.45);
  const C=9,hsh=(a,b,k)=>{let n=Math.imul(a*374761+b*668265+k*9277+o.n*131,1274126177);n^=n>>>13;n=Math.imul(n,1103515245);return((n^n>>>16)>>>0)/4294967296};
  const solid=(x,y)=>{const c=Math.floor(x/PX)-PAD,r=Math.floor(y/PX);if(!s(c,r))return false;const u=x&15,v=y&15,L=u<4&&!s(c-1,r),Q=u>11&&!s(c+1,r);if(L||Q){const du=L?3-u:u-12;if(v>11&&!s(c,r+1)&&du+v-12>2)return false;if(v<2&&!s(c,r-1)&&du+1-v>2)return false}return true};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(!solid(x,y))continue;let c;
    if(!solid(x-1,y)||!solid(x+1,y)||!solid(x,y+1)&&y<h-1)c=ink;else{const gx=Math.floor(x/(C*1.5)),gy=Math.floor(y/C);let b=1e9,b2=1e9,vx=0,vy=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const px=(gx+i+.15+hsh(gx+i,gy+j,1)*.7)*C*1.5,py=(gy+j+.15+hsh(gx+i,gy+j,2)*.7)*C,d=Math.hypot((x-px)*.72,y-py);if(d<b){b2=b;b=d;vx=x-px;vy=y-py}else if(d<b2)b2=d}
      if(b2-b<1)c=tone[0];else{const l=-(vx*.6+vy)/C;c=tone[l>.62?4:l+bay(x,y)*.3>.3?3:l+bay(x,y)*.4>-.25?2:1]}}
    let t=0;while(t<8&&solid(x,y-t-1))t++;if(t<8&&y-t>0){const n=3+(hsh(x>>1,(y-t)>>4,5)*4|0);if(t===0)c=tl;else if(t<n-1)c=tp;else if(t<n)c=td;else if(t===n)c=ink}
    D[x+y*w]=c}
  q.putImageData(im,0,0);
  const r=rng(o.n*17+3);r();if(o.L.area<2)for(let i=1;i<o.H;i++)for(let c=-PAD;c<o.W+PAD;c++)if(s(c,i)&&!s(c,i-1)&&r()<.35){const x=(c+PAD)*PX+3+(r()*10|0),y=i*PX;q.fillStyle=A.topD;for(const[a,b]of[[0,5],[-2,4],[2,4],[-4,2],[4,2]])q.fillRect(x+a,y-b,1,b)}
  for(const d of Object.values(o.doors)){const x=R(d.x*S)+PAD*PX,y=R(d.y*S);q.fillStyle=INK;q.fillRect(x-10,y-19,20,19);q.fillRect(x-7,y-22,14,3);q.fillStyle=A.rockL;for(const[a,b,W,H]of[[-9,-6,3,6],[-9,-12,3,5],[-9,-18,4,5],[6,-6,3,6],[6,-12,3,5],[5,-18,4,5],[-6,-21,5,3],[1,-21,5,3]]){q.fillStyle=A.rockL;q.fillRect(x+a,y+b,W-1,H-1);q.fillStyle=A.top;q.fillRect(x+a,y+b,1,1)}}
  for(const v of o.vents){const x=R(v.x*S)+PAD*PX,y=R(v.y*S);for(let i=0;i<7;i++){q.fillStyle=i?A.rockD:'#fcb030';q.fillRect(x-4-i,y-6+i,8+i*2,1)}}}
function dizzy(b,t){for(let i=0;i<3;i++){const a=t*5+i*TAU/3;box(b.x*S+Math.cos(a)*7,b.y*S-12+Math.sin(a)*2,2,2,'#fcf080')}}
function draw(){const o=G,c=o.c,A=AREAS[o.L.area],LW=o.W*PX,LH=o.H*PX,padB=touchy?R(124*dpr/kk):0,top=-R(54*dpr/kk);
  o.cam.x+=(c.x+c.vx*.35-o.cam.x)*.09;o.cam.y+=(c.y+c.vy*.25-o.cam.y)*.09;
  let X=lw>=LW?(LW-lw)/2:clamp(o.cam.x*S-lw/2,0,LW-lw),Y=lh>=LH+padB-top?LH+padB-lh:clamp(o.cam.y*S-(lh-padB)/2,top,LH+padB-lh);
  if(o.shake&&!calm){X+=Math.sin(o.t*70)*o.shake*8;Y+=Math.cos(o.t*83)*o.shake*8}X=R(X);Y=R(Y);
  g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;sky(o.L.area,Math.max(0,X),Math.max(0,Y));g.translate(-X,-Y);
  for(const w of o.L.wind||[]){const n=w[2]*w[3]/3,hz=w[4]!==0,sg=Math.sign(w[4]||w[5]),l=(hz?w[2]:w[3])*PX;for(let i=0;i<n;i++){const k=(o.t*(calm?.15:.5)+i*.618)%1,q=(i*.377)%1,p=sg>0?k*l:(1-k)*l,L=R(Math.sin(k*Math.PI)*12);for(let j=0;j<L;j+=2)hz?box(w[0]*PX+p-sg*j,w[1]*PX+q*w[3]*PX,1,1,'#fff'):box(w[0]*PX+q*w[2]*PX,w[1]*PX+p-sg*j,1,1,'#fff')}}
  if(lw>LW+PAD*PX*2){box(X,Y,-X-PAD*PX+1,lh,A.rockD);box(LW+PAD*PX,Y,lw,lh,A.rockD)}
  box(X,LH+4*PX,lw,lh,A.rockD);
  for(const s of o.teeth){if(s.s===0&&s.t>0)continue;const x=R(s.x*S+(s.s===1?Math.sin(o.t*60)*1.2:0)),y=R(s.y*S),m=o.L.area===3?['#a8c8f0','#f0f8ff','#6890c8']:[A.rock,A.rockL,A.rockD];for(let i=0;i<17;i++){const w=R((1-i/17)**.8*5);box(x-w-1,y+i-1,w*2+3,1,INK);box(x-w,y+i-1,w*2+1,1,m[0]);box(x-w,y+i-1,Math.max(1,w>>1),1,m[1]);if(w>1)box(x+w-1,y+i-1,2,1,m[2])}}
  for(const v of o.vents){const x=R(v.x*S),y=R(v.y*S)-6;if(v.on){const h=R(v.h*v.on*S);for(let i=0;i<h;i++){const u=i/h,j=R(Math.sin(i*.45-o.t*24)*1.6*u),f=Math.floor(o.t*14);[[7,'#d83010',1],[5,'#f88018',.86],[2,'#fcf080',.62]].forEach(([w,col,m])=>{if(u<m){const W=R(w*(1-(u/m)**2)+((i*7+f*5)%3?0:1));box(x-W+j,y-i,W*2,1,col)}})}}else if(v.warn)for(let i=0;i<5;i++){const k=(o.t*2.5+i/5)%1;box(x-4+i*2,y-2-k*13,k<.5?2:1,k<.5?2:1,'#fcd050')}}
  g.drawImage(rockCv,-PAD*PX,0);
  for(const f of o.fruit)if(f.off<=0)blit(berry,f.x*S,f.y*S+R(Math.sin(o.t*2+f.x)));
  for(const p of o.ppl)if(p.s!=='in'&&!(p.gone>.4))person(p.x*S,p.y*S,p,p.walk);
  for(const b of o.beasts){const m=b.k==='m',f=Math.floor(o.t*(b.stun?3:m?9:6))&1,z=b.stun?1:0;blit((m?mothS:tuskS)[m||!z?f:0][z],b.x*S,b.y*S-(m?4:1),b.d<0);if(z)dizzy(b,o.t)}
  if(!(c.inv>0&&Math.sin(o.t*30)>.3))craft(c.x*S,c.y*S,c.face,c.ph,o.rider);
  if(o.ring){const r=190*S*(1-o.ring*2);for(let i=0;i<48;i++){const a=i*TAU/48;for(const k of[1,.7])box(c.x*S+Math.cos(a)*r*k,c.y*S+Math.sin(a)*r*k,2,2,i&1?'#fcf4d8':'#fcd83c')}}
  for(const b of o.bits)box(b.x*S-1,b.y*S-1,2,2,b.col.slice(0,4)==='#fff'?'#fff':b.col);
  if(o.water<1e8){const w=R(o.water*S),x0=X,t=Math.floor(o.t*5);g.globalAlpha=.7;for(let x=x0;x<x0+lw;x+=4){const u=R(Math.sin(x*.11+t*.5));box(x,w+u,4,Y+lh-w+2,A.water)}g.globalAlpha=1;for(let x=x0;x<x0+lw;x+=4)box(x,w+R(Math.sin(x*.11+t*.5)),4,1,'#fff');for(let y=w+5,i=0;y<Y+lh;y+=6,i++)for(let x=(i*13+(i&1?t:-t))%29-29+Math.floor(x0/29)*29;x<x0+lw+29;x+=29)box(x,y,6,1,'#78c8f0')}
  if(o.L.dark){if(!darkCv||darkCv.width!==lw||darkCv.height!==lh){darkCv=mk(lw,lh);darkCv.im=darkCv.getContext('2d').createImageData(lw,lh);darkCv.d=new Uint32Array(darkCv.im.data.buffer);darkCv.l=new Float32Array(lw*lh)}
    const L=darkCv.l.fill(0),d=darkCv.d,glow=(wx,wy,r)=>{const x=wx*S-X,y=wy*S-Y,q=r*S;for(let j=Math.max(0,Math.ceil(y-q));j<Math.min(lh,y+q);j++)for(let i=Math.max(0,Math.ceil(x-q));i<Math.min(lw,x+q);i++){const v=(1-Math.hypot(i-x,j-y)/q)*2.2;if(v>L[i+j*lw])L[i+j*lw]=v}};
    glow(c.x,c.y,230);for(const k of Object.values(o.doors))glow(k.x,k.y-28,75);for(const f of o.fruit)if(f.off<=0)glow(f.x,f.y,45);for(const b of o.beasts)glow(b.x,b.y,60);
    for(let y=0,i=0;y<lh;y++)for(let x=0;x<lw;x++,i++)d[i]=L[i]>BAY[(x+X&3)+(y+Y&3)*4]?0:0xe0300c0c;darkCv.getContext('2d').putImageData(darkCv.im,0,0);g.drawImage(darkCv,X,Y)}
  for(const d of Object.values(o.doors))sign(d.x*S,d.y*S-31,d.k);
  for(const p of o.ppl){if(p.s==='wait'){const x=R(p.x*S)+17,y=R(p.y*S)-24;box(x-9,y-9,19,23,INK);box(x-8,y-10,17,25,INK);box(x-8,y-9,17,23,'#fff');box(x-11,y+8,3,2,INK);box(x-10,y+7,3,1,'#fff');blit(signs[p.to],x,y);box(x-6,y+10,13,2,'#907890');box(x-6,y+10,R(13*p.pat),2,p.pat>.35?'#208020':'#d82040')}
    if(p.pt>0)digits('+'+p.pay,p.x*S,p.y*S-26-(1.6-p.pt)*9,'#fcd83c')}
  const goal=o.rider?o.doors[o.rider.to]:o.ppl.filter(p=>p.s==='wait').map(p=>o.doors[p.from]).sort((a,b)=>Math.abs(a.x-c.x)+Math.abs(a.y-c.y)-Math.abs(b.x-c.x)-Math.abs(b.y-c.y))[0];
  if(o.rider)sign(c.x*S,c.y*S-22,o.rider.to);
  if(goal){const a=R(Math.atan2(goal.y-40-c.y,goal.x-c.x)/TAU*16)/16*TAU;if(Math.hypot(goal.x-c.x,goal.y-40-c.y)>110){const x=c.x*S+Math.cos(a)*29,y=c.y*S+Math.sin(a)*29,col=o.rider?SC2[o.rider.to]:'#fcd83c';for(const[e,k]of[[1,INK],[0,col]])for(let i=0;i<7;i++){const w=(6-i)*.6;for(let j=-w;j<=w;j+=.5)box(x+Math.cos(a)*(i-2)-Math.sin(a)*j-e,y+Math.sin(a)*(i-2)+Math.cos(a)*j-e,1+e*2,1+e*2,k)}}}
}
let ledge;
function drawTitle(){g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;sky(0,lw*.6+Math.sin(time*.1)*lw*2,0);
  if(!ledge||ledge.w!==lw||ledge.h!==lh){const A=AREAS[0],c=mk(lw,lh),q=c.getContext('2d');for(let x=0;x<lw;x++){const y=R(lh*.6+Math.sin(x*.09)*2+(x>lw*.36?Math.min(lh*.16,(x-lw*.36)*1.8):0));q.fillStyle=A.rock;q.fillRect(x,y,1,lh);q.fillStyle=A.rockD;for(let j=y+5;j<lh;j++)if(bay(x,j)<(j-y)/lh*2.6)q.fillRect(x,j,1,1);q.fillStyle=A.topD;q.fillRect(x,y,1,4+(x*7%3));q.fillStyle=A.top;q.fillRect(x,y,1,3);q.fillStyle='#d0f080';q.fillRect(x,y,1,1)}ledge={c,w:lw,h:lh}}
  g.drawImage(ledge.c,0,0);person(lw*.17,lh*.6+3,{look:3,t:time,s:'wait'},0);craft(lw*.6,lh*.42+Math.sin(time*1.6)*3,1,time*(calm?1:12),{look:6,t:0})}
const pix=(rows,pal,w,h)=>`<svg viewBox="0 0 ${rows[0].length} ${rows.length}" width="${w}" height="${h}" shape-rendering="crispEdges">${rows.map((r,y)=>[...r].map((k,x)=>pal[k]?`<path fill="${pal[k]}" d="M${x} ${y}h1v1h-1z"/>`:'').join('')).join('')}</svg>`;
const star=on=>pix(['....k....','...kyk...','...kyk...','kkkyyykkk','kyyyyyyyk','.kyyyyyk.','.kyyyyyk.','kyyykyyyk','kykk.kkyk','kk.....kk'],{k:INK,y:on?'#fcc820':'#8878a0'},22,24);
const heart=on=>pix(['....gg...','...g.....','.ooOoOoo.','oOOoOoOOo','oOOoOoOOo','oOOoOoOOo','.oOoOoOo.','..ooooo..'],on?{g:'#80c030',o:'#b84c08',O:'#f08818'}:{g:'#504060',o:'#504060',O:'#302040'},24,22);
/* ---------- input ---------- */
let touchy=matchMedia('(pointer:coarse)').matches;
const steer=$('steer'),sp={};
const steerAt=e=>{const r=steer.getBoundingClientRect(),x=e.clientX-r.left-r.width/2;touch.l=x<0;touch.r=x>=0;steer.children[0].className=touch.l?'on':'';steer.children[1].className=touch.r?'on':''};
steer.addEventListener('pointerdown',e=>{e.preventDefault();wakeAudio();sp.id=e.pointerId;try{steer.setPointerCapture(e.pointerId)}catch{}steerAt(e)});
steer.addEventListener('pointermove',e=>{if(sp.id===e.pointerId)steerAt(e)});
const steerOff=e=>{if(e&&sp.id!==e.pointerId)return;sp.id=null;touch.l=touch.r=0;steer.children[0].className=steer.children[1].className=''};
['pointerup','pointercancel','lostpointercapture'].forEach(n=>steer.addEventListener(n,steerOff));
for(const k of['flap','horn']){const e=$(k);e.addEventListener('pointerdown',v=>{v.preventDefault();wakeAudio();try{e.setPointerCapture(v.pointerId)}catch{}touch[k]=1;e.classList.add('on')});['pointerup','pointercancel','lostpointercapture'].forEach(n=>e.addEventListener(n,()=>{touch[k]=0;e.classList.remove('on')}))}
function letGo(){for(const k in keys)keys[k]=0;steerOff();touch.flap=touch.horn=0;$('flap').classList.remove('on');$('horn').classList.remove('on')}
addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('touchmove',e=>{if(mode==='play'&&!paused)e.preventDefault()},{passive:false});
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!touchy){touchy=true;if(mode==='play')$('pads').hidden=false}wakeAudio()});
addEventListener('keydown',e=>{if(mode!=='play'||paused){if(e.code==='Escape'&&mode==='play'&&G&&!G.over)resume();return}
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();wakeAudio();keys[e.code]=1;if(e.code==='KeyP'||e.code==='Escape')pause()});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',letGo);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play'&&!paused&&!G.over)pause()});
const input=()=>({l:keys.ArrowLeft||keys.KeyA||touch.l,r:keys.ArrowRight||keys.KeyD||touch.r,flap:keys.ArrowUp||keys.KeyW||touch.flap,horn:keys.Space||touch.horn});
/* ---------- screens ---------- */
function show(id){for(const i of['title','map','dlg'])$(i).hidden=i!==id}
let toastT;function say(t,s=4){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,s*1000)}
function dlg(h,acts){$('box').innerHTML=h;for(const k in acts)$(k).onclick=acts[k];show('dlg');$('box').querySelector('.go')?.focus({preventScroll:true});$('dlg').scrollTop=0}
const sum=s=>Object.values(s.best).reduce((a,b)=>a+b.st,0);
function drawSlots(){$('slots').innerHTML=slots.map((_,i)=>{const s=live(i);return`<div class="slot"><button id="s${i}" class="${s?'go':''}"><span>${s?'Continue':'New game'}, slot ${i+1}</span><small>${s?(s.open>=LEVELS.length?'All levels flown':'Level '+(Number(s.open)+1))+`<br>${Number(sum(s))} of ${LEVELS.length*3} stars`:''}</small></button>${s?`<button id="x${i}" aria-label="Erase slot ${i+1}">Erase</button>`:''}</div>`}).join('');
  slots.forEach((_,i)=>{$('s'+i).onclick=()=>{cur=i;if(!live(i)){const was=slots[i];slots[i]=fresh();if(!cloud)early.add(i);if(was)slots[i].t=Math.max(Date.now(),was.t+1);save();start(0)}else map()};
    const x=$('x'+i);if(x)x.onclick=()=>dlg(`<h2>Erase slot ${i+1}?</h2><p>Its levels, stars and shells will be gone for good.</p><div class="row"><button id="no" class="go">Keep it</button><button id="yes">Erase</button></div>`,{no:title,yes:()=>{slots[i]={gone:true,t:slots[i].t+1};save(i);title()}})})}
function title(){mode='title';cur=-1;G=null;resize();hudOff();show('title');drawSlots()}
function hudOff(){$('hud').hidden=$('pads').hidden=$('toast').hidden=true}
function map(){mode='map';G=null;hudOff();show('map');const s=live(cur);$('purse').textContent=`${s.shells} shells`;
  $('areas').innerHTML=AREAS.map((A,a)=>`<div class="area" style="background:${A.rock}"><h3>${A.name}</h3><div>${LEVELS.map((L,i)=>L.area!==a?'':`<button id="l${i}" ${i>s.open?'disabled':''} ${i===s.open?'class="go"':''}><span>${i+1}. ${L.name}</span><span class="st">${i>s.open?'Locked':[1,2,3].map(k=>star((s.best[i]?.st||0)>=k)).join('')}</span></button>`).join('')}</div></div>`).join('');
  LEVELS.forEach((_,i)=>$('l'+i).onclick=()=>start(i));$('l'+Math.min(s.open,LEVELS.length-1)).scrollIntoView({block:'center'})}
$('toTitle').onclick=title;$('toShop').onclick=()=>shop(map);
function start(n){letGo();G=load(n,live(cur).up);bake();mode='play';paused=false;show('');$('hud').hidden=false;$('pads').hidden=!touchy;hudS='';say(LEVELS[n].tip+(n===0&&!touchy?' Arrow keys fly, space honks.':''),8)}
function pause(){paused=true;letGo();dlg(`<h2>Paused</h2><p>Your finished levels are saved. Leaving now restarts this one next time.</p><div class="row"><button id="go" class="go">Keep flying</button><button id="re">Restart level</button><button id="mu">${mute?'Sound on':'Sound off'}</button><button id="qu">Leave level</button></div>`,{go:resume,re:()=>start(G.n),qu:map,mu:()=>{mute=!mute;try{localStorage.setItem('gourdair.mute',mute?1:0)}catch{}if(master)master.gain.value=mute?0:.5;pause()}})}
function resume(){paused=false;show('')}
$('pauseB').onclick=pause;
function finish(){const o=G,s=live(cur),n=o.n,N=o.L.fares.length,last=n===LEVELS.length-1;mode='done';hudOff();
  if(o.over==='crash'){dlg(`<h2>Squashed!</h2><p>The gourd took one bump too many. You had delivered ${o.done} of ${N}. Your save is untouched.</p><div class="row"><button id="re" class="go">Try again</button><button id="mp">Level map</button></div>`,{re:()=>start(n),mp:map});return}
  sfx.win();const a=!o.lost,b=o.tips>=N*5,st=1+a+b;s.shells+=o.earned;s.best[n]={st:Math.max(st,s.best[n]?.st||0),e:Math.max(o.earned,s.best[n]?.e||0)};s.open=Math.max(s.open,n+1);save();done()
  function done(){const N2=last?'':`<button id="nx" class="go">Next level</button>`;
  dlg(`<h2>${last?'Everyone is home!':'All delivered!'}</h2><p>You earned ${o.earned} shells and now have ${s.shells}.</p><div class="goal">${star(1)}Everyone delivered</div><div class="goal">${star(a)}Not one bump</div><div class="goal">${star(b)}Quick service, half the tips or more</div><div id="saved" role="status"></div><div class="row">${N2}<button id="sh">Workshop</button><button id="mp">Level map</button><button id="sq">Save and quit</button></div>`,{...(last?{}:{nx:()=>start(n+1)}),sh:()=>shop(done),mp:map,sq:title});note(saveNote)}}
const UPS=[['wing','Wider wings','More lift, handy with heavy passengers'],['lung','Stronger legs','Energy lasts longer and returns faster'],['shell','Thicker shell','One more bump before you are squashed']];
function shop(back){const s=live(cur);dlg(`<h2>Workshop</h2><p>You have ${s.shells} shells.</p>${UPS.map(([k,n,d])=>{const v=s.up[k],c=[60,140][v];return`<div class="up"><div><b>${n}</b><p>${d}. Fitted: ${v} of 2</p></div><button id="u_${k}" ${v>1||s.shells<c?'disabled':''}>${v>1?'Done':c+' shells'}</button></div>`}).join('')}<div class="row" style="margin-top:12px"><button id="bk" class="go">Back</button></div>`,{bk:back,...Object.fromEntries(UPS.map(([k])=>['u_'+k,()=>{const c=[60,140][s.up[k]];if(s.up[k]<2&&s.shells>=c){s.shells-=c;s.up[k]++;save();sfx.pay();shop(back)}}]))})}
let hudS='';
function hud(){const o=G;$('bar').firstChild.style.width=o.e+'%';$('bar').className=o.e<25?'low':'';const h=o.hearts+'|'+o.done;if(h!==hudS){hudS=h;$('hearts').innerHTML=Array.from({length:o.max},(_,i)=>heart(i<o.hearts)).join('');$('count').textContent=`${o.done} of ${o.L.fares.length}`}}
let lastT=0,acc=0;
function frame(t){const dt=Math.min(.1,(t-lastT)/1000||0);lastT=t;time+=dt;
  if(G){if(mode==='play'&&!paused){acc+=dt;const I=input();while(acc>=1/60){acc-=1/60;step(G,I,1/60);if(G.over)break}hud()}draw();if(G.over&&mode==='play')finish()}
  else if(mode==='title'||mode==='dlg')drawTitle();
  requestAnimationFrame(frame)}
new ResizeObserver(resize).observe($('stage'));resize();title();requestAnimationFrame(frame);
window.gourd={load,step,ledgeAt,get G(){return G},start,T,HW,HH};
}
