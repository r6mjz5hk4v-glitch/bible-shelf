// The moving pictures. Loaded only when one is about to be shown; the still picture under it is always there first.
window.Film=(()=>{
// A scene is painted once into two pictures: its colors, and a map of how near each part is (red), what is water (green)
// and what gives light (blue). The graphics chip then lights it, moves it, and can redraw it as an engraving or as glass.
const VS=`attribute vec2 a;varying vec2 uv;void main(){uv=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}`;
const FS=`precision highp float;varying vec2 uv;uniform sampler2D C,D;uniform float t,cloud,rays,fogA,flash,wind,hor,disc,dark;uniform vec2 L;uniform vec3 s0,s1,s2,lc,fogc,cl;
const vec2 A=vec2(1.,1.075);
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
float rg(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*(1.-abs(n(p)*2.-1.));p=mat2(1.7,1.1,-1.1,1.7)*p;a*=.5;}return v;}
float cn(vec2 p){vec2 q=p*vec2(1.7,3.9)+vec2(t*.012*wind,0.);float w=fb(q+vec2(3.1,t*.008));float v=fb(q+vec2(w*1.7,w*1.1));return clamp((v-.5)*1.75+.5,0.,1.);}
vec4 clouds(vec2 p){float v=cn(p),d=smoothstep(.60-.42*cloud,.92-.34*cloud,v);vec2 e=normalize(L*A-p+1e-4)*.03;float lit=clamp((v-cn(p+e))*3.2+.30,0.,1.);float near=exp(-length(p-L*A)*2.6);
  vec3 c=mix(cl*(1.25-.95*v),lc*1.1,lit*(.12+.95*near)*(1.-.45*v));return vec4(c,d*(1.-.75*(1.-disc)*exp(-length((p-L*A)*vec2(1.,1.5))*8.)));}
vec3 sky(vec2 p,out float cd,out float cv){float y=p.y/A.y/hor;vec3 c=mix(s0,s1,smoothstep(.1,.72,y));c=mix(c,s2,smoothstep(.55,1.02,y));float d=length(p-L*A);
  c+=lc*(exp(-d*9.)*(.25+.5*disc)+exp(-d*3.2)*.34)*(1.-dark);c=mix(c,vec3(2.,1.8,1.45),disc*smoothstep(.054,.044,d));vec4 k=clouds(p);k.a*=smoothstep(1.04,.86,y)*.8+.2;c=mix(c,k.rgb,k.a*.92);cd=k.a;cv=cn(p);return c;}
vec3 film(vec2 u,out float dp,out float al,out float wt,out float cd,out float cv){
  vec4 m=texture2D(D,u);u.x+=sin(t*.16)*.005*(m.r-.35);m=texture2D(D,u);
  if(m.g>.3){float a=m.g*(.0022+.004*m.r);vec2 z=u+a*vec2(n(vec2(u.x*34.,u.y*120.-t*1.1))-.5,n(vec2(u.x*22.+t*.5,u.y*70.))-.5)*2.2;if(texture2D(D,z).g>.3)u=z;m=texture2D(D,u);}
  if(m.b>.3)u.x+=(n(vec2(u.x*30.,u.y*26.+t*2.6))-.5)*.016*m.b;
  vec4 c=texture2D(C,u);m=texture2D(D,u);vec2 p=u*A;dp=m.r;wt=m.g;al=c.a;vec3 s=sky(p,cd,cv);vec2 tl=L*A-p;float dl=length(tl);vec2 dir=tl/max(dl,1e-3);
  vec3 o=c.rgb;
  if(m.g<.08&&m.b<.3&&m.r>.05){float sc=mix(95.,34.,m.r);vec2 r=p*vec2(sc,sc*1.25);float a=rg(r),b=rg(r+dir*.22);o*=.86+.26*a;o+=o*clamp((a-b)*.75,-.25,.32);}
  if(m.g>.3){float g=n(vec2(p.x*46.+t*.35,p.y*210.-t*.7))*n(vec2(p.x*24.-t*.3,p.y*120.+t*.4));float path=exp(-abs(p.x-L.x)*mix(9.,3.6,m.r));o+=lc*smoothstep(.34,.72,g)*(path*1.05+.06)*m.g*(1.-dark*.6);o*=.86+.3*n(vec2(p.x*20.,p.y*90.-t*.5));}
  o*=mix(1.,1.28,smoothstep(.935,.95,m.b));
  float e1=m.r-texture2D(D,u+dir*vec2(.0045,.0042)).r,e2=m.r-texture2D(D,u+dir*vec2(.010,.0094)).r;float rim=(smoothstep(.03,.14,e1)+.45*smoothstep(.03,.2,e2))*(1.-m.g*.7);o+=lc*rim*(.24+.95*exp(-dl*2.6));
  o=mix(o,fogc,clamp(fogA*pow(1.-m.r,1.5)*(.55+.8*fb(p*vec2(3.,6.)+vec2(t*.03,0.))),0.,.94)*(1.-m.b)*step(.03,m.r));
  vec3 q=mix(s,o,c.a);
  if(m.b>.02&&c.a*step(.5,m.b)<.5||m.b>.02&&m.b<.945){float up=p.y*7.+t*1.5,f=fb(vec2(p.x*24.+sin(p.y*20.+t*2.)*.5,up))*.62+fb(vec2(p.x*52.,up*2.3+t))*.38,a=smoothstep(.50,.86,f*.62+m.b*.92-.12);vec3 k=mix(vec3(.95,.25,.07),vec3(1.,.62,.20),smoothstep(.3,.7,a));k=mix(k,vec3(1.,.95,.74),smoothstep(.62,1.,a*m.b*1.35));q=mix(q,k*1.12,a);}
  float g=0.;for(int i=0;i<10;i++){float f=float(i)*.6283;g+=texture2D(D,u+vec2(cos(f),sin(f))*(.012+.011*mod(float(i),3.))).b;}q+=vec3(1.,.56,.2)*g*.05*(.85+.15*sin(t*5.+p.x*9.))*(1.-m.b);
  float r=0.;vec2 st=(L-u)/26.,w=u+st*h(gl_FragCoord.xy*.017+fract(t))*1.;for(int i=0;i<26;i++){r+=(1.-texture2D(C,w).a)*(1.-float(i)*.012);w+=st;}float an=atan(tl.y,tl.x);q+=lc*rays*(r/26.)*exp(-dl*1.55)*mix(.25+1.15*smoothstep(.35,.8,n(vec2(an*7.,t*.10)))*smoothstep(.1,-.5,tl.y),.8+.2*n(vec2(an*9.,t*.12)),disc);
  q+=vec3(.55,.68,.9)*flash*(.3+.7*(1.-c.a))*.8;return q;}
float ln(float v,float w){float s=abs(fract(v)-.5)*2.;return smoothstep(w+.34,w-.34,s)*smoothstep(0.02,.12,w);}
void main(){float dp,al,wt,cd,cv;vec3 c=film(uv,dp,al,wt,cd,cv);vec2 p=uv*A,P=uv*vec2(400.,430.);vec3 bg=vec3(.078,.251,.353);float top=smoothstep(.0,.52,uv.y);
  {c=mix(c*.62+bg*.2,c,top);c=c/(1.+max(max(c.r,c.g),c.b)*.16)*1.12;c+=(h(gl_FragCoord.xy+fract(t)*61.)-.5)*.035;c*=1.-.28*pow(abs(uv.x-.5)*2.,3.);}
  c=mix(c,bg,smoothstep(.93,1.,uv.y));gl_FragColor=vec4(c,1.);}`;
const W=400,H=430,Z=2.5;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function Board(){
  const mk=()=>{const c=document.createElement('canvas');c.width=W*Z;c.height=H*Z;const g=c.getContext('2d');g.scale(Z,Z);g.lineCap='round';g.lineJoin='round';return g},c=mk(),d=mk();d.fillStyle='#000';d.fillRect(0,0,W,H);
  const ink=(g,f,b)=>{if(typeof f==='string')return f;const q=f.x?g.createLinearGradient(f.x[0],0,f.x[1],0):g.createLinearGradient(0,f.y[0],0,f.y[1]);f.c.forEach((k,i)=>q.addColorStop(i/(f.c.length-1),k));return q};
  const dm=(z,w,l)=>{const k=v=>`rgb(${Math.round(v*255)},${Math.round(w*255)},${Math.round(l*255)})`;return typeof z==='number'?k(z):{...z,c:z.d.map(k)}};
  const o={c,d,
    // fill (or stroke, with lw) a path in both pictures. z: nearness 0 to 1
    put(p,f,z,{w=0,l=0,lw=0,a=1,only,s=0}={}){if(s)w=.15;const q=p instanceof Path2D?p:new Path2D(p);for(const g of[c,d]){if(g===d&&only)continue;g.globalAlpha=g===c?a:1;const s=g===c?ink(c,f):ink(d,dm(z,w,l));if(lw){g.strokeStyle=s;g.lineWidth=lw;g.stroke(q)}else{g.fillStyle=s;g.fill(q)}g.globalAlpha=1}},
    // light and shade on what is already there
    tone(p,f,a,lw=0){c.save();c.globalCompositeOperation='source-atop';c.globalAlpha=a;const q=p instanceof Path2D?p:new Path2D(p);if(lw){c.strokeStyle=ink(c,f);c.lineWidth=lw;c.stroke(q)}else{c.fillStyle=ink(c,f);c.fill(q)}c.restore()},
    // flame: a soft column of heat, brightest low down
    flame(x,y,w,h,k=1){d.save();d.globalCompositeOperation='lighter';const N=Math.max(10,Math.ceil(h/w*3));for(let i=0;i<N;i++){const u=i/(N-1),R=w*(1-u*.55)*(.86+.14*Math.sin(i*2.1)),yy=y-u*h,q=d.createRadialGradient(x,yy,0,x,yy,R);q.addColorStop(0,`rgba(0,0,255,${.56*k*(1-u*.40)})`);q.addColorStop(1,'rgba(0,0,255,0)');d.fillStyle=q;d.fillRect(x-R,yy-R,R*2,R*2)}d.globalCompositeOperation='darken';d.fillStyle='rgb(255,255,234)';d.fillRect(x-w*1.2,y-h-w*1.2,w*2.4,h+w*2.4);d.restore()},
    at(x,y,s,r,fn){for(const g of[c,d]){g.save();g.translate(x,y);g.rotate(r||0);g.scale(s,s)}fn();c.restore();d.restore()}};return o}
// ---- things to draw with
const ridge=(y,amp,seed,{x0=-10,x1=410,rough=.55,pow=1,f}={})=>{const R=rng(seed);let p=[0,0];let a=1;for(let k=0;k<8;k++){const q=[];for(let i=0;i<p.length-1;i++)q.push(p[i],(p[i]+p[i+1])/2+(R()-.5)*a);q.push(p.at(-1));p=q;a*=rough}
  const m=p.length-1,pt=p.map((v,i)=>{const x=x0+(x1-x0)*i/m;return[x,y-amp*(v*1.4)*pow-(f?f(x):0)]});return{pt,d:'M'+pt.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L')+`L${x1} 440L${x0} 440Z`,y:x=>{const i=Math.max(0,Math.min(m-1,Math.floor((x-x0)/(x1-x0)*m)));return pt[i][1]}}};
const bump=(cx,w,h,p=1.6)=>x=>h*Math.exp(-Math.pow(Math.abs(x-cx)/w,p));
function palm(o,x,y,h,lean,z,col,seed=1){const R=rng(seed),tx=x+lean,ty=y-h,mx=x+lean*.25,my=y-h*.55,w=h*.035;o.put(`M${x-w*1.5} ${y}Q${mx-w} ${my} ${tx-w*.6} ${ty}L${tx+w*.6} ${ty}Q${mx+w} ${my} ${x+w*1.7} ${y}Z`,col,z);
  for(let i=0;i<13;i++){const a=-Math.PI*(1.12-i/12*1.24)+(R()-.5)*.16,l=h*(.46+R()*.12),ex=Math.cos(a)*l,ey=Math.sin(a)*l*.72,dr=l*(.34+.3*Math.abs(Math.cos(a)));let d='',px=tx,py=ty;const P=new Path2D();for(let k=0;k<=15;k++){const u=k/15,qx=tx+ex*u,qy=ty+ey*u+dr*u*u;if(k){P.moveTo(px,py);P.lineTo(qx,qy);const L=l*.3*Math.sin(Math.PI*Math.min(1,.18+u*.86))+1,th=Math.atan2(qy-py,qx-px);for(const s of[-1,1]){const b=th+s*(.75-.2*u);P.moveTo(qx,qy);P.quadraticCurveTo(qx+Math.cos(b)*L*.6,qy+Math.sin(b)*L*.6,qx+Math.cos(b)*L,qy+Math.sin(b)*L+L*.3)}}px=qx;py=qy}o.put(P,col,z-.01+R()*.02,{lw:Math.max(.55,h*.011)})}}
function tree(o,x,y,s,z,col,leaf,seed=3){const R=rng(seed),ends=[];(function br(x,y,l,a,w,n){const ex=x+Math.cos(a)*l,ey=y+Math.sin(a)*l,c=(R()-.5)*l*.5;o.put(`M${x} ${y}Q${(x+ex)/2+c} ${(y+ey)/2} ${ex} ${ey}`,col,z,{lw:w});if(!n){ends.push([ex,ey]);return}if(n<3)ends.push([ex,ey]);const m=n>3?2:2+(R()>.6);for(let i=0;i<m;i++)br(ex,ey,l*(.66+R()*.2),a+(i-(m-1)/2)*(.62+R()*.5)+(R()-.5)*.35,w*.62,n-1)})(x,y,s*.3,-Math.PI/2+(R()-.5)*.2,s*.075,5);
  for(const[ex,ey]of ends)for(let i=0;i<20;i++){const a=R()*7,q=Math.sqrt(R())*s*.125,r=s*(.012+R()*.022);o.put(`M${ex+Math.cos(a)*q-r} ${ey+Math.sin(a)*q}q${r} ${-r*1.3} ${r*2} 0q${-r} ${r*1.3} ${-r*2} 0`,leaf[Math.floor(R()*leaf.length)],z-.02+R()*.04)}}
function person(o,x,y,h,z,col,{staff,horn,raise,pack,flip,lean=0}={}){o.at(x,y,h,lean,()=>{const f=flip?-1:1,q=d=>d.replace(/(-?[\d.]+),(-?[\d.]+)/g,(_,a,b)=>`${f*a} ${b}`);
  o.put(q('M-.17,0C-.2,-.3 -.15,-.55 -.12,-.7C-.1,-.8 -.05,-.8 0,-.82C.06,-.8 .11,-.79 .125,-.69C.16,-.5 .17,-.28 .2,0C.1,.03 -.08,.03 -.17,0Z'),col,z,{s:1});o.put(q('M-.085,-.9C-.09,-1.01 .08,-1.02 .085,-.9C.09,-.84 .05,-.79 .0,-.79C-.02,-.76 -.1,-.7 -.12,-.64C-.13,-.75 -.09,-.82 -.085,-.9Z'),col,z,{s:1});
  if(staff)o.put(q('M.27,.01L.25,-1.12C.24,-1.2 .15,-1.2 .15,-1.13'),col,z,{lw:.035,s:1}),o.put(q('M.1,-.7C.18,-.62 .22,-.62 .27,-.64L.26,-.57C.18,-.54 .1,-.55 .07,-.6Z'),col,z,{s:1});
  if(raise)o.put(q('M.06,-.76C.18,-.86 .25,-.98 .3,-1.12L.36,-1.1C.32,-.92 .22,-.74 .1,-.62Z'),col,z,{s:1}),o.put(q('M-.12,-.74C-.24,-.8 -.32,-.9 -.38,-1.04L-.43,-1.01C-.38,-.84 -.26,-.68 -.12,-.62Z'),col,z,{s:1}),o.put(q('M.37,-.55L.32,-1.75'),col,z,{lw:.035,s:1});
  if(horn)o.put(q('M.06,-.9C.2,-.86 .3,-.92 .36,-1.12L.47,-1.08C.42,-.84 .24,-.76 .07,-.86Z'),horn,z,{s:1}),o.put(q('M.06,-.7C.16,-.68 .22,-.76 .26,-.88L.32,-.85C.28,-.68 .18,-.58 .06,-.6Z'),col,z,{s:1});
  if(pack)o.put(q('M-.2,-.98C-.22,-1.16 .16,-1.2 .2,-1.02C.18,-.95 -.14,-.93 -.2,-.98Z'),pack,z,{s:1})})}
const puff=(o,x,y,r,c,a)=>{const g=o.c,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,c.slice(0,7)+'00');g.globalAlpha=a;g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);g.globalAlpha=1};

const bank=(r,close)=>'M'+r.pt.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L')+'L'+close.map(q=>q.join(' ')).join('L')+'Z';
const LOOK={
creation:{name:'Creation',L:[.5,.672],s0:[.05,.17,.27],s1:[.13,.40,.52],s2:[.98,.70,.42],lc:[1,.80,.50],fog:[.93,.66,.44],cl:[.20,.34,.44],cloud:.62,rays:.62,fogA:.72,wind:1,hor:.7,disc:1,dark:0,fx:'birds',draw(o){
  const R=rng(8);o.put(ridge(288,16,5,{f:x=>bump(52,46,58,1.5)(x)+bump(118,30,22)(x)+bump(352,58,66,1.5)(x)+bump(276,34,22)(x)-6}).d,'#4b7389',.12);
  o.put(ridge(296,12,11,{f:x=>bump(10,60,58,1.7)(x)+bump(398,54,52,1.7)(x)-9,rough:.6}).d,'#24505f',.26);
  o.put('M-5 300H405V435H-5Z',{y:[300,430],c:['#f0bd80','#4f97a6','#17607a','#0d3f55']},{y:[300,430],d:[.16,.85]},{w:1});
  // left cliff with a waterfall and a great tree
  const a=ridge(300,15,21,{x0:-10,x1:134,rough:.62,f:x=>bump(-6,78,74,2)(x)-10});o.put(bank(a,[[120,330],[92,346],[70,352],[30,366],[-10,372]]),{y:[220,370],c:['#2d6a4d','#1d4a3c','#122f33']},.62);
  for(let i=0;i<26;i++)o.tone(`M${R()*120-6} ${255+R()*90}l${4+R()*10} ${8+R()*16}`,R()>.5?'#5c8f5c':'#0c2529',.35,1.6);
  o.put('M78 276C82 290 80 304 84 338L96 338C92 312 94 296 88 278Z',{y:[276,338],c:['#fff1d6','#cfe9ee']},.64,{w:.2});for(let i=0;i<9;i++)puff(o,90+(R()-.5)*26,338+R()*5,7+R()*6,'#f4e6cf',.35);
  tree(o,34,a.y(34)+4,92,.7,'#2a2320',['#2f7a4e','#4c9a58','#1f5a41','#8dbb5c'],14);tree(o,100,a.y(100)+3,34,.66,'#2a2320',['#2f7a4e','#1f5a41','#5da05c'],9);
  for(let i=0;i<70;i++){const x=-6+R()*122,y=a.y(x)+2;o.put(`M${x} ${y}q${(R()-.5)*5} ${-4-R()*5} ${(R()-.5)*8} ${-6-R()*6}`,['#2f7a4e','#5da05c','#1f5a41'][i%3],.66,{lw:1})}
  // right bank in front, with palms
  const b=ridge(392,16,33,{x0:236,x1:412,rough:.6,f:x=>bump(420,120,78,1.8)(x)-12});o.put(bank(b,[[412,440],[190,440],[214,420]]),{y:[310,430],c:['#24584a','#123a37','#0b2530']},.92);
  palm(o,344,b.y(344)+5,104,-26,.95,'#1a3a30',4);palm(o,378,b.y(378)+5,78,16,.93,'#1d4435',7);palm(o,308,b.y(308)+4,46,-14,.9,'#1d4435',5);
  for(let i=0;i<150;i++){const x=240+R()*165,y=b.y(x)+3+R()*3;o.put(`M${x} ${y}q${(R()-.5)*8} ${-7-R()*7} ${(R()-.5)*16} ${-10-R()*9}`,['#2c6b4d','#173f38','#4a8a55'][i%3],.94+R()*.05,{lw:1.2})}
  for(let i=0;i<34;i++){const x=250+R()*150,y=b.y(x)-3-R()*6;o.put(`M${x} ${y}m-1.700 0a1.700 1.700 0 1 0 3.400 0a1.700 1.700 0 1 0 -3.400 0`,['#ffd9a0','#ff9d7a','#fff1d6'][i%3],1)}}},
sea:{name:'Red Sea',L:[.5,.545],s0:[.03,.11,.18],s1:[.09,.25,.36],s2:[.62,.36,.26],lc:[1,.66,.34],fog:[.95,.55,.30],cl:[.10,.19,.27],cloud:.95,rays:.5,fogA:.42,wind:3,hor:.64,disc:0,dark:.25,fx:'embers',draw(o){
  const R=rng(5),vx=200,vy=272;
  for(const s of[-1,1]){const X=v=>vx+s*v,top=[],bot=[];for(let i=0;i<=40;i++){const u=i/40,x=13+u*u*214;top.push([X(x),vy-4-Math.pow(u,1.25)*150+(R()-.5)*7*u-Math.sin(u*9)*5*u]);bot.push([X(12+u*u*214),vy+2+Math.pow(u,1.7)*172])}
    const d='M'+top.map(q=>q.join(' ')).join('L')+'L'+bot.reverse().map(q=>q.join(' ')).join('L')+'Z';bot.reverse();
    o.put(d,{x:s<0?[0,200]:[400,200],c:['#0a2f44','#135a72','#2a8c9c','#ffc27a']},{x:s<0?[0,200]:[400,200],d:[.96,.6,.3,.1]},{w:.95});
    // layers in the wall of water, all running to the far end
    for(let k=0;k<46;k++){const f=R(),p=new Path2D(),j=R()*9;for(let i=1;i<=40;i++){const x=top[i][0]+(bot[i][0]-top[i][0])*f,y=top[i][1]+(bot[i][1]-top[i][1])*f+Math.sin(i*.55+j)*2.6*(i/40);i===1?p.moveTo(x,y):p.lineTo(x,y)}o.tone(p,R()>.45?'#9be0e4':'#06202f',.12+R()*.24,.6+R()*2.6)}
    for(let k=0;k<11;k++){const i=14+Math.floor(R()*20),f=.25+R()*.5,x=top[i][0]+(bot[i][0]-top[i][0])*f,y=top[i][1]+(bot[i][1]-top[i][1])*f,l=(3+R()*6)*i/26;o.tone(`M${x-l} ${y}Q${x} ${y-l*.55} ${x+l*.7} ${y}l${l*.5} ${-l*.35}v${l*.7}l${-l*.5} ${-l*.35}Q${x} ${y+l*.55} ${x-l} ${y}Z`,'#04202d',.62)}
    // foam curling off the top
    for(let k=0;k<1300;k++){const u=Math.pow(R(),.55),i=Math.min(39,Math.floor(u*40)),x=top[i][0]+(R()-.5)*10*u,y=top[i][1]+(R()+R()-1.15)*13*u,r=(.3+R()*R()*2.1)*u;o.put(`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`,R()>.3?'#dff4f2':'#8cc9d0',.12+.86*u*u,{a:.25+R()*.5,w:.6})}
    for(let k=0;k<70;k++){const i=16+Math.floor(R()*24),x=top[i][0]-s*R()*5,y=top[i][1]+2,l=(10+R()*34)*i/40;o.tone(`M${x} ${y}q${-s*3} ${l*.5} ${-s*1.5} ${l}`,'#e7f8f6',.10+R()*.26,.7+R()*1.6)}}
  // the dry way through
  o.put('M185 274H215C246 300 330 372 440 440H-40C70 372 154 300 185 274Z',{y:[272,436],c:['#ffcf8e','#b98457','#6d4a37','#3a2c2a']},{y:[272,436],d:[.1,.9]});
  for(let i=0;i<150;i++){const u=R(),y=278+u*u*156,w=8+(y-274)*1.12,x=vx+(R()-.5)*2*w*.94,r=.5+u*u*4.5;o.tone(`M${x-r*1.6} ${y}Q${x-r} ${y-r} ${x} ${y-r*.9}T${x+r*1.6} ${y}Z`,R()>.5?'#e7b27a':'#2a1d1d',.35+R()*.3)}
  for(let i=0;i<5;i++)o.tone(`M${193+i*3.5} 276Q${170+i*15} 330 ${60+i*70} 436`,'#ffdca4',.13,2.5);
  // pillar of fire at the far end
  o.flame(200,276,30,225,1);o.flame(200,276,17,215,1);
  // the people, far to near
  const C=['#3b2a2c','#4a3230','#2e3038','#563a30','#33262a','#47403c'],ps=[];for(let i=0;i<120;i++){const u=Math.pow(R(),.8);ps.push(u)}ps.sort((a,b)=>a-b);
  for(const u of ps){const y=277+Math.pow(u,1.75)*132,h=(4+Math.pow(u,1.6)*43)*(R()<.22?.62:1),w=6+(y-275)*.86,x=vx+(R()-.5)*2*w*.9;person(o,x,y,h,.14+u*.76,C[Math.floor(R()*6)],{staff:R()<.2,pack:R()<.28?'#7a5a3e':0,flip:R()<.5,lean:(R()-.5)*.08})}
  // Moses on a rock, staff up
  o.put('M-8 440V368L14 356 30 338 52 332 74 338 92 360 108 372 124 440Z',{y:[330,440],c:['#4a3a36','#211c22']},.97);for(let i=0;i<16;i++)o.tone(`M${R()*110} ${345+R()*80}l${(R()-.3)*18} ${8+R()*16}`,R()>.5?'#8a6a55':'#0f0d12',.4,1.8);
  person(o,60,335,58,1,'#2b2027',{raise:1})}},
jericho:{name:'Jericho',L:[.735,.60],s0:[.07,.15,.24],s1:[.33,.33,.40],s2:[1,.62,.34],lc:[1,.72,.40],fog:[.98,.66,.42],cl:[.33,.27,.30],cloud:.55,rays:.75,fogA:.62,wind:1.4,hor:.7,disc:1,dark:0,fx:'dust',draw(o){
  const R=rng(12);o.put(ridge(290,20,41,{f:x=>bump(60,90,40)(x)+bump(330,70,26)(x)}).d,'#f3c096',.08);o.put(ridge(312,14,17,{f:x=>bump(210,130,16)(x)}).d,'#d59a7c',.16);
  const hill=ridge(344,8,23,{f:x=>bump(205,120,46,2.4)(x)});
  const block=(x,y,w,h,z,c)=>{o.put(`M${x} ${y}V${y-h}h${w}V${y}Z`,{y:[y-h,y],c:[c[0],c[1]]},z);for(let i=0;i<h/6;i++)for(let j=0;j<w/9;j++)if(R()<.5)o.tone(`M${x+j*9+(i%2)*4} ${y-h+i*6+3}h${5+R()*3}`,R()>.5?'#e7b98a':'#2e1f22',.22,1.1)};
  const cren=(x,y,w,z,c)=>{for(let i=0;i<w/8;i++)o.put(`M${x+i*8} ${y}v-5h4.500v5Z`,c,z)};
  // houses inside, then the wall
  for(let i=0;i<30;i++){const x=110+R()*190,w=12+R()*16,h=14+R()*30,y=306;block(x,y,w,h,.36+R()*.04,['#a87a62','#6b4a48']);if(R()<.6)o.put(`M${x+w/2-1.500} ${y-h+9}h3v4h-3Z`,'#ffd9a0',.4,{l:1})}
  block(196,302,26,74,.42,['#9a6e5a','#5d4244']);cren(195,228,28,.42,'#9a6e5a');
  const c1=['#8d6150','#4a3137'];block(84,322,82,40,.52,c1);cren(84,282,82,.52,c1[0]);block(232,322,92,42,.52,c1);cren(232,280,92,.52,c1[0]);
  for(const[x,h]of[[78,62],[128,56],[236,60],[284,66],[318,54]]){block(x,325,22,h,.56,['#7f5548','#3d2a31']);cren(x-1,325-h,24,.56,'#7f5548');o.put(`M${x+9} ${325-h+18}h4v7h-4Z`,'#2a1b20',.56)}
  // the stretch that is coming down
  o.put('M160 324V288L168 296 172 284 180 300 188 296 194 310 204 306 212 316 222 300 228 304 234 290V324Z',{y:[284,324],c:c1},.54);
  for(let i=0;i<64;i++){const u=R(),x=162+R()*74,y=262+u*66,s=2.5+R()*7;o.at(x,y,1,R()*3,()=>o.put(`M${-s} ${-s*.6}h${s*2}v${s*1.2}h${-s*2}Z`,['#b98468','#7a5349','#94695a'][i%3],.6+R()*.06))}
  for(let i=0;i<46;i++)puff(o,196+(R()-.5)*120,322-R()*R()*74,12+R()*24,['#f3c08d','#c99572','#e7ab7c'][i%3],.20+R()*.2);
  o.put(hill.d,{y:[300,420],c:['#7d5648','#54393a','#2f2429']},.6);for(let i=0;i<120;i++){const x=R()*400,y=hill.y(x)+R()*80;o.tone(`M${x} ${y}q${6+R()*10} ${-2+R()*3} ${12+R()*22} ${R()*4}`,R()>.5?'#e0a878':'#2a1d22',.28,1.4)}
  // the army circling, small
  for(let i=0;i<58;i++){const x=6+i*6.900+R()*3,y=356+Math.sin(x*.02)*5+R()*3;person(o,x,y,13+R()*2,.72,'#33262a',{});if(i%3===0)o.put(`M${x+3} ${y}V${y-23}`,'#2a2026',.72,{lw:.8})}
  // the priests with the horns, and the ark
  const near=ridge(404,8,51,{f:x=>6*Math.sin(x*.012)});o.put(near.d,{y:[390,430],c:['#5b4038','#211a22']},.86);
  for(let i=0;i<7;i++){const x=202+i*29;person(o,x,near.y(x)+3,44+(i%2)*2,.93,['#3a2c30','#2f2a33'][i%2],{horn:'#c99a5e'})}
  o.put('M66 368L172 366',"#6e4a22",.95,{lw:2.4});o.put('M66 375L172 373',"#6e4a22",.95,{lw:2.4});o.put('M98 374V350H142V373Z',{y:[350,374],c:['#ffdf9a','#a86e2c']},.95,{s:1});o.put('M96 350H144V346H96Z','#ffe9b8',.95,{s:1});o.put('M102 346C104 332 116 332 119 343C113 338 108 340 106 346ZM138 346C136 332 124 332 121 343C127 338 132 340 134 346Z','#ffe09a',.95,{s:1});
  for(const x of[72,84,156,168])person(o,x,near.y(x)+4,42,.96,'#2f262c',{});
  palm(o,20,400,92,12,.97,'#1f2a28',12);palm(o,388,404,70,-10,.95,'#1f2a28',15)}},
storm:{name:'The storm',L:[.68,.33],s0:[.03,.08,.12],s1:[.08,.17,.23],s2:[.26,.41,.46],lc:[.80,.90,.84],fog:[.24,.37,.42],cl:[.10,.17,.21],cloud:1,rays:1.5,fogA:.75,wind:6,hor:.72,disc:0,dark:.35,fx:'rain',draw(o){
  const R=rng(31);
  const wave=(y,a,z,cs,seed,f)=>{const q=rng(seed),k=.022+q()*.008,ph=q()*7,pt=[];for(let x=-10;x<=412;x+=3){const s=Math.sin(x*k+ph),e=Math.pow(.5+.5*s,2.3),sm=Math.sin(x*k*2.7+ph*2)*.16+Math.sin(x*k*6.1)*.06;pt.push([x,y-a*(e+sm)-(f?f(x):0)])}
    o.put('M'+pt.map(p=>p[0]+' '+p[1].toFixed(1)).join('L')+'L412 440L-10 440Z',{y:[y-a,y+a*1.7],c:cs},z,{w:.75});
    // streaks running up the face, foam blown off the crest
    for(let i=0;i<120;i++){const j=Math.floor(q()*(pt.length-16)),off=4+q()*a*1.5,p=new Path2D();for(let m=0;m<14;m++){const v=pt[j+m];m?p.lineTo(v[0],v[1]+off+Math.sin(m*.8+i)*1.2):p.moveTo(v[0],v[1]+off)}o.tone(p,q()>.5?'#bfe3e2':'#04161f',.07+q()*.2,.6+q()*1.8*z)}
    for(let i=0;i<pt.length-1;i++){const s=Math.pow(Math.max(0,(y-pt[i][1])/a),1.6);for(let m=0;m<13;m++)if(q()<s*.95){const r=(.25+q()*q()*1.7)*(.5+z),x=pt[i][0]+(q()-.2)*12,yy=pt[i][1]+(q()+q()-.8)*8*z;o.put(`M${x-r} ${yy}a${r} ${r*.8} 0 1 0 ${2*r} 0a${r} ${r*.8} 0 1 0 ${-2*r} 0`,'#e9f6f3',z+.01,{a:.2+q()*.5,w:.6})}}
    return x=>pt[Math.max(0,Math.min(pt.length-1,Math.round((x+10)/3)))][1]};
  wave(306,9,.16,['#7fa9ad','#3f7180'],3);wave(320,16,.3,['#5f929a','#255a6b'],8);const w3=wave(346,30,.5,['#4b8590','#1a4a5c','#103546'],14,bump(164,60,22,2));
  // the boat, riding the third wave
  o.at(166,w3(166)+7,1.18,-.23,()=>{
    o.put('M-58 -13C-60 -26 -66 -34 -72 -40C-60 -36 -50 -25 -42 -21C-10 -15 24 -15 48 -22C58 -26 66 -35 72 -44C74 -30 66 -8 48 5C20 14 -28 13 -46 3C-54 -2 -57 -8 -58 -13Z',{y:[-40,10],c:['#8a5f3e','#4a3020','#22181a']},.6,{s:1});
    for(let i=0;i<4;i++)o.tone(`M${-56+i*3} ${-14+i*5.500}C-20 ${-8+i*5.500} 24 ${-8+i*5.500} ${60-i*4} ${-20+i*5.500}`,'#1a1012',.6,1);o.put('M-60 -16C-44 -22 -10 -15 24 -16 44 -20 60 -28 70 -42','#c08a58',.61,{lw:2});
    o.put('M-2 -14L3 -112',"#3a2820",.61,{lw:3.2});o.put('M-40 -92L46 -106',"#3a2820",.61,{lw:2.2});
    o.put('M-38 -92C-34 -70 -22 -50 -30 -30C-14 -34 0 -33 12 -30C16 -44 34 -40 38 -34C32 -56 46 -80 44 -105C18 -96 -12 -93 -38 -92Z',{x:[-40,46],c:['#8fa4a0','#e9e0c8','#fff4dc']},.63,{s:1});
    for(let i=0;i<7;i++)o.tone(`M${-28+i*11} ${-92-i*1.6}C${-24+i*11} -70 ${-30+i*11} -50 ${-24+i*10} -32`,'#5c6d6c',.4,1.3);o.put('M8 -58l9 5-5 9-7-3Z','#24424f',.55);
    o.put('M3 -112L-54 -20M3 -112L58 -26M-38 -92L-50 -22M45 -105L54 -28',"#2a1f1c",.62,{lw:.8});
    for(const[x,h]of[[-40,17],[-28,20],[-14,17],[20,19],[32,16],[44,18]])person(o,x,-11-(Math.abs(x)>36?5:0),h,.62,['#3a2b2c','#2c2a33'][Math.abs(x)%4?0:1],{lean:.25});
    o.put('M62 -46m-3.500 0a3.500 3.500 0 1 0 7 0a3.500 3.500 0 1 0 -7 0','#fff0c8',.64,{l:1});for(let i=0;i<3;i++)o.put(`M${-34+i*18} -6L${-52+i*18} 26`,"#3a2820",.64,{lw:1.8})});
  wave(372,24,.66,['#478290','#184757','#0f3544'],41);wave(388,44,.74,['#3c7885','#123c4b','#0b2937'],27);wave(434,58,.95,['#2c6472','#0d3140','#082230'],22)}}};

const swell=(o,y,a,z,cs,seed,f)=>{const q=rng(seed),k=.022+q()*.008,ph=q()*7,pt=[];for(let x=-10;x<=412;x+=3){const s=Math.sin(x*k+ph),e=Math.pow(.5+.5*s,2.3),sm=Math.sin(x*k*2.7+ph*2)*.16+Math.sin(x*k*6.1)*.06;pt.push([x,y-a*(e+sm)-(f?f(x):0)])}
  o.put('M'+pt.map(p=>p[0]+' '+p[1].toFixed(1)).join('L')+'L412 440L-10 440Z',{y:[y-a,y+a*1.7],c:cs},z,{w:.75});
  for(let i=0;i<120;i++){const j=Math.floor(q()*(pt.length-16)),off=4+q()*a*1.5,p=new Path2D();for(let m=0;m<14;m++){const v=pt[j+m];m?p.lineTo(v[0],v[1]+off+Math.sin(m*.8+i)*1.2):p.moveTo(v[0],v[1]+off)}o.tone(p,q()>.5?'#bfe3e2':'#04161f',.07+q()*.2,.6+q()*1.8*z)}
  for(let i=0;i<pt.length-1;i++){const s=Math.pow(Math.max(0,(y-pt[i][1])/a),1.6);for(let m=0;m<13;m++)if(q()<s*.95){const r=(.25+q()*q()*1.7)*(.5+z),x=pt[i][0]+(q()-.2)*12,yy=pt[i][1]+(q()+q()-.8)*8*z;o.put(`M${x-r} ${yy}a${r} ${r*.8} 0 1 0 ${2*r} 0a${r} ${r*.8} 0 1 0 ${-2*r} 0`,'#e9f6f3',z+.01,{a:.2+q()*.5,w:.6})}}
  return x=>pt[Math.max(0,Math.min(pt.length-1,Math.round((x+10)/3)))][1]};
const grass=(o,g,x0,x1,n,cs,z,h=1,seed=2)=>{const R=rng(seed);for(let i=0;i<n;i++){const x=x0+R()*(x1-x0),y=g(x)+2+R()*3;o.put(`M${x} ${y}q${(R()-.5)*8*h} ${(-7-R()*7)*h} ${(R()-.5)*16*h} ${(-10-R()*9)*h}`,cs[i%cs.length],z+R()*.04,{lw:1.2})}};
const dots=(o,g,x0,x1,n,cs,z,seed=5)=>{const R=rng(seed);for(let i=0;i<n;i++){const x=x0+R()*(x1-x0),y=g(x)-3-R()*7;o.put(`M${x} ${y}m-1.700 0a1.700 1.700 0 1 0 3.400 0a1.700 1.700 0 1 0 -3.400 0`,cs[i%cs.length],z)}};
const sheep=(o,x,y,h,z,f=1)=>o.at(x,y,h,0,()=>{const q=(d,c)=>o.put(d.replace(/(-?[\d.]+),(-?[\d.]+)/g,(_,a,b)=>`${f*a} ${b}`),c,z,{s:1});for(const a of[-.42,-.28,.22,.36])q(`M${a},0L${a+.02},-.4L${a+.1},-.4L${a+.09},0Z`,'#2a2422');q('M-.6,-.45C-.7,-.8 -.45,-.98 -.2,-.95C0,-1.08 .3,-1.02 .42,-.86C.62,-.78 .58,-.4 .4,-.32C.1,-.22 -.4,-.24 -.6,-.45Z','#d8cbb8');q('M.45,-.92C.55,-1.05 .75,-.98 .84,-.76C.82,-.66 .66,-.64 .52,-.7Z','#2f2826')});
Object.assign(LOOK,{
fall:{name:'The Fall',ref:'GEN.3',L:[.60,.56],s0:[.05,.13,.17],s1:[.16,.34,.32],s2:[.98,.76,.44],lc:[1,.80,.46],fog:[.80,.72,.42],cl:[.18,.30,.30],cloud:.4,rays:1.05,fogA:.75,wind:1,hor:.72,disc:0,dark:0,fx:'dust',draw(o){const R=rng(4);
  o.put(ridge(318,12,5,{f:x=>bump(20,90,60)(x)+bump(390,80,50)(x)}).d,'#4b7a58',.12);
  for(let i=0;i<13;i++){const x=-6+i*34+R()*14;if(x>120&&x<300)continue;tree(o,x,336+R()*8,90+R()*46,.24+R()*.1,'#33423a',['#3f7a50','#2f6646','#5a9a5c'],20+i)}
  const g=ridge(368,9,33,{f:x=>bump(130,90,16)(x)});o.put(g.d,{y:[340,430],c:['#3a7a46','#1c4a34','#0e2c26']},.6);grass(o,g.y,-5,405,260,['#3f8a4c','#245c3a','#6fae58'],.62,.9);
  // the tree, its fruit, and the serpent
  const x=138,y=g.y(138)+8;tree(o,x,y,230,.74,'#3a2a22',['#2c6b3e','#3f8a4a','#1c4c32','#86b850'],14);o.put(`M${x-13} ${y}C${x-8} ${y-40} ${x-9} ${y-60} ${x-8} ${y-78}L${x+9} ${y-78}C${x+8} ${y-50} ${x+12} ${y-30} ${x+20} ${y+2}Z`,'#3a2a22',.75);
  for(let i=0;i<26;i++){const a=R()*6.28,q=Math.sqrt(R()),fx=x+Math.cos(a)*q*82,fy=y-150+Math.sin(a)*q*44;o.put(`M${fx} ${fy}m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0`,['#e8542f','#f08a3c','#c93a2c'][i%3],.79,{s:1});o.tone(`M${fx+1} ${fy-1}m-1.300 0a1.300 1.300 0 1 0 2.600 0a1.300 1.300 0 1 0 -2.600 0`,'#ffe6b0',.8)}
  const s=`M${x+30} ${y-4}C${x-34} ${y+4} ${x-30} ${y-26} ${x+8} ${y-26}C${x+36} ${y-30} ${x+18} ${y-50} ${x-6} ${y-50}C${x-34} ${y-56} ${x-14} ${y-78} ${x+14} ${y-76}C${x+46} ${y-74} ${x+52} ${y-92} ${x+44} ${y-104}`;o.put(s,'#1d2f17',.8,{lw:9,s:1});o.put(s,'#6f8f34',.8,{lw:6.500,s:1});o.tone(s,'#33511f',.5,2);o.put(`M${x+38} ${y-100}C${x+34} ${y-112} ${x+46} ${y-120} ${x+56} ${y-114}C${x+64} ${y-110} ${x+62} ${y-104} ${x+52} ${y-102}Z`,'#7d9c3a',.81,{s:1});o.put(`M${x+61} ${y-109}l8 -1m0 0l4 -3m-4 3l4 2`,'#d8452f',.81,{lw:1.100,s:1});o.tone(`M${x+50} ${y-112}m-1.300 0a1.300 1.300 0 1 0 2.600 0a1.300 1.300 0 1 0 -2.600 0`,'#1a1408',1);
  // the two of them, small, walking away
  person(o,272,g.y(272)+5,46,.66,'#5a4a34',{});person(o,293,g.y(293)+5,42,.66,'#6a5238',{lean:-.05});
  const n=ridge(420,10,71,{f:x=>bump(0,80,34)(x)+bump(400,90,30)(x)});o.put(n.d,'#0c2620',.95);grass(o,n.y,-5,405,300,['#1f5638','#123a2c','#3c7c46'],.95,1.2,9);dots(o,n.y,0,130,30,['#ffd9a0','#ff9d7a','#fff1d6'],1);dots(o,n.y,280,400,26,['#ffd9a0','#ff9d7a','#fff1d6'],1,8)}},
ark:{name:'The flood',ref:'GEN.7',L:[.20,.36],s0:[.04,.10,.15],s1:[.12,.22,.29],s2:[.34,.48,.52],lc:[.90,.92,.80],fog:[.30,.43,.47],cl:[.10,.16,.20],cloud:.95,rays:1.15,fogA:.7,wind:6,hor:.72,disc:0,dark:.3,fx:'rain',draw(o){
  swell(o,300,10,.16,['#7fa9ad','#3f7180'],3);swell(o,318,18,.32,['#5f929a','#255a6b'],8);const w=swell(o,352,24,.48,['#4b8590','#1a4a5c','#103546'],14);
  o.at(214,340,1.12,.055,()=>{o.put('M-122 -52C-124 -20 -104 14 -84 22H86C108 12 126 -22 126 -56C60 -44 -60 -42 -122 -52Z',{y:[-56,22],c:['#8f6240','#5c3b26','#2a1b18']},.6,{s:1});for(let i=0;i<8;i++)o.tone(`M${-122+i*4.500} ${-44+i*8.500}C-50 ${-34+i*8.500} 60 ${-35+i*8.500} ${126-i*4.500} ${-47+i*8.500}`,'#20130f',.55,1.1);for(let i=0;i<16;i++)o.tone(`M${-112+i*15} ${-46+(i%3)*22}v9`,'#20130f',.4,1);
    o.put('M-94 -50V-86H100V-53C40 -45 -40 -44 -94 -50Z',{y:[-86,-46],c:['#a87850','#6a4630']},.61,{s:1});for(let i=1;i<5;i++)o.tone(`M-94 ${-86+i*8.500}H100`,'#2a1812',.4,1);for(let i=0;i<9;i++)o.put(`M${-82+i*20} -76h9v9h-9Z`,'#ffcf82',.63,{l:.98});
    o.put('M-110 -84L-84 -112H92L118 -87Z',{y:[-112,-84],c:['#6e4c34','#3a261d']},.62,{s:1});for(let i=0;i<22;i++)o.tone(`M${-84+i*8.300} -112l${-24+i*2.300} 28`,'#1d120f',.35,1);o.put('M-22 -110V-126H30V-110Z','#7d583c',.63,{s:1});o.put('M-32 -125L-20 -136H28L40 -125Z','#4a3123',.63,{s:1});o.put('M-10 -122h28v9h-28Z','#ffcf82',.64,{l:.98})});
  swell(o,372,22,.68,['#478290','#184757','#0f3544'],41);swell(o,398,40,.8,['#3c7885','#123c4b','#0b2937'],27);swell(o,438,46,.95,['#2c6472','#0d3140','#082230'],22)}},
babel:{name:'Babel',ref:'GEN.11',L:[.24,.60],s0:[.07,.13,.23],s1:[.36,.31,.38],s2:[1,.60,.32],lc:[1,.70,.38],fog:[.98,.64,.40],cl:[.36,.27,.31],cloud:.85,rays:.8,fogA:.7,wind:1.6,hor:.74,disc:1,dark:0,fx:'dust',draw(o){const R=rng(6);
  o.put(ridge(322,16,41,{f:x=>bump(30,80,26)(x)+bump(370,70,22)(x)}).d,'#e2a27a',.1);
  const cx=236,B=348,T=9;for(let i=0;i<T;i++){const w=118-i*11.500,h=25-i*.7,y=B-i*24.500,c=['#9c6a4c','#8a5a42'][i%2];o.put(`M${cx-w} ${y}L${cx-w+7} ${y-h}H${cx+w-7}L${cx+w} ${y}Z`,{x:[cx-w,cx+w],c:['#d09468',c,'#5a3a34']},.40+i*.012);for(let k=0;k<Math.floor(w/8);k++){const x=cx-w+13+k*15.500;o.put(`M${x} ${y-3}v-9a4 4 0 0 1 8 0v9Z`,'#3a2428',.40+i*.012);if(R()<.25)o.put(`M${x+1} ${y-3}v-8a3 3 0 0 1 6 0v8Z`,'#ffcf82',.42+i*.012,{l:1})}for(let k=0;k<w/3;k++)o.tone(`M${cx-w+6+R()*w*1.900} ${y-4-R()*h*.8}h${4+R()*6}`,R()>.5?'#f0bc88':'#2e1c20',.25,1)
    o.tone(`M${cx-w} ${y}H${cx+w}`,'#2e1c20',.6,1.600);const s=i%2?1:-1;o.put(`M${cx-s*w} ${y+1}L${cx+s*(w-8)} ${y-h+3}l${s*7} 4L${cx-s*w} ${y+7}Z`,'#b98260',.41+i*.012);for(let k=0;k<13-i;k++){const u=(k+R()*.6)/(13-i);person(o,cx-s*w+s*u*(2*w-10),y+3-u*(h-2),7.500,.45+i*.012,'#33262a',{pack:R()<.4?'#c08a58':0})}}
  // the unfinished top, with cranes
  const ty=B-T*24.500;o.put(`M${cx-16} ${ty+2}V${ty-14}l6 -5 4 7 7 -11 5 8 6 -6V${ty+2}Z`,'#7d5342',.52);for(const[x,d]of[[-18,-1],[14,1]]){o.put(`M${cx+x} ${ty+2}V${ty-42}M${cx+x-d*8} ${ty-36}L${cx+x+d*30} ${ty-46}M${cx+x} ${ty-42}L${cx+x+d*28} ${ty-45}`,'#3a2824',.52,{lw:2});o.put(`M${cx+x+d*28} ${ty-45}v26`,'#3a2824',.52,{lw:.9});o.put(`M${cx+x+d*28-5} ${ty-19}h10v7h-10Z`,'#c08e6c',.52)}
  for(let i=0;i<26;i++)puff(o,cx+(R()-.5)*250,ty+44+(R()-.5)*26,14+R()*26,['#f3c79c','#d9a688','#fbdcb4'][i%3],.16+R()*.2);
  const g=ridge(372,9,23);o.put(g.d,{y:[350,430],c:['#8a5c46','#4e342f','#2b2024']},.7);
  for(let i=0;i<9;i++){const x=16+i*17,y=g.y(x)+4;for(let r=0;r<3;r++)for(let k=0;k<3-r;k++)if(i%3===0)o.put(`M${x+k*9+r*4.500} ${y-r*5}h8.500v-4.500h-8.500Z`,['#c98a62','#a96c4c'][k%2],.74)}
  for(let i=0;i<16;i++){const x=70+i*21+R()*8;person(o,x,g.y(x)+8+R()*8,28+R()*4,.78,['#3a2a2c','#4a3430','#2e2c36'][i%3],{pack:R()<.55?'#c08a58':0,staff:R()<.15,flip:R()<.3})}
  palm(o,22,412,96,10,.96,'#241f24',12);const n=ridge(424,7,51);o.put(n.d,'#1f181d',.95)}},
stars:{name:'Stars',ref:'GEN.15',L:[.30,.735],s0:[.018,.045,.11],s1:[.045,.11,.21],s2:[.24,.30,.38],lc:[1,.66,.34],fog:[.16,.23,.33],cl:[.09,.13,.22],cloud:.22,rays:.12,fogA:.6,wind:.6,hor:.78,disc:0,dark:.8,fx:'stars',draw(o){const R=rng(9);
  o.put(ridge(330,20,41,{f:x=>bump(330,90,46)(x)+bump(60,60,24)(x)}).d,'#33475f',.14);o.put(ridge(346,9,12,{f:x=>bump(230,90,14)(x)}).d,'#3a4450',.3);
  const g=ridge(372,8,23,{f:x=>bump(300,90,16)(x)});o.put(g.d,{y:[350,430],c:['#5a5048','#38343a','#1a1c26']},.55);for(let i=0;i<60;i++){const x=R()*400,y=g.y(x)+4+R()*50;o.tone(`M${x} ${y}q${10+R()*16} -3 ${26+R()*30} 0`,R()>.4?'#8a7460':'#14151d',.28,1.300)}
  const tent=(x,y,s,z)=>{o.at(x,y,s,0,()=>{o.put('M-62 0C-48 -12 -30 -40 -4 -46C24 -38 44 -14 62 0Z',{x:[-62,62],c:['#b98a5c','#8a6448','#4a3a38']},z,{s:1});for(let i=0;i<7;i++)o.tone(`M-4 -46L${-52+i*17} 0`,'#3a2a28',.35,1);o.put('M-14 0C-12 -14 -8 -26 -3 -32C4 -26 10 -14 12 0Z','#ffb45e',z,{l:.97});o.put('M-4 -46v-8M-62 0l-12 5M62 0l12 5','#3a2c28',z,{lw:1.200})})};
  tent(120,g.y(120)+6,1.05,.6);tent(40,g.y(40)+2,.66,.56);tent(196,g.y(196)-1,.5,.55);for(const[x,f]of[[232,1],[250,-1],[216,1]])sheep(o,x,g.y(x)+8,15,.62,f);
  person(o,300,g.y(300)+4,60,.8,'#4a4652',{staff:1});o.flame(168,g.y(168)+7,8,24,1);const n=ridge(420,8,51,{f:x=>bump(400,70,20)(x)});o.put(n.d,'#12141d',.95);palm(o,388,n.y(388)+8,96,8,.96,'#141a24',7)}},
bush:{name:'Burning bush',ref:'EXO.3',L:[.64,.735],s0:[.03,.08,.15],s1:[.10,.17,.27],s2:[.40,.32,.36],lc:[1,.60,.26],fog:[.42,.34,.38],cl:[.13,.16,.23],cloud:.5,rays:.85,fogA:.6,wind:1,hor:.76,disc:0,dark:.45,fx:'embers',draw(o){const R=rng(11);
  o.put(ridge(300,34,17,{f:x=>bump(130,90,104,1.5)(x)+bump(250,60,44,1.6)(x),rough:.6}).d,{y:[180,340],c:['#5a5468','#4a4252']},.16);o.put(ridge(330,18,31,{f:x=>bump(20,70,50)(x)+bump(390,60,56)(x),rough:.6}).d,'#4c3c42',.34);
  const g=ridge(366,8,23,{f:x=>bump(262,90,14)(x)});o.put(g.d,{y:[340,430],c:['#8a5a40','#4a3230','#201a22']},.6);for(let i=0;i<70;i++){const x=R()*400,y=g.y(x)+3+R()*52,s=1+R()*5;o.tone(`M${x-s*1.600} ${y}Q${x-s} ${y-s*1.300} ${x} ${y-s}T${x+s*1.600} ${y}Z`,R()>.45?'#c98a5c':'#170f14',.45)}
  const y=g.y(262)+6;o.flame(262,y,34,96,.42);tree(o,262,y,104,.7,'#2a1a14',['#7a8a34','#4c6a2c','#c9a23c'],19);tree(o,240,y+1,62,.7,'#2a1a14',['#7a8a34','#4c6a2c'],23);tree(o,288,y+1,58,.7,'#2a1a14',['#7a8a34','#c9a23c'],29);
  { const d=o.d;d.save();d.globalCompositeOperation='lighter';for(let i=0;i<26;i++){const a=R()*6.28,q=Math.sqrt(R()),x=262+Math.cos(a)*q*44,yy=y-58+Math.sin(a)*q*44,r=12+R()*16,h=d.createRadialGradient(x,yy,0,x,yy,r);h.addColorStop(0,'rgba(0,0,255,.12)');h.addColorStop(1,'rgba(0,0,255,0)');d.fillStyle=h;d.fillRect(x-r,yy-r,r*2,r*2)}d.restore()}
  person(o,142,g.y(142)+7,78,.84,'#33262a',{staff:1});for(const[x,f,h]of[[40,1,20],[66,-1,18],[92,1,21],[24,1,17]])sheep(o,x,g.y(x)+10,h,.72,f);
  o.put('M-8 440V402L20 392 52 398 84 414 120 440Z','#17131a',.96);o.put('M300 440L330 414 368 402 410 408V440Z','#17131a',.96)}},
goliath:{name:'Goliath',ref:'1SA.17',L:[.50,.62],s0:[.06,.14,.24],s1:[.30,.32,.40],s2:[1,.62,.32],lc:[1,.70,.36],fog:[1,.66,.40],cl:[.32,.27,.32],cloud:.75,rays:.9,fogA:.75,wind:2,hor:.74,disc:1,dark:0,fx:'dust',draw(o){const R=rng(3);
  o.put(ridge(318,14,41,{f:x=>bump(0,120,70)(x)+bump(400,120,70)(x)}).d,'#d0927a',.12);const h=ridge(338,8,17,{f:x=>bump(-10,130,60)(x)+bump(410,130,60)(x)-6});o.put(h.d,{y:[280,400],c:['#a06a56','#5e4040']},.34);
  // two armies on their hills
  for(const s of[0,1])for(let i=0;i<54;i++){const u=R(),x=s?400-u*128:u*128,y=h.y(x)+1+R()*16;person(o,x,y,11+R()*3,.38+R()*.03,s?'#4a3034':'#33323e',{});if(R()<.5)o.put(`M${x+3} ${y}v-22`,'#3a2a2e',.4,{lw:.7});if(R()<.12)o.put(`M${x} ${y}v-34h9l-3 4 3 4h-9`,s?'#b8452f':'#3f6fa0',.41)}
  const g=ridge(392,7,23);o.put(g.d,{y:[372,430],c:['#7a4e3c','#3a2829','#1c161b']},.8);for(let i=0;i<50;i++){const x=R()*400,y=g.y(x)+3+R()*30,s=1+R()*4;o.tone(`M${x-s*1.600} ${y}Q${x-s} ${y-s*1.200} ${x} ${y-s}T${x+s*1.600} ${y}Z`,R()>.4?'#c98a62':'#120d11',.45)}
  // the giant: bronze, spear and shield
  const c='#33262a',b='#6b4630';o.at(300,g.y(300)+4,158,0,()=>{const q=(d,f,m={})=>o.put(d,f,.88,{s:1,...m});q('M-.16 0L-.13 -.24-.16 -.46H.02L-.03 -.22-.02 0ZM.04 0L.05 -.24 .02 -.46H.18L.15 -.22 .17 0Z',c);q('M-.155 -.02L-.135 -.22H-.03L-.025 -.02ZM.045 -.02L.055 -.22H.15L.165 -.02Z',b);q('M-.19 -.40L-.17 -.62-.21 -.80C-.1 -.86 .12 -.86 .22 -.80L.18 -.62 .21 -.40Z',b);for(let i=0;i<7;i++)o.tone(`M-.2 ${-.42-i*.055}H.22`,'#3a2418',.5,.008);q('M-.2 -.42H.22L.25 -.30H-.23Z','#5a2f28');
    q('M-.2 -.81C-.3 -.78 -.33 -.62 -.34 -.46L-.27 -.44C-.25 -.56 -.2 -.62 -.14 -.68ZM.2 -.81C.3 -.78 .34 -.64 .33 -.50L.26 -.49C.25 -.58 .2 -.64 .14 -.68Z',c);q('M-.075 -.90C-.085 -1.02 .095 -1.02 .085 -.90L.06 -.82H-.05Z',b);q('M-.08 -.93C-.06 -1.10 .16 -1.08 .19 -.92C.13 -1.0 .06 -1.0 .02 -.99Z','#8a3226');q('M-.31 .0L-.31 -1.24',c,{lw:.022});q('M-.31 -1.36L-.275 -1.22-.31 -1.18-.345 -1.22Z','#d8c4a0');q('M.3 -.48m-.15 0a.15 .19 0 1 0 .3 0a.15 .19 0 1 0 -.3 0',b);q('M.3 -.48m-.045 0a.045 .055 0 1 0 .09 0a.045 .055 0 1 0 -.09 0','#9a6a40')});
  // the boy and his sling
  const x=104,y=g.y(104)+4;person(o,x,y,66,.88,'#3a2c2c',{flip:0});o.put(`M${x+6} ${y-48}C${x+14} ${y-58} ${x+18} ${y-66} ${x+20} ${y-76}`,'#3a2c2c',.89,{lw:4.500,s:1});o.put(`M${x+20} ${y-76}C${x+2} ${y-104} ${x-34} ${y-100} ${x-32} ${y-82}`,'#2a1e1e',.89,{lw:1.300,s:1});o.put(`M${x-32} ${y-82}m-3.500 0a3.500 3.500 0 1 0 7 0a3.500 3.500 0 1 0 -7 0`,'#e0c8a0',.9,{s:1});
  const n=ridge(426,5,51);o.put(n.d,'#17121a',.96);grass(o,n.y,-5,405,150,['#2a1f22','#3a2a28'],.96,.9)}},
tomb:{name:'Empty tomb',ref:'MAT.28',L:[.44,.735],s0:[.09,.20,.36],s1:[.40,.46,.58],s2:[1,.74,.50],lc:[1,.90,.66],fog:[1,.78,.58],cl:[.44,.42,.52],cloud:.6,rays:1.25,fogA:.7,wind:1,hor:.76,disc:0,dark:.1,fx:'dust',draw(o){const R=rng(15);
  o.put(ridge(306,14,41,{f:x=>bump(320,60,44)(x)}).d,'#e3a78c',.1);for(const[x,h]of[[318,30],[338,24],[300,23]]){const y=262-(x===318?4:0)+Math.abs(x-318)*.35;o.put(`M${x} ${y+8}V${y-h}M${x-h*.32} ${y-h*.72}H${x+h*.32}`,'#8a6258',.14,{lw:2.200})}
  o.put(ridge(330,8,9,{f:x=>bump(350,90,18)(x)}).d,'#9a8a6a',.26);
  const g=ridge(372,7,23);const r=ridge(296,30,55,{x0:-10,x1:292,rough:.62,f:x=>bump(120,120,58,2.4)(x)});o.put(bank(r,[[300,380],[290,440],[-10,440]]),{y:[220,380],c:['#b09080','#7a6260','#4a4048']},.56);for(let i=0;i<70;i++)o.tone(`M${R()*280} ${246+R()*120}l${(R()-.4)*30} ${6+R()*20}`,R()>.5?'#e6c0a0':'#2c2630',.28,1.300);
  // light pouring from the doorway, the stone rolled aside
  o.put('M146 376V318C148 292 204 292 206 318V376Z','#4a3c3c',.6);o.put('M152 376V320C154 299 198 299 200 320V376Z',{y:[300,376],c:['#fff3d0','#ffe0a0']},.6,{l:.97});
  o.put('M242 342m-34 0a34 36 0 1 0 68 0a34 36 0 1 0 -68 0',{x:[208,276],c:['#e0bc98','#8a7068','#544850']},.66);for(let i=1;i<4;i++)o.tone(`M242 342m${-34+i*8} 0a${34-i*8} ${36-i*8.500} 0 1 0 ${68-i*16} 0a${34-i*8} ${36-i*8.500} 0 1 0 ${-68+i*16} 0`,'#4a3c40',.3,1.200);
  o.put(g.d,{y:[356,430],c:['#8a8a56','#4a6040','#203a30']},.72);o.put('M150 378H204L250 440H96Z',{y:[376,436],c:['#ffe6b0','#a08458']},.72,{s:1});grass(o,g.y,-5,150,110,['#5c8a4a','#8aae5a','#3a6640'],.74,.9);grass(o,g.y,206,405,150,['#5c8a4a','#8aae5a','#3a6640'],.74,.9,4);
  tree(o,352,g.y(352)+6,118,.8,'#3a2c26',['#5f8a4a','#3c6a40','#a8b866'],31);
  // three women coming with spices
  for(const[x,h,c]of[[300,52,'#4a3a4e'],[320,50,'#5a3a34'],[284,49,'#34465a']])person(o,x,g.y(x)+16,h,.86,c,{flip:1});
  const n=ridge(420,8,51,{f:x=>bump(0,80,26)(x)+bump(400,90,22)(x)});o.put(n.d,'#17332c',.95);grass(o,n.y,-5,405,260,['#2f6a48','#1c4a38','#5c9450'],.95,1.100,9);dots(o,n.y,0,150,36,['#fff4e0','#ffd0c0','#ffe08a'],1);dots(o,n.y,260,400,32,['#fff4e0','#ffd0c0','#ffe08a'],1,8)}}});

// ---- people with real poses. Joints in units of height, y up, facing right.
const POSE={
stand:{h:[0,.5],n:[.01,.83],f:[[-.05,0],[.06,0]],k:[[-.04,.25],[.05,.25]],e:[[-.12,.64],[.13,.63]],a:[[-.10,.46],[.15,.47]]},
unveil:{h:[-.06,.15],n:[-.03,.49],f:[[.30,.02],[.36,.02]],k:[[.15,.24],[.21,.25]],e:[[.12,.50],[.10,.29]],a:[[.14,.66],[.22,.27]],v:[.045,.075]},
recoil:{h:[0,.48],n:[-.09,.80],f:[[-.24,0],[.15,.02]],k:[[-.11,.25],[.10,.27]],e:[[-.27,.74],[.09,.66]],a:[[-.40,.86],[.24,.76]],v:[.0,.09]},
spread:{h:[0,.5],n:[0,.83],f:[[-.08,0],[.08,0]],k:[[-.06,.25],[.07,.25]],e:[[-.20,.68],[.20,.68]],a:[[-.35,.77],[.35,.77]],v:[0,.09]},
grieve:{h:[-.13,.21],n:[-.01,.53],f:[[-.33,.03],[-.29,.02]],k:[[.09,.03],[.13,.03]],e:[[.10,.35],[.14,.37]],a:[[.105,.545],[.125,.515]],v:[.072,.035]},
fight:{h:[-.03,.45],n:[.09,.74],f:[[-.25,0],[.19,0]],k:[[-.12,.24],[.17,.26]],e:[[-.10,.80],[.26,.64]],a:[[.04,.94],[.37,.72]],v:[.05,.065]},
tend:{h:[0,.49],n:[.05,.80],f:[[-.08,0],[.07,0]],k:[[-.05,.25],[.07,.25]],e:[[-.07,.62],[.155,.625]],a:[[.02,.46],[.225,.525]],v:[.06,.055]},
pour:{h:[-.02,.49],n:[.04,.81],f:[[-.12,0],[.10,0]],k:[[-.07,.25],[.09,.25]],e:[[.15,.79],[.19,.70]],a:[[.29,.87],[.32,.79]],v:[.05,.065]},
hide:{h:[-.08,.20],n:[.05,.50],f:[[-.06,.02],[.02,.02]],k:[[.17,.28],[.22,.27]],e:[[.13,.31],[.22,.42]],a:[[.24,.26],[.34,.50]],v:[.06,.045]},
huddle:{h:[-.08,.13],n:[.03,.43],f:[[.17,.02],[.22,.02]],k:[[.17,.31],[.21,.31]],e:[[.12,.26],[.15,.27]],a:[[.24,.25],[.25,.22]],v:[.075,.025]},
sad:{h:[0,.49],n:[.05,.79],f:[[-.07,0],[.07,0]],k:[[-.04,.25],[.07,.25]],e:[[-.04,.60],[.12,.58]],a:[[.06,.44],[.17,.42]],v:[.06,.055]},
walk:{h:[0,.49],n:[.04,.82],f:[[-.17,.02],[.16,0]],k:[[-.05,.24],[.11,.26]],e:[[-.11,.62],[.16,.63]],a:[[-.12,.45],[.25,.53]]},
run:{h:[0,.47],n:[.13,.77],f:[[-.36,.13],[.24,0]],k:[[-.13,.25],[.22,.30]],e:[[-.10,.63],[.26,.60]],a:[[-.26,.56],[.37,.71]],v:[.05,.07]},
raise:{h:[0,.5],n:[-.01,.83],f:[[-.09,0],[.10,0]],k:[[-.07,.25],[.08,.25]],e:[[-.19,.93],[.19,.93]],a:[[-.23,1.13],[.24,1.13]],v:[.0,.10]},
reach:{h:[0,.5],n:[.04,.82],f:[[-.12,0],[.12,0]],k:[[-.07,.25],[.10,.25]],e:[[.20,.73],[.24,.70]],a:[[.38,.75],[.42,.71]]},
strike:{h:[-.01,.48],n:[.06,.80],f:[[-.22,0],[.20,0]],k:[[-.12,.24],[.17,.25]],e:[[-.02,.97],[.22,.63]],a:[[-.13,1.13],[.33,.52]],v:[.05,.075]},
kneel:{h:[-.08,.28],n:[.02,.61],f:[[-.32,.03],[-.28,.02]],k:[[.05,.02],[.08,.03]],e:[[.10,.41],[.14,.40]],a:[[.20,.51],[.21,.49]],v:[.05,.07]},
bow:{h:[-.17,.30],n:[.19,.17],f:[[-.36,.02],[-.32,.02]],k:[[-.03,.02],[.01,.03]],e:[[.26,.07],[.31,.05]],a:[[.44,.02],[.48,.02]],v:[.085,-.05]},
sit:{h:[-.06,.15],n:[-.03,.49],f:[[.30,.02],[.36,.02]],k:[[.15,.24],[.21,.25]],e:[[.05,.29],[.10,.29]],a:[[.19,.27],[.22,.27]],v:[.045,.075]},
lie:{h:[.02,.07],n:[-.32,.09],f:[[.48,.03],[.50,.05]],k:[[.26,.10],[.28,.08]],e:[[-.18,.03],[-.16,.13]],a:[[-.03,.02],[-.02,.12]],v:[-.09,.02]},
carry:{h:[0,.49],n:[.03,.82],f:[[-.16,.02],[.15,0]],k:[[-.05,.24],[.11,.26]],e:[[-.11,.90],[.14,.90]],a:[[-.02,1.04],[.07,1.04]]},
worship:{h:[-.18,.26],n:[.13,.27],f:[[-.36,.03],[-.32,.02]],k:[[.02,.02],[.06,.03]],e:[[.25,.11],[.29,.10]],a:[[.39,.02],[.43,.02]],v:[.080,-.055]},
weep:{h:[0,.49],n:[.07,.79],f:[[-.13,0],[.07,0]],k:[[-.08,.25],[.07,.25]],e:[[.17,.71],[.19,.65]],a:[[.29,.77],[.30,.62]],v:[.085,.035]},
cradle:{h:[-.06,.15],n:[-.02,.50],f:[[.30,.02],[.36,.02]],k:[[.15,.24],[.21,.25]],e:[[.06,.32],[.11,.31]],a:[[.18,.38],[.10,.36]],v:[.055,.06]},
grip:{h:[-.05,.45],n:[.13,.74],f:[[-.26,0],[.10,0]],k:[[-.10,.23],[.12,.25]],e:[[.24,.66],[.26,.60]],a:[[.36,.76],[.36,.58]],v:[.05,.06]},
hug:{h:[0,.5],n:[.05,.82],f:[[-.14,0],[.08,0]],k:[[-.08,.25],[.07,.25]],e:[[.16,.74],[.17,.67]],a:[[.27,.78],[.28,.64]],v:[.04,.085]}};
function fig(o,x,y,h,z,c,pose='stand',{flip,beard,veil,hood,cape,staff,knife,sword,rock,torch,jar,skin='#7a5238',hair='#1a1310',sash,bare,wind=0,glow}={}){
  const P=POSE[pose],s=flip?-1:1,Q=([a,b])=>[x+s*a*h,y-b*h],T=q=>{const v=Q(q);return v[0].toFixed(1)+' '+v[1].toFixed(1)},m=glow?{l:.97}:{s:1},lb=(a,b,d,w,col)=>{const[A,B,D]=[Q(a),Q(b),Q(d)];o.put(`M${A.join(' ')}L${B.join(' ')}`,col,z,{lw:w*h,...m});o.put(`M${B.join(' ')}L${D.join(' ')}`,col,z,{lw:w*h*.78,...m})},sk=glow?c:skin,hr=glow?c:hair;
  const sh=i=>[P.n[0]+(i?.045:-.045),P.n[1]-.035],flat=pose==='lie'||pose==='bow';
  lb(sh(0),P.e[0],P.a[0],.07,c);o.put(`M${T(P.a[0])}h.01`,sk,z,{lw:.05*h,...m});
  for(const i of[0,1]){lb(P.h,P.k[i],P.f[i],.085,bare?sk:c);const f=P.f[i];o.put(`M${T(f)}L${T([f[0]+.06,f[1]])}`,sk,z,{lw:.035*h,...m})}
  const fx=[...P.f,...P.k].map(q=>q[0]),lo=Math.min(...fx)-.035,hi=Math.max(...fx)+.035,ly=bare?.27:.055;
  // robe
  if(pose==='bow'){o.put(`M${T([-.41,0])}C${T([-.46,.20])} ${T([-.30,.41])} ${T([-.13,.36])}C${T([.04,.33])} ${T([.16,.27])} ${T([.24,.19])}C${T([.30,.14])} ${T([.30,.07])} ${T([.25,.03])}L${T([-.02,0])}Z`,c,z,m);if(!glow)for(const q of[0,.09,.18])o.tone(`M${T([-.36+q,.03])}Q${T([-.30+q,.26])} ${T([-.08+q,.30-q*.5])}`,'#120c10',.32,.012*h)}else{
  if(!flat&&pose!=='sit'&&pose!=='kneel')o.put(`M${T([P.h[0]-.085,P.h[1]+.05])}C${T([P.h[0]-.11,P.h[1]-.12])} ${T([lo+.02,ly+.18])} ${T([lo-wind*.10,ly])}Q${T([(lo+hi)/2,ly-.03])} ${T([hi-wind*.03,ly+.01])}C${T([hi-.01,ly+.18])} ${T([P.h[0]+.11,P.h[1]-.12])} ${T([P.h[0]+.09,P.h[1]+.05])}Z`,c,z,m);
  else o.put(`M${T([P.h[0]-.10,P.h[1]+.06])}L${T([Math.min(P.f[0][0],P.h[0]-.1),Math.min(P.f[0][1],P.h[1]-.05)])}L${T([P.k[1][0]+.05,Math.max(0,P.k[1][1]-.03)])}L${T([P.k[1][0]+.03,P.k[1][1]+.06])}L${T([P.h[0]+.08,P.h[1]+.09])}Z`,c,z,m);
  }const dx=P.n[0]-P.h[0],dy=P.n[1]-P.h[1],L=Math.hypot(dx,dy),px=-dy/L,py=dx/L,at=(u,w)=>[P.h[0]+dx*u+px*w,P.h[1]+dy*u+py*w];
  if(cape||wind)o.put(`M${T(at(.93,.10))}C${T(at(.55,.17+wind*.06))} ${T([P.h[0]-.13-wind*.16,P.h[1]-.04])} ${T([P.h[0]-.17-wind*.26,.17+wind*.13])}Q${T([P.h[0]-.13-wind*.12,.20+wind*.03])} ${T([P.h[0]-.07,.17])}L${T(at(.95,-.02))}Z`,cape||c,z,m);
  if(veil)o.put(`M${T(at(-.10,.105))}Q${T(at(.35,.045))} ${T(at(.90,.10))}Q${T(at(1.04,.045))} ${T(at(1.03,0))}Q${T(at(1.02,-.05))} ${T(at(.88,-.085))}C${T(at(.80,-.125))} ${T(at(.62,-.125))} ${T(at(.52,-.075))}Q${T(at(.35,-.05))} ${T(at(-.10,-.105))}Z`,c,z,m);
  else if(pose!=='bow')o.put(`M${T(at(-.08,.095))}Q${T(at(.45,.085))} ${T(at(.90,.125))}Q${T(at(1.04,.05))} ${T(at(1.03,0))}Q${T(at(1.04,-.05))} ${T(at(.90,-.125))}Q${T(at(.45,-.085))} ${T(at(-.08,-.095))}Z`,c,z,m);
  if(!glow&&pose!=='bow'){o.tone(`M${T(at(0,.09))}L${T(at(0,-.09))}`,sash||'#c9a06a',.55,.03*h);if(!flat)for(const w of[-.05,.0,.045])o.tone(`M${T(at(-.05,w))}Q${T([P.h[0]-w*2.2,P.h[1]*.6])} ${T([(lo+hi)/2-w*(hi-lo)*8,ly+.03])}`,'#120c10',.32,.012*h)}
  // head
  const v=P.v||[.02,.09],H=[P.n[0]+v[0],P.n[1]+v[1]],hx=Q(H),r=.058*h;o.put(`M${T(P.n)}L${T(H)}`,sk,z,{lw:.055*h,...m});o.put(`M${hx[0]-r*.92} ${hx[1]}a${r*.92} ${r*1.08} 0 1 0 ${r*1.84} 0a${r*.92} ${r*1.08} 0 1 0 ${-r*1.84} 0`,sk,z,m);
  const hd=(a,b)=>`${(hx[0]+s*a*r).toFixed(1)} ${(hx[1]-b*r).toFixed(1)}`;
  if(veil){const w=wind*1.6;o.put(`M${hd(.72,.80)}C${hd(.5,1.6)} ${hd(-1.1,1.6)} ${hd(-1.25,.1)}C${hd(-1.5,-1.4)} ${hd(-1.0-w,-2.4)} ${hd(-1.5-w*1.6,-4.6)}C${hd(-1.1-w*1.5,-5.3)} ${hd(-.5-w*1.2,-5.2)} ${hd(-.35-w*.6,-4.4)}C${hd(-.2-w*.3,-3.0)} ${hd(-.45,-1.7)} ${hd(-.5,-.9)}C${hd(-.45,-.1)} ${hd(-.2,.5)} ${hd(.72,.80)}Z`,hr,z,m);if(!glow){o.tone(`M${hd(-.95,-.9)}C${hd(-1.0-w*.8,-2.4)} ${hd(-.8-w,-3.4)} ${hd(-1.1-w*1.4,-4.6)}`,'#6a4a34',.5,.012*h);o.put(`M${hd(.78,.62)}C${hd(.62,1.62)} ${hd(-.9,1.78)} ${hd(-1.28,.5)}C${hd(-1.4,-.1)} ${hd(-1.5,-.6)} ${hd(-1.65,-1.2)}L${hd(-1.15,-.9)}C${hd(-1.0,.3)} ${hd(-.3,1.0)} ${hd(.78,.62)}Z`,veil,z,m);o.put(`M${hd(-.15,-.55)}h.01`,'#f0c45a',z,{lw:.022*h,s:1})}}
  else if(hood)o.put(`M${hd(.75,.55)}C${hd(.7,1.35)} ${hd(-1.0,1.6)} ${hd(-1.2,.2)}C${hd(-1.3,-.9)} ${hd(-1.5,-1.8)} ${hd(-1.7,-2.9)}L${hd(-.1,-2.3)}C${hd(-.3,-1.2)} ${hd(-.2,-.4)} ${hd(.1,.35)}Z`,hood,z,m);else o.put(`M${hd(.78,.82)}C${hd(.55,1.55)} ${hd(-1.05,1.5)} ${hd(-1.15,.1)}C${hd(-1.15,-.7)} ${hd(-.95,-1.0)} ${hd(-.62,-1.05)}C${hd(-.58,-.2)} ${hd(-.3,.55)} ${hd(.78,.82)}Z`,hr,z,m);
  if(beard)o.put(`M${hd(.86,-.62)}C${hd(1.0,-1.2)} ${hd(.72,-1.95)} ${hd(.28,-2.05)}C${hd(-.15,-1.6)} ${hd(-.35,-1.0)} ${hd(-.5,-.2)}L${hd(-.2,-.15)}C${hd(-.1,-.6)} ${hd(.3,-.72)} ${hd(.86,-.62)}Z`,typeof beard==='string'?beard:hr,z,m);
  lb(sh(1),P.e[1],P.a[1],.07,c);const R=Q(P.a[1]),G=Q(P.a[0]);o.put(`M${R.join(' ')}h.01`,sk,z,{lw:.05*h,...m});
  if(staff)o.put(`M${R[0]+s*.015*h} ${y}L${R[0]-s*.01*h} ${y-1.02*h}`,'#3b281c',z,{lw:.022*h,s:1});
  if(knife){const k=pose==='strike'?G:R;o.put(`M${k[0]} ${k[1]}l${s*.05*h} ${-.17*h}l${s*.022*h} ${.16*h}Z`,'#f4ecd8',z,{s:1})}
  if(sword){const k=pose==='strike'?G:R;o.put(`M${k[0]} ${k[1]}l${s*(pose==='strike'?-.22:.26)*h} ${-.30*h}`,'#e8dcc4',z,{lw:.022*h,s:1})}
  if(rock){const k=G;o.put(`M${k[0]-.07*h} ${k[1]}l${.03*h} ${-.07*h} ${.07*h} ${-.01*h} ${.05*h} ${.06*h} ${-.04*h} ${.05*h} ${-.08*h} 0Z`,'#4a4040',z)}
  if(torch){o.put(`M${R[0]} ${R[1]+.08*h}L${R[0]+s*.03*h} ${R[1]-.16*h}`,'#3b281c',z,{lw:.03*h,s:1});o.flame(R[0]+s*.03*h,R[1]-.15*h,.07*h,.24*h,1)}
  if(jar){const j=Q([P.n[0]+.02,P.n[1]+.24]);o.put(`M${j[0]-.05*h} ${j[1]-.10*h}h${.10*h}l${-.02*h} ${.04*h}C${j[0]+.13*h} ${j[1]} ${j[0]+.07*h} ${j[1]+.10*h} ${j[0]} ${j[1]+.10*h}C${j[0]-.07*h} ${j[1]+.10*h} ${j[0]-.13*h} ${j[1]} ${j[0]-.03*h} ${j[1]-.06*h}Z`,'#b0714a',z,{s:1})}}
// ---- animals, seen from the side, height 1 at the back
const beast=(o,x,y,h,z,c,d,f)=>o.at(x,y,h,0,()=>{const m=f?-1:1;for(const[p,w]of d){const q=p.replace(/(-?[\d.]+),(-?[\d.]+)/g,(_,a,b)=>`${m*a} ${-b}`);o.put(q,c,z,w?{lw:w,s:1}:{s:1})}});
const camel=(o,x,y,h,z,c,{flip,rider,load}={})=>{beast(o,x,y,h,z,c,[['M-.42,.52L-.40,.26L-.44,0M-.26,.50L-.28,.26L-.24,0M.26,.52L.24,.26L.20,0M.38,.52L.40,.26L.43,0',.055],['M-.52,.60C-.50,.80 -.30,.80 -.18,.86C-.08,1.12 .08,1.12 .16,.86C.30,.82 .44,.80 .50,.64C.50,.46 .30,.42 0,.44C-.30,.42 -.52,.44 -.52,.60Z'],['M.42,.62C.62,.50 .66,.74 .68,1.02L.80,1.02C.80,.70 .72,.38 .44,.50Z'],['M.64,1.00C.64,1.14 .76,1.16 .86,1.10L1.02,1.04C1.04,.98 .98,.95 .90,.96L.72,.95Z'],['M-.52,.62C-.58,.52 -.56,.42 -.58,.34',.025]],flip);if(load){o.at(x,y,h,0,()=>{o.put('M-.26 -.62C-.30 -.98 -.18 -1.12 0 -1.10C.18 -1.12 .28 -.98 .24 -.62C.12 -.54 -.14 -.54 -.26 -.62Z',load,z,{s:1})})}if(rider)fig(o,x-(flip?-1:1)*.02*h,y-h*.93,h*.92,z,rider,'sit',{flip,hood:rider})};
const slim=(d,f)=>f?d.map(([p,w])=>[p.replace(/(-?[\d.]+),(-?[\d.]+)/g,(_,a,b)=>`${a*.78},${b}`),w]):d;
const ox=(o,x,y,h,z,c,{flip,lean}={})=>beast(o,x,y,h,z,c,slim([['M-.52,.50L-.54,.24L-.50,0M-.36,.46L-.36,0M.32,.48L.32,0M.48,.50L.50,.24L.47,0',lean?.05:.085],[lean?'M-.60,.86C-.40,.92 -.20,.80 0,.84C.20,.92 .40,.96 .56,.86C.64,.62 .52,.50 .36,.54C.10,.62 -.20,.60 -.46,.52C-.62,.54 -.64,.74 -.60,.86Z':'M-.62,.86C-.40,.96 .30,.92 .56,.92C.70,.66 .60,.36 .34,.34C.10,.28 -.30,.28 -.50,.40C-.68,.50 -.68,.76 -.62,.86Z'],['M.50,.90C.62,1.06 .80,1.04 .84,.92L.98,.72C.96,.62 .86,.62 .80,.68C.66,.66 .54,.68 .50,.90Z'],['M.70,1.00C.66,1.14 .74,1.22 .82,1.24M.80,.98C.86,1.08 .96,1.10 1.02,1.18',.03],['M-.62,.84C-.70,.66 -.66,.44 -.68,.30',.025]],lean),flip);
const ass=(o,x,y,h,z,c,{flip,load}={})=>{beast(o,x,y,h,z,c,[['M-.40,.50L-.42,0M-.28,.48L-.28,0M.28,.50L.28,0M.40,.50L.41,0',.06],['M-.50,.78C-.30,.88 .30,.84 .48,.82C.54,.60 .44,.46 .24,.48C0,.44 -.30,.44 -.44,.52C-.54,.60 -.54,.72 -.50,.78Z'],['M.36,.80L.60,1.12C.68,1.18 .76,1.12 .80,1.04L.94,.86C.92,.78 .84,.78 .78,.86L.52,.64Z'],['M.60,1.10L.54,1.36M.66,1.12L.66,1.38',.05]],flip);if(load)o.at(x,y,h,0,()=>o.put('M-.30 -.60C-.36 -.96 -.20 -1.06 0 -1.04C.20 -1.06 .30 -.94 .26 -.60Z',load,z,{s:1}))};
const ram=(o,x,y,h,z,c,{flip}={})=>{beast(o,x,y,h,z,c,[['M-.34,.40L-.35,0M-.22,.40L-.22,0M.24,.40L.24,0M.36,.40L.37,0',.06],['M-.48,.64C-.44,.92 -.10,.98 .12,.92C.40,.96 .52,.74 .44,.52C.30,.36 -.30,.34 -.42,.44C-.50,.50 -.50,.58 -.48,.64Z']],flip);beast(o,x,y,h,z,'#5a4a40',[['M.40,.84C.50,1.04 .70,1.04 .74,.90L.86,.72C.82,.64 .74,.64 .68,.70C.56,.68 .44,.72 .40,.84Z']],flip);beast(o,x,y,h,z,'#c9b08a',[['M.54,.98C.36,1.14 .22,.94 .34,.80C.42,.72 .54,.76 .54,.86',.055]],flip)};
// ---- places
const ground=(o,y,cs,z,seed,{amp=8,f,rough,n=60}={})=>{const g=ridge(y,amp,seed,{f,rough}),R=rng(seed+3);o.put(g.d,{y:[y-20,430],c:cs},z);for(let i=0;i<n;i++){const x=R()*400,yy=g.y(x)+3+R()*(430-y),s=1+R()*4.500;o.tone(`M${x-s*1.600} ${yy}Q${x-s} ${yy-s*1.200} ${x} ${yy-s}T${x+s*1.600} ${yy}Z`,R()>.45?'#e0a878':'#0c080c',.30)}return g};
const tent=(o,x,y,s,z,{lit='#ffb45e',c=['#a87850','#6e4c3a','#38282a']}={})=>o.at(x,y,s,0,()=>{o.put('M-62 0C-48 -12 -30 -40 -4 -46C24 -38 44 -14 62 0Z',{x:[-62,62],c},z,{s:1});for(let i=0;i<7;i++)o.tone(`M-4 -46L${-52+i*17} 0`,'#1e1416',.4,1);if(lit)o.put('M-14 0C-12 -14 -8 -26 -3 -32C4 -26 10 -14 12 0Z',lit,z,{l:.97});o.put('M-4 -46v-8M-62 0l-12 5M62 0l12 5','#2a1e1c',z,{lw:1.200})});
const altar=(o,x,y,w,h,z,{c=['#8a7468','#4a3c3c'],wood}={})=>{const R=rng(x|0),n=Math.max(3,Math.round(h/9)),bh=h/n;for(let r=0;r<n;r++){let p=x-w/2+(r%2?0:-2);while(p<x+w/2-3){const bw=Math.min(9+R()*11,x+w/2-p);o.put(`M${p+.6} ${y-r*bh}l.6 ${-bh+1} ${bw-1.800} ${-R()*1.500} .6 ${bh-.4}Z`,{y:[y-h,y],c},z+R()*.012);p+=bw}}if(wood)for(let i=0;i<7;i++)o.put(`M${x-w/2+2+R()*8} ${y-h-2-i*1.700}L${x+w/2-2-R()*8} ${y-h-3-i*1.600+R()*3}`,['#6a4426','#3a2416'][i%2],z+.01,{lw:3,s:1})};
const city=(o,x0,x1,y,z,seed,{h=40,c=['#8a6152','#4a3238'],lit=.5,towers=3}={})=>{const R=rng(seed);for(let i=0;i<(x1-x0)/9;i++){const w=9+R()*15,hh=h*(.35+R()*.65),x=x0+R()*(x1-x0-w);o.put(`M${x} ${y}V${y-hh}h${w}V${y}Z`,{y:[y-hh,y],c},z+R()*.02);if(R()<lit)o.put(`M${x+w/2-1.300} ${y-hh+5+R()*hh*.4}h2.600v4h-2.600Z`,'#ffc878',z+.03,{l:.98})}const wh=h*.5;o.put(`M${x0} ${y}V${y-wh}H${x1}V${y}Z`,{y:[y-wh,y],c},z+.035);for(let i=0;i<(x1-x0)/7;i++)o.put(`M${x0+i*7} ${y-wh+.5}v-4h4v4Z`,c[0],z+.035);for(let i=0;i<towers;i++){const x=x0+(x1-x0-14)*i/Math.max(1,towers-1);o.put(`M${x} ${y}V${y-wh*1.700}h14V${y}Z`,{y:[y-wh*1.700,y],c},z+.05);for(let k=0;k<2;k++)o.put(`M${x+k*8.500} ${y-wh*1.700+.5}v-4h5v4Z`,c[0],z+.05)}};
const smoke=(o,x,y,h,w,cs,a=.3,seed=5,dr=.4)=>{const R=rng(seed);for(let i=0;i<54;i++){const u=i/54;puff(o,x+dr*h*u*u+(R()-.5)*w*(1+u*2.400),y-u*h,w*(.55+u*1.700)*(.7+R()*.6),cs[i%cs.length],a*(1-u*.72))}};
const moon=(o,x,y,r)=>{puff(o,x,y,r*4.500,'#cfe0f4',.30);o.put(`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`,'#fbf6e2',0,{only:1})};
const pillar=(o,x,y0,y1,w,z,{c=['#c89a6a','#6a4636'],cap=1}={})=>{o.put(`M${x-w/2} ${y0}L${x-w*.42} ${y1}H${x+w*.42}L${x+w/2} ${y0}Z`,{x:[x-w/2,x+w/2],c:[c[0],c[1]]},z);for(let i=-1;i<2;i++)o.tone(`M${x+i*w*.2} ${y0}V${y1}`,'#2a1a1a',.25,1.500);if(cap){o.put(`M${x-w*.42} ${y1+2}C${x-w*.5} ${y1-w*.5} ${x-w*.85} ${y1-w*.55} ${x-w*.9} ${y1-w*.8}H${x+w*.9}C${x+w*.85} ${y1-w*.55} ${x+w*.5} ${y1-w*.5} ${x+w*.42} ${y1+2}Z`,{x:[x-w,x+w],c:[c[0],c[1]]},z+.01);for(let k=0;k<3;k++)o.tone(`M${x-w*.46} ${y1+8+k*5}H${x+w*.46}`,['#b8452f','#3f7a8a','#d8a84a'][k],.6,2.500)}for(let r=0;r<6;r++)for(let k=0;k<3;k++)o.tone(`M${x-w*.26+k*w*.22} ${y1+34+r*20}h${w*.1}v7h${-w*.1}Z`,'#3a2220',.28)};
const pyramid=(o,x,y,w,h,z,c)=>{o.put(`M${x-w/2} ${y}L${x} ${y-h}L${x+w/2} ${y}Z`,c[1],z);o.put(`M${x-w/2} ${y}L${x} ${y-h}L${x+w*.12} ${y}Z`,c[0],z)};
// a room: a wall over the whole sky, with holes for the light
const room=(o,holes,fy,{wall=['#1c1418','#4a3230'],floor=['#5a3c30','#1a1014'],z=.35}={})=>{o.put('M-5 -5H405V435H-5Z'+holes.map(([x,y,w,h,r=0])=>r?`M${x} ${y+h}V${y+r}C${x} ${y-r*.35} ${x+w} ${y-r*.35} ${x+w} ${y+r}V${y+h}Z`.replace(/^M.*$/,`M${x} ${y+r}V${y+h}H${x+w}V${y+r}C${x+w} ${y-r*.35} ${x} ${y-r*.35} ${x} ${y+r}Z`):`M${x} ${y}V${y+h}H${x+w}V${y}Z`).join(''),{y:[60,fy],c:wall},z);o.put(`M-5 ${fy}H405V435H-5Z`,{y:[fy,430],c:floor},z+.12);for(let i=0;i<9;i++)o.tone(`M${200+(i-4)*34} ${fy}L${200+(i-4)*96} 435`,'#0c0709',.35,1.200);for(let i=1;i<4;i++)o.tone(`M-5 ${fy+i*i*7}H405`,'#0c0709',.35,1.200)};
const pool=(o,x,y,w,h,c,a=.5)=>{const g=o.c,q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,c);q.addColorStop(1,c.slice(0,7)+'00');g.save();g.globalCompositeOperation='source-atop';g.globalAlpha=a;g.translate(x,y);g.scale(w,h);g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()};
const rocks=(o,d,z=.97,c='#120d12')=>o.put(d,c,z);
const PAL={
dusk:{s0:[.05,.10,.19],s1:[.28,.25,.33],s2:[1,.55,.27],lc:[1,.66,.34],fog:[.96,.58,.35],cl:[.30,.23,.28],cloud:.8,rays:.85,fogA:.7,wind:1.5,hor:.74,disc:1,dark:0},
dawn:{s0:[.08,.18,.32],s1:[.36,.42,.54],s2:[1,.72,.48],lc:[1,.86,.60],fog:[1,.76,.56],cl:[.42,.40,.50],cloud:.6,rays:1,fogA:.7,wind:1,hor:.75,disc:0,dark:.05},
day:{s0:[.09,.24,.38],s1:[.34,.52,.62],s2:[1,.86,.62],lc:[1,.92,.70],fog:[.95,.82,.62],cl:[.50,.56,.60],cloud:.5,rays:.6,fogA:.68,wind:1,hor:.74,disc:0,dark:0},
night:{s0:[.015,.035,.09],s1:[.04,.09,.18],s2:[.15,.23,.34],lc:[.62,.78,1],fog:[.12,.20,.31],cl:[.08,.12,.20],cloud:.45,rays:.35,fogA:.6,wind:.8,hor:.76,disc:0,dark:.5},
fire:{s0:[.04,.03,.05],s1:[.20,.08,.07],s2:[.90,.30,.09],lc:[1,.44,.14],fog:[.74,.26,.10],cl:[.19,.08,.07],cloud:1,rays:.8,fogA:.75,wind:4,hor:.72,disc:0,dark:.1},
storm:{s0:[.03,.06,.09],s1:[.10,.15,.19],s2:[.34,.36,.36],lc:[.92,.88,.74],fog:[.28,.32,.34],cl:[.08,.11,.14],cloud:1,rays:1.1,fogA:.65,wind:5,hor:.73,disc:0,dark:.25},
room:{s0:[1,.80,.52],s1:[1,.78,.48],s2:[1,.72,.42],lc:[1,.74,.42],fog:[.40,.24,.18],cl:[1,.8,.5],cloud:0,rays:1.5,fogA:.22,wind:0,hor:.74,disc:0,dark:.3}};
const add=(id,ref,say,pal,L,fx,draw,over={})=>{LOOK[id]={name:id,ref,say,...PAL[pal],L,fx,draw,...over}};

const A=LOOK,old=n=>A[n].draw;
const GR={red:['#6e4636','#38242a','#120c12'],sand:['#94664a','#523832','#1a1218'],night:['#3c3e4e','#22242f','#0b0d15'],green:['#5a6a3e','#2e3a2c','#121a1a'],stone:['#74625e','#3e3438','#131017']};
const water=(o,d,y,z=[.3,.8],c=['#e6a878','#4a7484','#123244'])=>o.put(d,{y,c},{y,d:z},{w:1});
const thorns=(o,y,z,seed=3,c='#0e090d')=>{const R=rng(seed);for(let i=0;i<34;i++){let x=R()*400,yy=y+R()*30,a=-1.57+(R()-.5)*1.7,d=`M${x} ${yy}`;for(let k=0;k<6;k++){x+=Math.cos(a)*9;yy+=Math.sin(a)*9;a+=(R()-.5)*1.1;d+=`L${x.toFixed(1)} ${yy.toFixed(1)}l${(R()-.5)*8} ${-3-R()*4}M${x.toFixed(1)} ${yy.toFixed(1)}`}o.put(d,c,z,{lw:1.300})}};
const crowdOn=(o,g,x0,x1,n,h,z,cs,seed,op={},poses=['stand','walk','stand'])=>{const R=rng(seed);for(let i=0;i<n;i++){const x=x0+(x1-x0)*(i+R()*.7)/n;fig(o,x,g(x)+3+R()*4,h*(.9+R()*.2),z+R()*.02,cs[Math.floor(R()*cs.length)],poses[Math.floor(R()*poses.length)],{flip:R()<.5,hood:R()<.5?cs[Math.floor(R()*cs.length)]:0,...(typeof op==='function'?op(i,R):op)})}};
const DK=['#33262c','#3e2c2a','#2a2a36','#46332a','#2e2430'],SK=['#6a4a38','#4c3a48','#38465a','#7a5a3c','#583434'];
const spears=(o,g,x0,x1,n,h,z,seed)=>{const R=rng(seed);for(let i=0;i<n;i++){const x=x0+R()*(x1-x0),y=g(x)+4;o.put(`M${x} ${y}L${x+(R()-.5)*4} ${y-h*(1.3+R()*.3)}l-1.300 5h2.600Z`,'#1c1418',z,{lw:1.100,s:1})}};
A.creation.ref='GEN.1';A.creation.say='First light breaks over new water and new land (1:3, 1:9)';
add('fall','GEN.3','Driven out. A flaming sword guards the garden, and the serpent stays in the dust (3:14, 3:24)','fire',[.5,.60],'embers',o=>{
  for(let i=0;i<9;i++)tree(o,10+i*47,338,90+(i*37%40),.2,'#2a1a18',['#5a5a2a','#3c4a2a','#7a5a2a'],40+i);const g=ground(o,356,GR.red,.6,33);
  tree(o,46,372,236,.66,'#160e12',['#1e2a1c','#2c3820','#4a4220'],14);tree(o,362,374,226,.66,'#160e12',['#1e2a1c','#2c3820','#4a4220'],15);
  o.flame(200,352,17,150,1);o.put('M200 196L206 214 203 338H197L194 214Z','#fff0c4',.5,{l:.99});
  fig(o,132,400,112,.88,'#7a5640','sad',{flip:1,beard:1,sash:'#3a2418'});fig(o,176,398,104,.86,'#8a6248','sad',{flip:1,veil:'#20140f',sash:'#3a2418'});
  const s='M400 418C372 404 356 420 336 412C316 402 304 418 286 410C272 404 262 398 254 390';o.put(s,'#141c0e',.95,{lw:11,s:1});o.put(s,'#5a7030',.95,{lw:7.500,s:1});o.tone(s,'#1e2a12',.6,2.200);o.put('M258 396C248 392 238 382 242 376C250 370 262 376 266 388Z','#667c36',.96,{s:1});o.put('M242 377l-9 -3m0 0l-5 -4m5 4l-6 2','#d8452f',.96,{lw:1.200,s:1});thorns(o,416,.97)});
add('cain','GEN.4','Cain raises a stone over his brother in the field (4:8)','dusk',[.26,.655],'dust',o=>{
  o.put(ridge(318,14,41,{f:x=>bump(330,90,50)(x)}).d,'#b8705a',.12);const g0=ground(o,346,GR.sand,.34,17,{n:30});altar(o,296,346,30,18,.4);altar(o,346,350,30,18,.42);o.flame(346,332,8,34,1);smoke(o,346,322,130,7,['#e0b090','#a88078'],.22);
  for(const[x,f]of[[40,1],[74,1],[18,0]])ram(o,x,g0.y(x)+6,18,.45,'#b8a48e',{flip:f});const g=ground(o,382,GR.red,.8,23);grass(o,g.y,-5,405,190,['#4a3420','#6a4a2a','#2c1e1a'],.82,1.500);
  fig(o,152,402,128,.9,'#8a6a4c','lie',{beard:1});fig(o,216,400,166,.92,'#2c1c20','strike',{rock:1,beard:1,flip:1,wind:.6,cape:'#3e2426'});o.put('M96 410L60 330M60 330C58 318 72 316 72 326','#3b281c',.93,{lw:3,s:1});grass(o,x=>424,-5,405,150,['#1a1016','#2e1e1a'],.97,1.700,8)});
A.fam5={};add('fam5','GEN.5','Family tree, Adam to Noah','dusk',[.80,.70],'none',o=>{ground(o,408,GR.night,.6,23);tree(o,330,414,250,.5,'#1a1218',['#4a3a2a','#2e2a2a','#6a4a2c'],14)},{fam:{line:['Adam','Seth','Enosh','Kenan','Mahalalel','Jared','Enoch','Methuselah','Lamech','Noah'],mark:'Enoch',note:'God took him'}});
{const d=old('ark');A.ark.ref='GEN.6';A.ark.say='The flood swallows the last mountaintop while the ark rides past (7:19-20)';A.ark.draw=o=>{d(o);const r='M-10 440V368L10 352 26 342 44 338 60 344 72 360 92 384 108 440Z';o.put(r,{y:[338,430],c:['#5a5458','#1c1c26']},.9);for(let i=0;i<14;i++)o.tone(`M${R1(i)*90} ${350+R1(i+9)*60}l8 14`,'#0c0a10',.4,1.400);fig(o,24,344,54,.92,'#4a3436','raise',{});fig(o,48,341,56,.92,'#3a3444','raise',{beard:1,flip:1});fig(o,66,352,46,.92,'#5a4438','kneel',{flip:1,hood:'#5a4438'});fig(o,6,356,46,.92,'#33303c','reach',{});swell(o,436,40,.97,['#2f6472','#0d3140','#082230'],52)}}
function R1(i){const x=Math.sin(i*12.9898+4)*43758.5453;return x-Math.floor(x)}
add('rainbow','GEN.9','Noah gives thanks at the altar under the first rainbow (8:20, 9:13)','storm',[.36,.70],'dust',o=>{
  const cs=['#e8604a','#f0a04a','#f6dc6a','#74c07a','#5aa8d8','#6a78cc','#9a6cc0'];cs.forEach((c,i)=>o.put(`M${-30+i*6} 400A${245-i*6} ${245-i*6} 0 0 1 ${460-i*6} 400`,c,0,{lw:6.800,only:1,a:.46}));
  o.put(ridge(330,18,31,{f:x=>bump(40,70,40)(x)+bump(390,60,30)(x),rough:.6}).d,'#6a7a82',.14);const m=ridge(344,14,17,{f:x=>bump(282,96,86,1.7)(x),rough:.6});o.put(m.d,{y:[250,380],c:['#7a7478','#4a464e']},.4);
  o.at(286,274,.62,-.05,()=>{o.put('M-122 -52C-124 -20 -104 14 -84 22H86C108 12 126 -22 126 -56C60 -44 -60 -42 -122 -52Z',{y:[-56,22],c:['#7a5238','#3a2620']},.46,{s:1});o.put('M-94 -50V-86H100V-53C40 -45 -40 -44 -94 -50Z','#8a6044',.47,{s:1});o.put('M-110 -84L-84 -112H92L118 -87Z','#4a3228',.48,{s:1});for(let i=0;i<8;i++)o.tone(`M${-118+i*4} ${-44+i*8}C-50 ${-34+i*8} 60 ${-35+i*8} ${122-i*4} ${-47+i*8}`,'#180e0c',.5,1.300)});
  const g=ground(o,376,GR.stone,.8,23);for(const[f,x,h]of[[ox,316,24],[camel,356,30],[ram,284,15]])f(o,x,g.y(x)+4,h,.82,'#4a3a38',{});altar(o,142,g.y(142)+8,70,40,.88,{wood:1});o.flame(142,g.y(142)-36,24,62,1);smoke(o,142,300,150,14,['#c8c4c0','#94908e'],.18,5,.2);fig(o,64,g.y(64)+12,122,.92,'#5a4638','raise',{beard:'#c8c0b4',hair:'#b8b0a4',wind:.5});fig(o,212,g.y(212)+10,82,.88,'#4a3a4a','kneel',{flip:1,hood:'#4a3a4a'});fig(o,240,g.y(240)+10,86,.88,'#3a4450','stand',{flip:1,beard:1});rocks(o,'M-10 440V414L30 404 70 418 100 440Z')});
add('fam10','GEN.10',"Family tree, Noah's three sons and the nations",'dawn',[.5,.76],'none',o=>{o.put(ridge(396,16,41).d,'#6a5a6a',.2);ground(o,418,GR.night,.6,23)},{fam:{top:'Noah',kids:[['Japheth',['Gomer','Magog','Madai','Javan','Tubal','Meshech','Tiras']],['Ham',['Cush','Mizraim','Put','Canaan']],['Shem',['Elam','Asshur','Arpachshad','Lud','Aram']]]}});
A.babel.say='The tower climbs for heaven, brick by brick (11:4)';
add('call','GEN.12','Abram walks away from everything he knows, into an empty land (12:1, 12:4)','dawn',[.84,.66],'dust',o=>{
  o.put(ridge(316,24,41,{f:x=>bump(330,60,34)(x)}).d,'#c08a78',.1);o.put(ridge(334,12,12).d,'#94685c',.22);city(o,-6,112,346,.34,8,{h:58,towers:4,c:['#6a4a4c','#33262e']});const g=ground(o,372,GR.sand,.6,23,{f:x=>bump(390,120,10)(x)});
  crowdOn(o,g.y,60,200,9,46,.66,SK,5,{},['walk','carry','walk']);camel(o,112,g.y(112)+8,56,.7,'#8a6444',{load:'#7a3e34'});camel(o,196,g.y(196)+8,60,.72,'#7a583c',{rider:'#4c3a58'});ass(o,250,g.y(250)+9,36,.74,'#5a4a44',{load:'#8a6a44'});
  fig(o,330,g.y(330)+16,150,.92,'#5a3e34','walk',{staff:1,beard:1,wind:.8,cape:'#7a4034'});fig(o,270,g.y(270)+13,122,.88,'#3e4a5e','walk',{veil:'#b8483a',wind:.5});rocks(o,'M-10 440V410L40 402 90 416 130 440Z')});
add('lot','GEN.13','Lot chooses the green plain, and the city of Sodom (13:10-12)','dusk',[.70,.60],'dust',o=>{
  o.put(ridge(296,12,41).d,'#c8866a',.1);o.put(ridge(318,6,9).d,'#7a8a50',.2);water(o,'M400 318C330 324 300 330 262 334C300 344 340 350 410 372V352C360 340 330 336 312 333C340 328 370 326 400 324Z',[318,372],[.24,.4]);city(o,300,372,330,.28,4,{h:34,towers:3,c:['#8a5a4a','#4a3034']});city(o,236,270,326,.26,9,{h:20,towers:2,c:['#8a5a4a','#4a3034']});
  for(let i=0;i<16;i++)tree(o,206+i*13+R1(i)*8,344+R1(i+5)*22,16+R1(i)*10,.32,'#2a2420',['#4a6a34','#6a8a3c'],50+i);const r=ridge(330,16,55,{x0:-10,x1:214,rough:.6,f:x=>bump(40,120,44,2)(x)});o.put(bank(r,[[226,384],[250,440],[-10,440]]),{y:[270,430],c:GR.sand},.7);for(let i=0;i<40;i++)o.tone(`M${R()*210} ${300+R()*120}l${R()*18-9} ${6+R()*16}`,'#1a1014',.35,1.300);
  for(let i=0;i<22;i++)ram(o,196+i*9.500,372+R1(i)*30+i*.5,11+R1(i+3)*3,.74,['#cbb89e','#8a7460'][i%2],{flip:0});for(let i=0;i<8;i++)ram(o,-4+i*9,r.y(i*9)+8,11,.72,'#b8a68e',{flip:1});
  fig(o,152,r.y(152)+10,148,.92,'#3e3a4e','reach',{beard:1,wind:.5,cape:'#5e3a48'});fig(o,74,r.y(74)+12,150,.93,'#6a4838','stand',{staff:1,beard:'#8a8078',hood:'#8a6a50'});function R(){return Math.random.call?R1(R.i=(R.i||0)+1):0}});
add('rescue','GEN.14','A night raid. Abram and 318 men fall on the kings to take back Lot (14:14-15)','fire',[.70,.66],'embers',o=>{
  o.put(ridge(312,30,17,{f:x=>bump(60,90,60)(x),rough:.6}).d,'#4a2a2c',.16);const g0=ground(o,350,GR.red,.4,19,{n:20});for(const[x,s]of[[250,.8],[330,1],[388,.7],[200,.55]]){tent(o,x,g0.y(x)+5,s,.44,{lit:0,c:['#6a3a2a','#3a2020','#1a1014']});if(x>210)o.flame(x-4,g0.y(x)-18*s,24*s,86*s,1)}smoke(o,330,300,170,26,['#5a3a34','#2e2024'],.34);
  crowdOn(o,g0.y,210,400,12,40,.5,DK,4,{},['run','raise','run']);const g=ground(o,384,['#4a2e28','#241820','#0a070c'],.8,23,{f:x=>bump(20,120,16)(x)});crowdOn(o,g.y,-4,150,7,74,.82,DK,7,(i,R)=>({flip:0,torch:i%2,sword:!(i%2),hood:0,beard:1,wind:.6}),['run']);
  fig(o,206,412,156,.94,'#2e2430','strike',{sword:1,beard:1,wind:1,cape:'#6a2c28'});fig(o,92,414,142,.95,'#33262a','run',{torch:1,beard:1,wind:.8,cape:'#33262a'})});
add('stars','GEN.15','Fire passes between the pieces, and God binds Himself to His promise under countless stars (15:5, 15:17)','night',[.60,.70],'stars',o=>{
  o.put(ridge(326,24,41,{f:x=>bump(330,90,40)(x)+bump(30,60,34)(x)}).d,'#2c3a52',.14);const g=ground(o,364,['#4e4850','#2c2c38','#0c0e16'],.6,23);
  for(const[x,y,s]of[[196,374,.8],[232,366,.66],[182,392,1]]){altar(o,x,y,44*s,14*s,.7);o.put(`M${x-20*s} ${y-14*s}c4 ${-14*s} 34 ${-14*s} 40 0Z`,'#6a3430',.71,{s:1})}for(const[x,y,s]of[[312,374,.8],[286,366,.66],[346,392,1]]){altar(o,x,y,44*s,14*s,.7);o.put(`M${x-20*s} ${y-14*s}c4 ${-14*s} 34 ${-14*s} 40 0Z`,'#6a3430',.71,{s:1})}
  o.put('M224 356C218 342 226 334 240 334C254 334 262 342 256 356Z',{y:[334,356],c:['#6a4638','#2e1c1c']},.72);o.flame(240,336,13,38,1);smoke(o,240,316,130,9,['#8a8894','#5a5a68'],.20,7,-.3);o.put('M268 362L272 318','#3b281c',.73,{lw:4,s:1});o.flame(273,320,15,72,1);
  fig(o,84,406,146,.93,'#4a3a44','kneel',{beard:'#9a9088',hood:'#5a4a54'});rocks(o,'M-10 440V418L50 410 120 426 150 440Z',.97)},{cloud:.1,lc:[1,.68,.36],rays:.55});
add('hagar','GEN.16','Alone and running, Hagar is found by the spring in the wilderness (16:7, 16:13)','dusk',[.66,.40],'dust',o=>{
  o.put(ridge(316,34,17,{f:x=>bump(60,80,60)(x)+bump(380,70,50)(x),rough:.6}).d,'#a8685a',.14);o.put(ridge(342,12,12).d,'#7a4c44',.3);const g=ground(o,368,GR.sand,.6,23);
  for(let i=0;i<9;i++)o.tone(`M${270+i*3} 372C${240-i*4} 396 ${180-i*12} 410 ${60-i*20} 436`,'#e0a878',.12,3);water(o,'M212 402C236 390 318 388 350 402C368 412 330 424 280 424C226 424 190 414 212 402Z',[390,424],[.7,.8],['#ffe0b0','#5a94a4','#1a4454']);for(const[x,y,s]of[[204,404,12],[360,404,14],[330,392,9],[230,392,8],[262,388,7]])o.put(`M${x-s} ${y+4}L${x-s*.6} ${y-s*.7} ${x+s*.3} ${y-s} ${x+s} ${y}l-2 6Z`,'#4a3634',.82);
  palm(o,378,404,120,-22,.86,'#1a1a1c',12);palm(o,392,408,80,8,.88,'#1a1a1c',5);fig(o,132,410,148,.93,'#6a3e3a','kneel',{veil:'#8a5a44',wind:.5});thorns(o,424,.97,9)},{rays:1.5,disc:0,lc:[1,.86,.58]});
add('name','GEN.17','Abram falls on his face before God Almighty, and gets a new name (17:1-5)','dawn',[.68,.56],'dust',o=>{
  o.put(ridge(330,18,31,{rough:.6}).d,'#b08474',.14);const g=ground(o,376,GR.sand,.7,23,{f:x=>bump(270,80,10)(x)});for(let i=0;i<14;i++)o.tone(`M272 ${382}L${40+i*30} 440`,'#ffe6b8',.10,4);
  fig(o,128,408,196,.93,'#5a3e36','bow',{beard:'#b0a89c',hood:'#7a5a48'});o.put('M40 412L176 418','#2e1e16',.94,{lw:4,s:1});tree(o,372,392,150,.8,'#1c1416',['#4a4a2c','#2e3224','#6a5a30'],31);rocks(o,'M-10 440V424L60 418 140 432 170 440Z')},{rays:2,lc:[1,.92,.72]});
add('visitors','GEN.18','Three strangers stand under the oaks in the heat of the day (18:1-2)','day',[.60,.60],'dust',o=>{
  o.put(ridge(322,16,31).d,'#c89a74',.12);o.put(ridge(346,8,12).d,'#94744e',.3);const g=ground(o,376,GR.sand,.66,23);tent(o,30,392,1.500,.7,{lit:0});
  tree(o,96,398,268,.76,'#1e1614',['#4a5a2c','#2e3e22','#7a7a38'],14);const c=['#d8c8a8','#c8b490','#d0bc98'];[[240,152],[284,166],[330,154]].forEach(([x,h],i)=>fig(o,x,g.y(x)+20,h,.88,c[i],'stand',{flip:1,hood:c[(i+1)%3],staff:i===1,sash:'#8a5a34'}));
  fig(o,140,414,150,.93,'#5a3a34','bow',{beard:'#b0a89c',hood:'#6a4a40'});rocks(o,'M250 440L300 424 370 428 410 416V440Z')},{rays:1.2});
add('sodom','GEN.19','Fire falls on Sodom. Lot runs, and his wife looks back (19:24-26)','fire',[.40,.62],'embers',o=>{
  const R=rng(8);for(let i=0;i<26;i++){const x=R()*420,y=30+R()*230,l=30+R()*70;o.put(`M${x} ${y}l${-l*.34} ${l}`,'#ffb04a',.3,{lw:1+R()*2.400,l:.96});o.put(`M${x-l*.34} ${y+l}m-2.500 0a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0 -5 0`,'#fff0c0',.3,{l:1})}
  smoke(o,150,330,250,50,['#6a3428','#3a1e1e','#8a4428'],.42,6,.25);o.put(ridge(336,10,41).d,'#6a2c20',.14);city(o,52,268,352,.34,8,{h:84,towers:5,c:['#5a2a22','#24121a'],lit:.9});for(const[x,w,h]of[[84,20,90],[130,28,130],[178,22,100],[222,26,120],[254,16,70]])o.flame(x,336,w,h,.9);
  const g=ground(o,380,['#5a2c22','#28141a','#0a060a'],.7,23);fig(o,206,404,150,.88,'#e8e0d0','reach',{flip:1,skin:'#e8e0d0',hair:'#dcd2c0',veil:'#f0e8d8',sash:'#b8ac98'});for(let i=0;i<30;i++)o.tone(`M${186+R()*44} ${260+R()*140}l${R()*6-3} 6`,'#a89c8a',.5,1.400);
  fig(o,306,410,142,.92,'#2e2026','run',{beard:1,wind:.9,cape:'#4a2a28'});fig(o,352,408,122,.91,'#3e2a34','run',{veil:'#3e2a34',wind:.7});fig(o,386,410,120,.93,'#33263a','run',{veil:'#33263a',wind:.7});rocks(o,'M-10 440V404L50 414 110 440Z')});
add('abimelech','GEN.20','God comes to the king in the night: "Thou art but a dead man" (20:3)','room',[.66,.42],'dust',o=>{
  room(o,[[224,150,76,120,38]],352,{wall:['#0c1018','#26283a'],floor:['#2e2a38','#0a0a12']});pool(o,196,388,170,40,'#9ab8e0',.55);pillar(o,34,372,120,34,.6,{c:['#4a4a60','#1c1c2a']});pillar(o,372,372,120,34,.6,{c:['#5a5a74','#1c1c2a']});
  o.put('M58 402V366H300V402Z',{y:[366,402],c:['#5a3c3a','#1e1418']},.8,{s:1});o.put('M58 402V326C58 318 74 318 74 326V402Z','#4a3030',.82,{s:1});o.put('M74 370C130 350 240 356 300 370V382H74Z',{y:[352,382],c:['#8a94b4','#3c4464']},.84,{s:1});for(let i=0;i<9;i++)o.tone(`M${100+i*22} 358q8 12 2 24`,'#1c2238',.4,1.400);
  fig(o,146,376,178,.9,'#6a6a8a','raise',{beard:1,sash:'#c8a45a'});o.put('M70 378C130 362 250 366 304 378V400H70Z',{y:[364,400],c:['#7a84a8','#2c3350']},.92,{s:1});},{lc:[.66,.80,1],s0:[.7,.85,1],s1:[.7,.85,1],s2:[.7,.85,1],fog:[.12,.16,.26],rays:2.1});
add('isaac','GEN.21','At ninety, Sarah laughs. Abraham lifts up his son (21:2, 21:6)','night',[.30,.72],'stars',o=>{
  o.put(ridge(330,18,41).d,'#2a3850',.14);const g=ground(o,374,['#4a4248','#282630','#0c0c14'],.6,23);tent(o,126,400,2.500,.7,{c:['#8a5e42','#4e342e','#241a20']});tent(o,372,372,.7,.5,{});tent(o,328,368,.5,.46,{});
  fig(o,104,408,104,.86,'#7a4a40','sit',{veil:'#c8a888'});fig(o,250,412,168,.93,'#4a3230','raise',{beard:'#d0c8bc',hair:'#c0b8ac',wind:.4});o.put('M232 222C226 208 240 200 254 204C272 204 280 216 270 226C258 232 240 232 232 222Z','#f0e0c4',.94,{s:1});o.put('M270 214m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0','#a87450',.95,{s:1});rocks(o,'M-10 440V426L70 418 130 434 150 440Z')},{lc:[1,.68,.36],rays:.7});
add('moriah','GEN.22','The knife is raised, and heaven calls out: "Abraham, Abraham" (22:10-13)','storm',[.24,.34],'dust',o=>{
  o.put(ridge(334,26,31,{rough:.6}).d,'#6a6462',.14);const r=ridge(376,8,55,{f:x=>bump(220,130,20)(x)});o.put(r.d,{y:[340,430],c:GR.stone},.66);for(let i=0;i<40;i++)o.tone(`M${R1(i)*400} ${372+R1(i+70)*50}l12 6`,'#0c080c',.4,1.400);
  const y=r.y(196)+18;altar(o,196,y,112,50,.86,{wood:1});fig(o,200,y-60,98,.9,'#c8b490','lie',{});o.tone(`M178 ${y-72}v14M196 ${y-72}v14M214 ${y-72}v14`,'#4a3020',.8,2.500);
  fig(o,274,r.y(274)+22,176,.93,'#3a2a2c','strike',{knife:1,beard:'#c8c0b4',hair:'#a8a094',flip:1,wind:1,cape:'#5a342e'});ram(o,364,r.y(364)+18,36,.88,'#d0c0a4',{flip:1});thorns(o,386,.9,21,'#1a1412');o.put('M52 420V376','#3b281c',.9,{lw:3,s:1});rocks(o,'M-10 440V410L40 402 100 418 130 440Z')},{lc:[1,.92,.70],rays:1.9});
add('sarah','GEN.23','Abraham buries Sarah in the only land he owns (23:19-20)','dusk',[.18,.66],'dust',o=>{
  o.put(ridge(322,14,41).d,'#c07c64',.12);const r=ridge(300,30,55,{x0:140,x1:412,rough:.62,f:x=>bump(330,120,64,2.200)(x)});o.put(bank(r,[[412,440],[120,440],[132,372]]),{y:[216,390],c:['#8a6458','#4a3638','#1e181e']},.5);for(let i=0;i<50;i++)o.tone(`M${160+R1(i)*240} ${250+R1(i+50)*130}l${R1(i+9)*20-10} 14`,i%2?'#d8a080':'#140e12',.3,1.400);
  o.put('M244 386V330C248 300 312 298 318 330V386Z','#0a070a',.54);fig(o,286,378,118,.58,'#e0d4bc','lie',{skin:'#e0d4bc',hair:'#e0d4bc'});o.put('M306 372v-8h7v8Z','#6a4a34',.6,{s:1});o.flame(309.500,364,5,16,1);const g=ground(o,384,GR.sand,.72,23);
  tree(o,58,394,170,.74,'#1a1214',['#4a4a28','#2c3020','#6a5228'],31);crowdOn(o,g.y,96,200,5,74,.8,DK,6,{},['sad']);fig(o,214,412,160,.93,'#2c2228','sad',{beard:'#c8c0b4',hood:'#3a2c30',staff:1});rocks(o,'M-10 440V420L40 414 90 440Z')});
add('rebekah','GEN.24','At the well at evening, the answer to a prayer walks up with a jar (24:11-15)','dusk',[.24,.665],'dust',o=>{
  o.put(ridge(318,14,41).d,'#c88468',.1);city(o,268,410,344,.3,8,{h:56,towers:4,c:['#8a5a4a','#46303a']});for(let i=0;i<7;i++)camel(o,20+i*34,378+(i%2)*8,54,.5+i*.01,['#7a563c','#694833'][i%2],{load:i%2?'#6a3230':'#3e4a5a'});const g=ground(o,372,GR.sand,.66,23);
  altar(o,206,408,86,30,.84);o.put('M168 380C176 370 236 370 244 380C236 388 176 388 168 380Z','#0c0a10',.85);water(o,'M176 381C186 376 226 376 236 381C226 385 186 385 176 381Z',[376,385],[.85,.86],['#ffd8a0','#3a6474','#1a3a4a']);
  fig(o,304,412,164,.93,'#7a3a34','walk',{flip:1,veil:'#d09a3a',jar:1,wind:.5});fig(o,112,414,140,.92,'#3e3a48','kneel',{beard:'#a8a094',hood:'#5a5060'});rocks(o,'M330 440L370 418 410 410V440Z')});
add('stew','GEN.25','Starving, Esau trades his birthright for a bowl of red stew (25:30-34)','night',[.50,.76],'embers',o=>{
  o.put(ridge(330,18,41).d,'#26344a',.14);tent(o,344,374,1.500,.4,{});tent(o,40,370,1.100,.38,{lit:0});ground(o,376,['#4a3630','#261c22','#0a080c'],.6,23);
  o.put('M168 404L200 320 232 404M200 320v24','#1e1412',.8,{lw:3.500,s:1});o.flame(200,406,26,50,1);o.put('M172 352C166 386 234 386 228 352Z',{x:[166,234],c:['#5a342a','#1c1214']},.84,{s:1});o.put('M170 353C180 346 220 346 230 353C220 359 180 359 170 353Z','#d8402a',.85,{l:.4});smoke(o,200,340,90,8,['#c89a88','#8a6a64'],.16,4,.1);
  fig(o,106,412,168,.92,'#4a4a5c','reach',{hair:'#1c1412',wind:.1});o.put('M166 288C166 300 188 300 188 288Z','#8a5a3a',.93,{s:1});o.put('M166 288C172 284 182 284 188 288C182 291 172 291 166 288Z','#d8402a',.93,{l:.3});fig(o,300,414,172,.93,'#6a3420','kneel',{flip:1,beard:'#6a2e1a',hair:'#6a2e1a',skin:'#8a5236'});o.put('M352 412C392 380 392 330 360 300','#3b281c',.9,{lw:3,s:1});o.put('M352 412L360 300','#c8b48c',.9,{lw:.8,s:1});rocks(o,'M-10 440V426L60 420 120 440Z')},{lc:[1,.60,.28],rays:.6});
add('wells','GEN.26','Every well Isaac digs, someone fights him for it (26:19-22)','day',[.50,.56],'dust',o=>{
  o.put(ridge(312,34,17,{f:x=>bump(40,90,50)(x)+bump(370,90,56)(x),rough:.6}).d,'#c08a66',.12);const g=ground(o,368,GR.sand,.62,23);altar(o,200,410,96,26,.86);o.put('M182 390C188 340 180 300 168 268C180 258 188 262 194 274C196 258 200 246 204 246C208 248 210 260 210 274C218 262 228 260 236 270C222 302 214 340 220 390Z',{y:[250,390],c:['#fff4dc','#8ac0cc','#3a7484']},.84,{w:.9});for(let i=0;i<60;i++){const a=R1(i)*3.140,q=14+R1(i+60)*60;o.put(`M${201+Math.cos(a)*q*.9} ${268+R1(i+20)*90-Math.sin(a)*q*.3}m-1.500 0a1.500 1.500 0 1 0 3 0a1.500 1.500 0 1 0 -3 0`,'#eaf6f4',.85,{a:.7,w:.6})}
  crowdOn(o,g.y,2,96,4,104,.84,SK,5,(i)=>({flip:0,staff:i%2,beard:1}),['stand','reach']);crowdOn(o,g.y,310,404,4,104,.84,DK,9,(i)=>({flip:1,staff:1,beard:1}),['stand','reach']);fig(o,132,412,150,.93,'#5a4a3a','raise',{beard:1,bare:1});fig(o,286,414,158,.93,'#4a2a2c','strike',{flip:1,rock:1,beard:1,wind:.6});rocks(o,'M-10 440V426L50 420 110 440Z')},{rays:1});
add('stolen','GEN.27','Blind Isaac blesses the wrong son, with Esau at the door (27:22-30)','room',[.80,.60],'dust',o=>{
  room(o,[[290,196,74,150,40]],346,{wall:['#160e10','#4a2e28'],floor:['#5a3a2c','#140c10']});for(let i=0;i<9;i++)o.tone(`M${200} 60L${-30+i*60} 346`,'#0c0709',.4,1.600);pool(o,280,392,150,40,'#ffc880',.6);
  fig(o,330,348,128,.5,'#1e1214','stand',{flip:1,beard:1});o.put('M352 344C376 318 376 280 356 252','#1e1214',.5,{lw:2.500,s:1});
  o.put('M-6 408V350H176V408Z',{y:[350,408],c:['#6a4030','#1e1214']},.82,{s:1});o.put('M-6 354C40 340 130 342 178 354V374H-6Z',{y:[342,374],c:['#a88464','#5a3a34']},.84,{s:1});fig(o,86,364,186,.9,'#8a6a54','reach',{beard:'#e0d8cc',hair:'#d0c8bc'});o.put('M-6 366C50 352 130 356 178 366V396H-6Z',{y:[354,396],c:['#8a4a3a','#3a1e20']},.92,{s:1});
  fig(o,226,416,168,.94,'#6a3424','kneel',{flip:1,hair:'#1a1310'});for(let i=0;i<40;i++)o.put(`M${180+R1(i)*34} ${326+R1(i+40)*20}l-3 5`,'#8a5a34',.95,{lw:1.200,s:1})});
add('ladder','GEN.28','Heaven opens over a man asleep on a rock (28:11-12)','night',[.70,.20],'stars',o=>{
  o.put(ridge(330,22,41,{f:x=>bump(20,60,30)(x)}).d,'#2a3a56',.14);const n=17;for(let i=n;i>=0;i--){const u=i/n,x=214+u*66,y=378-Math.pow(u,.92)*268,w=74*(1-u*.78),h=16*(1-u*.72);o.put(`M${x-w} ${y}h${w*2}l${-w*.06} ${h}h${-w*1.880}Z`,u>.5?'#fff6dc':'#f0d8a4',.2+(1-u)*.3,{l:.96});o.tone(`M${x-w} ${y+h}h${w*2}`,'#8a6a48',.5,1.400)}
  for(const[u,s,f,h]of[[.10,-.5,0,62],[.26,.45,1,50],[.42,-.4,1,40],[.57,.4,0,31],[.70,-.3,0,24],[.82,.3,1,18]]){const x=214+u*66+s*74*(1-u*.78),y=378-Math.pow(u,.92)*268;fig(o,x,y+2,h,.6,'#fffaf0','walk',{flip:f,glow:1,wind:.6})}
  ground(o,384,['#4a4a5a','#24262f','#0b0c14'],.8,23);o.put('M20 414C16 398 34 390 54 394C68 396 72 408 66 416Z','#5a5662',.9);fig(o,104,412,190,.93,'#4e3a40','lie',{beard:1});o.put('M130 404C170 392 210 398 224 412L128 416Z','#5e3c40',.94,{s:1});o.put('M250 420L330 412','#3b281c',.93,{lw:3.500,s:1});rocks(o,'M300 440L350 424 410 418V440Z')},{lc:[1,.90,.64],rays:1.5,cloud:.35});
add('rachel','GEN.29','Jacob sees Rachel, and rolls away a stone meant for a crowd (29:10)','dawn',[.76,.62],'dust',o=>{
  o.put(ridge(318,20,31).d,'#c8927c',.12);const g=ground(o,366,GR.green,.6,23);grass(o,g.y,-5,405,140,['#5a6a3a','#3a4a30','#8a8a4a'],.62,.8);for(let i=0;i<18;i++)ram(o,150+R1(i)*250,378+R1(i+30)*22,17+R1(i)*5,.66+R1(i+30)*.1,['#d8c8b0','#b8a68e'][i%2],{flip:i%2});
  altar(o,206,414,110,20,.86);o.put('M156 396C166 386 246 386 256 396C246 404 166 404 156 396Z','#0a080c',.87);o.put('M120 372m-40 0a40 40 0 1 0 80 0a40 40 0 1 0 -80 0',{x:[80,160],c:['#5a4c4a','#8a7468','#c8a890']},.88);for(let i=0;i<9;i++)o.tone(`M${92+R1(i)*56} ${346+R1(i+4)*50}l8 5`,'#1a1214',.4,1.500);
  fig(o,54,414,164,.93,'#5a3a34','grip',{beard:1,bare:1,wind:.3});fig(o,318,412,152,.92,'#3e4e64','stand',{flip:1,veil:'#b88a64',staff:1,wind:.4});rocks(o,'M-10 440V424L40 420 80 440Z',.97)});
add('family','GEN.30','"Give me children, or else I die." Rachel weeps while Leah\'s tents fill (30:1)','night',[.72,.73],'embers',o=>{
  o.put(ridge(326,18,41).d,'#26344a',.14);tent(o,300,372,2.100,.5,{});tent(o,382,366,1.200,.48,{});const g=ground(o,374,['#4a3a3a','#26202a','#0a090e'],.62,23);o.flame(292,392,15,44,1);fig(o,340,392,92,.72,'#6a4038','stand',{flip:1,veil:'#b0582a'});[[232,40],[250,54],[264,34],[320,46],[366,58],[388,42],[216,60],[306,30]].forEach(([x,h],i)=>fig(o,x,392+(i%3)*4,h,.7+i*.01,SK[i%5],['walk','raise','run','stand'][i%4],{flip:x>292}));
  tent(o,20,384,1.900,.66,{lit:0,c:['#4a3a40','#2a242e','#14121a']});fig(o,122,416,172,.94,'#3a3e58','kneel',{flip:1,veil:'#3a5e9a'});rocks(o,'M-10 440V428L70 424 140 440Z')},{lc:[1,.62,.30],rays:.7});
add('laban','GEN.31','A heap of stones between two camps, and neither side may cross it (31:46-52)','storm',[.50,.60],'dust',o=>{
  o.put(ridge(320,40,17,{f:x=>bump(200,150,30)(x),rough:.6}).d,'#7a6a62',.14);const g=ground(o,372,GR.stone,.6,23);crowdOn(o,g.y,-6,90,6,72,.66,DK,5,(i)=>({flip:0,beard:1,hood:i%2?DK[1]:0}),['stand']);spears(o,g.y,0,92,7,76,.68,3);crowdOn(o,g.y,310,408,6,72,.66,SK,8,(i)=>({flip:1,beard:i%2,hood:i%2?0:SK[1]}),['stand']);spears(o,g.y,310,404,5,76,.68,6);
  for(let i=0;i<60;i++){const u=R1(i),x=200+(R1(i+60)-.5)*150*(1-u*.8),y=408-u*62,s=7+R1(i+20)*7;o.put(`M${x-s} ${y+4}L${x-s*.7} ${y-s*.6} ${x+s*.2} ${y-s*.8} ${x+s} ${y-1} ${x+s*.7} ${y+5}Z`,['#8a7a70','#5e5250','#a08c7c'][i%3],.8+R1(i)*.02)}o.put('M186 352L190 252 200 244 212 254 216 352Z',{x:[184,218],c:['#a08c7c','#5a4c4a']},.84);
  fig(o,104,414,170,.93,'#4a2e2e','reach',{beard:'#8a8078',wind:.8,cape:'#6a3830'});fig(o,298,414,166,.93,'#3a4252','stand',{flip:1,beard:1,staff:1,wind:.8,cape:'#3a4252'})},{lc:[1,.80,.54],rays:1.4});
add('wrestle','GEN.32','Jacob wrestles until daybreak, and will not let go without a blessing (32:24-26)','dawn',[.56,.60],'dust',o=>{
  o.put(ridge(312,36,17,{f:x=>bump(20,90,50)(x)+bump(390,80,54)(x),rough:.6}).d,'#6a5a72',.14);o.put(ridge(346,14,12).d,'#4a4058',.3);const g=ground(o,372,GR.stone,.62,23,{n:30});
  smoke(o,200,410,70,46,['#e0b898','#b08a7a'],.22,8,0);fig(o,250,408,190,.9,'#fff2d4','grip',{flip:1,glow:1,wind:.5});fig(o,152,410,186,.93,'#3a2a34','grip',{beard:1,bare:1,wind:.5,cape:'#5a3438'});water(o,'M-10 416C80 408 160 424 240 416C310 410 360 422 410 414V440H-10Z',[408,440],[.92,.96],['#ffd8b0','#4a7084','#16303e']);rocks(o,'M-10 440V396L22 388 48 404 70 440Z')},{rays:1.5,s0:[.04,.10,.22],s1:[.20,.25,.40]});
add('peace','GEN.33','Four hundred men are coming, and Esau runs. Then he throws his arms around his brother (33:1-4)','dusk',[.50,.62],'dust',o=>{
  o.put(ridge(318,14,41).d,'#c87c5e',.1);const h=ridge(350,8,17,{f:x=>bump(410,150,26)(x)});o.put(h.d,{y:[320,400],c:GR.sand},.36);crowdOn(o,h.y,236,404,26,34,.4,DK,5,{flip:1,hood:0},['stand','walk']);crowdOn(o,x=>h.y(x)+12,250,404,16,42,.46,DK,9,{flip:1,hood:0},['stand']);spears(o,h.y,240,404,34,38,.44,4);
  const g=ground(o,380,GR.red,.7,23);crowdOn(o,g.y,4,116,5,82,.74,SK,3,(i)=>({flip:0,veil:i%2?SK[(i+2)%5]:0}),['stand','sad','stand']);[[30,44],[64,38],[96,50],[118,34]].forEach(([x,q],i)=>fig(o,x,404,q,.78,SK[i],'stand',{}));
  fig(o,222,414,178,.92,'#6a3420','hug',{flip:1,beard:'#5a2618',hair:'#5a2618',wind:.8,cape:'#5a2a20'});fig(o,176,414,170,.93,'#4a4256','hug',{beard:1,wind:.3})});
add('shechem','GEN.34','Simeon and Levi burn for revenge, and bring their sister out (34:25-26)','fire',[.52,.62],'embers',o=>{
  o.put(ridge(296,40,17,{f:x=>bump(30,80,60)(x)+bump(380,80,64)(x),rough:.6}).d,'#4a2224',.14);smoke(o,220,320,240,40,['#5a2c24','#2e1a1c'],.4,6,.2);city(o,40,366,358,.36,8,{h:78,towers:6,c:['#5a2e26','#22121a'],lit:.8});for(const[x,w,q]of[[90,20,90],[150,16,70],[290,24,110],[336,18,80]])o.flame(x,340,w,q,.9);o.put('M178 362V316C182 296 226 296 230 316V362Z','#ffb050',.44,{l:.9});
  ground(o,380,['#4a2420','#22131a','#080509'],.72,23);fig(o,152,414,170,.93,'#2a1c22','walk',{flip:1,sword:1,beard:1,wind:.8,cape:'#4a2024'});fig(o,256,414,172,.93,'#241a22','walk',{sword:1,beard:1,wind:.8,cape:'#3a1c24'});fig(o,204,412,140,.92,'#5a4a5e','sad',{veil:'#8a3a5a',flip:1,wind:.4});rocks(o,'M-10 440V410L40 416 80 440Z')});
add('bethel','GEN.35','The household gods go into a hole under the oak (35:2-4)','storm',[.62,.58],'dust',o=>{
  o.put(ridge(326,24,31,{rough:.6}).d,'#6a6462',.14);const g=ground(o,374,GR.stone,.6,23);tree(o,262,402,290,.7,'#17100f',['#2e3a22','#4a4a2a','#1e281c'],14);for(let i=0;i<9;i++)o.put(`M${262+(i-4)*5} 392Q${262+(i-4)*22} 398 ${262+(i-4)*30} ${412+R1(i)*8}`,'#17100f',.74,{lw:7-Math.abs(i-4)});
  o.put('M150 408C160 392 240 392 252 408C240 424 162 424 150 408Z','#080508',.84);pool(o,200,408,46,14,'#ffc860',.5);const idol=(x,y,s,r)=>o.at(x,y,s,r,()=>{o.put('M-5 0L-6 -14C-10 -18 -8 -26 -4 -28C-6 -36 6 -36 4 -28C8 -26 10 -18 6 -14L5 0Z','#e8b84a',.88,{l:.25})});idol(180,410,.9,-.5);idol(204,412,1,.7);idol(224,409,.8,-1.2);idol(196,404,.7,1.4);
  fig(o,104,414,164,.93,'#4a3430','reach',{beard:'#8a8078',wind:.7,cape:'#5a3a34'});idol(170,300,1.200,.5);idol(180,352,1,1.6);fig(o,318,414,140,.92,'#5a4458','sad',{flip:1,veil:'#8a6a64'});idol(292,344,1.100,-.2);fig(o,360,412,146,.91,'#3a4250','stand',{flip:1,beard:1});rocks(o,'M-10 440V422L50 416 90 440Z')},{lc:[1,.84,.56],rays:1.3});
add('fam36','GEN.36',"Family tree, Esau's sons, who became Edom",'dusk',[.5,.74],'none',o=>{o.put(ridge(380,50,17,{rough:.6}).d,'#8a4a3a',.2);ground(o,416,GR.red,.6,23)},{fam:{top:'Esau',mid:'with',kids:[['Adah',['Eliphaz']],['Oholibamah',['Jeush','Jalam','Korah']],['Basemath',['Reuel']]]}});
add('coat','GEN.37','From the bottom of the pit: his brothers above, his coat in their hands (37:23-24)','room',[.50,.43],'dust',o=>{
  const cx=200,cy=226,hole=[[106,150,188,150,75]];o.put('M-5 -5H405V435H-5ZM200 138C140 138 104 176 104 222C104 266 146 296 200 296C254 296 296 266 296 222C296 176 260 138 200 138Z',{y:[60,430],c:['#1a1214','#4a3430','#140d10']},.6);
  for(let r=0;r<10;r++){const k=1+r*.16;o.tone(`M${200-96*k} ${222+r*10}C${200-96*k} ${270+r*17} ${200-54*k} ${296+r*19} 200 ${297+r*19}C${200+54*k} ${296+r*19} ${200+96*k} ${270+r*17} ${200+96*k} ${222+r*10}`,'#0a0609',.5,1.800);for(let i=0;i<16;i++){const a=(i+r*.5%1)/16*3.140,x=200-Math.cos(a)*98*k,y=224+r*13+Math.sin(a)*(74+r*9);o.tone(`M${x} ${y}l${-Math.cos(a)*14} ${11}`,'#0a0609',.45,1.500)}}
  [[124,206,1.9,0],[150,170,2.500,0],[250,168,-2.500,1],[278,204,-1.900,1],[200,150,3.140,0]].forEach(([x,y,r,f],i)=>o.at(x,y,1,Math.atan2(222-y,200-x)+1.570,()=>{o.put('M-26 26C-26 2 -14 -8 0 -8C14 -8 26 2 26 26Z',DK[i],.7,{s:1});o.put('M-10 -16a10 12 0 1 0 20 0a10 12 0 1 0 -20 0',DK[(i+1)%5],.72,{s:1})}));
  const st=['#c8402e','#e8b04a','#3a7a9a','#4a8a4a','#e07a3a','#7a4a8a'];st.forEach((c,i)=>o.put(`M${226+i*7} ${178+i*2}C${222+i*7} ${204+i} ${232+i*7} ${226} ${224+i*8} ${252-i*3}L${232+i*8} ${251-i*3}C${239+i*7} ${226} ${230+i*7} ${204} ${234+i*7} ${179+i*2}Z`,c,.74,{s:1}));o.tone('M232 236l8 14M250 226l6 18','#6a0e12',.8,4);
  pool(o,200,404,120,46,'#ffd8a0',.7);fig(o,196,424,182,.93,'#4a3226','raise',{bare:1,sash:'#2a1a12',skin:'#4e3020'})},{rays:2.4,lc:[1,.86,.62],s0:[.9,.8,.62],s1:[1,.86,.64],s2:[1,.86,.64]});
add('tamar','GEN.38','About to be burned, Tamar holds up the staff: "Whose are these?" (38:24-26)','fire',[.30,.68],'embers',o=>{
  o.put(ridge(320,16,41).d,'#4a2424',.14);city(o,240,410,352,.3,8,{h:50,towers:4,c:['#4a2a28','#1e1218']});ground(o,374,GR.red,.62,23);crowdOn(o,x=>380,150,404,12,70,.68,DK,5,(i)=>({torch:i%3===0,hood:i%2?DK[2]:0,flip:x=>1}),['stand','reach']);
  for(let i=0;i<14;i++)o.put(`M${56+R1(i)*60} 408L${76+R1(i+14)*70} ${372+R1(i+3)*26}`,['#4a2e1e','#2a1a14'][i%2],.8,{lw:5,s:1});o.flame(100,402,34,120,1);o.flame(70,404,18,70,1);
  fig(o,200,414,170,.93,'#4a4460','raise',{veil:'#7a6a7a',wind:.5});o.put('M238 296L242 160M242 160C240 148 254 146 254 158','#5a3a22',.95,{lw:4,s:1});o.put('M162 224C156 240 170 250 166 262','#c8402e',.95,{lw:2,s:1});o.put('M166 262m-6 0a6 6 0 1 0 12 0a6 6 0 1 0 -12 0','#f0c45a',.95,{l:.3});fig(o,332,414,174,.93,'#3a2428','sad',{flip:1,beard:1,wind:.4,cape:'#5a2c28'})});
add('potiphar','GEN.39','He runs, and leaves his robe in her hand (39:12)','room',[.80,.58],'dust',o=>{
  room(o,[[286,166,78,180]],346,{wall:['#1c1216','#6a4434'],floor:['#7a5240','#1c1014']});pool(o,290,392,150,40,'#ffcf8a',.7);for(const x of[36,118,200])pillar(o,x,356,130,30,.55);pillar(o,392,356,130,30,.55);
  o.put('M-6 402V362H86V402Z',{y:[362,402],c:['#a87848','#2e1a18']},.8,{s:1});o.put('M-6 364C20 352 66 354 88 364V376H-6Z','#8a2e34',.82,{s:1});fig(o,122,412,160,.92,'#c8a878','reach',{hair:'#0c090a',veil:'#0c090a',sash:'#d8a03a'});o.put('M172 296C186 286 214 292 226 304C216 330 204 356 186 372C182 344 176 316 172 296Z',{y:[290,372],c:['#c8b08a','#6a5444']},.93,{s:1});o.tone('M184 298C190 322 190 346 188 364M200 298C204 320 200 340 194 356','#4a3428',.5,1.500);
  fig(o,286,414,168,.94,'#5a3c30','run',{bare:1,sash:'#e8dcc0',wind:0})});
add('prison','GEN.40','Two men wake up afraid. One will live, one will die in three days (40:8-19)','room',[.62,.30],'dust',o=>{
  room(o,[[224,110,50,50]],362,{wall:['#120d10','#46342e'],floor:['#4e3a30','#0f0a0d']});for(let i=0;i<4;i++)o.put(`M${231+i*12} 108V162`,'#0c0809',.4,{lw:3,s:1});for(let r=0;r<12;r++)for(let i=0;i<9;i++)o.tone(`M${(i*50+(r%2)*25)-20} ${130+r*20}h44v17`,'#080506',.34,1.300);pool(o,170,396,140,34,'#ffd8a0',.75);
  // the two dreams, cast on the wall
  o.tone('M58 340C62 300 50 270 70 236M66 290C84 280 92 266 98 246M64 262C48 254 38 240 34 226','#ffcf8a',.5,2.600);for(const[x,y]of[[98,250],[70,240],[34,230]])for(let k=0;k<9;k++)o.tone(`M${x-6+(k%3)*5} ${y+Math.floor(k/3)*5}h.1`,'#e88a5a',.7,5);for(let i=0;i<3;i++)o.tone(`M${330-14} ${262-i*16}h28l-4 12h-20Z`,'#ffcf8a',.42);o.tone('M306 206l8 -5 5 5 6 -6 8 4M344 214l7 -4 4 5 6 -5','#ffcf8a',.6,2);
  fig(o,206,412,172,.93,'#c8b090','stand',{bare:1,sash:'#5a3c28'});fig(o,92,414,158,.92,'#6a4a3a','sit',{beard:1});fig(o,330,416,158,.93,'#4a3a40','sit',{flip:1,beard:1});for(const x of[128,292])for(let i=0;i<6;i++)o.put(`M${x+i*5} ${408+i}m-3 0a3 2 0 1 0 6 0a3 2 0 1 0 -6 0`,'#6a6064',.94,{lw:1.300,s:1})},{rays:2.5,lc:[1,.84,.56]});
add('cows','GEN.41','Seven starving cows rise from the Nile and eat the fat ones (41:2-4)','night',[.70,.52],'stars',o=>{
  o.put('M280 226m-44 0a44 44 0 1 0 88 0a44 44 0 1 0 -88 0','#e8a070',0,{only:1});puff(o,280,226,120,'#e88a5a',.35);pyramid(o,96,336,190,104,.14,['#6a4a4e','#33283a']);pyramid(o,196,336,120,64,.12,['#5a4048','#2c2434']);pyramid(o,14,336,110,58,.13,['#5a4048','#2c2434']);
  water(o,'M-5 334H405V440H-5Z',[334,430],[.2,.7],['#c87858','#3a4a5e','#101c2a']);
  for(const[x,y,h]of[[262,352,30],[318,350,28],[372,354,31]])ox(o,x,y,h,.4,'#7a5040',{flip:1});ox(o,322,404,92,.86,'#8a5a40',{flip:1});ox(o,392,398,84,.84,'#744a36',{flip:1});
  const thin=(x,y,h,z,c)=>{ox(o,x,y,h,z,c,{lean:1});for(let k=0;k<7;k++)o.tone(`M${x-.30*h+k*.085*h} ${y-.82*h}q${.05*h} ${.12*h} ${-.01*h} ${.26*h}`,'#e0b8a0',.6,.018*h)};
  thin(20,392,78,.82,'#2e2a34');thin(96,388,70,.80,'#2a2630');thin(-6,430,112,.93,'#241f28');thin(178,424,128,.94,'#2c2630');
  for(let i=0;i<34;i++){const x=R1(i)<.5?R1(i+7)*60:350+R1(i+7)*56,h=30+R1(i+3)*56;o.put(`M${x} 440Q${x+4} ${440-h*.6} ${x+(R1(i)-.5)*20} ${440-h}`,'#0c1016',.97,{lw:1.800})}},{lc:[1,.58,.40],s1:[.10,.09,.18],s2:[.42,.20,.22],fog:[.36,.18,.22],rays:.6,cloud:.4});
add('bowing','GEN.42','Ten brothers bow to the governor of Egypt, and do not know his face (42:6-8)','room',[.50,.40],'dust',o=>{
  room(o,[[150,130,100,170,0]],352,{wall:['#1c1216','#6a4434'],floor:['#8a5c44','#1a1014']});for(const x of[30,108,292,370])pillar(o,x,362,110,34,.5);for(let i=0;i<4;i++)o.put(`M${130-i*16} ${330+i*10}H${270+i*16}V${342+i*10}H${130-i*16}Z`,{y:[326+i*10,344+i*10],c:['#d8a878','#7a5040']},.56+i*.02);
  o.put('M168 332V262H232V332Z',{y:[262,332],c:['#c89a4a','#5a3420']},.6,{s:1});fig(o,196,334,128,.66,'#e8dcc4','sit',{hair:'#10202e',veil:'#2a4a6a',sash:'#e8b04a'});pool(o,200,390,170,40,'#ffd8a0',.6);
  [[78,394],[146,390],[222,390],[292,394]].forEach(([x,y],i)=>fig(o,x,y,92,.8,DK[i],'bow',{hood:SK[i],flip:x>200}));[[44,414],[128,416],[232,416],[326,414]].forEach(([x,y],i)=>fig(o,x,y,124,.92,SK[(i+1)%5],'bow',{hood:DK[i],flip:x>200,beard:1}));o.put('M356 424C350 396 372 384 392 390C410 396 408 420 404 426Z','#a87c50',.94,{s:1});o.put('M376 390l-6 -9h16l-5 9Z','#a87c50',.94,{s:1})},{rays:2.1,lc:[1,.84,.54]});
add('reveal','GEN.45','"I am Joseph. Doth my father yet live?" (45:1-3)','room',[.52,.44],'dust',o=>{
  room(o,[[118,126,164,190,60]],356,{wall:['#1c1216','#6a4434'],floor:['#8a5c44','#1a1014']});pillar(o,72,366,110,40,.5);pillar(o,328,366,110,40,.5);pool(o,200,396,190,44,'#ffd8a0',.7);
  crowdOn(o,x=>388,6,126,5,96,.74,DK,5,(i)=>({flip:0,beard:1,hood:i%2?SK[i%5]:0}),['reach','sad','raise']);crowdOn(o,x=>388,280,398,5,96,.74,SK,8,(i)=>({flip:1,beard:1,hood:i%2?DK[i%5]:0}),['reach','sad','raise']);
  fig(o,200,408,188,.9,'#f0e4cc','raise',{hair:'#120e10',sash:'#e8b04a',wind:.2});o.put('M170 268C186 282 214 282 230 268L226 260C212 270 188 270 174 260Z','#3a8a9a',.91,{s:1});fig(o,96,418,136,.94,'#3a2a30','bow',{hood:'#5a3a34',beard:1});fig(o,316,420,142,.94,'#2e2c3a','kneel',{flip:1,beard:1,hood:'#3e3a4a'})},{rays:2,lc:[1,.86,.58]});
add('wagons','GEN.46','Seventy people and one old man roll toward Egypt, and the son he thought was dead (46:5, 46:27-30)','dusk',[.66,.61],'dust',o=>{
  pyramid(o,266,338,210,118,.14,['#f0a878','#a8604c']);pyramid(o,366,338,130,72,.12,['#e89c70','#9a5848']);pyramid(o,170,338,100,52,.11,['#e89c70','#9a5848']);o.put(ridge(338,5,9).d,'#b06a50',.2);const g=ground(o,364,GR.sand,.6,23);
  crowdOn(o,g.y,190,400,17,26,.62,SK,5,{flip:0},['walk','carry']);const wag=(x,y,s,z)=>o.at(x,y,s,0,()=>{o.put('M-46 -14V-34H40V-14Z',{y:[-34,-14],c:['#8a5a38','#3e2620']},z,{s:1});o.put('M-44 -34C-40 -72 34 -72 38 -34Z',{y:[-66,-34],c:['#d8b48a','#7a5244']},z,{s:1});for(const w of[-28,24]){o.put(`M${w} -12m-15 0a15 15 0 1 0 30 0a15 15 0 1 0 -30 0`,'#2a1a18',z+.01,{lw:4,s:1});for(let k=0;k<4;k++)o.put(`M${w-13*Math.cos(k*.785)} ${-12-13*Math.sin(k*.785)}L${w+13*Math.cos(k*.785)} ${-12+13*Math.sin(k*.785)}`,'#2a1a18',z+.01,{lw:1.800,s:1})}});
  wag(214,384,.6,.68);ox(o,262,383,26,.68,'#5a3a30',{});wag(318,378,.42,.66);ox(o,352,377,18,.66,'#5a3a30',{});ox(o,298,418,64,.9,'#4a2e28',{});ox(o,276,424,66,.92,'#5e3c30',{});wag(140,424,1.550,.93);fig(o,176,374,112,.95,'#5a4040','sit',{beard:'#e8e0d4',hair:'#d8d0c4',hood:'#7a5a50'});fig(o,28,418,128,.92,'#3e4456','walk',{staff:1,beard:1,wind:.4});rocks(o,'M330 440L370 430 410 424V440Z')});
add('hands','GEN.48','Old Jacob crosses his hands, and blesses the younger over the older (48:14-19)','room',[.80,.40],'dust',o=>{
  room(o,[[290,130,70,120,34]],352,{wall:['#160f12','#543830'],floor:['#5a3e32','#120b0f']});pillar(o,26,362,110,34,.5);pillar(o,250,362,110,26,.48);pool(o,190,392,180,42,'#ffc888',.65);
  o.put('M20 404V352H222V404Z',{y:[352,404],c:['#8a5a34','#2a1814']},.8,{s:1});o.put('M20 356C70 342 170 344 224 356V372H20Z','#d0b48c',.82,{s:1});fig(o,118,368,196,.9,'#a88868','sit',{beard:'#f0e8dc',hair:'#e8e0d4'});o.put('M20 366C80 350 180 356 224 366V398H20Z',{y:[352,398],c:['#7a3034','#30161c']},.92,{s:1});
  fig(o,214,414,112,.93,'#d8c4a0','kneel',{flip:1,sash:'#3a7a8a'});fig(o,262,416,122,.94,'#c8b490','kneel',{flip:1,sash:'#b8452f'});o.put('M130 296C160 300 200 306 246 322','#a88868',.95,{lw:12,s:1});o.put('M124 310C160 318 184 318 206 324','#b89878',.955,{lw:12,s:1});o.put('M246 322h.1M206 326h.1','#8a5e40',.96,{lw:13,s:1});fig(o,340,414,176,.92,'#e8dcc4','reach',{flip:1,hair:'#120e10',sash:'#e8b04a'})},{rays:1.8,lc:[1,.82,.52]});
add('coffin','GEN.50','A coffin in Egypt, waiting to be carried home (50:24-26)','room',[.50,.42],'dust',o=>{
  room(o,[[158,150,84,190,0]],350,{wall:['#120d12','#46322e'],floor:['#5e4438','#0e090d']});pyramid(o,0,0,0,0,.1,['#000','#000']);for(const x of[30,104,296,370])pillar(o,x,362,100,38,.5);pool(o,200,392,150,48,'#ffd49a',.8);
  o.put('M108 396H292L300 412H100Z',{y:[396,412],c:['#8a6248','#2a1a18']},.86);o.put('M116 396V366C116 352 138 344 160 346H262C282 346 288 356 288 368V396Z',{y:[344,396],c:['#e8b85a','#8a5424','#3e2018']},.88,{s:1});for(let i=0;i<8;i++)o.tone(`M${164+i*15} 347V396`,['#3a7a8a','#b8452f'][i%2],.55,3);o.put('M116 366C110 352 128 338 146 344C158 348 158 366 148 374C134 380 120 376 116 366Z','#f0c86a',.89,{s:1});o.tone('M128 352C140 346 152 356 150 372','#2a4a6a',.7,3);
  fig(o,66,414,164,.92,'#2e2430','sad',{beard:'#a8a094',hood:'#3e3040'});fig(o,28,416,150,.93,'#3a2a2c','kneel',{hood:'#4a3634'});fig(o,336,414,168,.92,'#33262e','sad',{flip:1,beard:'#c8c0b4',hood:'#4a3438'});fig(o,376,416,146,.93,'#2a2834','kneel',{flip:1,hood:'#3a3444'});for(const x of[92,308]){o.put(`M${x} 402V368M${x-8} 402H${x+8}`,'#8a6234',.9,{lw:3,s:1});o.flame(x,368,6,20,1)}},{rays:2.2,lc:[1,.82,.50]});

// ---- second pass, from Aaron's notes
const cow=(o,x,y,h,z,c,{flip,thin}={})=>{const L=thin?.05:.105;beast(o,x,y,h,z,c,[['M.36,.62L.34,.30L.36,0M.49,.60L.51,.30L.48,0M-.62,.66L-.68,.34L-.62,0M-.47,.62L-.50,.32L-.46,0',L],[thin?'M-.72,.92C-.66,1.04 -.56,1.0 -.44,.90C-.20,.88 .10,.94 .34,1.04C.48,1.06 .58,.92 .54,.74C.44,.62 .20,.74 -.06,.76C-.30,.76 -.44,.62 -.60,.64C-.74,.68 -.78,.80 -.72,.92Z':'M-.72,.94C-.40,1.03 .30,1.0 .50,1.02C.66,.92 .64,.60 .50,.46C.30,.30 -.30,.28 -.54,.40C-.78,.52 -.80,.82 -.72,.94Z'],['M.38,1.00C.54,1.14 .66,1.24 .80,1.22L1.08,.98C1.12,.89 1.03,.83 .95,.85L.80,.92C.72,.80 .62,.68 .50,.64Z'],['M.76,1.20C.70,1.34 .80,1.42 .90,1.40M.70,1.18C.60,1.30 .64,1.42 .70,1.46',.045],['M.68,1.14L.54,1.10',.06],['M-.72,.90C-.86,.70 -.82,.42 -.84,.22',.035]],flip);const s=flip?-1:1;if(thin)for(let k=0;k<6;k++)o.tone(`M${x+s*(-.30+k*.095)*h} ${y-.88*h}q${s*.05*h} ${.08*h} ${s*.01*h} ${.13*h}`,'#e8c8b0',.6,.018*h);o.tone(`M${x+s*.90*h} ${y-1.06*h}h.1`,thin?'#ffd890':'#120c0a',.9,.045*h)};
const liveOak=(o,x,y,s,z,seed=5)=>{const R=rng(seed),bk='#2a211c',lf=['#3e4e28','#556a30','#2c3a20','#7a8a3c','#485a2a'],leaf=[];
  o.put(`M${x-s*.20} ${y+4}C${x-s*.12} ${y-s*.10} ${x-s*.14} ${y-s*.24} ${x-s*.13} ${y-s*.36}L${x+s*.13} ${y-s*.36}C${x+s*.12} ${y-s*.22} ${x+s*.14} ${y-s*.10} ${x+s*.24} ${y+4}C${x+s*.10} ${y-2} ${x-s*.06} ${y-1} ${x-s*.20} ${y+4}Z`,bk,z);
  for(const[a0,l,sag]of[[-3.05,1.16,.9],[-2.72,1.05,.5],[-2.30,.80,.2],[-1.85,.62,0],[-1.42,.60,0],[-1.0,.72,.1],[-.55,.98,.4],[-.18,1.20,.9],[-2.95,.80,-.3],[-.30,.82,-.3]]){let px=x+Math.cos(a0)*s*.06,py=y-s*.33,a=a0<-1.57?a0+.5*(a0<-2.5):a0-.5*(a0>-.6),w=s*.095;for(let k=0;k<15;k++){const u=k/15,st=s*l/15;a+=((a0-a)*.25)+(R()-.5)*.34;const nx=px+Math.cos(a)*st,ny=py+Math.sin(a)*st+sag*s*.012*(u<.6?1:-1.500);o.put(`M${px} ${py}L${nx} ${ny}`,bk,z,{lw:Math.max(1.400,w)});px=nx;py=ny;w*=.86;if(k===5||k===8||k===11){let bx=px,by=py,b=a+(R()<.5?-1:1)*(.7+R()*.4);for(let q=0;q<5;q++){const cx=bx+Math.cos(b)*s*.05,cy=by+Math.sin(b)*s*.05;o.put(`M${bx} ${by}L${cx} ${cy}`,bk,z,{lw:Math.max(1,w*.6)});bx=cx;by=cy;b+=(R()-.5)*.6;leaf.push([bx,by])}}if(k>4)leaf.push([px,py])}}
  for(const[lx,ly]of leaf)for(let i=0;i<15;i++){const a=R()*6.283,q=Math.sqrt(R())*s*.105,r=s*(.010+R()*.014);o.put(`M${lx+Math.cos(a)*q-r} ${ly-s*.02+Math.sin(a)*q*.72}q${r} ${-r*1.200} ${r*2} 0q${-r} ${r*1.200} ${-r*2} 0`,lf[Math.floor(R()*5)],z-.02+R()*.04)}};
const idolBig=(o,x,y,s,r,z,c=['#f6d06a','#a8702a'])=>o.at(x,y,s,r,()=>{const g={x:[-.26,.26],c};o.put('M-.26 0V-.08H.26V0Z',g,z,{s:1});o.put('M-.19 -.08L-.15 -.46C-.27 -.50 -.27 -.70 -.12 -.72H.12C.27 -.70 .27 -.50 .15 -.46L.19 -.08Z',g,z,{s:1});o.put('M-.13 -.84C-.13 -1.0 .13 -1.0 .13 -.84C.13 -.74 .07 -.69 0 -.69C-.07 -.69 -.13 -.74 -.13 -.84Z',g,z,{s:1});o.put('M-.09 -.95C-.24 -1.0 -.26 -1.14 -.17 -1.22C-.17 -1.10 -.10 -1.04 -.02 -.98ZM.09 -.95C.24 -1.0 .26 -1.14 .17 -1.22C.17 -1.10 .10 -1.04 .02 -.98Z',g,z,{s:1});for(const e of[-.055,.055]){o.tone(`M${e} -.85h.001`,'#1a0e08',1,.06)}o.tone('M-.05 -.76H.05','#1a0e08',.9,.022);o.tone('M-.18 -.58L.08 -.44M.18 -.58L-.08 -.44','#5a3414',.8,.035);o.tone('M-.17 -.30H.17M-.18 -.20H.18','#5a3414',.6,.02)});
const ferns=(o,y,z,seed,cs,h=60,n=46)=>{const R=rng(seed);for(let i=0;i<n;i++){const x=-10+R()*420,yy=y+R()*18,a=-1.570+(R()-.5)*1.500,l=h*(.6+R()*.6);let px=x,py=yy;const p=new Path2D();for(let k=1;k<=12;k++){const u=k/12,qx=x+Math.cos(a)*l*u,qy=yy+Math.sin(a)*l*u+l*.34*u*u;p.moveTo(px,py);p.lineTo(qx,qy);const w=l*.17*Math.sin(Math.PI*Math.min(1,.2+u*.8));for(const s of[-1,1]){const b=Math.atan2(qy-py,qx-px)+s*1.050;p.moveTo(qx,qy);p.lineTo(qx+Math.cos(b)*w,qy+Math.sin(b)*w)}px=qx;py=qy}o.put(p,cs[i%cs.length],z+R()*.03,{lw:1.700})}};

add('fall','GEN.3','Eve hands him the fruit. Adam takes it without a word, and the serpent watches it happen (3:6)','dusk',[.52,.54],'dust',o=>{const R=rng(4);
  o.put(ridge(326,12,5).d,'#5a6a3a',.12);for(let i=0;i<8;i++)tree(o,6+i*56,346,110+(i*37%50),.22,'#33382a',['#6a7a3a','#4a5e32','#8a8a42'],20+i);ground(o,372,['#4a5a30','#26341f','#0d160f'],.55,33);
  tree(o,206,398,300,.62,'#241812',['#33491f','#4c6428','#233618','#6e7f30'],14);for(let i=0;i<30;i++){const a=R()*6.283,q=Math.sqrt(R()),x=206+Math.cos(a)*q*112,y=204+Math.sin(a)*q*52;o.put(`M${x} ${y}m-4.500 0a4.500 4.500 0 1 0 9 0a4.500 4.500 0 1 0 -9 0`,['#d8402a','#e8703a','#b82c22'][i%3],.68,{s:1});o.tone(`M${x-1} ${y-1.500}h.1`,'#ffe6c0',.8,2)}
  const sk='#9a6a48',sk2='#7e5236';
  // the serpent, wound round the trunk, head level with theirs
  const snake=(P,w0,z,tail)=>{const Q=[];for(let i=0;i<P.length-1;i++){const p=P[Math.max(0,i-1)],a=P[i],b=P[i+1],c=P[Math.min(P.length-1,i+2)];for(let t=0;t<1;t+=.04)Q.push([0,1].map(d=>.5*(2*a[d]+(b[d]-p[d])*t+(2*p[d]-5*a[d]+4*b[d]-c[d])*t*t+(3*a[d]-p[d]-3*b[d]+c[d])*t*t*t)))}
    const n=Q.length,W=i=>w0*(tail?Math.min(1,.16+i/n*1.100):1)*(i>n*.93&&!tail&&n>150?.88:1),C=(x,y,r,c,a)=>o.put(`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`,c,z,{s:1,...(a?{a}:{})});
    Q.forEach(([x,y],i)=>C(x,y,W(i)+2,'#081006'));Q.forEach(([x,y],i)=>C(x,y,W(i),'#3c6a2a'));Q.forEach(([x,y],i)=>C(x-W(i)*.12,y-W(i)*.34,W(i)*.52,'#7cb044',.30));let L=0;Q.forEach(([x,y],i)=>{if(i)L+=Math.hypot(x-Q[i-1][0],y-Q[i-1][1]);if(L>w0*1.650){L=0;C(x,y,W(i)*.58,'#16300e');C(x,y,W(i)*.18,'#d8b440')}})};
  snake([[222,412],[214,408],[204,404],[192,396],[190,392]],8,.70,1);snake([[190,376],[198,374],[210,366],[219,356]],9.500,.70);snake([[189,340],[198,338],[210,330],[219,320]],10,.70);
  snake([[190,304],[200,302],[216,296],[230,284],[238,264],[230,246],[210,238],[191,229],[187,213],[199,203],[216,205]],10.500,.71);
  o.put('M210 194C222 188 240 194 252 204C255 208 253 213 248 214C236 219 220 220 210 216C204 210 204 200 210 194Z','#081006',.72,{s:1});o.put('M212 197C222 191 238 196 249 205C251 208 249 211 246 212C235 216 221 217 212 213C207 208 207 202 212 197Z','#5c9038',.725,{s:1});o.put('M214 199C222 195 232 198 240 203','#a8d060',.73,{lw:2,s:1,a:.7});o.put('M233 203h.1','#ffd23a',.735,{lw:7,l:.97});o.put('M233 200v6','#0c0804',.74,{lw:1.800,s:1});o.put('M250 210l9 3m0 0l7 -2m-7 2l5 5','#e83a2a',.73,{lw:1.900,s:1});
  // the two of them, behind the leaves
  fig(o,112,412,184,.9,sk,'reach',{skin:sk,hair:'#1c110c',sash:sk,bare:1});fig(o,292,412,192,.89,sk2,'tend',{flip:1,skin:sk2,sash:sk2,bare:1});
  // her hair: long, over the shoulder
  o.put('M106 238C98 246 98 262 102 280C100 300 104 322 98 344C108 352 126 350 134 340C130 320 134 300 130 284C128 272 122 262 118 254C122 246 118 236 106 238Z','#1c110c',.915,{s:1});for(let i=0;i<4;i++)o.tone(`M${105+i*5} ${262+i*2}C${103+i*6} 290 ${108+i*6} 316 ${104+i*7} 342`,'#5a3a28',.6,1.500);
  o.put('M196 283m-10 0a10 10 0 1 0 20 0a10 10 0 1 0 -20 0','#ee3a28',.94,{s:1});o.tone('M192 278h.1','#ffe6c0',.9,4.500);o.put('M197 273q2 -6 7 -7','#2c3a18',.94,{lw:1.800,s:1});
  const bush=(x0,x1,top,n,sd,cs)=>{const R=rng(sd);for(let i=0;i<n;i++){const u=R(),x=x0+(x1-x0)*u,m=Math.sin(Math.PI*Math.min(1,Math.max(0,u))),y=440-(440-top)*(Math.pow(m,.75)*(.93+.07*Math.sin(x*.21+sd)))*(1-R()*R()*.96),s=8+R()*8,a=R()*6.283,c=Math.cos(a)*s,d=Math.sin(a)*s;o.put(`M${x-c} ${y-d}Q${x-d*.7} ${y+c*.7} ${x+c} ${y+d}Q${x+d*.7} ${y-c*.7} ${x-c} ${y-d}Z`,cs[Math.floor(R()*cs.length)],.945+R()*.02,{s:1});if(i%3===0)o.tone(`M${x-c*.8} ${y-d*.8}L${x+c*.8} ${y+d*.8}`,'#c8d878',.4,1)}};
  const G=['#2c4a22','#3e6428','#56803a','#1e3618','#6e9a42'];bush(-14,122,352,420,12,G);bush(282,420,358,420,19,G);bush(22,190,290,900,31,G);bush(214,376,306,860,47,G);
  // a bough across her
  {const R=rng(8);o.put('M40 318C70 300 104 296 146 306','#3a2618',.95,{lw:4,s:1});for(let i=0;i<70;i++){const u=R(),x=46+u*104,y=314-Math.sin(u*2.600)*14+(R()-.5)*24,s=8+R()*5,a=R()*6.283,c=Math.cos(a)*s,d=Math.sin(a)*s;o.put(`M${x-c} ${y-d}Q${x-d*.7} ${y+c*.7} ${x+c} ${y+d}Q${x+d*.7} ${y-c*.7} ${x-c} ${y-d}Z`,G[i%5],.955,{s:1})}}
  ferns(o,438,.97,7,['#2c4422','#1c3018','#40582a'],56,50);rocks(o,'M-10 440V434L80 430 200 436 410 430V440Z')},{rays:1});

add('fam5','GEN.5',"Two lines from Adam: Cain's (4:17-22) and Seth's, down to Noah (5)",'dusk',[.80,.70],'none',o=>{ground(o,408,GR.night,.6,23);tree(o,330,414,250,.5,'#1a1218',['#4a3a2a','#2e2a2a','#6a4a2c'],14)},{fam:{two:['Adam',['Cain','Enoch','Irad','Mehujael','Methushael','Lamech','Jabal, Jubal,','Tubal-cain'],['Seth','Enosh','Kenan','Mahalalel','Jared','Enoch','Methuselah','Lamech','Noah']],gold:'Noah'}});

add('lot','GEN.13','Lot looks at the green valley and sees everything but the storm over Sodom (13:10-13)','dusk',[.36,.60],'dust',o=>{
  o.put(ridge(292,16,41,{f:x=>bump(60,90,24)(x)}).d,'#b8745a',.1);
  // the valley
  o.put('M-10 316C120 304 280 306 410 312V440H-10Z',{y:[306,430],c:['#8a9a4a','#4e6e34','#24381f']},{y:[306,430],d:[.18,.5]});for(let i=0;i<60;i++){const u=R1(i+80),y=314+u*56;o.tone(`M${R1(i)*400} ${y}q${20+u*30} -2 ${44+u*50} 1`,['#c8c860','#2e4a24','#a8b050'][i%3],.4,2+u*3)}
  water(o,'M186 306C200 314 260 318 246 328C226 342 150 344 172 362C200 380 330 384 410 408V436C330 416 170 402 132 372C108 350 196 338 210 328C216 320 180 314 176 306Z',[306,420],[.2,.55],['#ffe0a8','#7ab0b4','#2a5a68']);
  for(let i=0;i<34;i++){const u=R1(i),x=R1(i+40)*400,y=318+u*62;tree(o,x,y,12+u*34,.22+u*.26,'#2a2a1c',['#4a6a2c','#6a8a3a','#33502a'],60+i%7)}city(o,296,392,330,.27,8,{h:52,towers:4,c:['#6a4a4a','#2c2028'],lit:.8});
  // a storm sitting on the city
  for(let i=0;i<54;i++)puff(o,342+(R1(i)-.5)*190,206+(R1(i+60)-.5)*62,24+R1(i+9)*34,['#2a2430','#3c3038','#1a161f'][i%3],.42);o.put('M352 222L346 236 353 247 341 262 346 274 335 290 339 304 333 318M353 247L364 258 361 268 371 280M341 262L330 270 327 281','#fff4dc',.05,{l:.97,lw:1.500});o.put('M352 222L346 236 353 247 341 262 346 274 335 290 339 304 333 318','#ffffff',.05,{l:.99,lw:2.400});
  const r=ridge(376,12,55,{x0:-10,x1:300,rough:.6,f:x=>bump(90,120,16)(x)});o.put(bank(r,[[316,404],[340,440],[-10,440]]),{y:[350,440],c:['#7a5444','#33242a','#0e0a0e']},.8);
  fig(o,212,r.y(212)+16,196,.94,'#3a3a56','stand',{beard:1,wind:.7,cape:'#6a2e3a'});fig(o,54,r.y(54)+14,120,.9,'#6a4838','walk',{flip:1,staff:1,beard:'#b0a89c',hood:'#8a6a50'});for(let i=0;i<9;i++)ram(o,-2+i*13,r.y(i*13)+20+R1(i)*12,17,.91,['#cbb89e','#a8957c'][i%2],{flip:1});ass(o,110,r.y(110)+16,40,.88,'#4a3c38',{flip:1,load:'#7a5a3c'})});

add('hagar','GEN.16','Pregnant and running, Hagar is found at the spring. Ishmael is not born yet (16:7-11)','dusk',[.66,.34],'dust',o=>{
  o.put(ridge(316,34,17,{f:x=>bump(60,80,60)(x)+bump(380,70,50)(x),rough:.6}).d,'#a8685a',.14);o.put(ridge(342,12,12).d,'#7a4c44',.3);ground(o,368,GR.sand,.6,23);
  water(o,'M212 402C236 390 318 388 350 402C368 412 330 424 280 424C226 424 190 414 212 402Z',[390,424],[.7,.8],['#ffe0b0','#5a94a4','#1a4454']);for(const[x,y,s]of[[204,404,12],[360,404,14],[330,392,9],[230,392,8],[262,388,7]])o.put(`M${x-s} ${y+4}L${x-s*.6} ${y-s*.7} ${x+s*.3} ${y-s} ${x+s} ${y}l-2 6Z`,'#4a3634',.82);
  palm(o,384,404,130,-22,.86,'#1a1a1c',12);palm(o,394,408,80,8,.88,'#1a1a1c',5);
  const x=128,y=414,h=192;fig(o,x,y,h,.93,'#8a3a34','sad',{veil:'#d09a4a',wind:.9,sash:'#e0b870'});o.put(`M${x+.03*h} ${y-.66*h}C${x+.17*h} ${y-.66*h} ${x+.20*h} ${y-.48*h} ${x+.10*h} ${y-.40*h}L${x} ${y-.42*h}Z`,'#8a3a34',.935,{s:1});o.put(`M${x+.12*h} ${y-.58*h}L${x+.15*h} ${y-.50*h}`,'#7a5238',.94,{lw:.05*h,s:1});o.put(`M${x+.03*h} ${y-.72*h}L${x+.12*h} ${y-.58*h}`,'#8a3a34',.94,{lw:.065*h,s:1});thorns(o,424,.97,9)},{rays:1.7,disc:0,lc:[1,.88,.62]});

add('name','GEN.17','God Almighty appears, and Abram goes face down in the dirt (17:1-3)','night',[.70,.50],'dust',o=>{
  o.put(ridge(326,24,31,{rough:.6}).d,'#2c3a54',.14);const g=ground(o,372,['#6a5a50','#2c2830','#0c0c14'],.6,23);
  // a column of light standing on the ground in front of him
  for(let i=0;i<30;i++)puff(o,280+(R1(i)-.5)*200,150+R1(i+30)*60,26+R1(i+9)*30,['#8a94b0','#c8c0b0','#5a6480'][i%3],.20);
  for(let i=0;i<9;i++){const w=52-i*5;puff(o,280,395-i*26,w*1.500,'#fff4d4',.34)}o.put('M279 -4C274 140 268 290 244 394H316C292 290 286 140 281 -4Z','#fffdf4',.52,{l:1});
  pool(o,240,404,190,34,'#fff0cc',.9);for(let i=0;i<16;i++)o.tone(`M280 392L${-40+i*32} 440`,'#fff0cc',.16,5);
  fig(o,118,414,214,.93,'#7a4a3c','worship',{beard:'#d8d0c4',hair:'#c8c0b4'});o.put('M36 420L150 427','#2e1e16',.94,{lw:4,s:1});rocks(o,'M330 440L370 420 410 414V440Z')},{lc:[1,.94,.78],rays:1.7,dark:.1});

add('visitors','GEN.18','Three strangers under the oak, and Abraham on his face in front of them (18:1-2)','day',[.66,.62],'dust',o=>{
  o.put(ridge(330,12,31).d,'#c89a74',.12);const g=ground(o,376,['#a88a58','#5e5034','#1c1a16'],.5,23);grass(o,g.y,-5,405,170,['#8a8a4a','#6a6a38','#a89a58'],.52,.8);tent(o,352,382,1.100,.5,{lit:0});
  liveOak(o,176,404,196,.72,5);const c=['#e0d0b0','#d0bc98','#d8c6a2'];[[268,168],[312,184],[358,170]].forEach(([x,h],i)=>fig(o,x,414,h,.88+i*.01,c[i],'stand',{flip:1,hood:c[(i+1)%3],staff:i===1,sash:'#8a5a34'}));
  pool(o,110,412,120,26,'#ffe6b0',.5);fig(o,96,418,196,.94,'#7a2e2a','worship',{beard:'#e0d8cc',hair:'#d0c8bc'})},{rays:.9,cloud:.35});

add('abimelech','GEN.20','"She is my sister." Abraham looks away while the king\'s men take his wife (20:2)','dusk',[.70,.58],'dust',o=>{
  o.put(ridge(322,14,41).d,'#c07c64',.1);
  // the palace of Gerar, gate open
  o.put('M214 372V214H410V372Z',{y:[214,372],c:['#9a6a54','#4a3034']},.4);for(let i=0;i<13;i++)o.put(`M${214+i*16} 214v-9h9v9Z`,'#9a6a54',.4);for(const x of[206,344])o.put(`M${x} 374V184h44V374Z`,{y:[184,374],c:['#b07c60','#543638']},.46);for(const x of[206,344])for(let k=0;k<3;k++)o.put(`M${x+k*17} 184v-9h9v9Z`,'#b07c60',.46);for(let i=0;i<60;i++)o.tone(`M${210+R1(i)*190} ${190+R1(i+60)*176}h${8+R1(i)*8}`,'#2a1a1c',.35,1.300);o.put('M262 372V282C264 250 330 250 332 282V372Z','#ffb860',.47,{l:.97});pool(o,280,396,120,30,'#ffc880',.6);
  const g=ground(o,378,GR.sand,.6,23);pool(o,280,396,130,26,'#ffc880',.6);
  const guard=(x,h,f)=>{fig(o,x,410,h,.86,'#3a2430','walk',{hair:'#8a5a34',beard:1,sash:'#c89a4a',flip:f});o.put(`M${x+(f?-.16:.27)*h} 412V${410-h*1.300}l-4 -4 4 -16 4 16-4 4`,'#c8b08a',.87,{lw:2.200,s:1})};guard(318,158,0);
  fig(o,262,412,156,.9,'#3a6a8a','walk',{veil:'#c8a058',hair:'#4a4038',wind:.4});o.put('M250 288C232 284 214 280 196 284','#3a6a8a',.905,{lw:10,s:1});o.put('M196 284h.1','#8a5e44',.906,{lw:9,s:1});guard(214,150,0);
  fig(o,84,416,206,.94,'#5a3830','sad',{flip:1,beard:'#d8d0c4',hair:'#c8c0b4',hood:0,wind:.3,cape:'#7a4a38',staff:1});rocks(o,'M-10 440V426L50 422 120 440Z')});

add('isaac','GEN.21','Sarah is ninety, Abraham is a hundred, and the baby is real (21:2-6)','night',[.50,.62],'stars',o=>{
  ground(o,372,['#4a4248','#282630','#0c0c14'],.5,23);
  o.at(200,404,3.500,0,()=>{o.put('M-66 0C-50 -14 -30 -46 -2 -54C28 -46 50 -14 66 0Z',{x:[-66,66],c:['#6a4634','#9a6a4a','#4a3028']},.56,{s:1});for(let i=0;i<9;i++)o.tone(`M-2 -54L${-58+i*14.500} 0`,'#2a1a18',.4,.8);o.put('M-38 0C-34 -18 -18 -38 -2 -42C16 -38 32 -18 36 0Z',{y:[-42,0],c:['#ffd890','#e89a50']},.57,{l:.96})});
  pool(o,200,410,180,26,'#ffc880',.8);o.put('M118 414C124 396 282 396 290 414Z','#7a3034',.8,{s:1});
  fig(o,250,412,198,.952,'#5a4030','tend',{flip:1,beard:'#f0e8dc',hair:'#e8e0d4',sash:'#c89a5a'});fig(o,160,410,214,.93,'#8a3a44','cradle',{veil:'#d8b070',hair:'#d8d0c4'});
  o.put('M168 336C164 322 178 314 194 320C212 326 214 342 200 348C186 352 172 348 168 336Z','#f4e8d0',.95,{s:1});o.put('M201 325m-11 0a11 11 0 1 0 22 0a11 11 0 1 0 -22 0','#a06a46',.957,{s:1});o.put('M190 322C190 310 212 310 212 322C206 316 196 316 190 322Z','#2a1a12',.958,{s:1});o.tone('M197 327h.1M205 327h.1','#1a0e08',1,2.200);o.tone('M198 331q3 2.500 6 0','#5a2a1a',.9,1.300);o.tone('M172 342C182 330 190 330 204 342','#a8906a',.6,1.600);o.put('M158 348C172 356 184 356 194 350','#8a3a44',.956,{lw:14,s:1});o.put('M194 350h.1','#8a5e44',.965,{lw:10,s:1});
  rocks(o,'M-10 440V430L60 424 110 440ZM300 440L350 424 410 428V440Z')},{lc:[1,.70,.38],rays:.5});

add('moriah','GEN.22','His son is old enough to know. The knife is up, and the ram is already caught (22:9-13)','storm',[.30,.30],'dust',o=>{
  o.put(ridge(334,26,31,{rough:.6}).d,'#6a6462',.14);const r=ridge(378,8,55,{f:x=>bump(150,130,14)(x)});o.put(r.d,{y:[340,430],c:GR.stone},.6);for(let i=0;i<40;i++)o.tone(`M${R1(i)*400} ${376+R1(i+70)*50}l12 6`,'#0c080c',.4,1.400);
  altar(o,150,412,118,56,.86,{wood:1});
  // Isaac, nearly grown, bound and kneeling on the wood
  fig(o,146,350,158,.9,'#d8c4a0','kneel',{hair:'#1a1210',sash:'#6a4a30'});for(const k of[0,8,16])o.put(`M${128+k*.5} ${300-k}C${142} ${306-k} ${158} ${304-k} ${166} ${296-k}`,'#5a3c22',.91,{lw:3,s:1});o.put('M164 278l14 -8M166 283l13 -7','#5a3c22',.92,{lw:3,s:1});
  fig(o,246,414,206,.94,'#3a2a2c','strike',{beard:'#e0d8cc',hair:'#d0c8bc',flip:1,wind:1,cape:'#6a2e2a'});
  // the knife
  o.at(273,184,1,-.35,()=>{o.put('M-3 12V-3H3V12Z','#4a2c18',.95,{s:1});o.put('M-9 -3H9V-7H-9Z','#c89a4a',.95,{s:1});o.put('M-5 -7L-5.500 -44C-4 -54 2 -60 7 -64C8 -50 7 -26 5 -7Z',{x:[-6,7],c:['#ffffff','#a8b0b4']},.95,{s:1});o.put('M-1 -10L0 -48','#6a7478',.955,{lw:1.200,s:1})});
  // the ram, caught by the horns
  const bush=(n,sd,z)=>{const R=rng(sd);for(let i=0;i<n;i++){let x=270+R()*130,y=430,a=-1.570+(R()-.5)*1.100,d=`M${x} ${y}`;for(let k=0;k<9;k++){x+=Math.cos(a)*14;y+=Math.sin(a)*14;a+=(R()-.5)*.9;d+=`L${x.toFixed(1)} ${y.toFixed(1)}l${(R()-.5)*14} ${-5-R()*6}M${x.toFixed(1)} ${y.toFixed(1)}`}o.put(d,'#1a1310',z,{lw:2.200})}};bush(24,5,.93);
  const X=346,Y=420,h=104;ram(o,X,Y,h,.95,'#f0e4cc',{flip:1});for(let k=0;k<2;k++)o.put(`M${X-.52*h} ${Y-.98*h}C${X-.30*h} ${Y-1.32*h} ${X-.02*h} ${Y-1.10*h} ${X-.14*h} ${Y-.86*h}C${X-.22*h} ${Y-.70*h} ${X-.44*h} ${Y-.74*h} ${X-.42*h} ${Y-.90*h}`,['#5a3c22','#dcb87c'][k],.96+k*.004,{lw:[17,11][k],s:1});for(let i=0;i<10;i++)o.tone(`M${X-.46*h+i*6.500} ${Y-1.16*h+Math.abs(i-4)*3}l3 10`,'#5a3c20',.7,1.500);o.tone(`M${X-.70*h} ${Y-.84*h}h.1`,'#120c08',1,4.500);bush(5,11,.97);
  rocks(o,'M-10 440V414L40 406 86 440Z')},{lc:[1,.92,.70],rays:1.7});

add('bethel','GEN.35','Jacob buries the family\'s idols and earrings under the oak (35:2-4)','storm',[.50,.40],'dust',o=>{
  o.put(ridge(326,24,31,{rough:.6}).d,'#6a6462',.14);ground(o,370,GR.stone,.5,23);liveOak(o,330,396,150,.6,9);
  o.put('M70 398C100 376 300 376 334 398C350 420 330 440 200 440C70 440 54 420 70 398Z','#0a070a',.84);for(let i=0;i<22;i++)o.put(`M${76+i*12} ${394-Math.sin(i/21*3.140)*14}l-8 -${5+R1(i)*8} 12 -${3+R1(i+9)*5} 10 8 -4 7Z`,['#5a4640','#3e3030'][i%2],.86);pool(o,204,414,130,26,'#ffcf6a',.7);
  idolBig(o,124,432,62,-.75,.88);idolBig(o,176,434,70,.35,.9);idolBig(o,238,436,58,-1.300,.89,['#e0e4e0','#6a7478']);idolBig(o,280,432,64,.9,.9);for(let i=0;i<26;i++){const x=100+R1(i)*210,y=412+R1(i+26)*22;o.put(`M${x} ${y}m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0`,'#ffd86a',.93,{lw:1.700,s:1})}
  fig(o,60,416,196,.95,'#4a3430','raise',{beard:'#a8a094',hair:'#8a8278',wind:.8,cape:'#7a3a30'});idolBig(o,60,246,112,.10,.945);fig(o,352,414,166,.94,'#5a3a5a','reach',{flip:1,veil:'#b8583a',wind:.6});idolBig(o,276,312,56,-.2,.95);rocks(o,'M-10 440V434L60 430 140 438 410 434V440Z')},{lc:[1,.86,.58],rays:1.2});

add('tamar','GEN.38','Dragged out to burn, Tamar holds up his staff and seal: "Whose are these?" (38:24-25)','fire',[.50,.62],'embers',o=>{
  o.put(ridge(318,18,41).d,'#5a2420',.14);city(o,-8,408,350,.3,8,{h:64,towers:6,c:['#4a2422','#1c1016'],lit:.7});smoke(o,200,330,210,90,['#6a2c1e','#30181a'],.34,6,.2);ground(o,372,GR.red,.5,23);
  crowdOn(o,x=>376,-6,120,8,86,.66,DK,5,(i)=>({torch:i%2,beard:1,flip:0}),['reach','raise']);crowdOn(o,x=>376,290,408,7,86,.66,DK,8,(i)=>({torch:i%2===0,beard:1,flip:1}),['reach','raise']);
  o.flame(110,404,30,170,1);o.flame(292,404,30,150,1);o.flame(72,410,22,110,1);o.flame(330,410,22,100,1);o.flame(200,392,60,90,.6);
  const x=196,y=420,h=226;fig(o,x,y,h,.94,'#6a1f34','raise',{veil:'#1a100e',hair:'#1a100e',wind:1.300,cape:'#8a2a3a',sash:'#e0b050'});o.put(`M${x+.03*h} ${y-.62*h}C${x+.13*h} ${y-.61*h} ${x+.15*h} ${y-.48*h} ${x+.07*h} ${y-.42*h}Z`,'#6a1f34',.945,{s:1});
  o.put('M246 286L254 118M254 118C252 100 274 98 272 118','#3a2010',.96,{lw:7,s:1});o.put('M246 286L254 118M254 118C252 100 274 98 272 118','#a8703a',.962,{lw:4,s:1});
  o.put('M144 168C136 188 154 200 144 224','#e8b84a',.96,{lw:3,s:1});o.put('M144 230m-11 0a11 11 0 1 0 22 0a11 11 0 1 0 -22 0','#ffd060',.965,{l:.96});o.put('M144 230m-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0','#7a4a1a',.967,{s:1});
  fig(o,344,420,190,.95,'#241820','grip',{flip:0,beard:1,wind:.7,cape:'#4a2024'});o.flame(26,428,26,70,1);o.flame(392,430,24,60,1);rocks(o,'M-10 440V436L200 432 410 436V440Z')});

add('potiphar','GEN.39',"Potiphar's wife has him by the robe, and Joseph tears loose and runs (39:12)",'room',[.86,.50],'dust',o=>{
  room(o,[[318,170,60,176]],346,{wall:['#12090f','#4a2430'],floor:['#5a2e30','#12080c']});pool(o,320,392,130,40,'#a8c0f0',.5);
  // the bed and its red hangings
  o.put('M-6 404V356H196V404Z',{y:[356,404],c:['#8a5a34','#24120f']},.8,{s:1});o.put('M-6 360C50 344 140 346 198 360V380H-6Z','#d8b890',.82,{s:1});for(let i=0;i<6;i++)o.tone(`M${10+i*32} 352q14 12 6 28`,'#8a6a50',.5,2);for(const[x,s]of[[8,1],[186,-1]])o.put(`M${x} 402V168`,'#6a4424',.83,{lw:7,s:1});
  o.put('M-6 164H204V182C180 200 150 176 120 192C90 206 60 178 34 194C16 204 4 196 -6 200Z',{y:[164,204],c:['#a82834','#4a1018']},.84,{s:1});o.put('M-6 180C24 220 30 300 10 402H-6Z',{x:[-6,30],c:['#5a141e','#b83040']},.84,{s:1});o.put('M204 180C184 200 178 240 184 268C190 300 186 330 176 356L204 360Z',{x:[176,204],c:['#b83040','#4a1018']},.84,{s:1});
  for(const[x,y]of[[226,300],[290,296]]){o.put(`M${x} 346V${y}M${x-9} 348H${x+9}`,'#8a6234',.6,{lw:3,s:1});o.put(`M${x-9} ${y}h18l-4 7h-10Z`,'#c89a4a',.61,{s:1});o.flame(x,y,6,24,1)}pool(o,240,350,120,60,'#ffb060',.45);
  fig(o,112,392,204,.93,'#a82034','grip',{veil:'#0e0809',hair:'#0e0809',skin:'#a87450',wind:.5,sash:'#f0c45a'});
  o.put('M184 238C214 224 250 236 286 262C276 288 262 306 250 322C236 296 212 270 182 268Z',{x:[182,290],c:['#d8c4a0','#8a6a4c']},.95,{s:1});for(let i=0;i<4;i++)o.tone(`M186 ${244+i*6}C216 ${238+i*9} 248 ${252+i*10} ${276-i*7} ${272+i*13}`,'#4a3428',.5,1.500);
  fig(o,290,418,196,.955,'#7a5238','run',{bare:1,skin:'#7a5238',sash:'#e8dcc0'});o.put('M270 330C284 340 312 340 326 326L330 346C314 366 284 366 262 352Z','#e8dcc0',.957,{s:1})},{lc:[1,.70,.44],s0:[.35,.48,.75],s1:[.42,.55,.82],s2:[.5,.62,.9],rays:.9,fog:[.30,.12,.16]});

add('cows','GEN.41',"Pharaoh's dream: seven starved cows come up from the Nile after seven fat ones (41:1-4)",'dusk',[.80,.56],'dust',o=>{
  pyramid(o,300,326,150,84,.13,['#e0a078','#8a5048']);pyramid(o,384,326,90,50,.12,['#d8946c','#80483f']);pyramid(o,216,326,84,46,.11,['#d8946c','#80483f']);o.put(ridge(330,4,9).d,'#7a7a48',.2);
  o.put('M-10 340H410V384C300 376 200 382 -10 392Z',{y:[336,392],c:['#8a8a4a','#4e5a30']},.36);for(let i=0;i<90;i++)o.put(`M${R1(i)*410} ${350+R1(i+90)*30}q${R1(i)*4-2} -5 ${R1(i)*8-4} -9`,['#a8a858','#5e6a34'][i%2],.38,{lw:1.200});
  for(let i=0;i<7;i++)cow(o,134+i*42,374+(i%2)*3,32,.5+i*.003,['#8a4a2c','#a8663a','#6e3a26','#9a5a34'][i%4],{});
  water(o,'M-10 390C120 380 280 380 410 386V440H-10Z',[384,440],[.55,.95],['#f0b880','#4a7a80','#123038']);
  for(let i=0;i<7;i++)cow(o,120+i*46,422+(i%2)*6,43,.86+i*.004,['#4a4244','#5a4e4a','#3c3438'][i%3],{thin:1});for(let i=0;i<7;i++)o.tone(`M${94+i*46} ${424+(i%2)*6}h44`,'#e8f0ec',.5,1.600);
  fig(o,44,420,206,.95,'#e8dcc0','stand',{bare:1,hood:'#e0b040',sash:'#3a6aa0',skin:'#8a5a3c'});for(let i=0;i<5;i++)o.tone(`M${27+i*.6} ${232+i*7}l16 4`,'#2a4a80',.8,2.500);o.put('M56 214l5 -9','#ffd86a',.955,{lw:4,s:1});o.put('M31 264C38 276 58 276 66 264L62 256C54 264 42 264 35 256Z','#3a8aa0',.955,{s:1});
  for(let i=0;i<16;i++){const x=R1(i)*16-6,h=60+R1(i+3)*70;o.put(`M${x} 440Q${x+4} ${440-h*.6} ${x+8} ${440-h}`,'#26321e',.97,{lw:2.200});o.put(`M${x+8} ${440-h}l1 -13`,'#5a3a22',.97,{lw:4.500})}});

add('reveal','GEN.45','Joseph falls on Benjamin\'s neck and weeps so loudly that all Egypt hears (45:2, 45:14)','room',[.50,.36],'dust',o=>{
  room(o,[[150,120,100,110,48]],352,{wall:['#160e12','#543830'],floor:['#7a5040','#160d10']});for(const x of[40,110,290,360])pillar(o,x,362,110,34,.5);pool(o,200,400,120,40,'#ffe0b0',.9);
  crowdOn(o,x=>384,-4,104,4,104,.7,DK,5,(i)=>({flip:0,beard:1,hood:i%2?SK[i%5]:0}),['sad']);crowdOn(o,x=>384,300,408,4,104,.7,SK,8,(i)=>({flip:1,beard:1,hood:i%2?DK[i%5]:0}),['sad']);fig(o,70,412,150,.86,'#3a2a30','kneel',{beard:1,hood:'#5a3a34'});fig(o,340,414,160,.86,'#2e2c3a','worship',{flip:1,beard:1});
  fig(o,232,416,184,.93,'#6a4a34','weep',{flip:1,hair:'#2a1a12'});fig(o,172,418,212,.945,'#f0e4cc','weep',{hair:'#120e10',sash:'#e8b04a'});
  // tears
  for(const[x,y]of[[206,258],[209,266],[207,275]])o.put(`M${x} ${y}q3 5 0 7q-3 -2 0 -7Z`,'#dff2ff',.97,{l:.96});o.put('M236 422C250 414 270 418 278 424Z','#e0b040',.94,{s:1})},{rays:1.900,lc:[1,.84,.56]});

add('hands','GEN.48','Old Jacob crosses his arms and gives the younger boy the better blessing (48:14-19)','room',[.82,.40],'dust',o=>{
  room(o,[[296,130,70,120,34]],352,{wall:['#160f12','#543830'],floor:['#5a3e32','#120b0f']});pillar(o,26,362,110,34,.5);pillar(o,256,362,110,26,.48);pool(o,190,398,190,42,'#ffc888',.8);
  o.put('M-6 410V356H150V410Z',{y:[356,410],c:['#8a5a34','#2a1814']},.8,{s:1});o.put('M-6 360C40 346 110 348 152 360V378H-6Z','#d0b48c',.82,{s:1});fig(o,102,384,226,.9,'#7a5a48','sit',{beard:'#f4ece0',hair:'#ece4d8',sash:'#b08a5a'});
  fig(o,166,414,122,.93,'#d8c4a0','stand',{flip:1,sash:'#3a7a8a'});fig(o,196,416,134,.925,'#c0aa86','stand',{flip:1,sash:'#b8452f'});
  // the crossed arms: the far one to the near boy, the near one across it
  const arm=(a,b,c,z)=>{o.put(`M${a}L${b}L${c}`,'#2a1a16',z,{lw:18,s:1});o.put(`M${a}L${b}L${c}`,'#7a5a48',z+.002,{lw:14,s:1});o.put(`M${c}h.1`,'#9a6e50',z+.004,{lw:14,s:1})};arm('112 288','134 308','164 298',.95);arm('106 288','150 294','194 286',.96);
  fig(o,344,416,196,.94,'#e8dcc4','reach',{flip:1,hair:'#120e10',sash:'#e8b04a'})},{rays:1.8,lc:[1,.82,.52]});

add('coffin','GEN.50','Joseph lies in a coffin in Egypt, waiting for God to take them home (50:24-26)','room',[.50,.34],'dust',o=>{
  room(o,[[132,118,136,250,66]],356,{wall:['#120d12','#46322e'],floor:['#6a4c3a','#0e090d']});for(const x of[34,366])pillar(o,x,364,100,40,.5);pool(o,200,404,170,44,'#ffd49a',.9);
  o.put('M118 418H282L270 398H130Z',{y:[398,418],c:['#a87850','#2e1c1a']},.84);
  o.at(200,402,262,0,()=>{const S='M-.15 0L-.18 -.10C-.19 -.35 -.27 -.52 -.27 -.64C-.27 -.74 -.21 -.78 -.16 -.79C-.20 -.86 -.18 -1 0 -1C.18 -1 .20 -.86 .16 -.79C.21 -.78 .27 -.74 .27 -.64C.27 -.52 .19 -.35 .18 -.10L.15 0Z';o.put(S,{x:[-.27,.27],c:['#8a5a20','#f0c25a','#9a6624']},.9,{s:1});
    // headdress, face, collar, crossed arms, bands
    o.put('M-.17 -.72C-.21 -.86 -.18 -.985 0 -.985C.18 -.985 .21 -.86 .17 -.72L.10 -.70C.13 -.80 .11 -.93 0 -.93C-.11 -.93 -.13 -.80 -.10 -.70Z','#244a80',.905,{s:1});for(let i=0;i<5;i++)for(const s of[-1,1])o.tone(`M${s*.115} ${-.90+i*.042}L${s*.175} ${-.88+i*.042}`,'#f0c860',.9,.013);
    o.put('M-.075 -.86C-.08 -.94 .08 -.94 .075 -.86C.075 -.79 .04 -.755 0 -.755C-.04 -.755 -.075 -.79 -.075 -.86Z','#c88a4a',.91,{s:1});for(const s of[-1,1]){o.tone(`M${s*.018} -.862L${s*.054} -.864`,'#120c0a',1,.014);o.tone(`M${s*.016} -.888L${s*.056} -.890`,'#120c0a',.9,.008)}o.tone('M-.022 -.795H.022','#5a2a1a',.9,.010);o.tone('M0 -.85V-.82','#8a5a2c',.8,.010);o.put('M-.014 -.755H.014L.010 -.69H-.010Z','#244a80',.915,{s:1});
    for(let i=0;i<4;i++)o.tone(`M${-.17-i*.012} ${-.70+i*.018}Q0 ${-.60+i*.030} ${.17+i*.012} ${-.70+i*.018}`,['#b8452f','#3a8a9a','#f4dc9a','#244a80'][i],.95,.018);o.put('M-.20 -.56L.09 -.47M.20 -.56L-.09 -.47','#c88a4a',.92,{lw:.05,s:1});o.tone('M.09 -.50V-.62M-.09 -.50V-.62','#244a80',.9,.018);
    for(const y of[-.38,-.27,-.16])o.tone(`M-.22 ${y}H.22`,'#b8452f',.85,.022);for(const y of[-.36,-.25,-.14])o.tone(`M-.22 ${y}H.22`,'#3a8a9a',.85,.012);o.tone('M0 -.42V-.02','#f8e2a0',.9,.05);for(let i=0;i<9;i++)o.tone(`M-.010 ${-.40+i*.042}h.02`,'#5a2a1a',.9,.012);o.tone(S,'#3a2010',.7,.012)});
  fig(o,76,418,176,.94,'#2e2430','sad',{beard:'#d8d0c4',hair:'#c8c0b4',hood:'#4a3a4a'});fig(o,330,418,180,.94,'#33262e','sad',{flip:1,beard:'#e0d8cc',hood:'#5a4048'});fig(o,28,420,150,.95,'#4a3230','kneel',{hood:'#5a3e38'});fig(o,378,420,150,.95,'#2a2834','kneel',{flip:1,hood:'#3a3444'});for(const x of[118,282]){o.put(`M${x} 412V372M${x-8} 412H${x+8}`,'#a87838',.93,{lw:3,s:1});o.flame(x,372,7,26,1)}},{rays:1.900,lc:[1,.82,.50]});

// ---- third pass: the three we talked over, and Hagar's boy
const crow=(o,x,y,h,z,f,up=1)=>beast(o,x,y,h,z,'#0b080c',[['M-1.0,-.10C-.5,-.28 .2,-.26 .55,-.05L.86,-.02L.60,.10C.46,.26 .30,.24 .16,.16C-.2,.18 -.7,.08 -1.0,-.10Z'],[up?'M-.25,.05C-.45,.55 -.85,.95 -1.45,1.05L-1.20,.86L-1.38,.80L-1.02,.66L-1.14,.56L-.70,.36C-.5,.2 -.1,.1 .25,.10Z':'M-.25,.05C-.7,.25 -1.2,.05 -1.5,-.35L-1.2,-.22L-1.22,-.40L-.9,-.22L-.8,-.36L.2,.0Z'],[up?'M.0,.10C.10,.60 .30,1.0 .75,1.30L.62,1.02L.80,1.02L.55,.76L.68,.70L.34,.10Z':'M.0,.08C.3,.5 .8,.6 1.15,.45L.9,.38L.98,.26L.3,.05Z']],f);

add('wells','GEN.26','They brawl over the water. Isaac shoulders his spade and goes to dig another well (26:19-22)','dusk',[.27,.60],'dust',o=>{
  o.put(ridge(314,30,17,{f:x=>bump(30,90,44)(x)+bump(380,90,40)(x),rough:.6}).d,'#a8685a',.12);const g=ground(o,364,GR.sand,.58,23);
  // the well, water leaping out of it with the light behind
  altar(o,110,398,92,24,.70);for(let i=0;i<46;i++){const a=(R1(i)-.5)*1.500,v=.55+R1(i+50)*.45,vx=Math.sin(a)*120*v,vy=-Math.cos(a)*300*v,T=.75+R1(i+90)*.35;let d='';for(let k=0;k<=12;k++){const t=k/12*T;d+=`${k?'L':'M'}${(110+vx*t).toFixed(1)} ${(380+vy*t+230*t*t).toFixed(1)}`}o.put(d,['#eafaff','#bfe6f0','#8cc8d8'][i%3],.68,{lw:1.200+R1(i+9)*3,s:1,a:.8})}o.put('M100 382C102 340 100 310 106 276C110 266 116 266 118 276C122 312 118 344 122 382Z',{y:[270,382],c:['#f4fdff','#9ad4e2']},.685,{s:1});for(let i=0;i<110;i++){const a=R1(i)*3.140,q=16+R1(i+60)*76;o.put(`M${114+Math.cos(a)*q} ${262+R1(i+20)*96-Math.sin(a)*q*.35}m-1.500 0a1.500 1.500 0 1 0 3 0a1.500 1.500 0 1 0 -3 0`,'#f4fbf8',.70,{a:.8,w:.6})}pool(o,110,402,90,14,'#c8ecec',.6);
  smoke(o,110,398,60,150,['#e0a880','#b07858'],.16,8,.1);
  // the brawl
  const st=(x0,y0,x1,y1,z)=>o.put(`M${x0} ${y0}L${x1} ${y1}`,'#2a1a12',z,{lw:3.500,s:1});
  fig(o,28,392,96,.72,SK[1],'raise',{beard:1,wind:.4});st(4,284,64,276,.73);fig(o,186,394,98,.72,DK[2],'strike',{flip:1,beard:1,staff:0,wind:.5});st(200,300,160,268,.73);
  fig(o,66,410,124,.80,'#8a5a3c','fight',{beard:1,bare:1,sash:'#d8b080'});fig(o,122,411,122,.79,'#3a3a5a','fight',{flip:1,beard:1,wind:.5});
  fig(o,170,416,120,.84,'#7a3a30','lie',{beard:1});fig(o,8,418,128,.84,'#4a3a48','fight',{beard:1,hood:'#7a4a3a'});st(20,298,72,334,.845);
  // Isaac, leaving
  const x=300,y=418,h=226;fig(o,x,y,h,.95,'#3a5a6a','walk',{beard:1,wind:.5,cape:'#8a3f2e',sash:'#d8b070'});
  o.put('M250 214L372 262','#2a1a10',.96,{lw:7,s:1});o.put('M250 214L372 262','#9a6a3a',.962,{lw:4.500,s:1});o.put('M252 206C236 194 218 192 206 198C210 214 224 228 244 226Z',{x:[206,252],c:['#e8c890','#7a5630']},.965,{s:1});o.put('M352 254h.1','#8a5a3c',.967,{lw:12,s:1});o.put(`M${x+.07*h} ${y-.79*h}L${x+.19*h} ${y-.66*h}L352 254`,'#3a5a6a',.966,{lw:13,s:1});o.put('M352 254h.1','#8a5a3c',.968,{lw:11,s:1});
  fig(o,382,412,150,.90,'#5a4636','walk',{beard:1,hood:'#8a6a4a'});rocks(o,'M-10 440V430L60 428 160 434 260 430 410 432V440Z')},{rays:1.4});

add('rachel','GEN.29','"In the morning, behold, it was Leah." Seven years of work, and the wrong bride (29:20-25)','room',[.80,.50],'dust',o=>{
  // dawn outside, and Rachel in it
  o.put(ridge(330,12,31).d,'#c88a78',.10);o.put('M-10 346H410V440H-10Z',{y:[346,430],c:['#c8986a','#5a3a30']},.24);tent(o,356,350,.7,.26,{lit:0,c:['#a86a50','#6a4038','#38242a']});for(let i=0;i<6;i++)ram(o,286+i*15,352+R1(i)*5,11,.25,'#e8d8c0',{flip:i%2});fig(o,334,362,140,.33,'#2e5a8a','sad',{flip:1,veil:'#d8763a',wind:.6,sash:'#e8b860'});
  // inside the wedding tent
  o.put('M-5 -5H405V435H-5ZM262 366H384L350 176C338 156 306 156 294 176Z',{y:[60,366],c:['#1a0f12','#6a3a30']},.36);for(let i=0;i<13;i++)o.tone(`M196 40C${150+i*8} 160 ${-40+i*30} 260 ${-70+i*30} 372`,i%2?'#d89a60':'#12090c',i%2?.16:.4,i%2?7:2);
  o.put('M262 366C268 300 278 230 294 176C278 190 252 220 240 262C236 300 244 340 246 366Z',{x:[238,294],c:['#4a2422','#b8653c']},.42,{s:1});o.put('M384 366C378 300 366 230 350 176C368 192 392 224 400 262C404 300 402 340 400 366Z',{x:[350,404],c:['#b8653c','#4a2422']},.42,{s:1});
  o.put('M-5 366H405V435H-5Z',{y:[366,430],c:['#7a4a38','#160c10']},.5);pool(o,300,384,150,40,'#ffd8a0',.95);o.put('M262 366H384L330 440H120Z','#ffdca8',.51,{a:.22});for(let i=0;i<8;i++)o.tone(`M${-10+i*30} ${392+i%3*8}h22`,'#b8452f',.4,5);
  // lamps gone cold, a garland still up
  o.put('M-6 214C60 262 130 262 206 200','#3a2418',.6,{lw:2,s:1});for(let i=0;i<22;i++){const u=i/21,x=-6+u*212,y=214+Math.sin(u*Math.PI)*44-u*14;o.put(`M${x} ${y+3}m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0`,['#e8b04a','#c8442f','#f0dcc0'][i%3],.61,{s:1})}
  // the bed, Leah lifting the veil
  o.put('M-6 412V368H150V412Z',{y:[368,412],c:['#7a4a30','#1e1012']},.80,{s:1});o.put('M-6 372C40 356 110 358 154 372V392H-6Z','#e0cca8',.82,{s:1});o.put('M60 366C100 360 150 372 168 398C150 412 110 404 90 392Z','#3a5a7a',.83,{s:1});
  const x=66,y=388,h=232;fig(o,x,y,h,.92,'#9a2436','unveil',{veil:'#1e120e',hair:'#1e120e',sash:'#f0c45a'});for(let i=0;i<5;i++)o.tone(`M${x+(.05+i*.055)*h} ${y-(.10+i*.028)*h}l${.030*h} ${.055*h}`,'#f0c45a',.7,2);
  o.put(`M${x+.15*h} ${y-.67*h}C${x+.08*h} ${y-.76*h} ${x-.04*h} ${y-.72*h} ${x-.10*h} ${y-.60*h}C${x-.16*h} ${y-.44*h} ${x-.16*h} ${y-.24*h} ${x-.24*h} ${y-.08*h}L${x-.08*h} ${y-.10*h}C${x-.06*h} ${y-.30*h} ${x-.05*h} ${y-.46*h} ${x-.02*h} ${y-.58*h}C${x+.03*h} ${y-.64*h} ${x+.09*h} ${y-.64*h} ${x+.15*h} ${y-.67*h}Z`,'#f0d8b0',.94,{s:1,a:.88});for(let i=0;i<7;i++)o.put(`M${x+.12*h-i*.036*h} ${y-.685*h-Math.sin(i/6*2.600)*.030*h}h.1`,'#ffd86a',.95,{lw:4,s:1});
  // Jacob, backing away
  fig(o,204,418,206,.95,'#3e4a5e','recoil',{flip:1,beard:1,wind:.6,cape:'#6a3a34',sash:'#d8b070'});o.put('M262 426C260 416 270 412 278 416L288 422C282 430 268 430 262 426Z','#d8a24a',.96,{s:1});o.put('M262 426C250 430 236 428 226 432','#6a1424',.955,{lw:4,s:1})},{lc:[1,.78,.50],s0:[.30,.34,.50],s1:[.78,.56,.50],s2:[1.0,.78,.52],rays:1.6,fog:[.40,.24,.20]});

add('prison','GEN.40','One dream ends with a cup in Pharaoh\'s hand. The other ends with birds (40:9-19)','room',[.50,.31],'dust',o=>{
  room(o,[[176,112,48,42]],362,{wall:['#120d10','#46342e'],floor:['#5a4336','#0f0a0d']});for(let i=0;i<4;i++)o.put(`M${182+i*12} 110V156`,'#0c0809',.4,{lw:3,s:1});for(let r=0;r<12;r++)for(let i=0;i<9;i++)o.tone(`M${(i*50+(r%2)*25)-20} ${130+r*20}h44v17`,'#080506',.34,1.300);
  // left, the cupbearer's dream: gold. Right, the baker's: blood
  puff(o,64,250,190,'#e8a040',.50);puff(o,40,190,110,'#ffd070',.35);puff(o,336,230,210,'#8a1218',.95);puff(o,316,190,130,'#e04a28',.75);
  // the vine and its three branches
  {const R=rng(6),lf=(x,y,s,c)=>o.put(`M${x} ${y}l${-s} ${-s*.3} ${s*.35} ${-s*.35} ${-s*.1} ${-s*.6} ${s*.6} ${s*.25} ${s*.3} ${-s*.5} ${s*.3} ${s*.55} ${s*.55} ${-s*.05} ${-s*.2} ${s*.55}Z`,c,.56+R()*.05,{s:1});const br=[[[-6,372],[4,320],[-2,262],[18,210],[52,176],[96,164]],[[2,310],[26,276],[58,258],[92,252],[124,262]],[[0,340],[8,250],[6,190],[12,150],[40,132],[70,128]]];
  for(const b of br){let d=`M${b[0]}`;for(let i=1;i<b.length;i++)d+=`Q${b[i-1][0]+(b[i][0]-b[i-1][0])*.2} ${b[i][1]+(b[i-1][1]-b[i][1])*.2} ${b[i]}`;o.put(d,'#5a3a20',.55,{lw:6,s:1});for(let i=1;i<b.length;i++)for(let k=0;k<6;k++){const u=k/6,x=b[i-1][0]+(b[i][0]-b[i-1][0])*u,y=b[i-1][1]+(b[i][1]-b[i-1][1])*u;lf(x+(R()-.5)*26,y+(R()-.5)*22,7+R()*7,['#7a9a3a','#a8b84a','#4e6e2c'][k%3])}}
  for(const[x,y]of[[36,206],[78,186],[104,274],[62,150],[22,286]])for(let r=0;r<5;r++)for(let k=0;k<5-r;k++){const X=x-(4-r)*4+k*8,Y=y+r*7.500;o.put(`M${X-4.500} ${Y}a4.500 4.500 0 1 0 9 0a4.500 4.500 0 1 0 -9 0`,['#8a2a6a','#a83a7a','#6a1e58'][(r+k)%3],.62,{s:1});o.tone(`M${X-1.300} ${Y-1.500}h.1`,'#ffd8f0',.8,1.600)}}
  // the dead tree
  {const R=rng(12),go=(x,y,a,l,w,n)=>{let d=`M${x} ${y}`;for(let k=0;k<5;k++){a+=(R()-.5)*.35;x+=Math.cos(a)*l/5;y+=Math.sin(a)*l/5;d+=`L${x.toFixed(1)} ${y.toFixed(1)}`}o.put(d,'#3a0c12',.42,{lw:w,s:1});if(n)for(const s of[-1,1])go(x,y,a+s*(.35+R()*.45),l*(.62+R()*.2),w*.62,n-1)};go(394,378,-1.560,120,14,4)}
  crow(o,384,112,11,.57,1,0);
  pool(o,200,398,120,40,'#ffe0b0',1);
  // Joseph between them
  fig(o,200,416,204,.95,'#d8c4a0','spread',{sash:'#5a3c28',hair:'#120e10'});for(const s of[-1,1])o.put(`M${200+s*.33*204} ${416-.76*204}h.1`,'#5a5458',.96,{lw:14,s:1});for(const s of[-1,1])for(let i=0;i<4;i++)o.put(`M${200+s*66} ${268+i*8}m-3 0a3 4 0 1 0 6 0a3 4 0 1 0 -6 0`,'#8a8488',.96,{lw:1.600,s:1});
  // the cupbearer and the cup
  fig(o,70,418,168,.93,'#b07a34','reach',{beard:1,sash:'#f0d8a0'});o.at(143,300,1,0,()=>{o.put('M-15 -30H15C15 -10 8 -4 3 -2V10H10V15H-10V10H-3V-2C-8 -4 -15 -10 -15 -30Z',{x:[-15,15],c:['#ffe89a','#e0a030','#8a5a1a']},.97,{s:1});o.put('M-13 -30a13 3.500 0 1 0 26 0a13 3.500 0 1 0 -26 0','#7a1438',.975,{s:1})});
  // the baker, three baskets, and the birds at the top one
  const bx=318,by=420,bh=166;fig(o,bx,by,bh,.93,'#5a4a4e','carry',{flip:1,beard:1,sash:'#a89a90'});for(let k=0;k<3;k++){const y=by-1.030*bh-k*25,w=31-k*2;if(k===2)for(let i=0;i<7;i++)o.put(`M${bx-22+i*7.300} ${y-20-(i%2)*6}m-8 0a8 6 0 1 0 16 0a8 6 0 1 0 -16 0`,['#fff0d4','#e8cfa0'][i%2],.94,{s:1});o.put(`M${bx-w} ${y-20}H${bx+w}L${bx+w-6} ${y+3}H${bx-w+6}Z`,{x:[bx-w,bx+w],c:['#c8955a','#6a4426']},.945+k*.002,{s:1});for(let i=0;i<9;i++)o.tone(`M${bx-w+4+i*(w*2-8)/8} ${y-19}l${i%2?4:-4} 20`,'#3a2212',.6,1.600);o.tone(`M${bx-w+2} ${y-12}H${bx+w-2}M${bx-w+5} ${y-4}H${bx+w-5}`,'#3a2212',.6,1.600)}
  crow(o,276,188,29,.975,0);crow(o,362,180,30,.976,1);crow(o,306,148,24,.974,0);crow(o,372,240,19,.973,1);crow(o,262,136,14,.6,0,0);for(const[x,y]of[[300,204],[336,198],[292,232],[346,226],[352,262]])o.put(`M${x} ${y}l4 -2 2 4 -4 3Z`,'#fff0d4',.96,{s:1})},{rays:2.4,lc:[1,.84,.56]});

add('shrub','GEN.21','The water is gone. Hagar turns away so she won\'t see her son die, and God hears the boy (21:15-19)','day',[.46,.24],'dust',o=>{
  o.put(ridge(306,22,17,{f:x=>bump(90,90,30)(x),rough:.6}).d,'#d8a878',.10);o.put(ridge(330,10,12).d,'#c08a60',.24);const g=ground(o,350,['#d8a868','#8a5a38','#2a1a18'],.5,23);
  {const R=rng(9);for(let i=0;i<70;i++){let x=R()*400,y=366+R()*66,a=R()*6.283,d=`M${x} ${y}`;for(let k=0;k<4;k++){a+=(R()-.5)*1.600;x+=Math.cos(a)*13;y+=Math.sin(a)*4;d+=`L${x.toFixed(1)} ${y.toFixed(1)}`}o.tone(d,'#3a2014',.45,1.300)}}
  // the well she has not seen yet
  altar(o,214,362,60,18,.40,{c:['#c8a078','#7a5644']});o.put('M186 345C192 338 236 338 242 345C236 352 192 352 186 345Z','#2a6a7c',.41,{w:.7});o.tone('M196 344q18 -4 36 0','#e8fbff',.9,2);
  // the boy under the shrub
  pool(o,300,394,90,16,'#fff0c8',.45);{const R=rng(21);for(let i=0;i<34;i++){let x=338+(R()-.5)*30,y=398,a=-1.570+(R()-.5)*1.900,d=`M${x} ${y}`,w=2.600;for(let k=0;k<8;k++){x+=Math.cos(a)*12;y+=Math.sin(a)*12;a+=(R()-.5)*.7;d+=`L${x.toFixed(1)} ${y.toFixed(1)}`;if(k>2)for(let q=0;q<4;q++)o.put(`M${x+(R()-.5)*18} ${y+(R()-.5)*16}q3 -5 7 -2q-2 5 -7 2Z`,['#6a6a34','#8a8444','#4e5228'][q%3],.70+R()*.02,{s:1})}o.put(d,'#3a2618',.69,{lw:w})}}
  fig(o,306,404,150,.78,'#3e5a78','lie',{hair:'#1a100c',sash:'#d8a860',flip:1});
  // Hagar, her back to him
  const x=118,y=418,h=212;fig(o,x,y,h,.95,'#8a3a34','kneel',{flip:1,veil:'#d09a4a',wind:.35,sash:'#e0b870'});
  o.at(196,424,.9,-.1,()=>{o.put('M-26 0C-32 -14 -18 -24 0 -20C12 -18 20 -20 28 -26L34 -20C28 -10 22 0 8 2C-6 4 -20 6 -26 0Z',{y:[-26,4],c:['#a8703c','#4a2a18']},.96,{s:1});o.put('M27 -26l7 7','#2a1810',.965,{lw:3,s:1});o.tone('M-18 -10q12 6 24 -2','#2a1810',.6,1.500)});
  rocks(o,'M-10 440V434L60 430 200 436 330 430 410 434V440Z')},{rays:1.25,lc:[1,.90,.68],s0:[.24,.40,.50],s1:[.62,.62,.50],s2:[.96,.80,.52],cloud:.15});

// ---- fourth pass: hiding in the garden, and the pillar at Bethel
const leafAt=(o,x,y,s,a,c,z,vein)=>{const p=Math.cos(a)*s,q=Math.sin(a)*s;o.put(`M${x-p} ${y-q}Q${x-q*.7} ${y+p*.7} ${x+p} ${y+q}Q${x+q*.7} ${y-p*.7} ${x-p} ${y-q}Z`,c,z,{s:1});if(vein)o.tone(`M${x-p*.8} ${y-q*.8}L${x+p*.8} ${y+q*.8}`,vein,.5,1)};
add('fall','GEN.3','They hear God walking in the garden, and they hide from him among the trees (3:7-10)','night',[.17,.52],'dust',o=>{
  const R=rng(17),trunk=(x,w,z,c,lean=0,y=392)=>o.put(`M${x-w*.95} ${y+14}C${x-w*.55} ${y-6} ${x-w*.5} ${y-60} ${x-w*.46+lean*.4} 240C${x-w*.44+lean*.7} 160 ${x-w*.5+lean} 60 ${x-w*.7+lean} -5H${x+w*.7+lean}C${x+w*.5+lean} 60 ${x+w*.44+lean*.7} 160 ${x+w*.46+lean*.4} 240C${x+w*.5} ${y-60} ${x+w*.6} ${y-6} ${x+w*1.050} ${y+14}Z`,c,z);
  // far trees, washed out by the light
  for(let i=0;i<30;i++)puff(o,70+(R()-.5)*240,250+(R()-.5)*190,40+R()*50,['#e8d8a0','#a8b888','#f8ecc0'][i%3],.16);for(let i=0;i<11;i++)trunk(-6+i*40+R()*14,8+R()*7,.12+R()*.05,['#6a7a5a','#5a6a50'][i%2],R()*16-8,366);
  ground(o,366,['#6a7a44','#2c3c24','#0c140e'],.4,33,{amp:5});
  for(let i=0;i<9;i++){const w=44-i*4;puff(o,68,372-i*30,w*1.600,'#fff4d4',.34)}o.put('M67 30C60 130 54 270 40 372H96C84 270 76 130 69 30Z','#fffdf4',.41,{l:1});pool(o,68,384,150,32,'#fff4cc',1);for(let i=0;i<14;i++)o.tone(`M68 374L${-60+i*34} 440`,'#fff4cc',.14,6);
  trunk(12,20,.55,'#241c18',-8,384);trunk(134,20,.56,'#2a201a',10,384);trunk(372,30,.58,'#1c1614',6,388);
  // the big trunk they are behind, and its long shadow
  o.put('M170 398L410 366V440H184Z','#04070a',.6,{a:.72,s:1});
  const D=['#16261a','#20361f','#2c4826','#101c14'];for(let i=0;i<260;i++){const u=R(),x=214+u*200;leafAt(o,x,400-R()*(70+50*u),9+R()*9,R()*6.283,D[i%4],.70+R()*.05)}
  // Eve, pressed into him
  const eve='#6a4531',adam='#52352a';
  o.put('M296 290C316 280 344 286 354 310C362 332 358 356 362 392H284C284 356 288 318 296 290Z',{x:[284,362],c:['#6c4732','#41291e']},.90,{s:1});
  o.put('M297 268L300 290 322 292 320 262Z',eve,.90,{s:1});o.put('M288 254C288 240 298 230 310 231C324 232 330 244 328 258C326 270 316 277 306 276C294 275 288 266 288 254Z','#7e543c',.905,{s:1});
  o.put('M293 238C300 224 324 222 334 240C344 260 342 282 348 306C354 332 356 352 348 372C334 380 314 378 306 368C302 350 312 330 310 306C309 290 316 276 312 262C306 250 298 246 293 238Z','#1a0f0b',.915,{s:1});for(let i=0;i<6;i++)o.tone(`M${316+i*3} ${244+i*3}C${318+i*4.500} 284 ${312+i*7} 330 ${312+i*7} 368`,'#6a4630',.42,1.300);
  // Adam, his back to the bark, looking round it at the light
  o.put('M234 392C226 352 224 304 232 276C236 262 246 256 260 256C278 257 290 270 291 290C292 318 282 350 284 392Z',{x:[228,292],c:['#5e3e2e','#38231b']},.92,{s:1});o.tone('M262 272C272 292 272 330 262 372','#1c100c',.45,3);
  o.put('M246 262C248 250 248 242 246 232H270C268 244 270 254 276 264Z',adam,.922,{s:1});o.put('M241 214C240 200 250 190 262 191C276 192 283 203 281 218C279 234 268 243 257 241C246 239 242 228 241 214Z','#74503c',.925,{s:1});
  o.put('M246 200C250 186 272 182 282 196C290 210 286 228 276 236C272 226 274 214 268 206C262 200 252 202 246 200Z','#140c09',.93,{s:1});o.put('M243 226C246 232 256 232 264 226C270 222 274 224 277 232C272 246 262 252 252 248C245 244 243 236 243 226Z','#1a100c',.932,{s:1});
  // his arm round her, her hand on his chest
  o.put('M280 268C300 262 330 272 350 290C356 298 352 306 344 304C326 292 304 288 288 296Z','#5a3a2c',.898,{s:1});
  o.put('M336 296C342 288 354 288 360 296C362 306 358 318 352 322C348 318 350 310 346 306C342 304 336 302 336 296Z','#6e4a37',.94,{s:1});for(const y of[300,305,310])o.tone(`M348 ${y}l10 1`,'#2a1812',.5,1.200);
  o.put('M306 330C296 330 280 316 270 302C264 298 262 290 268 288C274 286 280 292 284 298C292 308 302 314 310 314Z','#86593f',.94,{s:1});o.tone('M306 332C294 331 280 320 270 306','#1c100c',.55,2);
  // fig leaves, broad and sewn close
  const F=['#3e5c2c','#4e7036','#2e4822','#5a7a3c'],fig3=(x,y,q,a,c,z)=>o.at(x,y,q,a,()=>{o.put('M0 -.9C.22 -.7 .20 -.45 .34 -.42C.62 -.55 .80 -.30 .70 -.05C.60 .15 .42 .10 .40 .22C.50 .45 .30 .80 0 1C-.30 .80 -.50 .45 -.40 .22C-.42 .10 -.60 .15 -.70 -.05C-.80 -.30 -.62 -.55 -.34 -.42C-.20 -.45 -.22 -.7 0 -.9Z',c,z,{s:1});o.tone('M0 -.8V.8M0 -.1L.5 -.25M0 -.1L-.5 -.25','#a8bc78',.45,.07)});
  for(let q=0;q<2;q++)for(let i=0;i<5;i++)fig3(240+i*13+q*5,362+q*13+(i%2)*3,14,(R()-.5)*.5,F[(i+q)%4],.950+q*.002);for(let q=0;q<2;q++)for(let i=0;i<5;i++)fig3(302+i*13+q*4,366+q*13+(i%2)*3,14,(R()-.5)*.5,F[(i+q+2)%4],.950+q*.002);
  // the bushes they are down in
  for(let i=0;i<520;i++){const x=206+R()*208,y=446-R()*(60+18*Math.sin(x*.07));leafAt(o,x,y,9+R()*9,R()*6.283,D[i%4],.96+R()*.008,i%7?0:'#8aa860')}
  trunk(192,74,.955,{x:[128,240],c:['#6a4e38','#38271f','#150e0d']},-4,404);for(let i=0;i<18;i++)o.tone(`M${156+i*4.200} 398C${159+i*3.900} 300 ${158+i*3.900} 200 ${150+i*4.800} 0`,i%3?'#0e0806':'#b08858',.35,1.600);
  // the fruit, dropped in the light
  o.at(116,394,1,.2,()=>{o.put('M0 -9C-3 -12 -11 -11 -12 -3C-12 5 -6 11 0 9C5 11 9 8 11 3C7 3 4 0 5 -3C3 -6 5 -9 8 -9C5 -11 2 -11 0 -9Z','#d8301f',.95,{s:1});o.put('M11 3C7 3 4 0 5 -3C3 -6 5 -9 8 -9C9 -6 12 -2 11 3Z','#f8e2b0',.95,{s:1});o.put('M0 -9q0 -5 3 -7','#2c1c10',.95,{lw:1.800,s:1})});
  // leaves overhead and in front
  for(let i=0;i<420;i++){const x=R()*410-5,y=-8+Math.pow(R(),1.700)*(70+50*Math.abs(Math.sin(x*.016+.6)));leafAt(o,x,y,8+R()*9,R()*6.283,['#16241a','#22361e','#2e4826','#101a14'][i%4],.84+R()*.04)}
  ferns(o,440,.97,7,['#22381e','#142414','#36502a'],46,54);rocks(o,'M-10 440V436L200 434 410 436V440Z')},{rays:2.2,lc:[1,.93,.70],disc:0,s0:[.05,.09,.10],s1:[.20,.27,.18],s2:[.62,.62,.38],fog:[.34,.40,.24],cloud:.1});

add('bethel','GEN.35','He once slept here alone, on the run. Now he pours oil on a stone where God spoke with him, his whole house behind him (35:7, 35:14)','night',[.70,.20],'stars',o=>{
  o.put(ridge(330,22,41,{f:x=>bump(20,60,30)(x)}).d,'#2a3a56',.14);
  // the light still falls where the ladder stood
  for(let i=0;i<8;i++)o.put(`M${280-3-i} 96L${232-26-i*7} 400H${232+26+i*7}L${280+3+i} 96Z`,'#fff0c4',.2,{a:.055,s:1});
  for(const[x,y,q]of[[306,364,.62],[356,360,.8],[396,366,.66]])tent(o,x,y,q,.34,{});const g=ground(o,376,['#4a4a5a','#24262f','#0b0c14'],.6,23);for(let i=0;i<14;i++)ram(o,262+R1(i)*140,378+R1(i+30)*8,12,.62,['#b8b0a4','#8e8a8c'][i%2],{flip:i%2});
  // eleven sons, the four mothers and Dinah
  const M=[['#5a3a34','#3a4a60','#6a5030','#4a3a54','#3e5648'],['#8a3a44','#3a6a8a','#a8703a','#6a4a7a','#b85a3a']];
  for(let i=0;i<5;i++)fig(o,286+i*25,396,84-(i===4?14:0),.74+i*.002,M[1][i],i%2?'kneel':'stand',{flip:1,veil:M[1][(i+2)%5],wind:.3});for(let i=0;i<11;i++)fig(o,280+i*11.500+(i%2)*3,408+(i%3)*5,[96,92,94,90,88,86,84,80,78,74,62][i],.80+i*.003,i===10?'#c8743a':M[0][i%5],i%3===1?'kneel':'stand',{flip:1,beard:i<6,hood:i%4===2?M[0][(i+1)%5]:0});
  pool(o,232,412,130,22,'#ffe0a0',.7);
  // the stone he sleeps on in the ladder picture, set upright beside its old place
  o.put('M208 416C204 380 208 330 206 292C206 274 214 264 230 262C248 262 258 272 258 290C262 332 258 380 264 416Z',{x:[204,264],c:['#8a8494','#6a6474','#363242']},.90);for(let i=0;i<22;i++)o.tone(`M${212+R1(i)*42} ${276+R1(i+22)*132}l${R1(i+5)*12-6} ${8+R1(i)*8}`,i%2?'#1a1822':'#b8b0c0',.35,1.500);
  fig(o,140,418,214,.94,'#5e3c40','pour',{beard:'#efe8dc',hair:'#e6ded2',wind:.5,cape:'#7a3a30',sash:'#c89a5a'});
  // the jar and the oil
  o.at(212,236,1,.95,()=>{o.put('M-9 -17C-7 -14 -7 -11 -10 -8C-17 -1 -15 13 0 17C15 13 17 -1 10 -8C7 -11 7 -14 9 -17Z',{x:[-15,15],c:['#d89a5a','#a86a38','#5a3420']},.96,{s:1});o.put('M-10 -18H10','#e8b070',.962,{lw:4,s:1});o.tone('M-13 2H13','#5a2a1a',.7,2)});
  o.put('M228 228C236 230 236 246 234 262','#ffd45a',.965,{lw:4.500,l:.96});o.put('M212 268C222 260 246 260 254 270C254 278 250 276 248 288C246 300 243 296 242 280C240 272 238 280 238 306C237 322 232 320 231 300C230 282 228 278 226 284C225 298 220 296 219 282C217 274 212 278 212 268Z','#ffc84a',.955,{l:.96});for(const[x,y,l]of[[246,292,34],[235,316,40],[222,294,22]])o.put(`M${x} ${y}v${l}`,'#ffc84a',.955,{lw:2,l:.96});pool(o,232,300,44,60,'#ffd870',.45);
  o.put('M40 424L122 414','#3b281c',.95,{lw:4,s:1});o.put('M20 414C16 398 34 390 54 394C68 396 72 408 66 416Z','#3a3846',.92);rocks(o,'M300 440L350 430 410 428V440Z')},{lc:[1,.90,.64],rays:1.3,cloud:.35});

// ---- fifth pass: Joseph's coffin, lying in the doorway that faces home
add('coffin','GEN.50','"Ye shall carry up my bones from hence." Joseph lies in a coffin in Egypt, and the road home is waiting (50:24-26)','room',[.52,.50],'dust',o=>{
  // outside: first light, and the road north
  o.put(ridge(262,16,31,{f:x=>bump(120,60,26)(x)+bump(300,70,34)(x),rough:.6}).d,'#a8706a',.08);o.put(ridge(292,9,12).d,'#8a5650',.14);o.put('M-10 312C120 302 280 302 410 312V440H-10Z',{y:[306,400],c:['#c89468','#6a4030']},.2);
  o.put('M196 304C204 312 224 316 214 326C200 340 168 346 176 366C182 384 190 400 180 440H262C258 400 250 380 236 364C222 346 238 338 236 324C234 312 214 310 204 303Z',{y:[303,420],c:['#fff0cc','#f0c890']},.22);
  // the dark hall
  o.put('M-5 -5H405V435H-5ZM104 372H296V112C296 104 292 100 284 100H116C108 100 104 104 104 112Z',{y:[40,372],c:['#0f0b10','#3a2a28']},.36);o.put('M104 372V112C104 104 108 100 116 100H284C292 100 296 104 296 112V372H286V116C286 112 284 110 280 110H120C116 110 114 112 114 116V372Z',{y:[100,372],c:['#8a6240','#5a3c2a']},.38);for(let i=0;i<26;i++)for(const x of[107,288])o.tone(`M${x} ${118+i*9.700}h${3+R1(i+x)*3}`,'#e8c080',.5,1.600);
  o.put('M96 100L104 78H296L304 100Z',{y:[78,100],c:['#9a7048','#5a3c2a']},.40);for(let i=0;i<13;i++)o.tone(`M${112+i*14.700} 82v15`,['#3a6a8a','#a8442f','#d8a848'][i%3],.7,5);
  for(const x of[34,366])pillar(o,x,376,84,46,.5);
  o.put('M-5 372H405V440H-5Z',{y:[368,430],c:['#5a4234','#0e090c']},.52);o.put('M114 372H286L380 440H20Z','#ffdca8',.53,{a:.34,s:1});for(let i=0;i<7;i++)o.tone(`M${200+(i-3)*28} 372L${200+(i-3)*66} 440`,'#1a1012',.35,1.300);
  // his people, dark against the light
  fig(o,136,398,196,.70,'#3a2c38','sad',{beard:'#e8e0d4',hood:'#54404a',staff:1});fig(o,106,400,172,.72,'#4a3430','sad',{beard:'#d8d0c4',hair:'#c8c0b4'});fig(o,262,398,186,.70,'#33303e','sad',{flip:1,beard:'#e0d8cc',hood:'#4a4656'});fig(o,294,400,164,.72,'#5a2e38','sad',{flip:1,veil:'#8a5a3a'});fig(o,76,402,150,.74,'#3e3a48','sad',{veil:'#5a4a6a'});fig(o,326,402,156,.74,'#3e3230','sad',{flip:1,beard:1});
  // the bier, with poles through it, ready to be carried
  o.put('M22 398H378','#1a0f0a',.905,{lw:9,s:1});o.put('M22 397H378','#8a5c34',.907,{lw:6,s:1});for(const x of[88,312])o.put(`M${x-7} 418V384H${x+7}V418Z`,{x:[x-7,x+7],c:['#8a5c34','#3a2414']},.90,{s:1});o.put('M58 392V382H350V392Z',{y:[382,392],c:['#a87444','#5a3820']},.91,{s:1});
  // the coffin
  const lid='M60 384C48 376 46 350 58 340C66 333 78 331 86 331C90 326 95 319 99 319C101 322 102 326 105 326C108 324 111 325 113 328C116 325 121 326 122 331L125 317C129 315 133 317 133 321L131 338C142 326 164 314 184 316C204 318 218 326 236 332C262 340 286 344 304 342C311 336 313 316 321 309C330 305 342 311 344 322C347 342 347 364 346 384Z';
  o.put(lid,{y:[308,384],c:['#f0c060','#c08a34','#6a4218']},.93,{s:1});
  // headdress, eye, collar, arms, bands
  o.put('M60 384C48 376 46 350 58 340C66 333 78 331 85 331C82 338 84 346 92 350C104 356 118 356 124 366C126 374 122 380 120 384Z','#1e3a62',.932,{s:1});for(let i=0;i<8;i++)o.tone(`M${52+i*8} ${352+i*1.500-(i<2?4:0)}C${60+i*8} ${362+i} ${62+i*8} 374 ${60+i*8} 384`,'#e0b050',.85,2.400);
  o.tone('M97 333C101 331 106 332 109 335M95 329C100 326 107 328 111 331','#140c0a',.9,1.900);
  for(let i=0;i<4;i++)o.tone(`M${134+i*7} ${338-i*4.500}C${142+i*7} 352 ${142+i*7} 370 ${138+i*7} 384`,['#a8442f','#2e6a80','#f0dca0','#1e3a62'][i],.95,4.500);
  o.put('M176 330C192 330 204 340 214 352C208 358 200 358 194 352C186 346 178 342 168 344Z','#d8a044',.935,{s:1});o.tone('M168 344C178 342 186 346 194 352C200 358 208 358 214 352','#4a2c10',.7,1.800);
  o.tone('M54 366H346','#3a2210',.65,1.800);for(const x of[228,262,296]){o.tone(`M${x} ${x<240?331:x<280?339:343}V384`,'#a8442f',.9,5);o.tone(`M${x+5} ${x<240?333:x<280?340:343}V384`,'#2e6a80',.9,3)}for(let i=0;i<22;i++){const x=184+i*7.300;if(![228,262,296].some(q=>x>q-6&&x<q+11))o.tone(`M${x} 375h.1`,i%2?'#a8442f':'#2e6a80',.9,3.500)}
  o.tone('M70 336C78 333 84 332 88 331M138 332C152 320 168 316 184 318C204 320 220 328 238 334C264 342 288 346 304 344','#fff0c0',.8,2);
  // the two nearest him
  fig(o,364,424,182,.96,'#2c2430','kneel',{flip:1,hood:'#463a48',beard:'#d8d0c4'});fig(o,26,424,168,.96,'#3a2428','kneel',{veil:'#7a3a34'});
  rocks(o,'M-10 440V436H410V440Z')},{rays:2.1,lc:[1,.82,.52],s0:[.16,.20,.36],s1:[.62,.46,.46],s2:[1.0,.76,.48],fog:[.34,.22,.20],cloud:.2});

const v=document.createElement('canvas'),fx=document.createElement('canvas'),box=document.createElement('div');box.className='live';box.append(v,fx);
const shoot=!!window.__shoot,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;let f=null,g=null,U={},dead=false,name='',raf=0,last=0,t0=0,flash=0,seen=true,bits=[],n=0,since=0;const sky=[];
v.addEventListener('webglcontextlost',e=>{e.preventDefault();dead=true;stop()});
function ready(){if(g)return true;if(dead)return false;f=fx.getContext('2d');g=v.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power',preserveDrawingBuffer:shoot});if(!g){dead=true;return false}
  const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));return x},pr=g.createProgram();
  try{g.attachShader(pr,sh(g.VERTEX_SHADER,VS));g.attachShader(pr,sh(g.FRAGMENT_SHADER,FS));g.linkProgram(pr);g.useProgram(pr)}catch(e){dead=true;g=null;if(shoot)throw e;return false}
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const a=g.getAttribLocation(pr,'a');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
  for(const k of['C','D','t','cloud','rays','fogA','flash','wind','hor','disc','dark','L','s0','s1','s2','lc','fogc','cl'])U[k]=g.getUniformLocation(pr,k);
  for(let i=0;i<2;i++){g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,g.createTexture());for(const[k,x]of[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,k,x)}g.uniform1i(U.C,0);g.uniform1i(U.D,1);return true}
