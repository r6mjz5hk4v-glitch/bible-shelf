{
const $=id=>document.getElementById(id),cv=$('c'),g=cv.getContext('2d'),COS=.843;
const still=matchMedia('(prefers-reduced-motion:reduce)');
const TER=[26,52,24,41],BURN=[35.15,35.9,30.7,32.3]; // lon and lat edges of the wide picture and the burned plain
const W=(lon,lat)=>[lon*COS,-lat];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,sm=(x,a,b)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const ease=u=>u<.5?2*u*u:1-(-2*u+2)**2/2;

/* ---------- work out the whole journey once ---------- */
function curve(p){ // Catmull-Rom through the stops
  if(p.length<3)return p.slice();
  const o=[];
  for(let i=0;i<p.length-1;i++){
    const a=p[i-1]||p[i],b=p[i],c=p[i+1],d=p[i+2]||c;
    for(let k=0;k<10;k++){const t=k/10,q=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);o.push([q(0),q(1)])}
  }
  o.push(p[p.length-1]);return o;
}
const at=k=>W(PLACES[k][0],PLACES[k][1]);
function leg(a,b){const v=VIA[a+'>'+b]||(VIA[b+'>'+a]||[]).slice().reverse();return curve([at(a),...v.map(p=>W(...p)),at(b)])}
function measure(pts){const d=[0];for(let i=1;i<pts.length;i++)d.push(d[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return d}
const words=s=>(s||'').split(' ').filter(Boolean);
const iNew=STEPS.findIndex(s=>s.n===1),iUp=STEPS.findIndex(s=>s.up),iFire=STEPS.findIndex(s=>s.t==='Sodom and Gomorrah'),iSalem=STEPS.findIndex(s=>s.t==='Two Kings Meet Abram');
const stepOf=r=>STEPS.findIndex(s=>s.r.startsWith('Genesis '+r));
const GROWN={ish:stepOf('21:9'),isa:stepOf('24:1'),jac:stepOf('27'),esa:stepOf('27'),jos:stepOf('37:1'),ben:stepOf('43')};
const nameOf=(w,i)=>i<iNew&&w==='abr'?'Abram':i<iNew&&w==='sar'?'Sarai':w==='bro'&&STEPS[i].r==='Genesis 42'?'Ten brothers':PEOPLE[w][1];
// Genesis 18: three men, all alike, until the text says which one is speaking (18:10). Then it is the Lord and the two angels.
const veiled=(i,T)=>!!STEPS[i].reveal&&T<(STEPS[i].reveal[0]+STEPS[i].reveal[1])/2,flash=(s,w,T)=>{const r=s.up===w?[.62,1.18]:s.reveal&&w==='lrd'?s.reveal:null;return r?Math.sin(Math.PI*clamp((T-r[0])/(r[1]-r[0]),0,1)):0};
const kindOf=(w,i,T)=>w==='lrd'&&veiled(i,T)?'bishop':w==='jos'&&(i>iUp||(i===iUp&&T>.9))?'rook':PEOPLE[w][2];
const sizeOf=(w,i)=>w in GROWN&&i<GROWN[w]?.8:1; // children are smaller pieces
const J=[],co=k=>PLACES[k].slice(0,2).join();let pos={},seen=[],stones=[],marks=[];
STEPS.forEach((s,i)=>{
  pos={...pos};if(i)for(const w in STEPS[i-1].die||{})delete pos[w]; // the dead stay buried
  words(s.g).forEach(w=>delete pos[w]);Object.assign(pos,s.a||{});
  Object.keys(pos).forEach(w=>seen.includes(w)||seen.push(w));
  const start={...pos};
  const moves=(s.m||[]).map(([who,stops,a=0,b=1,herd])=>{
    who=words(who);stops=words(stops);
    let pts=[];for(let k=1;k<stops.length;k++)pts=pts.concat(leg(stops[k-1],stops[k]).slice(k>1?1:0));
    who.forEach(w=>{if(pos[w]!==stops[0])console.warn('gap',i,w,pos[w],stops[0]);pos[w]=stops[stops.length-1]});
    const d=measure(pts);return{who,stops,pts,d,len:d[d.length-1],a,b,herd};
  });
  const now=[];
  for(const w in s.die||{}){now.push({name:nameOf(w,i),kind:PEOPLE[w][2],place:pos[w],i,td:s.die[w],w})}
  for(const[n,p,k,td=.5]of s.stone||[])now.push({name:n,kind:k,place:p,i,td});
  marks=marks.concat((s.mk||[]).map(([place,type,w,t0,t1,title,ref,why,when,year,by],q)=>({place,type,w,t0,t1,title,ref,why,when,year,by,i,n:marks.length+q,name:nameOf(w,i)})));
  stones=stones.concat(now);
  const here=new Set([...moves.flatMap(m=>m.stops),...(s.e||[]).map(e=>e[0]),...Object.values(s.a||{}),...words(s.p)]);
  J.push({start,end:{...pos},moves,here,seen:seen.slice(),stones,marks,host:new Set(words(s.h)),cam:s.c?words(s.c):[...new Set(moves.flatMap(m=>m.who))]});
});

/* ---------- state ---------- */
// T is the clock of one step: 0 to 1 is the trip, 1 to 2 is settling in, 2 is at rest.
let cur=0,T=2,spot=null,playing=false,raf=0,hold=0,moved=false,low=false,openPlace=null,hops=8,lastN=0,running=false,pinned=false,dur=3000;
let vw=0,vh=0,H=0,dpr=1,U=1,hT=0,hR=0,chrome=0,cam={x:38.5*COS,y:-33.4,s:30},hits=[];
const off={};
// Sideways, the panel can fold to a small player that floats over the whole map: 'fold' is the choice, slim() is whether it shows.
let fold=false,berth=[.5,1],inset={l:0,r:0,b:0};try{fold=localStorage.getItem('journey-fold')==='1';const b=JSON.parse(localStorage.getItem('journey-bar')||'null');if(b&&b.every(v=>v>=0&&v<=1))berth=b}catch(e){}
const flat=()=>innerWidth>innerHeight&&innerWidth>=560,slim=()=>fold&&flat();
const wide=()=>innerWidth>=820||slim();
const barAt=()=>{const w=$('card').offsetWidth,h=$('card').offsetHeight,x0=inset.l+10,y0=10,x1=Math.max(x0,vw-inset.r-10-w),y1=Math.max(y0,H-inset.b-10-h);let x=lerp(x0,x1,berth[0]),y=lerp(y0,y1,berth[1]);const bx=inset.l+66;if(inset.on&&x<bx&&y<62){if(x1>=bx&&bx-x<62-y)x=bx;else y=Math.min(y1,62)}return{w,h,x0,y0,x1,y1,x,y}}; // never under the app's back arrow
// The part of the map the floating player leaves free, which is where the pieces are framed: [top, height].
const band=()=>{if(!slim())return[0,H];const b=barAt(),up=b.y+b.h,down=H-b.y;return b.y+b.h/2>H*.6?[0,b.y+6]:b.y+b.h/2<H*.4?[up-6,H-up+6]:[0,H]};
let own=null,full=0; // own: the height someone dragged the panel to, or null for automatic
// What the phone's clock covers at the top: pieces and names keep below it.
const roof=()=>slim()?0:inset.t||0;
const most=()=>Math.max(60,Math.min(full,H-chrome-roof()-130)),txtH=rest=>low?$('body').offsetTop:own!==null?Math.min(own,most()):rest||pinned?hR:hT;
const viewH=rest=>slim()?band()[1]:wide()?H:H-txtH(rest)-chrome+10;
function clampCam(c,h=vh){
  const min=Math.max(vw/((TER[1]-TER[0])*COS),h/(TER[3]-TER[2]));c.s=clamp(c.s,min,760);
  const hw=vw/2/c.s,hh=h/2/c.s;c.x=clamp(c.x,TER[0]*COS+hw,TER[1]*COS-hw);c.y=clamp(c.y,-TER[3]+hh,-TER[2]-hh);return c;
}
/* where a person is at a given moment */
function where(w,i,T){
  const ms=J[i].moves.filter(m=>m.who.includes(w)),t=Math.min(1,T);
  if(!ms.length)return{p:at(J[i].start[w]),place:J[i].start[w]};
  let m=ms[0];for(const q of ms)if(t>=q.a)m=q;
  const u=prog(m,t);if(u<=0)return{p:m.pts[0],place:m.stops[0]};if(u>=1)return{p:m.pts[m.pts.length-1],place:m.stops[m.stops.length-1]};
  return{p:pointAt(m,u),m,u};
}
const prog=(m,t)=>ease(clamp((t-m.a)/(m.b-m.a),0,1));
function pointAt(m,u){const x=clamp(u,0,1)*m.len;let i=1;while(i<m.d.length-1&&m.d[i]<x)i++;const k=(x-m.d[i-1])/((m.d[i]-m.d[i-1])||1);return[m.pts[i-1][0]+(m.pts[i][0]-m.pts[i-1][0])*k,m.pts[i-1][1]+(m.pts[i][1]-m.pts[i-1][1])*k]}
/* ---------- the chess pieces: 3D renders, all on one sheet ---------- */
let sheetPic=null,lordPic=null;const PU=60,CU=13.4; // sheet pixels per unit, and screen pixels per unit at full size
const RISE={lord:3.86,king:3.55,kingb:3.44,queen:3.11,bishop:2.81,knight:2.44,rook:2.36,pawn:2.19,trio:2.3,duo:2.62}; // how tall each stands, in units
function spr(c,name,x,y,u,rot){const q=SPR[name];if(!q||!sheetPic)return;const[a,b,w,h,ax,ay,own]=q,z=u/PU,pic=own?lordPic:sheetPic;
  if(rot){c.save();c.translate(x,y);c.rotate(rot);c.drawImage(pic,a,b,w,h,-ax*z,-ay*z,w*z,h*z);c.restore()}else c.drawImage(pic,a,b,w,h,x-ax*z,y-ay*z,w*z,h*z)}
const THREE=[[-.78,-.34,.86],[.78,-.34,.86],[0,.12,.92]];
const TWO=[[-.66,-.12,.92],[.66,.08,.92]];
function man(c,kind,col,x,y,u,rot){if(kind==='duo'){for(const[a,b,z]of TWO)spr(c,'u_bishop_'+col,x+a*u,y+b*u,u*z,rot);return}if(kind==='trio')for(const[a,b,z]of THREE)spr(c,'u_pawn_'+col,x+a*u,y+b*u,u*z,rot);else spr(c,'u_'+kind+'_'+col,x,y,u,rot)}
function shade(kind,x,y,u){if(kind==='duo'){for(const[a,b,z]of TWO)spr(g,'s_bishop',x+a*u,y+b*u,u*z);return}if(kind==='trio')for(const[a,b,z]of THREE)spr(g,'s_pawn',x+a*u,y+b*u,u*z);else spr(g,'s_'+kind,x,y,u)}
const hue=w=>PEOPLE[w][0].slice(1),dye={};
const tagHue=w=>dye[w]??=ART.mix(PEOPLE[w][0],'#0c1014',.34);
/* who stands together, and how they are set out */
const TAGF=()=>`600 ${12*U}px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif`,TH=()=>16.500*U;
const small=k=>lerp(.54,1,sm(k,45,235))*(wide()?1.08:1); // pieces shrink as the view pulls back
function row(list,u){ // spread out on the ground, one name tag above each
  const n=list.length,tw=list.map(o=>o.tw),x=[0],b=2.12*u;
  const one=n<3||(n===3&&tw.reduce((a,c)=>a+c,0)<168);
  for(let i=1;i<n;i++)x[i]=one?x[i-1]+Math.max(b+3,(tw[i-1]+tw[i])/2+4):Math.max(x[i-1]+b,x[i-1]+Math.min(46,tw[i%2?i-1:i]/2+3),i>1?x[i-2]+(tw[i-2]+tw[i])/2+4:-1e9);
  const L=Math.min(...x.map((v,i)=>v-Math.max(b/2,tw[i]/2))),R=Math.max(...x.map((v,i)=>v+Math.max(b/2,tw[i]/2))),c=(L+R)/2;
  return{w:R-L,lv:one?1:2,top:Math.max(...list.map(o=>RISE[o.kind]*o.k*u)),at:x.map((v,i)=>({dx:v-c,lv:one?0:i%2}))};
}
const MODE=new Map();
function crowd(i,T,k,live){
  const j=J[i],s=STEPS[i],m=new Map(),ps=small(k),u=CU*ps;g.font=TAGF();
  for(const w in PEOPLE){if(!(w in j.start)||(s.hide&&words(s.hide).includes(w))||(s.only&&!words(s.only).includes(w)))continue;
    if(s.born&&w in s.born&&T<s.born[w])continue;
    const td=s.die&&s.die[w],q=td===undefined?0:clamp((T-td)/(s.dw||.4),0,1);if(q>=1)continue;
    const fell=words(s.fall).includes(w)?clamp((T-(s.fallAt||.76))/.16,0,1):0,sunk=s.sink&&w in s.sink?ease(clamp((T-s.sink[w])/.16,0,1)):0,veil=(w==='lrd'||w==='ang')&&veiled(i,T),mute=veil&&w==='lrd',name=veil?'Three visitors':nameOf(w,i);
    const o=where(w,i,T),key=o.p.map(v=>v.toFixed(3)).join();
    if(!m.has(key))m.set(key,{p:o.p,place:o.place,m:o.m,u:o.u,who:[]});
    m.get(key).who.push({w,name,kind:kindOf(w,i,T),k:mute?.92:sizeOf(w,i),veil,mute,host:j.host.has(w),q,fell,sunk,gone:s.leave&&w in s.leave?sm(T,s.leave[w],s.leave[w]+.12):0,tw:mute?0:g.measureText(name).width+12*U});
  }
  for(const G of m.values()){
    if(s.group){const R=G.who.filter(o=>o.kind==='rook');if(R.length===4)R.forEach((o,q)=>{o.mute=q>0;if(!q){o.name='The four kings';o.tw=g.measureText(o.name).width+12*U}})}
    const fam=G.who.filter(o=>!o.host),hos=G.who.filter(o=>o.host),a=fam.length&&row(fam,u),b=hos.length&&row(hos,u),n=G.who.length;G.who=[...fam,...hos];if(s.order){const L=words(s.order);G.who.sort((a,b)=>L.indexOf(a.w)-L.indexOf(b.w))}
    // side by side only while the row stays close to the real spot; past that they gather on one pinned platform
    const full=(a?a.w:0)+(b?b.w:0)+(a&&b?16:0),room=Math.min(vw-24,340,.6*k),id=G.who.map(o=>o.w).join();
    let hud=((s.tight||G.who.some(o=>o.mute&&!o.veil))&&n>2)||(s.tight&&k<140)||full>room*(live&&MODE.get(id)?.93:1.04);if(live)MODE.set(id,hud);G.hud=hud?1:0;G.ps=ps;
    if(!hud){
      const put=(r,l,dx)=>l.forEach((o,q)=>{o.dx=r.at[q].dx+dx;o.dy=0;o.tx=o.dx;o.ty=-r.top-6-r.at[q].lv*(TH()+2.500)});
      for(const o of G.who)o.low=o.sunk*RISE[o.kind]*o.k*u*.33;
      if(a&&b){put(a,fam,-full/2+a.w/2);put(b,hos,full/2-b.w/2)}else put(a||b,G.who,0);
      for(const o of G.who)o.ty+=o.low;const one=G.who.find(o=>o.veil&&o.mute),two=G.who.find(o=>o.veil&&!o.mute);if(one&&two){const i=G.who.indexOf(two),near=G.who[i-2];two.tx=Math.max((one.dx+2*two.dx)/3,near?near.tx+(near.tw+two.tw)/2+4:-1e9);two.pin=-.66*u*two.k} // one name over all three
      G.w=full;G.pw=full;G.h=Math.max(...G.who.map(o=>-o.ty))+TH();G.tag=null;
    }else{
      const pw=2.12*u,sp=n>1?clamp((Math.min(room,vw-40)*.8-pw)/(n-1),pw*.44,pw*(s.tight?.56:.95)):0,lift=13*ps,nt=G.who.filter(o=>!o.mute).length,cols=nt>5?2:1,rows=Math.ceil(nt/cols),mw=Math.max(...G.who.filter(o=>!o.mute).map(o=>o.tw)),top=Math.max(...G.who.map(o=>RISE[o.kind]*o.k*u))+lift+8;
      let ti=0;G.who.forEach((o,p)=>{o.dx=(p-(n-1)/2)*sp;o.dy=0;const q=p;o.dy=-lift+(n>2&&q%2?-4.500*ps:n>2?2*ps:0);const e=o.mute?0:ti++,c=cols===1?0:e<rows?-1:1,r=cols===1?e:e%rows;o.tx=c*(mw/2+1.500);o.ty=-top-(rows-1-r)*(TH()+2.500)});
      G.pw=(n-1)*sp+pw;G.disc=G.pw/2+3;const tw=cols===1?mw:2*mw+3,th=rows*(TH()+2.500);G.w=Math.max(G.pw,tw);G.h=top+th;G.tag={w:tw,h:th,top};
    }
  }
  return[...m.values()];
}
const CS=12.4; // headstone screen pixels per unit
const slab=n=>STONES[n]*CS;
const MW={altar:46,heap:54,pillar:24,stone:24},IR=()=>8.5*U; // room for each marker, and the size of the info sign beside it
let from=-1,leftAt=0;const leaving=()=>from<0||still.matches?1:clamp((performance.now()-leftAt)/750,0,1);
function yard(i,k,T,out){ // what stands at one place: this scene's altars and pillars first, headstones after them
  const c=co(k),rows=[],max=Math.min(vw-30,310),pack=(l,h,mk)=>{let r=null,w=0;for(const[o,x]of l){if(!r||w+x>max){r=[];r.h=h;r.mk=mk;rows.push(r);w=0}r.push({o,x});w+=x}};
  pack(marks.filter(m=>co(m.place)===c&&((m.i===i&&T>m.t0)||(out&&m.i===from&&leaving()<1))).map(m=>[m,MW[m.type]+2*IR()+8]),48,1);
  pack(J[i].stones.filter(o=>co(o.place)===c&&(o.i<i||T>o.td)).map(o=>[o,slab(o.name)+30]),44,0);return rows;
}
const burning=m=>m.type==='altar'&&m.i===cur?sm(T,m.t1+.05,m.t1+.25):0;
function flame(x,y,u,a){
  const t=still.matches?.4:performance.now()/1000;g.save();g.globalCompositeOperation='lighter';const q=g.createRadialGradient(x,y,0,x,y,u*3.2);q.addColorStop(0,`rgba(255,160,50,${.5*a})`);q.addColorStop(1,'rgba(255,110,20,0)');g.fillStyle=q;g.fillRect(x-u*3.2,y-u*3.2,u*6.4,u*6.4);g.restore();
  for(let i=0;i<5;i++){const v=(t*.32+i*.2)%1,X=x+Math.sin(i*2.1+t*.9)*u*.3+v*u*.9,Y=y-u*(.8+v*2.6),R=u*(.25+v*.75),o=.26*a*Math.min(1,v*5)*(1-v),f=g.createRadialGradient(X,Y,0,X,Y,R);f.addColorStop(0,`rgba(92,82,74,${o})`);f.addColorStop(1,'rgba(92,82,74,0)');g.fillStyle=f;g.fillRect(X-R,Y-R,2*R,2*R)}
  [[-.42,.8],[.4,.86],[-.16,1.15],[.16,1.3],[0,1.0]].forEach(([dx,h],i)=>{const H=u*h*a*(.86+.16*Math.sin(t*9+i*1.9)),w=u*.27,sw=Math.sin(t*6.3+i*1.3)*u*.12,X=x+dx*u;
    for(const[k,c]of[[1,'#d6480f'],[.7,'#ff8f1f'],[.4,'#ffe596']]){g.globalAlpha=a*.95;g.fillStyle=c;g.beginPath();g.moveTo(X-w*k,y);g.bezierCurveTo(X-w*k*1.250,y-H*k*.5,X-w*k*.2+sw*k,y-H*k*.55,X+sw*k,y-H*k);g.bezierCurveTo(X+w*k*.3+sw*k,y-H*k*.5,X+w*k*1.300,y-H*k*.45,X+w*k,y);g.quadraticCurveTo(X,y+u*.09*k,X-w*k,y);g.fill()}});g.globalAlpha=1;
}
function monument(m,x,y,u,p){ // an altar goes up course by course, a pillar is stood up, a heap is piled around it
  const lit=burning(m),steps=(pre,n0,n,q)=>{const f=q*n,k=Math.floor(f);if(k>0||pre==='h_')spr(g,pre+(n0+k),x,y,u);if(k<n){g.globalAlpha=sm(f-k,0,.6);spr(g,pre+(n0+k+1),x,y-(1-ease(f-k))*u*.5,u);g.globalAlpha=1}};
  const rise=(name,q)=>{if(q>=1){spr(g,name,x,y,u);return}g.save();g.beginPath();g.rect(x-3*u,y-4*u,6*u,4.350*u);g.clip();g.globalAlpha=sm(q,0,.3);spr(g,name,x,y+(1-ease(q))*2.5*u,u);g.restore()};
  if(m.type==='altar'){if(p<1)steps('a_',0,6,p);else if(m.i===cur||lit>0){if(lit<.35)spr(g,'a_6',x,y,u);g.globalAlpha=m.i===cur?sm(T,m.t1,m.t1+.06):sm(lit,0,.3);spr(g,'a_7',x,y,u);g.globalAlpha=1;if(lit>0)flame(x,y-1.660*u,u*.95,lit)}else spr(g,'a_8',x,y,u)}
  else if(m.type==='heap'){if(p<.3)rise('h_0',p/.3);else steps('h_',0,3,(p-.3)/.7)}
  else{rise(m.type==='stone'?'h_0':'p_1',p);const o=m.type==='pillar'&&m.i===cur?Math.sin(Math.PI*clamp((T-m.t1)/.3,0,1)):0;if(o>0){const q=g.createRadialGradient(x,y-2*u,0,x,y-2*u,1.8*u);q.addColorStop(0,`rgba(255,226,130,${.75*o})`);q.addColorStop(1,'rgba(255,205,90,0)');g.fillStyle=q;g.fillRect(x-2*u,y-4*u,4*u,4*u)}}
}
let wake=0;const later=()=>{if(!wake&&!running&&!still.matches&&!document.hidden)wake=setTimeout(()=>{wake=0;again()},60)}; // keeps fire, torches and tar moving while the scene rests
/* ---------- camera ---------- */
const CLOSE={ephrath:660,peniel:430,mahanaim:470,succoth:400,rehoboth:360,zoar:520,cave:560}; // stops with close neighbours need a tighter view
const reach=k=>{if(CLOSE[k])return CLOSE[k];const[lo,la]=PLACES[k],f=wide()?clamp(Math.min(vw,H)/520,1,1.5):1;return f*(lo>33.8&&lo<36.35&&la>30.2&&la<33.8?285:lo>30&&lo<48&&la>28&&la<38?185:110)};
function frame(pts,i,T,h,max,min=.3){
  let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const[x,y]of pts){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)}
  let s=max,pt,pb;
  for(let n=0;n<3;n++){ // how tall a group stands depends on the zoom, so settle on both together
    const near=crowd(i,T,s).filter(G=>G.place&&pts.some(p=>Math.hypot(p[0]-G.p[0],p[1]-G.p[1])<.01)),side=Math.max(34,...near.map(G=>G.w/2+6));
    pt=Math.max(pts.length>1?112:78,...near.map(G=>G.h+(pts.length>1&&b-a>.05?57:14)));pb=30+Math.max(0,...near.map(G=>yard(i,G.place,T).reduce((a,r)=>a+r.h,0)));
    s=Math.min(max,(vw-2*Math.min(side,vw*.34))/Math.max(b-a,min),Math.max(70,h-roof()-pt-pb)/Math.max(d-c,min*.7));
  }
  if(slim()){const[t,n]=band();return clampCam({x:(a+b)/2,y:(c+d)/2-(pt-pb)/2/s+(H/2-t-n/2)/s,s},H)}
  return clampCam({x:(a+b)/2,y:(c+d)/2-(pt-pb+roof())/2/s,s},h);
}
let V=null; // the three shots of a step: where it starts, the whole road, where it ends
const spots=s=>Array.isArray(s.v)?s.v:words(s.v),l0=s=>spots(s).map(at);
function plan(i){
  const j=J[i],s=STEPS[i],a=viewH(false),b=viewH(true),uniq=l=>[...new Set(l)];
  if(!j.moves.length){if(s.gold)return{B:frame(l0(s),i,2,b+12,400)};const l=s.v?spots(s):[(s.e||[['hebron']])[0][0]];return{B:frame(l.map(at),i,2,b,l.length>1?400:reach(l[0])*1.12)}}
  const A=uniq(j.cam.map(w=>where(w,i,0).place)),B=uniq(j.cam.map(w=>where(w,i,2).place)),road=j.moves.filter(m=>m.who.some(w=>j.cam.includes(w)));
  if(s.fix){const B=frame(l0(s),i,1,b,s.z||400);return{A:B,M:B,B,stops:[]}}
  const M=frame(road.flatMap(m=>m.pts),i,.5,a,470,.24),tight=k=>Math.min(690,Math.max(reach(k),M.s*1.35));
  const lead=j.moves.filter(m=>m.who.includes(j.cam[0])),stops=lead.slice(1).map((m,q)=>[lead[q].b,m.a,tight(m.stops[0])]).filter(([x,y])=>y-x>.04);
  const e=s.v?l0(s):B.map(at);
  return{A:frame(A.map(at),i,0,a,Math.min(...A.map(tight))),M,B:frame(e,i,2,b,s.v?400:Math.min(...B.map(tight))),stops};
}
function follow(t){ // starts close, pulls back to show the road, dives in at each stop and at the end
  const{A,M,B,stops}=V,h=vh,P=J[cur].cam.map(w=>where(w,cur,t).p);
  let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const[x,y]of P){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)}
  let w=sm(t,0,.24)*(1-sm(t,.66,.97));for(const[x,y]of stops)w*=1-.86*sm(t,x-.13,x-.01)*(1-sm(t,y+.01,y+.13));
  const spread=Math.min((vw-110)/Math.max(b-a,.01),(h-roof()-150)/Math.max(d-c,.01)),keys=[[0,A.s],...stops.map(([x,y,z])=>[(x+y)/2,z]),[1,B.s]];
  let kn=0;while(kn<keys.length-2&&t>keys[kn+1][0])kn++;const[[t0,s0],[t1,s1]]=[keys[kn],keys[kn+1]],near=Math.min(Math.exp(lerp(Math.log(s0),Math.log(s1),sm(t,lerp(t0,t1,.25),lerp(t0,t1,.75)))),Math.max(spread,M.s));
  const s=Math.exp(lerp(Math.log(near),Math.log(Math.min(M.s,near)),w)),x=(a+b)/2,y=(c+d)/2;
  // near the ends, line up exactly with the opening and closing shots
  const lift=lerp((y-A.y)*A.s,(y-B.y)*B.s,sm(t,.3,.7)),e0=1-sm(t,0,.12),e1=sm(t,.9,1);
  let q={x:x+(M.x-x)*w*M.s/s,y:y-(1-w)*clamp(lift,-90-roof()/2,90+roof()/2)/s+(M.y-y)*w*M.s/s,s};
  const mix=(o,v)=>{q={x:lerp(q.x,o.x,v),y:lerp(q.y,o.y,v),s:Math.exp(lerp(Math.log(q.s),Math.log(o.s),v))}};mix(A,e0);mix(B,e1);
  return clampCam(q,h);
}
function flight(a,b){ // van Wijk's smooth zoom: rises over long hops, glides over short ones
  const r=1.3,w0=vw/a.s,w1=vw/b.s,dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy,d=Math.sqrt(d2);
  if(d<1e-4||d*a.s<4){const k=Math.log(w1/w0)/r;return{S:Math.abs(k),f:u=>({x:lerp(a.x,b.x,u),y:lerp(a.y,b.y,u),s:vw/(w0*Math.exp(r*k*u))})}}
  const b0=(w1*w1-w0*w0+r**4*d2)/(2*w0*r*r*d),b1=(w1*w1-w0*w0-r**4*d2)/(2*w1*r*r*d),r0=Math.log(Math.sqrt(b0*b0+1)-b0),r1=Math.log(Math.sqrt(b1*b1+1)-b1),S=(r1-r0)/r;
  return{S,f:v=>{const s=v*S,c=Math.cosh(r0),u=w0/(r*r*d)*(c*Math.tanh(r*s+r0)-Math.sinh(r0));return{x:a.x+u*dx,y:a.y+u*dy,s:vw/(w0*c/Math.cosh(r*s+r0))}}};
}
/* ---------- running a step ---------- */
function run(ms,f,done){
  cancelAnimationFrame(raf);const t0=performance.now();
  const go=n=>{const u=ms?clamp((n-t0)/ms,0,1):1;f(u);draw(n);if(u<1)raf=requestAnimationFrame(go);else done&&done()};raf=requestAnimationFrame(go);
}
function fly(to,done,fast){
  if(still.matches){cam=clampCam({...to});run(0,()=>{},done);return}
  const F=flight(cam,to);run(clamp(F.S*(fast?300:620),260,fast?800:2100),u=>{if(!moved)cam=F.f(ease(u))},done);
}
let tail=1500; // settling in, after the trip
function length(i){const s=STEPS[i],L=Math.max(0,...J[i].moves.map(m=>m.len));return s.ms||(!L?(s.die||s.l||s.up?3000:1500):i===iFire?9200:3600+Math.min(5200,L*430)+(V&&V.stops&&V.stops.length?1900:0))}
const toT=v=>{const t=v*(dur+tail);return t<dur?t/dur:Math.min(2,1+(t-dur)/tail)},toV=t=>(t<1?t*dur:dur+(t-1)*tail)/(dur+tail);
const dial=()=>{if(VO.on)return VO.dial();const v=toV(T);$('sl').value=Math.round(v*1000);ring(v)};
const calm=()=>T>=1||pinned||!!STEPS[cur].gold; // is the panel showing all its text?
const camAt=t=>J[cur].moves.length&&!STEPS[cur].fix&&t<1?follow(t):V.B;
const blend=(a,b,k)=>({x:lerp(a.x,b.x,k),y:lerp(a.y,b.y,k),s:Math.exp(lerp(Math.log(a.s),Math.log(b.s),k))});
function halt(){VO.stop();clearTimeout(hold);cancelAnimationFrame(raf);cancelAnimationFrame(gl);running=false;ico()}
function ended(){T=2;running=false;ico();dial();draw();if(playing){if(cur<STEPS.length-1&&onward)hold=setTimeout(()=>go(cur+1),3400+(s_(cur).length)*30);else setPlay(false)}}
function start(t0){ // run the scene from t0 to its end
  running=true;ico();const c0={...cam},b0=performance.now(),place=()=>{if(moved)return;const c=camAt(T);cam=t0>0?blend(c0,c,sm(performance.now()-b0,0,380)):{...c}};
  const rest=()=>{const a=Math.max(1,t0);sheet(true);run(tail*(2-a),u=>{T=lerp(a,2,u);place()},ended)};
  if(t0<1)run(dur*(1-t0),u=>{T=lerp(t0,1,u);place()},rest);else rest();
}
function resume(){moved=false;backTo();running=true;ico();if(T<.001)fly(V.A||V.B,()=>start(0));else start(T)}
// Going to another event by hand: once Veda has been played she reads each one you go to, even if she had finished the last one or was paused.
const turn=(i,on)=>{if(!on)setPlay(false);go(i,true,VO.on&&(VO.live||VO.heard))};
function go(i,anim=true,read=VO.on&&VO.live){
  halt();{const n=clamp(i,0,STEPS.length-1);from=n!==cur&&marks.some(m=>m.i===cur&&T>m.t0)?cur:-1;leftAt=performance.now();cur=n}moved=pinned=false;$('fit').hidden=true;closePop();
  if(spot&&!(spot in J[cur].start))spot=null;
  try{localStorage.setItem('journey-at',STEPS[cur].r)}catch(e){}
  card();named();V=plan(cur);dur=length(cur);tail=STEPS[cur].end||1500;warm();VO.lay();
  if(read){T=0;dial();sheet(!!STEPS[cur].gold);VO.speak(0);return}
  if(!anim||still.matches){T=2;dial();sheet(true);for(const w in off)delete off[w];fly(V.B,ended,true);return}
  T=0;dial();sheet(!!STEPS[cur].gold);hops=Math.round(dur/360);running=true;ico();fly(V.A||V.B,()=>start(0));
}
let gl=0,onward=true;try{onward=localStorage.getItem('journey-on')!=='0'}catch(e){}
// Steps: at the scene's own pace when it plays by itself, by the clock when Veda reads, and standing still while they wait.
const pace_=()=>VO.live?VO.step:Math.PI*hops*Math.min(1,T),lift=()=>VO.live?VO.lift:1;
function glide(){ // the view eases to wherever the slider points
  cancelAnimationFrame(gl);const f=()=>{if(running||VO.live)return;if(!moved&&!spot){const c=camAt(T),d=Math.hypot(c.x-cam.x,c.y-cam.y)*cam.s+Math.abs(Math.log(c.s/cam.s))*200;cam=still.matches||d<.6?{...c}:blend(cam,c,.3);if(d>=.6)gl=requestAnimationFrame(f)}draw()};gl=requestAnimationFrame(f);
}
function scrub(v){
  if(VO.on)return VO.scrub(v);
  setPlay(false);halt();if($('pop').hidden===false)closePop();T=toT(v);
  if(T>=1&&!pinned){pinned=true;sheet(true);V=plan(cur)}glide();
}
const s_=i=>STEPS[i].x+STEPS[i].k+STEPS[i].o+(STEPS[i].d||'');
/* ---------- the words below ---------- */
function milesOf(w){let s=0;for(const m of J[cur].moves)if(m.who.includes(w))for(let i=1;i<m.pts.length;i++){const[a,b]=[m.pts[i-1],m.pts[i]].map(p=>[p[0]/COS,-p[1]]);s+=Math.hypot((b[0]-a[0])*69.17*Math.cos((a[1]+b[1])/2*Math.PI/180),(b[1]-a[1])*68.9)}return s}
function span(lo,hi){ // days, said the way a person would
  const one=(a,b,u)=>a===b?(a===1?'a '+u:a+' '+u+'s'):a+' to '+b+' '+u+'s';
  if(hi<=1.3)return'a day';if(hi<=10)return one(Math.max(1,Math.round(lo)),Math.round(hi),'day');
  if(hi<=63)return one(Math.max(1,Math.round(lo/7)),Math.round(hi/7),'week');return one(Math.max(1,Math.round(lo/30)),Math.round(hi/30),'month');
}
function trip(){
  const s=STEPS[cur],j=J[cur];if(s.d)return s.d;if(!j.moves.length||s.fix)return'';
  const m=milesOf(j.cam[0]),q=m>200?50:m>40?10:5,n=Math.max(5,Math.round(m/q)*q),light=span(n/20,n/15),herd=span(n/10,n/6);
  return`Roughly ${n} miles. `+(j.moves[0].herd==='flock'||j.moves[0].herd==='wagon'?`About ${herd} with herds and tents, or ${light} traveling light.`:`About ${light}.`);
}
function card(){
  const s=STEPS[cur];$('h').textContent=s.t;$('ref').innerHTML=esc(s.r)+(s.st?`<span id="st"> · ${esc(s.st)}</span>`:'')+'<span id="now" aria-hidden="true"></span>';$('bg').hidden=!s.bg;$('body').textContent=s.x;
  const line=(id,l,v)=>{$(id).hidden=!v;$(id).innerHTML=v?`<b>${l}</b> ${esc(v)}`:''};
  line('trip','The trip',trip());line('stay',s.kl||'The stay',s.k);line('ages','Ages',s.o);
  $('txt').scrollTop=0;$('n').textContent=(cur+1)+' of '+STEPS.length;$('tl').textContent=`${cur+1} of ${STEPS.length} · ${s.t}`;$('tl').setAttribute('aria-label',`Event ${cur+1} of ${STEPS.length}, ${s.t}. Pick an event`);$('list').setAttribute('aria-label',`Scene ${cur+1} of ${STEPS.length}. Pick a scene`);$('prev').disabled=!cur;$('next').disabled=cur===STEPS.length-1;gauge();
}
function gauge(){ // how tall the panel is while they travel, and once they stop
  if(wide()){$('txt').style.height='';return}
  $('txt').classList.remove('long');chrome=$('card').offsetHeight-$('txt').offsetHeight;const cap=Math.max(130,Math.floor(H*.61)-chrome);full=$('in').offsetHeight;
  hR=Math.min(full,cap);hT=Math.min($('rest').offsetTop,cap);$('txt').classList.toggle('long',full>(own!==null&&!low?txtH(true):cap)+2);
}
function sheet(rest){
  $('card').classList.toggle('rest',rest||(own!==null&&!wide()));$('card').classList.toggle('low',low);
  if(!wide()){$('txt').style.height=txtH(rest)+'px';$('txt').classList.toggle('long',!low&&full>txtH(true)+2)}
}
function regrip(){$('grip').setAttribute('aria-expanded',!low);$('grip').setAttribute('aria-label',(low?'Show':'Hide')+' the text, or drag to resize it')}
let slid=false;
$('grip').onclick=()=>{if(slid){slid=false;return}if(!low&&own!==null&&own<$('body').offsetTop+20){own=null;try{localStorage.removeItem('journey-panel')}catch(e){}}else low=!low;regrip();gauge();sheet(calm());V=plan(cur);if(running||VO.live)return;if(!moved&&!spot)run(620,()=>{},()=>fly(camAt(T),null,true));else run(620,()=>{})};
function resize(h){ // the map follows the handle and keeps everyone in view
  low=false;own=clamp(h,0,most());gauge();sheet(calm());vh=viewH(calm());V=plan(cur);if(moved||spot)cam=clampCam({...cam});else if(!running&&!VO.live)cam={...camAt(T)};draw();
}
function settleOn(){ // once all the text shows, the height goes back to automatic
  if(own!==null&&hR>=full&&own>full-12)own=null;try{own===null?localStorage.removeItem('journey-panel'):localStorage.setItem('journey-panel',Math.round(own))}catch(e){}
  $('card').classList.remove('snap');regrip();gauge();sheet(calm());V=plan(cur);if(!running&&!VO.live&&!moved&&!spot)fly(camAt(T),null,true);else again();
}
for(const el of[$('grip'),$('h'),$('ref')]){let y0=null,x0=0,h0=0,on=false,want=0,q=0;
  el.addEventListener('pointerdown',e=>{if(wide()||e.button)return;y0=e.clientY;x0=e.clientX;h0=$('txt').offsetHeight;on=false;slid=false});
  el.addEventListener('pointermove',e=>{if(y0===null)return;const dy=e.clientY-y0;
    if(!on){if(Math.abs(dy)<5||Math.abs(e.clientX-x0)>Math.abs(dy))return;on=slid=true;y0=e.clientY;closePop();$('card').classList.add('snap');try{el.setPointerCapture(e.pointerId)}catch(x){}}
    want=h0-(e.clientY-y0);if(!q)q=requestAnimationFrame(()=>{q=0;if(on)resize(want)})});
  const end=()=>{if(on){cancelAnimationFrame(q);q=0;resize(want);settleOn();if(el!==$('grip'))slid=false}y0=null;on=false};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end)}
$('grip').addEventListener('keydown',e=>{const d=e.key==='ArrowUp'?40:e.key==='ArrowDown'?-40:0;if(d&&!wide()){e.preventDefault();resize($('txt').offsetHeight+d);settleOn()}});
/* ---------- buttons ---------- */
const ICO={p:'<svg viewBox="0 0 24 24"><path d="M7 4.500v15l12-7.500z"/></svg>',s:'<svg viewBox="0 0 24 24"><path d="M6.500 5h4v14h-4zM13.500 5h4v14h-4z"/></svg>'};
// Around the small player's play button: how far the event has come.
const RING='<svg class="rg" viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="26.500"/><circle id="rp" cx="29" cy="29" r="26.500" transform="rotate(-90 29 29)"/></svg>';let come=0;function ring(p=come){come=clamp(p,0,1);const e=$('rp');if(e){e.style.strokeDasharray=(come*166.504).toFixed(1)+' 170';e.style.opacity=come>.002?1:0}}
function ico(){const v=VO.on?VO.live:playing||running,w=VO.on&&VO.wait&&VO.way?.(),h=w?TAPE.fill:v?ICO.s:ICO.p,b=$('play');if(w){b.style.setProperty('--p',w.p.toFixed(3));clearTimeout(ico.t);ico.t=setTimeout(ico,160)}if(w?.weak){VO.tell(w.say);ico.w=true}else if(ico.w){VO.tell('');ico.w=false}if(b.dataset.h!==h){b.dataset.h=h;b.innerHTML=h+RING;ring()}b.setAttribute('aria-label',v?'Pause':VO.on?VO.name()+' reads '+STEPS[cur].r:T>=2?onward?'Play on from the next event':'Play this event again':'Play')}
function setPlay(v){playing=v;clearTimeout(hold);ico()}
$('play').onclick=()=>{if(VO.on)return VO.press();if(playing||running){setPlay(false);if(running)halt()}else{setPlay(true);if(T<2)resume();else go(!onward?cur:cur===STEPS.length-1?0:cur+1)}};
$('prev').onclick=()=>turn(cur-1);$('next').onclick=()=>turn(cur+1);
$('sl').oninput=e=>{scrub(+e.target.value/1000);e.target.setAttribute('aria-valuetext',VO.on?$('t0').textContent+' of '+$('t1').textContent:Math.round(e.target.value/10)+' percent through this event')};
const PART=[[0,'Abraham'],[24,'Isaac'],[27,'Jacob'],[37,'Joseph']];
$('list').onclick=()=>{let p=-1;setPlay(false);
  pop('<h3>Scenes</h3><div id="sc">'+STEPS.map((s,i)=>{const c=parseInt(s.r.slice(8)),q=PART.findLastIndex(o=>c>=o[0]),h=q>p?`<h4>${PART[p=q][1]}</h4>`:'';return h+`<button data-i="${i}"${i===cur?' class="on" aria-current="true"':''}><i>${i+1}</i><span>${esc(s.t)}<small>${esc(s.r)}</small></span></button>`}).join('')+'</div>');
  tall();const on=$('sc').querySelector('.on');$('pop').scrollTop=Math.max(0,on.offsetTop-$('pop').clientHeight*.4);
  $('sc').onclick=e=>{const b=e.target.closest('button');if(b)turn(+b.dataset.i,true)}};