function over(t){const k=fx.width/400,s=LOOK[name];f.setTransform(k,0,0,k,0,0);f.clearRect(0,0,400,430);const gold='';
  if(s.fx==='stars'){if(!sky.length){const q=rng(77);for(let i=0;i<620;i++){const m=i<330,x=q()*400,y=m?300-x*.62+(q()+q()+q()-1.5)*70:q()*300;sky.push([x,y,.35+q()*q()*1.5*(m?.7:1),q()*7,q()])}}for(const[x,y,r,p,b]of sky){if(y<0||y>322)continue;f.fillStyle=`rgba(${b>.8?'255,226,190':'222,234,255'},${(.35+.5*b)*(.75+.25*Math.sin(t*1.6+p))*Math.min(1,(330-y)/70)})`;f.beginPath();f.arc(x,y,r,0,7);f.fill()}}
  if(s.fam)return family(s.fam);
  if(s.fx==='birds'){f.strokeStyle='rgba(24,40,52,.85)';f.lineCap='round';for(const[i,b]of bits.entries()){const x=((b[0]*70+t*5+(i%2?i*5:-i*5))%470)-30+90,y=196+Math.abs(i-6)*4.500+b[1]*6+Math.sin(t*.4)*5,w=(2.600+b[2]*1.600),a=Math.sin(t*(5+b[3])+b[0]*7)*.5;f.lineWidth=1.100;f.beginPath();f.moveTo(x-w*2,y-w*a-w*.3);f.quadraticCurveTo(x-w,y-w*(.6+a),x,y);f.quadraticCurveTo(x+w,y-w*(.6+a),x+w*2,y-w*a-w*.3);f.stroke()}}
  if(s.fx==='embers')for(const b of bits){const u=(b[0]+t*(.05+b[1]*.07))%1,x=200+(b[2]-.5)*(20+u*260)+Math.sin(t*1.300+b[3]*9)*7,y=280-u*230,r=.5+b[3]*1.300;f.fillStyle=`rgba(${gold||'255,176,92'},${Math.sin(u*Math.PI)*.85})`;f.beginPath();f.arc(x,y,r,0,7);f.fill()}
  if(s.fx==='dust')for(const b of bits){const u=(b[0]+t*(.012+b[1]*.02))%1,x=u*430-15,y=250+b[2]*140+Math.sin(t*.7+b[3]*9)*8,r=.6+b[3]*1.500;f.fillStyle=`rgba(${gold||'255,214,160'},${Math.sin(u*Math.PI)*.5})`;f.beginPath();f.arc(x,y,r,0,7);f.fill()}
  if(s.fx==='rain'){f.lineCap='round';for(const b of bits){const u=(b[0]+t*(.9+b[1]*.8))%1,x=b[2]*500-u*70,y=120+u*330,l=9+b[3]*12;f.strokeStyle=`rgba(${gold||'205,230,236'},${.14+b[3]*.26})`;f.lineWidth=.6+b[3]*.7;f.beginPath();f.moveTo(x,y);f.lineTo(x-l*.21,y+l);f.stroke()}}}