addEventListener('keydown',e=>{if(e.target===$('sl')||CLIP.open&&e.key!=='Escape')return;if(e.key==='ArrowRight')turn(cur+1);if(e.key==='ArrowLeft')turn(cur-1);if(e.key==='Escape'){if(CLIP.open)CLIP.close();else closePop()}});
{let x0=null,y0;const c=$('txt');c.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
 c.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;
  if(Math.abs(dx)>50&&Math.abs(dx)>2*Math.abs(dy)){setPlay(false);if(dx<0&&cur<STEPS.length-1)turn(cur+1);if(dx>0&&cur)turn(cur-1)}})}
function backTo(){$('fit').hidden=!(moved||spot);$('fit').lastElementChild.textContent=spot?'Show everyone':'Recenter'}
$('fit').onclick=()=>{moved=false;spot=null;backTo();V=plan(cur);if(running)resume();else if(VO.live)again();else fly(camAt(T),null,true)};
function light(w){ // follow one person's whole road so far
  setPlay(false);halt();T=2;dial();sheet(true);spot=spot===w?null:w;moved=false;closePop();backTo();V=plan(cur);
  if(!spot){fly(V.B,null,true);return}
  const p=[];for(let i=0;i<=cur;i++)for(const m of J[i].moves)if(m.who.includes(w))p.push(...m.pts);
  if(!p.length)p.push(at(J[cur].end[w]||J[cur].stones.find(o=>o.w===w)?.place||'hebron'));fly(frame(p,cur,2,viewH(true),reach('hebron'),.6),null,true);
}
/* ---------- popovers ---------- */
function closePop(){$('pop').hidden=true;openPlace=null;VO.back()}
function tall(){const p=$('pop');if(!wide()){p.style.bottom='12px';p.style.maxHeight=Math.max(240,H-36)+'px'}}
function pop(html){$('pop').dataset.k='';$('pop').innerHTML='<button class="x" aria-label="Close"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'+html;$('pop').style.bottom=wide()?'':(H-vh+12)+'px';$('pop').style.maxHeight=Math.max(190,vh-28-(slim()?0:roof()+(inset.x||0)-6))+'px';$('pop').hidden=false;$('pop').scrollTop=0;$('pop').querySelector('.x').onclick=()=>{closePop();draw()}}
function markPop(n){const m=marks[n];openPlace=null;
  pop(`<h3>${esc(m.title)}</h3><p><b>Built by</b> ${esc(m.by||m.name)}</p><p><b>When</b> ${esc(m.when)} ${esc(m.year)}.</p><p><b>${esc(m.ref)}</b> ${esc(m.why)}</p><p class="fine">Ages come from Genesis. Years count back from Solomon’s temple (1 Kings 6:1, Exodus 12:40). Other counts land up to about 200 years later.</p>`);draw()}
function placePop(k){
  const p=PLACES[k],same=Object.keys(PLACES).filter(q=>PLACES[q][0]===p[0]&&PLACES[q][1]===p[1]),ev=[];
  for(let i=0;i<=cur;i++)for(const e of STEPS[i].e||[])if(same.includes(e[0])&&!(STEPS[i].mk&&/altar/i.test(e[2])))ev.push(e[2]); // altars have their own rows below
  openPlace=k;pop(`<h3>${esc(p[2])}</h3><p>${p[3]?'':'<b>Spot is approximate.</b> '}${esc(p[4])}</p>${ev.length?'<ul>'+ev.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>':''}${k==='salem'&&cur>=iSalem?'<button class="more" id="mel">Read: Bread and wine in Salem</button>':''}${J[cur].marks.filter(m=>same.includes(m.place)&&(m.i<cur||T>=m.t1)).map(m=>`<button class="mkb" data-m="${m.n}"><i>i</i>${esc(m.title)}</button>`).join('')}`);draw();
  $('pop').querySelectorAll('.mkb').forEach(b=>b.onclick=()=>markPop(+b.dataset.m));
  if($('mel'))$('mel').onclick=()=>{const b=STEPS[iSalem].bg,i=b.findIndex(q=>q[0]==='#');pop(`<h3>${esc(b[i][1])}</h3><p>${esc(STEPS[iSalem].r)}. Each note says how sure it is.</p>${notes(b.slice(i+1))}`);tall()};
}
const SURE={g:'The Bible says',h:'Solid history',l:'Likely',q:'A guess',n:'Not found'};
const notes=l=>l.map(([k,x])=>k==='#'?`<h4>${esc(x)}</h4>`:`<p class="nt"><b class="s-${k}">${SURE[k]}</b>${esc(x)}</p>`).join('');
$('bg').onclick=()=>{const s=STEPS[cur];if(!$('pop').hidden&&$('pop').dataset.k==='bg'){closePop();return}setPlay(false);VO.hush();pop(`<h3>Background</h3><p>${esc(s.t)}, ${esc(s.r)}. Each note says how sure it is.</p>${s.bg.some(q=>q[0]==='#')?`<button class="more" id="jump">${esc(s.bg.find(q=>q[0]==='#')[1])}</button>`:''}${notes(s.bg)}`);$('pop').dataset.k='bg';tall();
  if($('jump'))$('jump').onclick=()=>{const p=$('pop'),h=p.querySelector('h4');p.scrollTo({top:h.offsetTop-6,behavior:still.matches?'auto':'smooth'})}};
$('who').onclick=()=>{
  const j=J[cur],dead=new Set(j.stones.map(o=>o.w)),rank=w=>dead.has(w)?2:w in j.end&&!(w in(STEPS[cur].leave||{}))?0:1;
  const l=j.seen.slice().sort((a,b)=>rank(a)-rank(b));
  pop('<h3>People so far</h3><p>Tap a name to see their whole path.</p><div id="cast">'+l.map(w=>{const gray=dead.has(w);
    return`<button data-w="${w}"${gray?' class="gone"':''}><canvas data-p="${w}" data-g="${gray?1:0}" width="102" height="156"></canvas><span>${esc(nameOf(w,cur))}<small>${gray?'Died':rank(w)?'Earlier in the story':'Here now'}</small></span></button>`}).join('')+'</div>');
  $('cast').querySelectorAll('canvas').forEach(c=>man(c.getContext('2d'),kindOf(c.dataset.p,cur,2),+c.dataset.g?'dead':hue(c.dataset.p),51,136,['trio','duo'].includes(PEOPLE[c.dataset.p][2])?27:33));
  $('cast').onclick=e=>{const b=e.target.closest('button');if(b)light(b.dataset.w)}};
$('info').onclick=()=>pop(`<h3>About this map</h3>
<p><b>The pieces.</b> When people are together and you zoom out, they gather on one platform, and its pin marks the exact spot. Kings and queens are the patriarchs and their wives. A king with a plain ball on his crown rules somewhere else. Each has one color. When someone dies, the piece goes gray and falls behind a headstone. When God speaks or appears, the place glows. Genesis 18 is the one time He has a piece: He comes to Abraham as one of three men, so all three start alike in white, and when the text names Him (18:10) He becomes the tall one with the flame. The other two are the angels who go on to Sodom. Tap a piece, or use the people button above the title, to see one person’s whole path.</p>
<p><b>Getting around.</b> The gold button plays the event you are in, and the slider runs through it, forward or back. The arrows change events, and the number above the title lists all of them. “Play on” goes from event to event to the end. Tap it to stop after each one.</p>${VO.can()?`<p><b>${esc(VO.name())}.</b> She reads the verses of each event, and the pieces move when the words do. Turn her off for a quick, silent run.</p>`:''}
<p><b>The text panel.</b> Slide the handle above the title up or down to set its height. Tap it to hide the text or bring it back.</p>
<p><b>The four kings.</b> Genesis 14 plays out in six steps. Tap Background on each one for the history, with a label for how sure each note is. Gold beads are tribute, crossed swords mark a people the kings beat, and the black pools are tar. The south end of the Dead Sea is drained for these steps because Genesis 14:3 says the valley is “the Salt Sea.”</p>
<p><b>Altars and stones.</b> Each goes up in the scene where it was built. Tap the gold i beside it for who built it, when and why. In later scenes, tap the place name for the same notes. Genesis rarely describes the building, so the shape, the wood and the fire are ours.</p>
<p><b>Ages.</b> “Given” means Genesis states it. “Worked out” means added up from ages it states. Jacob’s come from counting back: he is 130 when Joseph is 39 (41:46, 45:6, 47:9).</p>
<p><b>Trips.</b> Genesis names the stops, not the roads, so every path is a likely route. Times assume 15 to 20 miles a day traveling light and 6 to 10 with herds.</p>
<p><b>The land.</b> Hills and coasts are real, painted from European Space Agency elevation data (© DLR/ESA, Copernicus DEM GLO-90), with rivers and land colors from Natural Earth. Modern dam lakes and the Suez Canal are left off, and the Dead Sea is fuller than today’s. The Persian Gulf reached closer to Ur back then; this shows today’s shore.</p>
<p><b>The green</b> is a careful guess, with more woods than today. The Jordan plain is green because Genesis 13:10 says so, and burns in Genesis 19. Trees, fields, herds, ships and buildings are for flavor, not from records.</p>
<p><b>A filled dot</b> is an agreed or traditional site. <b>A hollow dot</b> is debated, a region, or never named. Tap any dot for details. Bible wording is from the Berean Standard Bible.</p>`);

/* ---------- pictures of the land, sharper as you get closer ---------- */
let ter=null,burnt=null,vale=null,valeA=0;const VALE=[35.2,35.75,30.85,31.65];const TILES=new Map();let tick=0,ask=0;
const again=()=>{if(!ask)ask=requestAnimationFrame(n=>{ask=0;draw(n)})};
const load=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>(i.decode?i.decode().catch(()=>{}):Promise.resolve()).then(()=>ok(i));i.onerror=no;i.src=u});
function tile(k){let t=TILES.get(k);if(!t){t={im:null,at:0,use:0};TILES.set(k,t);load('t/'+k+'.jpg').then(i=>{t.im=i;t.at=performance.now();again()}).catch(()=>{t.bad=1});
    if(TILES.size>64){const o=[...TILES].filter(([,v])=>v.use<tick-2).sort((a,b)=>a[1].use-b[1].use).slice(0,TILES.size-52);o.forEach(([q])=>TILES.delete(q))}}
  t.use=tick;return t}
const LAYER={1:[2,30,48,28,38,(x,y)=>`1_${x}_${y}`],2:[.5,33.5,36.5,30,34,(x,y)=>`2_${Math.round(x*10)}_${Math.round(y*10)}`]};
function each(n,c,w,h,f){const[d,a,b,lo,hi,key]=LAYER[n],k=c.s,L=(c.x-w/2/k)/COS,R=(c.x+w/2/k)/COS,B=-(c.y+h/2/k),Tp=-(c.y-h/2/k);
  for(let x=Math.max(a,Math.floor(L/d)*d);x<Math.min(b,R);x+=d)for(let y=Math.max(lo,Math.floor(B/d)*d);y<Math.min(hi,Tp);y+=d)f(key(x,y),x,y,d)}