// plain family trees, drawn as names and lines
function family(m){const sh=f.createLinearGradient(0,150,0,430);sh.addColorStop(0,'rgba(26,10,14,0)');sh.addColorStop(.2,'rgba(26,10,14,.58)');sh.addColorStop(1,'rgba(26,10,14,.62)');f.fillStyle=sh;f.fillRect(0,150,400,280);f.textBaseline='middle';f.lineCap='round';f.shadowColor='#0b1620';f.shadowBlur=6;const T=(t,x,y,s,c,a='center',w=600)=>{f.font=`${w} ${s}px -apple-system,"SF Pro Text",Inter,sans-serif`;f.textAlign=a;f.fillStyle=c;f.fillText(t,x,y)},L=(...p)=>{f.strokeStyle='#ffd9a0';f.lineWidth=1.600;f.beginPath();p.forEach(([x,y],i)=>i?f.lineTo(x,y):f.moveTo(x,y));f.stroke()};
  if(m.two){const[top,a,b]=m.two,x1=34,x2=176,Y=i=>206+i*24;T(top,(x1+x2)/2+10,176,22,'#ffd9a0','center',700);L([x1,Y(0)],[x1,190],[x2,190],[x2,Y(b.length-1)]);L([x1,190],[x1,Y(a.length-3)]);for(const[c,x]of[[a,x1],[b,x2]])c.forEach((q,i)=>{const son=c===a&&i>=a.length-2,e=!i||q===m.gold;if(!son){f.fillStyle=e?'#ffd9a0':'#fff';f.beginPath();f.arc(x,Y(i),e?4.500:3.200,0,7);f.fill()}T(q,x+13,Y(i),e?17:son?14:15.500,e?'#ffd9a0':'#fff','left',e?700:son?400:500)})}
  else if(m.line){const n=m.line.length,Y=i=>406-i*24.500;L([40,Y(0)],[40,Y(n-1)]);m.line.forEach((q,i)=>{const e=i===0||i===n-1||q===m.mark;f.fillStyle=e?'#ffd9a0':'#fff';f.beginPath();f.arc(40,Y(i),e?5:3.500,0,7);f.fill();T(q,56,Y(i),e?18:16,e?'#ffd9a0':'#fff','left',e?700:500);if(q===m.mark){const w=f.measureText(q).width;T(m.note,56+w+10,Y(i)+1,14,'#fff','left',400)}})}
  else{const X=m.kids.length===3?[68,200,332]:[110,290],y0=190,y1=242;T(m.top,200,y0,24,'#ffd9a0','center',700);L([200,y0+16],[200,y0+28]);L([X[0],y0+28],[X.at(-1),y0+28]);m.kids.forEach(([q,k],i)=>{L([X[i],y0+28],[X[i],y1-12]);T(q,X[i],y1,18,'#ffd9a0','center',700);k.forEach((c,j)=>T(c,X[i],y1+24+j*21,16,'#fff','center',500))})}
  f.shadowBlur=0}

function paint(W2,H2,t){if(v.width!==W2||v.height!==H2){v.width=fx.width=W2;v.height=fx.height=H2}
  if(LOOK[name].fx==='rain'&&!shoot){const c=t%11;flash=c<.5?Math.max(0,Math.sin(c/.5*Math.PI))*.5:0}else flash=0;
  g.viewport(0,0,W2,H2);g.uniform1f(U.t,t);g.uniform1f(U.flash,flash);g.drawArrays(g.TRIANGLES,0,3);over(t)}
function load(id){name=id;const s=LOOK[id],b=Board();s.draw(b);[b.c,b.d].forEach((c,i)=>{g.activeTexture(g.TEXTURE0+i);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,c.canvas);c.canvas.width=c.canvas.height=0});g.uniform2f(U.L,...s.L);for(const k of['s0','s1','s2','lc','cl'])g.uniform3f(U[k],...s[k]);g.uniform3f(U.fogc,...s.fog);for(const k of['cloud','rays','fogA','wind','hor','disc','dark'])g.uniform1f(U[k],s[k]);
  const q=rng(4);bits=Array.from({length:s.fx==='rain'?90:s.fx==='birds'?13:s.fx==='none'?0:46},()=>[q(),q(),q(),q()])}
const frame=()=>{const w=box.clientWidth,r=Math.min(devicePixelRatio||1,2);if(w)paint(Math.round(w*r),Math.round(w*1.075*r),(performance.now()-t0)/1000+6)};
// Thirty pictures a second at most. A phone that cannot manage about twelve keeps the still picture instead.
function loop(now){raf=requestAnimationFrame(loop);if(now-last<32)return;if(now-last<400){since+=now-last;if(++n===40&&since>3300&&!window.__slowok){dead=true;return stop()}}last=now;frame()}
const run=()=>{cancelAnimationFrame(raf);if(box.isConnected&&seen&&!document.hidden){n=since=0;raf=requestAnimationFrame(loop)}};
new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting;run()}).observe(box);document.addEventListener('visibilitychange',run);
function stop(){cancelAnimationFrame(raf);box.classList.remove('on');box.remove()}
return{start(el,id){if(calm||!LOOK[id]||!ready())return false;if(name!==id){load(id);t0=performance.now()}if(box.parentNode!==el){box.classList.remove('on');el.append(box)}seen=true;frame();box.offsetWidth;box.classList.add('on');run();return true},stop,get on(){return box.isConnected?name:''},get dead(){return dead},ids:()=>Object.keys(LOOK),say:id=>LOOK[id].say,
  still(id,w=800){if(!ready())return'';load(id);paint(w,Math.round(w*1.075),6);const c=document.createElement('canvas');c.width=v.width;c.height=v.height;const x=c.getContext('2d');x.drawImage(v,0,0);x.drawImage(fx,0,0);return c.toDataURL('image/webp',.84)}}})();