const need=(n,k)=>k*COS*dpr>(n===1?135:470);
function warm(){tick++;for(const c of[V.B,V.A,V.M])if(c)for(const n of[1,2])if(need(n,c.s))each(n,c,vw,viewH(false),k=>tile(k))}
function land(){
  const k=cam.s,px=v=>Math.round(v*dpr)/dpr,X=lo=>px((lo*COS-cam.x)*k+vw/2),Y=la=>px((-la-cam.y)*k+vh/2);tick++;let fresh=false;
  g.fillStyle='#174f6b';g.fillRect(0,0,vw,vh);g.imageSmoothingQuality='high';
  g.drawImage(ter,X(TER[0]),Y(TER[3]),X(TER[1])-X(TER[0]),Y(TER[2])-Y(TER[3]));
  for(const n of[1,2])if(need(n,k))each(n,cam,vw,vh,(key,x,y,d)=>{const t=tile(key);if(!t.im)return;const a=clamp((performance.now()-t.at)/260,0,1);if(a<1)fresh=true;
    g.globalAlpha=a;g.drawImage(t.im,X(x),Y(y+d),X(x+d)-X(x),Y(y)-Y(y+d))});
  g.globalAlpha=1;{const to=STEPS[cur].st?1:0;if(valeA!==to){valeA=still.matches?to:clamp(valeA+Math.sign(to-valeA)*.035,0,1);fresh=true}}
  const f=cur>iFire?1:cur<iFire?0:clamp((T-.45)/.32,0,1);
  if(burnt&&f){g.globalAlpha=f;g.drawImage(burnt,X(BURN[0]),Y(BURN[3]),X(BURN[1])-X(BURN[0]),Y(BURN[2])-Y(BURN[3]));g.globalAlpha=1}
  if(vale&&valeA>0){g.globalAlpha=valeA;g.drawImage(vale,X(VALE[0]),Y(VALE[3]),X(VALE[1])-X(VALE[0]),Y(VALE[2])-Y(VALE[3]));g.globalAlpha=1}
  if(fresh)again();return f;
}
const S=p=>[(p[0]-cam.x)*cam.s+vw/2,(p[1]-cam.y)*cam.s+vh/2];
const LV=[0,48,90,165,300],SIZE={o:27,c:25,p:26,s:23,m:23,b:13,w:26,h:24};
const MARKS=[['zig',46.103,30.99,42,18],['pyr',31.02,29.95,46,18],['zig',44.42,32.56,36,30],['city',43.15,36.38,32,30],['city',39.03,36.88,38,18],['city',36.3,33.53,34,45],['city',35.282,32.224,34,120],['city',35.234,31.787,32,150],['city',35.53,31.145,36,60,1],['city',35.652,33.259,30,120],['ship',33.4,32.35,30,40],['ship',32.2,33.6,32,18],['ship',34.0,31.95,30,150],['ship',29.6,33.0,30,30],['ship',49.9,28.3,30,24]];
function stamp(c,x,y,w,a=1,flip){const h=w*c.h/c.w;g.globalAlpha=a;if(flip){g.save();g.translate(x,0);g.scale(-1,1);g.drawImage(c,-w/2,y-h+2,w,h);g.restore()}else g.drawImage(c,x-w/2,y-h+2,w,h);g.globalAlpha=1}
function scenery(k,fire){
  const z=clamp(.5+k/330,.72,1.4);
  for(const[lo,la,q,lv]of SCENERY){
    const a=clamp((k-LV[lv]*.8)/(LV[lv]*.2+.01),0,1);if(a<=0)continue;
    const x=(lo*COS-cam.x)*k+vw/2,y=(-la-cam.y)*k+vh/2;if(x<-24||y<-20||x>vw+24||y>vh+28)continue;
    let f=1;if(fire&&lo>35.3&&lo<35.75&&la<32.1&&la>30.8&&q==='p')f=1-fire;if(f<=0)continue;
    stamp(ART.S[q],x,y,SIZE[q]*z,a*f*(q==='w'?.8:.97));
  }
  for(const[q,lo,la,w,mn,sod]of MARKS){if(k<mn)continue;const x=(lo*COS-cam.x)*k+vw/2,y=(-la-cam.y)*k+vh/2;if(x<-60||y<-10||x>vw+60||y>vh+50)continue;
    if(sod){if(fire<1)stamp(ART.S.city,x,y,w*z,1-fire);if(fire&&k>110)stamp(ART.S.ruin,x+5,y+3,w*z*.85,fire)}else stamp(ART.S[q],x,y,w*z)}
}
function flames(){ // fire from heaven on Sodom and Gomorrah
  if(cur!==iFire||T<.42||T>=1.25)return;later();const u=(T-.42)/.83,ph=still.matches?u:performance.now()/8700,hot=Math.sin(Math.PI*clamp(u,0,1)),[x,y]=S(W(35.53,31.135)),z=clamp(cam.s/260,.7,1.7);
  g.save();g.globalCompositeOperation='lighter';
  for(const[dx,dy,R]of[[0,0,95],[-30,38,64],[8,-80,64]]){const a=x+dx*z,b=y+dy*z,r=R*z,q=g.createRadialGradient(a,b,0,a,b,r);q.addColorStop(0,`rgba(255,130,30,${.5*hot})`);q.addColorStop(.4,`rgba(220,60,10,${.22*hot})`);q.addColorStop(1,'rgba(160,20,0,0)');g.fillStyle=q;g.fillRect(a-r,b-r,2*r,2*r)}
  for(let i=0;i<30;i++){const r=(i*.618)%1,v=(ph*4+i*.37)%1,px=x+(r-.5)*190*z,py=y-215*z+v*(190+((i*7)%5)*16)*z,L=(26+v*20)*z,o=hot*(.3+.7*v);
    const q=g.createLinearGradient(px+L*.38,py-L,px,py);q.addColorStop(0,'rgba(255,90,10,0)');q.addColorStop(.75,`rgba(255,120,25,${.75*o})`);q.addColorStop(1,`rgba(255,226,140,${o})`);g.strokeStyle=q;g.lineCap='round';g.lineWidth=(1.500+v*2)*z;g.beginPath();g.moveTo(px+L*.38,py-L);g.lineTo(px,py);g.stroke()}
  g.restore();
  // the plain burning
  const BURNING=[[35.45,31.0],[35.52,31.02],[35.42,30.93],[35.48,30.93],[35.55,31.09],[35.55,31.2],[35.53,31.27],[35.40,31.05],[35.39,31.17],[35.47,30.86],[35.52,31.83],[35.58,31.88],[35.49,31.92],[35.55,31.97]];
  BURNING.forEach(([lo,la],i)=>{const[a,b]=S(W(lo,la)),f=hot*sm(u,.12+i*.018,.3+i*.018);if(f<=0)return;const fl=.8+.2*Math.sin(ph*95+i*2.1),h=22*z*fl*f,w=8.500*z*(.9+.1*Math.cos(ph*70+i)),sw=Math.sin(ph*48+i)*3*z;
    const q=g.createRadialGradient(a,b,0,a,b,30*z);q.addColorStop(0,`rgba(255,140,30,${.5*f})`);q.addColorStop(1,'rgba(255,90,0,0)');g.fillStyle=q;g.fillRect(a-30*z,b-30*z,60*z,60*z);
    for(const[k,c]of[[1,'#d6400f'],[.7,'#ff8a1f'],[.4,'#ffe08a']]){g.globalAlpha=f;g.fillStyle=c;g.beginPath();g.moveTo(a-w*k,b);g.bezierCurveTo(a-w*k*1.200,b-h*k*.5,a-w*k*.2+sw*k,b-h*k*.55,a+sw*k,b-h*k);g.bezierCurveTo(a+w*k*.3+sw*k,b-h*k*.5,a+w*k*1.250,b-h*k*.45,a+w*k,b);g.quadraticCurveTo(a,b+3*z*k,a-w*k,b);g.fill()}g.globalAlpha=1});
  // smoke like a furnace (19:28)
  for(let i=0;i<16;i++){const v=(ph*1.3+i/16)%1,R=(20+v*52)*z,a=x+(Math.sin(i*2.3+v*2)*22+v*46-10)*z,b=y-(6+v*170)*z,o=.42*hot*Math.min(1,v*5)*(1-v),q=g.createRadialGradient(a,b,0,a,b,R);q.addColorStop(0,`rgba(46,38,34,${o})`);q.addColorStop(.6,`rgba(60,50,46,${o*.5})`);q.addColorStop(1,'rgba(70,60,56,0)');g.fillStyle=q;g.fillRect(a-R,b-R,2*R,2*R)}
}
/* clouds sit above the land, so they slide past faster than the ground when the view pulls back */
const CL=[[31.2,34.6,0,1],[34.2,29.2,1,.9],[37.6,31.2,2,1.15],[40.6,33.0,0,1.2],[43.6,30.2,1,1],[41.6,37.6,2,1.1],[36.6,35.6,1,.8],[46.8,33.8,0,1],[33.0,31.9,2,.8],[38.6,28.4,0,1.1],[29.2,31.2,1,.9],[45.2,36.6,2,1]];
function clouds(n,groups){
  const a=(1-sm(cam.s,60,190))*(STEPS[cur].only?.4:1);if(a<=.02)return;const dr=(n/1000*.012)%3;
  for(const[lo,la,v,z]of CL){const[x0,y0]=S(W(lo+dr,la)),w=230*z*clamp(cam.s/60,.75,2.2),h=w*200/360,sx=x0+w*.10,sy=y0+w*.17;
    const x=vw/2+(x0-vw/2)*1.22,y=vh/2+(y0-vh/2)*1.22;if(x<-w||x>vw+w||y<-h||y>vh+h)continue;
    let f=1;for(const G of groups)f=Math.min(f,sm(Math.hypot(x-G.x,(y-G.y+40)*1.3),w*.42,w*.85));if(f<=0)continue;
    g.globalAlpha=.5*a*f;g.drawImage(ART.clouds[v][1],sx-w/2,sy-h/2,w,h);g.globalAlpha=.72*a*f;g.drawImage(ART.clouds[v][0],x-w/2,y-h/2,w,h)}
  g.globalAlpha=1;
}
/* ---------- roads and streaks ---------- */
function strand(m,upto,col){
  const p=[];for(let i=0;i<m.pts.length;i++){if(m.d[i]>upto){p.push(S(pointAt(m,upto/m.len)));break}p.push(S(m.pts[i]))}if(p.length<2)return;
  g.beginPath();p.forEach((q,i)=>g[i?'lineTo':'moveTo'](...q));g.lineCap=g.lineJoin='round';g.lineWidth=5;g.strokeStyle='#fff6e6';g.stroke();g.lineWidth=3;g.strokeStyle=col;g.stroke();
}
function streak(m,u,col,dx,f){ // one tapering ribbon that melts away behind a piece
  const len=Math.min(u*m.len,clamp(m.len*.5,130/cam.s,250/cam.s));if(len*cam.s<3)return;const n=36,P=[];
  for(let i=0;i<=n;i++){const[x,y]=S(pointAt(m,(u*m.len-len+len*i/n)/m.len));P.push([x+dx,y])}
  const a=P[0],b=P[n],grad=(c,o)=>{const q=g.createLinearGradient(a[0],a[1],b[0]+.01,b[1]);q.addColorStop(0,c+'00');q.addColorStop(.45,c+Math.round(o*110).toString(16).padStart(2,'0'));q.addColorStop(1,c+Math.round(o*235).toString(16).padStart(2,'0'));return q};
  for(const[w,c,o]of[[13*small(cam.s),'#fff1c4',.30],[5.200*small(cam.s),col,1]]){const L=[],R=[];
    for(let i=0;i<=n;i++){const p=P[Math.max(0,i-1)],q=P[Math.min(n,i+1)],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,h=w/2*Math.sqrt(i/n),nx=-(q[1]-p[1])/l*h,ny=(q[0]-p[0])/l*h;L.push([P[i][0]+nx,P[i][1]+ny]);R.push([P[i][0]-nx,P[i][1]-ny])}
    g.globalAlpha=f;g.fillStyle=grad(c,o);g.beginPath();L.forEach((q,i)=>g[i?'lineTo':'moveTo'](...q));g.arc(P[n][0],P[n][1],w/2,0,7);R.reverse().forEach(q=>g.lineTo(...q));g.closePath();g.fill()}
  g.globalAlpha=1;
}
const HERD={flock:['s','donkey','s'],camel:['m','m','m'],donkey:['donkey','donkey'],wagon:['wagon','wagon'],men:['men','men']},HW={s:25,donkey:23,m:26,wagon:36,men:27};
function herds(groups){
  for(const m of J[cur].moves){if(!m.herd||(spot&&!m.who.includes(spot)))continue;const t=Math.min(1,T),u=prog(m,t);if(u<=0||t<m.a)continue;
    const f=T>m.b?1-clamp((T-m.b)/(m.b<1?.12:.4),0,1):1,x=u*m.len,vis=sm(x*cam.s,14,60)*f;if(vis<=0)continue;
    const[hx,hy]=S(pointAt(m,u)),[bx,by]=S(pointAt(m,Math.max(0,x-14/cam.s)/m.len)),l=Math.hypot(hx-bx,hy-by)||1,G=groups.find(G=>G.m===m),half=G?G.pw/2:30,gz=small(cam.s);
    let d=18+Math.abs(hx-bx)/l*(half-6)+Math.max(0,(by-hy)/l)*6;const flip=hx<bx;
    HERD[m.herd].forEach((q,n)=>{const back=x-d/cam.s;if(back>0){const[a,b]=S(pointAt(m,back/m.len));stamp(ART.S[q],a,b+3-Math.abs(Math.sin(pace_()+n))*1.5*lift(),HW[q]*1.05*gz,vis,flip)}d+=(q==='wagon'?38:27)*gz});
  }
}
/* ---------- Genesis 14: tribute, raid, tar, night ---------- */
const GOLD={};
function goldRoad(i){if(GOLD[i])return GOLD[i];const st=words(STEPS[i].gold.p);let p=[];for(let k=1;k<st.length;k++)p=p.concat(leg(st[k-1],st[k]).slice(k>1?1:0));const d=measure(p);return GOLD[i]={pts:p,d,len:d[d.length-1]}}
function tribute(){ // gold flows to Elam for twelve years, then the last of it goes by and the road stays empty
  const q=STEPS[cur].gold;if(!q)return;const m=goldRoad(cur),t=Math.min(T,2),a=sm(t,.03,.12);if(a<=0)return;
  const flow=.34,tail=clamp((t-q.cut)/flow,0,1.2),head=clamp((t-.03)/flow,0,1);if(tail>=1&&T>=1.2)return;if(T<2)later();
  g.lineCap=g.lineJoin='round';
  for(const[w,c]of[[7,'#ffd96626'],[2.200,'#ffe08a70']]){g.beginPath();let on=false;for(let k=0;k<=90;k++){const u=k/90;if(u<tail||u>head)continue;const[x,y]=S(pointAt(m,u));g[on?'lineTo':'moveTo'](x,y);on=true}g.lineWidth=w;g.strokeStyle=c;g.stroke()}
  const n=26;for(let k=0;k<n;k++){const u=((still.matches?t/flow:performance.now()/3200)+k/n)%1;if(u<tail||u>head)continue;const[x,y]=S(pointAt(m,u)),e=Math.min(1,u*14,(1-u)*14),r=3.400*e;
    g.fillStyle='#3a240866';g.beginPath();g.ellipse(x+1.500,y+2,r,r*.7,0,0,7);g.fill();const f=g.createRadialGradient(x-1.200,y-1.600,.2,x,y,r+.4);f.addColorStop(0,'#fffbe0');f.addColorStop(.45,'#ffd447');f.addColorStop(1,'#a8690c');g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
}
function swords(x,y,z=1){for(const f of[-1,1]){g.save();g.translate(x,y);g.scale(f*z,z);g.rotate(.78);g.lineCap='round';g.strokeStyle='#2a0f0a';g.lineWidth=4.200;g.beginPath();g.moveTo(0,-8);g.lineTo(0,7);g.stroke();g.strokeStyle='#f7f3ea';g.lineWidth=2;g.beginPath();g.moveTo(0,-8);g.lineTo(0,3.500);g.stroke();g.strokeStyle='#d9a441';g.lineWidth=2;g.beginPath();g.moveTo(-3.200,3.800);g.lineTo(3.200,3.800);g.moveTo(0,4);g.lineTo(0,7);g.stroke();g.restore()}}
let BEAT=null;
function beaten(k){ // has the raid reached this place yet?
  const s=STEPS[cur];if(!s.beat||!(k in s.beat)||!s.beat[k])return 0;
  if(!BEAT||BEAT.i!==cur){BEAT={i:cur,t:{}};const m=J[cur].moves[0];for(const p in s.beat){let b=0,bd=9;for(let u=0;u<=1.0001;u+=.004){const[x,y]=pointAt(m,u),q=at(p),d=Math.hypot(x-q[0],y-q[1]);if(d<bd-1e-6){bd=d;b=u}}BEAT.t[p]=b}}
  const m=J[cur].moves[0],u=T>=1?1.05:prog(m,T);return clamp((u-BEAT.t[k])/.03+.4,0,1);
}
const TAR=[[35.49,30.99,20],[35.375,30.895,20],[35.43,31.0,9],[35.40,31.055,11],[35.455,30.915,10],[35.47,31.17,9],[35.415,31.19,8],[35.375,31.0,9],[35.43,31.115,8],[35.50,31.225,7],[35.35,30.965,8]];
function tar(front){ // glossy black pools; the near rim is drawn again over anything stuck in them
  if(valeA<=0||cam.s<230)return;const a=valeA*sm(cam.s,230,330),z=clamp(cam.s/600,.5,1.150);
  TAR.forEach(([lo,la,r],i)=>{const big=i<2;if(front&&!(big&&STEPS[cur].sink))return;const[x,y]=S(W(lo,la)),R=r*z*(big?1.150:1),ry=R*.42;if(x<-40||x>vw+40||y<-30||y>vh+30)return;g.globalAlpha=a;
    if(front){const f=g.createLinearGradient(0,y,0,y+ry);f.addColorStop(0,'#17120f');f.addColorStop(1,'#060403');g.fillStyle=f;g.beginPath();g.ellipse(x,y+1.500,R*.62,ry*.74,0,0,Math.PI);g.ellipse(x,y+1.500,R*.62,ry*.18,0,Math.PI,0,false);g.fill();g.strokeStyle='#8d827655';g.lineWidth=1;g.beginPath();g.ellipse(x,y+1.500,R*.62,ry*.18,0,.3,Math.PI-.3);g.stroke()}
    else{g.fillStyle='#5b4a2c88';g.beginPath();g.ellipse(x,y+1.500,R*1.180,ry*1.220,0,0,7);g.fill();const f=g.createRadialGradient(x-R*.3,y-ry*.5,1,x,y,R);f.addColorStop(0,'#4b443e');f.addColorStop(.35,'#1d1815');f.addColorStop(1,'#080605');g.fillStyle=f;g.beginPath();for(let k=0;k<=18;k++){const q=k/18*Math.PI*2,w=1+.09*Math.sin(q*3+i*2)+.05*Math.sin(q*5+i);g[k?'lineTo':'moveTo'](x+Math.cos(q)*R*w,y+Math.sin(q)*ry*w)}g.closePath();g.fill();
      g.strokeStyle='#d8e2e655';g.lineWidth=1.400;g.beginPath();g.ellipse(x-R*.12,y-ry*.2,R*.55,ry*.42,0,3.5,4.9);g.stroke();
      const b=(performance.now()/1900+i*.37)%1;if(!still.matches){g.globalAlpha=a*(1-b)*.8;g.strokeStyle='#8f8478';g.lineWidth=1;g.beginPath();g.ellipse(x+R*.35*Math.sin(i*4),y+ry*.2,1+b*4*z,(1+b*4*z)*.5,0,0,7);g.stroke()}}
    g.globalAlpha=1})}
function clash(){ // dust and sparks where the lines meet
  const q=STEPS[cur].clash;if(!q||T<q[2]||T>q[3]+.12)return;const a=S(at(q[0])),b=S(at(q[1])),u=(T-q[2])/(q[3]-q[2]),ph=still.matches?u:performance.now()/2700,hot=sm(u,0,.15)*(1-sm(u,.85,1.3)),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2-12;
  for(let i=0;i<13;i++){const v=(ph*3+i*.381)%1,p=i*2.399,r=(12+34*v),X=x+Math.cos(p)*r*1.200,Y=y+8+Math.sin(p)*r*.5-v*16,R=9+v*20,f=g.createRadialGradient(X,Y,0,X,Y,R),o=.5*hot*Math.min(1,v*5)*(1-v);f.addColorStop(0,`rgba(226,200,156,${o})`);f.addColorStop(1,'rgba(214,184,138,0)');g.fillStyle=f;g.fillRect(X-R,Y-R,2*R,2*R)}
  g.save();g.globalCompositeOperation='lighter';for(let i=0;i<12;i++){const v=(ph*6+i*.27)%1,p=i*1.7+Math.floor(ph*6+i*.27)*2.1,r=4+24*v,X=x+Math.cos(p)*r,Y=y-4+Math.sin(p)*r*.8+v*v*9;g.strokeStyle=`rgba(255,226,150,${hot*(1-v)})`;g.lineWidth=1.500;g.beginPath();g.moveTo(X,Y);g.lineTo(X-Math.cos(p)*5,Y-Math.sin(p)*4);g.stroke()}g.restore();
  g.globalAlpha=hot;swords(x,y-2,1.700+.12*Math.sin(ph*60));g.globalAlpha=1;
}
function night(){const q=STEPS[cur].night;if(!q)return 0;return sm(T,q[0],q[1])*(1-sm(T,q[2],q[3]))}
function dark(n,gs){ // the attack comes after sundown, with torches (the torches are ours, not the text's)
  if(n<=0)return;g.save();g.globalCompositeOperation='multiply';g.fillStyle=`rgba(${lerp(255,62,n)|0},${lerp(255,78,n)|0},${lerp(255,138,n)|0},1)`;g.fillRect(0,0,vw,vh);g.globalCompositeOperation='lighter';
  const fl=.9+.1*Math.sin(performance.now()/90)+.05*Math.sin(performance.now()/37),spot_=(x,y,R,o)=>{const f=g.createRadialGradient(x,y,0,x,y,R);f.addColorStop(0,`rgba(255,176,84,${o*n*fl})`);f.addColorStop(.45,`rgba(255,130,44,${o*.35*n*fl})`);f.addColorStop(1,'rgba(255,110,30,0)');g.fillStyle=f;g.fillRect(x-R,y-R,2*R,2*R)};
  for(const G of gs)if(G.who.some(o=>o.w==='abr'||o.w==='all')&&G.place!=='hebron')spot_(G.x,G.y-8,92,.62);else if(G.who.some(o=>o.w==='ced'))spot_(G.x,G.y-2,46,.4);
  g.restore();
}
function glow(k,a){ // where God speaks or appears
  if(a<=0)return;const[x,y]=S(at(k));g.save();g.globalCompositeOperation='lighter';
  const big=STEPS[cur].lw!==undefined?1.35:1;for(const[R0,o0]of[[120,.42],[52,.5]]){const R=R0*big,o=o0*(big>1?1.5:1);const q=g.createRadialGradient(x,y-12,0,x,y-12,R);q.addColorStop(0,`rgba(255,232,168,${o*a})`);q.addColorStop(.5,`rgba(255,205,110,${o*.36*a})`);q.addColorStop(1,'rgba(255,190,90,0)');g.fillStyle=q;g.fillRect(x-R,y-12-R,2*R,2*R)}
  g.restore();
}
function sign(k,x,y,a=1,R=IR()){
  if(k==='info'){g.globalAlpha=a;g.fillStyle='#160e0755';g.beginPath();g.arc(x+1,y+1.800,R,0,7);g.fill();g.fillStyle='#ffd45e';g.strokeStyle='#4a2f10';g.lineWidth=1.400;g.beginPath();g.arc(x,y,R,0,7);g.fill();g.stroke();g.fillStyle='#3a2410';g.beginPath();g.arc(x,y-R*.42,R*.17,0,7);g.fill();g.beginPath();g.roundRect(x-R*.14,y-R*.12,R*.28,R*.68,R*.1);g.fill();g.globalAlpha=1;return} // little signs: altar, grave, well, covenant
  g.fillStyle='#fff';g.strokeStyle='#10232d';g.lineWidth=1.3;g.lineJoin='round';
  if(k==='altar'){g.beginPath();g.rect(x-6,y+1,12,4.500);g.rect(x-4.500,y-3.500,9,4.500);g.fill();g.stroke();g.beginPath();g.moveTo(x,y-11);g.quadraticCurveTo(x+5,y-6,x,y-3.500);g.quadraticCurveTo(x-5,y-6,x,y-11);g.fillStyle='#ff9a3d';g.fill();g.stroke()}
  if(k==='grave'){g.beginPath();g.moveTo(x-5,y+5.500);g.lineTo(x-5,y-4);g.arc(x,y-4,5,Math.PI,0);g.lineTo(x+5,y+5.500);g.closePath();g.fillStyle='#c6c3bd';g.fill();g.stroke()}
  if(k==='well'){g.beginPath();g.ellipse(x,y-1,6,5,0,0,7);g.fill();g.stroke();g.beginPath();g.ellipse(x,y-1,3.200,2.500,0,0,7);g.fillStyle='#2f8fc0';g.fill()}
  if(k==='table'){g.lineWidth=1.1;g.fillStyle='#e0a552';g.beginPath();g.ellipse(x-4.500,y+2,4.600,3,0,0,7);g.fill();g.stroke();g.beginPath();g.moveTo(x-6.500,y+.6);g.lineTo(x-5.600,y+2.400);g.moveTo(x-4,y+.4);g.lineTo(x-3.200,y+2.200);g.stroke();g.fillStyle='#ffd45e';g.beginPath();g.moveTo(x+1.500,y-6);g.lineTo(x+8.500,y-6);g.quadraticCurveTo(x+8.200,y-1,x+5.600,y-.4);g.lineTo(x+5.600,y+3);g.lineTo(x+7.800,y+4.600);g.lineTo(x+2.200,y+4.600);g.lineTo(x+4.400,y+3);g.lineTo(x+4.400,y-.4);g.quadraticCurveTo(x+1.800,y-1,x+1.500,y-6);g.fill();g.stroke();g.fillStyle='#8c1f3a';g.beginPath();g.ellipse(x+5,y-5.800,2.700,.9,0,0,7);g.fill()}
  if(k==='covenant'){g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?2.800:6.500;g[i?'lineTo':'moveTo'](x+r*Math.cos(a),y-1+r*Math.sin(a))}g.closePath();g.fillStyle='#ffd45e';g.fill();g.stroke()}
}
/* a small bronze-rimmed platform on a pin: everyone on it is at the one spot under the pin */
function platform(x,y,rx,z,a){
  const top=y-13*z+1,ry=Math.max(8.500*z,Math.min(12*z,rx*.30)),th=3.400*z;g.globalAlpha=a;
  g.fillStyle='#160e0744';g.beginPath();g.ellipse(x+9*z,y+3*z,rx*.94,ry*.8,0,0,7);g.fill();
  const p=g.createLinearGradient(x-3*z,0,x+3*z,0);p.addColorStop(0,'#e2bd85');p.addColorStop(.5,'#8d6233');p.addColorStop(1,'#3d2814');g.fillStyle=p;g.beginPath();g.moveTo(x-2.600*z,top+ry*.6);g.lineTo(x+2.600*z,top+ry*.6);g.lineTo(x,y+1.500);g.closePath();g.fill();
  const e=g.createLinearGradient(x-rx,0,x+rx,0);e.addColorStop(0,'#d9b27a');e.addColorStop(.28,'#f0d6a4');e.addColorStop(.6,'#96693a');e.addColorStop(1,'#4c321b');g.fillStyle=e;
  g.beginPath();g.ellipse(x,top+th,rx,ry,0,0,Math.PI);g.lineTo(x-rx,top);g.ellipse(x,top,rx,ry,0,Math.PI,0,true);g.closePath();g.fill();
  g.beginPath();g.ellipse(x,top,rx,ry,0,0,7);g.fill();
  const f=g.createLinearGradient(x-rx,top-ry,x+rx,top+ry);f.addColorStop(0,'#4a382a');f.addColorStop(1,'#1f160f');g.fillStyle=f;g.beginPath();g.ellipse(x,top,rx-1.800*z,ry-1.500*z,0,0,7);g.fill();g.globalAlpha=1;
}
/* keep one group's stack of names off another group */
function settle(gs){
  const used=[],hit=r=>used.some(b=>r[0]<b[0]+b[2]&&b[0]<r[0]+r[2]&&r[1]<b[1]+b[3]&&b[1]<r[1]+r[3]);
  for(const G of gs)used.push(G.hud?[G.x-G.pw/2,G.y-G.tag.top+8,G.pw,G.tag.top-4]:[G.x-G.w/2,G.y-G.h,G.w,G.h]);
  if(inset.x)used.push([inset.l,0,62,roof()+56]); // the app's X
  for(const G of gs.slice().sort((a,b)=>(b.m?1:0)-(a.m?1:0)||b.who.length-a.who.length)){G.shift=[0,0];if(!G.hud)continue;
    const t=G.tag,mid=(G.h+G.tag.top)/2-14*G.ps-6;
    for(const c of[[0,0],[G.pw/2+t.w/2+5,mid],[-G.pw/2-t.w/2-5,mid],[G.pw/2+t.w/2+5,mid*.4],[-G.pw/2-t.w/2-5,mid*.4]]){const r=[G.x+c[0]-t.w/2,G.y+c[1]-G.h,t.w,t.h];if(r[0]<4||r[0]+r[2]>vw-4||r[1]<2+roof()*.78||hit(r))continue;G.shift=c;break}
    used.push([G.x+G.shift[0]-t.w/2,G.y+G.shift[1]-G.h,t.w,t.h]);for(const o of G.who){o.tx+=G.shift[0];o.ty+=G.shift[1]}}
}
/* ---------- drawing ---------- */
const boxes=[];
const free=(x,y,w,h)=>x>=4&&y>=4+roof()&&x+w<=vw-4&&y+h<=vh-14&&!boxes.some(b=>x<b[0]+b[2]&&b[0]<x+w&&y<b[1]+b[3]&&b[1]<y+h);
function halo(s,x,y,fill='#2a1a0c',h='#fff3dce6',w=3.6){g.lineWidth=w;g.strokeStyle=h;g.lineJoin='round';g.strokeText(s,x,y);g.fillStyle=fill;g.fillText(s,x,y)}
const REGION=[['Mediterranean Sea',32.6,33.4,17,14,130],['Persian Gulf',49.6,28.6,14,14,90],['Red Sea',35.0,27.0,14,20,200],['Mesopotamia',43.1,34.9,17,18,110],['Arabian Desert',41.5,30.2,16,18,110],['Canaan',34.98,32.75,17,75,330],['Sinai',33.7,29.45,15,50,400],['Philistines',34.5,31.72,14,170,900],['Dead Sea',35.47,31.5,13,190,900],['Sea of Galilee',35.59,32.81,13,190,900],['Gilead',36.05,32.62,15,110,900],['Edom',35.72,30.6,15,110,900],['Moab',35.85,31.3,15,130,900],['Valley of Siddim',35.432,31.303,14,240,900],['Euphrates',40.3,35.0,13,30,300],['Tigris',43.4,35.6,13,30,300],['Nile',31.05,28.9,13,40,400],['Jordan River',35.62,32.5,13,260,900]];
const CITY=[['Damascus',36.3,33.51,45],['Babylon',44.42,32.54,22],['Nineveh',43.15,36.36,28]];
const TOWN=['ur','haran','egypt','sodom','zoar','cave','moriah','salem','dan','hobah','goshen','kadeshb','karnaim','tamar','elparan','susa','shinar','ellasar','goiim','haleb','ham','kiriathaim','siddima','siddimb','pit1','pit2','hills','campa','campb','gate'];
const BRIEF=['susa','shinar','ellasar','goiim','haleb','siddima','pit1','hills','ham','kiriathaim'];
const SERIF='"Source Serif 4",Georgia,serif',SANS='-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif';
function banner(){ // the counter at the top: years of tribute, weeks on the road
  const s=STEPS[cur],e=$('yr');let x='';
  if(s.gold){const y=Math.floor(clamp((T-.05)/(s.gold.cut-.05),0,.9999)*s.gold.years)+1;x=T<.03?'':T<s.gold.cut?`Year ${y} of tribute`:'Year 13: they rebel'}
  if(s.week&&T>.02){const m=J[cur].moves.filter(m=>m.who.includes('ced')),d=m.reduce((a,q)=>a+q.len*prog(q,Math.min(1,T)),0),all=m.reduce((a,q)=>a+q.len,0);x=T>=1?'About 8 weeks':`Week ${Math.max(1,Math.ceil(d/all*8))} on the road`}
  if(s.night){const n=night();x=n>.5?'By night (14:15)':''}
  if(moved||spot)x='';if(x&&e.textContent!==x)e.textContent=x;e.hidden=!x;
}
function draw(n=performance.now()){
  if(!ter||!H)return;
  const dt=Math.min(60,n-lastN||16);lastN=n;
  vh=wide()?H:Math.min(H,$('card').getBoundingClientRect().top-$('app').getBoundingClientRect().top+18);
  g.setTransform(dpr,0,0,dpr,0,0);g.save();g.beginPath();g.rect(0,0,vw,vh);g.clip();
  const fire=land(),k=cam.s,j=J[cur],s=STEPS[cur],still_=T>=2;scenery(k,fire);
  boxes.length=0;hits=[];if(inset.x)boxes.push([inset.l,0,66,roof()+58]); // the app's X
 
  const gs=crowd(cur,T,k,true).map(G=>{[G.x,G.y]=S(G.p);if(s.nudge&&G.place==='tamar')G.x+=s.nudge;return G});
  settle(gs);tar();const nt=night();dark(nt,gs);if(nt>0||(s.sink&&k>230))later();
  if(spot)for(let i=0;i<=cur;i++)for(const m of J[i].moves)if(m.who.includes(spot))strand(m,i<cur?m.len:prog(m,Math.min(1,T))*m.len,PEOPLE[spot][0]);
  // places known so far
  const known=new Map();
  for(let i=0;i<=cur;i++)for(const q of J[i].here){const c=PLACES[q].slice(0,2).join();known.delete(c);known.set(c,{q,i,now:i===cur})}
  const sg={};
  for(let i=0;i<=cur;i++)for(const e of STEPS[i].e||[]){const c=PLACES[e[0]].slice(0,2).join();if(!['altar','grave','well','covenant','table'].includes(e[1]))continue;if(i===cur&&T<(e[1]==='table'?.46:1))continue;(sg[c]??=new Set()).add(e[1])}
  const mine=new Set(spot?J.slice(0,cur+1).flatMap(q=>q.moves.filter(m=>m.who.includes(spot)).flatMap(m=>m.stops)):[]);
  const pl=[...known.values()].filter(o=>PLACES[o.q][2]&&(o.now||!(s.only||BRIEF.includes(o.q)))).filter(o=>spot?mine.has(o.q)||o.now:o.now||cur-o.i<8||[...(sg[PLACES[o.q].slice(0,2).join()]||[])].some(q=>q!=='table')||j.marks.some(m=>co(m.place)===co(o.q)&&(m.i<cur||T>m.t0))).sort((a,b)=>b.i-a.i);
  for(const o of pl){const P=PLACES[o.q],[x,y]=S(at(o.q));o.x=x;o.y=y;o.on=x>-20&&y>-20&&x<vw+20&&y<vh+20;if(!o.on)continue;
    g.beginPath();g.arc(x,y,o.now?5:4,0,7);g.fillStyle=P[3]?'#2a1a0c':'#fff3dc';g.fill();g.lineWidth=1.8;g.strokeStyle=P[3]?'#fff3dc':'#2a1a0c';g.stroke();hits.push([x,y,o.q])}
  words(s.l).forEach(q=>{let when=s.lw??.3,go=false;for(const m of j.moves){if(m.stops[0]===q&&m.a<.1){when=0;go=true}if(m.stops[m.stops.length-1]===q){when=m.b-.04;go=false}}
    glow(q,go?(1-sm(T,.12,.4)):sm(T,when,when+.14)*(still_?.8:1))});
  if(!spot)for(const m of j.moves){const t=Math.min(1,T),u=prog(m,t);if(u<=0||t<m.a)continue;const f=T<=m.b?1:1-clamp((T-m.b)/(m.b<1?.16:.75),0,1);if(f>0)m.who.forEach((w,q)=>{const o=off[w]||{dx:0,hd:1};streak(m,u,PEOPLE[w][0],lerp(o.dx,(q-(m.who.length-1)/2)*3.2,o.hd),f)})}
  flames();herds(gs);tribute();
  // ease each piece and its tag toward their spots
  const e=1-Math.exp(-dt/120);let busy=false;
  for(const G of gs)for(const o of G.who){const a=off[o.w];if(!a||still.matches){off[o.w]={dx:o.dx,dy:o.dy,tx:o.tx,ty:o.ty,hd:G.hud};continue}
    for(const[q,v]of[['dx',o.dx],['dy',o.dy],['tx',o.tx],['ty',o.ty],['hd',G.hud]]){a[q]+=(v-a[q])*e;if(Math.abs(v-a[q])>(q==='hd'?.02:.4))busy=true;else a[q]=v}}
  if(busy&&!running)again();
  if(running)dial();
  for(const G of gs){if(G.tag){boxes.push([G.x-G.pw/2-2,G.y-G.tag.top,G.pw+4,G.tag.top+8]);const t=G.shift;boxes.push([G.x+t[0]-G.tag.w/2-2,G.y+t[1]-G.h,G.tag.w+4,G.tag.h+2])}else boxes.push([G.x-G.w/2-2,G.y-G.h-2,G.w+4,G.h+9])}
  clouds(n,gs);
  // headstones, below the name of the place
  const yards=new Map();
  const hereC=new Set([...j.here].map(co)),plots=[];
  if(k>118)for(const q of [...marks.filter(m=>m.i===cur||m.i===from).map(o=>o.place),...j.stones.map(o=>o.place)]){const c=co(q);if(yards.has(c)||(!hereC.has(c)&&!gs.some(G=>G.place&&co(G.place)===c)&&k<560))continue;
    const[x,y]=S(at(q));if(x<-150||x>vw+150||y<-60||y+44>vh)continue;const all=yard(cur,q,T,true);if(!all.length)continue;
    // try both kinds below the name, then whichever fits, so nothing slides under someone else's name tag
    const z=sm(k,118,200)*.25+.75,u=CS*z,mk=all.filter(r=>r.mk),st=all.filter(r=>!r.mk),others=gs.filter(G=>!(G.place&&co(G.place)===c)&&!G.m).map(G=>[G.x-G.w/2-3,G.y-G.h-2,G.w+6,G.h+8]);let rows=null;
    for(const t of[[...mk,...st],[...st,...mk],mk,st]){if(!t.length)continue;let Y=y,p=null;const box=t.map(r=>{Y+=p?p.mk?48:r.mk?47:43:r.mk?66:62;p=r;const wd=r.reduce((a,b)=>a+b.x,0)*(r.mk?1:z);return[clamp(x-wd/2,6,Math.max(6,vw-wd-6))-3,Y-34,wd+6,r.mk?44:43]});
      if([[x-46,y-7,92,32],...box].every(b=>![...others,...plots].some(o=>b[0]<o[0]+o[2]&&o[0]<b[0]+b[2]&&b[1]<o[1]+o[3]&&o[1]<b[1]+b[3]))){rows=t;plots.push(...box);break}}
    if(!rows)continue;yards.set(c,{mk:rows.some(r=>r.mk),st:rows.some(r=>!r.mk)});
    let Y=y,prev=null;
    for(const r of rows){Y+=prev?prev.mk?48:r.mk?47:43:r.mk?66:62;prev=r;const wd=r.reduce((a,b)=>a+b.x,0)*(r.mk?1:z);let X=clamp(x-wd/2,6,Math.max(6,vw-wd-6));
      if(r.mk){for(const{o:m,x:sl}of r){const gone=m.i!==cur,p=gone?1:clamp((T-m.t0)/(m.t1-m.t0),0,1),R=IR(),mid=X+(sl-2*R-4)/2,mu=16.500*z;if(gone){g.save();g.beginPath();g.rect(X-20,Y-90,sl+60,90+7*z);g.clip();monument(m,mid,Y+ease(leaving())*52*z,mu,1);g.restore();again();X+=sl;continue}monument(m,mid,Y,mu,p);
          const a=sm(p,.7,1);if(a>0)sign('info',X+sl-R-3,Y-7*z,a)
          if(burning(m)>0)later();hits.unshift([X+sl/2,Y-10,'#'+m.n,sl/2,30]);X+=sl}
        boxes.push([clamp(x-wd/2,6,Math.max(6,vw-wd-6))-4,Y-32,wd+8,42]);continue}
      for(const{o,x:sl}of r){const q=o.i<cur?1:clamp((T-o.td)/(STEPS[o.i].dw||.4),0,1),up=sm(q,.35,.9),w=slab(o.name)*z,mid=X+w/2+4*z;
        if(q>.2){g.globalAlpha=sm(q,.2,.6);spr(g,'f_'+o.kind,X+w-15*z,Y-5*z,u*.86);g.globalAlpha=1}
        if(up>0){g.save();g.beginPath();g.rect(X-14,Y-70,w+60,70+8*z);g.clip();spr(g,'g_'+o.name.replace(' ','-'),mid,Y+(1-up)*40*z,u);g.restore()}
        X+=sl*z}
      boxes.push([clamp(x-wd/2,6,Math.max(6,vw-wd-6))-4,Y-34,wd+8,42])}}
  // tents and platforms, then the pieces themselves
  for(const G of gs){
    if(G.place&&!TOWN.includes(G.place)&&!G.who.every(o=>o.host)){const a=spot?.4:1,z=G.ps;stamp(ART.S.tent,G.x-G.pw/2-(G.hud?14:10)*z-4,G.y+1,32*z,a);if(G.who.some(o=>['abr','isa','jac'].includes(o.w)))stamp(ART.S.s,G.x+G.pw/2+13*z+2,G.y+4,24*z,a)}
    const h=off[G.who[0].w].hd;if(h>.02&&G.disc)platform(G.x,G.y,lerp(8,G.disc,h),G.ps,h);
  }
  const P=[];for(const G of gs)for(const o of G.who)P.push({G,o,a:off[o.w]});P.sort((x,y)=>x.G.y+x.a.dy-y.G.y-y.a.dy||x.a.dx-y.a.dx);
  for(const{G,o,a}of P)if(flash(s,o.w,T)>0){const pro=flash(s,o.w,T),x=G.x+a.dx,y=G.y+a.dy;
    if(pro>0){const r=g.createRadialGradient(x,y-24,0,x,y-24,60);r.addColorStop(0,`rgba(255,240,180,${pro})`);r.addColorStop(1,'rgba(255,220,120,0)');g.fillStyle=r;g.fillRect(x-60,y-84,120,120)}
  }
  const tags=[],film=CLIP.at(gs);
  P.forEach(({G,o,a})=>{
    const x=G.x+a.dx,y=G.y+a.dy;if(x<-80||x>vw+80||y<-20||y>vh+90)return;
    const walk=G.m!==undefined,q=G.who.indexOf(o),up=walk&&!still.matches?Math.abs(Math.sin(pace_()+q*.6))*lerp(6,2.200,a.hd)*lift():0,dim=spot&&o.w!==spot;
    const low=o.low||0,u=CU*G.ps*o.k,pro=flash(s,o.w,T); // a flash when the pawn is promoted
    const al=(dim?.28:1)*(1-sm(o.q,.3,.75))*(1-o.gone),z=u*(1+pro*.22),lay=sm(o.fell,.6,.95);
    if(al>0&&(o.w==='ang'||o.w==='lrd')){const lord=o.kind==='lord',r=(lord?64:46)*z/CU,cy=y-(lord?34:20)*z/CU,f=g.createRadialGradient(x,cy,0,x,cy,r);f.addColorStop(0,`rgba(255,${lord?'240,196':'248,222'},${(lord?.85:.6)*al})`);f.addColorStop(.5,`rgba(255,${lord?'222,150':'238,190'},${(lord?.36:.24)*al})`);f.addColorStop(1,'rgba(255,232,170,0)');g.fillStyle=f;g.fillRect(x-r,cy-r,2*r,2*r)}
    if(al>0){
      g.globalAlpha=al*(1-lay)*(1-a.hd*.72)*(1-sm(o.q,0,.3))*(1-o.sunk);shade(o.kind,x+up*.5,y+up*.25,z);
      const tip=o.q?ease(clamp(o.q/.6,0,1))*1.3:ease(o.fell)*1.4,gr=clamp(Math.max(o.q*3,o.fell*1.6),0,1);
      if(low>0){g.save();g.globalAlpha=al;g.beginPath();g.rect(x-70,y-190,140,191);g.clip();man(g,o.kind,hue(o.w),x,y+low-up,z,.10*o.sunk*(q?1:-1)*(o.w==='gom'?-1:1));g.restore()}
      else if(lay<1){g.globalAlpha=al*(1-lay);man(g,o.kind,hue(o.w),x,y-up,z,tip);if(gr>0){g.globalAlpha=al*(1-lay)*gr;man(g,o.kind,'dead',x,y-up,z,tip)}}
      if(lay>0){g.globalAlpha=al*lay;spr(g,'f_'+(o.kind==='trio'?'pawn':o.kind),x-6,y,z)}
    }
    hits.unshift([x,y-RISE[o.kind]*u*.5,'*'+o.w,Math.max(13,u),RISE[o.kind]*u*.5+6]);
    const ta=(dim?.3:1)*(1-sm(o.q,.1,.5))*(1-o.gone);if(ta>0&&!o.mute)tags.push({G,x:G.x+a.tx,y:G.y+a.ty,px:x+(o.pin||0),b:y+low-up-RISE[o.kind]*u,o,al:ta,hd:a.hd,gray:o.fell>.4});
    g.globalAlpha=1;
  });
  tar(true);clash();banner();
  // one name tag per piece: on a slim pole when they stand apart, stacked when they huddle
  g.font=TAGF();g.textAlign='center';g.textBaseline='middle';
  for(const t of tags)if(t.px>0&&t.px<vw)t.x=clamp(t.x,t.o.tw/2+4,vw-t.o.tw/2-4); // a tag stays on the screen as long as its piece does
  if(inset.x){const zx=inset.l+64,zy=roof()+58,by=new Map();for(const t of tags)if(t.y-TH()<zy&&t.y>roof()&&t.x-t.o.tw/2<zx)by.set(t.G,Math.max(by.get(t.G)||0,zx-t.x+t.o.tw/2));for(const t of tags)if(by.has(t.G))t.x+=by.get(t.G)} // a whole stack steps aside for the app's X
  for(const t of tags)if(t.b-t.y>3&&t.hd<.6){g.globalAlpha=t.al*(1-t.hd/.6);g.strokeStyle='#1b140dcc';g.lineWidth=1.200;g.beginPath();g.moveTo(t.x,t.y-2);g.lineTo(t.px,t.b+1);g.stroke()}
  for(const t of tags){const w=t.o.tw,h=TH(),x=t.x-w/2,y=t.y-h;g.globalAlpha=t.al;g.shadowColor='#1b120a80';g.shadowBlur=5;g.shadowOffsetY=1.500;const pale=t.o.w==='ang'||t.o.w==='lrd';g.fillStyle=t.gray?'#3b3c3f':pale?'#fbf5e4':tagHue(t.o.w);g.beginPath();g.roundRect(x,y,w,h,3.500);g.fill();g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0;
    g.strokeStyle=pale?'#8a6a34':'#f3e3c08c';g.lineWidth=1;g.stroke();g.fillStyle=pale?'#3a2812':'#fdf6e6';g.fillText(t.o.name,t.x,y+h/2+.6)}
  g.globalAlpha=1;film&&CLIP.sign(film);
  // place names
  for(const o of pl){if(!o.on)continue;const Q=PLACES[o.q],yd=yards.get(co(o.q)),mu=lerp(8.200,11.5,sm(k,110,320)),ml=yd&&yd.mk?[]:[...new Set(marks.filter(m=>m.i===cur&&co(m.place)===co(o.q)&&T>=m.t1).map(m=>m.type))],mx=q=>mu*({altar:2.900,heap:3.300}[q]||1.600),mw=ml.reduce((a,q)=>a+mx(q),ml.length?4:0);
    g.font=`600 ${(o.now?16:14)*Math.sqrt(U)}px ${SERIF}`;const si=[...(sg[Q.slice(0,2).join()]||[])].filter(q=>!(q==='grave'&&yd&&yd.st)&&!(q==='table'&&o.q!=='salem')),tw=g.measureText(Q[2]).width,bt=beaten(o.q),bn=bt>0?s.beat[o.q]:'',ww=Math.max(tw+si.length*17+(si.length?3:0)+mw,bn?bn.length*7.600*U+24:0),h=bn?36:18;
    const G=gs.find(G=>G.place===o.q),half=G?(G.hud?G.pw:G.w)/2+6:0,side=G?[[G.x+half,o.y-13],[G.x-half-ww,o.y-13]]:[],d=12,sd=s.side&&s.side[o.q],c=(sd?(sd==='u'?[[o.x-ww*.4,o.y-12-h],[o.x-ww*.6,o.y-12-h]]:sd==='r'?[[o.x+d,o.y-9],[o.x+d,o.y-30],[o.x+d,o.y-46],[Math.min(o.x+d,vw-6-ww),o.y-60],[Math.min(o.x+d,vw-6-ww),o.y-70]]:[[o.x-d-ww,o.y-9],[o.x-d-ww,o.y-28],[o.x-d-ww,o.y+4],[o.x-34-ww,o.y-20]]):[]).concat(yd?[[o.x-ww/2,o.y+8]]:[[o.x-ww/2,o.y+8],[o.x+d,o.y-9],[o.x-d-ww,o.y-9],[o.x-ww/2,o.y-13-h],[o.x+10,o.y+8],[o.x-10-ww,o.y+8],[o.x+10,o.y-8-h],[o.x-10-ww,o.y-8-h],...side].slice(0,!o.now&&k<85?3:99)).find(a=>yd||free(a[0],a[1],ww,h));
    if(!c)continue;boxes.push([c[0]-3,c[1]-1,ww+6,h+2]);g.globalAlpha=o.now?1:.9;g.textAlign='left';halo(Q[2],c[0],c[1]+9);if(bn){g.globalAlpha=bt;swords(c[0]+8,c[1]+27,lerp(1.700,.86,sm(bt,.3,1)));g.font=`600 ${13*U}px ${SANS}`;halo(bn,c[0]+20,c[1]+27,'#8c1f14','#fff3dcf2');g.font=`600 16px ${SERIF}`}
    si.forEach((q,n)=>sign(q,c[0]+tw+12+n*17,c[1]+10));ml.reduce((X,q)=>{const w=mx(q);spr(g,{altar:'a_8',heap:'h_3',pillar:'p_1',stone:'h_0'}[q],X+w/2,c[1]+15,mu);return X+w},c[0]+tw+4+si.length*17);g.globalAlpha=1;hits.push([c[0]+ww/2,c[1]+h/2,o.q])}
  // country and water names
  for(const[n,lo,la,mn]of CITY){if(k<mn)continue;const[x,y]=S(W(lo,la));g.font=`13px ${SANS}`;const w=g.measureText(n).width;if(!free(x-4,y-9,w+16,18))continue;boxes.push([x-4,y-9,w+16,18]);g.beginPath();g.arc(x,y,2.500,0,7);g.fillStyle='#fff';g.fill();g.lineWidth=1;g.strokeStyle='#10232d';g.stroke();g.textAlign='left';halo(n,x+8,y,'#4a3420','#fbeccfcc',3)}
  g.textAlign='center';
  for(const[n,lo,la,f,mn,mx]of REGION){if(k<mn||k>mx||(n==='Valley of Siddim'&&!s.vale))continue;const[x,y]=S(W(lo,la));g.font=`italic ${f}px ${SERIF}`;const w=g.measureText(n).width,wet=/Sea|Gulf|River|Euph|Tigr|Nile/.test(n);if(!free(x-w/2,y-f/2,w,f))continue;boxes.push([x-w/2,y-f/2,w,f]);halo(n,x,y,wet?'#eaf8fb':s.vale&&f===14&&lo<35.44?'#3a2410':'#6b4a2b',wet?'#14506bb3':s.vale&&lo<35.44?'#fbf0d2e6':'#fbe8c8a6',wet?3:2.5)}
  // soft light from the upper left, soft dark at the edges
  const q=g.createRadialGradient(vw*.42,vh*.4,Math.min(vw,vh)*.35,vw/2,vh/2,Math.hypot(vw,vh)*.62);q.addColorStop(0,'rgba(20,14,6,0)');q.addColorStop(1,'rgba(20,14,6,.30)');g.fillStyle=q;g.fillRect(0,0,vw,vh);
  g.restore();
}
/* ---------- drag, pinch, tap ---------- */
{const P=new Map();let st=null,far=0;
 const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 const mid=()=>{const a=[...P.values()];return a.length>1?[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2,Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])]:[...a[0],0]};
 const begin=()=>{st=P.size?{m:mid(),c:{...cam}}:null};
 const grab=()=>{if(!moved){moved=true;setPlay(false);backTo();closePop()}};
 cv.onpointerdown=e=>{try{cv.setPointerCapture(e.pointerId)}catch(x){}if(!P.size)far=0;P.set(e.pointerId,xy(e));begin()};
 cv.onpointermove=e=>{if(!P.has(e.pointerId))return;P.set(e.pointerId,xy(e));const m=mid();far=Math.max(far,Math.hypot(m[0]-st.m[0],m[1]-st.m[1]),P.size>1?20:0);if(far<8)return;
   if(!moved)st.c={...cam};grab();
   const s=st.c.s*(P.size>1&&st.m[2]?m[2]/st.m[2]:1),wx=st.c.x+(st.m[0]-vw/2)/st.c.s,wy=st.c.y+(st.m[1]-vh/2)/st.c.s;
   const c=clampCam({x:0,y:0,s});cam=clampCam({s:c.s,x:wx-(m[0]-vw/2)/c.s,y:wy-(m[1]-vh/2)/c.s});again()};
 cv.onpointerup=cv.onpointercancel=e=>{const p=P.get(e.pointerId);P.delete(e.pointerId);begin();
   if(!p||far>=8||P.size||e.type!=='pointerup')return;
   const who=hits.find(([x,y,q,rx,ry])=>(q[0]==='*'||q[0]==='#')&&Math.abs(p[0]-x)<rx&&Math.abs(p[1]-y)<ry);if(who){if(who[2][0]==='#')markPop(+who[2].slice(1));else light(who[2].slice(1));return}
   let b=null,d=30;for(const[x,y,q]of hits){if(q[0]==='*'||q[0]==='#')continue;const l=Math.hypot(x-p[0],y-p[1]);if(l<d){d=l;b=q}}if(b)placePop(b);else{closePop();draw()}};
 cv.addEventListener('wheel',e=>{e.preventDefault();grab();const[x,y]=xy(e),wx=cam.x+(x-vw/2)/cam.s,wy=cam.y+(y-vh/2)/cam.s,c=clampCam({x:0,y:0,s:cam.s*Math.exp(-e.deltaY*.0015)});cam=clampCam({s:c.s,x:wx-(x-vw/2)/c.s,y:wy-(y-vh/2)/c.s});again()},{passive:false});
}
/* ---------- Veda reads the passage, and the pieces keep up with her ---------- */
// The app that holds this map has the recordings. On its own, or before Genesis is recorded, the map plays silently.
const TAPE=(()=>{try{return parent!==window&&parent.Tape||null}catch(e){return null}})();
const VO=(()=>{
  const HUSH='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=',vo=new Audio();vo.preload='auto';
  const keep=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}},kept=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
  const mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'),ref=i=>STEPS[i].r.replace('Genesis ','');
  let want=kept('journey-veda')!=='0',live=false,busy=false,wait=false,me=null,held=false,drag=false,L=null,vt=0,k=0,G=null,loop=0,last=0,lift=0,stride=0,rate=1,primed=false,heard=false,seen='',shown=0,saved=0,odd=0,lamp=null,sayT=0,slow=0,vk=-1,url='',base=0,len=0,over=false,tries=0;const pos=()=>base+vo.currentTime;
  const can=()=>!!TAPE&&TAPE.got(RANGE[cur][0][0]),on=()=>want&&can(),name=()=>TAPE&&TAPE.who(RANGE[cur][0][0])||'Veda';
  /* the chapters: three are kept unpacked, so the next event starts at once */
  const tapes=new Map(),times={};
  function tape(c){let t=tapes.get(c);if(t){tapes.delete(c);tapes.set(c,t);return t}
    t=TAPE.take(c);t.catch(()=>{if(tapes.get(c)===t)tapes.delete(c)});tapes.set(c,t);
    for(const[q,o]of[...tapes]){if(tapes.size<=3)break;if(q!==c)tapes.delete(q)}return t}
  const starts=c=>times[c]??=TAPE.times(c).catch(()=>null).then(w=>{if(!w)delete times[c];return w});
  const text=async()=>G??=(await TAPE.text()).c;
  async function wordsOf(c,full){const B=chapterOf(await text(),c),w=await starts(c);if(w&&w.length===B.n)return w;return full?TAPE.guess(['Genesis,','chapter',c+'.',...B.w.flat()],(await tape(c)).sec):null}
  /* one event: the stretches of sound it is made of, where its verses start, and what the clock T does meanwhile */
  async function make(i,full,D={dur,tail}){
    const g=await text(),W={},parts=[],verses=[],[from,to]=HALVES[ref(i)]||[];let at_=0;
    for(const[c]of RANGE[i]){W[c]=await wordsOf(c,full);if(!W[c])return null}
    for(const[c,a,z]of RANGE[i]){const B=chapterOf(g,c),w=W[c],n0=from?wordAt(g,from).n:B.v[a-1],n1=to?wordAt(g,to).n:z&&z<B.v.length?B.v[z]:B.n;
      const s=Math.max(0,w[n0]-(from?.06:.13)),e=n1<B.n?w[n1]-(to?.03:.16):w[B.n-1]+.6+.07*B.w.at(-1).at(-1).length;parts.push({c,a:s,z:e,at:at_,n0,n1});
      for(let v=a;v<=(z||B.v.length);v++)verses.push([at_+Math.max(0,w[B.v[v-1]]-s),c,v]);at_+=e-s}
    const tOf=x=>{const o=wordAt(g,x),p=parts.find(p=>p.c===o.c&&o.n>=p.n0&&o.n<p.n1);return p.at+Math.max(0,W[o.c][o.n]-p.a)};
    const clockAt=p=>{const m=J[i].moves[0],q=at(p);let d=1e9,n=0;m.pts.forEach((r,x)=>{const e=Math.hypot(r[0]-q[0],r[1]-q[1]);if(e<d-1e-6){d=e;n=x}});const u=m.d[n]/m.len;return m.a+(m.b-m.a)*(u<.5?Math.sqrt(u/2):1-Math.sqrt(2*(1-u))/2)};
    const own_=(a,b)=>((Math.min(1,b)-Math.min(1,a))*D.dur+(Math.max(1,b)-Math.max(1,a))*D.tail)/1000,P=[];let t=0,T0=0;
    for(const[a,b,v]of WHEN[ref(i)]){const T1=typeof v==='string'?clockAt(v.slice(1)):v,s=Math.max(t,tOf(a)),n=own_(T0,T1),e=b===undefined?s+n:typeof b==='number'?s+b:Math.max(tOf(b),s+n/1.7);P.push([s,e,T0,T1,n]);t=e;T0=T1}
    if(T0<2)P.push([t,t+own_(T0,2),T0,2,own_(T0,2)]);
    return{i,parts,verses,P,sec:at_,over:Math.max(at_,P.at(-1)[1])}}
  const clock=t=>{let v=0;slow=1;for(const[a,b,x,y,n]of L.P){if(t<a)break;if(t<b&&!still.matches){slow=n/(b-a);return lerp(x,y,(t-a)/(b-a))}v=y}return v};
  /* ---- what shows ---- */
  function dial(){const s=L?L.sec:0,t=Math.min(vt,s),v=s?Math.round(t/s*1000):0,a=s?mmss(t):'',b=s?mmss(s):'';$('sl').disabled=!s;if(+$('sl').value!==v)$('sl').value=v;ring(s?t/s:0);if($('t0').textContent!==a)$('t0').textContent=a;if($('t1').textContent!==b)$('t1').textContent=b;mark()}
  // A small moon on the line where the sleep timer will stop, when that is in this event.
  function mark(){const e=$('zz'),s=R?.segs.at(-1),x=!Z?.on()||!L||L.i!==cur?null:R&&!R.off?R.stop&&s.i===cur?L.parts[s.k].at+s.to-L.parts[s.k].a:null:Z.ends()?L.sec:null,l=$('sl'),f=x==null||!l.offsetWidth?'':Math.round(l.offsetLeft+8+Math.min(1,x/L.sec)*(l.offsetWidth-16))+','+Math.round(l.offsetTop+l.offsetHeight/2);if(e.dataset.f===f)return;e.dataset.f=f;e.hidden=!f;if(f){const[a,b]=f.split(',');e.style.left=a+'px';e.style.top=b+'px'}}
  function label(){let x='';vk=-1;if(L&&vt>0&&L.verses.length>1){while(vk+1<L.verses.length&&L.verses[vk+1][0]<=vt+.12)vk++;vk=Math.max(0,vk);const[,c,v]=L.verses[vk];x=RANGE[cur].some(q=>q[0]!==c)?` · now ${c}:${v}`:` · verse ${v}`}
    const e=$('now');if(e&&seen!==x){e.textContent=seen=x;const s=$('st');if(s)s.hidden=!!x}else if(e&&!e.textContent)e.textContent=x}
  const verse=()=>L&&vk>=0&&vt>0?L.verses[vk].slice(1).join(':'):'';
  const ONW=['<path d="M4 12h15M13 6l6 6-6 6"/>','<path d="M3 12h13M10 6l6 6-6 6M20.500 5v14"/>'],SPK=['<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.300a8 8 0 0 1 0 11.400"/>','<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>'];
  function paint(){const v=can(),chip=(e,p,l,o,a)=>{e.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg><span>${esc(l)}</span>`;e.classList.toggle('lit',o);e.setAttribute('aria-label',a)};
    chip($('onw'),ONW[onward?0:1],onward?'Play on':'This event',onward,onward?'Playing on from event to event. Tap to stop after each one':'Stopping after this event. Tap to play on to the end');
    $('veda').hidden=!v;if(v){const n=name();chip($('veda'),SPK[want?0:1],want?n:n+' off',want,want?n+' reads the passage. Tap for a quick, silent run':n+' is off. Tap to have the passage read')}
    $('card').classList.toggle('voiced',on());$('sl').setAttribute('aria-label',on()?'Move through the reading of this event':'Move through this event');if(!on()){$('sl').disabled=false;$('t0').textContent=$('t1').textContent=''}ico();dialAll();moon()}
  const dialAll=()=>{if(on())return dial();const v=toV(T);$('sl').value=Math.round(v*1000);ring(v)};
  function say(x){const e=$('say');clearTimeout(sayT);e.textContent=x;e.hidden=!x;if(x)sayT=setTimeout(()=>e.hidden=true,7000)}
  const light_=async v=>{try{if(v){if(!lamp&&!document.hidden){lamp=await navigator.wakeLock?.request('screen')||null;lamp?.addEventListener?.('release',()=>lamp=null)}}else{const l=lamp;lamp=null;await l?.release?.()}}catch(e){lamp=null}};
  const save=()=>{if(L&&vt>4&&vt<L.sec-4)keep('journey-spot',JSON.stringify({r:STEPS[cur].r,t:Math.round(vt)}));else keep('journey-spot',null)};
  /* ---- the sound ---- */
  function prime(){TAPE.hush();rate=TAPE.pace();if(!primed){vo.src=HUSH;vo.play().then(()=>primed=true,()=>{})}} // iPhones only let a sound start later if this one started with the tap
  // Only the verses wanted, cut out of the chapter and played from their start. Safari does not know how long a chapter is until it has played for a while, so asking it to jump to a verse does nothing.
  async function cue(p,x){const my=me,d=await tape(p.c);if(me!==my)return false;const n=d.at.length-1,i=clamp(Math.floor(x/d.step),0,n-1),j=clamp(Math.ceil(p.z/d.step),i+1,n);
    over=false;base=i*d.step;len=(j-i)*d.step;const cut=new Blob([d.u.subarray(d.at[i],d.at[j])],{type:'audio/mpeg'});
    // Skipping quickly, the player now and then refuses a sound that is fine. Asked again a moment later, it plays it.
    for(let n=0;;n++)try{const was=url;url=URL.createObjectURL(cut);vo.src=url;if(was)URL.revokeObjectURL(was);vo.preservesPitch=true;vo.defaultPlaybackRate=vo.playbackRate=rate;await vo.play();break}catch(e){if(me!==my)return false;if(n>2||e?.name==='AbortError'||e?.name==='NotAllowedError')throw e;await new Promise(r=>setTimeout(r,90*(n+1)));if(me!==my)return false}
    primed=true;if(me!==my){if(!me)vo.pause();return false}return true}
  const failed=(e,c)=>{if(e?.name==='AbortError')return;halt();if(e?.name!=='NotAllowedError')say(TAPE.got(c)?`${TAPE.why?.(e)||'That one could not load.'} Press Play to try again.`:`Genesis ${c} is not recorded yet.`)};
  async function speak(t=vt){
    // The next event of a night that is one recording: the sound is there already.
    if(ride){L=ride.l;k=ride.k;vt=L.parts[k].at;T=clock(vt);seen='';dial();label();sheet(calm());moved=false;spot=null;backTo();lift=0;ico();media();cancelAnimationFrame(loop);loop=requestAnimationFrame(frame_);return}
    halt();const my=me={};live=busy=true;prime();ico();backTo();let c=RANGE[cur][0][0];const spin=setTimeout(()=>{if(me===my&&busy){wait=true;ico()}},450);
    try{
      if(!L||L.i!==cur){const l=await make(cur,true);if(me!==my)return;L=l}
      if(t>=L.sec-.25)t=0;vt=t;k=L.parts.findIndex(p=>t<p.at+p.z-p.a-.05);if(k<0)vt=t=k=0;const p=L.parts[k];c=p.c;
      T=clock(t);dial();label();sheet(calm());moved=false;spot=null;backTo();
      const got=tape(c),there=document.hidden?0:new Promise(ok=>fly({...camAt(T)},ok));await Promise.all([got,there]);if(me!==my)return;
      if(!await cue(p,p.a+t-p.at))return;
      heard=true;busy=wait=false;lift=0;last=performance.now();ico();light_(true);media();cancelAnimationFrame(loop);loop=requestAnimationFrame(frame_);
      const n=L.parts[k+1]?.c||(onward&&RANGE[cur+1]?.[0][0]);if(n&&TAPE.got(n))tape(n).catch(()=>{});if(Z?.on())soon();
    }catch(e){if(me===my)failed(e,c)}finally{clearTimeout(spin)}}
  const frame_=n=>{loop=requestAnimationFrame(frame_);beat(n)};
  function beat(n){
    if(!live||busy)return;const dt=clamp((n-last)/1000,0,.3);last=n;if(R&&!follow())return;
    if(k<L.parts.length){const p=L.parts[k],x=p.at+clamp(pos()-p.a,0,p.z-p.a);if(!vo.paused)vt+=dt*rate;const e=x-vt;vt=Math.abs(e)>.3?x:vt+e*.12;
      if(R){if(pos()>=p.z-.02&&R.segs[R.n+1]?.i!==cur){k=L.parts.length;vt=L.sec}}else if(pos()>=p.z-.02||over){vo.pause();k++;const q=L.parts[k],my=me;
        if(q){vt=q.at;busy=true;cue(q,q.a).then(ok=>{if(ok){busy=wait=false;last=performance.now();ico()}},e=>{if(me===my)failed(e,q.c)});const m=L.parts[k+1]?.c;if(m)tape(m).catch(()=>{})}else vt=L.sec}}
    else vt+=dt*rate; // she has finished, and the last of them are still on the road
    if(R)return show(dt);
    if(Z?.beat(vt,L.verses.map(q=>q[0]),L.sec,'map'+cur))return bed();
    if(k>=L.parts.length&&(document.hidden||vt>=L.over))return Z?.closing()?bed():done();
    show(dt)}
  // The sleep timer is up, and the app says good night with the player that was reading. on: it is in what plays already.
  function bed(on){soft=!!on;halt();soft=false;cancelAnimationFrame(loop);Z.night(vo,{on:!!on});if(vt>=L.sec-.3){vt=L.sec;T=2;keep('journey-spot',null)}dial();sheet(calm());again()}
  /* ---- the sleep timer: what is left of the night as one recording, event after event, since a locked phone can start nothing new.
     R.segs: {i: event, l: what it is made of, k: which stretch, f0: where that starts in the recording, base} */
  let R=null,rk=null,rt=0,soft=false,ride=null;
  const lens=i=>{if(i===cur)return{dur,tail};const c=cur,q=V;cur=i;V=plan(i);const o={dur:length(i),tail:STEPS[i].end||1500};cur=c;V=q;return o};
  const soon=(ms=400)=>{clearTimeout(rt);if(Z?.on())rt=setTimeout(reel,ms)};
  async function reel(){const my=rk={},run=me;if(!Z?.on()||!live)return;if(document.hidden)return;if(busy||!L||L.i!==cur||k>=L.parts.length)return soon(700);
    if(R&&!R.off&&(!R.stop||R.sign||!Z.sign()))return Z.wait(false);
    Z.wait(true);const ok=()=>rk===my&&me===run&&live&&Z.on(),ends=Z.ends(),E=vt+Z.left()*rate;
    try{const cuts=[];let i=cur,l=L,t=0,gaps=0,stop=false;
      for(;;){const last=ends||E-t<l.sec,v=last&&!ends?l.verses.find(q=>q[0]>Math.max(E-t,0)+.25):null,z=v?v[0]-.17:l.sec;
        for(let n=i===cur?k:0;n<l.parts.length;n++){const q=l.parts[n],e=Math.min(q.z,q.a+z-q.at);if(e<=q.a+.05)break;const d=await tape(q.c);if(!ok())return;cuts.push({i,l,k:n,d,from:q.a,to:e})}
        if(last){stop=true;break}
        const nx=i+1;if(!onward||nx>=STEPS.length||!RANGE[nx].every(q=>TAPE.got(q[0])))break;
        const g=clamp(l.over-l.sec,0,14)+.7;let m=null;try{m=await make(nx,true,lens(nx))}catch(e){}if(!ok())return;if(!m)break;cuts.at(-1).gap=g;t+=l.sec+g;l=m;i=nx}
      await Z.ready();if(!ok()||document.hidden)return;if(busy||Math.abs(vt+Z.left()*rate-E)>1.5&&!ends)return soon(300);
      while(cuts.length&&cuts[0].i===cur&&cuts[0].k<k)cuts.shift();if(!cuts.length||cuts[0].i!==cur)return soon(300);
      const x=pos();if(cuts.length===1&&x>cuts[0].to-.15){if(!ends)return soon(20);cuts[0].to=x+.15}
      busy=true;cuts[0].from=x;const r=Z.stitch(cuts,stop?Z.sign():null,stop),was=url;r.stop=stop;r.sign=stop&&!!Z.sign();r.due=E-vt;over=false;url=r.url;if(was)URL.revokeObjectURL(was);
      for(let n=0;;n++)try{vo.src=url;vo.defaultPlaybackRate=vo.playbackRate=rate;await vo.play();break}catch(e){if(me!==run)return;if(n>7||e?.name==='AbortError'||e?.name==='NotAllowedError'){busy=false;R=null;rk=null;return}await new Promise(r=>setTimeout(r,90*(n+1)));if(me!==run)return}
      if(me!==run)return;R=r;base=r.segs[0].base;len=1e9;busy=false;last_();
    }catch(e){}finally{if(rk===my)Z.wait(false)}}
  const last_=()=>{last=performance.now()};
  // Where the night is now. False: it moved to another event, or it is over.
  function follow(){const t=vo.currentTime,was=R.n;while(R.segs[R.n+1]?.f0<=t)R.n++;const s=R.segs[R.n];
    if(R.n!==was){if(s.i!==cur){ride=s;go(s.i,true,true);ride=null}else{k=s.k;vt=L.parts[k].at}base=s.base}
    if(R.off)Z.beat(0,null,Infinity,'off');else Z.sync((R.due-t)/rate);
    if(t>=R.end-.03||vo.ended){const q=L.parts[s.k];if(R.stop){vt=q.at+s.to-q.a;bed(true);return false}R=null;k=L.parts.length;vt=L.sec;over=true;if(!vo.paused)vo.pause()}
    return true}
  const Z=TAPE&&TAPE.sleep||null,moon=()=>{const e=$('moon');e.hidden=!Z||!on();if(!Z)return;const q=Z.kind(),f=typeof q==='number'?`<b>${q}</b><i>min</i>`:`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path ${q?'transform="translate(-2.300 0)" ':''}d="M19.500 14.200A8 8 0 0 1 9.800 4.500a8 8 0 1 0 9.700 9.700z"/>${q?'<path d="M21 4.800v14.400"/>':''}</svg>`;if(e.dataset.f!==f){e.dataset.f=f;e.innerHTML=f}e.classList.toggle('lit',Z.on());e.classList.toggle('wait',live&&Z.waits());e.setAttribute('aria-label',Z.say())};
  if(Z){$('moon').onclick=()=>Z.open();Z.tell(moon);Z.beats(()=>{if(R)R.off=true;if(Z.on())return live?soon(60):Z.wait(false);rk=null;clearTimeout(rt);if(!R)return;R=null;if(live)speak(vt)});document.addEventListener('visibilitychange',()=>{if(document.hidden||!live||!Z.on())return;if(!R)soon(150);else beat(performance.now())})}
  function show(dt){
    const was=T>=1,t=clock(vt),go_=Math.abs(t-T)>1e-7;T=t;lift+=((go_?1:0)-lift)*Math.min(1,dt*7);if(lift<.004)lift=0;stride+=dt*rate*Math.PI/.36*Math.min(1,Math.max(.45,slow*1.2))*(lift?1:0);
    if(T>=1!==was)sheet(calm());let ch=false;
    if(!moved&&!spot){const c=camAt(T),d=Math.hypot(c.x-cam.x,c.y-cam.y)*cam.s+Math.abs(Math.log(c.s/cam.s))*200;if(d>.05){cam=d<.4||still.matches?{...c}:blend(cam,c,1-Math.exp(-dt/.14));ch=true}}
    if((go_||ch||lift)&&!(slow<.3&&(odd^=1)))again();
    const n=performance.now();if(n-shown>200){shown=n;dial();const v=vk;label();if(v!==vk)again()}if(n-saved>5000){saved=n;save()}}
  function done(){T=2;cancelAnimationFrame(loop);vt=L.sec;dial();sheet(calm());again();keep('journey-spot',null);
    if(onward&&cur<STEPS.length-1){busy=true;if(document.hidden)go(cur+1);else hold=setTimeout(()=>go(cur+1),700)}else{halt();vt=L.sec}}
  function stop(){if(ride)return;me=null;held=false;tries=0;R=null;rk=null;clearTimeout(rt);cancelAnimationFrame(loop);if(!vo.paused&&!soft)vo.pause();if(live){save();light_(false);dial()}live=busy=wait=false}
  function press(){say('');if(live)return halt();
    if(L&&L.i===cur&&vt>0&&vt>=L.sec-.3){if(onward){live=true;return go(cur===STEPS.length-1?0:cur+1)}vt=0}speak(vt)}
  /* the screen of a locked phone, or the buttons on the headphones */
  function media(){const m=navigator.mediaSession;if(!m)return;try{m.metadata=new MediaMetadata({title:STEPS[cur].t,artist:STEPS[cur].r.split(';')[0],album:'Event map'});for(const[a,f]of[['play',()=>live||speak(vt)],['pause',()=>live&&halt()],['nexttrack',()=>turn(cur+1)],['previoustrack',()=>turn(cur-1)]])m.setActionHandler(a,f)}catch(e){}}
  vo.addEventListener('timeupdate',()=>{if(document.hidden)beat(performance.now())});
  vo.addEventListener('pause',()=>{Z?.rest();if(live&&!busy&&!over&&L&&k<L.parts.length&&vo.currentTime<len-.4)halt()});
  // the sound ran out: where it should have, or too soon, and then it is taken up again from there
  vo.addEventListener('ended',()=>{if(!url||vo.src!==url)return;if(R&&live)return beat(performance.now());if(vo.currentTime>=len-.6){over=true;if(document.hidden)beat(performance.now())}else if(live&&!busy&&tries++<4){const p=L.parts[k],my=me;busy=true;cue(p,pos()).then(ok=>{if(ok){busy=false;last=performance.now()}},e=>{if(me===my)failed(e,p.c)})}}); // a phone call, or the headphones were pulled out
  document.addEventListener('visibilitychange',()=>{if(live&&!document.hidden){light_(true);last=performance.now()}});
  $('sl').addEventListener('change',()=>{if(drag){drag=false;speak(vt)}});
  $('onw').onclick=()=>{onward=!onward;keep('journey-on',onward?'1':'0');paint();if(R){R.off=true;soon(60)}if(onward&&live&&L){const n=RANGE[cur+1]?.[0][0];if(n&&TAPE.got(n))tape(n).catch(()=>{})}};
  $('veda').onclick=()=>{const was=live,quick=playing||running;halt();want=!want;keep('journey-veda',want?'1':'0');say('');label();paint();if(want){if(!L||L.i!==cur)lay();if(quick){setPlay(false);speak(0)}else if(vt)scrub_(vt)}else{const e=$('now');if(e)e.textContent=seen='';if($('st'))$('st').hidden=false;if(was){setPlay(true);T<2?resume():ended()}}};
  const scrub_=t=>{vt=t;T=t>=L.sec-.05?2:clock(t);sheet(calm());dial();label();glide()};
  function lay(){if(ride)return;vt=0;L=null;seen='';if(!on())return;dial();const i=cur;make(i,false).then(l=>{if(cur===i&&!L&&l){L=l;dial()}},()=>{})}
  /* two verses for the film in Genesis 15, a word at a time */
  async function quote(refs,word){const my=me={};prime();const g=await text();
    for(let i=0;i<refs.length;i++){const{c,n}=wordAt(g,refs[i]),B=chapterOf(g,c),v=B.v.indexOf(n),end=B.v[v+1]??B.n,w=await wordsOf(c,true);if(me!==my)return false;
      const p={c,a:Math.max(0,w[n]-.13),z:end<B.n?w[end]-.16:w[end-1]+1};if(!await cue(p,p.a))return false;
      await new Promise(ok=>{const f=()=>{if(me!==my)return ok();const t=pos();let q=n;while(q+1<end&&w[q+1]<=t+.05)q++;word(i,q-n);if(t>=p.z-.02||over){vo.pause();return ok()}requestAnimationFrame(f)};f()});if(me!==my)return false;
      if(i<refs.length-1){await new Promise(r=>setTimeout(r,650));if(me!==my)return false}}
    me=null;return true}
  if(TAPE){TAPE.talk=()=>{if(live)halt();else CLIP.hush()};TAPE.seen=()=>{paint();if(on()&&!L&&began)lay()};addEventListener('pagehide',()=>{stop();TAPE.talk=TAPE.seen=null;Z?.tell(null);Z?.beats(null);tapes.clear()})}
  return{get on(){return on()},get R(){return R&&{n:R.n,end:R.end,due:R.due,stop:R.stop,sign:R.sign,segs:R.segs.map(q=>[q.i,q.k,+q.f0.toFixed(2),+q.f1.toFixed(2),+q.to.toFixed(2)])}},get live(){return live},get heard(){return heard},get wait(){return wait},way(){for(const[c]of RANGE[cur]){const w=TAPE.way?.(c);if(w)return w}return null},tell:say,get step(){return stride},get lift(){return lift},get vt(){return vt},get at(){return pos()},get L(){return L},get T(){return T},vo,can,name,dial,lay,speak,stop,press,quote,verse,paint,make,
    say,async words(refs){const g=await text();return refs.map(r=>{const{c}=wordAt(g,r);return chapterOf(g,c).w[r.split(':')[1]-1]})},
    nudge(d){if(!L||L.i!==cur)return;const t=clamp(vt+d,0,Math.max(0,L.sec-.4));if(live)speak(t);else{closePop();setPlay(false);scrub_(t)}},
    scrub(v){if(!L)return dial();const was=live;halt();drag=drag||was;closePop();setPlay(false);scrub_(v*L.sec)},
    hush(){if(live){halt();held=true}},stop_(){me=null;if(!vo.paused)vo.pause()},back(){if(held){held=false;speak(vt)}},
    begin(){paint();if(!on())return;const i=cur;make(i,false).then(l=>{if(cur!==i||L||!l)return;L=l;let o=null;try{o=JSON.parse(kept('journey-spot')||'null')}catch(e){}
      if(o&&o.r===STEPS[cur].r&&o.t<l.sec-4&&!live&&!moved&&!running){vt=o.t;T=clock(vt);sheet(calm());label();cam={...camAt(T)};again()}dial()},()=>{})}}
})();
/* ---------- the short film, behind the gold i ---------- */
const CLIP=(()=>{
  const e=$('clip'),b=$('film');let c=null,open_=false,pic='';
  const now=()=>c.v.includes(VO.verse());
  // beside the pieces, on whichever side has room; place names keep clear of it
  function spot_(gs){const s=STEPS[cur],f=s.clip&&TAPE&&!spot?s.clip:null;b.hidden=!f;if(!f)return null;c=f;b.setAttribute('aria-label','Watch the short film: '+c.title);
    const[x0,y0]=S(at(c.at)),G=gs.find(G=>G.place&&co(G.place)===co(c.at)),R=13*U,w=G?(G.hud?G.pw:G.w)/2:20;let x=x0+w+R+8;if(x>vw-R-6)x=x0-w-R-8;const y=y0-R-3;
    b.style.transform=`translate(${x-22}px,${y-22}px)`;boxes.push([x-R-4,y-R-4,2*R+8,2*R+8]);return[x,y,R]}
  function sign_([x,y,R]){if(VO.live&&now()){const v=still.matches?.4:performance.now()/1500%1;g.globalAlpha=(1-v)*.9;g.strokeStyle='#ffd45e';g.lineWidth=2.500;g.beginPath();g.arc(x,y,R+2+v*15,0,7);g.stroke();g.globalAlpha=1;later()}sign('info',x,y,1,R)}
  const get=async u=>{if(!pic){const r=await fetch(u);if(!r.ok)throw Error('gone');pic=URL.createObjectURL(new Blob([await r.blob()],{type:'video/mp4'}))}return pic};
  async function show(){
    if(open_||!c)return;open_=true;VO.hush();if(!VO.live&&running)halt();const f=c;
    e.innerHTML=`<div class="reel" role="dialog" aria-modal="true" aria-labelledby="ct"><div class="shot"><img src="${f.still}" alt="Abram lies in a deep sleep in the dark while a smoking fire pot and a flaming torch pass between the halved animals"><video muted loop playsinline disablepictureinpicture disableremoteplayback tabindex="-1" aria-hidden="true"></video><button id="cr" hidden>Read it again</button></div><div class="cap"><h2 id="ct">${esc(f.title)}</h2><p class="rf">Genesis 15:12, 17</p><div id="cv"></div></div><button class="x" aria-label="Close"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
    e.hidden=false;requestAnimationFrame(()=>e.classList.add('in'));e.querySelector('.x').focus({preventScroll:true});
    const v=e.querySelector('video'),reel=e.querySelector('.reel');v.muted=true;if(!still.matches)get(f.src).then(u=>{if(!open_||!v.isConnected)return;v.src=u;v.play().then(()=>v.classList.add('on'),()=>{})}).catch(()=>{});
    let ws=null;try{ws=TAPE?await VO.words(f.v):null}catch(x){}if(!open_||!reel.isConnected)return;
    if(ws)$('cv').innerHTML=ws.map((w,i)=>`<p><sup>${f.v[i].split(':')[1]}</sup>${w.map(x=>`<span>${esc(x)}</span>`).join(' ')}</p>`).join('');
    const P=[...$('cv').children];
    const read=async()=>{$('cr').hidden=true;reel.classList.add('told');for(const s of $('cv').querySelectorAll('.on'))s.classList.remove('on');
      try{const ok=await VO.quote(f.v,(i,n)=>{P.forEach((p,q)=>{if(q===i&&!p.classList.contains('cur')&&reel.scrollHeight>reel.clientHeight+2)reel.scrollTo({top:Math.max(0,p.offsetTop+p.offsetHeight+18-reel.clientHeight),behavior:still.matches?'auto':'smooth'});p.classList.toggle('cur',q===i);[...p.querySelectorAll('span')].forEach((s,m)=>s.classList.toggle('on',q<i||q===i&&m<=n))})});if(!reel.isConnected)return;if(ok!==null){reel.classList.remove('told');$('cr').hidden=false}}
      catch(x){if(reel.isConnected){reel.classList.remove('told');$('cr').hidden=false;if(x?.name!=='NotAllowedError'&&x?.name!=='AbortError')$('cr').textContent='Try the reading again'}}};
    if(ws&&VO.on){$('cr').onclick=()=>{$('cr').textContent='Read it again';read()};read()}}
  function close(){if(!open_)return;open_=false;VO.stop_();const r=e.querySelector('.reel');e.classList.remove('in');setTimeout(()=>{if(!open_){e.hidden=true;e.innerHTML=''}},still.matches?0:260);b.focus({preventScroll:true});VO.back()}
  b.onclick=()=>show();e.onclick=x=>{if(x.target===e||x.target.closest('.x'))close()};
  {let y0=null,x0=0,d=0;e.addEventListener('touchstart',t=>{y0=t.touches[0].clientY;x0=t.touches[0].clientX;d=0},{passive:true});
   e.addEventListener('touchmove',t=>{if(y0===null)return;d=t.touches[0].clientY-y0;const r=e.querySelector('.reel');if(!r)return;if(d>0&&d>Math.abs(t.touches[0].clientX-x0)&&r.scrollTop<=0){r.style.transition='none';r.style.transform=`translateY(${d}px)`;if(t.cancelable)t.preventDefault()}else d=0},{passive:false});
   e.addEventListener('touchend',()=>{const r=e.querySelector('.reel');y0=null;if(!r)return;r.style.transition='';if(d>90){r.style.transform='translateY(110%)';close()}else r.style.transform=''})}
  return{at:spot_,sign:sign_,show,close,get open(){return open_},hush(){if(open_)VO.stop_()}}
})();
/* ---------- the floating player, when the phone is held sideways ---------- */
function dress(){const on=slim();document.documentElement.classList.toggle('slim',on);if(!on)$('card').style.transform='';try{const e=edge();if(e){inset=e;inset.on=true;document.documentElement.style.setProperty('--il',inset.l+'px')}}catch(e){}}
function moor(){if(!slim())return;const b=barAt(),t=$('tl').offsetWidth/2+10,c=b.x+b.w/2;$('card').style.transform=`translate3d(${b.x}px,${b.y}px,0)`;$('card').style.setProperty('--tx',Math.round(clamp(c,inset.l+t,Math.max(inset.l+t,vw-inset.r-t))-c)+'px');document.documentElement.classList.toggle('up',b.y<112)}
let nameT=0;function named(){clearTimeout(nameT);if(!slim())return;moor();document.documentElement.classList.add('named');nameT=setTimeout(()=>document.documentElement.classList.remove('named'),3600)}
$('bk').onclick=()=>VO.nudge(-15);$('fw').onclick=()=>VO.nudge(15);
function refit(){V=plan(cur);if(running||VO.live)return;if(!moved&&!spot)fly(camAt(T),null,true);else again()}
function tuck(on){fold=on;try{localStorage.setItem('journey-fold',on?'1':'0')}catch(e){}closePop();const c={...cam};size();if(on)named();if(!moved&&!spot&&!running)cam=clampCam(c);refit();if(!still.matches)$('card').animate([{opacity:0},{opacity:1}],{duration:260,easing:'ease-out'});$(on?'untuck':'tuck').focus({preventScroll:true})}
$('tuck').onclick=()=>tuck(true);$('untuck').onclick=()=>tuck(false);$('tl').onclick=()=>$('list').onclick();
{ // drag it by anything but its slider; a tap is still a tap
  const c=$('card');let p=null;
  c.addEventListener('pointerdown',e=>{if(!slim()||e.button||e.target.closest('#sl'))return;const b=barAt();p={id:e.pointerId,x:e.clientX,y:e.clientY,b,on:false}});
  addEventListener('pointermove',e=>{if(!p||e.pointerId!==p.id)return;const dx=e.clientX-p.x,dy=e.clientY-p.y,b=p.b;if(!p.on){if(Math.hypot(dx,dy)<8)return;p.on=true;try{c.setPointerCapture(p.id)}catch(x){}c.classList.add('held')}
    berth=[b.x1>b.x0?clamp((b.x+dx-b.x0)/(b.x1-b.x0),0,1):.5,b.y1>b.y0?clamp((b.y+dy-b.y0)/(b.y1-b.y0),0,1):1];moor()});
  const end=e=>{if(!p||e.pointerId!==p.id)return;const on=p.on;p=null;if(!on)return;c.classList.remove('held');const eat=x=>{x.stopPropagation();x.preventDefault()};c.addEventListener('click',eat,{capture:true,once:true});setTimeout(()=>c.removeEventListener('click',eat,true),60);
    try{localStorage.setItem('journey-bar',JSON.stringify(berth.map(v=>+v.toFixed(3))))}catch(x){}refit()};
  addEventListener('pointerup',end);addEventListener('pointercancel',end);
}
/* ---------- fit the screen, then begin ---------- */
let began=false;
function size(){
  dress();
  const a=$('app').getBoundingClientRect(),m=$('map').getBoundingClientRect(),z=$('probe').offsetHeight/20||1; // the reader's own text size
  document.documentElement.style.setProperty('--k',Math.min(1,1.14/z));U=clamp(z,1,1.14);
  vw=m.width;H=a.height;dpr=Math.min(3,devicePixelRatio||1);
  const w=Math.round(vw*dpr),h=Math.round(H*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  moor();if(!ter)return;$('card').classList.add('snap');gauge();sheet(calm());vh=wide()?H:viewH(calm());V=plan(cur);dur=length(cur);tail=STEPS[cur].end||1500;dial();if(began&&!moved&&!running&&!VO.live&&T>0&&!spot)cam={...camAt(T)};requestAnimationFrame(()=>$('card').classList.remove('snap'));again();
}
setPlay(false);try{const h=parseInt(localStorage.getItem('journey-panel'));if(h>=0)own=h}catch(e){}
try{const r=localStorage.getItem('journey-at'),o=localStorage.getItem('journey-step');cur=r?Math.max(0,STEPS.findIndex(s=>s.r===r),STEPS.findIndex(s=>s.r.split(':')[0]===r.split(':')[0])):o?clamp(+o+(+o>=7?1:0),0,STEPS.length-1):0}catch(e){}
card();const ro=new ResizeObserver(size);ro.observe($('app'));
Promise.all([load('terrain.jpg'),load('pieces.webp'),load('lord.webp')]).then(([a,b,c])=>{ter=a;sheetPic=b;lordPic=c;$('wait').hidden=true;T=cur?2:0;size();began=true;VO.begin();cam=cur?{...V.B}:clampCam({x:38.2*COS,y:-33.2,s:1});warm();
  if(cur)draw();else{draw();setTimeout(()=>{if(cur===0&&!moved&&T<1&&!VO.live)go(0)},700)}
  document.fonts&&document.fonts.ready.then(()=>{for(const k in off)delete off[k];again()});return load('burnt.webp')}).then(b=>{burnt=b;again();return load('vale.webp')}).then(b=>{vale=b;again()})
.catch(()=>{if(!ter)$('wait').textContent='The map picture didn’t load. Close this and open it again.'});
window.__map={scene:t=>crowd(cur,t,cam.s).flatMap(G=>G.who.map(o=>[o.w,o.kind,o.mute?'':o.name,G.place||''])),at:(x,y,s)=>{moved=true;cam=clampCam({x:x*COS,y:-y,s});draw();setTimeout(draw,700);backTo()},go,J,hits:()=>hits,state:()=>({cur,T,cam,vh,hT,hR,moved,V}),plan:i=>{const c=cur,q=V;cur=i;V=plan(i);dur=length(i);tail=STEPS[i].end||1500;const o={dur,tail};cur=c;V=q;return o},VO,CLIP,light};
}
