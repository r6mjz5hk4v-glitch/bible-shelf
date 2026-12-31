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
  c=mix(c,vec3(.047,.047,.055),smoothstep(.91,1.,uv.y));gl_FragColor=vec4(c,1.);}`;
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
hold:{h:[0,.49],n:[.03,.81],f:[[-.08,0],[.07,0]],k:[[-.05,.25],[.07,.25]],e:[[.09,.60],[.14,.58]],a:[[.18,.66],[.09,.60]],v:[.055,.065]},
shield:{h:[-.08,.28],n:[-.01,.61],f:[[-.32,.03],[-.28,.02]],k:[[.05,.02],[.08,.03]],e:[[.10,.52],[.14,.56]],a:[[.13,.70],[.10,.76]],v:[.03,.08]},
slump:{h:[-.04,.30],n:[.05,.60],f:[[.15,.02],[.20,.02]],k:[[.16,.32],[.20,.31]],e:[[.10,.42],[.15,.41]],a:[[.19,.34],[.14,.55]],v:[.075,.035]},
throne:{h:[-.04,.30],n:[-.02,.64],f:[[.17,.02],[.22,.02]],k:[[.17,.32],[.21,.32]],e:[[-.02,.46],[.12,.48]],a:[[.10,.36],[.25,.46]],v:[.02,.09]},
glean:{h:[-.05,.47],n:[.21,.56],f:[[-.12,0],[.07,0]],k:[[-.09,.24],[.05,.25]],e:[[.26,.38],[.31,.38]],a:[[.29,.18],[.36,.17]],v:[.085,-.015]},
fright:{h:[-.06,.15],n:[-.11,.48],f:[[.30,.02],[.36,.02]],k:[[.15,.24],[.21,.25]],e:[[-.23,.58],[.07,.60]],a:[[-.24,.76],[.17,.74]],v:[.015,.09]},
lift:{h:[0,.49],n:[.01,.82],f:[[-.13,0],[.12,0]],k:[[-.08,.25],[.10,.25]],e:[[-.12,.63],[.17,.90]],a:[[-.15,.46],[.24,1.09]],v:[.025,.095]},
storm:{h:[0,.49],n:[.06,.81],f:[[-.21,.03],[.18,0]],k:[[-.07,.24],[.12,.27]],e:[[-.17,.75],[.15,.63]],a:[[-.35,.80],[.21,.49]],v:[.05,.07]},
held:{h:[0,.30],n:[0,.64],f:[[-.09,0],[.11,0]],k:[[-.11,.29],[.13,.29]],e:[[-.18,.77],[.18,.77]],a:[[-.27,.95],[.27,.95]],v:[.01,.09]},
prop:{h:[0,.49],n:[.05,.80],f:[[-.15,0],[.08,0]],k:[[-.09,.25],[.08,.25]],e:[[.12,.88],[.16,.84]],a:[[.24,1.02],[.25,.94]],v:[.035,.085]},
beg:{h:[-.08,.28],n:[.06,.60],f:[[-.32,.03],[-.28,.02]],k:[[.05,.02],[.08,.03]],e:[[.17,.60],[.21,.64]],a:[[.33,.70],[.36,.77]],v:[.045,.075]},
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
function fig(o,x,y,h,z,c,pose='stand',{flip,beard,veil,hood,cape,staff,knife,sword,rock,torch,jar,skin='#7a5238',hair='#1a1310',sash,bare,wind=0,glow,salt}={}){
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
  // gray strands through dark hair and beard
  if(salt){for(let i=0;i<7;i++)o.tone(`M${hd(.52-i*.17,1.18-Math.abs(i-2)*.05)}C${hd(.0-i*.17,1.22-i*.05)} ${hd(-.55-i*.05,.95-i*.16)} ${hd(-.72-i*.02,-.15-i*.10)}`,i%2?'#d8d2c8':'#a8a098',i%2?.8:.6,.0085*h);o.tone(`M${hd(-.62,-.15)}L${hd(-.56,-.85)}`,'#d8d2c8',.7,.022*h);if(beard)for(let i=0;i<7;i++)o.tone(`M${hd(-.34+i*.18,-.55-(i>2?(i-2)*.05:0))}L${hd(-.02+i*.11,-1.62+Math.abs(i-3)*.10)}`,i%2?'#dcd6cc':'#a8a098',i%2?.8:.6,.0085*h)}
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
add('family','GEN.30','"Give me children, or I will die!" Rachel weeps while Leah\'s tents fill (30:1)','night',[.72,.73],'embers',o=>{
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

add('tamar','GEN.38','Dragged out to burn, Tamar holds up what he left with her: "Whose seal and cord and staff are these?" (38:24-25)','fire',[.50,.62],'embers',o=>{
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

add('rachel','GEN.29','"When morning came, there was Leah!" Seven years of work, and the wrong bride (29:20-25)','room',[.80,.50],'dust',o=>{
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
add('coffin','GEN.50','"You must carry my bones up from this place." Joseph lies in a coffin in Egypt, and the road home is waiting (50:24-26)','room',[.52,.50],'dust',o=>{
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

// ---- Exodus: people and things that come back
const hp=(x,y,h,pose,flip,k=0)=>{const P=POSE[pose],v=k?[0,0]:P.v||[.02,.09],s=flip?-1:1;return[x+s*(P.n[0]+v[0])*h,y-(P.n[1]+v[1])*h,s]},hand=(x,y,h,pose,flip,i=1)=>{const a=POSE[pose].a[i],s=flip?-1:1;return[x+s*a[0]*h,y-a[1]*h]};
const OLD={beard:'#ece4d8',hair:'#e2dacd'};
// Eighty, but still in his strength at 120 (Deuteronomy 34:7): salt and pepper. Aaron, 83, is gray.
const GRAY={beard:'#77736f',hair:'#6e6a67'};
const moses=(o,x,y,h,z,p,op={})=>fig(o,x,y,h,z,'#7a3a2e',p,{beard:'#2b2320',hair:'#2b2320',salt:1,cape:'#3c5064',sash:'#d8b070',wind:.4,...op});
const aaron=(o,x,y,h,z,p,op={})=>fig(o,x,y,h,z,'#cfc0a2',p,{...GRAY,sash:'#3a6a8a',cape:'#5a6a4a',wind:.2,...op});
const pharaoh=(o,x,y,h,z,p,op={})=>{fig(o,x,y,h,z,'#e8dcc0',p,{bare:1,hood:'#e0b040',sash:'#3a6aa0',skin:'#8a5a3c',...op});const[X,Y,s]=hp(x,y,h,p,op.flip),[N,M]=hp(x,y,h,p,op.flip,1),r=.058*h;for(let i=0;i<5;i++)o.tone(`M${X-s*r*1.300} ${Y-r*.3+i*r*.6}L${X-s*r*.35} ${Y+i*r*.6}`,'#24467e',.85,r*.24);o.put(`M${X+s*r*.75} ${Y-r*.9}q${s*r*.6} ${-r*.2} ${s*r*.3} ${-r*.9}`,'#ffd86a',z,{lw:r*.32,s:1});o.put(`M${N-.10*h} ${M-.005*h}Q${N} ${M+.045*h} ${N+.10*h} ${M-.005*h}L${N+.085*h} ${M+.05*h}Q${N} ${M+.10*h} ${N-.085*h} ${M+.05*h}Z`,'#2f8296',z,{s:1});o.tone(`M${N-.09*h} ${M+.03*h}Q${N} ${M+.08*h} ${N+.09*h} ${M+.03*h}`,'#e8b848',.9,.014*h)};
const guard=(o,x,y,h,z,p,op={})=>fig(o,x,y,h,z,'#d6c8a6',p,{bare:1,hair:'#0e0b0d',skin:'#7a4e34',sash:'#a8442f',...op});
const lady=(o,x,y,h,z,p,op={})=>fig(o,x,y,h,z,'#f0e4ca',p,{veil:'#0d0a0c',hair:'#0d0a0c',skin:'#94643f',sash:'#e0b040',...op});
const line=(o,a,b,c,w,z)=>{o.put(`M${a.join(' ')}L${b.join(' ')}`,'#140c08',z,{lw:w+2,s:1});o.put(`M${a.join(' ')}L${b.join(' ')}`,c,z+.001,{lw:w,s:1})};
const whip=(o,x,y,s,z,l=60)=>o.put(`M${x} ${y}C${x-s*l*.5} ${y-l*.7} ${x+s*l*.5} ${y-l*.9} ${x+s*l*.9} ${y-l*.2}S${x+s*l*1.100} ${y+l*.7} ${x+s*l*1.500} ${y+l*.55}`,'#1c100a',z,{lw:2.200,s:1});
const babe=(o,x,y,s,z,cry)=>o.at(x,y,s,0,()=>{o.put('M-17 5C-19 -8 -6 -14 8 -10C20 -6 20 8 8 12C-4 14 -15 12 -17 5Z','#f6ead2',z,{s:1});o.tone('M-12 6C-4 -4 4 -4 12 6','#a8906a',.7,1.600);o.put('M13 -9m-8 0a8 8 0 1 0 16 0a8 8 0 1 0 -16 0','#a06a46',z+.002,{s:1});o.put('M5 -11C5 -20 21 -20 21 -11C16 -15 10 -15 5 -11Z','#1c100a',z+.003,{s:1});o.tone('M9 -8l3 1M18 -8l-3 1','#1a0e08',1,1.300);cry?o.put('M13.500 -4m-2.600 0a2.600 2.200 0 1 0 5.200 0a2.600 2.200 0 1 0 -5.200 0','#5a1a16',z+.004,{s:1}):o.tone('M11.500 -4.500q2 1 4 0','#5a2a1a',.9,1)});
const reeds=(o,x0,x1,n,h,z,seed,y=440,c='#22301e')=>{const R=rng(seed);for(let i=0;i<n;i++){const x=x0+R()*(x1-x0),l=h*(.55+R()*.5),b=(R()-.4)*26;o.put(`M${x} ${y}Q${x+b*.2} ${y-l*.6} ${x+b} ${y-l}`,i%3?c:'#3c4e2a',z+R()*.02,{lw:1.600+R()*1.500,s:1});if(i%3===0)o.put(`M${x+b*.96} ${y-l*.97}l${b*.05} ${-13}`,'#6a4224',z+.02,{lw:5,s:1})}};
const horse=(o,x,y,h,z,c,{flip,rot=0}={})=>o.at(x,y,h,flip?-rot:rot,()=>{const m=flip?-1:1,q=p=>p.replace(/(-?[\d.]+),(-?[\d.]+)/g,(_,a,b)=>`${m*a} ${-b}`);o.put(q('M-.42,.50L-.44,.26L-.50,0M-.30,.48L-.30,.24L-.26,0M.30,.50L.38,.30L.32,.06M.42,.52L.54,.34L.62,.12'),c,z,{lw:.07,s:1});o.put(q('M-.54,.86C-.74,.80 -.70,.50 -.82,.34'),'#120c0a',z,{lw:.07,s:1});o.put(q('M-.52,.88C-.30,1.0 .20,.90 .46,.98C.62,.86 .58,.58 .40,.50C.10,.42 -.24,.44 -.42,.50C-.60,.58 -.64,.78 -.52,.88Z'),c,z,{s:1});o.put(q('M.28,.92C.44,1.14 .52,1.34 .64,1.46L.70,1.58L.77,1.46L1.00,1.22C1.02,1.12 .94,1.08 .86,1.12L.74,1.20C.68,1.06 .62,.86 .52,.70Z'),c,z,{s:1});o.put(q('M.32,1.00C.44,1.26 .52,1.42 .66,1.50'),'#120c0a',z,{lw:.08,s:1})});
const wheel=(o,x,y,r,z,sq=1,rot=0)=>o.at(x,y,1,rot,()=>{const e=(a,b)=>`M${-a} 0a${a} ${b} 0 1 0 ${2*a} 0a${a} ${b} 0 1 0 ${-2*a} 0`;o.put(e(r*sq,r),'#1c100a',z,{lw:r*.24,s:1});o.put(e(r*sq,r),'#b8763a',z+.001,{lw:r*.13,s:1});for(let i=0;i<6;i++){const a=i*1.047+.3;o.put(`M0 0L${Math.cos(a)*r*sq} ${Math.sin(a)*r}`,'#a8682f',z+.001,{lw:r*.09,s:1})}o.put(e(r*.16*sq,r*.16),'#e0b050',z+.002,{s:1})});
const chariot=(o,x,y,s,z,{flip,tilt=0,nowheel,man,horses=1,rear=0}={})=>{const m=flip?-1:1;if(horses)horse(o,x+m*s*1.250,y,s*.86,z-.002,'#3a2620',{flip,rot:-rear});o.put(`M${x+m*s*.25} ${y-s*.42}L${x+m*s*1.150} ${y-s*.66}`,'#6a4424',z,{lw:s*.05,s:1});o.at(x,y-s*.34,s,m*tilt,()=>{if(man)guard(o,-m*.05,.02,1,z,man,{flip});o.put(`M${-m*.34} .02V-.40C${-m*.10} -.44 ${m*.16} -.56 ${m*.34} -.62C${m*.44} -.40 ${m*.40} -.10 ${m*.30} .02Z`,{y:[-.6,0],c:['#d8963a','#7a3a22']},z+.002,{s:1});o.tone(`M${-m*.30} -.10H${m*.34}M${-m*.30} -.26H${m*.38}`,'#ffd888',.7,.03)});if(!nowheel)wheel(o,x-m*s*.06,y-s*.30,s*.30,z+.004)};
const frog=(o,x,y,s,z,f,c='#4e7a34')=>o.at(x,y,s,0,()=>{const m=f?-1:1,q=d=>d.replace(/(-?[\d.]+),(-?[\d.]+)/g,(_,a,b)=>`${m*a} ${b}`);o.put(q('M-.5,0C-.55,-.35 -.2,-.62 .15,-.6C.42,-.62 .62,-.42 .55,-.22C.4,-.08 .1,0 -.5,0Z'),{y:[-.65,0],c:['#8ab04a',c]},z,{s:1});o.put(q('M-.46,0C-.66,-.30 -.30,-.46 -.10,-.16L-.02,0Z'),'#35582a',z+.001,{s:1});o.put(q('M.28,-.14L.34,0H.50'),'#35582a',z+.001,{lw:.09,s:1});o.put(q('M.28,-.60h.01'),'#8ab04a',z+.001,{lw:.24,s:1});o.put(q('M.30,-.61h.01'),'#120c08',z+.002,{lw:.12,s:1})});
const locust=(o,x,y,s,z,f,a=0)=>o.at(x,y,s,a,()=>{const m=f?-1:1,q=d=>d.replace(/(-?[\d.]+),(-?[\d.]+)/g,(_,a,b)=>`${m*a} ${b}`);o.put(q('M.2,.04L.24,.22M.34,.02L.42,.20'),'#5a3a18',z,{lw:.04,s:1});o.put(q('M-.5,-.05C-.3,-.18 .25,-.22 .42,-.18C.52,-.22 .60,-.12 .54,0C.46,.08 .3,.07 .2,.05C-.1,.07 -.35,.04 -.5,-.05Z'),{y:[-.2,.08],c:['#d8a048','#7a4e20']},z,{s:1});o.put(q('M.22,-.17C-.1,-.32 -.5,-.22 -.74,-.02C-.4,0 0,-.02 .22,-.06Z'),'#9a7434',z+.001,{s:1});for(let i=0;i<4;i++)o.tone(q(`M${.1-i*.16},${-.18+i*.02}L${-.1-i*.16},-.05`),'#4a2e10',.6,.02);o.put(q('M.02,.0L-.22,-.40L-.48,.20'),'#8a5a24',z+.002,{lw:.06,s:1});o.put(q('M.50,-.14L.72,-.34'),'#5a3a18',z,{lw:.022,s:1});o.put(q('M.47,-.11h.01'),'#1a0c08',z+.003,{lw:.09,s:1})});
const tablet=(o,x,y,s,r,z,{lit=0}={})=>o.at(x,y,s,r,()=>{o.put('M-.32 0V-.74C-.32 -1.0 .32 -1.0 .32 -.74V0Z',{x:[-.32,.32],c:['#b8aca0','#7a7068','#4e4642']},z,{s:1});const R=rng((x*7+y)|0);for(let i=0;i<5;i++)for(let k=0;k<4;k++){const a=-.22+k*.145,b=-.70+i*.145,d=['m0 .045h.085m-.045 -.05v.1','h.07v.04h-.07m.07 0v.06','m.015 0v.1m0 -.08h.055m-.055 .035h.055','m0 .05a.036 .036 0 1 0 .072 0a.036 .036 0 1 0 -.072 0','l.035 .045l.035 -.045m-.035 .045v.055','m.07 0l-.06 .05l.06 .05'][Math.floor(R()*6)];lit?o.put(`M${a} ${b}${d}`,'#fff4c8',z+.002,{lw:.022,l:.98}):o.tone(`M${a} ${b}${d}`,'#2a2220',.8,.02)}});
const cherub=(o,x,y,s,z,f,c={y:[-1.300,0],c:['#ffe9a0','#e0a038','#8a5420']})=>o.at(x,y,s,0,()=>{const m=f?-1:1,q=d=>d.replace(/(-?[\d.]+),(-?[\d.]+)/g,(_,a,b)=>`${m*a} ${b}`);o.put(q('M-.06,-.34C-.34,-.62 -.30,-1.06 .30,-1.30C.62,-1.38 .84,-1.30 1.0,-1.18C.70,-1.14 .46,-1.0 .32,-.78C.20,-.58 .10,-.42 .0,-.30Z'),c,z,{s:1});for(let i=0;i<6;i++)o.tone(q(`M${-.02+i*.03},${-.40-i*.09}C${.0+i*.06},${-.70-i*.07} ${.24+i*.07},${-1.0-i*.03} ${.52+i*.07},${-1.22+i*.01}`),'#7a4a18',.55,.018);o.put(q('M-.20,0C-.24,-.20 -.16,-.44 .0,-.52C.12,-.50 .18,-.36 .16,-.20C.22,-.12 .28,-.06 .28,0Z'),c,z+.002,{s:1});o.put(q('M.10,-.58h.01'),'#ffdc80',z+.003,{lw:.18,s:1});o.put(q('M.06,-.36L.26,-.30L.34,-.40'),'#f0bc50',z+.003,{lw:.07,s:1})});
const arkBox=(o,x,y,s,z,{poles=1,glow=1}={})=>{o.at(x,y,s,0,()=>{const g={x:[-.5,.5],c:['#8a5420','#ffd870','#e0a038','#7a4418']};if(poles)o.put('M-.92 -.12H.92','#5a3414',z-.002,{lw:.06,s:1}),o.put('M-.92 -.125H.92','#e8b04a',z-.001,{lw:.035,s:1});o.put('M-.5 0V-.5H.5V0Z',g,z,{s:1});o.tone('M-.44 -.06H.44V-.40H-.44ZM-.44 -.40L-.40 -.36M.44 -.40L.40 -.36','#6a3c14',.8,.02);for(let i=0;i<7;i++)o.tone(`M${-.36+i*.12} -.23m-.035 0a.035 .06 0 1 0 .07 0a.035 .06 0 1 0 -.07 0`,'#6a3c14',.7,.015);o.put('M-.55 -.49V-.57H.55V-.49Z','#ffe08a',z+.002,{s:1});for(const k of[-.42,.42])o.put(`M${k} -.12h.01`,'#fff0b0',z+.003,{lw:.09,s:1})});cherub(o,x-s*.36,y-s*.57,s*.40,z+.004,0);cherub(o,x+s*.36,y-s*.57,s*.40,z+.004,1);if(glow){puff(o,x,y-s*.80,s*.36,'#fff4d0',.8);o.put(`M${x} ${y-s*.80}h.1`,'#fffdf0',z+.01,{lw:s*.10,l:1})}};
const HL='M60 384C48 376 46 350 58 340C66 333 78 331 86 331C90 326 95 319 99 319C101 322 102 326 105 326C108 324 111 325 113 328C116 325 121 326 122 331L125 317C129 315 133 317 133 321L131 338C142 326 164 314 184 316C204 318 218 326 236 332C262 340 286 344 304 342C311 336 313 316 321 309C330 305 342 311 344 322C347 342 347 364 346 384Z';
const mummy=(o,x,y,s,z)=>o.at(x-200*s,y-384*s,s,0,()=>{o.put(HL,{y:[308,384],c:['#f0c060','#c08a34','#6a4218']},z,{s:1});o.put('M60 384C48 376 46 350 58 340C66 333 78 331 85 331C82 338 84 346 92 350C104 356 118 356 124 366C126 374 122 380 120 384Z','#1e3a62',z+.001,{s:1});for(let i=0;i<4;i++)o.tone(`M${134+i*7} ${338-i*4.500}C${142+i*7} 352 ${142+i*7} 370 ${138+i*7} 384`,['#a8442f','#2e6a80','#f0dca0','#1e3a62'][i],.95,4.500);for(const q of[228,262,296])o.tone(`M${q} ${q<240?331:q<280?339:343}V384`,'#a8442f',.9,6)});
// blood brushed on a door frame, and the frame itself
const doorway=(o,x,y,w,h,f,z,{blood=1,c=['#a8764e','#5a3826'],inn='#ffc070',seed=3}={})=>{const R=rng(seed);o.put(`M${x-w/2} ${y}V${y-h}H${x+w/2}V${y}Z`,{y:[y-h,y],c:[inn,'#e08a3c']},z,{l:.97});o.put(`M${x-w/2-f} ${y}V${y-h-f}H${x+w/2+f}V${y}H${x+w/2}V${y-h}H${x-w/2}V${y}Z`,{y:[y-h,y],c},z+.01,{s:1});for(let i=0;i<5;i++)o.tone(`M${x-w/2-f*(.2+i*.15)} ${y}V${y-h}M${x+w/2+f*(.2+i*.15)} ${y}V${y-h}`,'#2a1810',.35,.8);
  if(blood){const L=x-w/2-f/2,Q=x+w/2+f/2,T=y-h-f/2,C=['#7a080d','#9a0e13','#b81a1c','#8a0a10'];
    // brushed on with hyssop: ragged strokes laid over each other, thin at the ends, a few runs
    const st=(a,b,c2,d,n)=>{const X=c2-a,Y=d-b,l=Math.hypot(X,Y),nx=-Y/l,ny=X/l;for(let i=0;i<n;i++){const k=(R()-.5)*f*.86,s=R()*.16-.03,e=1-R()*.18+.03,bow=(R()-.5)*f*.30,lw=f*(.05+R()*.14);o.put(`M${a+X*s+nx*k} ${b+Y*s+ny*k}Q${a+X*.5+nx*(k+bow)} ${b+Y*.5+ny*(k+bow)} ${a+X*e+nx*(k+bow*.3)} ${b+Y*e+ny*(k+bow*.3)}`,C[i%4],z+.02,{lw,s:1,a:.72+R()*.28})}for(let i=0;i<n*.7;i++){const u=R(),k=(R()-.5)*f*1.150;o.put(`M${a+X*u+nx*k} ${b+Y*u+ny*k}l${X/l*f*(.2+R()*.5)} ${Y/l*f*(.2+R()*.5)}`,C[i%4],z+.021,{lw:f*.035,s:1})}};
    const n=w>60?16:8;st(L,T-f*.2,L,y-h*.10,n);st(Q,T-f*.2,Q,y-h*.16,n);st(L,T,L,y-h*.55,n>>1);st(Q,T,Q,y-h*.60,n>>1);st(L-f*.3,T,Q+f*.3,T,n+4);
    for(const[a,b,l]of w>60?[[L-f*.2,y-h*.30,.9],[Q+f*.1,y-h*.34,1],[x-w*.22,T+f*.4,.9],[x+w*.31,T+f*.4,.6]]:[[L,y-h*.36,.8],[Q,y-h*.42,.6]])o.put(`M${a} ${b}q${f*.03} ${f*l*.5} 0 ${f*l}`,C[1],z+.022,{lw:f*.09,s:1})}};


// ---- Exodus 1 to 15
add('slaves','EXO.1',"Pharaoh works them to the bone. Then he orders every newborn son thrown into the river (1:13-22)",'fire',[.72,.50],'embers',o=>{const R=rng(3);
  o.put(ridge(322,10,17).d,'#8a3a28',.1);pyramid(o,366,326,130,74,.11,['#a84a30','#5a241e']);ground(o,352,GR.red,.44,23);
  // the works, still going
  o.at(-6,122,.62,0,()=>{altar(o,324,388,190,126,.30,{c:['#8a4a34','#43241f']});o.put('M8 392L230 262V392Z',{y:[262,392],c:['#7a4030','#3a1e1a']},.32);const Y=x=>392-(x-8)*.5856;o.at(74,Y(74),1,-.53,()=>o.put('M-34 0V-44H34V0Z',{y:[-44,0],c:['#b86a48','#5a3026']},.36,{s:1}));line(o,[108,Y(100)-22],[224,Y(224)-34],'#c89a62',2.500,.37);for(let i=0;i<7;i++)fig(o,122+i*16,Y(122+i*16)+2,68+(i%3)*4,.38+i*.004,SK[i%5],'grip',{beard:i%2,bare:1,skin:'#6a4028',sash:'#d8c49a'});guard(o,258,264,92,.40,'strike',{flip:1});const[a,b]=hand(258,264,92,'strike',1,0);whip(o,a,b,-1,.41,46)});
  // the Nile, red in the last light
  water(o,'M262 346H410V440H206C240 412 276 380 262 346Z',[344,440],[.46,.9],['#ff9a5a','#8a3a34','#1c1a28']);for(let i=0;i<16;i++)o.tone(`M${262+R()*140} ${352+R()*70}q14 -3 30 0`,'#ffd8a0',.5,1.500);reeds(o,372,410,16,92,.90,9);
  // other houses, other soldiers
  for(const[x,h]of[[214,58],[166,62]]){o.put(`M${x-30} 388v${-h}h60v${h}Z`,{y:[326,388],c:['#7a4a36','#2e1c1a']},.52);o.put(`M${x-8} 388v-36h16v36Z`,'#ffb050',.525,{l:.97})}guard(o,196,394,78,.56,'reach',{flip:1,torch:1});fig(o,166,396,60,.57,'#7a3a4a','beg',{flip:0,veil:'#c8803a',hair:'#1a100c'});guard(o,238,392,76,.55,'walk',{});
  // one mother
  pool(o,150,420,150,24,'#ff9a50',.6);guard(o,44,424,214,.90,'grip',{});{const x=28,y=218;line(o,[x+2,y+70],[x-2,y-10],'#5a3a24',6,.905);o.flame(x-3,y-14,14,60,1)}
  fig(o,112,428,226,.93,'#3e5a72','beg',{veil:'#c87a3a',hair:'#1a100c',wind:.5});
  guard(o,286,426,238,.95,'storm',{});babe(o,344,296,1.350,.965,1);o.put('M330 312C338 320 352 320 362 312','#7a4e34',.97,{lw:10,s:1});line(o,[276,346],[262,404],'#c8ccd0',4,.955);
  rocks(o,'M-10 440V432L60 428 160 434 214 440Z')},{rays:1});

add('basket','EXO.2',"Pharaoh's daughter opens the basket and the boy cries. His sister watches from the reeds (2:3-6)",'dawn',[.62,.50],'dust',o=>{
  o.put(ridge(316,12,31).d,'#c88a78',.1);city(o,210,410,330,.16,5,{h:54,towers:5,c:['#d8a888','#8a5a54'],lit:0});for(const x of[40,82,120])palm(o,x,344,70+x%30,(x%40)-20,.24,'#4a4a3a',x);
  water(o,'M-10 340H410V440H-10Z',[338,440],[.3,.9],['#ffd8ae','#6aa0a4','#1c4858']);o.put('M410 392C360 384 300 392 262 410C240 420 250 440 250 440H410Z',{y:[388,440],c:['#a8885a','#3a2e24']},.72);
  lady(o,372,404,170,.78,'stand',{flip:1});fig(o,330,404,166,.79,'#d8b48c','stand',{flip:1,veil:'#120c0c',hair:'#120c0c',skin:'#7a4e34',jar:1});
  pool(o,196,404,120,40,'#fff0c8',.9);
  lady(o,262,418,228,.92,'kneel',{flip:1,wind:.2});{const[X,Y]=hp(262,418,228,'kneel',1);o.put(`M${X-14} ${Y-10}Q${X} ${Y-16} ${X+13} ${Y-8}`,'#ffd05a',.93,{lw:4.500,s:1});o.put(`M${X+4} ${Y+17}Q${X+16} ${Y+26} ${X+30} ${Y+20}`,'#2f8296',.93,{lw:7,s:1})}
  o.at(182,408,1.350,0,()=>{o.put('M-38 -14C-52 -40 -30 -58 -6 -54C-14 -40 -24 -26 -38 -14Z',{x:[-50,0],c:['#6a4424','#c8925a']},.93,{s:1});o.put('M-38 -16C-38 -28 38 -28 38 -16C38 -6 -38 -6 -38 -16Z','#2a180e',.931,{s:1})});babe(o,176,384,1.500,.94,1);o.put('M172 376l-10 -14M196 372l6 -15','#a06a46',.942,{lw:6,s:1});
  o.at(182,408,1.350,0,()=>{o.put('M-39 -15C-37 6 -20 15 0 15C20 15 37 6 39 -15C20 -6 -20 -6 -39 -15Z',{x:[-39,39],c:['#8a5a30','#d8a464','#7a4c28']},.95,{s:1});for(let i=0;i<4;i++)o.tone(`M${-36+i*3} ${-8+i*6}C${-18} ${-1+i*6} ${18} ${-1+i*6} ${36-i*3} ${-8+i*6}`,'#4a2c14',.7,1.600);for(let i=0;i<9;i++)o.tone(`M${-30+i*7.500} -10l${(i-4)*-1.500} 22`,'#4a2c14',.45,1.200)});
  reeds(o,-8,120,60,170,.90,7);fig(o,56,426,216,.955,'#8a3a2a','hide',{veil:'#d8903a',hair:'#1a100c'});reeds(o,-8,96,26,84,.965,13);reeds(o,376,410,18,120,.96,9)},{rays:0,cloud:.5});

add('bush','EXO.3','The bush burns and is not burned up. Moses takes off his shoes and hides his face (3:2-6)','night',[.68,.62],'embers',o=>{const R=rng(11);
  o.put(ridge(300,34,17,{f:x=>bump(150,100,112,1.5)(x)+bump(290,60,40,1.6)(x),rough:.6}).d,{y:[170,340],c:['#6a4a4c','#3e3038']},.16);const g=ground(o,372,['#a86a42','#4a2c26','#140c10'],.6,23);pool(o,272,392,180,44,'#ffc070',.95);for(const[x,f]of[[28,1],[60,0],[14,0]])ram(o,x,376,22,.52,'#b0987c',{flip:f});
  const B=[272,398];o.flame(272,392,74,230,1);o.flame(222,390,42,160,.95);o.flame(322,390,42,170,.95);o.flame(272,392,44,250,1);
  const tips=[];for(let i=0;i<20;i++){let x=B[0]+(R()-.5)*16,y=B[1],a=-1.570+(i/19-.5)*2.300,w=6;for(let k=0;k<9;k++){const nx=x+Math.cos(a)*16,ny=y+Math.sin(a)*16;o.put(`M${x} ${y}L${nx} ${ny}`,'#2a140c',.8,{lw:w,s:1});x=nx;y=ny;a+=(R()-.5)*.6;w*=.78;if(k>3)tips.push([x,y])}}
  for(const[x,y]of tips)for(let i=0;i<2;i++)leafAt(o,x+(R()-.5)*22,y+(R()-.5)*20,4+R()*4,R()*6.283,['#7a9a34','#a8b844','#4e7028'][i%3],.82);
  for(let i=0;i<26;i++)o.flame(206+R()*134,384-R()*130,12+R()*12,50+R()*50,.8);
  moses(o,112,418,236,.95,'shield',{cape:'#4a5a6a',wind:.9});line(o,[24,426],[150,414],'#6a4424',5,.93);for(const[x,y]of[[186,420],[204,423]])o.put(`M${x-9} ${y}C${x-6} ${y-7} ${x+6} ${y-7} ${x+9} ${y}ZM${x-3} ${y-5}l4 -8`,'#7a4a28',.955,{lw:2,s:1})
  rocks(o,'M300 440L340 426 410 420V440Z')},{lc:[1,.62,.28],rays:1.6,dark:.3,fog:[.44,.26,.22],s2:[.40,.24,.24]});

add('bricks','EXO.5','No straw, same number of bricks. The Israelite foremen are beaten for it (5:7-14)','day',[.24,.40],'dust',o=>{
  o.put(ridge(312,10,41).d,'#d8a070',.1);pyramid(o,330,322,150,80,.12,['#e0a878','#a06a4c']);const g=ground(o,340,['#c89a5a','#7a5232','#241612'],.5,23);grass(o,g.y,-5,405,260,['#d8b060','#a88040','#e8c878'],.51,.7);
  for(const[x,y,h,f]of[[30,358,70,0],[78,352,62,1],[126,360,74,0],[214,352,62,1],[362,356,68,1],[318,350,60,0],[170,350,58,0]]){fig(o,x,y,h,.54,SK[(x|0)%5],'glean',{flip:f,beard:1});o.put(`M${x+(f?-1:1)*h*.30} ${y-2}l-6 -14M${x+(f?-1:1)*h*.30} ${y-2}l0 -16M${x+(f?-1:1)*h*.30} ${y-2}l6 -14`,'#e8c878',.545,{lw:1.600,s:1})}
  altar(o,52,414,130,70,.80,{c:['#b87850','#5a3424']});altar(o,370,412,110,50,.80,{c:['#b87850','#5a3424']});for(let i=0;i<6;i++)o.put(`M${128+i*30} ${402+(i%2)*10}h22l3 9h-24Z`,'#a86a44',.82,{s:1});
  pool(o,210,414,130,22,'#ffe8b8',.6);fig(o,166,424,206,.93,'#7a4e34','shield',{flip:1,beard:1,hair:'#1a1310',sash:'#d8c49a',skin:'#7a4e34'});o.put('M160 366C172 356 192 360 200 372L232 414C210 424 160 424 140 420Z','#c8b48a',.931,{s:1});for(const k of[0,1,2])o.tone(`M${164+k*5} ${318+k*13}l18 9`,'#b01a18',.95,3.500);
  guard(o,272,424,226,.95,'strike',{flip:1});{const[a,b]=hand(272,424,226,'strike',1,0);line(o,[a+16,b+30],[a-24,b-62],'#6a4020',7,.955)}guard(o,346,422,200,.92,'stand',{flip:1});line(o,[332,424],[326,196],'#7a5030',4,.925);
  rocks(o,'M-10 440V432H410V440Z')},{rays:.9});

add('promise','EXO.6','Moses brings them God\'s promise. They are too crushed to listen (6:6-9)','room',[.50,.36],'dust',o=>{
  room(o,[[148,140,104,216,0]],356,{wall:['#120c0e','#5a3c2e'],floor:['#6a4836','#120b0d']});for(let i=0;i<60;i++)o.tone(`M${R1(i)*400} ${150+R1(i+60)*200}h${14+R1(i)*16}`,'#0c0709',.3,1.300);o.put('M140 134H260V146H140Z','#6a4630',.42,{s:1});pool(o,200,390,150,44,'#ffe0a8',1);
  moses(o,200,372,214,.6,'spread',{wind:0,staff:0});
  const S=[[62,426,214,0,'#4a3a34'],[132,430,196,0,'#3a3a44'],[336,428,216,1,'#4e3630'],[272,432,190,1,'#443e38'],[20,414,180,0,'#33303a'],[388,416,184,1,'#3a3028']];S.forEach(([x,y,h,f,c],i)=>fig(o,x,y,h,.9+i*.004,c,'huddle',{flip:f,beard:i%2,veil:i===3?'#7a4a3a':0,skin:'#6a4430'}));
  for(const x of[96,304])for(let i=0;i<7;i++)o.put(`M${x-20+i*7} ${424+(i%2)*2}m-4 0a4 2.600 0 1 0 8 0a4 2.600 0 1 0 -8 0`,'#8a8488',.96,{lw:1.700,s:1})},{rays:2.2,lc:[1,.84,.54]});

add('blood','EXO.7','The rod strikes the Nile and it turns to blood, with Pharaoh watching (7:20-21)','dusk',[.70,.47],'dust',o=>{
  o.put(ridge(312,8,41).d,'#b8684c',.1);pyramid(o,250,320,120,70,.12,['#d88a5e','#8a4a3c']);
  water(o,'M-10 322H410V440H-10Z',[320,440],[.2,.95],['#ffb884','#5a8a90','#143844']);o.put('M190 404C120 384 60 352 -10 346V440H410V336C340 326 250 324 210 334C240 352 236 380 190 404Z',{y:[324,440],c:['#ff7050','#b01820','#4a060c']},{y:[324,440],d:[.2,.95]},{w:1});for(let i=0;i<26;i++){const y=346+R1(i)*84;o.tone(`M${R1(i+30)*400} ${y}q${18+R1(i)*20} -3 ${40+R1(i)*40} 0`,i%2?'#ff9a78':'#2a0408',.45,1+R1(i+9)*2.500)}
  for(const[x,y,s,r]of[[236,392,1.200,.1],[292,416,1.500,-.2],[176,424,1.300,.2],[338,398,1,.3],[258,358,.8,0],[110,366,.8,-.1]])o.at(x,y,s,r,()=>{o.put('M-16 0C-8 -9 8 -9 14 -1L24 -8V8L14 2C8 8 -8 8 -16 0Z','#e8dcc8',.9,{s:1});o.tone('M-10 -2h.1','#1a0808',1,2.500);o.tone('M-2 -5q3 5 0 9','#8a7a70',.8,1.200)});
  // the quay
  o.put('M296 440V348H410V440Z',{y:[348,440],c:['#c08a60','#4a2c26']},.6);for(let i=0;i<14;i++)o.tone(`M${300+(i%4)*28+(i%2)*10} ${358+(i>>2)*20}h24v16`,'#2a1610',.4,1.300);pharaoh(o,340,350,150,.64,'recoil',{flip:1});guard(o,388,350,140,.62,'stand',{flip:1});line(o,[378,350],[376,196],'#8a5a34',2.500,.63);
  // the brothers
  o.put('M-10 440V392C40 384 120 388 158 408C170 420 160 440 160 440Z',{y:[388,440],c:['#7a4c36','#1a0e10']},.90);moses(o,40,416,214,.93,'reach',{cape:'#3c5064'});aaron(o,104,420,218,.95,'grip',{});line(o,[176,262],[206,408],'#7a4c26',6,.955);{const R=rng(4);for(let i=0;i<40;i++){const a=-R()*3.140,q=8+R()*34;o.put(`M${206+Math.cos(a)*q} ${404+Math.sin(a)*q*.8}h.1`,'#e8402c',.956,{lw:2+R()*3,s:1})}}},{rays:.9});

add('frogs','EXO.8',"Frogs come up into Pharaoh's bedroom and onto his bed, and the flies are right behind them (8:3, 8:24)",'room',[.80,.36],'frogs',o=>{const R=rng(21);
  o.put('M282 180H362V322H282Z','#0a1a2c',0,{only:1});room(o,[[282,130,80,170,30]],352,{wall:['#0c1218','#2e3a44'],floor:['#38464a','#0a0e12']});for(const x of[22,238])pillar(o,x,362,96,36,.5,{c:['#7a8a86','#2e3a40']});pool(o,300,392,140,40,'#c8e4f0',.7);
  // the bed
  o.put('M20 418V372H300V418Z',{y:[372,418],c:['#d8a848','#4a2c14']},.80,{s:1});for(const x of[28,292])o.put(`M${x} 424V330`,'#b8863a',.80,{lw:10,s:1});o.put('M20 376C80 358 240 358 302 376V396H20Z','#dfe6e2',.82,{s:1});
  pharaoh(o,150,402,268,.88,'fright',{});o.put('M170 372C200 350 262 352 296 374C300 392 280 402 240 402H176C160 396 158 382 170 372Z','#8a2a3a',.90,{s:1});for(let i=0;i<4;i++)o.tone(`M${186+i*26} 372q8 12 2 28`,'#3a0c16',.6,2);},{s0:[.16,.28,.42],s1:[.22,.36,.50],s2:[.30,.46,.58],lc:[.72,.88,1],rays:1.5,fog:[.14,.22,.28]});

add('hail','EXO.9','Moses lifts his rod. Hail smashes Egypt, and fire runs along the ground (9:23-25)','storm',[.62,.22],'rain',o=>{const R=rng(7);
  pyramid(o,318,340,190,112,.12,['#6a6a68','#33383e']);pyramid(o,216,340,90,54,.11,['#5e6062','#2e3338']);o.put(ridge(338,8,9).d,'#3a3a34',.2);city(o,10,150,346,.22,4,{h:36,c:['#5a4a44','#2a2426'],lit:.1,towers:2});const g=ground(o,362,['#6a5034','#2e221c','#0c0a0c'],.5,23);
  const bolt=(x,y,X,Y,w,sd)=>{const q=rng(sd);let d=`M${x} ${y}`,n=9;for(let i=1;i<=n;i++){const u=i/n;d+=`L${x+(X-x)*u+(q()-.5)*26*(i<n)} ${y+(Y-y)*u}`;if(i%3===0)o.put(`M${x+(X-x)*u} ${y+(Y-y)*u}l${(q()-.5)*60} ${20+q()*24}l${(q()-.5)*20} ${14+q()*14}`,'#fff6e0',.4,{lw:1.200,l:.97})}o.put(d,'#ffffff',.4,{lw:w,l:1})};bolt(250,60,288,366,4,3);bolt(352,80,374,360,2.600,5);bolt(176,110,196,356,2,8);
  // fire along the ground
  for(let i=0;i<20;i++)o.flame(166+i*13,376+Math.sin(i)*6+i*.6,13+R()*8,46+R()*60,1);for(let i=0;i<10;i++)o.flame(280+R()*40,370,14,60+R()*34,.6);pool(o,290,384,150,26,'#ffa050',.9);
  // broken trees, a man running
  for(const[x,y,s]of[[214,392,1],[372,398,1.200]])o.at(x,y,s,0,()=>{o.put('M-7 0L-6 -52L-10 -66L-3 -58L0 -74L4 -58L9 -68L6 -50L8 0Z','#1c120e',.7,{s:1});o.put('M4 -46L52 -22L62 -4M36 -30L48 -44M50 -23L70 -26','#1c120e',.7,{lw:6,s:1})});guard(o,322,408,120,.74,'run',{});
  // hail
  for(let i=0;i<420;i++){const x=R()*430,y=110+R()*300,l=6+R()*14,w=.8+R()*2.200;o.put(`M${x} ${y}l${-l*.24} ${l}`,'#eef6fa',.9,{lw:w,only:1,a:.4+R()*.5})}for(let i=0;i<170;i++){const x=R()*400,y=370+R()*62,r=1.500+R()*4;o.put(`M${x-r} ${y}a${r} ${r*.8} 0 1 0 ${2*r} 0a${r} ${r*.8} 0 1 0 ${-2*r} 0`,['#eef4f6','#b8c8d0'][i%2],.86,{s:1})}
  moses(o,92,424,226,.95,'lift',{wind:1.400});{const[a,b]=hand(92,424,226,'lift',0);line(o,[a-20,b+86],[a+16,b-70],'#8a5a30',6,.955)}rocks(o,'M-10 440V416L30 410 80 424 160 432V440Z')},{rays:1.5,lc:[.95,.94,.86]});

add('locusts','EXO.10',"Locusts blot out the sun. Then the dark comes down, and only Israel's windows have light (10:13-15, 10:21-23)",'fire',[.20,.47],'locusts',o=>{const R=rng(9);
  o.put(ridge(330,8,9).d,'#6a4424',.12);const g=ground(o,352,['#7a5a30','#3a2618','#0e090a'],.5,23);for(let i=0;i<8;i++){const x=8+i*17,h=22+R1(i)*20;o.put(`M${x} 358v${-h}h15v${h}Z`,{y:[330,358],c:['#8a5a3c','#3e2820']},.3,{s:1});o.put(`M${x+5} ${358-h*.6}h5v7h-5Z`,'#ffd890',.31,{l:.99})}pool(o,70,366,90,14,'#ffd090',.7);
  for(let i=0;i<120;i++){const x=R()*410,y=362+R()*60,h=14+R()*26*(y-350)/40;o.put(`M${x} ${y}q${R()*4-2} ${-h*.6} ${R()*8-4} ${-h}`,'#4a3018',.55+(y-362)/60*.3,{lw:1.600,s:1})}
  // the swarm, rolling in from the right
  for(let i=0;i<70;i++){const u=R(),x=430-u*330,y=120+R()*200*(1-u*.4)+u*30;puff(o,x,y,40+R()*50,['#1a0f0a','#2c1a0e','#120a08'][i%3],.42)}
  for(let i=0;i<1300;i++){const u=Math.pow(R(),.72),x=425-u*400*(1),e=.5+.5*Math.sin(x*.03+2),y=96+R()*(262-60*u)+Math.sin(x*.02)*16,s=1+R()*R()*2.200;if(R()<u*u*.8)continue;o.put(`M${x} ${y}l${-s*1.900} ${-s*.4}m${s*.9} ${s*.1}l${s*.5} ${-s*.9}`,['#0e0806','#2a180c','#6a4418'][i%3],.35+R()*.5,{lw:s*.42,s:1})}
  fig(o,196,410,150,.80,'#c8b48c','run',{flip:1,bare:1,hair:'#120c0c',skin:'#6e4630'});line(o,[168,300],[150,286],'#c8b48c',9,.805);
  // close ones on the bare stalks
  for(const[x,b]of[[306,-20],[352,18],[262,8],[386,-12]]){o.put(`M${x} 440Q${x+b*.3} 360 ${x+b} 268`,'#3a2412',.93,{lw:5,s:1});o.put(`M${x+b*.5} 340l${b>0?18:-18} -18`,'#3a2412',.93,{lw:3,s:1})}},{s0:[.05,.04,.04],s1:[.30,.17,.07],s2:[.96,.55,.18],lc:[1,.60,.22],fog:[.62,.36,.14],rays:.9,cloud:.6,wind:2,disc:1});

add('lastplague','EXO.11',"Moses gives the last warning and walks out in anger. Pharaoh's hand is on his own firstborn son (11:4-8)",'room',[.20,.33],'dust',o=>{
  room(o,[[22,112,118,244,0]],356,{wall:['#0c0a10','#3a2a2a'],floor:['#4a3630','#0c080b']});moon(o,80,142,15);for(const x of[172,384])pillar(o,x,366,92,38,.5,{c:['#a8784e','#4a3028']});pool(o,90,396,130,36,'#c8d8f0',.8);
  // throne and dais
  o.put('M206 396V376H410V396ZM190 414V396H410V414Z',{y:[376,414],c:['#8a5e3c','#3a2418']},.6,{s:1});o.put('M284 378V228C284 214 344 214 344 228V378Z',{x:[284,344],c:['#7a4a1c','#e8b448','#7a4a1c']},.62,{s:1});for(let i=0;i<5;i++)o.tone(`M290 ${240+i*24}H338`,['#2e6a80','#a8442f'][i%2],.8,4);o.put('M266 378V322H346V378Z',{y:[322,378],c:['#d8a040','#6a4018']},.64,{s:1});
  for(const x of[214,364]){o.put(`M${x} 396V318`,'#8a5a2a',.65,{lw:5,s:1});o.put(`M${x-11} 318h22l-6 9h-10Z`,'#d8a040',.65,{s:1});o.flame(x,317,10,40,1)}pool(o,290,392,110,24,'#ffb060',.7);
  pharaoh(o,312,380,206,.72,'throne',{flip:1});
  // the boy
  fig(o,246,384,122,.76,'#efe4cc','stand',{flip:1,bare:1,skin:'#94643f',hair:'#100b0d',sash:'#e0b040'});{const[X,Y]=hp(246,384,122,'stand',1);o.put(`M${X+5} ${Y-2}q6 12 1 24`,'#100b0d',.765,{lw:4,s:1})}{const[a,b]=hand(312,380,206,'throne',1);o.put(`M286 ${b-6}L${a+2} ${b+8}`,'#8a5a3c',.77,{lw:11,s:1})}
  moses(o,104,426,238,.95,'storm',{flip:1,wind:1.200,cape:'#33485c'});{const[a,b]=hand(104,426,238,'storm',1);line(o,[a+6,b-62],[a-14,426],'#6a4424',6,.955)}},{s0:[.05,.10,.22],s1:[.10,.18,.32],s2:[.20,.30,.44],lc:[.74,.86,1],rays:1.5,fog:[.12,.14,.22]});

add('passover','EXO.12','Blood on the lintel and both doorposts. When I see the blood, I will pass over you (12:7, 12:13, 12:22)','night',[.50,.60],'dust',o=>{
  moon(o,352,96,13);for(let i=0;i<26;i++)puff(o,R1(i)*400,150+R1(i+30)*60,40+R1(i+9)*40,['#05070e','#0c0f1a'][i%2],.4);
  // the street: every house marked
  const wall=(x0,x1,y,h,z,c)=>{o.put(`M${x0} ${y}V${y-h}H${x1}V${y}Z`,{y:[y-h,y],c},z);for(let i=0;i<(x1-x0)*h/420;i++)o.tone(`M${x0+R1(i+x1)*(x1-x0-16)} ${y-h+6+R1(i+h)*(h-10)}h${8+R1(i)*10}`,'#0c0709',.4,1.300);o.put(`M${x0-4} ${y-h}h${x1-x0+8}v-7h${-(x1-x0+8)}Z`,c[0],z+.005,{s:1})};
  wall(-10,72,372,120,.40,['#5a4038','#2e2020']);doorway(o,38,372,30,68,8,.41,{seed:5});wall(330,410,372,128,.40,['#5a4038','#2e2020']);doorway(o,364,372,32,72,8,.41,{seed:6});
  ground(o,378,['#5a4236','#241820','#0c090d'],.46,23);wall(64,340,404,226,.60,['#8a6248','#4a3028']);for(let i=0;i<9;i++)o.put(`M${82+i*30} 178v-12`,'#4a2e1c',.61,{lw:7,s:1});
  doorway(o,196,404,112,170,25,.62,{c:['#9a6c46','#5e3c28'],seed:3});pool(o,196,420,150,26,'#ffc070',.95);
  // the family inside, dressed to leave
  for(const[x,h,c,p,f]of[[166,118,'#5a3a30','hold',0],[226,132,'#3a4456','stand',1]])fig(o,x,402,h,.64,c,p,{flip:f,veil:x<200?'#a8503a':0,beard:x>200,staff:x>200});fig(o,196,408,92,.66,'#c8763c','stand',{hair:'#1a100c'});
  // the father, hyssop in the basin and on the post
  fig(o,304,424,214,.95,'#3e4a5c','lift',{flip:1,beard:1,wind:.2,sash:'#d8b070',cape:'#6a3a30'});{const[a,b]=hand(304,424,214,'lift',1);for(let i=0;i<9;i++)o.put(`M${a} ${b}Q${a-6+(i-4)*1.500} ${b-12} ${a-12+(i-4)*4} ${b-20-(i%3)*4}`,i%2?'#5a7a3a':'#3e5a2a',.955,{lw:2.400,s:1});for(let i=0;i<6;i++)o.put(`M${a-14+(i-3)*4} ${b-20-(i%3)*4}h.1`,'#c41a1c',.957,{lw:4.500,s:1})}
  o.put('M246 414C246 428 286 428 286 414Z','#8a5a38',.96,{s:1});o.put('M246 414a20 5 0 1 0 40 0a20 5 0 1 0 -40 0','#a80f14',.961,{s:1});rocks(o,'M-10 440V430L80 426 200 436 410 432V440Z')},{lc:[1,.70,.36],rays:.6,dark:.2,fog:[.20,.18,.26]});

add('leaving','EXO.13',"Out of Egypt at night behind a pillar of fire, carrying Joseph's bones as promised (13:19-21)",'night',[.50,.46],'embers',o=>{const R=rng(5);
  o.put(ridge(308,26,17,{f:x=>bump(40,90,50)(x)+bump(370,90,56)(x),rough:.6}).d,'#4a3440',.12);const g=ground(o,322,['#b87440','#5a3426','#140c10'],.3,23);pool(o,200,330,220,40,'#ffc878',1);
  o.flame(200,326,40,290,1);o.flame(200,326,24,285,1);o.put('M193 326C186 230 196 120 200 40C204 120 214 230 207 326Z','#fff4d0',.29,{l:1});
  // everyone, walking toward it
  const ps=[];for(let i=0;i<230;i++)ps.push(Math.pow(R(),1.300));ps.sort((a,b)=>a-b);for(const u of ps){const y=328+u*62,h=9+u*50,w=34+u*230,x=200+(R()-.5)*2*w;if(Math.abs(x-200)<8+u*4&&u<.2)continue;person(o,x,y,h*(R()<.2?.62:1),.32+u*.42,['#3a2620','#4e3428','#2e2a36','#5a3c2c'][Math.floor(R()*4)],{staff:R()<.2,pack:R()<.35?'#7a5636':0,flip:R()<.5})}for(let i=0;i<7;i++)ram(o,30+i*58,392,22,.76,'#a8906e',{flip:i%2});
  // Joseph, going home
  for(const[x,f]of[[78,0],[136,1],[268,0],[330,1]])fig(o,x,410,132,.84,DK[x%5],'carry',{hood:'#4a3630',beard:1});o.put('M30 292H376','#1a0f0a',.90,{lw:9,s:1});o.put('M30 291H376','#9a6636',.902,{lw:6,s:1});o.put('M84 290V282H322V290Z','#8a5a30',.905,{s:1});mummy(o,203,284,.82,.91);
  for(const[x,f,c]of[[60,0,'#5a3a34'],[172,0,'#3a4454'],[238,0,'#4e4030'],[352,0,'#5e3630']])fig(o,x,430,162,.95,c,'carry',{beard:x%4?1:'#d8d0c4',wind:.4});rocks(o,'M-10 440V436H410V440Z')},{lc:[1,.66,.32],rays:1.1,dark:.2,fog:[.46,.26,.20],s2:[.34,.20,.22]});

add('crossing','EXO.14','Walls of water, dry ground, and a pillar of fire between Israel and the chariots (14:19-25)','dusk',[.5,.50],'embers',o=>{const R=rng(5),vx=200,vy=262,E=66;
  // Egypt, beyond the fire
  o.put(`M${vx-E} 262H${vx+E}L${vx+E+30} 300H${vx-E-30}Z`,'#8a5236',.10);for(let i=0;i<26;i++)o.put(`M${vx-E+R()*E*2} ${262+R()*8}v-${10+R()*9}`,'#2a1410',.11,{lw:1,s:1});for(const[x,s,f,t,n,r]of[[142,22,0,.30,1,.5],[174,19,0,0,0,.2],[232,20,1,-.05,0,.1],[262,23,1,.35,1,.55]])chariot(o,x,282,s,.13,{flip:f,tilt:t,nowheel:n,rear:r,man:'raise'});wheel(o,158,290,7,.14,.7,.4);wheel(o,246,292,7.500,.14,.6,-.5);
  for(const s of[-1,1]){const X=v=>vx+s*v,top=[],bot=[];for(let i=0;i<=40;i++){const u=i/40,x=E+4+u*u*150;top.push([X(x),vy-26-Math.pow(u,1.150)*150+(R()-.5)*7*u-Math.sin(u*9)*5*u]);bot.push([X(E+u*u*168),vy+14+Math.pow(u,1.500)*166])}
    const d='M'+top.map(q=>q.join(' ')).join('L')+'L'+bot.reverse().map(q=>q.join(' ')).join('L')+'Z';bot.reverse();o.put(d,{x:s<0?[0,150]:[400,250],c:['#0a2f44','#135a72','#2a8c9c','#ffc27a']},{x:s<0?[0,150]:[400,250],d:[.96,.6,.3,.16]},{w:.95});
    for(let k=0;k<46;k++){const f=R(),p=new Path2D(),j=R()*9;for(let i=1;i<=40;i++){const x=top[i][0]+(bot[i][0]-top[i][0])*f,y=top[i][1]+(bot[i][1]-top[i][1])*f+Math.sin(i*.55+j)*2.6*(i/40);i===1?p.moveTo(x,y):p.lineTo(x,y)}o.tone(p,R()>.45?'#9be0e4':'#06202f',.12+R()*.24,.6+R()*2.6)}
    for(let k=0;k<9;k++){const i=16+Math.floor(R()*20),f=.25+R()*.5,x=top[i][0]+(bot[i][0]-top[i][0])*f,y=top[i][1]+(bot[i][1]-top[i][1])*f,l=(4+R()*7)*i/26;o.tone(`M${x-l} ${y}Q${x} ${y-l*.55} ${x+l*.7} ${y}l${l*.5} ${-l*.35}v${l*.7}l${-l*.5} ${-l*.35}Q${x} ${y+l*.55} ${x-l} ${y}Z`,'#04202d',.62)}
    for(let k=0;k<1200;k++){const u=Math.pow(R(),.6),i=Math.min(39,Math.floor(u*40)),x=top[i][0]+(R()-.5)*12*(.3+u),y=top[i][1]+(R()+R()-1.150)*14*(.3+u),r=(.4+R()*R()*2.100)*(.3+u);o.put(`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`,R()>.3?'#dff4f2':'#8cc9d0',.18+.8*u*u,{a:.25+R()*.5,w:.6})}}
  o.put(`M${vx-E-26} 292H${vx+E+26}C300 320 350 372 440 440H-40C50 372 100 320 ${vx-E-26} 292Z`,{y:[290,436],c:['#ffcf8e','#b98457','#6d4a37','#3a2c2a']},{y:[290,436],d:[.2,.9]});for(let i=0;i<130;i++){const u=R(),y=296+u*u*138,w=86+(y-292)*.9,x=vx+(R()-.5)*2*w*.94,r=.6+u*u*4.500;o.tone(`M${x-r*1.6} ${y}Q${x-r} ${y-r} ${x} ${y-r*.9}T${x+r*1.6} ${y}Z`,R()>.5?'#e7b27a':'#2a1d1d',.35+R()*.3)}
  o.flame(200,300,34,250,1);o.flame(200,300,20,240,1);o.put('M195 300C190 220 197 130 200 62C203 130 210 220 205 300Z','#fff4d0',.21,{l:1});pool(o,200,306,150,20,'#ffe0a0',.9);
  const C=['#3b2a2c','#5a3a32','#2e3a48','#6a4430','#3a2a30','#54483e'],ps=[];for(let i=0;i<120;i++)ps.push(Math.pow(R(),.85));ps.sort((a,b)=>a-b);for(const u of ps){const y=306+Math.pow(u,1.500)*116,h=(16+Math.pow(u,1.400)*56)*(R()<.22?.62:1),w=78+(y-300)*.86,x=vx+(R()-.5)*2*w*.92;person(o,x,y,h,.24+u*.66,C[Math.floor(R()*6)],{staff:R()<.2,pack:R()<.28?'#7a5a3e':0,flip:R()<.5,lean:(R()-.5)*.08})}
  o.put('M-8 440V368L14 356 30 338 60 332 88 340 104 362 118 376 134 440Z',{y:[330,440],c:['#5a4640','#211c22']},.97);for(let i=0;i<16;i++)o.tone(`M${R()*110} ${345+R()*80}l${(R()-.3)*18} ${8+R()*16}`,R()>.5?'#8a6a55':'#0f0d12',.4,1.8);moses(o,56,342,120,.98,'lift',{wind:1.300});{const[a,b]=hand(56,342,120,'lift',0);line(o,[a-8,b+44],[a+10,b-40],'#9a6a38',4,.985)}},{...{s0:LOOK.sea.s0,s1:LOOK.sea.s1,s2:LOOK.sea.s2,lc:LOOK.sea.lc,fog:LOOK.sea.fog,cl:LOOK.sea.cl},cloud:.95,rays:.6,fogA:.36,wind:3,hor:.64,disc:0,dark:.25});

add('song','EXO.15','"The horse and rider He has thrown into the sea." Miriam leads the women in song (15:20-21)','dawn',[.50,.58],'dust',o=>{const R=rng(3);
  o.put(ridge(306,10,31).d,'#b88a8a',.08);water(o,'M-10 312H410V400H-10Z',[310,400],[.12,.5],['#ffd8a8','#5a98a8','#1c4c60']);for(let i=0;i<20;i++)o.tone(`M${R()*400} ${330+R()*50}q20 -4 44 0`,'#e8f8f6',.4,1.600);
  // what is left of the army
  o.put('M296 352L330 316 352 322 344 356Z','#a8602c',.42,{s:1});wheel(o,322,350,17,.43,.8,.3);wheel(o,70,352,14,.43,.5,-.5);o.put('M42 356l50 -30M368 350l26 -40M250 344l22 -30','#5a3820',.42,{lw:2.500,s:1});o.put('M96 348C104 336 132 334 146 344L150 352H92Z','#2a1a18',.42,{s:1});o.put('M128 346l22 -16 8 4 -4 8Z','#2a1a18',.42,{s:1});
  o.put('M-10 372C100 360 300 364 410 376V440H-10Z',{y:[362,436],c:['#d8a878','#7a5440','#1c1216']},.56);for(let i=0;i<40;i++)o.put(`M${R()*400} ${368+R()*8}h${6+R()*16}`,'#f0fbfa',.57,{lw:1.600,a:.7});
  const tim=(x,y,r,z)=>{o.put(`M${x-r} ${y}a${r} ${r*.9} 0 1 0 ${2*r} 0a${r} ${r*.9} 0 1 0 ${-2*r} 0`,'#f0dcb4',z,{s:1});o.put(`M${x-r} ${y}a${r} ${r*.9} 0 1 0 ${2*r} 0a${r} ${r*.9} 0 1 0 ${-2*r} 0`,'#a8622c',z+.001,{lw:r*.24,s:1});for(let i=0;i<6;i++){const a=i*1.047;o.put(`M${x+Math.cos(a)*r} ${y+Math.sin(a)*r*.9}h.1`,'#ffd86a',z+.002,{lw:r*.30,s:1})}};
  [[40,398,142,'#3a6a8a','raise',0,'#d8a03a'],[96,402,150,'#8a5a9a','walk',0,'#c8503a'],[314,402,150,'#c8803a','raise',1,'#3a5a7a'],[366,398,142,'#a83a4a','reach',1,'#e0b860'],[272,392,120,'#4a7a5a','raise',1,'#b8503a'],[134,390,116,'#c86a4a','raise',0,'#4a5a8a']].forEach(([x,y,h,c,p,f,v],i)=>{fig(o,x,y,h,.7+i*.01,c,p,{flip:f,veil:v,hair:'#1a100c',wind:.9});if(p==='raise'){const[a,b]=hand(x,y,h,p,f);tim(a,b,h*.085,.76)}});
  pool(o,200,420,130,20,'#fff0c8',.7);fig(o,202,424,222,.95,'#b8352a','raise',{veil:'#e8b850',hair:'#e8e0d4',wind:1.500,cape:'#8a2430',sash:'#f0c45a'});{const[a,b]=hand(202,424,222,'raise',0);tim(a+2,b-6,24,.96)}rocks(o,'M-10 440V434L100 430 300 436 410 430V440Z')},{rays:1.5});

// ---- Exodus 16 to 40
add('manna','EXO.16','Bread from heaven, like frost on the ground. Whoever hoarded it opened a jar of worms (16:14-21)','dawn',[.34,.52],'dust',o=>{const R=rng(5);
  o.put(ridge(312,20,17,{f:x=>bump(330,80,36)(x)}).d,'#c89080',.1);for(const[x,s]of[[30,.9],[96,.7],[230,.6],[292,.8],[368,1]])tent(o,x,352,s,.3,{lit:0});const g=ground(o,350,['#e0b890','#8a6450','#2a1c1a'],.46,23);
  for(let i=0;i<1500;i++){const u=Math.pow(R(),.8),x=R()*410,y=354+u*80,r=.5+u*2.200;o.put(`M${x-r} ${y}a${r} ${r*.6} 0 1 0 ${2*r} 0a${r} ${r*.6} 0 1 0 ${-2*r} 0`,['#ffffff','#f4ece0','#e8f0f4'][i%3],.47+u*.4,{s:1})}
  for(const[x,y,h,f,c,p,v]of[[60,384,92,0,'#7a4a5a','glean','#d8a04a'],[122,380,84,1,'#3a5a6a','kneel',0],[176,388,60,0,'#a86a3a','glean',0],[330,378,84,1,'#5a4a6a','glean','#c8603a'],[384,384,88,1,'#6a4030','kneel',0]]){fig(o,x,y,h,.62,c,p,{flip:f,veil:v,beard:!v&&h>70});o.put(`M${x+(f?-1:1)*h*.42-9} ${y-1}h18l-3 -9h-12Z`,'#8a5a30',.625,{s:1})}
  // a mother and her child, filling a basket
  fig(o,82,424,210,.93,'#a83a34','kneel',{veil:'#e0b050',hair:'#1a100c',wind:.3});fig(o,166,424,112,.92,'#4a6a4a','glean',{flip:1,hair:'#1a100c'});o.put('M112 420C108 402 160 402 156 420Z','#8a5a30',.94,{s:1});for(let i=0;i<30;i++)o.put(`M${114+R()*40} ${405-R()*8}h.1`,'#ffffff',.945,{lw:6,s:1});
  // the hoarder
  fig(o,336,422,216,.95,'#4a5236','recoil',{flip:1,beard:1,wind:.3});o.at(252,424,1.250,0,()=>{o.put('M-17 -40H17L12 -32C26 -22 24 -2 12 0H-12C-24 -2 -26 -22 -12 -32Z',{x:[-22,22],c:['#d8935a','#8a4c2c']},.955,{s:1});o.put('M-17 -40a17 5 0 1 0 34 0a17 5 0 1 0 -34 0','#1a0c0a',.956,{s:1});for(let i=0;i<15;i++){const x=-15+R()*30,y=-42-R()*10;o.put(`M${x} ${y}q${4-R()*8} -7 ${3-R()*6} -10q${6-R()*12} -4 ${4-R()*8} -8`,['#f0c8b0','#d89a88'][i%2],.957,{lw:3,s:1})}for(let i=0;i<8;i++){const x=(i%2?-1:1)*(14+R()*8),y=-30+R()*22;o.put(`M${x} ${y}q4 5 0 9q-4 4 1 8`,'#e8b8a0',.957,{lw:2.800,s:1})}});for(let i=0;i<16;i++)o.put(`M${232+R()*50} ${348-R()*36}l2 -1`,'#1a100c',.96,{lw:1.700,s:1})},{rays:1.1});

add('rock','EXO.17','Moses strikes the rock, and water pours out for a people dying of thirst (17:5-6)','day',[.27,.28],'dust',o=>{const R=rng(8);
  o.put(ridge(322,16,17).d,'#d8a078',.1);const g=ground(o,372,['#c08a5a','#6a4430','#1c1214'],.42,23);
  o.put('M-10 440V210L18 178 52 168 78 142 118 138 150 158 178 164 206 196 216 236 232 262 226 300 240 336 236 392 250 440Z',{x:[-10,240],c:['#6a4838','#b8805a','#8a5a42']},.62);for(let i=0;i<70;i++){const x=R()*220,y=170+R()*220;o.tone(`M${x} ${y}l${(R()-.4)*22} ${10+R()*30}`,i%2?'#e8b088':'#2a1612',.4,1.500+R()*2)}
  // the split, and the water
  o.put('M176 236L186 262 176 288 190 316 182 340 196 372 210 350 200 318 212 290 198 262 202 240 190 250Z','#140c10',.64);const P=['M190 268C214 274 236 300 246 392H176C184 350 180 300 190 268Z','M192 296C224 306 250 340 262 404H168C184 380 186 330 192 296Z'];for(const p of P)o.put(p,{y:[268,404],c:['#ffffff','#b8e4ee','#5aa0b4']},.66,{w:.9});for(let i=0;i<46;i++){const x=184+R()*30;o.tone(`M${x} ${276+R()*40}q${10+R()*20} ${30+R()*30} ${6+(x-184)*1.500+R()*20} ${80+R()*40}`,i%3?'#ffffff':'#2a7488',.6,1+R()*2)}for(let i=0;i<150;i++){const a=R()*3.140;o.put(`M${216+Math.cos(a)*R()*66} ${396-Math.sin(a)*R()*50}h.1`,'#f4fdff',.67,{lw:1.400+R()*3,s:1,a:.85})}
  water(o,'M60 404C140 388 290 388 410 400V440H40C40 426 46 412 60 404Z',[390,440],[.70,.94],['#e0f4f4','#5aa4b8','#174656']);
  for(const[x,y,h,f,c,p,v]of[[96,414,132,0,'#6a4a5a','kneel','#c8803a'],[44,420,150,0,'#4a5a6a','glean',0],[146,410,84,0,'#a86a3a','worship',0],[384,404,128,1,'#5a4a3a','kneel',0]])fig(o,x,y,h,.8,c,p,{flip:f,veil:v,beard:!v&&h>100});
  for(const[x,h,c]of[[352,166,'#5a3a44'],[388,158,'#3e4a5a']])fig(o,x,396,h,.74,c,'raise',{flip:1,beard:'#d8d0c4',hair:'#c8c0b4'});
  moses(o,300,424,228,.95,'lift',{flip:1,wind:.8});{const[a,b]=hand(300,424,228,'lift',1);line(o,[a+34,b-8],[196,254],'#7a4c26',7,.955)}rocks(o,'M-10 440V434L60 432 410 434V440Z')},{rays:1.7,lc:[1,.94,.74]});

add('arms','EXO.17','While his hands are up, Israel wins. Aaron and Hur hold them up until the sun goes down (17:11-13)','dusk',[.50,.45],'dust',o=>{
  const h=ridge(372,6,23,{f:x=>bump(200,120,40)(x)});for(let i=0;i<3;i++)puff(o,200,220,200,'#ffb060',.12);o.put(ridge(322,14,41).d,'#c06848',.1);
  // the battle in the valley, far below
  o.put(ridge(346,5,9).d,'#9a5a3c',.2);{const R=rng(6);for(let i=0;i<120;i++){const x=R()*400,s=R()<.5,y=348+R()*22;person(o,x,y,15+R()*5,.24+R()*.1,s?'#3a2420':'#2a2836',{lean:(s?1:-1)*.2,flip:!s});if(R()<.6)o.put(`M${x} ${y-10}l${(s?1:-1)*(8+R()*6)} ${-8-R()*8}`,'#e8c8a0',.35,{lw:1,s:1})}smoke(o,90,360,60,150,['#c88058','#8a4c3a'],.16,8,.2);smoke(o,320,360,60,150,['#c88058','#8a4c3a'],.16,9,-.2)}
  o.put(h.d,{y:[330,430],c:['#5a342c','#2a181a','#0e090d']},.6);for(let i=0;i<40;i++)o.tone(`M${R1(i)*400} ${h.y(R1(i)*400)+8+R1(i+40)*50}l14 5`,'#c87850',.3,1.500);
  o.put('M166 356L174 316 226 314 238 356Z',{y:[314,356],c:['#9a6a50','#3e2622']},.80);
  aaron(o,112,360,182,.86,'prop',{cape:'#4a4a3a'});fig(o,290,360,184,.86,'#4a3a54','prop',{flip:1,...OLD,sash:'#c89a5a'});moses(o,201,370,206,.90,'held',{cape:0,wind:0});{const[a,b]=hand(201,370,206,'held',0);line(o,[a-34,b-4],[a+44,b-8],'#8a5a30',5,.905)}
  fig(o,46,428,150,.95,'#3a2a2a','strike',{sword:1,beard:1,cape:'#8a2a24',wind:1});fig(o,356,430,140,.95,'#2a2430','strike',{flip:1,sword:1,hair:'#6a3a1c',beard:1});fig(o,300,432,112,.94,'#2e2224','run',{sword:1,beard:1});fig(o,104,432,108,.94,'#2a2030','grip',{flip:1,beard:1})},{rays:1.500});

add('jethro','EXO.18','Moses judges alone, morning to night, for a line with no end. "What you are doing is not good" (18:13-18)','dusk',[.80,.50],'dust',o=>{
  o.put(ridge(312,30,17,{f:x=>bump(120,90,80)(x),rough:.6}).d,'#a8644c',.12);for(const[x,s]of[[250,.5],[300,.45],[380,.6]])tent(o,x,332,s,.2,{lit:0});ground(o,340,GR.sand,.4,23);
  // the line of people, winding to the horizon
  const P=[];for(let i=0;i<64;i++){const u=i/63,y=404-Math.pow(u,.60)*76,x=236+u*70+Math.sin(u*7.500)*92*(1-u*.45)+(1-u)*24,h=8+Math.pow(1-u,1.900)*118;P.push([x,y,h,u])}P.reverse().forEach(([x,y,h,u],i)=>{if(h<40)person(o,x,y,h,.45+(1-u)*.3,['#4a3028','#3a3040','#5e4030'][i%3],{staff:i%5===0,flip:1});else fig(o,x,y,h,.45+(1-u)*.3,['#5a3a30','#3e4458','#6a4a34','#4a3a50'][i%4],i%3?'stand':'sad',{flip:1,beard:i%3!==0,veil:i%3===0?'#c8803a':0})});
  // two men at the front, both sure they are right
  fig(o,212,418,176,.90,'#7a3a2a','reach',{flip:1,beard:1});fig(o,268,422,182,.92,'#3a5a5a','reach',{flip:1,beard:1,wind:.2});ram(o,238,424,42,.925,'#e0d0b4',{flip:1});
  // the seat, under an awning
  for(const x of[14,176])o.put(`M${x} 420V206`,'#5a3a24',.80,{lw:6,s:1});o.put('M-6 208C40 190 140 192 192 204L198 224C184 218 176 232 162 222C148 214 136 230 122 220C108 212 96 230 80 220C66 212 52 230 38 220C24 214 10 228 -6 222Z',{y:[190,232],c:['#c8583a','#6a2620']},.82,{s:1});
  fig(o,50,418,214,.88,'#5a5a72','reach',{...OLD,hood:'#c8b48a',cape:'#8a7a5a',sash:'#c89a4a'});o.put('M86 420V356H134V420Z',{y:[356,420],c:['#8a5e3c','#3e281e']},.90,{s:1});moses(o,116,420,224,.94,'slump',{wind:0,cape:'#3c5064'});rocks(o,'M-10 440V436H410V440Z')},{rays:1});

add('sinai','EXO.19','The mountain is on fire and shaking, and God calls one man up into it (19:16-20)','fire',[.50,.30],'embers',o=>{const R=rng(13);
  const pk=x=>bump(200,64,150,1.35)(x)+bump(120,60,40)(x)+bump(300,70,56)(x);const m=ridge(344,30,29,{f:pk,rough:.62});
  for(let i=0;i<90;i++){const a=R()*6.283,q=Math.sqrt(R());puff(o,200+Math.cos(a)*q*190,128+Math.sin(a)*q*70,30+R()*50,['#1a1014','#33191a','#0e0a10','#4a1e18'][i%4],.5)}
  o.put(m.d,{y:[170,380],c:['#7a3626','#3a1c1c','#140c10']},.2);for(let i=0;i<120;i++){const x=R()*400,y=m.y(x)+4+R()*110;o.tone(`M${x} ${y}l${(R()-.5)*20} ${8+R()*22}`,i%2?'#ff8a4a':'#0a0608',.35,1.300+R()*1.500)}
  o.flame(200,196,44,120,1);for(let i=0;i<34;i++){const x=200+(R()-.5)*190;o.flame(x,m.y(x)+8,9+R()*13,34+R()*62,.95)}for(const[a,b]of[[180,0],[222,1]]){let x=a,y=m.y(a)+10;for(let i=0;i<8;i++){o.flame(x,y,7,18,.8);y+=11;x+=(R()-.5)*14+(b?6:-6)}}
  const bolt=(x,y,X,Y,w,sd)=>{const q=rng(sd);let d=`M${x} ${y}`;for(let i=1;i<=8;i++)d+=`L${x+(X-x)*i/8+(q()-.5)*26*(i<8)} ${y+(Y-y)*i/8}`;o.put(d,'#ffffff',.15,{lw:w,l:1})};bolt(82,96,150,250,2.600,4);bolt(326,88,262,236,3,5);bolt(260,70,214,170,2,9);
  // Moses, on his way up
  const gy=x=>m.y(x);pool(o,238,330,60,30,'#ff9a50',.7);moses(o,236,338,64,.4,'walk',{flip:1,staff:1,wind:1});
  ground(o,376,['#4a2820','#24141a','#0c080c'],.5,23);for(const[x,s]of[[24,.7],[70,.5],[338,.5],[384,.7]])tent(o,x,384,s,.52,{lit:'#ff9a4a',c:['#6a3a2a','#3e2220','#1a1012']});
  crowdOn(o,x=>388,-6,408,26,50,.6,DK,5,(i)=>({flip:i%2,hood:i%3?SK[i%5]:0}),['worship','recoil','raise','shield','kneel']);crowdOn(o,x=>412,-10,410,11,112,.86,DK,8,(i)=>({flip:i>5,beard:i%2,veil:i%4===1?'#6a2a24':0,wind:.8}),['recoil','shield','kneel','stand']);rocks(o,'M-10 440V434H410V440Z')},{rays:1.3});

add('ten','EXO.20','The people back away. Moses walks into the thick darkness where God is (20:18-21)','storm',[.88,.68],'none',o=>{const R=rng(17);
  o.put(ridge(300,30,17,{f:x=>bump(330,120,120,1.4)(x),rough:.62}).d,{y:[180,340],c:['#3a3034','#1c171e']},.12);const g=ground(o,362,['#5a4a44','#28202a','#0b080d'],.4,23);
  // the thick darkness, rolling down to the ground, something bright deep inside it
  for(let i=0;i<130;i++){const u=R(),y=110+u*300,x=316-Math.sin(u*3.140)*34+R()*130,q=24+R()*34;o.put(`M${x-q} ${y}a${q} ${q*.86} 0 1 0 ${2*q} 0a${q} ${q*.86} 0 1 0 ${-2*q} 0`,['#08070d','#0f0d17','#050409','#181424'][i%4],.44+R()*.10,{s:1})}for(let i=0;i<9;i++)puff(o,366,292,18+i*11,'#ffd890',.12);for(let i=0;i<5;i++)puff(o,366,292,14+i*5,'#fff4d8',.22);
  const bolt=(x,y,X,Y,w,sd)=>{const q=rng(sd);let d=`M${x} ${y}`;for(let i=1;i<=8;i++)d+=`L${x+(X-x)*i/8+(q()-.5)*30*(i<8)} ${y+(Y-y)*i/8}`;o.put(d,'#f4f0ff',.15,{lw:w,l:1})};bolt(388,110,356,250,2.400,4);bolt(262,96,244,210,1.800,6);
  moses(o,250,408,212,.86,'walk',{wind:1});
  // everyone else
  [[150,392,118,'#5a3a34','recoil'],[108,400,130,'#3e4458','recoil'],[186,390,84,'#6a4a34','fright'],[14,398,124,'#4a3a4a','shield']].forEach(([x,y,h,c,p],i)=>fig(o,x,y,h,.7+i*.01,c,p,{beard:i%2,veil:i===3?'#8a4a34':0,wind:.6}));
  fig(o,62,426,212,.95,'#7a3440','recoil',{veil:'#c89048',hair:'#1a100c',wind:.9});fig(o,122,426,104,.955,'#a8703a','hug',{flip:1,hair:'#1a100c'});rocks(o,'M-10 440V434L200 436 410 430V440Z')},{rays:1.5,lc:[1,.93,.80]});

add('ox','EXO.21',"God's law for a bad neighbor: if you find his ox wandering, take it back to him (23:4)",'night',[.79,.56],'rain',o=>{
  o.put(ridge(322,16,17).d,'#2e3a4c',.12);const g=ground(o,374,['#4a4a48','#22262a','#0a0d12'],.5,23);for(let i=0;i<16;i++)o.put(`M${20+R1(i)*260} ${392+R1(i+16)*34}q${14+R1(i)*20} -4 ${30+R1(i)*40} 0q${-20} 5 ${-30-R1(i)*40} 0Z`,'#8aa4b8',.72,{w:.8,a:.7});
  // his enemy's house, lamp lit
  o.put('M276 400V214H410V400Z',{y:[214,400],c:['#7a5a44','#33241f']},.56);for(let i=0;i<50;i++)o.tone(`M${280+R1(i)*110} ${222+R1(i+50)*170}h${10+R1(i)*12}`,'#140c0a',.4,1.400);o.put('M268 216H410V204H268Z','#5a3c28',.57,{s:1});for(let i=0;i<5;i++)o.put(`M${284+i*28} 204v-9`,'#4a2e1c',.57,{lw:7,s:1});o.put('M292 400V250H364V400Z','#ffbc66',.58,{l:.97});o.put('M284 400V242H372V400H364V250H292V400Z','#6a4428',.59,{s:1});pool(o,320,408,110,24,'#ffc070',1);
  fig(o,334,404,186,.74,'#6a2e2a','stand',{flip:1,beard:1,cape:'#3a2420'});
  // the ox, and the man who did not have to bring it
  o.at(0,0,1,0,()=>cow(o,72,420,104,.90,{y:[-1.100,0],c:['#9a6a44','#4a2c20']},{}));fig(o,238,426,206,.95,'#3e566a','walk',{beard:1,hood:'#8a7a5a',wind:.4,cape:'#2e4052'});{const[a,b]=hand(238,426,206,'walk',0,0);o.put(`M168 326C182 346 ${a-14} 346 ${a} ${b}`,'#c8a874',.955,{lw:3,s:1})}
  rocks(o,'M-10 440V434L120 430 260 436 410 432V440Z')},{lc:[1,.72,.38],rays:.7,fog:[.20,.26,.34],dark:.3,cloud:.8,s2:[.24,.32,.42]});

add('elders','EXO.24','Seventy elders see the God of Israel, a floor like sapphire under his feet, and they eat and drink (24:9-11)','day',[.50,.30],'dust',o=>{const R=rng(19);
  for(let i=0;i<60;i++)puff(o,R()*400,120+R()*190,36+R()*50,['#e8f4ff','#a8c8ec','#ffffff'][i%3],.16);for(let i=0;i<9;i++){const w=76-i*7;puff(o,200,300-i*22,w*1.500,'#ffffff',.34)}o.put('M194 -5C180 150 170 260 150 322H250C230 260 220 150 206 -5Z','#ffffff',.2,{l:1});
  // the sapphire pavement
  o.put('M96 316H304L410 420V440H-10V420Z',{y:[312,440],c:['#dff2ff','#4a9af0','#1a4ec0','#0c2a78']},{y:[316,440],d:[.3,.9]},{w:.7});for(let i=0;i<9;i++)o.tone(`M${200+(i-4)*24} 316L${200+(i-4)*92} 440`,'#e8f6ff',.55,1.600);for(let i=0;i<6;i++)o.tone(`M-10 ${322+i*i*4.200}H410`,'#e8f6ff',.45,1.400);for(let i=0;i<50;i++)o.put(`M${R()*400} ${326+R()*100}l4 -4 4 4 -4 4Z`,'#ffffff',.5,{a:.6,w:.7});
  // the elders, both sides, eating in front of it
  const E=[['#5a4a6a',0],['#7a5236',0],['#3e5668',0],['#6a3a3a',0],['#4e5a40',0]];for(let i=0;i<9;i++){const s=i%2?1:-1,k=i>>1,x=200+s*(92+k*20),y=338+k*9,h=74+k*14;fig(o,x,y,h,.42+k*.05,E[i%5][0],['kneel','worship','raise','sit','kneel'][(i*2)%5],{flip:s>0,...OLD,hood:i%3?E[(i+2)%5][0]:0})}
  fig(o,48,420,212,.93,'#6a3a44','sit',{...OLD,cape:'#3e4e68',hood:'#c8b088'});fig(o,352,420,212,.93,'#4a5a48','shield',{flip:1,...OLD,cape:'#7a5a3a'});
  // bread and cups
  o.put('M116 422C120 406 288 406 292 422L300 430H108Z','#f4ecdc',.94,{s:1});for(const[x,y]of[[146,412],[164,409],[182,413],[232,411]])o.put(`M${x-13} ${y}C${x-12} ${y-10} ${x+12} ${y-10} ${x+13} ${y}Z`,'#d89a58',.945,{s:1});for(const x of[206,258])o.put(`M${x-8} 392h16c0 9 -4 12 -6 13v7h5v3h-14v-3h5v-7c-2 -1 -6 -4 -6 -13Z`,'#f0c050',.95,{s:1});{const[a,b]=hand(48,420,212,'sit',0);o.put(`M${a-4} ${b-18}h16c0 9 -4 12 -6 13v7h-4v-7c-2 -1 -6 -4 -6 -13Z`,'#f0c050',.95,{s:1})}},{rays:1.9,lc:[1,.98,.92],s0:[.10,.26,.50],s1:[.46,.68,.90],s2:[.90,.95,1],fog:[.70,.84,1],fogA:.4,cl:[.6,.75,.92]});

add('covenant','EXO.25','"I will meet with you there," between the two cherubim (25:10-22)','room',[.50,.49],'dust',o=>{
  o.put('M-5 -5H405V356H-5Z',{y:[80,356],c:['#0c0a16','#2a1a34']},.3);const C=['#24407e','#6a2a74','#9a1e34','#e0d4c0'];for(let i=0;i<24;i++){const x=-8+i*18;o.put(`M${x} 92C${x+3} 180 ${x-2} 270 ${x+1} 356H${x+18}C${x+17} 270 ${x+21} 180 ${x+18} 92Z`,{x:[x,x+18],c:['#0c0a14',C[i%4],'#0c0a14']},.31);}for(let i=0;i<24;i++)o.tone(`M${-8+i*18} 96V356`,'#05040a',.5,3);
  for(const x of[18,382])o.put(`M${x-8} 400V96H${x+8}V400Z`,{x:[x-8,x+8],c:['#6a4018','#ffd870','#7a4a1c']},.5,{s:1});o.put('M0 104H400','#e0a840',.5,{lw:6,s:1});
  o.put('M-5 356H405V440H-5Z',{y:[352,430],c:['#5a4434','#0c090d']},.5);pool(o,200,400,180,36,'#ffe0a0',1);for(let i=0;i<14;i++)o.tone(`M200 ${220}L${-40+i*37} 60`,'#ffe8b8',.05,14);
  arkBox(o,200,410,170,.93,{});for(let i=0;i<5;i++)puff(o,200,274,40+i*26,'#fff0c8',.24)},{rays:2.4,lc:[1,.88,.60],s0:[1,.9,.7],fog:[.24,.16,.26],dark:.2});

add('anoint','EXO.28',"Oil runs down Aaron's head, and twelve names shine on his chest (28:17-29, 29:7)",'day',[.70,.36],'dust',o=>{
  o.put(ridge(322,18,17).d,'#d8a078',.1);ground(o,362,['#d8a870','#80583c','#241816'],.4,23);
  // the tent and the court behind
  o.put('M20 372V244L52 224H226L250 244V372Z',{y:[224,372],c:['#8a3a34','#3e1e22']},.36);for(let i=0;i<13;i++)o.tone(`M${28+i*17.500} 242V372`,['#24407e','#7a3480','#c8b48a'][i%3],.6,5);for(let i=0;i<12;i++){o.put(`M${-6+i*37} 376V312`,'#c89a4a',.44,{lw:3.500,s:1})}o.put('M-10 314H410V366H-10Z','#f0e8d8',.43,{a:.93,s:1});for(let i=0;i<36;i++)o.tone(`M${i*11.500} 316V366`,'#a89a84',.5,1.400);
  // his sons, waiting
  for(const[x,h]of[[36,154],[78,162],[356,158],[392,150]])fig(o,x,402,h,.70,'#f0e8d8','stand',{flip:x>200,beard:1,hood:'#e0d4bc',sash:'#8a3a5a'});
  const x=196,y=424,h=227;fig(o,x,y,h,.93,'#2a4a8a','kneel',{...OLD,sash:'#e0b040'});o.at(19.600,42.400,.9,0,()=>{o.put('M160 356C172 350 206 350 216 358L246 416C214 424 160 424 140 420Z','#f0e8d8',.931,{s:1});for(let i=0;i<9;i++){o.put(`M${146+i*12} 420h.1`,['#e8b840','#a83a5a'][i%2],.932,{lw:7,s:1})}
  // ephod and breastplate
  o.put('M176 270C190 262 212 262 222 272L220 352C206 358 184 358 172 352Z',{x:[172,222],c:['#8a5a24','#e8b850','#a8702c']},.94,{s:1});for(let i=0;i<5;i++)o.tone(`M${178+i*9} 268L${176+i*9} 354`,['#24407e','#7a3480','#a81e34'][i%3],.7,2.400);o.put('M182 284H222V334H182Z','#f4d078',.945,{s:1});const S=['#c83a2a','#e8c040','#d86a2a','#2a9a5a','#2a5ac8','#e8f4f8','#d8782a','#b8a8c8','#8a4ac8','#48b8a8','#e89aa0','#5a8a3a'];S.forEach((c,i)=>{const X=189+(i%3)*13,Y=291+(i>>2===0?0:0)+Math.floor(i/3)*12.500;o.put(`M${X-4.600} ${Y-4}h9.200v8h-9.200Z`,c,.95,{l:.96})})});
  {const[X,Y]=hp(x,y,h,'kneel');o.put(`M${X-17} ${Y-3}C${X-20} ${Y-30} ${X+16} ${Y-32} ${X+17} ${Y-6}C${X+6} ${Y-12} ${X-8} ${Y-11} ${X-17} ${Y-3}Z`,'#f4ecdc',.945,{s:1});o.put(`M${X-2} ${Y-10}L${X+16} ${Y-6}`,'#ffd450',.948,{lw:5,s:1});
  moses(o,312,424,230,.95,'pour',{flip:1,cape:'#3c5064'});o.at(236,222,1.150,-1.200,()=>{o.put('M-8 -20C-6 -14 -6 -11 -9 -8C-16 -1 -14 13 0 17C14 13 16 -1 9 -8C6 -11 6 -14 8 -20Z',{x:[-15,15],c:['#ffe0a0','#d89a3a','#8a5420']},.96,{s:1})});o.put(`M215 230C${X+4} 230 ${X+2} ${Y-34} ${X+1} ${Y-22}`,'#ffd45a',.965,{lw:4.500,l:.96});for(const[a,b,c,d]of[[-9,-24,-13,6],[2,-26,4,24],[11,-22,14,30],[-3,-24,8,48],[7,-22,10,38]])o.put(`M${X+a} ${Y+b}Q${X+c+4} ${Y+(b+d)/2} ${X+c} ${Y+d}`,'#ffc84a',.955,{lw:2.600,l:.96})}rocks(o,'M-10 440V434L200 438 410 432V440Z')},{rays:1.3});

add('finger','EXO.30','Two tablets of stone, written with the finger of God (31:18)','night',[.47,.34],'embers',o=>{const R=rng(23);
  for(let i=0;i<110;i++)puff(o,R()*400,90+R()*250,34+R()*56,['#0b0c16','#171a2c','#22263c','#080810'][i%4],.45);for(let i=0;i<7;i++)puff(o,188,170+i*14,120-i*12,'#ffe8b8',.20);
  o.put(ridge(352,16,17,{rough:.6}).d,'#1a1a28',.3);const g=ground(o,382,['#5a5058','#26222e','#0a090f'],.5,23);pool(o,214,400,170,30,'#ffe0a0',.9);
  o.at(150,408,226,-.04,()=>o.put('M-.36 .02V-.74C-.36 -1.05 .36 -1.05 .36 -.74V.02Z','#1a161a',.79,{s:1}));tablet(o,282,408,214,.05,.80,{lit:0});tablet(o,150,408,218,-.04,.82,{lit:1});for(let i=0;i<20;i++)o.tone(`M${92+R()*250} ${230+R()*170}l${(R()-.5)*18} ${6+R()*14}`,'#141014',.35,1.300);
  // the light that writes
  for(let i=0;i<6;i++)o.put(`M${188-3-i*3} -5C${184-i*5} 120 ${188-i*2} 210 192 272C${198+i*2} 210 ${200+i*5} 120 ${188+16+i*3} -5Z`,'#fff0c8',.85,{a:.14,s:1});o.put('M188 -5C187 120 190 210 193 274C199 210 202 120 202 -5Z','#fffdf4',.87,{l:1});for(let i=0;i<8;i++)puff(o,193,274,10+i*8,'#fff4d0',.3);for(let i=0;i<40;i++){const a=R()*6.283,q=12+R()*56;o.put(`M${193+Math.cos(a)*q*.3} ${274+Math.sin(a)*q*.3}L${193+Math.cos(a)*q} ${274+Math.sin(a)*q}`,'#ffe8a8',.88,{lw:1+R()*1.500,l:.97})}
  moses(o,352,426,200,.95,'shield',{flip:1,wind:1.200});rocks(o,'M-10 440V424L40 416 80 430 200 436 410 432V440Z')},{lc:[1,.88,.62],rays:1.7,dark:.2,fog:[.22,.20,.28],cloud:.7});

add('calf','EXO.32','He comes down the mountain, hears the singing, sees the calf, and throws down the tablets (32:15-19)','fire',[.72,.50],'embers',o=>{const R=rng(29);
  o.put(ridge(312,34,17,{f:x=>bump(30,90,70)(x),rough:.6}).d,'#5a2420',.12);for(const[x,s]of[[210,.6],[256,.5],[386,.7]])tent(o,x,346,s,.24,{lit:'#ff9a4a',c:['#6a3626','#40201c','#1c1012']});ground(o,356,GR.red,.4,23);smoke(o,300,320,190,70,['#5a261c','#2a1416'],.3,6,.2);
  for(const[x,h]of[[222,80],[372,90],[196,56],[396,60]])o.flame(x,374,18,h,1);
  crowdOn(o,x=>368,186,404,13,56,.5,DK,5,(i)=>({flip:i%2,veil:i%3===0?'#a83a2a':0,torch:i%4===1,wind:.8}),['raise','run','reach','raise']);
  altar(o,298,392,110,54,.62,{c:['#a86a4a','#4a2820']});pool(o,298,344,70,14,'#ffd070',.8);cow(o,290,341,96,.70,{y:[-1.300,0],c:['#fff0a8','#f0b840','#a8641c']},{flip:1});puff(o,290,290,90,'#ffd060',.34);
  for(const[x,y,h,c,p,f,v]of[[216,412,118,'#a83a4a','raise',0,'#e0a040'],[262,424,130,'#5a3a6a','run',1,'#d8603a'],[344,424,132,'#c8702a','raise',1,'#7a2a34'],[390,412,122,'#3a5a6a','reach',1,0]])fig(o,x,y,h,.80,c,p,{flip:f,veil:v,wind:1.200,beard:!v});
  // Moses on the rock above them
  o.put('M-10 440V372L20 362 70 358 122 366 150 384 160 412 176 440Z',{y:[356,440],c:['#5a382e','#1a1014']},.93);for(let i=0;i<14;i++)o.tone(`M${R()*140} ${372+R()*50}l12 8`,'#c87048',.4,1.500);moses(o,82,378,214,.95,'raise',{wind:1.500});const[a,b]=hand(82,378,214,'raise',0),[c,d]=hand(82,378,214,'raise',0,0);tablet(o,(a+c)/2-26,b+16,62,-.10,.955);tablet(o,(a+c)/2+20,b+14,62,.16,.96)},{rays:1});

add('cleft','EXO.33','"You cannot see My face." Hidden in the rock, Moses waits while the glory passes by (33:18-23)','dawn',[.17,.42],'dust',o=>{const R=rng(31);
  // the rock, split
  const L='M118 440C132 380 118 330 134 280C120 220 146 170 138 110C152 60 142 20 150 -5H410V440Z';o.put(L,{x:[118,400],c:['#c89a74','#7a5444','#3a2628','#1a1218']},.55);for(let i=0;i<150;i++){const x=130+R()*270,y=R()*430;o.tone(`M${x} ${y}l${(R()-.6)*26} ${10+R()*34}`,i%2?'#e8b48c':'#120b0e',.32,1.400+R()*2.200)}
  o.put('M212 440C196 372 206 320 200 270C196 214 214 176 240 150C266 176 286 214 284 270C290 330 284 380 300 440Z',{x:[200,300],c:['#2a1a1a','#0c080c','#050306']},.60);o.put('M212 440C196 372 206 320 200 270C196 214 214 176 240 150C222 186 214 220 218 270C222 330 214 376 232 440Z',{x:[200,232],c:['#e8bc90','#4a3028']},.62);
  moses(o,256,430,262,.80,'shield',{flip:1,wind:0,cape:'#2e3e50'});
  // shade over the opening, light pouring past it
  for(let i=0;i<14;i++)puff(o,232+R1(i)*40,190+i*15,46,'#070509',.22);
  o.put('M70 440C110 420 180 424 240 432L410 428V440Z','#1a1014',.95)},{rays:2.4,lc:[1,.94,.74],s0:[.42,.42,.44],s1:[.86,.76,.58],s2:[1,.90,.70],cloud:.2,disc:1});

add('shine','EXO.33',"His face shines from talking with God, and they are afraid to come near him (34:29-35)",'dusk',[.50,.46],'shine',o=>{const R=rng(37);
  o.put(ridge(306,34,17,{f:x=>bump(200,70,120,1.4)(x)+bump(330,80,40)(x),rough:.62}).d,{y:[170,340],c:['#6a4648','#3e2c34']},.14);for(let i=0;i<14;i++)puff(o,150+R()*110,150+R()*40,34+R()*30,['#4a3a44','#2e2630'][i%2],.4);for(const[x,s]of[[30,.8],[90,.55],[318,.6],[376,.85]])tent(o,x,350,s,.28,{lit:0});ground(o,358,GR.sand,.42,23);pool(o,200,410,170,34,'#ffe8b0',1);
  for(const[x,y,h,c,p,f,v]of[[96,390,120,'#4a3a4a','recoil',0,0],[134,384,104,'#6a4a34','shield',0,'#c8803a'],[288,384,106,'#3e4a5a','shield',1,0],[318,390,122,'#5a3a34','recoil',1,'#d8a04a'],[20,392,124,'#5a4a34','recoil',0,'#8a3a34'],[384,392,124,'#4a4a3a','recoil',1,0]])fig(o,x,y,h,.60,c,p,{flip:f,veil:v,beard:!v,wind:.5});
  const h=236,x=196,y=424;for(let i=0;i<7;i++)puff(o,201,206,24+i*20,'#ffe8b0',.34);moses(o,x,y,h,.93,'stand',{wind:.2,skin:'#ffe2a8'});const[X,Y]=hp(x,y,h,'stand');o.put(`M${X+4} ${Y-1}h.1`,'#fff6dc',.94,{lw:15,l:.97});
  tablet(o,170,356,72,-.12,.955);tablet(o,236,354,72,.12,.955);o.put('M168 330C176 340 186 338 190 330M226 330C232 338 240 336 246 328','#8a5a3c',.96,{lw:10,s:1});
  aaron(o,50,426,206,.95,'recoil',{wind:.6});fig(o,352,426,204,.95,'#5a3a58','recoil',{flip:1,veil:'#d8903a',hair:'#1a100c',wind:.8});rocks(o,'M-10 440V434L200 438 410 432V440Z')},{lc:[1,.90,.64],rays:1.8,disc:0,s2:[.72,.44,.34],fog:[.60,.40,.34]});

add('gifts','EXO.35','They pull off their own gold to build a house for God (35:21-22)','night',[.50,.68],'embers',o=>{const R=rng(41);
  o.put(ridge(320,16,17).d,'#2c3248',.12);for(const[x,s]of[[40,.8],[110,.6],[290,.6],[362,.85]])tent(o,x,356,s,.26,{});ground(o,366,['#5a4038','#2a1e24','#0b090e'],.4,23);
  crowdOn(o,x=>384,-6,406,13,92,.55,SK,5,(i)=>({flip:i>6,veil:i%2?['#c8503a','#3a6a8a','#d8a04a'][i%3]:0,beard:i%2===0}),['reach','stand','sad','carry']);
  // cloth, blue and purple and scarlet
  for(const[x,y,c]of[[96,418,'#2a4a9a'],[116,410,'#7a2a84'],[90,406,'#b01e34'],[310,418,'#7a2a84'],[290,410,'#b01e34'],[316,406,'#2a4a9a']]){o.put(`M${x-34} ${y}h68a7 7 0 0 0 0 -14h-68a7 7 0 0 0 0 14Z`,{y:[y-14,y],c:[c,'#14101c']},.80,{s:1});o.put(`M${x-34} ${y-7}h.1`,'#f0e0c8',.805,{lw:8,s:1})}
  // the gold
  for(let i=0;i<10;i++)puff(o,200,380,40+i*14,'#ffd060',.16);for(let i=0;i<420;i++){const u=R(),w=(1-u)*86+6,x=200+(R()+R()-1)*w,y=424-u*78,r=3+R()*5,k=i%5,c=['#ffe08a','#f0b440','#d8902a','#fff0b8','#c87a24'][i%5];if(k<2)o.put(`M${x-r} ${y}a${r} ${r*.8} 0 1 0 ${2*r} 0a${r} ${r*.8} 0 1 0 ${-2*r} 0`,c,.86+R()*.05,{lw:2.200,s:1});else if(k===2)o.put(`M${x-r} ${y}a${r} ${r*.5} 0 1 0 ${2*r} 0a${r} ${r*.5} 0 1 0 ${-2*r} 0`,c,.86+R()*.05,{s:1});else if(k===3)o.put(`M${x-r*1.400} ${y}q${r*1.400} ${-r*1.600} ${r*2.800} 0`,c,.86+R()*.05,{lw:3,s:1});else o.put(`M${x} ${y-r}l${r} ${r}l${-r} ${r}l${-r} ${-r}Z`,['#c83a4a','#3a8ac8','#3aa86a'][i%3],.9,{s:1})}for(let i=0;i<16;i++)o.put(`M${150+R()*100} ${360+R()*50}l3 -6 3 6 6 3 -6 3 -3 6 -3 -6 -6 -3Z`,'#fff8dc',.92,{l:.99});
  // two women, and a girl with one small thing
  fig(o,66,426,226,.95,'#8a2a44','reach',{veil:'#e0a848',hair:'#1a100c',wind:.4});{const[a,b]=hand(66,426,226,'reach',0);for(const k of[0,1,2])o.put(`M${a+4+k*8} ${b+14+k*20}m-9 0a9 7 0 1 0 18 0a9 7 0 1 0 -18 0`,'#ffd86a',.96,{lw:4,s:1})}
  fig(o,344,426,222,.95,'#2e5a72','shield',{flip:1,veil:'#c8583a',hair:'#1a100c',wind:.4});{const[a,b]=hand(344,426,222,'shield',1);o.put(`M${a} ${b}m-7 8a7 8 0 1 0 14 0a7 8 0 1 0 -14 0`,'#ffd86a',.96,{lw:3.500,s:1})}fig(o,282,428,122,.955,'#c8803a','reach',{flip:1,hair:'#1a100c',veil:'#1a100c'});{const[a,b]=hand(282,428,122,'reach',1);o.put(`M${a-3} ${b-3}h.1`,'#ffe89a',.96,{lw:9,l:.97})}},{lc:[1,.80,.42],rays:1,dark:.2,fog:[.30,.22,.24]});

add('build','EXO.36','God gave Bezalel the skill. He hammers a cherub out of solid gold (35:30-35, 37:7)','room',[.86,.56],'embers',o=>{const R=rng(43);
  o.put('M-5 -5H405V370H-5Z',{y:[60,370],c:['#0d0a10','#3a2826']},.3);for(let i=0;i<14;i++)o.tone(`M200 20L${-60+i*40} 370`,'#0a0709',.4,3);
  // the veil on its loom
  for(const x of[34,166])o.put(`M${x} 380V150`,'#6a4428',.42,{lw:7,s:1});o.put('M26 158H176','#6a4428',.43,{lw:8,s:1});for(let i=0;i<20;i++)o.put(`M${42+i*6.200} 160V${316+Math.sin(i)*3}`,['#2a4a9a','#7a2a84','#b01e34','#e8dcc8'][Math.floor(i/2)%4],.41,{lw:5.800,s:1});for(const[x,f]of[[78,0],[132,1]])o.at(x,268,52,0,()=>{const m=f?-1:1,q=d=>d.replace(/(-?[\d.]+),(-?[\d.]+)/g,(_,a,b)=>`${m*a} ${b}`);for(const d of['M-.06,-.34C-.34,-.62 -.30,-1.06 .30,-1.30C.50,-1.10 .30,-.70 .0,-.30','M-.16,0C-.20,-.30 .10,-.60 .16,-.20L.20,0'])o.tone(q(d),'#ffd878',.95,.06)});
  fig(o,60,392,150,.60,'#6a4a6a','reach',{veil:'#d8903a',hair:'#1a100c'});fig(o,196,388,140,.58,'#4a5a4a','reach',{flip:1,beard:1});
  // the forge
  o.put('M322 420V316H410V420Z',{y:[316,420],c:['#8a5a48','#33201e']},.62);altar(o,366,420,92,100,.63,{c:['#9a6450','#3e2624']});o.put('M338 384C338 346 398 346 398 384V404H338Z','#ff9a3a',.66,{l:.97});o.flame(368,398,26,70,1);o.flame(356,398,16,46,1);o.put('M-5 370H405V440H-5Z',{y:[366,430],c:['#5a3a2c','#0e090c']},.55);pool(o,340,404,170,34,'#ff9a48',.95);
  // the ark on the bench, the sparks
  o.put('M188 440V414H352V440Z',{y:[412,440],c:['#7a5030','#24140e']},.86,{s:1});arkBox(o,270,414,140,.89,{poles:0,glow:0});puff(o,270,300,90,'#ffd060',.4);
  fig(o,118,426,232,.95,'#6a3a2a','strike',{beard:1,sash:'#d8b070',hair:'#1a1310',wind:.3});{const[a,b]=hand(118,426,232,'strike',0,0);line(o,[a+16,b+34],[a-8,b-22],'#8a5a34',6,.955);o.put(`M${a-28} ${b-16}L${a+10} ${b-36}l7 14L${a-20} ${b-2}Z`,'#5a5458',.96,{s:1})}o.put('M92 300C110 294 134 296 146 306L150 392C130 402 100 402 86 392Z','#8a6238',.952,{s:1});
  for(let i=0;i<70;i++){const a=-R()*3.140,q=10+R()*70;o.put(`M${214+Math.cos(a)*q*.5} ${300+Math.sin(a)*q*.5}L${214+Math.cos(a)*q} ${300+Math.sin(a)*q+q*.12}`,'#ffe08a',.965,{lw:.8+R()*1.700,l:.97})}o.put('M214 300h.1','#ffffff',.97,{lw:12,l:1})},{rays:.7,lc:[1,.62,.28],s2:[1,.5,.2]});

add('robes','EXO.39','The work is finished, down to the gold bells on the robe. Moses looks it over and blesses them (39:25-32, 39:43)','day',[.22,.34],'dust',o=>{
  o.put(ridge(318,18,17).d,'#d8a078',.1);ground(o,358,['#d8a870','#80583c','#241816'],.4,23);for(let i=0;i<12;i++)o.put(`M${-6+i*37} 372V296`,'#c89a4a',.34,{lw:3.500,s:1});o.put('M-10 298H410V360H-10Z','#f4ecdc',.33,{a:.94,s:1});for(let i=0;i<36;i++)o.tone(`M${i*11.500} 300V360`,'#a89a84',.5,1.400);crowdOn(o,x=>384,2,120,4,112,.5,SK,5,(i)=>({beard:i%2,veil:i%2?0:'#c8803a'}),['raise','stand']);crowdOn(o,x=>384,330,408,3,112,.5,SK,8,(i)=>({flip:1,beard:i%2,veil:i%2?0:'#8a3a5a'}),['raise','stand']);
  // the robe, held up between two of them
  fig(o,150,410,196,.80,'#a8583a','carry',{veil:'#e8c070',hair:'#1a100c'});fig(o,342,410,198,.80,'#4a6a5a','carry',{flip:1,beard:1});
  o.put('M150 210H342','#8a5a34',.86,{lw:6,s:1});o.put('M158 214C190 204 224 206 234 222C242 230 252 230 260 222C270 206 304 204 334 214L344 262L306 268C304 316 310 360 318 392H176C184 360 190 316 188 268L150 262Z',{x:[150,344],c:['#142a6a','#3a6ad0','#1c3a8a']},.88,{s:1});for(let i=0;i<9;i++)o.tone(`M${200+i*12} ${244+Math.abs(i-4)*2}C${198+i*12} 300 ${192+i*13.500} 350 ${186+i*15.500} 388`,'#0a1640',.45,2.200);o.put('M232 218C240 236 254 236 262 218','#e8b840',.885,{lw:5,s:1});
  for(let i=0;i<13;i++){const x=180+i*11.300,y=394;if(i%2){o.put(`M${x-6} ${y+15}C${x-6} ${y+1} ${x-4} ${y-3} ${x} ${y-4}C${x+4} ${y-3} ${x+6} ${y+1} ${x+6} ${y+15}Z`,{x:[x-6,x+6],c:['#fff0a8','#d8962c']},.90,{s:1});o.put(`M${x} ${y+17}h.1`,'#8a5420',.90,{lw:4,s:1})}else{o.put(`M${x} ${y+5}m-6 0a6 6.500 0 1 0 12 0a6 6.500 0 1 0 -12 0`,['#b01e34','#7a2a84','#2a4a9a'][(i/2)%3],.90,{s:1});o.put(`M${x-3} ${y-2}l3 3 3 -3`,'#e8b840',.905,{lw:1.800,s:1})}}
  // ephod with its stones, laid over it, and the gold crown
  o.put('M212 252H282V318H212Z',{x:[212,282],c:['#b07a2c','#f0c860','#b07a2c']},.89,{s:1});for(let i=0;i<12;i++)o.put(`M${221+(i%3)*19} ${259+Math.floor(i/3)*14.500}h14v9h-14Z`,['#c83a2a','#e8c040','#2a9a5a','#2a5ac8','#e8f4f8','#d8782a','#8a4ac8','#48b8a8'][i%8],.895,{l:.96});
  moses(o,66,426,234,.95,'raise',{wind:.3});fig(o,376,426,150,.955,'#c89a5a','reach',{flip:1,hair:'#1a100c'});{const[a,b]=hand(376,426,150,'reach',1);o.put(`M${a-30} ${b+4}h52v-13h-52Z`,{y:[b-9,b+4],c:['#fff0a8','#d8962c']},.96,{s:1});o.put(`M${a-30} ${b-2}l-12 9M${a+22} ${b-2}l10 9`,'#2a4a9a',.955,{lw:3.500,s:1});for(let i=0;i<9;i++)o.tone(`M${a-25+i*5} ${b-6}v6h2`,'#7a4a14',.9,1.300)}rocks(o,'M-10 440V434L200 438 410 432V440Z')},{rays:1.2});

add('glory','EXO.40','The cloud comes down, the glory fills the tent, and not even Moses can go in (40:34-38)','night',[.56,.52],'embers',o=>{const R=rng(47);
  o.put(ridge(314,22,17,{f:x=>bump(60,90,40)(x),rough:.6}).d,'#2a2c40',.12);
  // the cloud, lit from inside
  for(let i=0;i<150;i++){const u=R(),y=30+u*230,w=34+Math.pow(u,1.300)*96,x=224+(R()-.5)*2*w;puff(o,x,y,24+R()*34,['#ffd890','#e89a58','#8a5a5a','#fff0c8','#5a4458'][i%5],.24)}o.put('M220 -5C208 120 198 190 178 244H270C250 190 240 120 228 -5Z','#fff2cc',.14,{l:.97,a:.8});
  for(let i=0;i<34;i++){const x=R()*400;if(x>90&&x<350&&R()<.7)continue;tent(o,x,346+R()*14,.26+R()*.2,.2,{})}ground(o,358,['#6a4a3c','#2c1f26','#0b090e'],.3,23);
  // the tent of meeting
  o.put('M120 372V266L150 244H298L328 266V372Z',{y:[244,372],c:['#a8483a','#4a2024']},.40,{s:1});for(let i=0;i<14;i++)o.tone(`M${128+i*15.500} 264V372`,['#2a4a9a','#7a2a84','#e0c890'][i%3],.65,5);o.put('M176 372V272H272V372Z','#fff0c0',.42,{l:1});for(let i=0;i<5;i++)o.put(`M${176+i*24} 374V268`,'#ffd870',.43,{lw:5,s:1});o.flame(224,372,44,120,.9);for(const x of[126,322])o.flame(x,262,10,30,.5);
  for(let i=0;i<13;i++)if(i<4||i>8){o.put(`M${-10+i*35} 386V330`,'#d8a850',.52,{lw:3.500,s:1});if(i!==3&&i!==12)o.put(`M${-10+i*35} 334h35v48h-35Z`,'#d8c8b0',.51,{a:.95,s:1})}pool(o,224,398,170,36,'#ffe0a0',1);altar(o,306,404,48,26,.60,{c:['#c8803a','#5a3018']});o.flame(306,378,15,38,1);
  // Moses, unable to go in, and the people behind him
  moses(o,128,424,214,.95,'recoil',{wind:.9});aaron(o,46,426,196,.93,'shield',{});for(const[x,h,c,f,p,v]of[[384,150,'#4a3a4a',1,'kneel','#8a4a3a'],[344,140,'#3a4252',1,'worship',0],[10,130,'#5a3a34',0,'kneel',0]])fig(o,x,424,h,.94,c,p,{flip:f,veil:v,beard:!v})},{lc:[1,.82,.48],rays:1.5,dark:.2,fog:[.34,.24,.26],cloud:.3});

// ---- Leviticus to Deuteronomy: the tent of meeting, its furniture, its priests, and more animals
const flipd=(d,f)=>d.replace(/(-?[\d.]+),(-?[\d.]+)/g,(_,a,b)=>`${(f?-1:1)*a} ${b}`);
const tribe=['#7a5a3c','#3e5668','#6a3a44','#4e5a40','#5a4668','#8a5a34','#3a4a5a','#74403a'];
const meet=(o,x,y,s,z,{lit=1,c=['#a8483a','#4a2024'],cur}={})=>{o.at(x,y,s,0,()=>{o.put('M-104 0V-106L-74 -128H74L104 -106V0Z',{y:[-128,0],c},z,{s:1});for(let i=0;i<14;i++)o.tone(`M${-98+i*15} -108V0`,['#2a4a9a','#7a2a84','#e0c890'][i%3],.6,4.500);o.tone('M-104 -106H104','#1a0c0e',.5,3);if(lit)o.put('M-48 0V-98H48V0Z',lit>1?'#fffbe8':'#ffd890',z+.02,{l:lit>1?1:.97});else{o.put('M-48 0V-98H48V0Z','#24182c',z+.02,{s:1});for(let i=0;i<8;i++)o.put(`M${-48+i*12} 0V-98h12V0Z`,['#24407e','#6a2a74','#9a1e34','#d8c8b0'][i%4],z+.021,{s:1})}for(let i=0;i<5;i++)o.put(`M${-48+i*24} 2V-102`,'#e8b850',z+.03,{lw:4.500,s:1})})};
const fence=(o,y,h,z,{x0=-10,x1=410,gap,c='#e8dcc4',shade='#8a7a6a'}={})=>{const n=Math.round((x1-x0)/36);for(let i=0;i<=n;i++){const x=x0+i*36;if(gap&&x>gap[0]&&x<gap[1])continue;if(i<n&&!(gap&&x+36>gap[0]&&x+36<gap[1]))o.put(`M${x} ${y-h+3}h36v${h-4}h-36Z`,{y:[y-h,y],c:[c,shade]},z,{a:.96,s:1});o.put(`M${x} ${y+3}V${y-h-4}`,'#c89a4a',z+.01,{lw:3.400,s:1})}for(let x=x0;x<x1;x+=7)if(!(gap&&x>gap[0]-36&&x<gap[1]))o.tone(`M${x} ${y-h+5}V${y-2}`,'#7a6a5a',.35,1.200)};
const bronze=(o,x,y,w,h,z,{fire=1,wood=1,blood,c=['#e0a055','#8a5024','#3e2214']}={})=>{o.put(`M${x-w/2} ${y}V${y-h}H${x+w/2}V${y}Z`,{y:[y-h,y],c},z,{s:1});for(const s of[-1,1])o.put(`M${x+s*w*.5} ${y-h+2}l${-s*w*.13} 0C${x+s*w*.40} ${y-h-w*.05} ${x+s*w*.44} ${y-h-w*.13} ${x+s*w*.56} ${y-h-w*.17}Z`,c[0],z+.004,{s:1});o.tone(`M${x-w/2} ${y-h*.55}H${x+w/2}`,'#3a1e10',.7,h*.05);for(let i=1;i<9;i++)o.tone(`M${x-w/2+i*w/9} ${y-h*.52}V${y-h*.08}M${x-w/2} ${y-h*.52+i*h*.05}H${x+w/2}`,'#2e180e',.45,1.200);o.tone(`M${x-w/2+3} ${y-h+3}H${x+w/2-3}`,'#ffe0a0',.5,2);if(blood)for(const s of[-1,1])o.put(`M${x+s*w*.53} ${y-h-w*.14}l${-s*w*.05} ${w*.10}M${x+s*w*.47} ${y-h-w*.04}v${h*.22}`,'#a80f16',z+.006,{lw:w*.045,s:1});if(wood)for(let i=0;i<8;i++)o.put(`M${x-w*.42+R1(i+x)*w*.2} ${y-h-2-i*w*.017}L${x+w*.42-R1(i+9+x)*w*.2} ${y-h-3-i*w*.015}`,['#5a3820','#341e12'][i%2],z+.005,{lw:w*.05,s:1});if(fire){o.flame(x,y-h-2,w*.34,h*1.500*fire,1);o.flame(x-w*.22,y-h,w*.18,h*.9*fire,.9);o.flame(x+w*.22,y-h,w*.18,h*.8*fire,.9)}};
const turban=(o,x,y,h,p,z,flip,plate)=>{const[X,Y,s]=hp(x,y,h,p,flip),r=.058*h,q=(a,b)=>`${(X+s*a*r).toFixed(1)} ${(Y-b*r).toFixed(1)}`;o.put(`M${q(1.02,.42)}C${q(1.35,1.5)} ${q(.5,2.2)} ${q(-.2,2.1)}C${q(-1.35,2.0)} ${q(-1.6,.9)} ${q(-1.15,.0)}C${q(-.5,.5)} ${q(.3,.62)} ${q(1.02,.42)}Z`,'#f4ecdc',z,{s:1});o.tone(`M${q(-1.2,.7)}Q${q(0,1.1)} ${q(1.1,.9)}M${q(-1.0,1.4)}Q${q(0,1.6)} ${q(.9,1.4)}`,'#a89a84',.7,r*.12);if(plate)o.put(`M${q(.30,.62)}L${q(1.12,.66)}`,'#ffd450',z+.001,{lw:r*.38,s:1})};
const priest=(o,x,y,h,z,p,op={})=>{fig(o,x,y,h,z,'#f0e8d8',p,{beard:1,sash:'#8a3a5a',...op});if(p!=='bow'&&p!=='lie')turban(o,x,y,h,p,z+.002,op.flip)};
// the high priest in his robes: blue robe, gold ephod, twelve stones, gold plate
const hip=(o,x,y,h,z,p,op={})=>{const P=POSE[p],s=op.flip?-1:1,T=([a,b])=>`${(x+s*a*h).toFixed(1)} ${(y-b*h).toFixed(1)}`;fig(o,x,y,h,z,'#2a4a9a',p,{...GRAY,sash:'#e0b040',...op});const dx=P.n[0]-P.h[0],dy=P.n[1]-P.h[1],L=Math.hypot(dx,dy),px=-dy/L,py=dx/L,at=(u,w)=>[P.h[0]+dx*u+px*w,P.h[1]+dy*u+py*w];
  o.put(`M${T(at(-.12,.085))}L${T(at(.92,.098))}L${T(at(.98,.0))}L${T(at(.92,-.110))}L${T(at(-.12,-.098))}Z`,{y:[y-P.n[1]*h,y-P.h[1]*h],c:['#f0c860','#a8702c']},z+.002,{s:1});for(let i=0;i<4;i++)o.tone(`M${T(at(-.1,.06-i*.042))}L${T(at(.92,.07-i*.045))}`,['#24407e','#7a3480','#a81e34'][i%3],.75,.012*h);const S=['#c83a2a','#e8c040','#2a9a5a','#2a5ac8','#e8f4f8','#d8782a','#8a4ac8','#48b8a8','#e89aa0','#5a8a3a','#b8a8c8','#d86a2a'];o.put(`M${T(at(.30,.045))}L${T(at(.84,.045))}L${T(at(.84,-.085))}L${T(at(.30,-.085))}Z`,'#f8dc88',z+.003,{s:1});S.forEach((c,i)=>o.put(`M${T(at(.76-Math.floor(i/3)*.13,.022-(i%3)*.042))}h.01`,c,z+.004,{lw:.026*h,l:.955}));
  {const e=P.e[1],a=P.a[1],n=[P.n[0]+.045,P.n[1]-.035];o.put(`M${T(n)}L${T(e)}`,'#2a4a9a',z+.005,{lw:.07*h,s:1});o.put(`M${T(e)}L${T(a)}`,'#2a4a9a',z+.005,{lw:.055*h,s:1});o.put(`M${T(a)}h.01`,'#7a5238',z+.005,{lw:.05*h,s:1})}turban(o,x,y,h,p,z+.006,op.flip,1)};
const goat=(o,x,y,h,z,c='#4a3a34',{flip,horn='#d8c4a0'}={})=>{beast(o,x,y,h,z,c,[['M-.36,.46L-.42,.22L-.38,0M-.24,.44L-.24,.22L-.20,0M.26,.46L.24,0M.38,.48L.42,.24L.38,0',.055],['M-.50,.78C-.30,.88 .20,.82 .42,.90C.54,.78 .52,.58 .40,.48C.20,.38 -.20,.36 -.40,.44C-.54,.52 -.58,.68 -.50,.78Z'],['M.34,.86C.42,1.04 .54,1.18 .66,1.20L.90,.98C.90,.90 .82,.88 .76,.92L.66,.94C.60,.82 .54,.68 .46,.60Z'],['M.72,.92L.70,.74',.04],['M.56,1.12L.42,1.06',.05],['M-.50,.76L-.60,.88',.05]],flip);beast(o,x,y,h,z+.001,horn,[['M.58,1.18C.54,1.36 .42,1.44 .28,1.42M.66,1.18C.66,1.36 .56,1.48 .42,1.50',.042]],flip)};
const deer=(o,x,y,h,z,{flip}={})=>{beast(o,x,y,h,z,'#a8703e',[['M-.40,.12L-.62,.03M-.30,.10L-.50,.0M.24,.12L.46,.02M.34,.14L.58,.06',.045],['M-.52,.22C-.44,.40 .10,.40 .36,.34C.48,.26 .44,.10 .30,.06C0,.0 -.40,.0 -.50,.08C-.58,.12 -.56,.18 -.52,.22Z'],['M.30,.32C.44,.34 .60,.22 .72,.14L.92,.06C.94,.0 .86,-.02 .78,.0L.60,.04C.46,.06 .38,.10 .30,.14Z'],['M.66,.14L.60,.28',.05]],flip);beast(o,x,y,h,z+.001,'#d8c4a0',[['M.70,.14C.72,.34 .82,.44 .96,.50M.74,.28L.90,.28M.80,.38L.78,.52M.66,.14C.60,.36 .62,.48 .70,.60M.62,.36L.50,.42',.028]],flip)};
const pig=(o,x,y,h,z,{flip}={})=>beast(o,x,y,h,z,'#8a5a50',[['M-.42,.36L-.42,0M-.28,.34L-.28,0M.24,.34L.24,0M.38,.36L.38,0',.11],['M-.62,.62C-.58,.96 .20,.98 .44,.84C.62,.72 .56,.36 .36,.28C.10,.20 -.30,.20 -.48,.28C-.62,.36 -.66,.48 -.62,.62Z'],['M.36,.84C.52,.92 .66,.80 .74,.66L.94,.56L.94,.42L.76,.42C.60,.34 .44,.40 .38,.52Z'],['M.44,.88L.52,1.02L.60,.80Z'],['M-.62,.62C-.74,.66 -.70,.78 -.78,.74',.04]],flip);
const dove=(o,x,y,s,r,z,{flip,up=1,blood,c='#ffffff'}={})=>o.at(x,y,s,r,()=>{const q=d=>flipd(d,flip),w=blood?{y:[-.9,.1],c:['#a81218','#e8d8d0',c]}:{y:[-.9,.1],c:[c,'#d0d8e4']};o.put(q('M-.30,.02L-.72,.12L-.66,.20L-.74,.28L-.28,.14Z'),'#e4e8f0',z,{s:1});if(up)o.put(q('M.10,-.04C.20,-.40 .10,-.70 -.02,-.96C.30,-.84 .46,-.50 .34,-.04Z'),w,z,{s:1});o.put(q('M-.40,.06C-.20,-.10 .16,-.16 .34,-.12C.46,-.22 .62,-.18 .62,-.06L.74,-.02L.60,.02C.50,.18 .10,.26 -.12,.20C-.26,.18 -.36,.12 -.40,.06Z'),c,z+.001,{s:1});if(up){o.put(q('M.12,.02C.02,-.34 -.22,-.66 -.52,-.84C-.50,-.50 -.40,-.14 -.14,.06Z'),w,z+.002,{s:1});for(let i=0;i<4;i++)o.tone(q(`M${-.02-i*.03},${-.02-i*.02}L${-.18-i*.08},${-.50-i*.08}`),'#8a94a8',.5,.018)}else o.put(q('M.10,-.04C-.10,-.06 -.36,.02 -.52,.14C-.30,.22 -.04,.20 .12,.10Z'),'#dfe4ee',z+.002,{s:1});o.put(q('M.52,-.08h.001'),'#1a1014',z+.003,{lw:.05,s:1})});
const menorah=(o,x,y,h,z,{lit=7}={})=>{const g={x:[-.42,.42],c:['#a86a20','#ffe08a','#f0b840','#8a5418']};o.at(x,y,h,0,()=>{o.put('M-.20 0C-.18 -.07 -.05 -.07 -.04 -.12H.04C.05 -.07 .18 -.07 .20 0Z',g,z,{s:1});o.put('M0 -.08V-.90',g,z,{lw:.045,s:1});for(const r of[.14,.27,.40])o.put(`M${-r} -.90C${-r} ${-.90+r*1.250} ${r} ${-.90+r*1.250} ${r} -.90`,g,z,{lw:.038,s:1});for(const r of[.14,.27,.40])o.put(`M0 ${-.90+r*.94}h.001`,'#ffe8a0',z+.002,{lw:.07,s:1});for(let i=-3;i<4;i++)o.put(`M${i*.133-.045} -.96H${i*.133+.045}L${i*.133+.022} -.89H${i*.133-.022}Z`,g,z+.003,{s:1})});for(let i=0;i<lit;i++){const X=x+(i-3)*.133*h;o.flame(X,y-.955*h,.034*h,.085*h,1);puff(o,X,y-1.000*h,.12*h,'#ffd890',.35)}};
const loaves=(o,x,y,s,z)=>o.at(x,y,s,0,()=>{const g={y:[-.55,0],c:['#ffe08a','#e0a038','#8a5420']};o.put('M-.52 -.46H.52M-.44 -.44V0M.44 -.44V0',g,z,{lw:.07,s:1});o.put('M-.44 -.28H.44',g,z,{lw:.04,s:1});for(const X of[-.25,.25])for(let i=0;i<6;i++)o.put(`M${X-.20} ${-.50-i*.075}C${X-.22} ${-.58-i*.075} ${X+.22} ${-.58-i*.075} ${X+.20} ${-.50-i*.075}Z`,{x:[X-.2,X+.2],c:['#b8763a','#f0c080','#a8642c']},z+.002+i*.0005,{s:1});for(const X of[-.25,.25]){o.put(`M${X-.06} -1.0h.12l-.02 .06h-.08Z`,'#ffe08a',z+.006,{s:1})}});
const censer=(o,x,y,s,z,{r=0,smoke:sm=1}={})=>{o.at(x,y,s,r,()=>{o.put('M-.5 -.1C-.46 .34 .46 .34 .5 -.1Z',{x:[-.5,.5],c:['#a86a20','#ffe08a','#8a5418']},z,{s:1});o.put('M-.42 -.12C-.2 -.32 .2 -.32 .42 -.12Z','#ff7a28',z+.001,{l:.97});for(const k of[-.22,0,.2])o.put(`M${k} -.18h.01`,'#fff0b0',z+.002,{lw:.12,l:1})});if(sm){const R=rng((x*3+y)|0);for(let i=0;i<16;i++){const u=i/16;puff(o,x+(R()-.5)*s*(.6+u*3),y-s*.3-u*s*4.500*sm,s*(.5+u*1.500),['#d8d0d8','#a8a0b0'][i%2],.20*(1-u*.7))}}};
const cluster=(o,x,y,s,z,seed=5,c=['#5a2a7a','#3e1a5a','#7a3e9a'])=>{const R=rng(seed),L=[];for(let r=0;r<9;r++){const n=Math.max(1,Math.round(6.500-Math.abs(r-1.800)*.95));for(let k=0;k<n;k++)L.push([(k-(n-1)/2)*.17+(R()-.5)*.04,r*.135+(R()-.5)*.03])}for(const[a,b]of L){const X=x+a*s,Y=y+b*s,r=.092*s;o.put(`M${X-r} ${Y}a${r} ${r*1.080} 0 1 0 ${2*r} 0a${r} ${r*1.080} 0 1 0 ${-2*r} 0`,c[Math.floor(R()*3)],z+R()*.003,{s:1});o.tone(`M${X-r*.35} ${Y-r*.4}h.1`,'#e8d0ff',.7,r*.45)}};
const leaf5=(o,x,y,s,r,z,c='#5a8a3a')=>o.at(x,y,s,r,()=>{o.put('M0 0C-.2 -.1 -.5 -.1 -.5 -.36C-.36 -.4 -.36 -.6 -.2 -.62C-.1 -.8 0 -.9 0 -1C0 -.9 .1 -.8 .2 -.62C.36 -.6 .36 -.4 .5 -.36C.5 -.1 .2 -.1 0 0Z',{y:[-1,0],c:['#8ab050',c]},z,{s:1});o.tone('M0 0V-.9M0 -.2L-.36 -.34M0 -.2L.36 -.34M0 -.45L-.2 -.6M0 -.45L.2 -.6','#24401c',.5,.03)});
const wheat=(o,x0,x1,n,h,z,seed,y=440,{c=['#e8b850','#c89038','#f0d078'],wind=.2}={})=>{const R=rng(seed);for(let i=0;i<n;i++){const x=x0+R()*(x1-x0),l=h*(.75+R()*.4),b=l*(wind+(R()-.5)*.3),k=c[i%c.length],yy=typeof y==='function'?y(x):y+R()*4,X=x+b,Y=yy-l;o.put(`M${x} ${yy}Q${x+b*.2} ${yy-l*.6} ${X} ${Y}`,k,z+R()*.01,{lw:.7+h*.010,s:1});o.put(`M${X} ${Y}q${h*.03} ${-h*.07} ${h*.075} ${-h*.13}`,k,z+.01,{lw:h*.05,s:1})}};
const sheaf=(o,x,y,s,z,seed=2)=>{const R=rng(seed);for(let i=0;i<34;i++){const a=(R()-.5)*1.1;o.put(`M${x+a*s*.36} ${y}Q${x} ${y-s*.45} ${x+a*s*.75} ${y-s*(.86+R()*.16)}`,['#e8b850','#c08a34','#f0d078'][i%3],z,{lw:s*.03,s:1})}o.put(`M${x-s*.13} ${y-s*.42}Q${x} ${y-s*.36} ${x+s*.13} ${y-s*.42}`,'#7a4a1c',z+.002,{lw:s*.06,s:1})};
const ramhorn=(o,x,y,s,z,flip)=>o.at(x,y,s,0,()=>{o.put(flipd('M0,0C.10,.06 .26,.10 .40,.02C.52,-.06 .56,-.22 .58,-.40L.76,-.38C.76,-.12 .64,.12 .42,.20C.26,.24 .08,.16 -.02,.06Z',flip),{y:[-.4,.2],c:['#fff0d0','#a8743c']},z,{s:1})});
const skyplate=(o,d,c,a=1)=>o.put(d,c,.12,{s:1,a});
const bodyOn=(o,x,y,w,z,c='#e8dcc4')=>{o.put(`M${x-w/2} ${y}C${x-w*.52} ${y-w*.10} ${x-w*.42} ${y-w*.15} ${x-w*.36} ${y-w*.13}C${x-w*.30} ${y-w*.10} ${x-w*.22} ${y-w*.17} ${x-w*.05} ${y-w*.16}C${x+w*.16} ${y-w*.15} ${x+w*.36} ${y-w*.08} ${x+w*.42} ${y-w*.09}C${x+w*.48} ${y-w*.15} ${x+w*.52} ${y-w*.10} ${x+w*.5} ${y}Z`,{y:[y-w*.16,y],c:[c,'#8a7a6c']},z,{s:1});for(const k of[-.24,-.06,.14,.32])o.tone(`M${x+k*w} ${y-w*.15}l${w*.02} ${w*.15}`,'#5a4a40',.6,1.600)};
const serpent=(o,x,y,s,z,{flip,r=0,c=['#c8a040','#6a4a1c'],tongue=1}={})=>o.at(x,y,s,r,()=>{o.put(flipd('M-.95,.02C-.70,-.16 -.56,.16 -.32,.0S.02,-.12 .16,.02C.30,.14 .40,.0 .34,-.18C.30,-.32 .40,-.44 .54,-.42',flip),{x:[-1,.6],c:[c[1],c[0]]},z,{lw:.105,s:1});for(let i=0;i<9;i++)o.tone(flipd(`M${-.80+i*.115},${-.05+Math.sin(i*1.500)*.06}l0,.07`,flip),'#2a1408',.6,.035);o.put(flipd('M.46,-.46C.52,-.54 .70,-.54 .78,-.44C.72,-.34 .54,-.34 .46,-.38Z',flip),c[0],z+.002,{s:1});o.put(flipd('M.62,-.47h.001',flip),'#ff4a20',z+.003,{lw:.05,l:.97});if(tongue)o.put(flipd('M.77,-.43L.90,-.42L.96,-.46M.90,-.42L.96,-.37',flip),'#d81a20',z+.003,{lw:.018,s:1})});
const vineRow=(o,x0,x1,y,h,z,seed,{fruit=1}={})=>{const R=rng(seed);for(let x=x0;x<x1;x+=h*.5){o.put(`M${x} ${y}q${(R()-.5)*8} ${-h*.5} ${(R()-.5)*6} ${-h*.9}`,'#4a3020',z,{lw:h*.05,s:1});for(let i=0;i<8;i++)leaf5(o,x+(R()-.5)*h*.6,y-h*(.45+R()*.55),h*(.18+R()*.10),(R()-.5)*2.500,z+.002+R()*.004,['#4a7a34','#6a9a40','#3a6430'][i%3]);if(fruit)cluster(o,x+(R()-.5)*h*.3,y-h*(.45+R()*.2),h*.26,z+.01,seed+(x|0))}};
const bolt=(o,x,y,X,Y,w,sd,c='#ffffff',z=.15)=>{const q=rng(sd);let d=`M${x} ${y}`;for(let i=1;i<=8;i++)d+=`L${x+(X-x)*i/8+(q()-.5)*28*(i<8)} ${y+(Y-y)*i/8}`;o.put(d,c,z,{lw:w,l:1})};
const stones=(o,x0,x1,y,n,z,seed,c=['#a89888','#6a5c54'])=>{const R=rng(seed);for(let i=0;i<n;i++){const x=x0+R()*(x1-x0),r=2.500+R()*5,Y=y+R()*14;o.put(`M${x-r} ${Y}l${r*.4} ${-r*.9} ${r*.9} ${-r*.1} ${r*.7} ${r}Z`,c[i%2],z,{s:1})}};
const camp=(o,y0,y1,n,z0,z1,seed,{x0=-10,x1=410,lit=0,s0=.12,s1=.42,c=['#a87850','#6e4c3a','#38282a']}={})=>{const R=rng(seed),L=Array.from({length:n},()=>[R()*(x1-x0)+x0,Math.pow(R(),.9)]).sort((a,b)=>a[1]-b[1]);for(const[x,u]of L)tent(o,x,y0+(y1-y0)*u,s0+(s1-s0)*u,z0+(z1-z0)*u,{lit,c})};
const banner=(o,x,y,h,z,c,{wind=1,flip}={})=>{const s=flip?-1:1;o.put(`M${x} ${y}V${y-h}`,'#5a3a22',z,{lw:h*.028,s:1});o.put(`M${x} ${y-h*.98}C${x+s*h*.12} ${y-h*(1.02+.02*wind)} ${x+s*h*.22} ${y-h*.92} ${x+s*h*.36} ${y-h*.96}L${x+s*h*.30} ${y-h*.84} ${x+s*h*.37} ${y-h*.72}C${x+s*h*.22} ${y-h*.70} ${x+s*h*.12} ${y-h*.78} ${x} ${y-h*.72}Z`,{x:s>0?[x,x+h*.37]:[x-h*.37,x],c:s>0?[c,c+'cc']:[c+'cc',c]},z+.002,{s:1});o.put(`M${x} ${y-h*1.01}h.1`,'#f0c050',z+.003,{lw:h*.05,s:1})};
const wagon=(o,x,y,s,z,{flip,c=['#f4e8d0','#b8a488']}={})=>{const m=flip?-1:1;o.put(`M${x-s*.55} ${y-s*.30}H${x+s*.55}V${y-s*.46}H${x-s*.55}Z`,{y:[y-s*.46,y-s*.3],c:['#a8703e','#5a3820']},z,{s:1});o.put(`M${x-s*.56} ${y-s*.44}C${x-s*.62} ${y-s*1.12} ${x+s*.62} ${y-s*1.12} ${x+s*.56} ${y-s*.44}Z`,{y:[y-s,y-s*.44],c},z+.002,{s:1});for(let i=0;i<5;i++)o.tone(`M${x-s*.42+i*s*.21} ${y-s*.45}C${x-s*.44+i*s*.215} ${y-s*.7} ${x-s*.36+i*s*.18} ${y-s*.92} ${x-s*.30+i*s*.15} ${y-s*.94}`,'#7a6a54',.6,s*.018);o.put(`M${x+m*s*.5} ${y-s*.38}L${x+m*s*1.5} ${y-s*.44}`,'#5a3820',z,{lw:s*.05,s:1});for(const k of[-.32,.34])wheel(o,x+k*s,y-s*.19,s*.19,z+.006)};
const angel=(o,x,y,h,z,p,op={})=>{for(let i=0;i<8;i++)puff(o,x,y-h*.55,h*(.22+i*.11),'#fff4d0',.24);fig(o,x,y,h,z,'#fffbea',p,{glow:1,...op});const s=op.flip?-1:1;if(op.blade){const[a,b]=hand(x,y,h,p,op.flip,op.blade>1?0:1),dx=op.dx??s*.30,dy=op.dy??-.42;o.put(`M${a} ${b}L${a+dx*h} ${b+dy*h}`,'#fff8e0',z+.01,{lw:.040*h,l:1});o.put(`M${a-dy*h*.16} ${b+dx*h*.16}L${a+dy*h*.16} ${b-dx*h*.16}`,'#ffe9a0',z+.011,{lw:.030*h,l:.98})}};
const quail=(o,x,y,s,z,f,up=1)=>o.at(x,y,s,0,()=>{const q=d=>flipd(d,f);if(up)o.put(q('M.0,-.05C.05,-.35 -.05,-.62 -.22,-.80C.18,-.72 .34,-.36 .24,-.02Z'),'#8a6a4a',z,{s:1});o.put(q('M-.42,.10C-.30,-.16 .10,-.22 .32,-.14C.42,-.26 .60,-.20 .58,-.06L.68,-.02L.56,.02C.46,.24 .0,.30 -.24,.20Z'),{y:[-.2,.28],c:['#a8825a','#e8d0a8']},z+.001,{s:1});if(up)o.put(q('M.06,.0C-.10,-.28 -.36,-.46 -.62,-.52C-.52,-.20 -.36,.04 -.10,.08Z'),'#6a4c34',z+.002,{s:1});o.tone(q('M.34,-.16L.54,-.10'),'#2a1a10',.9,.05)});
const milky=o=>{const R=rng(77);for(let i=0;i<34;i++)puff(o,R()*400,300-R()*250,60,'#8aa8e0',.03)};
// ---- skies with no sunburst. Rays are kept for the few pictures where the light is the point.
Object.assign(PAL,{
noon:{s0:[.08,.26,.48],s1:[.30,.55,.72],s2:[.84,.87,.80],lc:[1,.96,.86],fog:[.80,.84,.78],cl:[.86,.90,.92],cloud:.40,rays:.05,fogA:.45,wind:.8,hor:.74,disc:0,dark:.75},
over:{s0:[.15,.20,.25],s1:[.36,.42,.46],s2:[.68,.70,.67],lc:[.92,.94,.92],fog:[.62,.64,.62],cl:[.34,.38,.42],cloud:1,rays:.04,fogA:.6,wind:2,hor:.74,disc:0,dark:.85},
blue:{s0:[.03,.06,.18],s1:[.15,.21,.44],s2:[.80,.50,.52],lc:[1,.74,.64],fog:[.46,.40,.54],cl:[.30,.28,.46],cloud:.55,rays:.05,fogA:.6,wind:.7,hor:.75,disc:0,dark:.7},
gold:{s0:[.26,.19,.15],s1:[.70,.48,.27],s2:[1,.80,.46],lc:[1,.86,.54],fog:[1,.78,.46],cl:[.66,.46,.30],cloud:.45,rays:.05,fogA:.72,wind:.8,hor:.76,disc:0,dark:.7},
sand:{s0:[.26,.17,.12],s1:[.54,.36,.23],s2:[.80,.58,.36],lc:[1,.82,.56],fog:[.80,.56,.34],cl:[.46,.31,.20],cloud:1,rays:.04,fogA:.88,wind:5,hor:.74,disc:0,dark:.85},
rose:{s0:[.14,.11,.25],s1:[.54,.31,.42],s2:[1,.66,.52],lc:[1,.74,.60],fog:[.92,.58,.50],cl:[.74,.38,.42],cloud:.9,rays:.05,fogA:.6,wind:.8,hor:.75,disc:0,dark:.6},
mist:{s0:[.13,.25,.31],s1:[.44,.56,.56],s2:[.92,.88,.74],lc:[1,.94,.80],fog:[.80,.82,.75],cl:[.66,.70,.70],cloud:.8,rays:.04,fogA:.95,wind:.5,hor:.75,disc:0,dark:.75},
sunset:{...PAL.dusk,rays:.10,cloud:.9},moonlit:{...PAL.night,rays:.03},flames:{...PAL.fire,rays:.06},gale:{...PAL.storm,rays:.04,dark:.75}});
// pick a sky for each; keep: the pictures that keep their rays, with how strong
const skies=(book,map,keep={})=>{for(const[id,s]of Object.entries(LOOK)){if(!s.ref?.startsWith(book+'.'))continue;const p=map[id];if(p)for(const k of['s0','s1','s2','lc','fog','cl','cloud','fogA','wind','hor','disc','dark'])s[k]=PAL[p][k];s.rays=keep[id]??.05}};
// hands doing two jobs: one reaches up, one holds a bowl at the waist
POSE.daub={h:[0,.49],n:[.04,.82],f:[[-.10,0],[.10,0]],k:[[-.06,.25],[.09,.25]],e:[[.10,.60],[.21,.76]],a:[[.245,.545],[.36,.80]],v:[.055,.07]};
// the veil: blue, purple and scarlet woven on white linen, with gold cherubim worked into it (Exodus 26:31)
const veilCloth=(o,x0,x1,y0,y1,z,{cher=2}={})=>{const w=x1-x0,h=y1-y0;o.put(`M${x0} ${y0}H${x1}V${y1}H${x0}Z`,{y:[y0,y1],c:['#1a2f6e','#2b3f8e','#1c2c68']},z,{s:1});
  const band=(a,b,c)=>o.tone(`M${x0} ${y0+h*a}H${x1}V${y0+h*b}H${x0}Z`,c,.95);band(.0,.10,'#8a1a30');band(.10,.13,'#d8b050');band(.13,.17,'#5a2470');band(.74,.78,'#d8b050');band(.78,.90,'#5a2470');band(.90,.93,'#d8b050');band(.93,1,'#8a1a30');
  for(let i=0;i<w/11;i++){const x=x0+5+i*11;o.tone(`M${x} ${y0+h*.03}l4 ${h*.025} -4 ${h*.025} -4 ${-h*.025}Z`,'#f0dcc0',.7);o.tone(`M${x} ${y0+h*.80}l4 ${h*.04} -4 ${h*.04} -4 ${-h*.04}Z`,'#e8c468',.75);o.tone(`M${x} ${y0+h*.965}h.1`,'#f0dcc0',.7,3)}
  // cherubim in gold thread, wing to wing
  const n=Math.max(1,Math.round(w/150))*2;for(let i=0;i<n;i++){const X=x0+w*(i+.5)/n,f=i%2;o.at(X,y0+h*.70,h*.36,0,()=>{const q=d=>flipd(d,f);for(const d of['M-.06,-.34C-.34,-.62 -.30,-1.06 .30,-1.30C.62,-1.38 .84,-1.30 1.0,-1.18C.70,-1.14 .46,-1.0 .32,-.78C.20,-.58 .10,-.42 .0,-.30Z','M-.20,0C-.24,-.20 -.16,-.44 .0,-.52C.12,-.50 .18,-.36 .16,-.20C.22,-.12 .28,-.06 .28,0Z'])o.tone(q(d),'#d8a848',.62);o.tone(q('M.10,-.58h.001'),'#e8c068',.7,.17);for(let k=0;k<6;k++)o.tone(q(`M${-.02+k*.03},${-.40-k*.09}C${k*.06},${-.70-k*.07} ${.24+k*.07},${-1.0-k*.03} ${.52+k*.07},${-1.22+k*.01}`),'#5a3a10',.55,.016)})}
  // threads, then heavy folds
  for(let y=y0;y<y1;y+=3)o.tone(`M${x0} ${y}H${x1}`,'#000010',.10,.8);const R=rng(7);let x=x0;while(x<x1){const f=15+R()*13;o.tone(`M${x} ${y0}C${x+3} ${y0+h*.4} ${x-3} ${y0+h*.7} ${x+1} ${y1}H${x+f*.42}C${x+f*.34} ${y0+h*.7} ${x+f*.46} ${y0+h*.4} ${x+f*.40} ${y0}Z`,{x:[x,x+f*.42],c:['#04040c','#04040c00']},.78);o.tone(`M${x+f*.68} ${y0}V${y1}`,'#c8d0ff',.13,f*.22);x+=f}};
// the altar of incense, seen from a little to one side: gold over wood, a rim, four horns, rings and a pole
const goldAltar=(o,x,y,w,h,z)=>{const d=w*.34,t=y-h,F={x:[x-w/2,x+w/2],c:['#8a5a20','#f4cc68','#c8882c','#9a6424']},S={x:[x+w/2,x+w/2+d],c:['#7a4a18','#4a2a10']};
  const horn=(X,Y,k,b)=>{o.put(`M${X-w*.085*k} ${Y+2}C${X-w*.09*k} ${Y-w*.13*k} ${X-w*.05*k} ${Y-w*.24*k} ${X+w*.045*k} ${Y-w*.33*k}C${X+w*.05*k} ${Y-w*.2*k} ${X+w*.09*k} ${Y-w*.10*k} ${X+w*.085*k} ${Y+2}Z`,{x:[X-w*.09*k,X+w*.09*k],c:['#a86a20','#ffe9a0','#b87828']},b,{s:1})};
  horn(x-w/2+d+w*.05,t-d*.52,.8,z-.004);horn(x+w/2+d-w*.06,t-d*.52,.8,z-.004);
  o.put(`M${x+w/2} ${y}V${t}L${x+w/2+d} ${t-d*.55}V${y-d*.55}Z`,S,z,{s:1});o.put(`M${x-w/2} ${y}V${t}H${x+w/2}V${y}Z`,F,z+.002,{s:1});
  // panel, wear and reflections on the front
  o.tone(`M${x-w*.38} ${y-h*.10}V${t+h*.20}H${x+w*.38}V${y-h*.10}Z`,'#5a3410',.75,2);o.tone(`M${x-w*.36} ${y-h*.115}V${t+h*.215}H${x+w*.36}`,'#fff0b8',.5,1.2);const R=rng(5);for(let i=0;i<60;i++){const a=x+(R()-.5)*w*.94,b=t+R()*h;o.tone(`M${a} ${b}q${(R()-.5)*6} ${3+R()*5} ${(R()-.5)*4} ${6+R()*8}`,i%2?'#fff0b8':'#5a3410',.16,1+R()*2)}o.tone(`M${x-w*.17} ${t+4}L${x-w*.21} ${y}H${x-w*.07}L${x-w*.05} ${t+4}Z`,'#fff4c8',.30);
  // foot and rim
  o.put(`M${x-w*.55} ${y+2}V${y-h*.07}H${x+w*.55}L${x+w/2+d+w*.03} ${y-d*.55-h*.06}V${y-d*.55+2}L${x+w*.55} ${y+2}Z`,{x:[x-w*.55,x+w/2+d],c:['#8a5a20','#ffe08a','#a86a24','#4a2a10']},z+.004,{s:1});
  o.put(`M${x-w*.56} ${t+h*.075}V${t-1}H${x+w*.56}L${x+w/2+d+w*.03} ${t-d*.55-1}V${t-d*.55+h*.07}L${x+w*.56} ${t+h*.075}Z`,{x:[x-w*.56,x+w/2+d],c:['#a86a24','#fff0b0','#c88a30','#5a3412']},z+.006,{s:1});for(let i=0;i<13;i++)o.tone(`M${x-w*.52+i*w*.087} ${t+h*.037}h.1`,'#7a4a18',.8,h*.026);
  o.put(`M${x-w*.56} ${t-1}L${x-w/2+d} ${t-d*.62}H${x+w/2+d+w*.03}L${x+w*.56} ${t-1}Z`,{y:[t-d*.62,t],c:['#a87028','#f0c868']},z+.007,{s:1});
  // coals and incense
  const cx=x+d*.5,cy=t-d*.30;o.put(`M${cx-w*.30} ${cy}C${cx-w*.2} ${cy-d*.34} ${cx+w*.2} ${cy-d*.34} ${cx+w*.30} ${cy}C${cx+w*.2} ${cy+d*.16} ${cx-w*.2} ${cy+d*.16} ${cx-w*.30} ${cy}Z`,'#3a1a10',z+.008,{s:1});for(let i=0;i<26;i++)o.put(`M${cx+(R()-.5)*w*.44} ${cy-R()*d*.22}h.1`,['#ff8a30','#ffd070','#c8401a'][i%3],z+.009,{lw:2.4+R()*3,l:.96});
  // rings and the pole they carry it by
  o.put(`M${x-w*.80} ${t+h*.23}H${x+w*.60}`,'#5a3414',z+.010,{lw:h*.042,s:1});o.put(`M${x-w*.80} ${t+h*.222}H${x+w*.60}`,'#f0c868',z+.011,{lw:h*.018,s:1});for(const k of[-.42,.42])o.put(`M${x+k*w} ${t+h*.225}m${-h*.03} 0a${h*.03} ${h*.042} 0 1 0 ${h*.06} 0a${h*.03} ${h*.042} 0 1 0 ${-h*.06} 0`,'#ffe9a0',z+.012,{lw:h*.014,s:1});
  horn(x-w*.47,t+1,1,z+.013);horn(x+w*.48,t+1,1,z+.013);return[x-w*.47+w*.045,t-w*.33]};
// a bull with a proper head: heavy neck, tapering horns, wet nose
const horn2=(o,x,y,h,z,d,flip,c=['#f4ead4','#c8a878','#3a2a22'],rid=0)=>{const q=flipd(d,flip);o.at(x,y,h,0,()=>{o.put(q.replace(/ (-?[\d.]+)(?=[A-Z ]|$)/g,' $1'),{x:flip?[-1.1,-.6]:[.6,1.1],c:flip?[...c].reverse():c},z,{s:1})})};
const bull2=(o,x,y,h,z,c,{flip,low=0}={})=>{const m=flip?-1:1,P=(d,f,k,w)=>o.put(flipd(d,flip).replace(/(-?[\d.]+) (-?[\d.]+)/g,(_,a,b)=>`${a} ${-b}`),f,k,w?{lw:w,s:1}:{s:1}),T=(d,f,a,w)=>o.tone(flipd(d,flip).replace(/(-?[\d.]+) (-?[\d.]+)/g,(_,a,b)=>`${a} ${-b}`),f,a,w);o.at(x,y,h,0,()=>{
  P('M-.66,.60L-.72,.32L-.66,.03M.34,.56L.32,.28L.35,.03',typeof c==='string'?c:c.c[1],z-.002,.10);P('M-.52,.58L-.55,.30L-.50,.03M.46,.56L.49,.28L.45,.03',c,z,.115);for(const k of[-.66,-.50,.35,.45])P(`M${k-.03},.02L${k+.06},.02`,'#1a100c',z+.001,.07);
  P('M-.76,.92C-.78,.60 -.80,.40 -.74,.24',c,z,.035);P('M-.74,.26L-.76,.14','#1a100c',z,.07);
  P('M-.76,.92C-.56,1.02 -.20,.96 .10,1.00C.26,1.10 .46,1.14 .60,1.04C.72,.90 .70,.62 .56,.46C.30,.34 -.30,.34 -.56,.42C-.78,.52 -.82,.80 -.76,.92Z',c,z,0);P('M.52,.70C.56,.50 .62,.40 .66,.42C.72,.56 .72,.70 .74,.80Z',c,z,0);
  // far horn, head, near horn
  P('M.90,1.18C.94,1.30 1.04,1.40 1.20,1.42C1.12,1.34 1.04,1.24 1.02,1.12Z',{x:flip?[-1.2,-.9]:[.9,1.2],c:flip?['#2a1c16','#a88a64']:['#a88a64','#2a1c16']},z+.001,0);
  P('M.48,1.08C.60,1.20 .74,1.24 .88,1.20C.98,1.18 1.04,1.10 1.08,1.00L1.18,.78C1.20,.68 1.10,.62 1.02,.66L.92,.74C.84,.76 .78,.70 .70,.66C.58,.70 .48,.90 .48,1.08Z',c,z+.002,0);
  P('M1.10,.80C1.20,.78 1.20,.66 1.10,.64C1.02,.63 .99,.68 1.01,.74Z','#3a2420',z+.003,0);P('M1.14,.73h.001','#0c0606',z+.004,.03);T('M1.04,.68L1.10,.67','#1a0c0a',.8,.014);P('M.93,1.02h.001','#120a08',z+.004,.045);T('M.90,1.07C.93,1.09 .97,1.08 .98,1.05','#1a0c08',.8,.016);
  P('M.76,1.10C.66,1.12 .56,1.08 .52,.98C.62,.96 .74,1.00 .80,1.04Z',c,z+.004,0);T('M.74,1.07C.66,1.07 .60,1.04 .56,1.00','#f0c0a0',.5,.03);
  P('M.76,1.14C.72,1.32 .82,1.52 1.06,1.58C.96,1.48 .90,1.34 .93,1.16C.88,1.12 .80,1.11 .76,1.14Z',{y:[-1.58,-1.12],c:['#1e1410','#d8c09a','#f8eed8']},z+.006,0);for(let i=0;i<4;i++)T(`M${.765+i*.004},${1.19+i*.045}C${.80+i*.01},${1.205+i*.045} ${.88+i*.006},${1.195+i*.045} ${.915+i*.006},${1.20+i*.04}`,'#8a6a48',.55,.010);
  P('M.70,1.22C.76,1.28 .86,1.28 .92,1.20C.88,1.12 .76,1.12 .70,1.22Z',c,z+.007,0);for(let i=0;i<6;i++)T(`M${.74+i*.028},1.23L${.75+i*.03},1.16`,'#1a0e0a',.5,.012);
  // muscle and hide
  T('M.40,1.02C.52,.84 .50,.64 .40,.50M-.50,.94C-.40,.76 -.44,.56 -.56,.46M.10,.42C.20,.46 .30,.46 .38,.42','#120806',.35,.03);T('M-.60,.95C-.30,.99 0,.96 .24,1.04','#ffe0c0',.28,.03)})};
// a goat with ridged horns sweeping back, a beard, and a rough coat
const goat2=(o,x,y,h,z,c,{flip}={})=>{const neg=d=>flipd(d,flip).replace(/(-?[\d.]+) (-?[\d.]+)/g,(_,a,b)=>`${a} ${-b}`),P=(d,f,k,w)=>o.put(neg(d),f,k,w?{lw:w,s:1}:{s:1}),T=(d,f,a,w)=>o.tone(neg(d),f,a,w),R=rng(5);o.at(x,y,h,0,()=>{const dk='#3a2c26';
  P('M-.28,.44L-.30,.22L-.26,.03M.30,.46L.27,.22L.29,.03','#8a7462',z-.002,.055);P('M-.42,.48L-.48,.24L-.43,.03M.40,.48L.42,.22L.40,.03',c,z,.062);for(const k of[-.26,-.43,.29,.40])P(`M${k-.01},.02L${k+.04},.02`,dk,z+.001,.045);
  P('M-.54,.76C-.36,.88 -.06,.82 .20,.84C.34,.92 .50,.86 .54,.70C.56,.56 .46,.44 .34,.42C.10,.34 -.20,.34 -.40,.40C-.56,.48 -.60,.66 -.54,.76Z',c,z,0);P('M-.53,.74L-.62,.86L-.52,.84Z',c,z,0);
  for(let i=0;i<44;i++){const a=-.50+R()*.98,b=.40+R()*.14;P(`M${a},${b}L${a-.03+R()*.02},${b-.07-R()*.08}`,i%3?'#b09a80':'#7a6450',z+.001,.016)}
  // far horn, neck and head, near horn
  P('M.66,1.17C.68,1.38 .58,1.56 .36,1.64C.48,1.52 .56,1.36 .57,1.17Z',{y:[-1.64,-1.17],c:['#2a201a','#7a6650']},z+.001,0);
  P('M.32,.84C.38,1.00 .46,1.14 .58,1.20C.68,1.22 .76,1.16 .80,1.08L.96,.88C.98,.80 .90,.76 .84,.78L.72,.84C.64,.80 .58,.68 .54,.56C.42,.56 .32,.70 .32,.84Z',c,z+.002,0);P('M.86,.79C.86,.70 .80,.60 .78,.54C.74,.62 .72,.72 .74,.82Z','#d8c8b0',z+.002,0);P('M.93,.84h.001',dk,z+.004,.035);T('M.88,.80L.95,.80',dk,.8,.012);P('M.74,1.05h.001','#e8b030',z+.004,.045);P('M.725,1.05L.755,1.05','#0c0806',z+.005,.014);
  P('M.56,1.10C.46,1.10 .38,1.02 .36,.94C.46,.94 .56,1.00 .60,1.06Z','#a08870',z+.004,0);
  P('M.54,1.17C.55,1.42 .42,1.62 .12,1.68C.30,1.56 .42,1.38 .43,1.14C.46,1.12 .52,1.13 .54,1.17Z',{y:[-1.68,-1.12],c:['#2a201a','#8a7458','#d8c4a0']},z+.006,0);for(let i=0;i<9;i++){const u=i/9,a=.485-.02*u-.26*u*u,b=1.18+.40*u-.02*u*u;T(`M${a-.055+u*.02},${b-.02+u*.05}L${a+.055-u*.03},${b+.015+u*.05}`,'#3a2c20',.75,.016)}
  for(let i=0;i<20;i++){const a=.36+R()*.18,b=.62+R()*.30;T(`M${a},${b}L${a-.03},${b-.07}`,i%2?'#6a5644':'#fff0dc',.5,.012)}})};
POSE.haul={h:[0,.49],n:[.03,.82],f:[[-.11,0],[.11,0]],k:[[-.07,.25],[.10,.25]],e:[[.13,.62],[.17,.66]],a:[[.29,.55],[.11,.735]],v:[.055,.075]};
// a father running with his four-year-old held against him: head on his shoulder, arms round his neck, legs round his waist
POSE.flee={h:[0,.475],n:[.055,.80],f:[[-.30,.10],[.20,0]],k:[[-.09,.26],[.18,.28]],e:[[.06,.62],[.06,.62]],a:[[.12,.60],[.12,.60]],v:[.030,.098]};
const carrySon=(o,x,y,h,z,{c='#3e5a74',cape='#2a3e54',kid='#e0a84a',skin='#7a5238',kskin='#8a5e42',sash='#d8b070',pose='flee',wind=1.150,hood}={})=>{
  fig(o,x,y,h,z,c,pose,{beard:1,cape,sash,wind,skin,hood});const T=(a,b)=>`${(x+a*h).toFixed(1)} ${(y-b*h).toFixed(1)}`,D=s=>s.replace(/(-?[\d.]+),(-?[\d.]+)/g,(_,a,b)=>T(+a,+b)),P=(d,f,k,w)=>o.put(D(d),f,k,w?{lw:w*h,s:1}:{s:1}),N=(d,f,a,w)=>o.tone(D(d),f,a,w*h);
  // cloth: long folds pulled back by the running, light from the fire behind him
  for(const d of['M.02,.46C-.02,.34 -.10,.26 -.20,.14','M.05,.46C.04,.32 .02,.20 -.02,.08','M.08,.46C.12,.34 .15,.20 .15,.06','M-.03,.47C-.08,.38 -.16,.30 -.25,.22'])N(d,'#0e1824',.45,.012);N('M-.07,.47C-.12,.36 -.22,.26 -.30,.18','#ffb070',.35,.010);N('M-.05,.74C-.07,.64 -.07,.56 -.06,.49','#ffb070',.40,.012);
  const k2=z+.004,K={x:[x+.13*h,x+.28*h],c:['#c88a34',kid,'#b87a2c']};
  // his far hand, spread on the boy's back
  P('M.225,.665L.275,.685M.225,.655L.283,.662M.225,.645L.280,.640',skin,k2+.004,.017);
  // the boy: far leg, body, near leg
  P('M.20,.52L.235,.40',kskin,k2-.001,.036);P('M.235,.40L.262,.385','#5a3820',k2-.001,.024);
  P('M.150,.765C.185,.780 .222,.770 .240,.738C.262,.690 .272,.610 .262,.540C.256,.495 .215,.470 .165,.478C.125,.486 .108,.520 .112,.560C.122,.630 .124,.700 .150,.765Z',K,k2,0);N('M.200,.755C.226,.700 .232,.620 .222,.540M.170,.745C.186,.690 .186,.620 .176,.560','#6a4214',.45,.009);N('M.246,.728C.262,.680 .268,.610 .260,.548','#ffe0a0',.55,.008);
  P('M.205,.525C.150,.535 .090,.535 .045,.515',kid,k2+.006,.066);P('M.045,.512L.022,.400',kskin,k2+.006,.040);P('M.022,.402L.050,.382',kskin,k2+.0065,.030);N('M.016,.398L.056,.374','#4a2c18',.9,.014);
  // head on the shoulder, face turned in to his father's neck
  P('M.128,.842C.128,.874 .156,.892 .186,.884C.214,.874 .226,.846 .216,.818C.206,.792 .176,.780 .150,.790C.134,.800 .126,.820 .128,.842Z',kskin,k2+.003,0);P('M.134,.866C.150,.898 .190,.902 .214,.874C.234,.846 .224,.806 .200,.792C.192,.788 .186,.792 .188,.804C.194,.830 .182,.850 .160,.854C.148,.856 .138,.858 .134,.866Z','#1c110c',k2+.004,0);P('M.184,.826h.001',kskin,k2+.005,.020);N('M.150,.838C.153,.834 .159,.834 .162,.838','#2a1610',.9,.005);N('M.196,.890C.216,.874 .224,.850 .220,.826','#8a5a3a',.6,.007);
  // his arm, up and round his father's neck
  P('M.196,.742C.170,.768 .130,.780 .092,.782',kid,k2+.007,.044);P('M.092,.782C.066,.786 .042,.794 .022,.806',kskin,k2+.007,.030);P('M.022,.806L.004,.812M.022,.802L.004,.802',kskin,k2+.0072,.013);
  // his father's arm: down, then under him
  P('M.022,.752C-.012,.690 -.016,.620 .008,.566',c,k2+.009,.074);P('M.008,.562C.070,.516 .150,.494 .226,.496',c,k2+.0095,.062);P('M.226,.496L.262,.508',skin,k2+.0095,.040);P('M.262,.512L.284,.530M.264,.506L.290,.516M.264,.500L.288,.500',skin,k2+.0098,.014);N('M.012,.740C-.018,.690 -.024,.624 .000,.570','#ffb070',.35,.010);N('M.030,.534C.090,.500 .150,.480 .220,.478','#0e1824',.45,.012);N('M.206,.516L.212,.474','#1a2a3a',.6,.008)};
// a real donkey, seen from the side, balking: legs braced, weight back, ears flat
const jenny=(o,x,y,h,z,{flip}={})=>{const neg=d=>flipd(d,flip).replace(/(-?[\d.]+) (-?[\d.]+)/g,(_,a,b)=>`${a} ${-b}`),P=(d,f,k,w)=>o.put(neg(d),f,k,w?{lw:w,s:1}:{s:1}),T=(d,f,a,w)=>o.tone(neg(d),f,a,w),R=rng(4),C={y:[-1.450,-.05],c:['#b8a99a','#978778','#6e6054']},D='#6a5c50',K='#2a211c';o.at(x,y,h,0,()=>{
  const leg=(pts,c,k,a,b)=>{for(let i=0;i<pts.length-1;i++){const u=i/(pts.length-1),w=a+(b-a)*u;P(`M${pts[i]}L${pts[i+1]}`,c,k,w)}const[e,f2]=pts.at(-1).split(',').map(Number);P(`M${e-.05},${f2-.005}L${e-.04},${f2+.055}L${e+.04},${f2+.055}L${e+.065},${f2-.005}Z`,K,k+.0005)};
  leg(['.40,.62','.54,.36','.62,.20','.68,.05'],D,z-.003,.150,.066);leg(['-.40,.62','-.24,.44','-.38,.24','-.28,.05'],D,z-.003,.180,.066);
  P('M-.66,.92C-.76,.84 -.78,.66 -.75,.50',D,z-.001,.035);P('M-.75,.54C-.79,.44 -.78,.36 -.74,.28C-.71,.36 -.70,.46 -.72,.54Z',K,z-.001);
  // body and neck
  P('M-.64,.94C-.48,1.05 -.30,1.00 -.10,.93C.06,.89 .22,.92 .36,1.00C.44,1.10 .50,1.26 .56,1.40L.80,1.28C.76,1.10 .72,.94 .64,.82C.62,.66 .56,.54 .44,.50C.24,.42 .0,.41 -.22,.47C-.40,.48 -.60,.56 -.68,.70C-.72,.80 -.70,.88 -.64,.94Z',C,z);
  P('M.44,.50C.24,.42 .0,.41 -.22,.47C-.34,.48 -.42,.50 -.48,.53C-.30,.57 .10,.56 .50,.58Z','#d8ccbe',z+.0005);
  leg(['.46,.66','.62,.40','.72,.22','.80,.05'],C.c[1],z+.001,.170,.070);leg(['-.52,.70','-.34,.46','-.52,.25','-.42,.05'],C.c[1],z+.001,.230,.070);for(const q of['.72,.22','-.52,.25'])P(`M${q}h.001`,'#a8998a',z+.0015,.088);
  T('M-.60,.90C-.44,.80 -.40,.62 -.50,.52M.40,.96C.34,.80 .36,.64 .46,.54','#3a3028',.45,.022);T('M.30,.99C.32,.84 .31,.70 .34,.58','#4a3e36',.75,.045);T('M-.62,.95C-.44,1.03 -.26,.98 -.10,.93C.06,.89 .22,.92 .34,.99','#4a3e36',.8,.035);T('M-.56,.99C-.40,1.03 -.26,.98 -.12,.94','#fff0e0',.35,.012);
  // mane
  for(let i=0;i<17;i++){const u=i/16,a=.36+u*.24,b=1.00+u*.44;P(`M${a},${b}L${a-.055+R()*.02},${b+.055+R()*.02}`,K,z+.001,.026)}
  // far ear, head, near ear laid back
  P('M.70,1.50C.62,1.64 .50,1.76 .34,1.80C.38,1.68 .46,1.54 .58,1.45Z',D,z+.001);
  P('M.55,1.38C.55,1.50 .66,1.56 .78,1.50C.90,1.42 1.00,1.28 1.10,1.17C1.18,1.10 1.17,.98 1.08,.96C1.00,.94 .94,.98 .90,1.03C.84,1.09 .74,1.13 .66,1.19C.58,1.24 .54,1.30 .55,1.38Z',C,z+.003);
  P('M1.10,1.17C1.18,1.10 1.17,.98 1.08,.96C1.00,.94 .94,.98 .91,1.03C.95,1.10 1.02,1.16 1.10,1.17Z','#e8ddd0',z+.0035);P('M1.115,1.09C1.13,1.085 1.135,1.065 1.12,1.055','#2a1a16',z+.004,.022);T('M1.14,1.02C1.10,1.005 1.06,1.00 1.02,.995','#4a3a32',.8,.012);T('M.62,1.24C.70,1.24 .76,1.22 .80,1.16','#4a3e36',.5,.016);
  T('M.74,1.34C.76,1.39 .84,1.39 .87,1.33C.84,1.29 .77,1.29 .74,1.34Z','#d8ccbe',.9);P('M.775,1.340C.79,1.362 .82,1.362 .835,1.338C.82,1.318 .79,1.318 .775,1.340Z','#140c0a',z+.0045);P('M.812,1.347h.001','#e8f0ff',z+.005,.010);T('M.755,1.352C.78,1.382 .825,1.382 .855,1.345','#2a211c',.95,.014);T('M.86,1.30C.92,1.24 .97,1.18 1.00,1.12','#4a3e36',.35,.020);
  P('M.72,1.52C.66,1.70 .52,1.84 .33,1.90C.36,1.76 .44,1.58 .58,1.46C.64,1.44 .71,1.46 .72,1.52Z',C.c[1],z+.005);P('M.66,1.53C.60,1.66 .50,1.77 .39,1.83C.42,1.72 .49,1.60 .60,1.51Z','#d8b8a8',z+.0055);T('M.34,1.89C.36,1.86 .40,1.84 .44,1.81',K,.9,.04);
  P('M.58,1.46C.60,1.54 .66,1.58 .72,1.55','#4a3e36',z+.006,.03);
  // rope halter
  T('M.92,1.06C.95,1.14 .98,1.20 1.02,1.24M.66,1.20C.66,1.34 .68,1.42 .74,1.52M.98,1.16C.86,1.18 .76,1.20 .66,1.24','#b03a2a',.95,.026);
  for(let i=0;i<60;i++){const a=-.60+R()*1.0,b=.60+R()*.32;T(`M${a},${b}l-.03,-.02`,i%2?'#5a4c42':'#d8ccc0',.35,.008)}})};
POSE.ride={h:[0,.06],n:[-.04,.40],f:[[.10,-.27],[.12,-.26]],k:[[.15,-.03],[.17,-.02]],e:[[-.17,.52],[.09,.24]],a:[[-.30,.66],[.21,.17]],v:[.035,.085]};
POSE.trudge={h:[0,.485],n:[.055,.80],f:[[-.19,.03],[.17,0]],k:[[-.06,.25],[.13,.26]],e:[[.06,.62],[.06,.62]],a:[[.12,.60],[.12,.60]],v:[.030,.098]};
// words cut into wood: each line set as wide as the post
const carve=(o,x,y,w,lines,{c='#1a0c08',lh=1.02,max=18}={})=>{const g=o.c;g.save();g.globalCompositeOperation='source-atop';g.textBaseline='alphabetic';g.textAlign='center';let Y=y;for(const l of lines){g.font='700 20px Georgia,"Times New Roman",serif';const s=Math.min(max,20*w/g.measureText(l).width);Y+=s*lh;g.font=`700 ${s}px Georgia,"Times New Roman",serif`;g.fillStyle='rgba(255,220,170,.35)';g.fillText(l,x+.7,Y+.9);g.fillStyle=c;g.fillText(l,x,Y)}g.restore();return Y};

// ---- Leviticus
add('bull','LEV.1','He lays his hand on the head of his best bull. It will die in his place (1:3-4)','day',[.24,.30],'dust',o=>{
  o.put(ridge(318,18,17).d,'#d8a078',.1);ground(o,356,['#d8a870','#80583c','#241816'],.4,23);meet(o,96,370,1.050,.34,{lit:0});fence(o,376,44,.42,{x0:206});
  for(const[x,h,f]of[[226,132,0],[262,138,1]])priest(o,x,396,h,.66,'stand',{flip:f});
  bronze(o,52,414,118,58,.78,{fire:1.250});pool(o,60,418,90,20,'#ffb060',.8);
  bull2(o,150,426,142,.92,{y:[-1.100,0],c:['#9a5436','#6a3424','#3a1a14']},{});fig(o,362,426,222,.95,'#3e566a','reach',{flip:1,beard:1,cape:'#2c3e50',sash:'#d8b070',wind:.3});rocks(o,'M-10 440V434L200 438 410 432V440Z')},{rays:1.4});

add('horns','LEV.4','A priest touches blood to the horns of the altar, in front of the veil, for a sin nobody meant to do (4:2-7)','room',[.70,.40],'dust',o=>{const R=rng(8);
  o.put('M-5 -5H405V120H-5Z',{y:[40,120],c:['#07060c','#141018']},.3);veilCloth(o,-5,405,96,366,.31);for(const x of[-2,132,268,402])o.put(`M${x-7} 372V82H${x+7}V372Z`,{x:[x-7,x+7],c:['#5a3412','#ffe08a','#8a5a20']},.36,{s:1});o.put('M-5 98H405','#c8922e',.361,{lw:5,s:1});
  o.put('M-5 366H405V440H-5Z',{y:[362,430],c:['#5a4030','#0c090d']},.5);pool(o,250,410,170,30,'#ffc880',.9);for(let i=0;i<6;i++)puff(o,262,300,40+i*22,'#ffb860',.13);
  const[hx,hy]=goldAltar(o,250,430,96,128,.90);for(let i=0;i<30;i++)puff(o,268+Math.sin(i*.55)*(4+i*1.100),278-i*7.500,9+i*2.100,['#e8e0e4','#b8b0c0'][i%2],.15);
  // wet blood on the horn: it coats the tip, then runs
  o.put(`M${hx} ${hy-2}C${hx-7} ${hy+4} ${hx-10} ${hy+11} ${hx-11} ${hy+17}C${hx-9} ${hy+15} ${hx-8} ${hy+21} ${hx-5} ${hy+17}C${hx-3} ${hy+22} ${hx-1} ${hy+16} ${hx+1} ${hy+20}C${hx+3} ${hy+14} ${hx+2} ${hy+6} ${hx} ${hy-2}Z`,{y:[hy,hy+22],c:['#c81a1c','#86080e']},.955,{s:1});
  for(const[a,b,l,w]of[[-8,15,34,2],[-4,17,70,2.600],[1,18,46,1.800],[5,30,64,1.500]]){o.put(`M${hx+a} ${hy+b}C${hx+a-1.500} ${hy+b+l*.35} ${hx+a+1.800} ${hy+b+l*.7} ${hx+a} ${hy+b+l}`,'#8e0a10',.956,{lw:w,s:1});o.put(`M${hx+a} ${hy+b+l-3}q${-w*1.300} 6 0 8q${w*1.300} -2 0 -8Z`,'#ae1016',.957,{lw:w*.7,s:1});o.tone(`M${hx+a-w*.2} ${hy+b+5}v${l-6}`,'#ff9a90',.5,.7)}o.tone(`M${hx-5} ${hy+6}q-3 5 -3 8`,'#ffc0b4',.8,1.500);
  priest(o,118,430,240,.95,'daub');const[a,b]=hand(118,430,240,'daub',0),[c,d]=hand(118,430,240,'daub',0,0);
  o.put(`M${a} ${b}L${hx-7} ${hy+4}`,'#7a5238',.96,{lw:6.500,s:1});o.put(`M${hx-12} ${hy+2}L${hx-6} ${hy+5}`,'#b81418',.961,{lw:7,s:1});
  // the bowl, in his other hand
  o.put(`M${c-15} ${d-9}C${c-14} ${d+13} ${c+22} ${d+13} ${c+24} ${d-9}Z`,{x:[c-15,c+24],c:['#7a4a18','#ffe9a0','#e0a83c','#7a4a18']},.965,{s:1});o.put(`M${c-15} ${d-9}a19.500 5 0 1 0 39 0a19.500 5 0 1 0 -39 0`,'#f0c868',.966,{s:1});o.put(`M${c-12} ${d-9}a16.500 3.600 0 1 0 33 0a16.500 3.600 0 1 0 -33 0`,'#8a0a10',.967,{s:1});o.tone(`M${c-6} ${d-10}q8 -2 16 0`,'#ff9088',.7,1.200);
  o.put(`M${c-9} ${d+5}q4 5 10 3M${c-10} ${d+1}q4 4 9 3`,'#7a5238',.968,{lw:4.500,s:1})},{lc:[1,.78,.44],rays:.05,dark:.2});

add('allnight','LEV.6','The whole camp sleeps. One priest feeds the fire that must never go out (6:9-13)','night',[.80,.24],'embers',o=>{const R=rng(9);
  moon(o,322,112,12);o.put(ridge(300,26,17,{rough:.6}).d,'#1e2a40',.12);ground(o,322,['#38404e','#1a2030','#0a0d14'],.2,23);
  for(let i=0;i<46;i++){const u=R(),x=R()*410,y=318+u*46;tent(o,x,y,.18+u*.34,.21+u*.12,{lit:0,c:['#46505e','#2c3444','#161c28']})}meet(o,308,366,.72,.36,{lit:0,c:['#5a3038','#241420']});fence(o,384,34,.44,{c:'#8a90a4',shade:'#3e4456',gap:[118,250]});
  o.put('M-10 440V392C100 380 300 380 410 392V440Z',{y:[384,440],c:['#4a3a3a','#0c0a10']},.6);pool(o,196,408,180,34,'#ff9a40',1);
  bronze(o,196,420,146,70,.86,{fire:1.550});for(let i=0;i<5;i++)puff(o,196,300,60+i*24,'#ff9a48',.10);smoke(o,204,232,170,26,['#5a4a54','#3a3240'],.12,4,.3);
  priest(o,62,426,212,.95,'pour');{const[a,b]=hand(62,426,212,'pour',0);for(const[k,c]of[[0,'#6a4426'],[7,'#4a2e1a'],[14,'#7a5230']])o.put(`M${a-46} ${b+4+k*.7}L${a+30} ${b-10+k}`,c,.96,{lw:7,s:1})}},{dark:.3,lc:[.74,.84,1],rays:.3});

add('ear','LEV.8',"Moses touches the ram's blood to Aaron's ear, his thumb and his toe, so all of him belongs to God (8:22-24)",'day',[.52,.28],'dust',o=>{
  o.put(ridge(320,18,17).d,'#d8a078',.1);ground(o,362,['#d8a870','#80583c','#241816'],.4,23);meet(o,206,376,1.150,.34,{lit:1});fence(o,380,42,.42,{gap:[80,330]});for(const[x,h,f]of[[22,140,0],[56,146,0],[356,144,1],[390,138,1]])priest(o,x,402,h,.66,'stand',{flip:f});
  hip(o,240,428,250,.93,'stand',{flip:1});{const[X,Y]=hp(240,428,250,'stand',1);o.put(`M${X+4} ${Y-3}c-4 -1 -6 6 -2 9`,'#8a5e44',.945,{lw:3.500,s:1});o.put(`M${X+4} ${Y+1}h.1`,'#c8181c',.97,{lw:8,s:1});o.put(`M${X+5} ${Y+5}q3 8 1 17`,'#a80f16',.971,{lw:2.500,s:1});const[a,b]=hand(240,428,250,'stand',1);o.put(`M${a-3} ${b+3}l-5 6`,'#c8181c',.97,{lw:7,s:1});o.put('M214 425h8','#c8181c',.97,{lw:7,s:1})}
  moses(o,136,428,246,.95,'weep',{cape:'#3c5064',wind:.3});{const[a,b]=hand(136,428,246,'weep',0),[X,Y]=hp(240,428,250,'stand',1);o.put(`M${a} ${b}L${X-2} ${Y+3}`,'#7a5238',.955,{lw:10,s:1});o.put(`M${X-3} ${Y+3}h.1`,'#c8181c',.972,{lw:8,s:1})}
  o.put('M178 326C182 346 212 346 216 326Z',{x:[178,216],c:['#8a5a24','#ffe08a','#8a5418']},.965,{s:1});o.put('M180 326C186 322 208 322 214 326C208 331 186 331 180 326Z','#a80f16',.966,{s:1});rocks(o,'M-10 440V434L200 438 410 432V440Z')},{rays:1.3});

add('firefall','LEV.8','Fire comes out from the Lord and burns up the offering. Everyone shouts and falls face down (9:22-24)','dusk',[.52,.44],'embers',o=>{const R=rng(12);
  o.put(ridge(312,24,17,{rough:.6}).d,'#8a4a3a',.12);for(const[x,s]of[[24,.7],[372,.7],[80,.5],[330,.5]])tent(o,x,350,s,.2,{lit:0});ground(o,356,GR.sand,.36,23);meet(o,208,362,1.250,.34,{lit:2});for(let i=0;i<9;i++)puff(o,208,300,40+i*18,'#fff0c0',.22);
  // the fire, out of the doorway and over the altar
  o.put('M172 262C150 300 150 330 168 366H248C268 330 264 300 246 262C226 246 190 246 172 262Z','#fff6d8',.50,{l:1});for(let i=0;i<30;i++){const u=i/29;o.flame(208+(R()-.5)*(60+u*90),300+u*88,16+R()*14,50+R()*60,.9)}
  bronze(o,208,402,132,46,.66,{fire:2.600});for(let i=0;i<60;i++){const a=-R()*3.140,q=40+R()*130;o.put(`M${208+Math.cos(a)*q} ${330+Math.sin(a)*q}l${Math.cos(a)*9} ${Math.sin(a)*9}`,'#ffd890',.67,{lw:1+R()*1.800,l:.97})}pool(o,208,414,230,26,'#ffc070',1);
  crowdOn(o,x=>404,-6,120,4,86,.74,SK,5,i=>({beard:i%2,veil:i%2?0:'#c8803a'}),['bow','worship','raise']);crowdOn(o,x=>404,292,408,4,86,.74,SK,9,i=>({flip:1,beard:i%2,veil:i%2?0:'#8a3a4a'}),['worship','bow','raise']);
  fig(o,80,428,186,.95,'#5a3a44','worship',{hair:'#1a100c',veil:'#c8803a'});fig(o,332,428,186,.95,'#3e4c5e','worship',{flip:1,beard:1,hair:'#1a100c'});fig(o,200,432,150,.955,'#7a5030','worship',{beard:1})},{rays:2,fogA:.5});

add('strange','LEV.10','Nadab and Abihu bring fire God never asked for, and fire comes out from the Lord (10:1-2)','fire',[.80,.52],'embers',o=>{const R=rng(3);
  o.put(ridge(308,20,17,{rough:.6}).d,'#4a1c1a',.12);ground(o,360,GR.red,.36,23);meet(o,330,384,1.500,.40,{lit:2,c:['#7a2a24','#2a1014']});for(let i=0;i<8;i++)puff(o,330,310,40+i*22,'#fff0c8',.25);
  // fire, sideways, out of the door
  for(let i=0;i<90;i++){const u=R(),x=312-u*312,y=330+(R()-.5)*(100+u*40)-u*10;o.flame(x,y+16,10+R()*16,24+R()*50,.75)}for(let i=0;i<26;i++){const y=270+R()*110,l=60+R()*220;o.put(`M306 ${y}Q${306-l*.5} ${y-14+R()*28} ${306-l} ${y+(R()-.5)*60}`,'#fff0b8',.60,{lw:1.500+R()*4,l:.97})}
  
  fig(o,196,424,210,.93,'#f0e4d0','recoil',{flip:0,beard:1,sash:'#8a3a5a',wind:1.500});turban(o,196,424,210,'recoil',.935,0);fig(o,86,428,214,.95,'#f0e4d0','fright',{beard:1,sash:'#8a3a5a',wind:1.200});turban(o,86,428,214,'fright',.955,0);
  o.at(262,246,1,.7,()=>0);censer(o,252,262,34,.96,{r:.9,smoke:0});censer(o,150,300,34,.96,{r:-.8,smoke:0});for(let i=0;i<26;i++)o.put(`M${150+R()*120} ${240+R()*110}h.1`,'#ffd070',.965,{lw:2+R()*4,l:.97});for(const[x,y,h]of[[168,420,60],[222,424,44],[100,428,50],[60,428,40]])o.flame(x,y,14,h,1);rocks(o,'M-10 440V434L200 438 410 432V440Z')},{rays:1.8});

add('silent','LEV.10','They carry his two sons out of the camp in their coats. "But Aaron remained silent" (10:3-5)','dusk',[.86,.60],'none',o=>{
  o.put(ridge(312,26,17,{rough:.6}).d,'#7a4438',.12);ground(o,350,GR.sand,.36,23);for(const[x,s]of[[250,.5],[300,.6],[372,.8]])tent(o,x,352,s,.22,{lit:0});smoke(o,60,340,240,34,['#3a2a2e','#5a4442'],.22,5,.25);meet(o,46,378,1.200,.38,{lit:0,c:['#6a2e2a','#241014']});
  // his cousins carry them away
  for(const[x,y,c]of[[226,410,.74],[352,402,.66]]){fig(o,x-40,y,112,c,'#4a4a56','carry',{beard:1});fig(o,x+40,y,112,c,'#5a4a3a','carry',{beard:1});o.put(`M${x-66} ${y-118}H${x+72}`,'#4a2e1c',c+.01,{lw:5,s:1});bodyOn(o,x+2,y-120,116,c+.02,'#f4ecdc');o.tone(`M${x-40} ${y-130}h60`,'#3a2018',.4,6)}
  crowdOn(o,x=>388,262,410,5,70,.5,DK,5,i=>({flip:1,veil:i%2?'#5a3a44':0,beard:i%2===0}),['grieve','weep','sad']);
  hip(o,112,428,256,.95,'sad',{});moses(o,24,420,206,.90,'sad',{wind:.2});rocks(o,'M-10 440V434L200 438 410 432V440Z')},{rays:.9,cloud:1,fog:[.70,.42,.32]});

add('menu','LEV.11','What may Israel eat? Locusts, yes. Pigs, no (11:7, 11:22)','night',[.42,.66],'embers',o=>{const R=rng(6);
  o.put(ridge(312,22,17,{rough:.6}).d,'#262f46',.12);for(const[x,s]of[[40,.8],[110,.5]])tent(o,x,352,s,.2,{});ground(o,356,['#5a463c','#2a2028','#0a090e'],.36,23);
  // the pig walks free
  for(let i=0;i<6;i++)puff(o,330,372,50+i*20,'#ff9a48',.10);pig(o,338,382,42,.52,{});for(const[x,s]of[[306,13],[292,12],[279,13]])pig(o,x,383,s,.53,{});
  for(let i=0;i<6;i++)puff(o,170,370,40+i*28,'#ff9a48',.13);pool(o,186,406,200,34,'#ffa050',1);
  fig(o,48,414,206,.80,'#4a5a6a','sit',{beard:1,cape:'#2e3a48'});
  o.flame(176,412,34,96,1);o.flame(156,414,18,52,.9);o.flame(198,414,18,56,.9);for(let i=0;i<6;i++)o.put(`M${140+i*8} ${424-i%2*4}L${212-i*7} ${418+i%3*3}`,'#3a2216',.88,{lw:8,s:1});
  // dinner, on a stick
  {const[a,b]=hand(48,414,206,'sit',1);o.put(`M${a-6} ${b+4}L204 292`,'#8a5a34',.89,{lw:4,s:1});for(const k of[.40,.55,.70,.85,1.000])locust(o,a-6+(210-a)*k,b+4+(292-b-4)*k-4,17,.90,0,-.32)}
  fig(o,112,430,140,.94,'#c8803a','sit',{hair:'#1a100c'});fig(o,262,430,150,.94,'#3a8a6a','raise',{flip:1,hair:'#1a100c'});{const[a,b]=hand(262,430,150,'raise',1),[c,d]=hand(262,430,150,'raise',1,0);locust(o,(a+c)/2+2,b-6,26,.96,1,-.10)}
  o.put('M16 428C20 408 84 408 88 428Z','#8a5a34',.955,{s:1});for(let i=0;i<7;i++)locust(o,30+i*8,410-(i%2)*4,17,.956,i%2,(i-3)*.1);rocks(o,'M-10 440V435H410V440Z')},{dark:.2,lc:[1,.66,.34],rays:.5});

add('doves','LEV.12',"She can't afford a lamb, so she brings two doves. Mary will bring the same for Jesus (12:6-8, Luke 2:24)",'dawn',[.80,.44],'dust',o=>{
  o.put(ridge(316,18,17).d,'#c89080',.1);ground(o,360,['#e0b890','#8a6450','#2a1c1a'],.38,23);for(const[x,s]of[[28,.7],[80,.5]])tent(o,x,354,s,.22,{lit:0});meet(o,322,386,1.450,.40,{lit:1});fence(o,378,40,.38,{x1:180});
  // ahead of her, someone who could pay for the lamb
  priest(o,300,418,210,.88,'reach',{flip:1});
  fig(o,150,428,240,.95,'#3a6a94','hold',{veil:'#f0e0c0',hair:'#1a100c',sash:'#d8a050',wind:.2,cape:'#8a3a4a'});{const[a,b]=hand(150,428,240,'hold',0);babe(o,a-12,b+2,1.500,.96,0);}
  // the doves
  dove(o,193,322,52,0,.966,{up:0,flip:1});dove(o,233,322,52,0,.967,{up:0,c:'#e8dcd4'});o.put('M176 330C178 356 250 356 252 330Z',{y:[330,352],c:['#c08a50','#5a3820']},.968,{s:1});for(let i=0;i<9;i++)o.tone(`M${180+i*8.500} 332l${(4-i)*.8} 17M178 ${336+i*2}h72`,'#3a2010',.5,1.200);o.put('M196 344C190 340 184 336 180 330','#94643f',.971,{lw:10,s:1});rocks(o,'M-10 440V434L200 438 410 432V440Z')},{rays:1.4});

add('leper','LEV.13','Torn clothes, loose hair, his mouth covered. "Unclean, unclean!" He lives alone, outside the camp (13:45-46)','dusk',[.18,.60],'dust',o=>{const R=rng(4);
  o.put(ridge(322,14,17,{rough:.6}).d,'#a05a44',.12);ground(o,346,GR.sand,.28,23);for(let i=0;i<26;i++){const x=R()*230;tent(o,x,346+R()*8,.16+R()*.22,.24+R()*.04,{})}smoke(o,70,330,90,10,['#c88868','#8a5a4a'],.16,5,.2);smoke(o,150,332,80,8,['#c88868','#8a5a4a'],.16,8,.2);
  // the people going back in
  for(const[x,h,c,p]of[[96,60,'#5a3a34','walk'],[128,52,'#3e4458','walk'],[150,34,'#8a5a34','walk']])fig(o,x,372,h,.42,c,p,{flip:1});
  o.put('M150 440C190 402 250 384 320 380C360 378 400 386 410 392V440Z',{y:[380,440],c:['#5a3a30','#120c10']},.86);tree(o,384,402,150,.88,'#2a1a18',['#4a3428'],7);
  const x=276,y=418,h=246;fig(o,x,y,h,.95,'#8a7462','weep',{flip:1,beard:'#2a1c16',hair:'#2a1c16',skin:'#a88a74',wind:.5});
  // rags, sores, the hand at his mouth
  {const[X,Y]=hp(x,y,h,'weep',1);o.put(`M${X+14} ${Y-10}C${X+30} ${Y+4} ${X+24} ${Y+26} ${X+38} ${Y+44}L${X+28} ${Y+48}C${X+18} ${Y+32} ${X+20} ${Y+16} ${X+6} ${Y+4}Z`,'#2a1c16',.955,{s:1});o.put(`M${X-14} ${Y+2}L${X+12} ${Y+1}L${X+10} ${Y+15}L${X-10} ${Y+18}Z`,'#c8b8a4',.96,{s:1});const[a,b]=hand(x,y,h,'weep',1,0);for(let i=0;i<12;i++)o.put(`M${X-8+R()*18} ${Y-10+R()*9}h.1`,'#f0dcd0',.957,{lw:2+R()*2.500,s:1});for(let i=0;i<10;i++)o.put(`M${a-4+R()*22} ${b-4+R()*20}h.1`,'#f0dcd0',.957,{lw:2+R()*3,s:1})}
  for(let i=0;i<9;i++)o.put(`M${x-42+i*11} ${y-10-R()*16}l${3+R()*3} ${16+R()*10} ${4} ${-18}Z`,['#5a3a30','#3a2620'][i%2],.956,{s:1});for(const[a,b,l]of[[-10,150,30],[12,116,40],[-22,84,34],[6,62,30],[26,96,26]])o.put(`M${x+a} ${y-b}l7 ${l*.3} -4 ${l*.35} 7 ${l*.35} -10 ${-l*.3} 1 ${-l*.4}Z`,'#8a6a56',.956,{s:1}),o.tone(`M${x+a} ${y-b}l7 ${l*.3} -4 ${l*.35} 7 ${l*.35}`,'#2a1a14',.7,1.600);rocks(o,'M-10 440V430L120 434 410 432V440Z')},{rays:1.2});

add('birdfree','LEV.13','He is healed. The priest dips a living bird in the blood of the one that died, and lets it fly (14:4-7)','day',[.66,.32],'dust',o=>{
  o.put(ridge(326,16,17).d,'#c8a070',.1);const g=ground(o,352,['#a8a05a','#5a5a34','#1a1c16'],.34,23);wheat(o,-6,406,240,26,.40,4,y=>380+Math.sin(y)*8,{c:['#c8b860','#8a9a4a','#e0d080']});for(const[x,s]of[[26,.5],[70,.4],[372,.5]])tent(o,x,348,s,.2,{lit:0});
  water(o,'M-10 398C80 390 180 404 260 400S380 392 410 398V416C340 410 260 420 180 416S60 408 -10 416Z',[392,416],[.6,.8],['#dff0f0','#6aa0ac','#2a5a68']);
  dove(o,242,196,92,-.38,.90,{blood:1});for(let i=0;i<7;i++)o.put(`M${206-i*7} ${226+i*9}h.1`,'#b8141a',.89,{lw:4.500-i*.4,s:1});
  priest(o,104,426,236,.95,'raise');fig(o,318,428,226,.95,'#e8dcc4','beg',{flip:1,beard:'#2a1c16',hair:'#2a1c16',wind:.3});
  o.at(196,424,1,0,()=>{o.put('M-17 -30H17L13 -24C24 -16 22 -2 11 0H-11C-22 -2 -24 -16 -13 -24Z',{x:[-22,22],c:['#d8935a','#8a4c2c']},.96,{s:1});o.put('M-16 -30a16 4.500 0 1 0 32 0a16 4.500 0 1 0 -32 0','#8a0c12',.961,{s:1})});o.put('M150 420l30 -6M152 414l26 6','#8a4a2a',.955,{lw:5,s:1});o.put('M176 412q8 -8 10 -16M174 416q12 -6 18 -12','#5a7a3a',.956,{lw:3,s:1});rocks(o,'M-10 440V434L200 438 410 432V440Z')},{rays:1.7});

add('stream','LEV.15','He washes in running water, and then he can go home (15:13)','dusk',[.36,.55],'dust',o=>{const R=rng(7);
  o.put(ridge(316,22,17,{rough:.6}).d,'#a85c44',.12);ground(o,338,GR.sand,.24,23);for(const[x,s]of[[292,.55],[334,.7],[384,.9],[256,.4]])tent(o,x,348,s,.28,{});
  water(o,'M40 340C120 344 200 352 230 366C290 380 380 388 410 392V440H-10V356C0 346 20 340 40 340Z',[340,440],[.34,.9],['#ffc088','#c87a58','#3a3a4a']);
  o.put('M250 440C262 402 300 384 350 380C390 378 400 384 410 388V440Z',{y:[380,440],c:['#7a4a3a','#160e10']},.90);for(const[x,c]of[[300,'#5a6a7a'],[330,'#8a7a5a']])o.put(`M${x-20} 392C${x-14} 380 ${x+14} 380 ${x+22} 392L${x+14} 406 ${x-12} 404Z`,c,.93,{s:1});
  fig(o,142,452,230,.90,'#8a5e42','raise',{bare:1,beard:1,skin:'#8a5e42',sash:'#8a5e42'});
  // water over him, and round him
  for(let i=0;i<70;i++){const a=(R()-.5)*1.600,X=142+a*70,Y=196+R()*10;o.put(`M${142+a*40} ${188-R()*8}Q${X} ${Y+20} ${X+a*16} ${Y+60+R()*110}`,'#ffe8d0',.91,{lw:.8+R()*2,s:1,a:.55})}
  o.put('M40 392C70 384 90 392 112 388C130 384 160 392 180 387C200 384 230 392 256 390V440H20Z',{y:[386,440],c:['#f0a878','#7a5450','#2a2c3a']},.93,{w:.9});for(let i=0;i<4;i++)o.put(`M${142-52-i*18} ${396+i*8}Q142 ${388+i*9} ${142+52+i*18} ${396+i*8}`,'#ffe8d0',.935,{lw:2,w:.8,a:.8});for(let i=0;i<40;i++)o.put(`M${90+R()*104} ${392+(R()-.5)*14}h.1`,'#fff4e4',.94,{lw:1.500+R()*3,s:1});rocks(o,'M-10 440V434H410V440Z')},{rays:1.5});

add('veil','LEV.16','Once a year, one man goes behind the veil. The smoke hides the glory, so he does not die (16:2, 16:12-13)','room',[.66,.48],'embers',o=>{const R=rng(5);
  o.put('M-5 -5H405V370H-5Z',{y:[80,370],c:['#1a1020','#4a2e34']},.3);for(let i=0;i<9;i++)puff(o,268,270,40+i*24,'#fff0c8',.26);o.put('M-5 366H405V440H-5Z',{y:[362,430],c:['#7a5840','#120c10']},.5);pool(o,262,400,190,40,'#ffeab8',1);for(let i=0;i<26;i++)o.tone(`M268 268L${268+Math.cos(i*.2417)*420} ${268-Math.sin(i*.2417)*420}`,'#fff0c8',.07,10);
  arkBox(o,268,404,146,.72,{});for(let i=0;i<9;i++)puff(o,268,286,24+i*18,'#fffbe8',.24);
  for(let i=0;i<70;i++){const u=R();puff(o,190+R()*190,350-u*230,24+R()*30,['#f0e4d8','#c8b8b8','#fff4e0'][i%3],.13)}
  // the veil, pulled back
  {const L='M-10 60H118C112 190 104 300 74 440H-10Z',Q='M346 60H410V440H366C356 300 348 190 346 60Z';for(const[d,x0,x1]of[[L,-10,150],[Q,300,460]]){o.c.save();o.d.save();const p=new Path2D(d);o.c.clip(p);o.d.clip(p);veilCloth(o,x0,x1,60,440,.80,{});o.c.restore();o.d.restore()}for(let i=0;i<5;i++)o.tone(`M${100-i*20} 60C${98-i*20} 200 ${88-i*19} 320 ${62-i*17} 440`,'#04040c',.5,6);o.put('M118 60C112 190 104 300 74 440','#e8c060',.805,{lw:3,s:1});o.put('M346 60C348 190 356 300 366 440','#e8c060',.805,{lw:3,s:1})}
  priest(o,122,428,236,.95,'grip',{...GRAY,sash:'#e0d4bc'});{const[a,b]=hand(122,428,236,'grip',0);censer(o,a+13,b+6,34,.96,{smoke:1.300})}},{rays:2.2,lc:[1,.90,.64],dark:.1,fog:[.40,.30,.30]});

add('scapegoat','LEV.16','The goat carries every sin of Israel away into the wilderness, and never comes back (16:20-22)','dusk',[.74,.62],'dust',o=>{const R=rng(8);
  o.put(ridge(310,40,31,{rough:.62}).d,'#8a4436',.12);o.put(ridge(338,26,9,{rough:.62}).d,'#6a3630',.24);ground(o,372,['#a05c40','#4a2a28','#120b0f'],.42,23,{rough:.6});for(let i=0;i<14;i++)o.tone(`M${R()*400} ${384+R()*46}l${10+R()*24} ${3+R()*4}`,'#1a0e0e',.6,2);
  // the man who brought it, already small, going home
  fig(o,54,384,62,.5,'#3e3440','walk',{flip:1,staff:1,cape:'#2a2430'});for(const[x,s]of[[14,.16],[26,.13]])tent(o,x,362,s,.3,{lit:'#ffc060'});
  for(let i=0;i<13;i++)o.put(`M${84+i*13} ${394+i*1.700}l5 -1`,'#3a2020',.6,{lw:2.600,s:1});
  // everything it carries
  for(let i=0;i<120;i++){const u=R(),x=286-u*250+(R()-.5)*40,y=300-u*34+(R()-.5)*(70+u*60);puff(o,x,y,20+R()*30,['#0c080c','#1e1216','#2a1418'][i%3],.42)}for(let i=0;i<40;i++){const u=R();puff(o,300-u*70,328-u*20+(R()-.5)*30,16+R()*16,'#0a070b',.45)}
  goat2(o,262,424,136,.95,{y:[-1.200,0],c:['#e8d8c0','#c0a88c','#8a7058']},{});o.put('M-10 440V432L160 428 410 434V440Z','#120c10',.96)},{rays:1.4,fogA:.8});

add('dust','LEV.17','"The life of the flesh is in the blood." Before he carries the deer home, the hunter covers its blood with dust (17:11-14)','day',[.24,.40],'dust',o=>{const R=rng(2);
  o.put(ridge(312,30,41,{rough:.6}).d,'#b07a54',.12);o.put('M-10 352C100 342 300 344 410 352V440H-10Z',{y:[344,440],c:['#f0d0a0','#d0a070','#6a4632']},.40);for(let i=0;i<40;i++){const x=R()*400,y=362+R()*66;o.tone(`M${x} ${y}q8 -4 18 0`,i%2?'#fff0d0':'#8a6040',.4,1.500)}tree(o,46,360,120,.36,'#4a3226',['#7a7a3a','#9a9048','#5a5a2c'],11);
  // the blood, half of it already under dust
  o.put('M214 416C216 402 254 396 296 398C340 396 378 404 378 416C378 428 334 434 294 432C250 434 214 428 214 416Z',{y:[398,432],c:['#d01c20','#7a060c']},.80,{w:.6});o.tone('M250 408q40 -7 90 -2','#ff9a90',.6,2.500);o.put('M206 418C210 404 232 396 252 398C274 392 290 402 294 412C300 424 280 432 256 430C232 434 206 430 206 418Z',{y:[394,432],c:['#f4d8ac','#c89868']},.82,{s:1});for(let i=0;i<60;i++)o.put(`M${206+R()*110} ${398+R()*32}h.1`,['#f8e4c0','#c89868'][i%2],.825,{lw:2+R()*3,s:1});
  const x=150,y=428,h=258,g={y:[166,250],c:['#d89a5a','#b87440','#8a5230']};
  // the deer, over his shoulders: hind legs, body, then his head in front of it
  o.put('M60 214C52 236 54 256 48 282M76 218C72 240 76 262 72 288','#9a6238',.90,{lw:9,s:1});o.put('M48 282l-1 9M72 288l0 9','#2a1810',.901,{lw:9,s:1});o.put('M50 206C54 180 96 176 146 188C190 180 226 186 238 204C242 222 220 234 190 230C150 236 100 238 70 230C54 226 48 216 50 206Z',g,.91,{s:1});o.put('M52 204l-12 -8 4 14Z','#f4e8d4',.911,{s:1});o.tone('M72 226C110 234 160 232 200 226','#f8e4c4',.8,9);for(let i=0;i<9;i++)o.tone(`M${74+i*17} ${194+(i%3)*5}h.1`,'#f8e8cc',.8,4.500);
  o.put('M222 192C240 196 252 214 256 236L270 262C274 272 264 280 256 274L240 262C230 250 218 232 212 218Z',g,.915,{s:1});o.put('M264 270h.1','#1a0e0a',.918,{lw:8,s:1});o.tone('M246 244l6 4','#1a0e0a',.95,3.500);o.put('M238 226C228 222 220 226 216 234C226 238 236 236 240 232Z','#a86a3c',.919,{s:1});for(const d of['M248 226C266 226 282 216 290 200M266 224C270 236 280 242 292 240M278 214C288 220 298 218 306 212','M244 220C254 210 260 196 258 180M256 204C266 202 274 194 276 184'])o.put(d,'#e8d4b0',.917,{lw:5,s:1});
  fig(o,x,y,h,.94,'#4e6a3e','haul',{beard:1,cape:'#6a4a2c',sash:'#d8b070',wind:.3});o.put('M104 214C124 200 180 200 196 210L194 226C170 216 130 216 106 228Z',g,.93,{s:1});
  o.put('M186 214C190 240 186 256 180 282M172 216C174 242 168 258 162 282','#a86a3c',.952,{lw:9,s:1});o.put('M180 282l-1 9M162 282l-1 9','#2a1810',.953,{lw:9,s:1});{const[p,q]=hand(x,y,h,'haul',0,1);o.put(`M${p-8} ${q+4}h18`,'#7a5238',.955,{lw:12,s:1})}
  {const[a,b]=hand(x,y,h,'haul',0,0);o.put(`M${a-12} ${b-4}q12 12 26 -1l-3 8q-10 6 -20 1Z`,'#8a5e42',.96,{s:1});o.put(`M${a-9} ${b-5}q10 -7 20 0q-9 6 -20 0Z`,'#f0d0a0',.961,{s:1});for(let i=0;i<230;i++){const u=Math.pow(R(),.8);o.put(`M${a+6+(R()-.5)*(5+u*44)+u*18} ${b+4+u*(404-b)}h.1`,['#fff0d0','#e8c090','#c89868'][i%3],.962,{lw:1.200+R()*2.600,s:1})}}
  o.put('M318 440C352 408 380 372 372 334','#6a4426',.95,{lw:6,s:1});o.put('M318 440L372 334','#f4e8d4',.95,{lw:1.400,s:1})},{rays:.05,fogA:.4});

add('between','LEV.18',"Not like Egypt behind them. Not like Canaan ahead of them (18:1-5)",'dusk',[.50,.56],'dust',o=>{
  ground(o,322,GR.sand,.2,23);pyramid(o,62,330,150,96,.14,['#d88a5a','#7a4034']);pyramid(o,140,332,70,46,.13,['#c87a50','#7a4034']);o.put(ridge(334,10,17,{f:x=>bump(340,70,60)(x),rough:.6}).d,'#8a4a3a',.15);
  // the road, and everyone on it
  o.put('M186 322H214L330 440H70Z',{y:[322,440],c:['#ffd8a0','#c8885a','#7a4c38']},.30,{s:1});
  // the gods on either side
  o.at(58,424,200,0,()=>{const z=.86,g={x:[-.3,.3],c:['#c89058','#5a3426','#2a1816']};o.put('M-.30 0V-.12H.30V0Z',g,z,{s:1});o.put('M-.22 -.12V-.50H.10V-.32H.26V-.12Z',g,z,{s:1});o.put('M-.20 -.48C-.24 -.72 -.16 -.84 -.06 -.84H.08C.16 -.80 .14 -.60 .12 -.48Z',g,z,{s:1});o.put('M-.10 -.80C-.14 -.92 -.10 -1.02 -.06 -1.20L-.01 -1.04L.05 -1.22L.08 -1.02L.28 -.94C.30 -.90 .28 -.87 .24 -.87L.08 -.86L.06 -.80Z',{x:[-.14,.3],c:['#3a2420','#1a0e10']},z,{s:1});o.put('M.06 -.985h.001','#ffb040',z+.002,{lw:.034,l:.97});o.tone('M-.18 -.56H.12M-.20 -.64H.13M-.20 -.72H.13','#2e6a8a',.8,.03);o.tone('M-.20 -.30H.08M-.26 -.06H.26','#ffd888',.5,.02);o.put('M.02 -.56L.22 -.36','#5a3426',z+.002,{lw:.07,s:1})});
  o.at(344,424,206,0,()=>{const z=.86,g={x:[-.3,.3],c:['#2a1816','#5a3426','#c89058']};o.put('M-.32 0V-.12H.32V0Z',g,z,{s:1});o.put('M-.24 -.12C-.28 -.50 -.26 -.72 -.18 -.80H.18C.26 -.72 .28 -.50 .24 -.12Z',g,z,{s:1});o.put('M-.13 -.78L-.16 -1.0C-.12 -1.10 .12 -1.10 .16 -1.0L.10 -.74C.06 -.70 -.06 -.70 -.10 -.74Z',g,z,{s:1});o.put('M-.14 -1.02C-.34 -1.02 -.40 -1.16 -.34 -1.30M.14 -1.02C.34 -1.02 .40 -1.16 .34 -1.30','#e8c890',z,{lw:.05,s:1});for(const k of[-.07,.07])o.put(`M${k} -.95h.001`,'#ff8a30',z+.002,{lw:.04,l:.97});o.put('M-.12 -.24C-.12 -.52 .12 -.52 .12 -.24V-.16H-.12Z','#ff8a30',z+.002,{l:.97})});o.flame(344,386,18,44,1);
  const R=rng(4);const P=[];for(let i=0;i<90;i++){const u=Math.pow(R(),1.300);P.push([200+(R()-.5)*(30+u*150),330+u*96,10+u*120,u])}P.sort((a,b)=>a[1]-b[1]).forEach(([x,y,h,u],i)=>h<34?person(o,x,y,h,.32+u*.4,DK[i%5],{staff:i%6===0,flip:i%2}):fig(o,x,y,h,.32+u*.55,SK[i%5],i%3?'walk':'stand',{flip:i%2,veil:i%3===1?['#c8803a','#8a3a4a'][i%2]:0,beard:i%3!==1&&h>60,staff:i%5===0}));rocks(o,'M-10 440V436H410V440Z')},{rays:1.8,disc:1});

add('corner','LEV.19','He leaves the corners of his field uncut, for the poor and for the foreigner (19:9-10)','dusk',[.68,.52],'dust',o=>{
  o.put(ridge(316,16,17).d,'#c07048',.1);ground(o,340,['#d89a50','#8a5a30','#2a1a14'],.24,23);wheat(o,-6,210,210,44,.40,3,y=>366,{});for(const[x,s]of[[246,40],[290,46],[338,42],[384,50],[268,34],[362,36]])sheaf(o,x,372,s,.42,x);
  fig(o,316,392,136,.62,'#6a4a34','walk',{flip:0,beard:1,hood:'#c8a060'});{const[a,b]=hp(316,392,136,'walk');sheaf(o,a-22,b+34,58,.625,3)}
  o.put('M-10 440V392C120 384 280 396 410 388V440Z',{y:[388,440],c:['#a8703a','#2a1a12']},.7);wheat(o,-10,120,190,150,.80,8,440,{wind:.12});wheat(o,96,196,40,80,.78,9,436,{});
  fig(o,250,428,226,.95,'#5a3a5a','glean',{flip:1,veil:'#c8a878',hair:'#4a4440',sash:'#8a6a4a'});fig(o,352,428,214,.94,'#2e6a6a','kneel',{flip:1,beard:1,hood:'#e0b050',skin:'#4a2e20',cape:'#8a4a24'});{const[a,b]=hand(352,428,214,'kneel',1);sheaf(o,a-4,b+44,72,.96,5)}{const[a,b]=hand(250,428,226,'glean',1);sheaf(o,a+4,b+34,58,.965,7)}
  fig(o,206,430,110,.96,'#c8603a','stand',{hair:'#1a100c'});{const[a,b]=hand(206,430,110,'stand',1);sheaf(o,a+6,b+22,46,.965,9)}wheat(o,-10,90,60,120,.97,18,446,{wind:.12})},{rays:1.500});

add('molech','LEV.20',"Never give a child to Molech. God set His people apart (20:1-5, 20:26)",'fire',[.24,.52],'embers',o=>{const R=rng(5);
  o.put(ridge(306,24,17,{rough:.6}).d,'#4a1c1a',.12);ground(o,362,GR.red,.34,23);
  o.put('M-10 392H226V374H-10Z',{y:[374,392],c:['#6a3a2a','#24120f']},.44,{s:1});crowdOn(o,x=>388,-6,30,2,70,.5,['#1a0e10'],3,{},['raise','worship']);
  o.at(104,384,232,0,()=>{const z=.50,g={x:[-.36,.36],c:['#4a1e14','#d8783a','#7a3a1c','#2a100c']};o.put('M-.36 0V-.10H.36V0Z',g,z,{s:1});o.put('M-.30 -.10C-.34 -.40 -.32 -.62 -.22 -.70H.22C.32 -.62 .34 -.40 .30 -.10Z',g,z,{s:1});o.put('M-.14 -.68L-.18 -.88C-.14 -1.0 .14 -1.0 .18 -.88L.11 -.64C.06 -.58 -.06 -.58 -.11 -.64Z',g,z,{s:1});o.put('M-.16 -.92C-.38 -.90 -.44 -1.04 -.36 -1.18M.16 -.92C.38 -.90 .44 -1.04 .36 -1.18','#f0c078',z,{lw:.055,s:1});for(const k of[-.075,.075])o.put(`M${k} -.84h.001`,'#fff0a0',z+.002,{lw:.045,l:1});o.put('M-.18 -.18C-.20 -.56 .20 -.56 .18 -.18Z','#ffb040',z+.002,{l:.97});o.put('M-.26 -.54L-.30 -.34L-.10 -.24M.26 -.54L.30 -.34L.10 -.24','#a8582c',z+.004,{lw:.09,s:1})});o.flame(104,350,30,84,1);o.flame(88,350,16,50,1);o.flame(122,350,16,56,1);for(const x of[12,206])o.flame(x,376,14,50,1);pool(o,104,398,150,20,'#ff8a40',.9);
  for(const[x,h]of[[176,88],[222,82],[28,92]])fig(o,x,404,h,.62,'#1e1014','raise',{flip:x>100});
  // the one who leaves with his son
  o.put('M196 440C226 410 300 400 410 402V440Z',{y:[400,440],c:['#4a2420','#140a0c']},.86,{s:1});carrySon(o,296,424,268,.94);for(let i=0;i<9;i++)puff(o,196+i*9,418-R()*8,18,'#c8603a',.16);rocks(o,'M-10 440V434L200 438 410 432V440Z')},{rays:.9});

add('mourn','LEV.21',"Even when his own father dies, the high priest may not leave God's house to follow the body (21:10-12)",'storm',[.20,.40],'rain',o=>{
  o.put(ridge(310,26,17,{rough:.6}).d,'#3a4650',.12);ground(o,344,['#5a5a58','#2e3036','#0c0e12'],.24,23);for(const[x,s]of[[30,.6],[78,.45]])tent(o,x,346,s,.2,{lit:0,c:['#5a5a5e','#3a3c44','#1c1e26']});
  // the funeral
  for(const x of[72,150])fig(o,x,398,104,.52,'#2e2c34','carry',{flip:1});o.put('M46 290H178','#4a3626',.53,{lw:5,s:1});bodyOn(o,112,288,116,.54,'#e8e4dc');for(const[x,h,p,v]of[[196,100,'weep','#2a2630'],[222,96,'grieve',0],[24,104,'walk','#3a2e38']])fig(o,x,398,h,.52,'#3a3440',p,{flip:1,veil:v});
  // the doorway he does not cross
  o.put('M250 440V176H410V440Z',{y:[176,440],c:['#7a3430','#241014']},.70,{s:1});for(let i=0;i<9;i++)o.tone(`M${258+i*18} 176V440`,['#2a4a9a','#7a2a84','#e0c890'][i%3],.5,6);o.put('M268 440V206H382V440Z','#ffd890',.72,{l:.97});for(const x of[266,384])o.put(`M${x} 440V198`,'#e8b850',.73,{lw:8,s:1});pool(o,300,430,120,20,'#ffd890',.9);
  hip(o,324,428,234,.95,'reach',{flip:1});for(let i=0;i<6;i++)puff(o,324,300,30+i*14,'#ffd890',.08);rocks(o,'M-10 440V434L200 438 410 432V440Z')},{rays:.7,lc:[.86,.92,1]});

add('booths','LEV.23','For seven nights they live in huts made of branches, eat, and remember the wilderness (23:39-43)','night',[.72,.25],'embers',o=>{const R=rng(11);
  moon(o,288,108,16);o.put(ridge(312,22,17,{rough:.6}).d,'#26324c',.12);ground(o,340,['#4a4440','#24222c','#0a0a10'],.22,23);
  const thatch=(x,y,w,s,z,n)=>{for(let i=0;i<n;i++){const u=R(),a=x+(R()-.5)*w,l=(16+R()*22)*s,d=R()<.5?-1:1,t=R()<.35?1:0;o.put(`M${a} ${y-R()*16*s}q${d*l*.45} ${(-.5+t*.5)*l} ${d*l} ${(.10+t*.55)*l}q${-d*l*.45} ${(-.25+t*.2)*l} ${-d*l} ${-(.10+t*.55)*l}Z`,['#2e5a30','#4a7a38','#24442a','#6a9440','#8aa850'][i%5],z+R()*.01,{s:1})}};
  const booth=(x,y,s,z)=>{o.put(`M${x-50*s} ${y}V${y-72*s}H${x+50*s}V${y}Z`,{y:[y-72*s,y],c:['#ffcf80','#e88a3c']},z,{l:.97});for(const k of[-50,-18,18,50])o.put(`M${x+k*s} ${y+2}V${y-80*s}`,'#5a3a22',z+.01,{lw:5*s,s:1});thatch(x,y-70*s,122*s,s*.8,z+.02,60)};
  for(const[x,s]of[[22,.55],[74,.40],[118,.34],[290,.34],[334,.42],[384,.58]])booth(x,356,s,.26);for(const x of[56,98,312,360])person(o,x,364,26,.32,DK[x%5],{});
  // one booth, close up, and the family in it
  o.put('M82 424V236H318V424Z',{y:[236,424],c:['#ffdc98','#f0a050','#c8682c']},.60,{l:.96});pool(o,200,428,220,16,'#ffb060',.8);
  fig(o,136,414,168,.72,'#3e5a74','sit',{beard:1,hood:'#c8a878'});fig(o,268,414,160,.72,'#8a3a4a','sit',{flip:1,veil:'#f0c868',hair:'#1a100c'});fig(o,204,392,112,.68,'#4a7a5a','raise',{hair:'#1a100c'});
  o.put('M150 414C152 398 250 398 252 414L258 426H144Z','#f4e8d0',.80,{s:1});for(const[x,y]of[[172,406],[190,403],[206,407]])o.put(`M${x-12} ${y}C${x-11} ${y-10} ${x+11} ${y-10} ${x+12} ${y}Z`,'#c8823e',.805,{s:1});cluster(o,230,392,26,.806,3);
  for(const x of[84,316])o.put(`M${x-5} 430L${x-3} 224M${x+4} 430L${x+5} 224`,'#5a3a22',.86,{lw:7,s:1});o.put('M66 238H334','#5a3a22',.86,{lw:7,s:1});thatch(200,240,290,1.500,.87,230);for(let i=0;i<9;i++){const x=98+i*25.500,l=14+(i*7%11);o.put(`M${x} 250v${l}`,'#5a3a22',.885,{lw:1.500,s:1});i%3===1?cluster(o,x,250+l,20,.89,i+2):o.put(`M${x} ${256+l}h.1`,['#e8482a','#f0b030'][i%2],.89,{lw:12,s:1})}palm(o,16,434,170,10,.92,'#2e4e30',4);palm(o,388,434,180,-12,.92,'#2e4e30',8)},{dark:.3,rays:.4});

add('lamps','LEV.24','Aaron keeps the lamps burning all night, every night, beside twelve loaves of bread (24:1-9)','room',[.52,.44],'dust',o=>{
  o.put('M-5 -5H405V366H-5Z',{y:[80,366],c:['#0c0a12','#3a2424']},.3);for(let i=0;i<12;i++)o.put(`M${2+i*35} 366V110`,{x:[2+i*35-14,2+i*35+14],c:['#3a2010','#c88a3c','#4a2a14']},.32,{lw:29,s:1});for(let i=0;i<12;i++)o.tone(`M${19.500+i*35} 100V366`,'#0c0608',.85,3);o.tone('M-5 200H405M-5 300H405','#ffd888',.35,4);
  o.put('M-5 366H405V440H-5Z',{y:[362,430],c:['#5a4030','#0c090d']},.5);pool(o,206,404,200,34,'#ffd090',1);loaves(o,336,420,104,.88);
  menorah(o,206,424,212,.90,{});for(let i=0;i<5;i++)puff(o,206,216,50+i*28,'#ffd890',.12);
  hip(o,72,428,246,.95,'reach',{});{const[a,b]=hand(72,428,246,'reach',0);o.put(`M${a-10} ${b+3}C${a-8} ${b-12} ${a+8} ${b-12} ${a+12} ${b-6}L${a+24} ${b-11}L${a+13} ${b+2}Z`,{x:[a-10,a+24],c:['#ffe08a','#b8742c']},.965,{s:1})}},{rays:.7,lc:[1,.80,.46],dark:.3});

add('cursed','LEV.24','A man cursed the Name of God. They take him outside the camp, and everyone who heard it picks up a stone (24:10-23)','storm',[.50,.42],'none',o=>{
  o.put(ridge(306,30,17,{rough:.62}).d,'#3a4048',.12);for(const[x,s]of[[330,.4],[368,.5],[300,.34]])tent(o,x,336,s,.18,{lit:0,c:['#5a5458','#3a363c','#1c1a20']});ground(o,346,['#6a5a50','#332c30','#0d0b0e'],.3,23);
  crowdOn(o,x=>386,-6,406,12,104,.5,DK,5,i=>({flip:i>5,beard:i%2,rock:1,wind:.4}),['strike','lift','strike']);
  stones(o,120,290,412,30,.80,4);pool(o,204,410,90,20,'#e8e0d0',.5);fig(o,204,412,146,.82,'#a8583a','shield',{beard:1,hair:'#1a100c',sash:'#e8dcc0',wind:.3});
  fig(o,66,430,238,.95,'#4a3a44','strike',{beard:1,rock:1,cape:'#2e2830',wind:.8});fig(o,346,430,236,.95,'#3a4654','strike',{flip:1,beard:1,rock:1,cape:'#2a2e38',wind:.8});stones(o,-6,406,428,26,.97,9,['#8a7a70','#4a403c'])},{rays:1.5});

add('jubilee','LEV.25','The horn sounds. Every fifty years the debts are gone, the slaves go free, and everyone goes home (25:8-13)','dawn',[.70,.46],'dust',o=>{
  o.put(ridge(320,18,17).d,'#d8a080',.1);ground(o,350,['#e0b880','#9a7048','#2a1c18'],.28,23);wheat(o,120,404,120,22,.32,3,y=>362,{});city(o,300,396,350,.24,4,{h:34,c:['#c89070','#7a5444'],lit:0,towers:1});
  o.put('M-10 440V246L30 236 78 240 118 252 140 284 146 330 170 372 200 440Z',{x:[-10,190],c:['#5a3a34','#a87054','#c8906a']},.70);for(let i=0;i<34;i++)o.tone(`M${R1(i)*140} ${262+R1(i+40)*160}l${8+R1(i)*12} 12`,i%2?'#f0c8a0':'#2a1614',.35,2);
  fig(o,60,242,150,.76,'#8a3a34','lift',{beard:1,cape:'#c89048',wind:1.200});{const[X,Y]=hp(60,242,150,'lift');ramhorn(o,X+7,Y+3,62,.77,0);for(let i=0;i<4;i++)o.put(`M${X+70+i*13} ${Y-46-i*7}q${10+i*2} ${10+i*3} ${8+i*2} ${24+i*7}`,'#fff0c8',.5,{lw:2.500,s:1,a:.75-i*.14})}
  // home
  o.put('M330 440V286H410V440Z',{y:[286,440],c:['#c89068','#5a3a2c']},.80);o.put('M322 290H410V278H322Z','#7a4e34',.81,{s:1});o.put('M352 440V326H396V440Z','#ffd088',.82,{l:.97});fig(o,342,428,186,.92,'#a83a4a','reach',{flip:1,veil:'#f0d090',hair:'#1a100c',wind:.4});fig(o,304,430,104,.93,'#d8a048','run',{flip:1,hair:'#1a100c'});
  fig(o,190,428,222,.95,'#6a5a4a','run',{beard:1,wind:.7,bare:1,sash:'#8a6a44'});
  // what he left on the road
  o.put('M22 408C44 390 80 390 104 408','#6a4426',.955,{lw:13,s:1});o.put('M36 404v18M90 404v18','#6a4426',.955,{lw:5,s:1});for(let i=0;i<9;i++)o.put(`M${100+i*6} ${414+Math.sin(i)*4}m-3.500 0a3.500 2.600 0 1 0 7 0a3.500 2.600 0 1 0 -7 0`,'#4a444a',.956,{lw:1.900,s:1});rocks(o,'M-10 440V434L200 438 410 432V440Z')},{rays:1.5});

add('ironsky','LEV.26','Two roads. Rain and full vines if they listen. A sky like iron and ground like brass if they will not (26:3-6, 26:18-20)','day',[.20,.34],'none',o=>{const R=rng(6);
  // blessing
  o.put(ridge(318,18,17).d,'#6a9a6a',.1);ground(o,344,['#7a9a4a','#3e5a30','#141c12'],.28,23);wheat(o,-6,206,130,34,.36,3,y=>366,{});for(let i=0;i<46;i++){const x=R()*196,y=190+R()*170;o.put(`M${x} ${y}l-3 14`,'#e8f8ff',.3,{lw:1.200,s:1,a:.7})}vineRow(o,8,196,424,104,.74,4);
  // curse: plates of iron overhead, brass underfoot
  const E='M214 -5L204 80 218 150 200 214 214 268 198 320 212 372 196 440H410V-5Z';o.put(E,{y:[60,330],c:['#23262c','#565c66','#7a7c80']},.11,{s:1});for(let y=20;y<320;y+=50)o.tone(`M196 ${y}H410`,'#0a0c10',.8,3);for(let r=0;r<7;r++)for(let k=0;k<4;k++){const x=226+k*52+(r%2)*24,y=20+r*50;o.tone(`M${x} ${y}v50`,'#0a0c10',.7,2.500);for(const q of[8,25,42])o.tone(`M${x+6} ${y+q}h.1M${x-6} ${y+q}h.1`,'#c8ccd4',.55,4)}o.tone('M214 20C260 60 330 60 410 30V80C330 110 260 100 212 70Z','#c8ccd4',.10);
  o.put('M200 330L410 322V440H196L212 372Z',{y:[322,440],c:['#c89a48','#7a5420','#2a1a0c']},.34,{s:1});for(let i=0;i<26;i++){let x=206+R()*200,y=338+R()*90,d=`M${x} ${y}`;for(let k=0;k<5;k++){x+=(R()-.5)*30;y+=4+R()*8;d+=`L${x} ${y}`}o.tone(d,'#1a0e06',.8,1.500+R()*2)}for(let i=0;i<9;i++)o.tone(`M${220+R()*180} ${340+R()*80}q14 -3 28 0`,'#fff0b0',.6,1.800);
  tree(o,356,404,150,.60,'#1a1210',['#1a1210'],5);fig(o,284,424,150,.90,'#4a4044','slump',{beard:1,wind:0});o.put('M320 426C322 416 344 416 346 426Z','#6a5a4a',.9,{s:1});
  // the split, and a man who has to choose
  o.put('M214 -5L204 80 218 150 200 214 214 268 198 320 212 372 196 440','#fff4d0',.5,{lw:3.500,l:.98});fig(o,204,430,214,.95,'#7a3a2a','spread',{beard:1,cape:'#3a3240',sash:'#d8b070',hair:'#1a100c'});cluster(o,60,330,58,.93,4);leaf5(o,60,336,34,0,.935);cluster(o,128,344,50,.93,9);leaf5(o,128,350,30,.3,.935);rocks(o,'M-10 440V436H410V440Z')},{rays:1.4,fogA:.35,cloud:.7});

add('tenth','LEV.27','The sheep walk under the rod, and every tenth one belongs to God (27:30-32)','dawn',[.30,.42],'dust',o=>{const R=rng(3);
  o.put(ridge(316,22,17).d,'#c89078',.1);const g=ground(o,348,['#c8b078','#7a6444','#241a18'],.28,23);for(let i=0;i<34;i++){const x=200+R()*210;sheep(o,x,356+R()*22,14+R()*6,.32+R()*.06,-1)}
  // a stone fold, and a gap one sheep wide
  for(const[a,b,s]of[[-10,150,2],[262,410,5]]){const q=rng(s);for(let r=0;r<6;r++)for(let x=a;x<b;x+=12+q()*10)o.put(`M${x} ${412-r*9}l2 -9 ${10+q()*6} -1 2 10Z`,['#a88a74','#7a6050','#c8a88c'][Math.floor(q()*3)],.62+r*.002,{s:1})}
  for(const[x,y,h,l]of[[34,426,54,0],[96,424,56,0]])sheep(o,x,y,h,.86,-1);for(let i=0;i<7;i++)puff(o,206,384,20+i*13,'#fff0c0',.22);sheep(o,208,424,70,.93,-1);for(let i=0;i<5;i++)puff(o,206,386,16+i*8,'#ffe090',.24);for(const[x,y,h]of[[330,420,54],[386,424,58]])sheep(o,x,y,h,.80,-1);
  fig(o,286,430,240,.95,'#5a6a4a','reach',{flip:1,beard:'#ece4d8',hair:'#e2dacd',hood:'#c8a878',cape:'#6a4a34',wind:.3});{const[a,b]=hand(286,430,240,'reach',1);o.put(`M${a+50} ${b-14}L${a-112} ${b+20}`,'#6a4426',.965,{lw:7,s:1});o.put(`M${a+50} ${b-15}L${a-112} ${b+19}`,'#c89058',.966,{lw:2,s:1})}rocks(o,'M-10 440V434L200 438 410 432V440Z')},{rays:1.600});
skies('LEV',{bull:'noon',ear:'mist',menu:'moonlit',doves:'rose',leper:'sand',birdfree:'noon',stream:'gold',scapegoat:'sand',dust:'gold',between:'over',corner:'gold',mourn:'gale',booths:'moonlit',cursed:'gale',jubilee:'rose',ironsky:'mist',tenth:'mist',molech:'flames'},{veil:1.500,firefall:2,allnight:.3,silent:.9,strange:1.8});LOOK.ironsky.fogA=.25;

// ---- Numbers
const TC=['#c83a2a','#3a6ab0','#e0a838','#4a8a4a','#7a3a8a','#d8703a','#2a8a8a','#b03a5a','#8a6a3a','#5a7ac8','#c8583a','#6a9a40'];
add('census','NUM.1','Every man twenty and up is counted: 603,550, and not one Levite among them (1:44-47)','dawn',[.50,.44],'dust',o=>{const R=rng(3);
  o.put(ridge(312,34,17,{f:x=>bump(200,120,40,1.4)(x),rough:.6}).d,'#b8786a',.12);ground(o,340,['#e0b088','#8a5c44','#241618'],.22,23);meet(o,200,350,.42,.26,{lit:1});
  for(let r=0;r<9;r++){const y=352+r*7.500,h=12+r*4.600,n=46-r*3;for(let i=0;i<n;i++){const x=(i+.5+(r%2)*.5)*420/n-10,gap=26+r*13;if(Math.abs(x-200)<gap)continue;person(o,x,y,h,.28+r*.045,[...DK,...SK][Math.floor(R()*10)],{flip:x>200})}}
  for(let i=0;i<12;i++){const s=i%2?1:-1,k=i>>1;banner(o,200+s*(58+k*27),362+k*9,46+k*15,.34+k*.05,TC[i],{flip:s>0})}
  // the count itself
  fig(o,60,428,224,.94,'#4a5a7a','stand',{beard:1,cape:'#8a3a34',staff:1});fig(o,344,428,220,.94,'#6a5a34','walk',{flip:1,beard:1,cape:'#3a5a4a'});
  o.put('M166 430V392H246V430Z',{y:[392,430],c:['#8a5e3c','#3e281e']},.95,{s:1});fig(o,206,424,120,.93,'#d8ccb0','slump',{beard:1,hood:'#8a7a5a'});o.put('M182 390L236 386 242 396 176 400Z','#f4e8cc',.96,{s:1});for(let i=0;i<5;i++)o.tone(`M${188+i*10} 390l1 6M${190+i*10} 390l1 6`,'#3a2a1a',.8,1);moses(o,134,428,216,.955,'reach',{});rocks(o,'M-10 440V435H410V440Z')},{rays:1.5});

add('covered','NUM.3','The ark travels under a blue cloth. The men who carry it must never touch it or look inside (4:5-6, 4:15, 4:20)','dusk',[.78,.52],'dust',o=>{
  o.put(ridge(312,26,17,{rough:.6}).d,'#a8604a',.12);ground(o,352,GR.sand,.3,23);
  crowdOn(o,x=>372,-6,406,22,44,.36,DK,5,i=>({flip:0,staff:i%4===0,veil:i%3===1?'#c8803a':0}),['walk']);
  for(const x of[106,300])fig(o,x,410,176,.72,x<200?'#6a4a34':'#4a3a50','carry',{beard:1});
  // poles, and the shape under the cloth
  o.put('M36 236H372','#3a2010',.80,{lw:9,s:1});o.put('M36 235H372','#e0a840',.801,{lw:5,s:1});
  o.put('M128 330C124 300 126 262 134 238C138 222 150 206 168 214C176 194 194 190 202 206C210 190 228 194 236 214C254 206 266 222 270 238C278 262 280 300 276 332C262 324 254 336 240 328C228 322 216 336 202 328C188 322 178 336 164 328C152 322 142 336 128 330Z',{x:[126,278],c:['#1c3a8a','#4a7ae0','#1a3070']},.88,{s:1});for(const d of['M150 236C146 268 148 300 144 328','M182 208C176 250 180 292 176 328','M220 206C226 250 222 292 228 328','M252 234C258 268 254 300 260 328'])o.tone(d,'#0c1a50',.6,4);o.tone('M134 240C170 226 234 226 270 240','#a8c4ff',.5,3);puff(o,202,260,80,'#a8c8ff',.18);
  for(const[x,c,f]of[[66,'#7a3a2a',0],[346,'#3a5668',0]])fig(o,x,428,206,.94,c,'carry',{beard:1,cape:f?0:'#4a3a2e',wind:.4});rocks(o,'M-10 440V435L200 438 410 433V440Z')},{rays:1.5});

add('putout','NUM.5','The unclean must leave the camp, because God lives in it (5:1-4)','dusk',[.84,.55],'dust',o=>{
  o.put(ridge(318,20,17,{rough:.6}).d,'#8a4c3c',.12);ground(o,346,GR.sand,.26,23);camp(o,340,372,34,.22,.34,5,{x0:180,lit:'#ffb45e'});meet(o,330,346,.34,.24,{lit:2});for(let i=0;i<5;i++)puff(o,330,320,16+i*14,'#fff0c0',.2);
  o.put('M-10 440V396C80 380 170 392 232 412L250 440Z',{y:[380,440],c:['#5a342a','#160e10']},.80);
  for(const[x,h,c,p]of[[40,120,'#4a4048','walk'],[88,112,'#5a4a3a','sad']])fig(o,x,404,h,.84,c,p,{flip:1,hood:'#3a3238',staff:p==='walk'});
  // the husband who has to go, the wife who stays, the child between
  fig(o,136,428,232,.95,'#8a7a66','reach',{beard:1,skin:'#a88a74',hood:'#6a5c4c',wind:.4});fig(o,316,428,224,.95,'#a83a4a','reach',{flip:1,veil:'#e8b860',hair:'#1a100c',wind:.5});fig(o,348,430,112,.96,'#d8a048','hug',{flip:1,hair:'#1a100c'});
  rocks(o,'M-10 440V435L200 438 410 433V440Z')},{rays:1.5});

add('nazirite','NUM.6','No razor, no wine, no going near the dead. A Nazirite belongs to God (6:1-8)','night',[.50,.30],'stars',o=>{const R=rng(5);
  o.put(ridge(316,20,17).d,'#26304a',.12);ground(o,358,['#4a4244','#22202a','#0a0a10'],.36,23);for(const[x,s]of[[30,.7],[92,.5],[312,.5],[372,.7]])tent(o,x,358,s,.28,{});
  const x=200,y=428,h=252;pool(o,200,416,150,24,'#a8c4ff',.5);
  // hair, years of it
  {const[X,Y]=hp(x,y,h,'spread');for(let i=0;i<46;i++){const u=i/45,a=(u-.5)*2;o.put(`M${X+a*13} ${Y-12+Math.abs(a)*8}C${X+a*30} ${Y+16} ${X+a*40+Math.sin(i)*5} ${Y+80} ${X+a*(44+R()*12)+Math.sin(i*2)*9} ${Y+140+R()*50}`,['#1a100c','#2e1c14','#3e281c'][i%3],.90+R()*.01,{lw:5,s:1})}}
  fig(o,x,y,h,.93,'#d8ccb0','spread',{beard:'#1a100c',hair:'#1a100c',sash:'#8a6a4a',wind:.1});{const[X,Y]=hp(x,y,h,'spread');for(let i=0;i<16;i++){const a=(i<8?-1:1);o.put(`M${X+a*(8+(i%8))} ${Y+2}C${X+a*(20+(i%8)*3)} ${Y+40} ${X+a*(22+(i%8)*4)} ${Y+80} ${X+a*(28+(i%8)*5)} ${Y+118+R()*24}`,['#2e1c14','#4a3222'][i%2],.94,{lw:3.500,s:1})}o.put(`M${X-3} ${Y+10}C${X-8} ${Y+34} ${X+2} ${Y+50} ${X+2} ${Y+72}C${X+14} ${Y+50} ${X+18} ${Y+30} ${X+14} ${Y+10}Z`,'#1a100c',.945,{s:1})}
  // what he turned down
  o.at(62,424,1.500,0,()=>{o.put('M-14 -38H14L10 -30C24 -20 22 -2 10 0H-10C-22 -2 -24 -20 -10 -30Z',{x:[-20,20],c:['#c8804a','#6a3a24']},.95,{s:1})});cluster(o,112,392,40,.95,6);o.put('M322 420L372 398','#6a4426',.95,{lw:7,s:1});o.put('M316 422L282 434C292 418 306 410 322 410Z','#e8eef4',.952,{s:1});rocks(o,'M-10 440V435H410V440Z')},{lc:[.80,.88,1],rays:.9});

add('bless','NUM.6','"May the LORD bless you and keep you; may the LORD cause His face to shine upon you" (6:22-27)','dawn',[.50,.40],'dust',o=>{
  o.put(ridge(318,18,17).d,'#d0987c',.1);ground(o,358,['#e8c090','#9a6a4a','#2a1a18'],.36,23);meet(o,200,366,1.050,.30,{lit:2});for(let i=0;i<9;i++)puff(o,200,300,40+i*20,'#fff6d8',.26);pool(o,200,410,220,34,'#ffe8b0',1);
  hip(o,200,404,214,.72,'raise',{flip:0});
  // faces turned up, and lit
  const F=[[40,428,150,'#a83a4a',0,'#f0d090'],[104,430,130,'#3e5a74',0,0],[152,432,88,'#d8a048',0,'x'],[252,432,84,'#5a8a5a',1,'x'],[300,430,132,'#6a4a7a',1,'#e8c070'],[362,428,152,'#6a5a3a',1,0]];for(const[x,y,h,c,f,v]of F){fig(o,x,y,h,.94,c,'beg',{flip:f,veil:v&&v!=='x'?v:0,beard:!v,hair:'#1a100c',skin:'#b8805a'});const[X,Y,s]=hp(x,y,h,'beg',f);o.put(`M${X+s*h*.02} ${Y-h*.01}h.1`,'#ffe2b0',.95,{lw:h*.07,l:.97,a:.85})}rocks(o,'M-10 440V436H410V440Z')},{rays:2,lc:[1,.93,.74]});

add('carts','NUM.7','Six covered wagons and twelve oxen, loaded with silver and gold for the altar (7:1-11)','day',[.22,.32],'dust',o=>{
  o.put(ridge(318,18,17).d,'#d8a078',.1);ground(o,348,['#d8a870','#80583c','#241816'],.24,23);meet(o,54,364,.90,.32,{lit:1});for(const[x,y,s,z]of[[384,356,30,.34],[322,362,38,.40],[244,368,50,.48]]){wagon(o,x,y,s,z,{flip:1});for(const k of[1.300,1.650])ox(o,x-s*k,y,s*.55,z-.01,'#6a4030',{flip:1})}
  wagon(o,320,426,150,.88,{flip:1});for(const[x,z,c]of[[176,.80,['#b08058','#4a3024']],[150,.90,['#8a5438','#321c18']]]){bull2(o,x,z<.85?416:428,z<.85?96:104,z,{y:[-1.150,0],c},{flip:1})}o.put('M96 330L108 316 190 318 196 330Z','#5a3820',.91,{s:1});o.put('M192 340L262 366','#5a3820',.905,{lw:8,s:1});
  for(const x of[262,292,324,356,384])o.put(`M${x-14} 350h28c0 13 -8 20 -11 21h-6c-3 -1 -11 -8 -11 -21Z`,{x:[x-14,x+14],c:['#8a94a0','#ffffff','#9aa4b0']},.895,{s:1});for(let i=0;i<18;i++)o.put(`M${254+i*8} ${347-(i%3)*4}h.1`,['#ffe08a','#f0b440'][i%2],.896,{lw:9,s:1});
  fig(o,42,428,226,.95,'#7a3a6a','stand',{beard:1,cape:'#c89a4a',sash:'#ffe08a',wind:.3,flip:1,staff:1});rocks(o,'M-10 440V435H410V440Z')},{rays:1.4});

add('levites','NUM.8','Shaved from head to foot and sprinkled with water, the Levites are handed over to God (8:5-14)','day',[.66,.30],'dust',o=>{const R=rng(6);
  o.put(ridge(318,18,17).d,'#d8a078',.1);ground(o,354,['#d8a870','#80583c','#241816'],.3,23);meet(o,300,366,1.150,.34,{lit:1});crowdOn(o,x=>388,-6,150,7,96,.5,SK,4,i=>({beard:i%2,veil:i%2?0:'#c8803a'}),['reach','stand']);
  // bald men, hands laid on them
  for(const[x,y,h,z]of[[196,420,150,.86],[262,424,156,.88],[132,426,164,.93]]){fig(o,x,y,h,z,'#f0e8d8','kneel',{hair:'#8a5e42',skin:'#9a6a4a',sash:'#8a94a8'});}
  for(const[x,h,c,f,v]of[[74,206,'#6a4a3a',0,0],[24,196,'#a83a4a',0,'#e8c070']])fig(o,x,426,h,.90,c,'reach',{beard:!v,veil:v,flip:f});
  moses(o,356,428,236,.95,'reach',{flip:1,wind:.3});{const[a,b]=hand(356,428,236,'reach',1);o.put(`M${a} ${b}l-22 -16M${a-4} ${b-2}l-24 -8M${a} ${b}l-16 -22`,'#5a7a3a',.96,{lw:3.500,s:1});for(let i=0;i<90;i++){const u=R();o.put(`M${a-20-u*190} ${b-14-Math.sin(u*3.140)*26+u*70+(R()-.5)*50*u}l-2 3`,'#f0fcff',.965,{lw:1.300+R()*2.400,s:1})}}
  o.at(318,424,1.100,0,()=>{o.put('M-22 -26H22C24 -10 14 0 0 0C-14 0 -24 -10 -22 -26Z',{x:[-22,22],c:['#8a94a0','#ffffff','#8a94a0']},.965,{s:1})});rocks(o,'M-10 440V435H410V440Z')},{rays:1.5});

add('cloudfire','NUM.9','When the cloud lifts, day or night, they pull up the pegs and follow. When it stays, they stay (9:15-23)','night',[.50,.40],'embers',o=>{const R=rng(8);
  o.put(ridge(310,26,17,{rough:.6}).d,'#262c44',.12);ground(o,334,['#4e3e3c','#241e28','#0a0910'],.2,23);
  for(let i=0;i<190;i++){const u=R(),y=-10+u*270,w=30+u*44;puff(o,204+(R()-.5)*2*w,y,20+R()*30,['#ffc070','#e8743a','#fff0c0','#a84a30'][i%4],.22)}o.flame(204,270,54,190,1);o.flame(180,240,30,110,.8);o.flame(230,236,30,120,.8);
  meet(o,204,350,.50,.26,{lit:0});pool(o,204,366,240,40,'#ff9a4a',1);camp(o,342,378,44,.24,.42,5,{lit:0,c:['#c07a4a','#6a4234','#2a1c22']});
  // a family that was asleep a minute ago
  fig(o,70,428,216,.95,'#4a5a7a','grip',{beard:1,wind:.5});o.put('M148 266C120 300 110 350 156 400L330 434H100C96 380 110 300 148 266Z','#8a5a3e',.90,{s:1});for(let i=0;i<6;i++)o.tone(`M150 270Q${120+i*20} 350 ${120+i*34} 430`,'#3a2018',.5,2.500);fig(o,300,428,204,.95,'#a83a4a','raise',{flip:1,veil:'#e8b860',hair:'#1a100c',wind:.6});fig(o,238,430,100,.955,'#d8a048','raise',{hair:'#1a100c'});ass(o,360,428,74,.94,'#5a4a44',{flip:1,load:'#8a3a34'});rocks(o,'M-10 440V435H410V440Z')},{lc:[1,.70,.36],rays:1,dark:.2});

add('trumpets','NUM.10','Two trumpets of hammered silver. One long blast, and a whole nation gets up and moves (10:1-6)','dawn',[.50,.48],'dust',o=>{const R=rng(4);
  o.put(ridge(312,30,17,{rough:.6}).d,'#b8786a',.12);ground(o,346,['#e0b088','#8a5c44','#241618'],.24,23);camp(o,344,368,30,.26,.34,6,{});for(let i=0;i<150;i++){const u=Math.pow(R(),1.200),x=200+(R()-.5)*(60+u*380);person(o,x,356+u*50,12+u*32,.34+u*.22,[...DK,...SK][i%10],{staff:i%5===0,flip:x>200,raise:i%17===0})}for(let i=0;i<6;i++)banner(o,64+i*54,384+(i%2)*8,76,.52,TC[i],{flip:i>2});
  o.put('M-10 440V400C60 380 130 388 160 408L176 440ZM410 440V398C340 380 280 388 246 408L228 440Z',{y:[384,440],c:['#7a4c3a','#1a1012']},.80);
  for(const f of[0,1]){const x=f?306:94,m=f?-1:1;priest(o,x,420,220,.95,'lift',{flip:f});const[X,Y]=hp(x,420,220,'lift',f);o.at(X+m*12,Y+3,1,0,()=>{o.put(flipd('M0,2.500L118,-34L124,-58L146,-24L120,-28L1,6Z',f),{x:f?[-146,0]:[0,146],c:['#ffffff','#a8b4c4','#f4faff']},.965,{s:1});o.tone(flipd('M4,2L118,-33',f),'#ffffff',.9,1.500)});for(let i=0;i<4;i++)o.put(`M${X+m*(160+i*9)} ${Y-66-i*5}q${m*(12+i*3)} ${14+i*2} ${m*(6+i)} ${34+i*8}`,'#fff4d8',.5,{lw:2.600,s:1,a:.8-i*.16})}},{rays:1.8,disc:1});

add('quail','NUM.11','They cried for meat, and it blew in off the sea, three feet deep. Then the plague began (11:4-6, 11:31-33)','dusk',[.24,.48],'quail',o=>{const R=rng(9);
  o.put(ridge(314,18,17,{rough:.6}).d,'#a8604a',.12);ground(o,344,GR.sand,.24,23);for(const[x,s]of[[330,.8],[388,.9],[280,.5]])tent(o,x,356,s,.28,{lit:0});
  // birds underfoot
  for(let i=0;i<170;i++){const u=i/170;quail(o,R()*420-10,364+u*70,20+u*16,.40+u*.5,i%2,0)}
  fig(o,92,424,222,.94,'#8a4a34','raise',{beard:1,wind:.6});{const[a,b]=hand(92,424,222,'raise',0,1),[c,d]=hand(92,424,222,'raise',0,0);o.put(`M${c} ${d}Q${(a+c)/2} ${d+64} ${a} ${b}`,'#d8c8a8',.955,{lw:2,s:1});for(let i=1;i<8;i++){const u=i/8,X=c+(a-c)*u,Y=d+64*2*u*(1-u);o.put(`M${X} ${Y}L${X+(u-.5)*-30} ${d+8}`,'#d8c8a8',.954,{lw:1,s:1,a:.8})}}fig(o,170,420,150,.90,'#4a5a7a','reach',{veil:'#d8a050',hair:'#1a100c',wind:.6});
  // the one who couldn't wait
  fig(o,300,426,216,.95,'#5a5a3a','fright',{flip:1,beard:1,hair:'#1a100c',skin:'#7a7a4a'});{const[X,Y]=hp(300,426,216,'fright',1);quail(o,X-20,Y+7,40,.96,0,0);o.put(`M${X-9} ${Y+4}l-7 3`,'#a81218',.965,{lw:4,s:1})}for(let i=0;i<40;i++)quail(o,R()*420-10,418+R()*16,32,.965+R()*.01,i%2,0);for(let i=0;i<30;i++)puff(o,300+(R()-.5)*120,320+R()*70,26,'#6a7a3a',.10)},{rays:1.4});

add('miriam','NUM.12','The cloud lifts off the tent, and Miriam is white as snow. Aaron turns and sees her (12:9-13)','storm',[.72,.26],'none',o=>{const R=rng(7);
  o.put(ridge(312,24,17,{rough:.6}).d,'#3a4048',.12);ground(o,352,['#6a5a52','#322a30','#0d0b0f'],.28,23);meet(o,96,372,1.150,.34,{lit:0,c:['#6a3230','#2a1418']});
  for(let i=0;i<110;i++){const u=R();puff(o,170+u*170+(R()-.5)*60,250-u*170+(R()-.5)*50,24+R()*34,['#e8f0ff','#a8b4c8','#fff4dc'][i%3],.20)}for(let i=0;i<5;i++)puff(o,288,120,30+i*20,'#fffbe8',.3);
  pool(o,196,412,120,24,'#e8f0ff',.9);
  fig(o,200,428,232,.94,'#e8e4e4','fright',{veil:'#ffffff',hair:'#f4f4f8',skin:'#ffffff',sash:'#c8d0dc',wind:.5});for(let i=0;i<5;i++)puff(o,200,330,30+i*20,'#ffffff',.14);{const[X,Y]=hp(200,428,232,'fright');for(let i=0;i<50;i++)o.put(`M${150+R()*120} ${300+R()*110}h.1`,'#ffffff',.945,{lw:1.500+R()*3.500,s:1})}
  aaron(o,70,428,234,.95,'recoil',{flip:0});moses(o,340,428,226,.95,'beg',{flip:1,wind:.5});{const[X,Y]=0||[0,0]}rocks(o,'M-10 440V435H410V440Z')},{rays:1.5});

add('grapes','NUM.13','Ten spies: "They are stronger than we are!" The giants grow as they talk. Caleb: "We can certainly conquer it!" (13:27-33)','dusk',[.16,.46],'dust',o=>{const R=rng(3);
  o.put(ridge(316,22,17,{rough:.6}).d,'#8a5a48',.12);
  // what the ten see: the sons of Anak, taller every time they tell it
  for(const[x,h,p,f,c]of[[206,250,'reach',1,'#3a3442'],[290,330,'spread',0,'#2a2632'],[374,300,'grip',1,'#322c3a']]){fig(o,x,392,h,.16,c,p,{flip:f,beard:1,hair:c,skin:c,sash:c,wind:.5});const[X,Y]=hp(x,392,h,p,f);for(const k of[-.18,.42])o.put(`M${X+(f?-1:1)*k*h*.058} ${Y-2}h.1`,'#ff7a30',.17,{lw:h*.014,l:.98});for(let i=0;i<16;i++)puff(o,x+(R()-.5)*h*.36,392-R()*h*.8,h*.13,['#2a2632','#4a3a44'][i%2],.16)}
  {const[a,b]=hand(290,392,330,'spread',0,1);o.put(`M${a} ${b+130}L${a+8} ${b-120}`,'#2a2632',.165,{lw:9,s:1});o.put(`M${a+1} ${b-116}l8 -34 9 34Z`,'#4a4452',.165,{s:1})}city(o,230,410,346,.20,6,{h:44,c:['#5a4650','#3a2c36'],lit:.3,towers:4});
  o.put('M-10 346C80 336 160 344 240 350S360 344 410 350V440H-10Z',{y:[340,440],c:['#c88a5c','#7a4a38','#241416']},.34);
  // the ten, all talking at once, all backing away
  for(const[x,y,h,c,p,v]of[[262,392,132,'#5a4a5a','shield',0],[300,388,130,'#4a5058','recoil',0],[338,390,136,'#6a4a3a','raise',0],[374,392,134,'#4e4a3a','shield',0],[396,404,146,'#5a3a44','recoil',0]])fig(o,x,y,h,.50+y/4000,c,p,{flip:1,beard:1,hair:'#1a100c',wind:.4});
  for(const[x,y,h,c,p]of[[246,420,186,'#6a5a6a','recoil'],[304,424,196,'#4a5a68','shield'],[366,426,204,'#7a4e3a','recoil']])fig(o,x,y,h,.80+y/9000,c,p,{flip:1,beard:1,hair:'#1a100c',cape:'#3a3038',wind:.7});
  // Caleb, the other way
  for(let i=0;i<8;i++)puff(o,96,260,50+i*24,'#ffd890',.10);pool(o,104,424,120,20,'#ffe0a0',.8);
  fig(o,104,430,264,.95,'#d8802c','lift',{beard:1,cape:'#8a4a24',sash:'#fff0d0',hair:'#1a100c',wind:1});{const[a,b]=hand(104,430,264,'lift',0);o.put(`M${a-5} ${b-3}l-3 -14M${a} ${b-4}l1 -17M${a+5} ${b-3}l6 -14M${a-7} ${b+2}l-9 -8`,'#7a5238',.96,{lw:5,s:1})}
  // the fruit nobody is looking at
  o.put('M2 396L70 432','#6a4426',.965,{lw:7,s:1});cluster(o,34,398,46,.97,5);leaf5(o,30,402,26,-.5,.975);leaf5(o,46,400,22,.6,.975);rocks(o,'M-10 440V437H410V440Z')},{fogA:.35});

add('stoneus','NUM.13','"Do not be afraid of them!" Joshua and Caleb tear their clothes, and the crowd picks up stones (14:6-10)','fire',[.52,.40],'embers',o=>{
  o.put(ridge(312,24,17,{rough:.6}).d,'#5a2420',.12);ground(o,350,GR.red,.28,23);meet(o,206,356,.90,.30,{lit:2});for(let i=0;i<9;i++)puff(o,206,300,30+i*20,'#fff4d0',.26);
  crowdOn(o,x=>390,-6,150,6,110,.52,DK,5,i=>({rock:i%2,beard:i%2,torch:0,wind:.6}),['strike','fight','lift']);crowdOn(o,x=>390,262,406,6,110,.52,DK,8,i=>({flip:1,rock:i%2,beard:i%2,wind:.6}),['strike','fight','lift']);pool(o,206,414,120,24,'#ffd890',.9);
  for(const[x,c,f,k]of[[172,'#3e6a8a',1,'#2a4a66'],[242,'#c87a34',0,'#8a4a24']]){fig(o,x,422,200,.90,c,'spread',{flip:f,beard:1,sash:'#f0e0c0',cape:k,wind:.7});const[X,Y]=hp(x,422,200,'spread',f);o.put(`M${X-7} ${Y+14}L${X+1} ${Y+74}L${X+9} ${Y+15}Z`,'#8a5e42',.905,{s:1});o.tone(`M${X-7} ${Y+14}l3 14 -3 8 5 14 -1 10 4 14M${X+9} ${Y+15}l-1 16 4 8 -6 14`,'#2a140c',.7,1.800)}
  fig(o,48,430,236,.95,'#4a2a2a','strike',{beard:1,rock:1,cape:'#2a181c',wind:1});fig(o,362,430,234,.95,'#3a2830','strike',{flip:1,beard:1,rock:1,cape:'#241820',wind:1});stones(o,-6,406,430,20,.97,4,['#8a6a5a','#4a3630'])},{rays:1.6});

add('tassels','NUM.15','A blue thread in every tassel, so that each time you look down, you remember (15:37-41)','dawn',[.26,.42],'dust',o=>{const R=rng(5);
  o.put(ridge(316,18,17).d,'#c89080',.1);ground(o,358,['#e0b890','#8a6450','#2a1c1a'],.32,23);for(const[x,s]of[[330,.8],[388,.9],[286,.5]])tent(o,x,362,s,.3,{lit:0});
  // far off, the man with the sticks
  fig(o,64,378,64,.42,'#5a4a4a','carry',{beard:1});for(let i=0;i<6;i++)o.put(`M${48+i} ${308-i*2}L${88-i} ${305-i*2}`,'#5a3a22',.425,{lw:2,s:1});for(const[x,f]of[[24,0],[104,1]])fig(o,x,378,64,.42,'#3e3a4a','reach',{flip:f,beard:1});
  // the boy, and his mother tying the last knot
  fig(o,236,428,176,.94,'#e8dcc4','stand',{hair:'#1a100c',sash:'#a8703a'});o.put('M200 420C196 380 204 350 216 330L262 330C276 360 282 390 282 420C254 412 226 412 200 420Z',{y:[330,420],c:['#f4ead4','#c8b494']},.945,{s:1});for(let i=0;i<5;i++)o.tone(`M${220+i*9} 334Q${214+i*13} 380 ${212+i*15} 414`,'#8a7a5a',.5,2);o.tone('M200 416C226 408 254 408 282 416','#3a6ab0',.8,3.500);
  const tas=(x,y,s)=>{o.put(`M${x} ${y}v${s*.35}`,'#f4ecdc',.965,{lw:s*.12,s:1});o.put(`M${x} ${y+s*.35}h.1`,'#f4ecdc',.966,{lw:s*.26,s:1});for(let i=0;i<9;i++)o.put(`M${x} ${y+s*.4}q${(i-4)*s*.06} ${s*.3} ${(i-4)*s*.10} ${s*.62}`,i===4||i===5?'#1a4ad8':'#f8f0e0',.967,{lw:i===4||i===5?s*.10:s*.055,s:1})};tas(281,416,20);
  fig(o,116,428,226,.95,'#8a3a5a','glean',{veil:'#e8c070',hair:'#1a100c',wind:.2});puff(o,202,404,34,'#8ab4ff',.35);tas(202,392,38);
  fig(o,346,428,220,.95,'#4a6a5a','sad',{flip:1,beard:1,cape:'#6a4a34'});o.put('M330 418h30','#3a6ab0',.96,{lw:3,s:1});tas(330,416,18);tas(360,416,18);rocks(o,'M-10 440V436H410V440Z')},{rays:1.4});

add('korah','NUM.16','"The earth opened its mouth." Korah\'s rebels go down alive with everything they own (16:28-34)','fire',[.52,.40],'sink',o=>{const R=rng(3);
  const cx=206,cy=326,N=54,RX=190,RY=84,J=Array.from({length:N},(_,i)=>1+(R()-.5)*.13+Math.sin(i*1.700)*.05),pt=(i,s,dy,sq,sh)=>{const a=i/N*6.283,k=s*(1+(J[(i+sh)%N]-1)*(sh?1.500:1));return[cx+Math.cos(a)*RX*k,cy+dy+Math.sin(a)*RY*k*sq]},ring=(s,dy=0,sq=1,sh=0)=>'M'+Array.from({length:N},(_,i)=>pt(i,s,dy,sq,sh).map(v=>v.toFixed(1)).join(' ')).join('L')+'Z';
  o.put(ridge(214,26,17,{rough:.62}).d,'#9a6a4c',.12);o.put('M-10 222H410V440H-10Z',{y:[218,440],c:['#d8a678','#e0b080','#a87450']},.26);for(let i=0;i<70;i++){const y=228+Math.pow(R(),1.300)*190;o.tone(`M${R()*400} ${y}l${8+R()*20} ${R()*4}`,i%2?'#fff0cc':'#8a5a3c',.4,1.300)}
  // everyone who can run
  for(let i=0;i<80;i++){const x=R()*420-10,y=224+R()*14;person(o,x,y,11+R()*8,.24,DK[i%5],{flip:x<206,lean:(x<206?-1:1)*.28,raise:i%8===0})}for(const[x,s]of[[20,.26],[384,.28],[340,.2],[60,.2]])tent(o,x,232,s,.23,{lit:0,c:['#a87850','#6e4c3a','#38282a']});
  // cracks tearing outward
  for(let i=0;i<26;i++){const a=i/26*6.283+R()*.2;let x=cx+Math.cos(a)*(RX-4),y=cy+Math.sin(a)*(RY-3),d=`M${x} ${y}`;for(let k=0;k<6;k++){x+=Math.cos(a)*(8+R()*14)+(R()-.5)*16;y+=Math.sin(a)*(4+R()*8)+(R()-.5)*7;d+=`L${x} ${y}`}o.put(d,'#2a1410',.28,{lw:5-i%4*.9,s:1})}
  // the pit: a lit lip, a wall of broken earth on the far side, then nothing
  o.put(ring(1.040),'#fff0d0',.30,{s:1});o.put(ring(1),{y:[cy-RY,cy+20],c:['#b87a54','#6a4030','#2a1410']},.32,{s:1});
  for(let k=0;k<120;k++){const a=3.250+R()*2.920,q=.99-R()*.05,x=cx+Math.cos(a)*RX*q,y=cy+Math.sin(a)*RY*q;o.tone(`M${x} ${y}l${(R()-.5)*9} ${12+R()*36}`,k%2?'#e8b488':'#1a0a08',.45,1.500+R()*2)}
  const lay=[['#9a6246','#3a1e18'],['#7a4836','#24120f'],['#5a3228','#160a09'],['#3a1e1a','#0c0505']];lay.forEach((c,i)=>{const u=(i+1)/5;o.put(ring(1-u*.42,10+u*u*46,1-u*.10,i*9+5),{y:[cy-60,cy+30],c},.34+i*.006,{s:1});o.tone(ring(1-u*.42,9+u*u*46,1-u*.10,i*9+5),'#ffcf9a',.45-u*.35,1.800)});
  o.put(ring(.54,44,.86,31),{y:[cy+4,cy+100],c:['#0a0405','#050203','#1a0705']},.38,{s:1});for(let i=0;i<6;i++)puff(o,cx+6,cy+72,16+i*16,'#ff5a1a',.13);
  // what is falling in: houses, chests, gold, and them
  const put=(x,y,a,f)=>o.at(x,y,1,a,f);put(70,286,.70,()=>tent(o,0,0,1,.50,{lit:'#ffc060',c:['#d88a54','#9a5a3a','#4a2820']}));put(330,276,-.66,()=>tent(o,0,0,.86,.48,{lit:'#ffc060',c:['#c87a4a','#8a4e34','#40221c']}));put(250,356,2.300,()=>tent(o,0,0,.66,.52,{lit:'#ffb050',c:['#a86440','#6a3c2a','#301814']}));
  for(const[x,y,r]of[[126,336,.6],[292,344,-.9],[176,286,1.100]])put(x,y,r,()=>{o.put('M-14 0V-19H14V0Z',{y:[-19,0],c:['#d8964e','#7a4826']},.53,{s:1});o.tone('M-14 -10H14M0 -19V0','#2a1408',.7,1.500)});for(let i=0;i<30;i++)o.put(`M${130+R()*160} ${290+R()*90}h.1`,['#ffe08a','#f0b440'][i%2],.54,{lw:3+R()*4,s:1});
  put(170,372,-.45,()=>fig(o,0,0,112,.57,'#c8384a','held',{beard:1,cape:'#e0b050',sash:'#ffe08a',wind:1.200}));put(256,320,.85,()=>fig(o,0,0,84,.55,'#e08a3a','raise',{flip:1,veil:'#ffe8b8',hair:'#1a100c',wind:1}));put(106,330,-1.050,()=>fig(o,0,0,74,.54,'#4a7aa8','fright',{beard:1,wind:1}));put(300,350,1.600,()=>fig(o,0,0,64,.54,'#7a8a4a','run',{beard:1,wind:1}));put(200,300,2.600,()=>fig(o,0,0,54,.53,'#a85a8a','raise',{hair:'#1a100c'}));for(const[x,y,r]of[[214,388,.3],[186,396,-.4],[240,392,2]])put(x,y,r,()=>fig(o,0,0,34,.55,'#6a2a20','held',{hair:'#1a0a0a',skin:'#5a2a20',sash:'#6a2a20'}));
  // the near lip, and a man clawing at it
  o.put('M410 440V356L380 352 350 362 330 384 344 404 322 440Z',{y:[352,440],c:['#e0b080','#9a6646','#3a2018']},.90,{s:1});o.tone('M410 356L380 352 350 362 330 384 344 404','#fff0d0',.9,3);fig(o,372,392,158,.94,'#5a5a7a','grip',{flip:1,beard:1,wind:1.200,cape:'#3a3a54'});
  o.put('M-10 440V356L30 348 64 356 90 376 80 396 100 416 92 440Z',{y:[348,440],c:['#e0b080','#9a6646','#3a2018']},.92,{s:1});o.tone('M-10 356L30 348 64 356 90 376','#fff0d0',.9,3);moses(o,30,396,216,.95,'spread',{wind:1.600})},{fogA:.35});

add('incense','NUM.16','Aaron runs into the plague with fire from the altar, and "stood between the living and the dead" (16:46-48)','storm',[.62,.34],'none',o=>{const R=rng(6);
  o.put(ridge(312,20,17,{rough:.6}).d,'#3a4048',.12);ground(o,350,['#5a5048','#2a262a','#0c0a0d'],.28,23);for(const[x,s]of[[30,.7],[90,.5]])tent(o,x,354,s,.24,{lit:0,c:['#5a4e4a','#36302f','#181416']});
  // behind him, the dead; the sickness stops at the smoke
  for(let i=0;i<60;i++)puff(o,R()*170,300+R()*110,34,['#4a5a2a','#2a3418','#1a1c14'][i%3],.22);{const q=rng(4);for(let i=0;i<15;i++){const u=i/15;bodyOn(o,20+q()*140,372+u*56,52+u*36,.42+u*.42,['#6a4a44','#4a5060','#7a6248','#5a3e4e'][i%4])}}
  const x=196,y=426;for(let i=0;i<90;i++){const u=R();puff(o,x+34+(R()-.5)*(30+u*90),300-u*200,20+R()*26,['#fff4dc','#e8dcd0','#ffffff'][i%3],.16)}for(let i=0;i<8;i++)puff(o,x+30,310,30+i*16,'#fff0c0',.16);
  hip(o,x,y,246,.95,'spread',{wind:.9});{const[a,b]=hand(x,y,246,'spread',1);o.put(`M${a} ${b+4}L${a-8} ${b+44}M${a} ${b+4}L${a+14} ${b+44}`,'#e8b850',.96,{lw:1.600,s:1});censer(o,a+3,b+52,36,.965,{smoke:1.600})}
  // the living
  for(const[X,Y,h,c,p,v]of[[306,404,150,'#6a4a5a','kneel','#c8803a'],[356,408,156,'#4a5a6a','recoil',0],[330,428,170,'#7a4a34','shield','#8a3a4a'],[388,430,176,'#4a4a3a','beg',0],[290,430,96,'#c89a4a','hug',0]])fig(o,X,Y,h,.80+Y/3000,c,p,{flip:1,veil:v,beard:!v&&h>120,hair:'#1a100c'});rocks(o,'M-10 440V436H410V440Z')},{rays:1.8,lc:[1,.94,.80]});

add('almond','NUM.17',"Twelve dead sticks in the tent overnight. In the morning Aaron's has buds, blossoms and ripe almonds (17:6-8)",'room',[.46,.40],'dust',o=>{const R=rng(4);
  o.put('M-5 -5H405V366H-5Z',{y:[80,366],c:['#100c16','#3a2430']},.3);veilCloth(o,-5,405,92,366,.31);for(let i=0;i<5;i++)puff(o,190,270,60+i*30,'#fff0d0',.20);o.put('M-5 366H405V440H-5Z',{y:[362,430],c:['#5a4030','#0c090d']},.5);pool(o,190,404,190,34,'#ffe8c0',1);
  for(let i=0;i<12;i++)if(i!==6){const x=88+i*17,t=(i-6)*3.500;o.put(`M${190+(i-6)*9} 420L${x+t*2.200} ${232+Math.abs(i-6)*6}`,['#5a3a24','#6a4a30','#4a2e1e'][i%3],.80+i*.001,{lw:7,s:1})}
  o.put('M190 424C186 360 196 300 190 196','#7a5230',.90,{lw:9,s:1});for(const[a,b,X,Y]of[[190,330,140,280],[191,300,246,250],[192,270,146,226],[191,250,232,198],[190,220,170,176],[190,350,240,312]]){o.put(`M${a} ${b}Q${(a+X)/2} ${b-10} ${X} ${Y}`,'#7a5a38',.90,{lw:4,s:1});}
  const bl=(x,y,s)=>{for(let k=0;k<5;k++){const a=k*1.257+x;o.put(`M${x+Math.cos(a)*s*.5} ${y+Math.sin(a)*s*.5}h.1`,k%2?'#ffffff':'#ffe4ea',.93,{lw:s*.72,s:1})}o.put(`M${x} ${y}h.1`,'#e86a8a',.932,{lw:s*.34,s:1});o.put(`M${x} ${y}h.1`,'#ffe08a',.933,{lw:s*.14,l:.96})};for(const[x,y,s]of[[140,280,17],[246,250,18],[146,226,16],[232,198,17],[170,176,15],[240,312,15],[190,194,18],[164,254,13],[218,226,13],[160,300,12],[216,280,13],[206,180,11],[154,204,11]])bl(x,y,s);
  for(const[x,y,r]of[[126,292,.5],[258,264,-.5],[134,240,.6],[246,212,-.4],[228,326,-.2],[176,320,.3],[206,306,-.3]])o.at(x,y,15,r,()=>{o.put('M0 -.8C.5 -.4 .5 .5 0 .8C-.5 .5 -.5 -.4 0 -.8Z',{x:[-.4,.4],c:['#e8c088','#a86a34']},.935,{s:1});o.tone('M0 -.6V.6M-.18 -.4V.4M.18 -.4V.4','#6a3c18',.6,.07)});for(let i=0;i<20;i++)leaf5(o,150+R()*80,200+R()*130,11,(R()-.5)*3,.925,'#6a9a40');
  moses(o,336,428,228,.95,'recoil',{flip:1,wind:.2});rocks(o,'M-10 440V437H410V440Z')},{rays:1.4,lc:[1,.90,.68],dark:.1});

add('portion','NUM.18','Every tribe gets land. The priests get none. "I am your portion and your inheritance" (18:20)','dusk',[.80,.44],'dust',o=>{
  o.put(ridge(316,20,17).d,'#c07858',.1);
  // everyone else's fields
  o.put('M-10 334H410V440H-10Z',{y:[334,440],c:['#c89a54','#6a4a2c','#1c1412']},.24);for(let i=0;i<7;i++)o.put(`M${-10+i*36} ${340}L${-80+i*48} 440H${-46+i*48}L${10+i*36} 340Z`,['#d8a84a','#7a9a44','#b8743a','#5a7a3a'][i%4],.25,{s:1});for(let i=0;i<8;i++)o.tone(`M${-10+i*36} 340L${-80+i*48} 440`,'#3a2414',.6,2.500);for(const[x,s]of[[30,34],[74,38],[120,34],[160,30]])sheaf(o,x,376,s,.36,x);
  for(const[x,h,c,p,v]of[[36,132,'#6a4a34','carry',0],[92,128,'#8a3a4a','walk','#e8c070'],[142,120,'#4a5a6a','carry',0]]){fig(o,x,418,h,.70,c,p,{beard:!v,veil:v});if(p==='carry')sheaf(o,x+3,418-h*.98,46,.71,x)}cow(o,190,408,44,.62,'#7a4a34',{flip:1});
  meet(o,330,392,1.250,.50,{lit:2});for(let i=0;i<9;i++)puff(o,326,320,30+i*18,'#fff4d0',.26);pool(o,300,412,130,30,'#ffe8b0',1);
  hip(o,250,428,244,.95,'spread',{});rocks(o,'M-10 440V436H410V440Z')},{rays:1.9,lc:[1,.86,.58]});

add('twice','NUM.20','God said speak to the rock. Moses hits it, twice, and loses the promised land (20:7-12)','fire',[.76,.34],'gush',o=>{const R=rng(8);
  o.put(ridge(314,20,17,{rough:.6}).d,'#6a2c22',.12);ground(o,360,GR.red,.36,23);crowdOn(o,x=>388,236,406,9,96,.52,DK,5,i=>({flip:1,veil:i%3===1?'#c8583a':0,beard:i%3!==1}),['recoil','raise','stand','shield']);
  o.put('M-10 440V196L30 176 74 184 104 168 132 196 128 236 146 270 136 306 152 348 144 392 160 440Z',{x:[-10,160],c:['#3a1c18','#8a4a34','#c8704a']},.62);for(let i=0;i<60;i++){const x=R()*134,y=186+R()*230;o.tone(`M${x} ${y}l${(R()-.4)*20} ${10+R()*28}`,i%2?'#f0986a':'#1a0c0c',.45,1.500+R()*2)}o.put('M130 214L112 236 122 256 100 276 116 304 96 330 110 366 104 396 156 396 146 340 150 296 140 262 146 236Z','#120608',.64);for(const d of['M130 214L118 190 126 172','M112 236L84 228 60 236','M100 276L70 284 48 276','M96 330L64 340 40 334'])o.put(d,'#1a0a0a',.64,{lw:3.500,s:1});
  for(const d of['M120 262C170 262 196 320 214 400H110C124 350 124 300 120 262Z','M112 296C160 306 206 360 240 410H96C112 370 114 330 112 296Z'])o.put(d,{y:[262,410],c:['#ffffff','#a8d8e8','#3a7a94']},.66,{w:.9});for(let i=0;i<50;i++){const x=116+R()*30;o.tone(`M${x} ${270+R()*40}q${20+R()*30} ${30+R()*30} ${30+R()*50} ${90+R()*40}`,i%3?'#ffffff':'#2a6a80',.6,1+R()*2)}
  water(o,'M30 410C120 396 260 396 330 412V440H10C12 426 20 416 30 410Z',[396,440],[.70,.94],['#ffd8b0','#5a94a8','#1a3a46']);
  moses(o,262,428,248,.95,'strike',{flip:1,wind:1.400});{const[a,b]=hand(262,428,248,'strike',1,0);line(o,[a+24,b-26],[134,250],'#7a4c26',8,.955)}aaron(o,356,428,222,.94,'recoil',{flip:1})},{rays:1.4,lc:[1,.62,.32]});

add('hor','NUM.20',"On top of Mount Hor, Moses puts Aaron's robes on his son. Aaron dies there (20:25-29)",'dusk',[.26,.48],'none',o=>{
  for(let i=0;i<3;i++)o.put(ridge(330+i*8,20,17+i*9,{rough:.6}).d,['#b87058','#8a4c40','#6a3834'][i],.10+i*.06);camp(o,376,392,40,.26,.30,5,{lit:'#ffc070',s0:.08,s1:.14});
  o.put('M-10 440V388L60 380 120 372 210 376 300 366 360 376 410 370V440Z',{y:[366,440],c:['#8a5444','#1e1214']},.70);for(let i=0;i<30;i++)o.tone(`M${R1(i)*400} ${386+R1(i+30)*44}l14 5`,i%2?'#e8a078':'#1a0e0e',.4,2);
  // Aaron, in plain white, lying down for the last time
  o.put('M24 402L170 400 182 418H16Z','#7a4a3c',.90,{s:1});fig(o,104,402,186,.93,'#f0e8dc','lie',{...GRAY,flip:1,sash:'#d8ccb8'});for(let i=0;i<4;i++)puff(o,104,384,30+i*16,'#ffe8c0',.16);
  hip(o,254,424,232,.94,'weep',{flip:1,beard:'#1a1310',hair:'#1a1310'});moses(o,334,428,234,.95,'reach',{flip:1,wind:.5});{const[X,Y]=hp(254,424,232,'weep',1)}rocks(o,'M-10 440V434L200 438 410 432V440Z')},{rays:1.6});

add('serpent','NUM.21','Bitten and dying, they look up at a bronze snake on a pole, and live (21:6-9)','dusk',[.50,.36],'snakes',o=>{const R=rng(7);
  o.put(ridge(312,24,17,{rough:.6}).d,'#8a4838',.12);ground(o,350,GR.red,.28,23);for(const[x,s]of[[26,.7],[374,.8],[84,.5]])tent(o,x,354,s,.24,{lit:0});
  for(let i=0;i<9;i++)puff(o,200,206,30+i*18,'#ffe0a0',.2);o.put('M200 424V158','#4a2e1a',.80,{lw:12,s:1});o.put('M197 424V158','#a87a48',.801,{lw:3,s:1});o.put('M160 186H240','#4a2e1a',.80,{lw:9,s:1});
  // bronze, wound round the pole
  {const g={x:[160,240],c:['#7a4a14','#ffe08a','#e0a038','#8a5418']};const N=[[200,300],[226,286],[176,268],[228,248],[172,226],[230,206],[174,186],[214,168]];let d='M186 322C196 318 214 312 224 296';d+='C236 276 168 282 170 262C172 242 236 252 234 230C232 208 164 220 166 198C168 176 230 190 236 166C240 146 214 136 200 144';o.put(d,'#5a3410',.84,{lw:17,s:1});o.put(d,g,.842,{lw:12,s:1});for(let i=0;i<26;i++)o.tone(`M${168+R()*68} ${160+R()*150}h3`,'#fff4c8',.5,1.500);o.put('M206 148C196 136 178 134 168 142C172 154 190 160 204 156Z',g,.846,{s:1});o.put('M184 144h.1','#c81a14',.848,{lw:4,l:.97});o.put('M168 144l-12 2 -6 -4M156 146l-5 5','#c81a14',.846,{lw:1.800,s:1})}
  
  const P=[[84,404,170,'#6a4a5a','beg',0,'#c8803a'],[318,404,172,'#4a5a6a','beg',1,0],[30,408,160,'#7a4a34','recoil',0,0],[374,406,156,'#5a6a4a','recoil',1,'#8a3a4a']];for(const[x,y,h,c,p,f,v]of P)fig(o,x,y,h,.90+y/20000,c,p,{flip:f,veil:v,beard:!v,hair:'#1a100c'});fig(o,268,396,104,.88,'#c89a4a','raise',{flip:1,hair:'#1a100c'})},{rays:1.7});

add('donkey','NUM.22','The donkey sees the angel with his sword drawn. Balaam, riding her, sees only a stubborn donkey (22:22-31)','night',[.80,.42],'none',o=>{const R=rng(5);
  o.put(ridge(306,30,17,{rough:.6}).d,'#26304a',.12);ground(o,350,['#5a5458','#2a2834','#0a0a10'],.28,23);
  // vineyards, and a wall on each side of a narrow path
  vineRow(o,4,250,330,46,.32,5,{fruit:0});{const q=rng(3);for(let r=0;r<5;r++)for(let x=-10;x<420;x+=13+q()*12)o.put(`M${x} ${366-r*9}l2 -9 ${11+q()*7} -1 2 10Z`,['#4a4654','#3a3644','#545060'][Math.floor(q()*3)],.40+r*.002,{s:1})}
  for(let i=0;i<7;i++)puff(o,330,270,50+i*30,'#fff0c8',.16);pool(o,290,420,180,24,'#fff0c8',1);
  angel(o,356,428,250,.90,'strike',{flip:1,blade:2,dx:.02,dy:-.40});
  o.at(-20,0,1,0,()=>{jenny(o,128,424,134,.93,{});
  // saddle cloth, and Balaam on it
  o.put('M88 294C104 288 128 288 146 298C152 322 152 346 146 362C126 368 102 366 88 358C82 336 82 312 88 294Z',{y:[290,364],c:['#b8443a','#6a1e22']},.945,{s:1});for(let i=0;i<8;i++)o.put(`M${91+i*7.500} ${360+Math.sin(i)*2}v9`,'#e8b850',.946,{lw:2.400,s:1});o.tone('M88 348C106 356 128 356 147 350M87 340C106 348 128 348 148 342','#ffd890',.9,2);
  const X=112,Y=306,H=196;fig(o,X,Y,H,.95,'#6a4690','ride',{beard:1,hood:'#d8a84a',sash:'#ffe08a',cape:'#3a2458',wind:.5});
  // his robe over her side, his leg and sandal
  o.put(`M${X-20} ${Y-22}C${X-24} ${Y+4} ${X-14} ${Y+30} ${X+8} ${Y+40}L${X+38} ${Y+44}C${X+44} ${Y+22} ${X+44} ${Y-4} ${X+22} ${Y-20}Z`,{x:[X-24,X+44],c:['#4a2e6a','#7a54a0','#5a3a7c']},.955,{s:1});for(const d of[`M${X-6} ${Y-16}C${X} ${Y+8} ${X+10} ${Y+26} ${X+20} ${Y+40}`,`M${X+8} ${Y-16}C${X+16} ${Y+4} ${X+24} ${Y+22} ${X+30} ${Y+40}`])o.tone(d,'#1e1030',.5,3);o.put(`M${X+20} ${Y+40}L${X+16} ${Y+66}`,'#7a5238',.954,{lw:11,s:1});o.put(`M${X+12} ${Y+69}h20`,'#4a2a16',.956,{lw:6,s:1});
  // stick up, rope tight
  {const[a,b]=hand(X,Y,H,'ride',0,0),[c,d]=hand(X,Y,H,'ride',0,1);line(o,[a-26,b-52],[a+14,b+28],'#8a5a30',6.500,.957);o.put(`M${a} ${b}h.1`,'#7a5238',.958,{lw:12,s:1});o.put(`M${c} ${d}Q${c+44} ${d+4} 262 268`,'#b03a2a',.956,{lw:2.600,s:1})}});rocks(o,'M-10 440V435L200 438 410 432V440Z')},{lc:[1,.94,.76],dark:.2});

add('star','NUM.23','Hired to curse Israel, Balaam can only bless. "A star will come forth from Jacob" (23:11, 24:17)','night',[.62,.26],'stars',o=>{
  puff(o,248,112,60,'#ffffff',.5);puff(o,248,112,120,'#cfe0ff',.3);o.put('M248 66L252 106 292 112 252 118 248 166 244 118 204 112 244 106Z','#ffffff',.05,{l:1});
  o.put(ridge(320,20,17,{rough:.6}).d,'#26304c',.12);ground(o,340,['#3e3c4a','#1e1e2a','#090910'],.18,23);camp(o,340,392,190,.2,.40,9,{lit:'#ffc070',s0:.07,s1:.26,c:['#6a5a5a','#3e3640','#1a1820']});meet(o,238,360,.30,.32,{lit:2});for(let i=0;i<4;i++)puff(o,238,342,16+i*12,'#fff0c0',.2);
  o.put('M-10 440V330L40 320 96 326 142 340 160 366 188 382 196 408 224 440Z',{x:[-10,220],c:['#2a2430','#5a4c58']},.80);altar(o,30,328,44,26,.82,{c:['#7a6a6a','#38303a']});o.flame(30,300,14,40,1);smoke(o,30,260,150,14,['#4a4452','#2a2632'],.2,4,.2);
  fig(o,128,342,196,.93,'#5a3a7a','reach',{beard:1,hood:'#c8a04a',cape:'#3a2458',sash:'#e8b850',wind:.9});
  // the king who paid for a curse
  o.put('M270 440C290 408 340 396 410 392V440Z','#17141e',.90);fig(o,330,430,222,.95,'#7a1e2a','grip',{flip:1,beard:1,cape:'#2a1424',sash:'#ffd060',wind:.6});{const[X,Y]=hp(330,430,222,'grip',1);o.put(`M${X-14} ${Y-8}l2 -13 6 7 5 -10 5 9 7 -6 1 12Z`,'#ffd060',.96,{s:1})}},{lc:[.86,.92,1],rays:.8});

add('spear','NUM.25','Israel bows to the gods of Moab, and a plague breaks out. Phinehas takes a spear and ends it (25:1-9)','fire',[.80,.46],'embers',o=>{
  o.put(ridge(308,26,17,{f:x=>bump(60,70,50)(x),rough:.6}).d,'#4a201e',.12);idolBig(o,58,300,70,0,.16);o.flame(34,302,8,26,.8);o.flame(84,302,8,26,.8);ground(o,350,GR.red,.26,23);
  crowdOn(o,x=>380,-6,170,8,70,.44,DK,6,i=>({veil:i%2?'#6a2a34':0,beard:i%2===0}),['grieve','weep','worship']);for(const[x,y,w]of[[60,396,70],[140,404,76]])bodyOn(o,x,y,w,.52,'#6a4a44');
  // the tent, and two shadows in it
  o.put('M196 424C224 372 262 272 300 214C346 276 390 372 420 424Z',{x:[196,420],c:['#c86a3a','#8a3a2a','#3a1818']},.60,{s:1});o.put('M240 424C256 380 280 316 300 276C324 320 346 380 358 424Z','#ffc870',.62,{l:.97});for(let i=0;i<7;i++)o.tone(`M300 216L${206+i*34} 424`,'#2a1010',.5,2);fig(o,284,420,118,.66,'#5a1e1e','hug',{beard:1,hair:'#3a1010',skin:'#5a1e1e',sash:'#5a1e1e'});fig(o,322,420,112,.66,'#5a1e1e','stand',{flip:1,veil:'#6a2424',hair:'#3a1010',skin:'#5a1e1e',sash:'#5a1e1e'});
  priest(o,126,428,240,.95,'storm',{wind:1.300,cape:'#8a3a34'});{const[a,b]=hand(126,428,240,'storm',1);line(o,[a-104,b+30],[a+96,b-30],'#7a4c26',7,.96);o.put(`M${a+92} ${b-36}L${a+132} ${b-41}L${a+97} ${b-21}Z`,'#f4f0e8',.965,{s:1})}rocks(o,'M-10 440V435H410V440Z')},{rays:1});

add('remnant','NUM.26','Everyone counted at Sinai is dead now, except two. Caleb and Joshua stand among their children (26:63-65)','dawn',[.50,.46],'dust',o=>{const R=rng(5);
  o.put(ridge(312,30,17,{rough:.6}).d,'#b07868',.12);ground(o,338,['#d8a888','#8a5c4a','#241618'],.2,23);
  // forty years of graves
  for(let i=0;i<190;i++){const u=Math.pow(R(),.8),x=R()*420-10,y=340+u*52,s=5+u*15;o.put(`M${x-s} ${y}C${x-s*.7} ${y-s*.9} ${x+s*.7} ${y-s*.9} ${x+s} ${y}Z`,['#a8745c','#7a5044','#c08a6a'][i%3],.22+u*.2,{s:1});if(i%2)o.put(`M${x-s*.3} ${y-s*.5}l${s*.1} ${-s*.6} ${s*.5} 0 ${s*.1} ${s*.6}Z`,'#d8c4b0',.22+u*.2+.002,{s:1})}
  const Y=[[24,150,0],[66,158,0],[104,150,0],[296,152,1],[336,160,1],[380,150,1]];for(const[i,[x,h,f]]of Y.entries())fig(o,x,420,h,.80,['#4a5a7a','#8a4a34','#5a6a44','#7a4a6a','#3e6a6a','#a8703a'][i],'stand',{flip:f,hair:'#1a100c',staff:i%2});for(const[x,h,f,v]of[[44,120,0,'#d8a050'],[126,112,0,'#c8603a'],[272,114,1,'#e8c070'],[358,122,1,'#a83a5a']])fig(o,x,426,h,.86,'#5a4a5a','stand',{flip:f,veil:v});
  fig(o,170,430,240,.95,'#c87a34','stand',{...OLD,cape:'#8a4a24',sash:'#f0e0c0',staff:0,wind:.4});fig(o,234,430,240,.95,'#3e6a8a','stand',{flip:1,beard:'#9a948c',hair:'#8a847c',cape:'#2a4a66',sash:'#f0e0c0',wind:.4,staff:1});rocks(o,'M-10 440V436H410V440Z')},{rays:2,disc:1});

add('charge','NUM.27','Moses will not cross the river. He lays both hands on Joshua and gives the people a new leader (27:12-23)','dusk',[.52,.38],'dust',o=>{
  o.put(ridge(314,30,17,{f:x=>bump(330,80,40)(x),rough:.6}).d,'#a8604c',.12);ground(o,352,GR.sand,.3,23);meet(o,206,362,.90,.30,{lit:1});crowdOn(o,x=>390,-6,120,5,112,.5,SK,5,i=>({beard:i%2,veil:i%2?0:'#c8803a'}),['stand','raise','stand']);crowdOn(o,x=>390,296,406,5,112,.5,SK,8,i=>({flip:1,beard:i%2,veil:i%2?0:'#8a3a4a'}),['stand','stand','raise']);
  hip(o,336,426,206,.86,'stand',{flip:1,beard:'#1a1310',hair:'#1a1310'});pool(o,206,414,140,26,'#ffe0a0',1);for(let i=0;i<8;i++)puff(o,232,300,26+i*16,'#ffe8b8',.2);
  fig(o,250,428,210,.93,'#3e6a8a','kneel',{flip:1,beard:'#5a5450',hair:'#4a4440',cape:'#2a4a66',sash:'#f0e0c0',wind:.2});moses(o,146,428,250,.95,'reach',{beard:'#2b2320',wind:.4});{const[X,Y]=hp(250,428,210,'kneel',1);const[a,b]=hand(146,428,250,'reach',0);o.put(`M${a-8} ${b+2}L${X-2} ${Y-10}M${a-20} ${b+4}L${X-12} ${Y-4}`,'#7a3a2e',.955,{lw:13,s:1});o.put(`M${X-4} ${Y-11}L${X+9} ${Y-12}M${X-14} ${Y-5}L${X-3} ${Y-7}`,'#7a5238',.956,{lw:9,s:1})}rocks(o,'M-10 440V436H410V440Z')},{rays:2,lc:[1,.84,.54]});

add('bulls','NUM.28','A lamb every morning, a lamb every evening, and at the feast of booths, seventy bulls in seven days (28:3-4, 29:12-34)','dawn',[.76,.48],'embers',o=>{const R=rng(6);
  o.put(ridge(314,20,17).d,'#c08872',.1);ground(o,344,['#e0b088','#8a5c44','#241618'],.24,23);meet(o,318,360,.80,.30,{lit:1});
  const B=[];for(let i=0;i<13;i++){const u=i/12;B.push([30+Math.sin(i*2.300)*16+u*64+(1-u)*120,356+u*60,20+u*66,.34+u*.42,i])}for(const[x,y,h,z,i]of B)cow(o,x*(i<11?1:.72),y,h,z,{y:[-1.150,0],c:[['#9a5a3a','#4a2a20'],['#5a3a34','#241614'],['#c89a6a','#6a4a34']][i%3]},{});
  bronze(o,300,420,130,62,.88,{fire:2});pool(o,300,426,150,18,'#ffb060',1);smoke(o,300,250,190,30,['#e8d0c0','#a88a84'],.22,4,.12);
  priest(o,204,428,214,.95,'hold',{});{const[a,b]=hand(204,428,214,'hold',0);o.at(a-14,b+34,1,0,()=>sheep(o,0,0,50,.96,1))}priest(o,384,428,206,.95,'pour',{flip:1});rocks(o,'M-10 440V436H410V440Z')},{rays:1.8,disc:1});

add('vow','NUM.30','If you make a vow to God, keep it. "He must not break his word" (30:1-2)','night',[.44,.24],'stars',o=>{
  milky(o);o.put(ridge(318,26,17,{rough:.6}).d,'#26304c',.12);ground(o,360,['#46424a','#20202a','#09090f'],.34,23);
  tent(o,322,404,1.700,.52,{lit:'#ffc070',c:['#9a6a4a','#5a3c34','#2a1c20']});fig(o,318,404,96,.56,'#8a3a4a','stand',{flip:1,veil:'#e8c070',hair:'#1a100c'});pool(o,316,414,90,18,'#ffb860',.8);
  o.put('M-10 440V398C60 382 140 384 200 402L230 440Z',{y:[384,440],c:['#5a5058','#121018']},.80);for(let i=0;i<5;i++)puff(o,130,250,40+i*26,'#a8c4ff',.12);
  fig(o,118,422,252,.95,'#4a6a8a','lift',{beard:1,cape:'#2a3e5a',sash:'#d8b070',wind:.7});{const[a,b]=hand(118,422,252,'lift',0);o.put(`M${a-5} ${b-2}l-3 -13M${a} ${b-3}l0 -15M${a+5} ${b-2}l4 -13`,'#7a5238',.96,{lw:4.500,s:1});const[c,d]=hand(118,422,252,'lift',0)}
  // the best lamb he has, on a cord, ready to go
  sheep(o,222,424,58,.94,-1);o.put('M88 320C100 380 160 400 196 384','#c8a874',.955,{lw:2.500,s:1});rocks(o,'M-10 440V436H410V440Z')},{lc:[.80,.88,1],rays:.7});

add('midian','NUM.31','Israel goes to war with Midian, and Balaam dies there by the sword (31:6-8)','fire',[.26,.50],'embers',o=>{const R=rng(4);
  o.put(ridge(310,24,17,{rough:.6}).d,'#4a1e1a',.12);city(o,226,400,346,.2,5,{h:64,c:['#7a4030','#2e1614'],lit:.7});for(const[x,w,h]of[[250,16,70],[300,22,100],[352,18,80],[388,14,60]])o.flame(x,320,w,h,1);smoke(o,310,250,230,70,['#3a1e1c','#1a1012'],.32,5,-.3);ground(o,350,GR.red,.26,23);
  crowdOn(o,x=>380,-6,406,16,64,.42,['#1e1214','#2a181a','#241418'],7,i=>({flip:i>7,sword:1,wind:1}),['strike','run','grip','fight']);spears(o,x=>384,-6,190,16,70,.44,5);banner(o,34,400,120,.5,TC[0]);
  // the priest with the trumpets
  priest(o,44,412,170,.72,'lift',{});{const[X,Y]=hp(44,412,170,'lift');o.put(`M${X+8} ${Y+3}L${X+84} ${Y-22}l6 -14 12 24 -17 -4L${X+9} ${Y+6}Z`,'#e8f0f8',.73,{s:1})}
  fig(o,142,428,232,.95,'#4a5a7a','strike',{beard:1,sword:1,cape:'#8a2a24',wind:1.200});
  // Balaam and his wages
  fig(o,292,428,226,.94,'#5a3a7a','shield',{flip:1,beard:1,hood:'#c8a04a',cape:'#3a2458',sash:'#e8b850',wind:.6});o.put('M316 424C312 408 320 396 334 394L356 398C368 408 366 422 358 428Z','#8a5a34',.955,{s:1});for(let i=0;i<46;i++)o.put(`M${206+R()*150} ${408+R()*24}m-4 0a4 2.600 0 1 0 8 0a4 2.600 0 1 0 -8 0`,['#ffe08a','#f0b440','#c88a2a'][i%3],.96,{s:1});rocks(o,'M-10 440V437H410V440Z')},{rays:.9});

add('cattle','NUM.32','Two tribes want to stay with their cattle. First they swear to cross over and fight beside their brothers (32:1-18)','day',[.72,.28],'dust',o=>{const R=rng(3);
  o.put(ridge(312,30,17).d,'#8aa078',.1);ground(o,336,['#a0b45e','#5a7038','#182016'],.2,23);
  water(o,'M250 336C290 344 270 352 310 360S350 380 410 386V404C350 396 320 384 290 372S240 352 232 340Z',[336,404],[.3,.5],['#e8f6f8','#6aa4b4','#2a5a68']);for(let i=0;i<70;i++){const u=Math.pow(R(),.8),x=R()*250-10,y=346+u*56;i%3?cow(o,x,y,8+u*22,.24+u*.3,['#8a5a3a','#5a3a30','#c8a070'][i%3],{flip:i%2}):sheep(o,x,y,6+u*16,.24+u*.3,i%2?1:-1)}for(const[x,s]of[[30,.5],[80,.4]])tent(o,x,350,s,.24,{lit:0});
  // the men who go, and who stays
  for(const[x,h,c,k]of[[250,176,'#7a4a34','#8a2a24'],[312,182,'#4a5a7a','#5a3a2a'],[368,180,'#5a6a44','#8a5a24']]){fig(o,x,422,h,.86,c,'walk',{beard:1,cape:k,wind:.5});const[a,b]=hand(x,422,h,'walk',1);o.put(`M${a} ${b+70}V${b-130}`,'#5a3a22',.87,{lw:4,s:1});o.put(`M${a-6} ${b-128}L${a} ${b-152}L${a+6} ${b-128}Z`,'#e8eef4',.872,{s:1});o.put(`M${a+4} ${b-26}m-19 0a19 25 0 1 0 38 0a19 25 0 1 0 -38 0`,{x:[a-15,a+23],c:['#6a3a20','#c88a4a','#7a4a28']},.88,{s:1});o.put(`M${a+4} ${b-26}h.1`,'#f0d080',.881,{lw:9,s:1})}
  fig(o,186,428,206,.94,'#6a4a5a','reach',{beard:1,cape:'#8a2a24',flip:1,wind:.4});fig(o,88,428,206,.95,'#3a7a7a','reach',{veil:'#f0c060',hair:'#1a100c',wind:.4});fig(o,40,430,104,.955,'#c8603a','raise',{hair:'#1a100c'});fig(o,132,430,84,.955,'#e0b050','hug',{hair:'#1a100c'});rocks(o,'M-10 440V437H410V440Z')},{rays:1.3});

add('camps','NUM.33','Forty years, one camp after another. Moses writes them all down (33:1-2)','night',[.50,.36],'stars',o=>{const R=rng(5);
  o.put(ridge(296,22,17,{rough:.6}).d,'#2a3450',.12);pyramid(o,48,304,64,38,.13,['#6a7090','#3e4260']);ground(o,306,['#6a6474','#363244','#0c0c16'],.30,23,{n:20});
  // the trail, winding from Egypt to here: 42 fires
  const T=[];for(let i=0;i<42;i++){const u=i/41,y=310+Math.pow(u,1.400)*112,x=60+u*170+Math.sin(u*15)*(36+u*110)+u*40;T.push([x,y,u])}for(let i=1;i<42;i++)o.put(`M${T[i-1][0]} ${T[i-1][1]}L${T[i][0]} ${T[i][1]}`,'#e8a860',.42+T[i][2]*.3,{lw:1.400+T[i][2]*3,s:1,a:.55});for(const[x,y,u]of T){tent(o,x+10*u+5,y,.13+u*.24,.44+u*.3,{lit:0,c:['#a08478','#5e4c54','#282430']});puff(o,x,y-2,9+u*24,'#ffb050',.8);o.put(`M${x} ${y-1}h.1`,'#fff0c0',.45+u*.3,{lw:2.800+u*5,l:.99})}
  // Moses, with the list on his knees
  o.put('M-10 440V410C40 396 110 398 160 414L180 440Z',{y:[396,440],c:['#5a5058','#141018']},.90);o.put('M18 424C14 396 40 384 66 388L78 424Z','#4a4048',.92,{s:1});moses(o,64,420,226,.95,'sit',{wind:.2});{const[a,b]=hand(64,420,226,'sit',0);o.put(`M${a-34} ${b+8}C${a-10} ${b-6} ${a+24} ${b-10} ${a+44} ${b+2}L${a+60} ${b+52}C${a+40} ${b+42} ${a+4} ${b+46} ${a-18} ${b+58}Z`,{y:[b-8,b+56],c:['#fff4d8','#c8b48c']},.96,{s:1});for(let i=0;i<7;i++)o.tone(`M${a-24+i*2.400} ${b+12+i*6}q26 ${-13} 58 ${-9}`,'#4a3420',.75,1.500);o.put(`M${a+4} ${b}l20 -34`,'#f0e8d8',.965,{lw:2.500,s:1});o.put(`M${a} ${b+2}h.1`,'#7a5238',.966,{lw:11,s:1})}
  o.at(186,424,1.200,0,()=>o.put('M-14 0C-12 -10 8 -10 12 -4L22 -8L14 2Z','#c8804a',.95,{s:1}));o.flame(210,416,7,24,1);puff(o,206,404,70,'#ffb860',.5)},{lc:[1,.80,.48],rays:.05,dark:.3});

add('map','NUM.34','God draws the borders of the land before they own a foot of it: sea, mountains, river (34:1-12)','dawn',[.24,.40],'dust',o=>{const R=rng(6);
  // the land from above: the great sea on the left, the river on the right
  o.put('M-10 288H410V440H-10Z',{y:[288,440],c:['#d8d49a','#90a258','#4a5e34']},.42);for(let i=0;i<150;i++){const x=120+R()*290,y=300+R()*110,s=.6+(y-300)/110;o.tone(`M${x} ${y}q${6*s} ${-8*s} ${14*s} 0`,i%2?'#f4f4c0':'#3a4a28',.5,1.200*s+.5)}for(let i=0;i<60;i++){const x=130+R()*230,y=312+R()*90;o.tone(`M${x} ${y}h.1`,'#2e4a28',.6,3+R()*3)}
  water(o,'M-10 288H172C158 304 146 306 150 320C132 332 118 340 112 366C84 380 60 400 40 440H-10Z',[288,440],[.42,.6],['#ffe8c8','#4a9ac0','#164a70']);
  for(const[x,w,h]of[[232,64,44],[296,84,62],[366,70,40]]){o.put(`M${x-w} 296C${x-w*.4} ${296-h*.5} ${x-w*.2} ${296-h} ${x} ${296-h}C${x+w*.2} ${296-h} ${x+w*.5} ${296-h*.5} ${x+w} 296Z`,{y:[296-h,298],c:['#ffffff','#c8d0d8','#9aa878']},.38,{s:1})}
  water(o,'M322 300C334 310 318 318 334 328S320 344 338 354L350 352C336 342 350 332 344 324S332 310 334 300Z',[300,354],[.46,.5],['#ffffff','#7ac0e0','#3a8ab0']);water(o,'M320 352C338 344 366 348 374 362C380 384 364 404 342 402C320 400 312 372 320 352Z',[348,404],[.5,.6],['#ffe8c8','#4a94b8','#1e5a78']);
  // the line itself, in light
  const B='M112 366C150 398 230 410 330 402C388 402 386 350 352 346C350 330 344 314 336 298C300 284 220 282 172 290C140 312 128 336 112 366Z';o.put(B,'#fff6c8',.70,{lw:5.500,l:.98});for(let i=0;i<7;i++)puff(o,120+i*38,398-Math.abs(i-3)*3,26,'#ffe8a0',.2);
  // the two of them, on the height across the river
  o.put('M-10 440V404C20 392 60 396 92 414L108 440Z','#3a2a28',.90);moses(o,36,420,196,.95,'reach',{wind:.7});fig(o,372,432,150,.94,'#3e6a8a','weep',{flip:1,beard:'#5a5450',hair:'#4a4440',cape:'#2a4a66',wind:.4});o.put('M310 440C330 424 370 422 410 424V440Z','#3a2a28',.93)},{rays:.05,fogA:.3});

add('refuge','NUM.35','He killed a man by accident, and the family wants blood. If he reaches the gate, he lives (35:9-15)','dusk',[.68,.44],'dust',o=>{const R=rng(5);
  o.put(ridge(314,20,17,{rough:.6}).d,'#a8604a',.12);ground(o,356,GR.sand,.32,23);
  // the city, its gate standing open
  o.put('M250 424V206H410V424Z',{y:[206,424],c:['#c89068','#5a3a30']},.60);for(let r=0;r<13;r++)for(let k=0;k<7;k++)o.tone(`M${252+k*24+(r%2)*12} ${212+r*16.500}h20v13h-20Z`,(r+k)%3?'#3a2018':'#f0c090',.18);for(let i=0;i<8;i++)o.put(`M${250+i*22} 208v-15h13v15Z`,'#b88060',.602,{s:1});o.put('M236 424V170H292V424Z',{x:[236,292],c:['#d8a078','#7a4c3a']},.64);for(let i=0;i<3;i++)o.put(`M${236+i*21} 172v-15h14v15Z`,'#d8a078',.642,{s:1});o.put('M302 424V292C302 254 386 254 386 292V424Z','#ffd890',.65,{l:.98});for(let i=0;i<7;i++)puff(o,344,350,26+i*16,'#ffe8b0',.2);pool(o,320,420,130,20,'#ffe0a0',1);
  fig(o,362,422,158,.72,'#e8dcc4','reach',{flip:1,beard:'#ece4d8',hair:'#e2dacd'});fig(o,262,166,70,.66,'#5a4a4a','reach',{flip:1,beard:1});
  fig(o,236,428,216,.94,'#6a5a7a','run',{beard:1,wind:1});for(let i=0;i<12;i++)puff(o,120+i*9,418-R()*8,16,'#e8b890',.18);
  fig(o,66,430,236,.95,'#7a2420','run',{beard:1,cape:'#3a1416',wind:1.500,sword:1});fig(o,14,414,150,.84,'#4a2424','run',{beard:1,sword:1,wind:1.200});o.put('M150 428l14 -8 12 4 8 -10 -3 14ZM112 434l10 -6 9 5Z','#8a6a54',.955,{s:1});rocks(o,'M-10 440V436H410V440Z')},{rays:1.6});

add('daughters','NUM.36',"Zelophehad had five daughters and no sons. They asked for their father's land, and God said they were right (27:1-7, 36:10-12)",'dawn',[.48,.40],'dust',o=>{
  o.put(ridge(316,20,17).d,'#c89080',.1);ground(o,354,['#e0b890','#8a6450','#2a1c1a'],.3,23);meet(o,210,364,1.150,.32,{lit:1});crowdOn(o,x=>388,300,406,4,104,.5,DK,5,i=>({flip:1,beard:1,hood:i%2?SK[i]:0}),['stand','reach','stand']);crowdOn(o,x=>388,-6,60,2,104,.5,DK,7,i=>({beard:1}),['stand']);
  // Mahlah, Noah, Hoglah, Milcah and Tirzah
  const D=[[34,204,'#c83a4a','#f0c868','stand'],[76,196,'#3a6ab0','#e8dcc4','stand'],[196,190,'#5a8a4a','#f0a868','stand'],[158,204,'#7a3a8a','#e8c070','hold']];for(const[x,h,c,v,p]of D)fig(o,x,424,h,.88+(h-190)/2000,c,p,{veil:v,hair:'#1a100c',wind:.2});fig(o,120,430,236,.95,'#e08a2a','reach',{veil:'#fff0d0',hair:'#1a100c',sash:'#a83a4a',cape:'#a8503a',wind:.4});
  hip(o,366,426,196,.88,'stand',{flip:1,beard:'#1a1310',hair:'#1a1310'});moses(o,300,430,236,.95,'sad',{flip:1,wind:.2});o.put('M270 424L262 330','#4a2e1a',.955,{lw:5,s:1});rocks(o,'M-10 440V436H410V440Z')},{rays:1.5});
skies('NUM',{census:'mist',covered:'sand',putout:'over',nazirite:'moonlit',bless:'rose',carts:'noon',levites:'noon',cloudfire:'moonlit',trumpets:'blue',quail:'sunset',miriam:'gale',grapes:'rose',stoneus:'flames',tassels:'mist',korah:'sand',incense:'gale',portion:'gold',twice:'sand',hor:'rose',serpent:'sand',donkey:'moonlit',star:'moonlit',spear:'flames',remnant:'over',charge:'gold',bulls:'rose',vow:'moonlit',midian:'flames',cattle:'noon',camps:'moonlit',map:'rose',refuge:'sunset',daughters:'gold'},{bless:1.200});LOOK.map.fogA=.12;LOOK.korah.fogA=.05;LOOK.grapes.fogA=.35;LOOK.donkey.fogA=.45;LOOK.camps.fogA=.3;

// ---- Deuteronomy: wide shots, close-ups and still lifes, and no sunbursts
const glyphs=(o,x,y,n,s,c,a,seed=3,cols=9,sp=1.3,row=1.7)=>{const R=rng(seed);for(let i=0;i<n;i++){const X=x+(i%cols)*s*sp,Y=y+Math.floor(i/cols)*s*row,d=['m0 .45h.85m-.45 -.5v1','h.7v.4h-.7m.7 0v.6','m.15 0v1m0 -.8h.55m-.55 .35h.55','m0 .5a.36 .36 0 1 0 .72 0a.36 .36 0 1 0 -.72 0','l.35 .45l.35 -.45m-.35 .45v.55','m.7 0l-.6 .5l.6 .5'][Math.floor(R()*6)];o.at(X,Y,s,0,()=>o.tone('M0 0'+d,c,a,.16))}};
const TC2=['#c83a2a','#3a6ab0','#e0a838','#4a8a4a','#7a3a8a','#d8703a','#2a8a8a','#b03a5a','#8a6a3a','#5a7ac8','#c8583a','#6a9a40'];

add('carried','DEU.1','"The LORD your God carried you, as a man carries his son," the whole way across the desert (1:31)','sand',[.72,.40],'dust',o=>{const R=rng(4);
  o.put('M-10 300C60 268 130 262 200 288S330 306 410 262V440H-10Z',{y:[262,440],c:['#c88a58','#8a5638']},.16);o.put('M-10 340C70 318 130 330 190 342S320 330 410 300V440H-10Z',{y:[300,440],c:['#d89a64','#9a6040']},.28);
  o.put('M-10 420C70 392 150 372 230 366C300 364 360 376 410 390V440H-10Z',{y:[364,440],c:['#f0c088','#b87848','#4a2a22']},.60);for(let i=0;i<20;i++){const y=374+i*3.500;o.tone(`M${-10} ${y+42-i}Q${120} ${y+10} ${230} ${y}T410 ${y+22}`,i%2?'#fff0c8':'#9a6040',.30,1.400)}
  // one set of footprints, all the way back
  for(let i=0;i<46;i++){const u=i/46,x=206-u*190-Math.sin(u*9)*10*u,y=372+(1-Math.pow(1-u,1.300))*42*(u<.5?1:1)-(u>.5?(u-.5)*150:0),k=1-u*.75;o.put(`M${x} ${y+(i%2?-2.500:2)*k}q${3*k} ${-2.500*k} ${7*k} ${-.5*k}q${1*k} ${2.500*k} ${-2*k} ${3*k}q${-4*k} ${.5*k} ${-5*k} ${-2.500*k}Z`,'#8a5434',.61,{s:1,a:.85})}
  carrySon(o,236,372,206,.94,{c:'#5a6a7a',cape:'#8a3a34',kid:'#e0a84a',pose:'trudge',wind:1.500,hood:0});
  for(let i=0;i<110;i++){const y=250+R()*170,x=R()*400;o.put(`M${x} ${y}l${14+R()*30} ${-4-R()*3}`,'#ffe8c0',.96,{lw:.6+R()*.9,s:1,a:.32})}o.put('M-10 440V432C80 424 300 426 410 434V440Z','#2a1614',.95)},{fogA:.6});

add('retell','DEU.4','Tell your children, and your children\'s children, about the day the mountain burned (4:9-12)','moonlit',[.50,.70],'embers',o=>{const R=rng(6);
  // the memory, in the smoke
  for(let i=0;i<150;i++){const u=R(),w=60+u*150;puff(o,200+(R()-.5)*2*w,330-u*250,24+R()*34,['#3a3448','#5a4048','#2a2838','#7a4a3a'][i%4],.24)}o.put('M70 262C104 246 120 214 140 200C152 186 160 160 178 148C188 134 206 128 218 140C230 150 238 176 254 186C276 206 292 240 334 262C280 276 120 276 70 262Z',{y:[130,268],c:['#e8743a','#6a2a22','#2a1c2a']},.12,{s:1,a:.9});for(let i=0;i<34;i++){const u=R(),x=200+(R()-.5)*(30+u*180);o.flame(x,136+u*96,8+R()*10,30+R()*44,.8)}o.flame(200,150,30,96,1);bolt(o,150,70,168,150,1.600,4);bolt(o,262,64,240,156,1.600,7);
  ground(o,372,['#4a3a38','#1e1a22','#09080c'],.36,23);for(const[x,s]of[[20,.8],[380,.8]])tent(o,x,370,s,.38,{});pool(o,200,412,170,30,'#ffa050',1);
  o.flame(200,418,24,70,1);for(let i=0;i<5;i++)o.put(`M${172+i*7} 424L${228-i*7} ${418+i%2*3}`,'#3a2216',.88,{lw:7,s:1});
  fig(o,78,424,214,.94,'#6a5a7a','sit',{...OLD,hood:'#c8b088',cape:'#4a4060'});{const[a,b]=hp(78,424,214,'sit')}
  for(const[x,y,h,c,f,v]of[[292,426,130,'#a83a4a',1,'#1a100c'],[340,424,146,'#3a7a6a',1,0],[250,432,96,'#d8a048',1,0]])fig(o,x,y,h,.94+y/9e4,c,'sit',{flip:f,hair:'#1a100c',veil:v});rocks(o,'M-10 440V437H410V440Z')},{});

add('gap','DEU.5','"I was standing between the LORD and you." They were afraid of the fire, so Moses stood in the gap (5:4-5)','flames',[.10,.50],'embers',o=>{const R=rng(5);
  o.put('M-10 392H410V440H-10Z',{y:[388,440],c:['#8a4a34','#1a0e10']},.5);for(let i=0;i<9;i++)puff(o,20,250,70+i*26,'#ffb060',.12);
  for(let i=0;i<60;i++){const u=R(),x=-20+u*150;o.flame(x,398-R()*30,14+R()*14,90+(1-u)*230*R()+40,.42)}for(let i=0;i<30;i++)o.flame(R()*110-10,398-R()*230,16+R()*16,50+R()*100,.34);pool(o,60,410,260,30,'#ffb060',1);
  fig(o,196,398,84,.88,'#3a1c1c','spread',{flip:1,beard:'#2b2320',hair:'#2b2320',salt:1,cape:'#241418',wind:1.400});o.put('M200 402L400 414 400 422 206 406Z','#0c0608',.6,{s:1,a:.7});
  const P=[];for(let i=0;i<120;i++){const u=Math.pow(R(),.8);P.push([282+u*130,398+R()*20,34+R()*16+u*18])}P.sort((a,b)=>a[1]-b[1]).forEach(([x,y,h],i)=>person(o,x,y,h,.66+y/2e3,['#3a1e1c','#2a161a','#4a2620','#241418'][i%4],{flip:1,raise:i%19===0,lean:.12}));rocks(o,'M-10 440V430H410V440Z')},{});

add('doorpost','DEU.6','"Hear, O Israel." Say it at breakfast, on the road and at bedtime, and write it on your doorposts (6:4-9)','blue',[.86,.44],'dust',o=>{const R=rng(7);
  o.put('M-10 -10H410V440H-10Z',{x:[0,400],c:['#7a5a50','#a87c64','#8a6452']},.40);for(let i=0;i<70;i++){const x=R()*400,y=R()*430;o.tone(`M${x} ${y}h${14+R()*30}v${10+R()*6}h${-20}Z`,i%2?'#c89a7c':'#4a322c',.16)}
  o.put('M204 440V120H384V440Z',{y:[120,440],c:['#ffd898','#f0b064','#c87838']},.42,{l:.955});o.put('M204 402H384V440H204Z',{y:[400,440],c:['#a86a40','#5a3420']},.43,{s:1});
  // inside: bedtime. The bed, and the boy tucked in
  o.put('M222 408V366M374 408V346','#6a4024',.455,{lw:9,s:1});o.put('M218 394H378V376H218Z',{y:[376,394],c:['#8a5a34','#5a3420']},.45,{s:1});o.put('M222 378C222 368 230 364 240 364H366C374 364 376 370 376 378Z','#f0e4d0',.452,{s:1});o.put('M334 366C334 352 344 346 356 346C370 346 376 354 376 366Z',{y:[346,366],c:['#ffffff','#d8ccb8']},.453,{s:1});
  o.put('M346 352m-13 0a13 13.500 0 1 0 26 0a13 13.500 0 1 0 -26 0','#8a5e42',.460,{s:1});o.put('M334 350C334 334 350 330 359 340C364 348 362 358 356 364C358 352 352 344 334 350Z','#1c110c',.461,{s:1});o.tone('M340 355q3 2 5 0','#2a1610',.9,1.600);
  o.put('M226 384C222 366 232 352 252 350C282 344 312 344 336 356C342 364 342 376 340 384Z',{x:[224,342],c:['#8a2e44','#c04a5c','#9a3650']},.465,{s:1});for(const d of['M250 352C254 362 252 374 248 383','M280 347C286 360 284 372 280 383','M310 349C314 360 312 372 308 383'])o.tone(d,'#4a1222',.5,2.500);o.put('M322 354C330 352 338 356 341 362L338 372C330 366 324 362 316 362Z','#f0e4d0',.466,{s:1});
  fig(o,262,406,172,.47,'#3a7a7a','glean',{veil:'#f0d8a0',hair:'#1a100c',sash:'#d8a050'});
  // the frame, with the words on it
  o.put('M132 440V74H410V120H204V440Z',{x:[132,206],c:['#8a5a36','#c08a58','#a06c42']},.62,{s:1});o.put('M384 440V120H410V440Z','#8a5a36',.62,{s:1});for(let i=0;i<13;i++)o.tone(`M${136+i*5.200} 78q${(i%3-1)*2} 180 0 362`,'#4a2a16',.22,1.200);o.tone('M132 76V440M204 120V440M132 120H410','#2a1610',.7,2.500);
  const ny=carve(o,168,120,58,['HEAR,','O ISRAEL','THE LORD','OUR GOD','THE LORD','IS ONE'],{max:17});carve(o,168,ny+5,58,['AND YOU','SHALL LOVE'],{max:12});
  fig(o,56,442,262,.94,'#3e5a74','reach',{beard:1,cape:'#2a4058',sash:'#d8b070'});{const[a,b]=hand(56,442,262,'reach',0);o.put(`M${a-4} ${b+3}L${a+18} ${b-16}`,'#f0e0c0',.96,{lw:4,s:1});o.put(`M${a+17} ${b-15}l5 -4`,'#1a0c08',.961,{lw:4.500,s:1})}fig(o,136,434,130,.95,'#c8603a','hold',{hair:'#1a100c',flip:1});{const[a,b]=hand(136,434,130,'hold',1);o.put(`M${a-9} ${b-8}h18l-3 14h-12Z`,'#5a3420',.96,{s:1});o.put(`M${a-8} ${b-8}h16`,'#0c0604',.961,{lw:3,s:1})}},{fogA:.1});

add('fewest','DEU.7','God did not pick them for being big. "You were the fewest of all peoples." He picked them because He loved them (7:7-8)','over',[.50,.66],'dust',o=>{const R=rng(3);
  // the great nations, enormous
  const tower=(x,w,h,z,c)=>{o.put(`M${x} 392V${392-h}h${w}V392Z`,{y:[392-h,392],c},z,{s:1});for(let i=0;i<w/11;i++)o.put(`M${x+i*11} ${392-h+1}v-8h6v8Z`,c[0],z,{s:1});for(let r=0;r<h/26;r++)for(let k=0;k<w/18-1;k++)if(R()<.4)o.put(`M${x+9+k*18} ${392-h+16+r*26}h5v9h-5Z`,'#e8c890',z+.002,{s:1,a:.7})};
  tower(-10,90,230,.24,['#6a7078','#4a4e56']);tower(320,100,250,.24,['#6a7078','#4a4e56']);tower(60,60,150,.20,['#7a8088','#5a6068']);tower(286,56,160,.20,['#7a8088','#5a6068']);o.put('M96 392H156L148 366H142V346H136V326H130V306H122V326H116V346H110V366H104Z',{y:[306,392],c:['#8a8e94','#5e626a']},.18,{s:1});pyramid(o,256,392,110,80,.17,['#8a8e94','#666a72']);
  o.at(38,430,300,0,()=>{const z=.60,g={x:[-.2,.2],c:['#7a7e84','#3a3c44']};o.put('M-.22 0V-.10H.22V0ZM-.14 -.10L-.12 -.52C-.20 -.60 -.16 -.72 -.08 -.74H.08C.16 -.72 .20 -.60 .12 -.52L.14 -.10Z',g,z,{s:1});o.put('M-.07 -.72V-.84C-.10 -.94 .10 -.94 .07 -.84V-.72ZM-.10 -.84L-.12 -.96H.12L.10 -.84Z',g,z,{s:1})});o.at(366,430,290,0,()=>{const z=.60,g={x:[-.2,.2],c:['#3a3c44','#7a7e84']};o.put('M-.24 0V-.10H.24V0ZM-.18 -.10V-.40C-.20 -.60 .20 -.60 .18 -.40V-.10Z',g,z,{s:1});o.put('M-.10 -.52C-.12 -.72 .12 -.72 .10 -.52ZM-.10 -.64C-.24 -.66 -.26 -.76 -.22 -.84M.10 -.64C.24 -.66 .26 -.76 .22 -.84',g,z,{lw:.03,s:1});o.put('M-.10 -.52C-.12 -.72 .12 -.72 .10 -.52Z',g,z,{s:1})});
  o.put('M-10 388H410V440H-10Z',{y:[386,440],c:['#6a6460','#1a181c']},.46);
  // and them
  for(let i=0;i<7;i++)puff(o,200,392,18+i*15,'#ffd890',.24);pool(o,200,414,110,18,'#ffd890',1);const F=[[172,58,'#7a3a3a','#e8c070'],[186,64,'#4a5a7a',0],[200,34,'#d8a048',0],[212,66,'#6a5a3a',0],[226,56,'#5a3a6a','#c8803a'],[238,30,'#4a8a6a',0],[160,44,'#8a5a34',0]];for(const[x,h,c,v]of F)fig(o,x,416,h,.86,c,'stand',{veil:v,beard:!v&&h>50,flip:x>200,hair:'#1a100c'});rocks(o,'M-10 440V432H410V440Z')},{fogA:.5});

add('sandals','DEU.8','Forty years of walking, and their clothes never wore out and their feet never swelled (8:2-4, 8:15)','sand',[.80,.40],'none',o=>{const R=rng(5);
  o.put(ridge(286,20,17,{rough:.6}).d,'#a86a48',.12);o.put('M-10 312H410V440H-10Z',{y:[308,440],c:['#e0a870','#9a6440','#2a1814']},.34);for(let i=0;i<54;i++){const x=R()*410;person(o,x,318+R()*8,18+R()*9,.36,DK[i%5],{staff:i%5===0})}
  for(let i=0;i<90;i++){const x=R()*400,y=334+R()*96,r=1+(y-320)/14;o.put(`M${x-r} ${y}l${r*.5} ${-r*.8} ${r} ${-r*.1} ${r*.7} ${r*.9}Z`,['#c88a5c','#7a4a34'][i%2],.36+(y-320)/320,{s:1})}
  // two feet, from the ground
  const foot=(x,y,s,z,lift)=>o.at(x,y,s,lift,()=>{o.put('M-14 -110C-15 -70 -12 -40 -10 -20C-18 -14 -18 0 -8 2H40C52 2 56 -4 50 -9C40 -14 24 -16 15 -24C14 -50 18 -80 18 -110Z',{x:[-18,50],c:['#6a4430','#b8855a','#8a5e42']},z,{s:1});for(let i=0;i<5;i++)o.put(`M${52-i*3.200} ${-4-i*1.200}h.1`,'#c0906a',z+.001,{lw:7-i*.7,s:1}),o.tone(`M${54-i*3.200} ${-5-i*1.200}h.1`,'#f0d0b0',.7,2);o.put('M-19 2C0 5 40 5 58 1V8C40 12 0 12 -19 9Z','#4a2a16',z+.002,{s:1});o.tone('M-18 9H56','#1a0e08',.8,2);o.tone('M-16 4H54','#a8703e',.6,1.500);o.put('M44 2C42 -10 36 -14 28 -17M30 3C28 -10 24 -18 14 -24M-16 4C-14 -6 -12 -14 -10 -20M-11 -18C-2 -10 8 -12 15 -22M-12 -34C-4 -28 8 -28 15 -34M-11 -18L-12 -34M15 -22L15 -34','#6a3a1a',z+.003,{lw:4.500,s:1});o.tone('M44 2C42 -10 36 -14 28 -17M30 3C28 -10 24 -18 14 -24M-12 -34C-4 -28 8 -28 15 -34','#c88a50',.6,1.300)});
  foot(268,404,1.900,.86,0);foot(136,380,1.800,.84,.34);
  o.put('M92 -10H346C350 60 354 130 346 200C330 214 312 200 292 212C270 222 250 206 226 216C202 224 180 206 156 214C134 220 112 204 92 210C86 130 86 60 92 -10Z',{x:[90,350],c:['#5a2c2a','#b04c3e','#7a342c','#4a2424']},.90,{s:1});for(let i=0;i<9;i++)o.tone(`M${112+i*27} 0C${114+i*27} 70 ${108+i*27.500} 140 ${108+i*28} 206`,'#2a1012',.5,5);o.tone('M90 202C170 210 270 206 348 194','#e8c070',.85,7);o.tone('M90 190C170 198 270 194 348 182','#3a6ab0',.75,3);
  o.put('M52 -10L66 426','#7a4c26',.94,{lw:14,s:1});o.put('M48 -10L62 426','#c89058',.941,{lw:3,s:1});
  // what they walked past
  o.at(212,424,1.300,0,()=>{const c='#1e1210',z=.96;o.put('M-22 0C-20 -10 12 -12 20 -3C14 6 -16 6 -22 0Z',c,z,{s:1});o.put('M-20 -2C-36 -6 -40 -24 -28 -32C-20 -36 -14 -30 -16 -26',c,z,{lw:4.500,s:1});o.put('M-17 -26l4 4','#c83a1a',z+.001,{lw:2.500,s:1});o.put('M18 -4C28 -10 32 -4 38 -10M18 2C28 6 32 2 40 4',c,z,{lw:3.500,s:1});o.put('M38 -10l6 -4M38 -10l7 2M40 4l7 -3M40 4l6 4',c,z,{lw:3,s:1});for(let i=0;i<4;i++)o.put(`M${-10+i*7} 2l-5 8M${-10+i*7} -6l-4 -7`,c,z,{lw:2,s:1})});for(let i=0;i<40;i++)o.put(`M${96+R()*70} ${410+R()*22}h.1`,'#fff8ec',.96,{lw:2+R()*4,s:1})},{fogA:.4});

add('shards','DEU.9','Moses burned the golden calf, smashed it as fine as dust, and threw the dust into the brook (9:21)','blue',[.70,.40],'embers',o=>{const R=rng(9);
  o.put(ridge(306,60,27,{rough:.64,f:x=>bump(330,80,60)(x)}).d,'#34344e',.12);ground(o,346,['#5a4a52','#28202a','#0a090e'],.30,23);crowdOn(o,x=>366,250,406,8,64,.36,DK,5,i=>({flip:1,veil:i%3===1?'#8a4a3a':0,beard:i%3!==1}),['weep','sad','grieve']);
  // the brook, running gold
  water(o,'M300 352C280 362 300 372 268 382C220 394 250 408 180 420C120 430 60 432 -10 434V440H330C350 420 372 404 340 392C322 384 340 366 326 352Z',[350,440],[.5,.94],['#8ab0d0','#3a5a80','#16243a']);for(let i=0;i<260;i++){const u=Math.pow(R(),.7),x=300-u*250+(R()-.5)*(16+u*120),y=358+u*70+(R()-.5)*(4+u*10);o.put(`M${x} ${y}l${3+R()*5} ${1}`,['#ffe08a','#f0b440','#fff0b8'][i%3],.94,{lw:.9+R()*1.900,l:i%4?0:.96,s:i%4?1:0})}
  // the fire, and what is left of the calf
  for(let i=0;i<7;i++)puff(o,236,320,40+i*26,'#ff9a40',.16);pool(o,230,396,150,26,'#ffb050',1);for(let i=0;i<8;i++)o.put(`M${160+i*8} ${402-i%3*4}L${316-i*9} ${398+i%2*5}`,['#5a3420','#341c12'][i%2],.62,{lw:11,s:1});for(const[x,w,h]of[[190,20,70],[232,30,110],[276,24,84],[306,12,40]])o.flame(x,398,w,h,.9);
  o.at(262,392,1,.30,()=>{cow(o,0,0,104,.74,{y:[-1.200,0],c:['#fff0a8','#f0b840','#9a5a18']},{flip:0})});for(const d of['M232 296L246 318 236 334 256 352 248 372','M246 318L268 322 280 310','M256 352L282 350','M296 306L290 324 304 338'])o.put(d,'#2a1006',.75,{lw:4,s:1}),o.tone(d,'#ff9a30',.8,1.300);
  o.put('M168 392L176 372 196 376 202 392Z',{y:[372,392],c:['#fff0a8','#c8862a']},.76,{s:1});o.put('M316 404L330 386 350 392 344 408Z',{y:[386,408],c:['#fff0a8','#b8741f']},.76,{s:1});for(let i=0;i<34;i++)o.put(`M${150+R()*200} ${392+R()*20}l5 -6 6 3 -2 6Z`,['#ffe08a','#d8962c','#a8641c'][i%3],.77,{s:1});
  // Moses, with a sledge, in the middle of the swing
  moses(o,104,428,224,.95,'strike',{wind:1.500});{const[a,b]=hand(104,428,224,'strike',0,0);line(o,[a-14,b+30],[a+22,b-48],'#7a4c26',8,.957);o.at(a+23,b-52,1,.42,()=>{o.put('M-27 -13H27V13H-27Z',{y:[-13,13],c:['#b8b4b8','#6a666e','#3a363e']},.96,{s:1});o.tone('M-27 -9H27','#ffffff',.5,2)});o.put(`M${a} ${b}h.1`,'#7a5238',.961,{lw:13,s:1})}
  for(let i=0;i<120;i++){const a=-R()*3.140,q=8+R()*R()*110;o.put(`M${228+Math.cos(a)*q} ${312+Math.sin(a)*q*.9}l${Math.cos(a)*(2+R()*5)} ${Math.sin(a)*(2+R()*5)}`,['#ffe89a','#ffc850'][i%2],.965,{lw:1+R()*2,l:.965})}rocks(o,'M-10 440V437H410V440Z')},{fogA:.3});

add('twohands','DEU.11','Moses holds out two things and tells them to pick: a blessing in one hand, a curse in the other (11:26-28)','mist',[.50,.34],'dust',o=>{const R=rng(5);
  // two mountains behind him: Gerizim green, Ebal bare (11:29)
  o.put('M-10 440V260C20 220 70 196 110 214C150 234 172 300 206 348V440Z',{y:[204,440],c:['#8ab868','#4e7a3e','#22361c']},.16);o.put('M410 440V250C376 208 330 196 292 216C252 238 232 300 196 348V440Z',{y:[204,440],c:['#b0a098','#6e5e58','#2a2224']},.16);for(let i=0;i<34;i++){tree(o,R()*150,250+R()*150,14+R()*14,.18+R()*.05,'#3a4a2a',['#3e6a34','#6a9a4a'],i)}for(let i=0;i<34;i++)o.tone(`M${240+R()*160} ${230+R()*180}l${(R()-.5)*16} 14`,i%2?'#d8c8c0':'#1a1416',.4,2);
  const x=200,y=500,h=338;for(let i=0;i<5;i++)puff(o,200,240,60+i*30,'#fff4e0',.08);moses(o,x,y,h,.94,'spread',{wind:.3});const[a,b]=hand(x,y,h,'spread',0,0),[c,d]=hand(x,y,h,'spread',0,1);
  // living, in one hand
  o.put(`M${a} ${b}C${a-4} ${b-36} ${a+4} ${b-60} ${a} ${b-92}M${a} ${b-40}q-24 -8 -30 -30M${a} ${b-50}q22 -10 28 -32`,'#5a8a3a',.955,{lw:5,s:1});for(const[p,q,s,r]of[[0,-90,46,0],[-30,-66,38,-.7],[28,-80,38,.6],[-20,-34,30,-1.200],[22,-46,30,1.100]])leaf5(o,a+p,b+q,s,r,.96,'#5aa03a');cluster(o,a+16,b-34,50,.965,4);cluster(o,a-20,b-28,38,.964,9);
  // dead, in the other
  for(let i=0;i<9;i++){const t=-1.570+(i-4)*.24;let X=c+(i-4)*2.500,Y=d,s=`M${X} ${Y}`;for(let k=0;k<4;k++){const u=t+(R()-.5)*.5;X+=Math.cos(u)*24;Y+=Math.sin(u)*24;s+=`L${X} ${Y}l${(k%2?-1:1)*8} -5M${X} ${Y}`}o.put(s,'#241614',.955,{lw:3.600-i%2,s:1})}for(const[p,w,k]of[[0,9,44],[-14,7,26],[14,7,30]])o.flame(c+p,d-4,w,k,.9);for(let i=0;i<30;i++)puff(o,c+(R()-.5)*30-R()*10,d-60-R()*70,16,'#1e1a1a',.16);for(let i=0;i<26;i++)o.put(`M${c+(R()-.5)*30} ${d+6+R()*70}h.1`,'#8a8080',.96,{lw:1.500+R()*2.500,s:1});
  o.put(`M${a-9} ${b}q9 8 18 0M${c-9} ${d}q9 8 18 0`,'#8a5e42',.97,{lw:9,s:1});rocks(o,'M-10 440V436H410V440Z')},{fogA:.45});

add('oneplace','DEU.12','Smash the idols on every hill. Worship at the one place God chooses (12:2-7)','moonlit',[.50,.44],'stars',o=>{const R=rng(8);
  o.put(ridge(318,24,17,{f:x=>bump(200,110,70,1.500)(x),rough:.55}).d,{y:[230,340],c:['#4a4a68','#26283c']},.14);meet(o,200,256,.44,.18,{lit:2});for(let i=0;i<9;i++)puff(o,200,236,16+i*18,'#fff0c0',.2);ground(o,336,['#46424e','#201e2a','#0a0a10'],.24,23);
  // every road, and a lamp in every hand
  for(const[x0,x1,b]of[[-20,190,60],[70,194,-40],[200,200,30],[330,206,40],[420,210,-60]])for(let i=0;i<46;i++){const u=i/46,x=x0+(x1-x0)*u+Math.sin(u*3.140)*b,y=436-Math.pow(u,.62)*172,h=30*(1-u)+3;if(h>7)person(o,x+3,y,h,.3+(1-u)*.5,DK[i%5],{flip:x0>200});puff(o,x,y-h*.7,3+h*.55,'#ffb050',.55);o.put(`M${x} ${y-h*.7}h.1`,'#fff0c0',.3+(1-u)*.5,{lw:1.200+h*.11,l:.99})}
  // what they smashed on the way
  o.put('M-10 440V402C40 392 96 398 130 420L140 440Z','#17131c',.92);idolBig(o,56,430,74,-.9,.94,['#8a8088','#3e3840']);o.at(98,420,60,.5,()=>o.put('M-.13 -.1C-.13 -.26 .13 -.26 .13 -.1C.13 0 -.13 0 -.13 -.1Z',{x:[-.13,.13],c:['#9a9098','#4a444c']},.95,{s:1}));o.put('M330 440L346 404 352 372 360 370 358 404 380 436Z','#2a2028',.93,{s:1});for(let i=0;i<5;i++)o.put(`M${300+i*14} 434l8 -10 9 3 -2 8Z`,'#7a7078',.95,{s:1});o.flame(372,430,12,30,.8)},{});

add('whisper','DEU.13','It may be your own brother who whispers, "Let us go and worship other gods." Do not listen (13:6-8)','flames',[.86,.60],'embers',o=>{
  o.put('M-10 -10H410V440H-10Z',{y:[0,440],c:['#100a10','#2a1614','#4a2218']},.2);idolBig(o,352,330,120,0,.40,['#ffd070','#8a4a1c']);for(let i=0;i<6;i++)puff(o,352,270,30+i*20,'#ffa040',.14);o.flame(316,330,8,30,.8);o.flame(388,330,8,30,.8);
  // two heads, very close
  fig(o,196,800,640,.86,'#3e5a74','stand',{beard:1,hair:'#1a100c',cape:'#2a3e54',sash:'#d8b070'});
  fig(o,66,820,640,.94,'#5a2a3a','hug',{beard:'#3a2418',hair:'#3a2418',cape:'#2a141c',hood:'#6a3444',sash:'#c89a4a'});{const X=172,Y=262;o.put('M130 330C140 300 150 286 166 268C172 258 184 258 184 268L178 292C186 288 192 294 188 304C176 326 160 344 148 356Z',{x:[130,190],c:['#6a4430','#a8754e']},.96,{s:1});for(let i=0;i<3;i++)o.tone(`M${168+i*5} ${276+i*10}l-14 10`,'#3a2016',.7,2)}
  for(let i=0;i<5;i++)o.put(`M${196+i*2} ${222+i*9}q10 -3 18 2`,'#ffb060',.965,{lw:1.800,s:1,a:.5-i*.07})},{fogA:.1});

add('fulltable','DEU.14','Every third year the tithe stays in town, so the widow, the orphan, the foreigner and the Levite eat until they are full (14:28-29)','blue',[.50,.50],'dust',o=>{const R=rng(4);
  city(o,-10,410,330,.2,7,{h:90,c:['#5a4a6a','#2e2640'],lit:.7,towers:5});ground(o,334,['#6a5468','#2e2434','#0c0a12'],.26,23);for(let i=0;i<9;i++){const x=20+i*45,y=196+Math.sin(i/8*3.140)*22;o.put(`M${x} ${y}v8`,'#3a2a20',.3,{lw:1.500,s:1});o.put(`M${x} ${y+13}h.1`,'#ffd890',.32,{lw:9,l:.99});puff(o,x,y+13,26,'#ffb050',.4)}o.put('M-10 178Q200 236 410 178','#3a2a30',.29,{lw:2,s:1});
  // behind the table
  const P=[[34,'#f0e8d8',0,.0],[88,'#3a3440','#4a4048',1],[136,'#c8603a',0,2],[176,'#2e6a6a','#e0b050',3],[226,'#7a4a6a','#c8b088',1],[270,'#d8a048',0,2],[314,'#4a5a3a',0,3],[366,'#8a3a4a','#e8c070',1]];for(const[x,c,v,k]of P){const h=k===2?122:176;k===0?priest(o,x,416+(h<150?-14:20),h,.70,'hold',{}):fig(o,x,416+(h<150?-14:20),h,.70,c,['hold','cradle','raise','hold'][k]==='cradle'?'hold':k===2?'raise':'hold',{flip:x>200,veil:k===1?v:0,hood:k===3?(v||'#8a7a4a'):0,beard:k===3,hair:k===1&&x<100?'#c8c0b8':'#1a100c',skin:k===3?'#4a2e20':'#7a5238'})}
  o.put('M-10 366H410L410 440H-10Z',{y:[364,440],c:['#f4e8d4','#c8b49c','#7a6a64']},.86,{s:1});for(let i=0;i<14;i++)o.tone(`M${10+i*30} 372q4 30 -4 66`,'#8a7868',.5,3);o.tone('M-10 368H410','#ffffff',.7,3);
  for(let i=0;i<9;i++){const x=24+i*44;o.put(`M${x-17} 364C${x-15} 348 ${x+15} 348 ${x+17} 364Z`,{y:[348,364],c:['#e8b070','#a8642c']},.90,{s:1});for(let k=-1;k<2;k++)o.tone(`M${x+k*8} 351l3 7`,'#6a3a18',.6,2)}for(const x of[46,200,354]){cluster(o,x,340,34,.905,x)}for(const x of[110,154,246,290])o.put(`M${x-8} 338h16c0 10 -4 13 -6 14v8h5v3h-14v-3h5v-8c-2 -1 -6 -4 -6 -14Z`,'#e8b850',.91,{s:1})},{});

add('debts','DEU.15','Every seventh year the lender lets it go. All of it. Every debt is broken (15:1-2)','gold',[.80,.40],'dust',o=>{const R=rng(7);
  city(o,200,410,340,.18,5,{h:60,c:['#c8986a','#8a6248'],lit:0,towers:3});o.put('M-10 342H410V440H-10Z',{y:[340,440],c:['#d8a870','#8a6044','#2a1a16']},.30);for(let i=0;i<6;i++)o.tone(`M-10 ${350+i*i*3.200}H410`,'#5a3a28',.4,1.500);
  for(const[x,h,c,p,v]of[[286,150,'#6a4a5a','raise','#e0b060'],[330,156,'#4a5a4a','weep',0],[372,148,'#8a4a34','raise',0],[312,92,'#c8803a','raise',0]])fig(o,x,404,h,.56,c,p,{flip:1,veil:v,beard:!v&&h>100,hair:'#1a100c'});
  fig(o,122,410,236,.90,'#8a3a5a','raise',{beard:'#5a4a40',hair:'#4a3c34',cape:'#c89a4a',sash:'#ffe08a',wind:.5});{const[a,b]=hand(122,410,236,'raise',1),[c,d]=hand(122,410,236,'raise',0);tablet(o,(a+c)/2,b+8,74,.06,.925);}
  // the heap of broken clay
  const T=[];for(let i=0;i<74;i++){const u=R(),x=60+R()*320,y=440-Math.pow(1-Math.abs(x-230)/190,.8)*46*R()-2;T.push([x,y])}T.sort((a,b)=>a[1]-b[1]).forEach(([x,y],i)=>o.at(x,y,.55+R()*.5,(R()-.5)*2.600,()=>{const d=['M-26 14L-22 -14 6 -20 24 -8 18 14Z','M-18 -16L16 -12 22 10 -4 18 -22 8Z','M-22 -10L0 -18 20 -4 10 16 -16 14Z'][i%3];o.put(d,{y:[-20,18],c:[['#e0a878','#a86a48'],['#c88a60','#7a4a34'],['#d89a70','#8a5638']][i%3]},.95+i*.0004,{s:1});for(let k=0;k<4;k++)o.tone(`M${-14+k*2} ${-9+k*6}h${8+R()*14}`,'#5a2e1c',.8,2)}));for(let i=0;i<30;i++)puff(o,60+R()*300,400+R()*20,18,'#f0c8a0',.10)},{fogA:.3});

add('threefeasts','DEU.16','Three times a year, everybody comes: unleavened bread in spring, the wheat harvest, and the huts in the fall (16:1-17)','blue',[.50,.40],'dust',o=>{const R=rng(5);
  // three windows, one for each feast
  const W=[[6,128,['#0c1430','#2a3a6a','#c88a5a']],[136,264,['#4a90b8','#a8d0d8','#f0e0a8']],[272,394,['#2a1830','#8a4048','#e8a058']]];o.put('M-10 -10H410V440H-10Z','#1a1418',.60,{s:1});
  const win=(i,fn)=>{const[a,b,c]=W[i],d=`M${a} 432V176C${a} 128 ${b} 128 ${b} 176V432Z`,p=new Path2D(d);o.put(p,{y:[130,432],c},.62,{s:1});for(const g of[o.c,o.d]){g.save();g.clip(p)}fn((a+b)/2);for(const g of[o.c,o.d])g.restore();o.put(d,'#d8a850',.97,{lw:5,s:1});o.tone(d,'#fff0b8',.6,1.500)};
  win(0,x=>{o.put(`M${x+30} 190m-11 0a11 11 0 1 0 22 0a11 11 0 1 0 -22 0`,'#f8f0d8',.63,{l:.96});o.put('M0 350H140V440H0Z',{y:[350,440],c:['#4a3a48','#1a141c']},.66,{s:1});o.put('M14 400V262H120V400Z',{y:[262,400],c:['#9a7458','#5a4034']},.67,{s:1});doorway(o,x,400,46,96,11,.68,{seed:4});fig(o,x-8,398,76,.71,'#4a5a7a','stand',{beard:1,staff:1});fig(o,x+12,398,44,.715,'#c8803a','stand',{flip:1});for(let i=0;i<4;i++)o.put(`M${20+i*30} 424m-15 0a15 5 0 1 0 30 0a15 5 0 1 0 -30 0`,'#f0dcb0',.90,{s:1}),o.tone(`M${10+i*30} 424h.1M${18+i*30} 422h.1M${26+i*30} 425h.1`,'#a86a34',.8,2)});
  win(1,x=>{o.put('M130 372C170 356 230 356 270 368V440H130Z',{y:[356,440],c:['#d8b050','#8a6424']},.66,{s:1});wheat(o,128,270,90,96,.70,4,y=>428,{});fig(o,x-14,424,150,.80,'#a83a4a','carry',{veil:'#f0e0b0',hair:'#1a100c'});sheaf(o,x-12,276,62,.81,3);wheat(o,128,270,50,44,.90,9,446,{});for(const k of[-34,0,34])o.put(`M${x+k-17} 432C${x+k-15} 414 ${x+k+15} 414 ${x+k+17} 432Z`,'#b8702c',.95,{s:1})});
  win(2,x=>{o.put('M260 372H410V440H260Z',{y:[372,440],c:['#7a4a38','#2a1614']},.66,{s:1});o.put(`M${x-44} 412V274H${x+44}V412Z`,'#ffc878',.67,{l:.96});for(const k of[-44,44])o.put(`M${x+k} 416V262`,'#5a3a22',.70,{lw:6,s:1});for(let i=0;i<90;i++){const a=x+(R()-.5)*124,l=14+R()*16,d=R()<.5?-1:1;o.put(`M${a} ${276-R()*16}q${d*l*.45} ${-l*.4} ${d*l} ${l*.4}q${-d*l*.5} ${-l*.1} ${-d*l} ${-l*.4}Z`,['#3a6a34','#5a8a3e','#24442a','#8aa850'][i%4],.72,{s:1})}for(const k of[-26,0,26])cluster(o,x+k,280,24,.73,k+40);fig(o,x-20,410,104,.69,'#3a6a7a','sit',{beard:1});fig(o,x+22,410,98,.69,'#8a3a5a','sit',{flip:1,veil:'#f0c868'});fig(o,x+2,426,64,.90,'#d8a048','raise',{})})},{fogA:0,cloud:0});

add('kingscopy','DEU.17','A king must not pile up horses, wives or gold. He must copy out God\'s law by hand and read it every day (17:14-20)','room',[.30,.62],'dust',o=>{const R=rng(6);
  room(o,[[250,140,96,150,30]],366,{wall:['#120c14','#3a2830'],floor:['#4a3434','#120c10'],z:.35});o.put('M250 320H346V290H250Z','#26304a',.2,{s:1});horse(o,282,290,64,.24,'#5a4a5a',{});horse(o,318,292,58,.23,'#3e3444',{flip:1});for(const x of[26,384])pillar(o,x,420,120,34,.5,{});
  // the gold he is not to love, in the dark
  for(let i=0;i<120;i++){const x=300+R()*110,y=424-R()*Math.max(0,60-Math.abs(x-364)*.9);o.put(`M${x} ${y}m-5 0a5 3 0 1 0 10 0a5 3 0 1 0 -10 0`,['#8a6a34','#6a4c24','#a8843e'][i%3],.56,{s:1})}
  for(let i=0;i<8;i++)puff(o,150,300,30+i*22,'#ffc070',.14);
  o.put('M62 440V372H286V440Z',{y:[370,440],c:['#8a5a38','#2a1610']},.90,{s:1});o.put('M52 374H296V362H52Z','#b87c4c',.905,{s:1});
  fig(o,66,430,250,.86,'#6a1e3a','slump',{beard:1,cape:'#3a1026',sash:'#ffd060',hair:'#1a100c'});{const[a,b]=hand(66,430,250,'slump',0);o.put(`M${a} ${b+8}L${a+26} ${b-34}`,'#f4ecdc',.93,{lw:3,s:1});o.put(`M${a} ${b}h.1`,'#7a5238',.931,{lw:12,s:1})}
  o.put('M98 356C140 346 200 348 232 356L244 372C200 362 130 362 86 372Z','#fff0d0',.92,{s:1});for(let i=0;i<10;i++)o.tone(`M${128+i*10} 354l-3 11`,'#4a3420',.8,1.500);
  // the crown, set down
  o.put('M236 362L232 334 243 346 250 326 259 344 269 324 275 345 286 332 283 362Z',{x:[232,286],c:['#a8742a','#ffe89a','#d89a38']},.94,{s:1});for(const x of[246,259,272])o.put(`M${x} 355h.1`,['#c83a3a','#3a8ac8','#3aa86a'][(x-246)/13|0],.945,{lw:5,s:1});
  o.at(112,350,1,0,()=>o.put('M-15 8C-13 -4 8 -4 13 2L24 -3L15 9Z','#c8804a',.95,{s:1}));o.flame(134,342,8,30,1)},{rays:.05,lc:[1,.78,.44],dark:.3});

add('likeme','DEU.18','"A prophet like me from among your brothers." Peter says Moses meant Jesus (18:15, Acts 3:20-22)','blue',[.62,.70],'stars',o=>{const R=rng(5);
  o.put(ridge(316,22,17,{rough:.55}).d,'#3a3a5e',.12);o.put('M-10 322H410V440H-10Z',{y:[320,440],c:['#7a5a6a','#3a2e44','#0e0c16']},.24);
  // a long road, and a light at the end of it
  o.put('M244 322C236 334 262 342 236 354C196 372 236 388 150 408L70 440H250C262 418 268 398 258 380C246 366 284 356 268 344C254 336 262 328 252 322Z',{y:[322,440],c:['#ffe8c0','#c89078','#5a4050']},.30,{s:1});for(let i=0;i<13;i++)puff(o,248,312,6+i*11,'#fff4d8',.24);o.put('M248 296h.1','#ffffff',.26,{lw:9,l:1});o.put('M248 304V319','#ffffff',.26,{lw:7,l:1});
  // the ages in between: figures along the road
  for(const[x,y,h]of[[250,334,9],[258,342,12],[246,352,16],[214,364,22],[232,378,30]])person(o,x,y,h,.32+h*.006,'#2a2236',{staff:h>12});
  o.put('M-10 440V400C30 384 80 384 118 404L150 440Z','#120e18',.92);fig(o,70,410,216,.95,'#2a1c26','reach',{beard:'#2b2320',hair:'#2b2320',salt:1,cape:'#1c1a2c',sash:'#6a4a4a',skin:'#3a2620',wind:.6,staff:0});},{fogA:.4});

add('axehead','DEU.19','The axe head flies off the handle. Nobody meant it. God made a place for that man to run to (19:4-6)','mist',[.26,.30],'dust',o=>{const R=rng(8);
  // a wood
  for(let k=0;k<4;k++)for(let i=0;i<9-k;i++){const x=R()*420-10,w=5+k*6+R()*4,c=[['#7a9a90','#6a8a82'],['#5a7a6a','#4a685c'],['#3e5a48','#2e4638'],['#2e4234','#1e2e24']][k];o.put(`M${x-w/2} ${350+k*16}L${x-w*.4} -10H${x+w*.4}L${x+w/2} ${350+k*16}Z`,{x:[x-w/2,x+w/2],c},.12+k*.13,{s:1})}for(let i=0;i<260;i++){const x=R()*420-10,y=R()*150;o.put(`M${x} ${y}q${8+R()*12} -8 ${16+R()*20} 2q-14 6 ${-18-R()*10} -2Z`,['#4a6a48','#2e4a34','#6a8a58','#8aa868'][i%4],.40+R()*.12,{s:1})}
  ground(o,362,['#6a7a4a','#364228','#12160f'],.54,23);
  o.put('M160 440C166 380 168 300 162 160L156 -10H214L206 160C202 300 210 380 226 440Z',{x:[156,220],c:['#4a3424','#8a6444','#5a4230','#2a1c14']},.80,{s:1});for(let i=0;i<40;i++)o.tone(`M${166+R()*44} ${R()*400}q4 14 0 ${20+R()*20}`,i%2?'#a8805a':'#1a100c',.45,1.800);o.put('M204 300L176 316 204 330Z','#f0d0a0',.82,{s:1});
  fig(o,286,428,234,.94,'#8a4a34','strike',{flip:1,beard:1,bare:0,sash:'#d8b070',wind:.6});{const[a,b]=hand(286,428,234,'strike',1,0);o.put(`M${a+4} ${b+6}L${a-42} ${b-46}`,'#a87a48',.955,{lw:8,s:1});o.put(`M${a-42} ${b-46}l-5 -6`,'#e8c890',.956,{lw:6,s:1})}
  // the head of it, in the air
  o.at(146,186,1.400,-.5,()=>{o.put('M-16 -9L4 -7V7L-16 9C-24 6 -24 -6 -16 -9Z',{x:[-24,4],c:['#ffffff','#7a8490']},.96,{s:1});o.put('M4 -7H11V7H4Z','#4a525c',.96,{s:1})});for(let i=0;i<4;i++)o.put(`M${172+i*16} ${172-i*4}q${18} -8 ${34} -8`,'#f4fff8',.955,{lw:2.200,s:1,a:.6-i*.12});for(let i=0;i<14;i++)o.put(`M${206+R()*30} ${300+R()*30}l6 -3`,'#f0d0a0',.955,{lw:3,s:1});
  fig(o,64,428,222,.95,'#4a5a7a','glean',{beard:1,hood:'#8a7a5a'});for(let i=0;i<5;i++)o.put(`M${112+i*3} ${412+i*4}L${170+i*2} ${404+i*5}`,'#7a5636',.955,{lw:8,s:1})},{fogA:.7});

add('gohome','DEU.20','Built a house and never lived in it? Engaged? The officers send you home. God is not counting on numbers (20:1-8)','sunset',[.18,.50],'dust',o=>{const R=rng(5);
  o.put(ridge(320,16,17,{rough:.6}).d,'#7a4038',.12);ground(o,342,GR.sand,.24,23);
  // the enemy: horses and chariots along the whole horizon
  for(let i=0;i<40;i++){const x=190+i*5.600;o.put(`M${x} 336v${-12-R()*8}`,'#2a1618',.2,{lw:1.200,s:1})}for(let i=0;i<9;i++)chariot(o,210+i*24,340,15,.21,{flip:1});for(let i=0;i<26;i++)puff(o,180+R()*230,326,22,'#e8a878',.16);
  // the army going one way
  for(let r=0;r<3;r++)for(let i=0;i<13;i++){const x=-14+i*34+r*13,y=372+r*17,h=64+r*20,z=.40+r*.09;if(x>286+r*8&&r>0)continue;fig(o,x,y,h,z,['#4a3034','#3a2a34','#543634'][(i+r)%3],'walk',{beard:1,hair:'#160c0c',cape:i%3?0:'#6a2420'});o.put(`M${x+h*.25} ${y-h*.2}L${x+h*.33} ${y-h*1.450}`,'#2a1816',z+.005,{lw:1.600+r*.5,s:1})}
  banner(o,46,392,150,.62,'#c83a2a');
  // and one man going the other
  o.put('M330 440V322H410V440Z',{y:[322,440],c:['#d8a888','#6a4238']},.74);o.put('M322 326H410V312H322Z','#8a5a44',.75,{s:1});o.put('M352 440V356H394V440Z','#ffd890',.76,{l:.97});fig(o,366,434,96,.78,'#f0e0c8','raise',{flip:1,veil:'#ffffff',hair:'#1a100c',sash:'#c83a4a'});
  fig(o,226,430,216,.95,'#3e7a8a','run',{beard:1,cape:'#c89a4a',wind:1,sash:'#f0e0c0'});},{});

add('railing','DEU.21','When you build a house, put a railing around the roof, so nobody falls off and dies (22:8)','blue',[.80,.36],'dust',o=>{const R=rng(9);
  city(o,-10,410,404,.18,8,{h:120,c:['#6a5a7a','#322a46'],lit:.5,towers:4});for(let i=0;i<7;i++)puff(o,R()*400,380,60,'#e8a0a0',.08);
  // the roof, and how far down it is
  o.put('M-10 440V300H278V440Z',{y:[300,440],c:['#c8a088','#6a4c48']},.70);o.put('M278 300L322 286V440H278Z',{y:[286,440],c:['#8a6458','#3a2a30']},.70);for(let r=0;r<8;r++)for(let k=0;k<9;k++)o.tone(`M${-8+k*34+(r%2)*17} ${312+r*17}h30v13h-30Z`,(r+k)%3?'#4a302c':'#f0ccb0',.15);o.put('M-10 304V278H240L322 286 278 304Z',{y:[278,304],c:['#e8c4a4','#b88c74']},.72);o.put('M34 440V346H78V440Z','#ffc878',.73,{l:.97});
  // the railing so far
  for(let r=0;r<3;r++)for(let k=0;k<7;k++)o.put(`M${-8+k*26+(r%2)*13} ${302-r*12}h24v-11h-24Z`,['#d8b094','#c49a80','#e4c0a4'][(r+k)%3],.80,{s:1});
  fig(o,196,302,196,.86,'#7a5a3a','glean',{beard:1,hood:'#c8a878'});{const[a,b]=hand(196,302,196,'glean',1);o.put(`M${a-15} ${b+2}h26v12h-26Z`,'#e4c0a4',.87,{s:1})}
  // a child, a step too far
  fig(o,300,294,92,.90,'#d8a048','run',{hair:'#1a100c',wind:.4});fig(o,120,292,100,.79,'#a83a5a','run',{veil:'#1a100c',hair:'#1a100c'});o.put('M352 268h.1','#c83a2a',.91,{lw:15,s:1});o.tone('M346 264q6 5 12 1','#ffb090',.8,2);for(let i=0;i<3;i++)o.put(`M${342-i*9} ${256-i*2}q-6 -8 -12 -6`,'#f0e0e8',.905,{lw:1.600,s:1,a:.6});
  fig(o,60,288,150,.78,'#3a6a6a','raise',{veil:'#e8c070',hair:'#1a100c'});for(let i=0;i<4;i++)person(o,350+i*14,436,17,.6,DK[i],{})},{fogA:.4});

add('oxeats','DEU.23','Do not muzzle the ox while he treads the grain. Whoever does the work gets to eat (25:4)','gold',[.24,.36],'dust',o=>{const R=rng(6);
  o.put(ridge(312,22,17).d,'#c89058',.1);o.put('M-10 334H410V440H-10Z',{y:[332,440],c:['#d8a860','#8a6034','#2a1a12']},.26);for(const[x,s]of[[24,44],[60,50],[372,50],[336,42],[396,40]])sheaf(o,x,362,s,.34,x);
  // the threshing floor
  o.put('M200 340C320 340 392 366 392 394C392 422 310 440 200 440S8 422 8 394C8 366 80 340 200 340Z',{y:[340,440],c:['#f0d088','#d8a848','#a87430']},.50,{s:1});for(let i=0;i<420;i++){const a=R()*6.283,q=Math.sqrt(R()),x=200+Math.cos(a)*q*184,y=390+Math.sin(a)*q*46;o.put(`M${x} ${y}l${(R()-.5)*16} ${(R()-.5)*5}`,['#fff0b0','#c8903a','#e8c060','#8a5c24'][i%4],.51+(y-340)/800,{lw:1.200+R()*1.500,s:1})}
  fig(o,96,378,130,.56,'#6a4a5a','raise',{beard:1,hood:'#e0c080'});{const[a,b]=hand(96,378,130,'raise',1);o.put(`M${a-10} ${b+58}L${a+10} ${b-24}M${a+10} ${b-24}l-8 -14M${a+10} ${b-24}l0 -16M${a+10} ${b-24}l8 -14`,'#6a4426',.57,{lw:3,s:1})}for(let i=0;i<200;i++){const u=R();o.put(`M${116+u*170} ${250+Math.sin(u*3)*-40+R()*90}l${4+R()*4} -1`,'#fff0b8',.58,{lw:1+R()*1.500,s:1,a:.7})}
  // the ox, head down in it
  o.at(0,0,1,0,()=>{bull2(o,240,424,142,.90,{y:[-1.150,0],c:['#b0744a','#7a4a30','#4a2a1c']},{flip:1})});o.put('M84 418C92 398 130 400 140 416Z','#f0d078',.93,{s:1});for(let i=0;i<30;i++)o.put(`M${88+R()*52} ${416-R()*10}l${(R()-.5)*18} ${-6-R()*8}`,['#fff0b0','#d8a040'][i%2],.935,{lw:2,s:1});for(let i=0;i<9;i++)o.put(`M${92+i*4} ${300+i%3*5}l${-10-R()*8} ${6+R()*14}`,['#fff0b0','#e8b850'][i%2],.94,{lw:2.200,s:1});
  o.put('M140 262C160 236 196 232 208 262L200 268C190 250 166 250 150 268Z','#5a3820',.935,{s:1});fig(o,356,430,196,.95,'#3e6a5a','walk',{flip:1,beard:1,hood:'#c8a060'});{const[a,b]=hand(356,430,196,'walk',1);o.put(`M${a} ${b}L${a-70} ${b-46}`,'#6a4426',.955,{lw:4,s:1})}},{fogA:.4});

add('firstbasket','DEU.26','The first of everything goes in a basket for God, along with the story of where they came from (26:1-10)','rose',[.30,.36],'dust',o=>{const R=rng(3);
  o.put(ridge(318,18,17).d,'#a86a6a',.1);ground(o,350,['#d8a08a','#7a5048','#241618'],.24,23);meet(o,320,362,.90,.30,{lit:1});crowdOn(o,x=>380,-6,190,8,70,.44,SK,5,i=>({veil:i%2?'#c8803a':0,beard:i%2===0}),['walk','carry']);
  // the basket, very close, and the hands holding it
  o.put('M58 330C64 400 92 440 120 452H280C308 440 336 400 342 330Z',{x:[58,342],c:['#6a4022','#c88a50','#e0a868','#a86a38','#5a3418']},.88,{s:1});for(let r=0;r<7;r++)for(let k=0;k<17;k++){const x=62+k*17.500+(r%2)*8,y=346+r*15;if(Math.abs(x-200)<142-r*9)o.tone(`M${x} ${y}q8 -7 16 0`,(r+k)%2?'#f4c88c':'#4a2a14',.55,4)}o.put('M50 332C52 320 348 320 350 332C348 344 52 344 50 332Z',{x:[50,350],c:['#8a5a30','#f0c080','#8a5a30']},.90,{s:1});
  for(let i=0;i<16;i++)leaf5(o,70+i*17,328-Math.sin(i/15*3.140)*24,30+R()*12,(R()-.5)*2.400,.905+i*.0003,['#4a8a34','#6aa040','#3a6a2c'][i%3]);
  const po=(x,y,r)=>{o.put(`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`,{x:[x-r,x+r],c:['#8a1c24','#e8483a','#a82428']},.915,{s:1});o.put(`M${x-r*.35} ${y-r*.9}l${r*.12} ${-r*.5} ${r*.2} ${r*.3} ${r*.2} ${-r*.35} ${r*.18} ${r*.55}Z`,'#c83a2a',.916,{s:1});o.tone(`M${x-r*.4} ${y-r*.3}q${r*.1} ${-r*.3} ${r*.4} ${-r*.35}`,'#ffd0c0',.7,r*.16)};po(116,300,25);po(286,296,27);po(164,282,22);cluster(o,220,262,66,.918,5);cluster(o,136,312,40,.92,8);for(const[x,y]of[[256,312],[272,322],[182,316],[196,322],[98,326]])o.put(`M${x-9} ${y+5}C${x-10} ${y-5} ${x-3} ${y-9} ${x} ${y-14}C${x+3} ${y-9} ${x+10} ${y-5} ${x+9} ${y+5}C${x+6} ${y+11} ${x-6} ${y+11} ${x-9} ${y+5}Z`,{x:[x-9,x+9],c:['#3a2440','#7a4a6a']},.925,{s:1});for(let i=0;i<14;i++)o.put(`M${300+(i%5)*8} ${314+Math.floor(i/5)*8}h.1`,['#8a9a3a','#5a6a24'][i%2],.926,{lw:9,s:1});
  o.at(0,0,1,0,()=>{for(let i=0;i<16;i++){const x=322+i*1.500,X=330+i*5;o.put(`M${x-10} 326Q${x} 280 ${X-8} ${226+i*2}`,'#d8a840',.91,{lw:2.200,s:1});o.put(`M${X-8} ${226+i*2}q3 -10 8 -18`,'#f0c860',.911,{lw:7,s:1})}});
  o.put('M-10 440V428L60 424 120 432 280 432 340 424 410 428V440Z','#2a1a1c',.95,{s:1})},{fogA:.4});

add('amen','DEU.27','Six tribes on one mountain, six on the other, shouting blessings and curses across the valley. All the people say Amen (27:11-26)','noon',[.50,.30],'birds',o=>{const R=rng(7);
  o.put(ridge(330,10,17).d,'#9ab0a8',.10);
  const A='M-10 440V214C20 186 50 176 84 190C124 210 150 262 178 330L206 392V440Z',Q='M410 440V204C380 176 346 172 314 188C276 210 252 262 226 330L198 392V440Z';o.put(A,{y:[180,440],c:['#8ab05a','#5a8040','#24361e']},.34);o.put(Q,{y:[176,440],c:['#c8a888','#8a6a58','#30221e']},.34);for(let i=0;i<60;i++){o.tone(`M${R()*170} ${220+R()*190}q5 -7 11 0`,'#d0e890',.35,2);const x=230+R()*170;o.tone(`M${x} ${220+R()*190}l${(R()-.5)*14} 10`,i%2?'#f0d8c0':'#3a2820',.4,2)}
  const lim=(x,f)=>f?(x>314?190:190+(314-x)*1.700):(x<84?190:190+(x-84)*1.700);for(const f of[0,1]){const L=[];for(let i=0;i<330;i++){const x=f?214+R()*196:-8+R()*196,t=lim(x,f)+6,y=t+R()*(424-t);if(y<424)L.push([x,y])}L.sort((a,b)=>a[1]-b[1]).forEach(([x,y],i)=>person(o,x,y,11+(y-190)*.075,.36+(y-190)/800,[...SK,'#8a3a3a','#3a5a7a'][i%7],{flip:f,raise:i%13===0}))}for(let i=0;i<6;i++){banner(o,20+i*24,216+i*(i>2?22:4),46,.52,TC2[i],{});banner(o,384-i*24,212+i*(i>2?22:4),46,.52,TC2[i+6],{flip:1})}
  // the valley: the ark, the Levites, and the plastered stones
  arkBox(o,202,398,38,.62,{glow:1});for(const x of[170,234])priest(o,x,402,50,.62,'lift',{flip:x>200});for(const[x,h]of[[60,104],[118,120],[282,120],[340,104]]){o.put(`M${x-24} 440L${x-20} ${440-h}C${x-10} ${432-h} ${x+12} ${431-h} ${x+20} ${441-h}L${x+25} 440Z`,{x:[x-24,x+24],c:['#ffffff','#d8d0c4','#9a9088']},.93,{s:1});glyphs(o,x-15,448-h,24,6.500,'#3a2a24',.85,x,4,1.250,1.700)}},{fogA:.3});

add('allofyou','DEU.29','Chiefs, children, foreigners, the man who chops the wood and the girl who draws the water. "All of you are standing today" (29:10-15)','over',[.50,.36],'dust',o=>{
  o.put(ridge(312,34,17,{rough:.6}).d,'#6a7078',.12);ground(o,372,['#8a8078','#4a4444','#16141a'],.26,23);camp(o,350,372,20,.18,.22,5,{lit:0,c:['#8a8078','#5a5450','#2a282c']});crowdOn(o,x=>398,-10,410,20,130,.42,['#4a4a52','#5a5450','#4a4448'],5,i=>({veil:i%3===0?'#7a6a5a':0,beard:i%3!==0,flip:i>9}),['stand']);
  // shoulder to shoulder, the whole length of the picture
  const y=432;fig(o,30,y,216,.90,'#7a5a3a','stand',{beard:1,hair:'#1a100c',bare:1,sash:'#5a3a24'});for(let i=0;i<7;i++)o.put(`M${-12+i*3} ${246+i*5}L${66+i*2} ${236+i*5}`,['#6a4a2c','#8a6440'][i%2],.905,{lw:7,s:1});
  fig(o,86,y,176,.91,'#2e7a8a','carry',{veil:'#f0e0c0',hair:'#1a100c',jar:1});fig(o,136,y,232,.92,'#6a2a5a','stand',{...OLD,cape:'#c89a4a',sash:'#ffe08a',staff:1});fig(o,184,y,112,.94,'#d8a048','hug',{hair:'#1a100c'});moses(o,222,y,238,.93,'spread',{wind:0});fig(o,276,y,214,.915,'#d8783a','stand',{flip:1,hood:'#f4e8d0',beard:1,skin:'#3e261a',sash:'#2a6a6a',cape:'#2a4a6a'});fig(o,320,y,206,.92,'#a83a4a','hold',{flip:1,veil:'#e8c070',hair:'#1a100c'});{const[a,b]=hand(320,y,206,'hold',1);babe(o,a+8,b+2,1.150,.925)}fig(o,360,y,120,.94,'#4a8a5a','stand',{flip:1,hair:'#1a100c'});fig(o,386,y,226,.91,'#4a5a7a','stand',{flip:1,beard:1,cape:'#8a2a24'})},{fogA:.5});

add('choose','DEU.30','Life and good down one road, death down the other. "Choose life, so that you and your descendants may live" (30:15-20)','mist',[.20,.40],'dust',o=>{const R=rng(5);
  // left: water, trees, a town with its lamps lit. right: smoke and ruins
  o.put('M-10 310C60 296 130 300 200 318V440H-10Z',{y:[300,440],c:['#a8c870','#5a8a40','#22381c']},.26);o.put('M200 318C260 300 340 304 410 290V440H200Z',{y:[294,440],c:['#5a4a4a','#2e2426','#100c0e']},.26);o.put('M196 -10H410V330C340 300 260 306 200 320C214 220 190 110 196 -10Z',{x:[196,410],c:['#3a343800','#2a2226','#1a1216']},.10,{s:1,a:.85});
  city(o,20,120,322,.28,6,{h:34,c:['#e0c8a0','#a88a68'],lit:.6,towers:2});water(o,'M-10 340C50 334 90 352 140 344C160 350 120 366 90 372C40 382 10 372 -10 380Z',[338,380],[.4,.5],['#e8fbff','#6ac0d0','#2a7088']);palm(o,28,366,84,8,.46,'#2e5a30',3);palm(o,70,350,60,-6,.42,'#2e5a30',5);tree(o,132,356,70,.44,'#4a3422',['#5a9a40','#8ac050','#3a7a34'],4);for(let i=0;i<9;i++)sheep(o,20+R()*130,384+R()*14,11,.52,1);
  for(const[x,w,h]of[[290,26,60],[330,34,90],[374,30,46],[258,18,34]]){o.put(`M${x} 330V${330-h}l${w*.3} 6 ${w*.2} -12 ${w*.2} 16 ${w*.3} 4V330Z`,'#1e1618',.28,{s:1});}for(const[x,h]of[[310,40],[362,54]])o.flame(x,326,10,h,.9);smoke(o,330,300,230,50,['#1a1416','#3a2826'],.34,4,.2);tree(o,368,398,110,.60,'#120c0e',['#120c0e'],6);for(let i=0;i<9;i++)o.put(`M${270+R()*120} ${372+R()*30}l${8+R()*8} ${(R()-.5)*6}`,'#d8ccc0',.62,{lw:2.800,s:1});
  // the fork
  o.put('M150 440C166 408 186 398 190 384C176 366 120 356 60 340L66 336C130 346 186 356 204 372C222 354 270 344 336 332L342 336C284 352 232 364 220 384C226 400 246 410 262 440Z',{y:[334,440],c:['#f4e4c0','#c8a880','#8a6a50']},.56,{s:1});
  fig(o,196,434,188,.95,'#7a4a3a','stand',{flip:1,beard:1,cape:'#4a5a6a',wind:.5,staff:1});fig(o,240,434,104,.955,'#d8a048','reach',{flip:1,hair:'#1a100c'})},{fogA:.25});

add('courage','DEU.31','"Be strong and courageous." Joshua looks across the river at the walls he has to take (31:7-8, 31:23)','moonlit',[.78,.30],'stars',o=>{const R=rng(6);
  o.put(ridge(306,22,17,{rough:.6}).d,'#2a3450',.12);city(o,226,330,318,.20,5,{h:42,c:['#5a5a78','#2e3048'],lit:.7,towers:4});for(const x of[214,222,338,346])palm(o,x,320,26,2,.21,'#1e2a3a',x);
  o.put('M-10 318H410V440H-10Z',{y:[318,440],c:['#3a4058','#1a1c2a']},.24);water(o,'M-10 340C80 330 180 352 280 342S380 336 410 342V368C330 360 260 378 170 368S40 362 -10 372Z',[336,376],[.3,.4],['#c8dcf8','#4a6a94','#1c2c4a']);
  o.put('M-10 440V392L50 380 116 366 176 372 210 392 250 404 300 440Z',{y:[366,440],c:['#3a3444','#0c0a12']},.86);for(let i=0;i<20;i++)o.tone(`M${R()*220} ${384+R()*46}l14 5`,'#7a80a0',.35,2);
  // from below: big against the sky
  fig(o,120,374,300,.94,'#33506e','stand',{beard:'#4a4440',hair:'#3a3430',cape:'#8a2a28',wind:1.600,sash:'#d8b070'});{const[a,b]=hand(120,374,300,'stand',0);o.put(`M${a} ${b-14}V${b+118}`,'#e8f0ff',.955,{lw:7,s:1});o.put(`M${a-15} ${b+2}H${a+15}`,'#c89a4a',.956,{lw:6,s:1});o.put(`M${a} ${b-16}h.1`,'#e8b850',.957,{lw:11,s:1})}for(let i=0;i<4;i++)puff(o,60,190,60+i*30,'#a8c4ff',.05)},{fogA:.4});

add('eagle','DEU.32','"As an eagle stirs up its nest and hovers over its young," so God guarded them (32:9-12)','storm',[.74,.22],'rain',o=>{const R=rng(5);
  bolt(o,60,40,96,210,2.600,4);bolt(o,88,130,40,232,1.600,8);for(let i=0;i<5;i++)puff(o,204,200,90+i*34,'#dfe8f4',.10);
  for(let k=0;k<4;k++)o.put(ridge(352+k*22,60-k*8,11+k*7,{rough:.64}).d,['#5a6a78','#46545f','#333f49','#222b33'][k],.10+k*.09);
  // the crag
  o.put('M-10 440V432L56 420 78 398 104 392 118 378H288L302 392 330 398 350 420 410 430V440Z',{y:[376,440],c:['#7a7470','#3a3634','#141314']},.70);for(let i=0;i<30;i++)o.tone(`M${60+R()*290} ${394+R()*36}l${(R()-.5)*16} ${8+R()*10}`,i%2?'#b8b0a8':'#0e0c0c',.4,1.800);
  const F=(x,y,L,w,a,z,c,e='#c8a87a',sh=1)=>o.at(x,y,1,a,()=>{o.put(`M${-w*.34} 0C${-w*.62} ${L*.35} ${-w*.56} ${L*.78} 0 ${L}C${w*.56} ${L*.78} ${w*.62} ${L*.35} ${w*.34} 0Z`,{x:[-w*.6,w*.6],c},z,{s:1});o.tone(`M0 2V${L*.94}`,e,.45,1.100);if(sh)for(let k=1;k<5;k++)o.tone(`M0 ${L*k*.18}l${w*.36} ${L*.07}M0 ${L*k*.18}l${-w*.36} ${L*.07}`,'#120a06',.35,.8);o.tone(`M${w*.10} ${L*.985}C${w*.5} ${L*.80} ${w*.56} ${L*.45} ${w*.34} ${L*.1}`,e,.55,1.200)});
  // her wings, spread and curved down round them like a tent
  for(const s of[-1,1]){const X=q=>204+s*q;for(let i=10;i>=0;i--){const u=i/10;F(X(54+u*104),232-Math.sin(u*2.700)*30+u*14,142+Math.sin(u*2.600)*30-u*18,25,-s*(.02+u*.50),.76-u*.03,['#1e130d','#4a3020','#2a1a12'],'#a8845c')}
    for(let i=11;i>=0;i--){const u=i/11;F(X(46+u*106),220-Math.sin(u*2.700)*32+u*8,78-u*8,20,-s*(.04+u*.56),.79-u*.02,['#33200f','#6a4629','#3e2816'],'#d8b486')}
    for(let r=0;r<3;r++)for(let i=12;i>=0;i--){const u=i/12;F(X(40+u*108),208-r*9-Math.sin(u*2.700)*34+u*2,34-r*5,14,-s*(.06+u*.62),.80+r*.006,[['#4a2f1a','#8a6038','#543620'],['#573820','#9a6e44','#604028'],['#6a4628','#ac8054','#704c2e']][r],'#e8c89c',0)}
    o.put(`M${X(26)} 200C${X(52)} 170 ${X(96)} 152 ${X(134)} 160C${X(158)} 166 ${X(170)} 186 ${X(172)} 212C${X(160)} 190 ${X(140)} 182 ${X(116)} 182C${X(82)} 182 ${X(52)} 196 ${X(34)} 222Z`,{y:[152,220],c:['#a87c50','#6a4628']},.825,{s:1});for(let i=0;i<16;i++){const u=i/16;o.tone(`M${X(40+u*120)} ${190-Math.sin(u*2.600)*26}q${s*5} 6 ${s*10} 2`,i%2?'#e8c89c':'#3a2412',.55,1.800)}}
  // body: dark scales of feather, then her legs
  for(let i=-3;i<4;i++)F(204+i*9,338,56-Math.abs(i)*4,17,-i*.09,.83,['#d8d0c4','#ffffff','#c8beb0'],'#8a8278');
  o.put('M160 204C142 246 148 316 176 350C194 366 214 366 232 350C260 316 266 246 248 204Z',{x:[146,262],c:['#2a1a10','#5a3c24','#2e1c12']},.84,{s:1});for(let r=11;r>=0;r--)for(let k=0;k<7;k++){const y=206+r*12,w=(1-Math.pow((r-5)/9,2))*50,x=204+(k-3+(r%2)*.5)*w/3.300;if(Math.abs(x-204)<w)F(x,y,22,13,(204-x)*.006,.845+(11-r)*.001,[['#2e1c10','#6a4629','#38230f'],['#38240f','#7a5232','#402a18']][(r+k)%2],'#c89c68',0)}
  for(const s of[-1,1]){F(204+s*24,330,44,30,-s*.10,.862,['#33200f','#6a4629','#3a2614'],'#c89c68');const x=204+s*26;o.put(`M${x} 366V384`,'#e8b030',.866,{lw:11,s:1});for(const k of[-1,0,1]){o.put(`M${x} 384Q${x+k*11} 384 ${x+k*15} 394`,'#f0bc3c',.868,{lw:6.500,s:1});o.put(`M${x+k*15} 393q${k*4} 3 ${k*3} 11`,'#1a120c',.869,{lw:3.600,s:1})}for(let i=0;i<4;i++)o.tone(`M${x-5} ${368+i*4.500}h10`,'#8a5a10',.7,1.200)}
  // the head: white, fierce, turned toward the storm
  o.put('M158 222L166 196C164 170 172 142 196 132C222 124 244 138 250 160C254 176 250 192 246 204L252 226 240 216 234 236 224 220 214 242 204 222 192 240 184 220 172 236 170 216Z',{x:[158,254],c:['#c8ccd4','#ffffff','#e4e6ea']},.88,{s:1});for(let i=0;i<34;i++){const x=170+R()*72,y=150+R()*66;o.tone(`M${x} ${y}q${(R()-.5)*5} 8 ${(R()-.5)*7} 15`,i%3?'#98a0b0':'#ffffff',.55,1.400)}
  o.put('M238 150C258 146 276 154 282 170C284 182 280 192 273 199C272 188 266 182 254 180L236 180C230 170 230 158 238 150Z',{y:[148,198],c:['#ffdc58','#f0a820','#a86a10']},.885,{s:1});o.tone('M236 172C250 170 262 172 272 180','#7a4a0a',.9,2);o.put('M252 160q5 -3 8 0','#5a3408',.887,{lw:2.600,s:1});o.tone('M246 154C260 152 272 160 277 172','#fff4c0',.7,2.200);
  o.put('M222 160m-8.500 0a8.500 8 0 1 0 17 0a8.500 8 0 1 0 -17 0','#ffd040',.888,{s:1});o.put('M224 160h.1','#0c0806',.889,{lw:9,s:1});o.put('M226 157h.1','#ffffff',.89,{lw:2.600,s:1});o.put('M206 150L240 154 236 160C226 154 216 153 206 154Z','#a8aebc',.891,{s:1});o.tone('M206 152L240 156','#3a4250',.9,2.400);
  // three chicks, safe against her
  const chick=(x,y,s,f,z)=>o.at(x,y,s,0,()=>{const q=d=>flipd(d,f);o.put(q('M-19,16C-26,-4 -14,-20 2,-20C18,-20 24,-2 18,16Z'),{y:[-20,16],c:['#e4e2e0','#a8a4a4']},z,{s:1});for(let i=0;i<14;i++)o.tone(q(`M${-15+(i%7)*5},${-10+Math.floor(i/7)*11}q2,5 0,8`),i%2?'#ffffff':'#7a7678',.6,1.300);o.put(q('M-9,-22C-10,-38 8,-44 17,-34C22,-26 18,-14 6,-13C-3,-13 -8,-16 -9,-22Z'),{y:[-42,-13],c:['#fbfaf8','#c4c0c0']},z+.001,{s:1});o.put(q('M15,-32C24,-32 29,-27 27,-20C22,-23 18,-23 14,-23Z'),'#4a4240',z+.002,{s:1});o.put(q('M10,-29h.1'),'#120c0a',z+.003,{lw:5,s:1});o.put(q('M11,-30.5h.1'),'#ffffff',z+.004,{lw:1.600,s:1})});chick(134,378,1.150,0,.90);chick(98,386,.95,0,.905);chick(276,378,1.120,1,.90);
  // the nest, every stick of it
  for(let i=0;i<190;i++){const u=R(),x=66+R()*278,y=386+Math.abs(x-204)*-.06+u*36,l=26+R()*54,a=(R()-.5)*.62;o.put(`M${x-l/2} ${y-a*l/2}q${l/2} ${(R()-.5)*9} ${l} ${a*l}`,['#8a6a48','#5a4028','#a88660','#3a281a','#6e5236'][i%5],.92+u*.03,{lw:2+R()*3.400,s:1})}for(let i=0;i<16;i++)F(110+R()*190,392+R()*12,20,7,(R()-.5)*2.600,.953,['#e8e4dc','#ffffff','#c8c0b4'],'#8a8278',0);rocks(o,'M-10 440V437H410V440Z')},{rays:.04,fogA:.35,cloud:1,lc:[.90,.95,1]});

add('beneath','DEU.33','"The eternal God is your dwelling place, and underneath are the everlasting arms" (33:26-29)','moonlit',[.50,.86],'stars',o=>{const R=rng(9);
  milky(o);
  // light only: two great arcs under the whole camp
  o.at(0,-44,1,0,()=>{
  for(let k=0;k<60;k++){const u=k/60,v=Math.sin(u*3.140);o.put(`M-20 ${214+u*70}C${40+u*26} ${404+u*30} ${140+u*10} ${430+u*10} 200 ${430+u*8}C${260-u*10} ${430+u*10} ${360-u*26} ${404+u*30} 420 ${214+u*70}`,['#fff6dc','#ffe0a0','#ffc878'][k%3],.2,{lw:3.500,only:1,a:.05+.20*v})}for(let i=0;i<34;i++){const u=i/33,x=-10+u*420,y=262+Math.pow(Math.sin(u*3.140),.62)*172;puff(o,x,y,60,'#ffe0a0',.17);puff(o,x,y,24,'#fff6dc',.22)}
  // the land, resting in them
  o.put('M34 344C70 326 130 318 200 318S330 326 366 344C346 376 290 402 200 406C110 402 54 376 34 344Z',{y:[318,406],c:['#5a6048','#3a3634','#1a141a']},.50,{s:1});o.tone('M34 344C54 376 110 402 200 406C290 402 346 376 366 344','#ffd890',.9,4);for(let i=0;i<54;i++){const a=R()*6.283,q=Math.sqrt(R()),x=200+Math.cos(a)*q*142,y=342+Math.sin(a)*q*17;tent(o,x,y,.13+(y-320)*.003,.52+(y-320)/600,{lit:i%2?'#ffc870':0,c:['#a8806a','#6a4c48','#2a2028']})}
  for(let i=0;i<12;i++){const x=62+i*25,y=342+Math.sin(i/11*3.140)*14;banner(o,x,y+6,40,.62,TC2[i],{flip:i>5})}meet(o,200,350,.26,.60,{lit:2});for(let i=0;i<4;i++)puff(o,200,334,12+i*12,'#fff0c0',.22);
  moses(o,200,316,70,.48,'raise',{wind:.6});for(let i=0;i<5;i++)puff(o,200,286,16+i*12,'#ffe8b0',.08)})},{fogA:.1,rays:0});

add('nebo','DEU.34','God shows Moses the whole land from the top of Mount Nebo. He sees it all, and he does not cross over (34:1-5)','sunset',[.70,.46],'dust',o=>{const R=rng(7);
  // everything, out to the sea
  o.put('M-10 280H410V300H-10Z','#ffd0a0',.10,{s:1});for(let k=0;k<5;k++)o.put(ridge(300+k*14,16,21+k*9,{rough:.55}).d,['#c88a78','#b07468','#94605a','#7a5048','#64443e'][k],.11+k*.045);
  water(o,'M170 346C220 338 300 340 360 346C392 352 400 366 372 372C310 380 220 380 176 372C150 364 150 350 170 346Z',[340,380],[.34,.38],['#fff0d0','#e8a878','#7a6474']);water(o,'M286 300C296 312 270 318 282 328S262 340 272 346H284C276 338 296 332 292 324S306 312 296 300Z',[300,346],[.26,.32],['#fff0d0','#e8b088','#a88078']);
  for(let i=0;i<22;i++)palm(o,96+R()*70,360+R()*8,16+R()*8,2,.40,'#3a4a30',i);city(o,104,150,356,.39,4,{h:16,c:['#e0b898','#a87c68'],lit:.4,towers:2});for(let i=0;i<40;i++){const x=R()*400,y=318+R()*50;o.tone(`M${x} ${y}q5 -4 10 0`,'#f0c8a0',.35,1.400)}camp(o,384,396,26,.42,.46,8,{x0:230,s0:.07,s1:.12,lit:'#ffd080'});
  o.put('M-10 440V356L34 340 84 334 122 346 150 372 168 402 206 440Z',{y:[334,440],c:['#8a5a4a','#3a2222','#150c0e']},.80);for(let i=0;i<30;i++)o.tone(`M${R()*150} ${356+R()*76}l${10+R()*10} 6`,i%2?'#e8a880':'#120808',.4,2);
  moses(o,86,342,208,.95,'stand',{wind:.9});line(o,[126,344],[116,176],'#8a5a30',5,.955)},{fogA:.5});

add('buried','DEU.34','He was 120, and his eye was not dim. God buried him, and to this day nobody knows where (34:5-8)','moonlit',[.58,.34],'stars',o=>{const R=rng(4);
  o.put(ridge(330,18,17,{rough:.55}).d,'#2a3450',.12);camp(o,352,384,110,.2,.32,7,{lit:'#ffb860',s0:.06,s1:.17,c:['#6a6070','#3e3848','#1a1820']});
  o.put('M-10 440V396L60 380 130 360 200 344 262 346 316 362 356 390 410 408V440Z',{y:[344,440],c:['#7a7a94','#363446','#0a0a10']},.80);for(let i=0;i<50;i++)o.tone(`M${R()*400} ${366+R()*70}l${12+R()*12} 6`,i%2?'#b8c0e0':'#08080e',.35,2);for(let i=0;i<8;i++)puff(o,232,250,24+i*22,'#e8eeff',.10);pool(o,232,356,90,20,'#e8eeff',.7);
  // footprints that come up the hill and stop
  for(let i=0;i<13;i++){const u=i/12,x=20+u*186,y=430-u*72;o.put(`M${x} ${y+(i%2?-5:3)}q5 -4 11 -1q2 4 -3 5q-6 1 -8 -4Z`,'#14141e',.82,{s:1,a:.85});}
  // his staff, standing by itself, and his sandals
  line(o,[236,360],[226,128],'#9a6c40',9,.93);o.tone('M228 134L238 354','#ffe8c4',.5,2.200);for(let i=0;i<9;i++)o.put(`M${218+i*4.500} 362l3 ${-7-R()*6} 6 1 2 8Z`,['#8a8aa0','#565468'][i%2],.94,{s:1});
  for(const[x,r]of[[262,-.10],[290,.08]])o.at(x,364,1.350,r,()=>{o.put('M-14 0C-16 -8 10 -8 16 -3C18 2 -12 6 -14 0Z','#8a5a36',.95,{s:1});o.put('M-6 -3C-2 -12 6 -11 8 -4M-13 -2C-12 -10 -8 -10 -6 -4','#c08a54',.951,{lw:2.600,s:1})});rocks(o,'M-10 440V436H410V440Z')},{fogA:.35});

// ---- what moves on top of a picture: hopping frogs, flies, locusts, light off a face. f is drawn in scene coordinates.
const ALIVE=(()=>{
const sprite=(w,h,fn)=>{let c=null;return()=>{if(!c){c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'))}return c}};
const frogArt=(g,leap)=>{g.translate(90,88);g.scale(100,100);g.lineCap=g.lineJoin='round';if(leap)g.rotate(-.42);const b=g.createLinearGradient(0,-.66,0,.04);b.addColorStop(0,'#b8d868');b.addColorStop(.55,'#5f9038');b.addColorStop(1,'#284620');
  const P=(d,o)=>{const p=new Path2D(d);if(o.f){g.fillStyle=o.f;g.fill(p)}if(o.s){g.strokeStyle=o.s;g.lineWidth=o.w;g.stroke(p)}};
  if(leap){P('M-.36 -.14C-.60 -.02 -.58 .12 -.82 .22',{s:'#1c3216',w:.18});P('M-.36 -.14C-.60 -.02 -.58 .12 -.82 .22',{s:'#4a7a34',w:.13});P('M.30 -.16C.42 -.04 .52 -.02 .64 .04',{s:'#3e6a2e',w:.10})}
  P('M-.5 0C-.55 -.35 -.2 -.62 .15 -.6C.42 -.62 .62 -.42 .55 -.22C.4 -.08 .1 0 -.5 0Z',{f:b,s:'#1c3216',w:.03});P('M.52 -.26C.36 -.20 .24 -.20 .10 -.24',{s:'#28461f',w:.03});for(const[x,y,r]of[[-.16,-.44,.06],[.02,-.36,.045],[-.30,-.28,.05]])P(`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`,{f:'#3c6428'});
  if(!leap){P('M-.46 0C-.68 -.30 -.30 -.48 -.10 -.16L-.02 0Z',{f:'#4a7a34',s:'#1c3216',w:.03});P('M.28 -.16L.34 -.01H.50M-.40 -.01H-.12',{s:'#3e6a2e',w:.08})}
  P('M.28 -.60h.01',{s:'#1c3216',w:.27});P('M.28 -.60h.01',{s:'#a8cc5a',w:.22});P('M.31 -.61h.01',{s:'#f0d85a',w:.14});P('M.33 -.61h.01',{s:'#120c08',w:.08});P('M-.30 -.46C-.12 -.60 .02 -.61 .14 -.60',{s:'rgba(222,244,250,.75)',w:.03})};
const sit=sprite(180,110,g=>frogArt(g,0)),jump=sprite(180,140,g=>frogArt(g,1));
let frogs=null;const mk=()=>{const R=rng(21),F=[],add=(x,y,s,h=1)=>F.push({x,y,s,d:(R()<.5?-1:1)*(16+R()*30)*h,P:1.700+R()*3.600,o:R()*9,h:(20+R()*30)*h});for(let i=0;i<30;i++)add(R()*400,402+R()*32,20+R()*18);for(let i=0;i<12;i++)add(40+R()*240,374+R()*14,17+R()*11,.8);add(214,352,28,.5);add(250,358,32,.7);add(30,332,22,.12);add(292,330,24,.12);add(72,370,30,.7);add(146,232,20,.10);return F.sort((a,b)=>a.y-b.y)};
const fade=(f,y0=398,y1=430)=>{const g=f.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'#000');f.globalCompositeOperation='destination-out';f.fillStyle=g;f.fillRect(0,y0,400,440-y0);f.globalCompositeOperation='source-over'};
let flies=null,bugs=null,big=null;
const hopper=(f,x,y,s,m,a,flap,air)=>{f.save();f.translate(x,y);f.rotate(a);f.scale(s*m,s);f.lineCap='round';const P=(d,c,w)=>{const p=new Path2D(d);if(w){f.strokeStyle=c;f.lineWidth=w;f.stroke(p)}else{f.fillStyle=c;f.fill(p)}};
  P(air?'M.2 .04L.10 .16M.34 .02L.26 .16':'M.2 .04L.24 .22M.34 .02L.42 .20','#4a2c12',.04);
  if(air){f.save();f.translate(.16,-.14);f.rotate(1.250-flap*1.150);P('M0 0C-.20 -.10 -.60 -.14 -.92 -.02C-.62 .10 -.20 .10 0 0Z','rgba(240,206,140,.55)');f.restore()}
  P('M-.5 -.05C-.3 -.18 .25 -.22 .42 -.18C.52 -.22 .60 -.12 .54 0C.46 .08 .3 .07 .2 .05C-.1 .07 -.35 .04 -.5 -.05Z','#c08a38');P('M-.46 -.04C-.3 .03 .1 .06 .3 .05C.44 .06 .52 .02 .54 -.04','#6a3e18',.04);
  P('M.22 -.17C-.1 -.32 -.5 -.22 -.74 -.02C-.4 0 0 -.02 .22 -.06Z',air?'rgba(170,122,54,.8)':'#8a6228');for(let i=0;i<4;i++)P(`M${.1-i*.16} ${-.18+i*.02}L${-.1-i*.16} -.05`,'rgba(60,34,12,.6)',.02);
  if(air){f.save();f.translate(.16,-.14);f.rotate(1.500-flap*1.350);P('M0 0C-.20 -.12 -.62 -.16 -.98 -.02C-.64 .12 -.20 .12 0 0Z','rgba(252,226,168,.55)');f.restore()}
  P(air?'M.02 0L-.34 -.10L-.72 .10':'M.02 0L-.22 -.40L-.48 .20','#7a4c1c',.065);P('M.50 -.14L.72 -.34','#4a2c12',.024);P('M.47 -.11h.01','#160a06',.10);P('M.14 -.20C.30 -.24 .40 -.22 .46 -.19','rgba(255,220,150,.8)',.025);f.restore()};
return{
frogs(f,t){frogs??=mk();flies??=(()=>{const R=rng(5);return Array.from({length:620},()=>[R(),R()-.5,R()-.5,R()*6.283,.9+R()*1.300])})();
  f.fillStyle='#05070a';f.beginPath();for(const[u0,p,q,o,s]of flies){const u=(u0+t*.045)%1,a=u*8+t*.7,x=326-u*232+Math.sin(a)*30*u+p*(16+u*92)+Math.sin(t*8+o)*3.500,y=216-u*62+Math.cos(a)*22*u+q*(22+u*76)+Math.cos(t*9.500+o*2)*3.500;f.rect(x,y,s*1.800,s)}f.fill();
  const S=sit(),J=jump();for(const g of frogs){const c=(t+g.o)/g.P,k=Math.floor(c),u=(c-k)*g.P/.52,A=k%2?g.x+g.d:g.x,B=k%2?g.x:g.x+g.d,m=B>A?1:-1,on=u<1,x=on?A+(B-A)*u:B,y=on?g.y-4*g.h*u*(1-u):g.y,q=g.s/100*1.250;f.save();f.translate(x,y);f.scale(m,1);if(on){f.rotate((u-.5)*.7);f.drawImage(J,-90*q,-88*q,180*q,140*q)}else{const b=1+.035*Math.sin(t*7+g.o*5),l=u<1.350?1-.22*Math.sin((u-1)/.35*3.140):1;f.scale(1+(1-l)*.5,b*l);f.drawImage(S,-90*q,-88*q,180*q,110*q)}f.restore()}fade(f)},
locusts(f,t){bugs??=(()=>{const R=rng(9);return[[520,2.600,.045,'#1c0f08'],[330,4.200,.07,'#4a2a10'],[150,7.500,.115,'#a86c28']].map(([n,s,v,c])=>({s,v,c,l:Array.from({length:n},()=>[R(),R(),R()*6.283,.7+R()*.6])}))})();f.lineCap='round';
  for(const{s,v,c,l}of bugs){f.strokeStyle=c;f.lineWidth=s*.34;f.beginPath();for(const[a,b,o,z]of l){const p=(a+t*v*z)%1,x=446-p*492,y=92+b*(250-p*50)+Math.sin(p*11+o)*11+Math.sin(t*5+o)*2,q=s*z,w=Math.sin(t*26+o*3);f.moveTo(x-q,y-q*.12);f.lineTo(x+q*.9,y+q*.14);f.moveTo(x-q*.1,y);f.lineTo(x+q*.75,y-q*(.35+.75*Math.abs(w)))}f.stroke()}
  big??=[[.05,150,54,.10],[.38,210,72,.085],[.62,268,46,.12],[.84,120,40,.13],[.22,300,60,.10]];for(const[a,y,s,v]of big){const p=(a+t*v)%1.250;hopper(f,470-p*560,y+Math.sin(t*2.300+a*20)*12,s,-1,.10*Math.sin(t*3+a*9),Math.abs(Math.sin(t*30+a*9)),1)}
  for(const[x,y,s,m,a,o]of[[296,330,86,-1,.5,0],[366,300,74,-1,-.9,2],[254,392,64,1,-.5,4],[346,402,92,-1,.12,1],[92,412,46,1,-.2,3]]){const j=Math.max(0,Math.sin(t*.9+o*1.700)-.93)*14;hopper(f,x,y+Math.sin(t*2+o)*1.200-j*8,s,m,a+Math.sin(t*2.600+o)*.05,0,0)}fade(f)},
shine(f,t){const X=203,Y=207;f.save();f.globalCompositeOperation='lighter';for(let i=0;i<30;i++){const a=i/30*6.283+Math.sin(t*.10+i)*.05+t*.012,L=(i%3===0?250:i%3===1?170:120)*(.88+.12*Math.sin(t*1.100+i*2.300)),w=(i%3===0?.050:.032),al=(i%3===0?.34:.24)*(.78+.22*Math.sin(t*1.700+i*1.300)),g=f.createRadialGradient(X,Y,10,X,Y,L);g.addColorStop(0,`rgba(255,238,190,${al})`);g.addColorStop(.45,`rgba(255,222,150,${al*.45})`);g.addColorStop(1,'rgba(255,210,130,0)');f.fillStyle=g;f.beginPath();f.moveTo(X+Math.cos(a)*9,Y+Math.sin(a)*9);f.lineTo(X+Math.cos(a-w)*L,Y+Math.sin(a-w)*L);f.lineTo(X+Math.cos(a+w)*L,Y+Math.sin(a+w)*L);f.fill()}
  const g=f.createRadialGradient(X,Y,2,X,Y,64);g.addColorStop(0,`rgba(255,244,210,${.62+.08*Math.sin(t*1.300)})`);g.addColorStop(.3,'rgba(255,226,160,.30)');g.addColorStop(1,'rgba(255,214,140,0)');f.fillStyle=g;f.fillRect(X-64,Y-64,128,128);f.restore();fade(f,404,430)}}})();

// ---- more that moves: quail on the wing, snakes, water bursting from a rock, a sinkhole still falling in
Object.assign(ALIVE,(()=>{
const fade=(f,y0=404,y1=430)=>{const g=f.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'#000');f.globalCompositeOperation='destination-out';f.fillStyle=g;f.fillRect(0,y0,400,440-y0);f.globalCompositeOperation='source-over'};
const pen=f=>(d,c,w)=>{const p=new Path2D(d);if(w){f.strokeStyle=c;f.lineWidth=w;f.stroke(p)}else{f.fillStyle=c;f.fill(p)}};
let birds=null,flock=null;
const mkBirds=()=>Array.from({length:10},(_,k)=>{const c=document.createElement('canvas');c.width=c.height=150;const g=c.getContext('2d');g.translate(75,82);g.lineCap=g.lineJoin='round';const P=pen(g),q=Math.cos(k/10*6.283),u=q>0?q:q*.62,wing=(x,y,a,b,e)=>{P(`M${x+12} ${y}C${x+10} ${y-20*u} ${x-2} ${y-42*u} ${x-22} ${y-54*u}C${x-30} ${y-40*u} ${x-32} ${y-14*u+4} ${x-14} ${y+5}Z`,a);for(let i=0;i<5;i++)P(`M${x+4-i*4} ${y-3*u}Q${x-2-i*5} ${y-24*u} ${x-10-i*5} ${y-(46-i*5)*u}`,b,1.600);P(`M${x+12} ${y}C${x+10} ${y-20*u} ${x-2} ${y-42*u} ${x-22} ${y-54*u}`,e,2)};
  wing(8,-8,'#4e3626','#2e1e14','#7a5a40');P('M-34 4C-22 -14 10 -18 26 -10C34 -18 46 -14 46 -4L53 -1L46 2C40 18 4 22 -16 14L-38 14C-36 10 -36 8 -34 4Z','#a47c54');P('M-26 10C-6 20 26 18 42 4C36 20 4 24 -16 14Z','#e6cda4');for(let i=0;i<7;i++)P(`M${-20+i*7} ${-3+(i%2)*4}l5 3`,'#5e4028',2);P('M27 -10C34 -9 40 -8 45 -8','#3a2618',2.600);P('M28 -13C34 -14 40 -13 44 -11','#f0dcb4',1.600);P('M39 -7h.1','#120a06',4);P('M46 -4L53 -1L46 1Z','#3a2c22');wing(2,-6,'#8a6444','#4e3422','#d8b48c');return c});
const bird=(f,x,y,s,ph,a,m=1)=>{const c=birds[((Math.floor(ph*10)%10)+10)%10];f.save();f.translate(x,y);f.rotate(a);f.scale(m,1);f.drawImage(c,-s*.75,-s*.82,s*1.500,s*1.500);f.restore()};
const snake=(f,pts,w,c,t)=>{const n=pts.length,W=i=>{const u=i/(n-1);return w*Math.min(1,.18+u*2.400)*(u>.90?.80:1)};f.lineCap='round';for(const[k,col,dy]of[[1.280,'rgba(20,6,4,.55)',w*.34],[1.160,'#1e0a06',0],[1,c[0],0]]){f.strokeStyle=col;for(let i=1;i<n;i++){f.lineWidth=W(i)*k;f.beginPath();f.moveTo(pts[i-1][0],pts[i-1][1]+dy);f.lineTo(pts[i][0],pts[i][1]+dy);f.stroke()}}
  for(let i=3;i<n-3;i+=3){const[x,y]=pts[i],[X,Y]=pts[i+1],a=Math.atan2(Y-y,X-x);f.save();f.translate(x,y);f.rotate(a);f.fillStyle=c[1];f.beginPath();f.ellipse(0,0,W(i)*.42,W(i)*.34,0,0,7);f.fill();f.restore()}f.strokeStyle='rgba(255,214,150,.55)';f.lineWidth=w*.14;f.beginPath();for(let i=2;i<n-1;i++){const[x,y]=pts[i],[X,Y]=pts[i-1],L=Math.hypot(x-X,y-Y)||1,o=-W(i)*.28;f[i===2?'moveTo':'lineTo'](x+(y-Y)/L*-o*(x>X?1:-1)*0,y+o)}f.stroke()};
const head=(f,x,y,a,s,m,open,t,c)=>{f.save();f.translate(x,y);f.scale(m,1);f.rotate(a);f.scale(s,s);f.lineCap=f.lineJoin='round';const P=pen(f),j=open*.55;if(open>.25){P('M.1 .06C.5 .05 .9 .1 1.25 .2C.9 .3 .4 .34 .05 .22Z','#7a1410')}f.save();f.rotate(j*.9);P('M-.25 .08C.2 .1 .8 .12 1.18 .1C.9 .34 .2 .4 -.25 .28Z',c[0]);P('M-.1 .3C.4 .36 .8 .3 1.1 .14','#1e0a06',.05);f.restore();f.save();f.rotate(-j*.55);P('M-.45 .2C-.55 -.2 -.2 -.52 .25 -.46C.7 -.42 1.12 -.2 1.32 .04C1.3 .14 1.1 .14 .9 .12L-.2 .14Z',c[0]);P('M-.45 .2C-.55 -.2 -.2 -.52 .25 -.46C.7 -.42 1.12 -.2 1.32 .04','#1e0a06',.06);P('M-.3 -.24C0 -.42 .4 -.4 .8 -.24','rgba(255,220,160,.6)',.07);P('M-.25 .0L.1 -.12 .0 .08Z',c[1]);P('M.55 -.2h.001','#ffd23a',.24);P('M.57 -.27V-.12','#120402',.07);P('M.36 -.34L.76 -.26','#1e0a06',.09);if(open>.25)for(const k of[1.02,.86])P(`M${k} .08l-.03 .26`,'#fff6e8',.05);f.restore();
  const fl=Math.sin(t*9+x)>.1?1:.15;if(open<.25||fl>.5){const L=.55*fl;P(`M1.25 .1L${1.25+L} ${.12+Math.sin(t*22)*.06}l.2 -.12M${1.25+L} ${.12+Math.sin(t*22)*.06}l.2 .1`,'#e01818',.05)}f.restore()};
const FC=[['#d8481e','#5a120a'],['#c8641e','#4a1a08'],['#e0702a','#6a1c0c'],['#b83018','#3e0c08']];
let drops=null,falls=null;
return{
quail(f,t){birds??=mkBirds();flock??=(()=>{const R=rng(12),L=[];for(const[n,s0,s1,v,y0,y1]of[[70,9,14,.030,64,250],[44,18,26,.050,90,300],[20,32,46,.075,120,330],[9,54,72,.11,150,372]])for(let i=0;i<n;i++)L.push([R(),n===9?(i%2?64+R()*50:318+R()*50):y0+R()*(y1-y0),s0+R()*(s1-s0),v*(.85+R()*.4),R()*7,3.400+R()*1.600]);return L})();
  for(const[a,y,s,v,o,fl]of flock){const p=(a+t*v)%1,x=-70+p*545,gl=Math.sin(t*.9+o*3)>.72,Y=y+Math.sin(p*9+o)*12+Math.sin(t*2+o)*3+p*p*34;bird(f,x,Y,s,gl?.12:t*fl+o,.06+Math.cos(p*9+o)*.10)}
  // a few coming down by their feet
  for(let i=0;i<6;i++){const P=4.500+i*.7,u=((t+i*1.300)%P)/P,x=30+i*66+u*36,y=300+u*u*104;if(u<.94)bird(f,x,y,30+i%3*5,t*6+i,.3)}fade(f)},
snakes(f,t){
  // crossing in front
  for(const[i,[y,w,v,d,L]]of[[392,7,15,1,120],[418,10,21,-1,170],[402,6,12,-1,100],[428,9,17,1,150]].entries()){const X=((d>0?t*v+i*170:-t*v-i*150)%620+620)%620-110,pts=[];for(let k=0;k<=34;k++){const u=k/34,x=X-d*(1-u)*L;pts.push([x,y+Math.sin(x*.085*d-t*3.200*1+i)*w*1.050*(1-u*.35)])}const h=pts.at(-1),g=pts.at(-3);snake(f,pts,w,FC[i],t);head(f,h[0],h[1]-w*.2,-.12,w*1.050,d,0,t,FC[i])}
  // coiled, swaying, striking
  for(const[i,[x,y,s,m,o]]of[[150,414,1.250,-1,0],[262,410,1.150,1,1.900],[24,426,1.100,1,3.300],[372,424,1.350,-1,4.700]].entries()){const c=(t*.42+o)%2.600,st=c>2.200?Math.sin((c-2.200)/.4*3.140):0,rear=c>1.700&&c<2.200?(c-1.700)/.5:0,sw=Math.sin(t*1.900+o)*7,C=FC[(i+1)%4],w=10*s;
    const co=[];for(let k=0;k<=30;k++){const u=k/30,a=u*11+o,r=(26-u*10)*s;co.push([x+Math.cos(a)*r,y-4*s-u*13*s+Math.sin(a)*r*.34])}snake(f,co,w,C,t);
    const b=co.at(-1),hx=x+m*(st*52-rear*12)*s+sw*(1-st),hy=y-(66-st*30+rear*8)*s,nk=[];for(let k=0;k<=16;k++){const u=k/16,q=1-u;nk.push([q*q*q*b[0]+3*q*q*u*(x-m*26*s)+3*q*u*u*(x-m*(20-st*40)*s+sw)+u*u*u*hx,q*q*q*b[1]+3*q*q*u*(y-34*s)+3*q*u*u*(hy-6*s)+u*u*u*hy])}snake(f,nk,w,C,t);head(f,hx,hy,st*.25-rear*.25,w*1.300,m,Math.max(st,rear*.7),t+i,C)}fade(f)},
gush(f,t){const X=126,Y=264;drops??=(()=>{const R=rng(8);return Array.from({length:420},(_,i)=>{const big=R();return{p:R(),P:.75+R()*.9,vx:30+R()*200,vy:-150+R()*170,r:.7+big*big*3.200,y:R()*46-14}})})();
  f.save();f.lineCap='round';
  // the rush itself: streaks sliding down inside the fall
  const S=[];for(let i=0;i<26;i++){const u=i/25,x0=X+2,y0=Y-10+u*58,x1=122+u*128+Math.sin(t*2.600+i*1.700)*5,y1=408+Math.sin(i*2.300)*5;S.push([x0,y0,x0+34+u*44+Math.sin(t*3+i)*4,y0+6+u*14,x1,y1])}
  for(const[k,col,w,d,v]of[[0,'rgba(168,220,236,.55)',7,[46,18],210],[1,'rgba(240,252,255,.85)',2.600,[22,30],300],[2,'rgba(255,255,255,.95)',1.300,[9,26],380]]){f.strokeStyle=col;f.lineWidth=w;f.setLineDash(d);for(const[i,[a,b,c,e,g,h]]of S.entries()){if((i+k)%(k+1))continue;f.lineDashOffset=-t*v-i*17;f.beginPath();f.moveTo(a,b);f.quadraticCurveTo(c,e,g,h);f.stroke()}}f.setLineDash([]);
  // spray, thrown out and falling
  for(const d of drops){const u=((t/d.P+d.p)%1)*d.P,x=X+6+d.vx*u,y=Y+d.y+d.vy*u+300*u*u;if(y>416||x>392)continue;const vy=d.vy+600*u,l=.020;f.strokeStyle=`rgba(240,251,255,${.92-u*.35})`;f.lineWidth=d.r;f.beginPath();f.moveTo(x,y);f.lineTo(x-d.vx*l,y-vy*l);f.stroke()}
  // foam and rings where it lands
  for(let i=0;i<44;i++){const u=((t*(.8+i%5*.12)+i*.37)%1),x=118+((i*47)%150)+Math.sin(i)*8,r=2+u*11;f.fillStyle=`rgba(244,252,255,${.55*(1-u)})`;f.beginPath();f.ellipse(x,408-u*8+(i%4)*2,r,r*.55,0,0,7);f.fill()}for(let i=0;i<9;i++){const u=((t*.34+i/9)%1);f.strokeStyle=`rgba(232,248,255,${.6*(1-u)})`;f.lineWidth=1.600;f.beginPath();f.ellipse(196,414,40+u*150,4+u*15,0,0,7);f.stroke()}
  for(let i=0;i<12;i++){const u=((t*.22+i/12)%1),g=f.createRadialGradient(150+i*9+u*36,390-u*90,0,150+i*9+u*36,390-u*90,16+u*34);g.addColorStop(0,`rgba(226,244,250,${.20*Math.sin(u*3.140)})`);g.addColorStop(1,'rgba(226,244,250,0)');f.fillStyle=g;f.fillRect(90,240,300,180)}f.restore();fade(f,410,430)},
sink(f,t){falls??=(()=>{const R=rng(14);return Array.from({length:46},()=>{const a=R()*6.283;return{a,p:R(),P:1.600+R()*1.800,s:3+R()*R()*13,r:(R()-.5)*9,k:Math.floor(R()*3)}})})();
  for(const d of falls){const u=(t/d.P+d.p)%1,e=u*u,q=1-u*.62,x=206+Math.cos(d.a)*172*q,y=322+Math.sin(d.a)*62*q+e*78,s=d.s*(1-u*.55);if(y>424)continue;f.save();f.translate(x,y);f.rotate(d.r*u);f.globalAlpha=Math.min(1,(1-u)*4);f.fillStyle=['#7a4432','#4a2820','#a0634a'][d.k];f.beginPath();f.moveTo(-s,s*.5);f.lineTo(-s*.5,-s*.7);f.lineTo(s*.5,-s*.6);f.lineTo(s,s*.2);f.lineTo(s*.2,s*.8);f.closePath();f.fill();f.fillStyle='rgba(255,170,100,.35)';f.fillRect(-s*.5,-s*.7,s,s*.25);f.restore()}f.globalAlpha=1;
  for(let i=0;i<70;i++){const u=((t*(.16+(i%7)*.02)+i*.137)%1),x=206+Math.sin(i*3.700)*110*(1-u*.2)+Math.sin(t*1.500+i)*9,y=400-u*250;f.fillStyle=`rgba(255,${150+i%4*22},80,${Math.sin(u*3.140)*.85})`;f.beginPath();f.arc(x,y,.7+(i%5)*.45,0,7);f.fill()}
  for(let i=0;i<16;i++){const u=((t*.11+i/16)%1),x=206+Math.cos(i*2.400)*176,y=318+Math.sin(i*2.400)*58-u*96,r=18+u*44,g=f.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(190,118,84,${.30*Math.sin(u*3.140)})`);g.addColorStop(1,'rgba(190,118,84,0)');f.fillStyle=g;f.fillRect(x-r,y-r,r*2,r*2)}fade(f)}}})());

// ---- people drawn close up: real profiles, hair, hands and cloth. Plain canvas, so the same person can be painted into a
// scene or moved on top of one. Heads are drawn one unit tall, facing right.
const PEN=g=>{const o={g,
  f(d,c,a=1){g.globalAlpha=a;g.fillStyle=c;g.fill(d instanceof Path2D?d:new Path2D(d));g.globalAlpha=1;return o},
  s(d,c,w,a=1){g.globalAlpha=a;g.strokeStyle=c;g.lineWidth=w;g.stroke(d instanceof Path2D?d:new Path2D(d));g.globalAlpha=1;return o},
  // a soft shadow or light: the same stroke, wide and faint to narrow and firm
  soft(d,c,w,a=1){const p=d instanceof Path2D?d:new Path2D(d);for(const[k,b]of[[1,.20],[.72,.24],[.46,.28],[.22,.34]])o.s(p,c,w*k,a*b);return o},
  lin:(x0,y0,x1,y1,...c)=>{const q=g.createLinearGradient(x0,y0,x1,y1);c.forEach((k,i)=>q.addColorStop(i/(c.length-1),k));return q},
  rad:(x,y,r,...c)=>{const q=g.createRadialGradient(x,y,0,x,y,r);c.forEach((k,i)=>q.addColorStop(i/(c.length-1),k));return q},
  in(d,fn){g.save();g.clip(d instanceof Path2D?d:new Path2D(d));fn();g.restore();return o},
  at(x,y,s,r,fn,m=1){g.save();g.translate(x,y);g.rotate(r||0);g.scale(s*m,s);fn();g.restore();return o}};g.lineCap=g.lineJoin='round';return o};
const SKIN={mid:['#c98d62','#a86c46','#7c482c'],old:['#d6a27c','#b47c58','#86563a'],dark:'#4a2415',lip:'#9a4a3a'};
const HAIR={black:['#2a1a12','#120a08','#6a4a36'],brown:['#4a2e1c','#22140c','#8e6240'],white:['#f2eee6','#b8b0a4','#ffffff']};
// mouth: shut, laugh, slack. eye: open, down, shut, squint. beard: none, short, full. jaw: how far the mouth is open, 0 to 1
function headOf(g,x,y,h,{rot=0,flip,skin=SKIN.mid,hair=HAIR.black,beard='short',mouth='shut',eye='open',jaw=0,seed=1,rim,band}={}){
  const p=PEN(g),R=rng(seed),[l,m,k]=skin;p.at(x,y,h,rot,()=>{
    const top='M.02 -.50C.17 -.50 .29 -.42 .325 -.30C.345 -.24 .352 -.19 .356 -.155C.362 -.12 .335 -.095 .338 -.07C.36 -.01 .43 .045 .462 .085C.478 .11 .455 .138 .425 .14C.40 .141 .385 .145 .38 .157C.386 .17 .407 .185 .407 .2C.407 .215 .385 .222 .37 .226',
      face=top+'C.385 .235 .398 .25 .395 .268C.39 .29 .36 .295 .352 .31C.35 .33 .372 .36 .365 .40C.355 .45 .30 .475 .24 .468C.15 .455 .05 .41 -.03 .35L-.20 .34C-.32 .25 -.42 .08 -.43 -.10C-.43 -.34 -.22 -.50 .02 -.50Z',
      open=top+'C.32 .222 .25 .215 .185 .235L-.02 .33L-.20 .34C-.32 .25 -.42 .08 -.43 -.10C-.43 -.34 -.22 -.50 .02 -.50Z',
      jawP='M.17 .232C.25 .246 .33 .25 .372 .238C.40 .245 .402 .27 .388 .287C.362 .30 .355 .315 .356 .33C.374 .36 .367 .40 .352 .43C.32 .478 .25 .482 .20 .467C.10 .44 .0 .39 -.05 .33C-.08 .28 -.09 .22 -.08 .16L.04 .17Z';
    const gap=mouth==='laugh'?jaw:0,wide=gap>.02,fc=p.lin(-.3,0,.45,0,k,m,m,l);
    const drawBeard=()=>{if(beard==='none')return;const[a,b,c]=hair,full=beard==='full',e=full?.98:.60,B=full
        ?`M-.13 .0C-.10 .10 -.02 .17 .06 .205C.14 .22 .19 .20 .23 .175C.29 .145 .36 .148 .395 .17C.41 .192 .395 .215 .37 .218C.33 .216 .29 .222 .262 .245C.30 .262 .345 .262 .385 .262C.43 .34 .47 .52 .43 .72C.39 .90 .28 1.0 .20 1.02C.18 .94 .12 .95 .08 .97C.05 .84 -.04 .76 -.08 .62C-.13 .46 -.16 .30 -.155 .16Z`
        :`M-.13 .0C-.10 .10 -.02 .17 .06 .205C.14 .22 .19 .20 .23 .175C.29 .145 .36 .148 .395 .17C.41 .192 .395 .215 .37 .218C.33 .216 .29 .222 .262 .245C.30 .262 .345 .262 .385 .262C.41 .32 .42 .42 .38 .52C.34 .59 .27 .60 .22 .585C.12 .57 .0 .50 -.06 .42C-.13 .34 -.16 .24 -.155 .14Z`;
      p.f(B,p.lin(-.1,.1,.35,.6,b,a,a));p.in(B,()=>{for(let i=0;i<(full?70:46);i++){const u=R(),X=-.12+u*.52,Y=.10+R()*.16+(u>.3?.02:0),L=(e-.12)*(.45+R()*.5),d=`M${X} ${Y}C${X+.03} ${Y+L*.35} ${X+(R()-.5)*.10} ${Y+L*.7} ${X+(R()-.4)*.10-(full?.02:0)} ${Y+L}`;p.s(d,i%3?b:c,.008+R()*.010,i%3?.55:.42)}})};
    const drawJaw=()=>{p.f(jawP,fc);p.in(jawP,()=>p.soft('M-.05 .33C.05 .42 .18 .49 .33 .46',k,.10,.8));p.f('M.25 .243C.30 .252 .35 .25 .374 .238C.40 .246 .402 .27 .386 .285C.35 .282 .30 .272 .25 .243Z',SKIN.lip)};
    if(wide){{const y=(.262+gap*.30).toFixed(3);p.f(`M.20 .205L.392 .19C.402 .23 .392 ${y} .36 ${y}C.30 ${y} .235 .262 .20 .205Z`,'#2c0808')}p.at(-.06,.12,1,gap*.55,()=>{g.translate(.06,-.12);p.f('M.17 .27C.23 .22 .32 .22 .37 .255L.36 .30L.2 .32Z','#c0504a');p.f('M.26 .252C.31 .245 .35 .246 .372 .25L.368 .222C.34 .215 .29 .22 .262 .232Z','#efe6d8');p.f('M-.10 .10L.20 .15L.21 .30L.12 .42L-.08 .34Z',m);drawJaw();if(beard!=='none')p.in('M-.3 .205H.24L.262 .245C.30 .262 .345 .27 .42 .262V1.4H-.3Z',drawBeard)});
      p.f(open,fc);p.f('M.235 .205C.29 .19 .35 .195 .378 .205L.374 .245C.34 .252 .28 .25 .24 .232Z','#fbf6ec');for(const t of[.275,.312,.346])p.s(`M${t} .205V.243`,'#c9bda8',.006,.8);
      p.f('M.18 .222C.24 .182 .33 .178 .392 .182C.41 .19 .405 .212 .38 .215C.32 .21 .25 .21 .18 .222Z',SKIN.lip)}
    else{p.f(face,fc);p.f('M.27 .222C.31 .20 .36 .186 .392 .186C.41 .19 .405 .212 .374 .225C.40 .24 .40 .275 .37 .285C.33 .28 .295 .255 .27 .222Z',SKIN.lip);p.s('M.262 .226C.30 .222 .34 .222 .376 .226',SKIN.dark,.012,.9)}
    // the planes of the face
    p.in(wide?open:face,()=>{p.soft('M-.10 -.30C-.14 -.05 -.10 .20 .02 .40',k,.22,.55);p.soft('M.15 -.06C.19 -.115 .27 -.12 .325 -.09',k,.075,.75);p.soft('M.10 .06C.14 .16 .16 .24 .10 .34',k,.09,.6);p.soft('M.34 .02C.37 .06 .40 .085 .44 .09','#ffe0bc',.04,.6);p.soft('M.18 .035C.22 .03 .27 .05 .28 .09','#f0b088',.09,.5);p.soft('M.22 -.36C.28 -.32 .31 -.25 .315 -.20','#ffd8b0',.07,.5)});
    p.s('M.352 .072C.325 .08 .322 .118 .348 .136',SKIN.dark,.013,.75);p.s('M.388 .128C.40 .118 .42 .118 .43 .126',SKIN.dark,.013,.8);p.s('M.30 .13C.27 .16 .25 .19 .24 .225',k,.012,.8);
    // eye and brow
    if(eye==='open'){p.f('M.165 -.045C.20 -.095 .27 -.10 .312 -.062C.28 -.03 .21 -.018 .165 -.045Z','#f4ece0');p.f('M.262 -.088C.292 -.085 .302 -.06 .29 -.036C.268 -.028 .248 -.036 .244 -.06C.246 -.076 .252 -.086 .262 -.088Z','#3a2010');p.f('M.276 -.075h.012v.012h-.012Z','#ffffff',.9);p.s('M.158 -.043C.20 -.10 .27 -.106 .32 -.064','#1a0a06',.018);p.s('M.18 -.03C.22 -.012 .27 -.018 .30 -.042',k,.010,.8)}
    else if(eye==='down'){p.f('M.165 -.05C.20 -.095 .27 -.10 .312 -.062C.29 -.02 .21 -.008 .165 -.05Z',m);p.s('M.162 -.045C.20 -.006 .27 -.004 .312 -.045','#1a0a06',.020);p.s('M.17 -.075C.21 -.112 .27 -.112 .318 -.08',k,.012,.8);for(const t of[.21,.25,.285])p.s(`M${t} -.014l.008 .02`,'#1a0a06',.008)}
    else{const q=eye==='squint';p.s(q?'M.155 -.025C.19 -.085 .26 -.092 .312 -.045':'M.162 -.045C.20 -.012 .27 -.010 .312 -.045','#1a0a06',.022);if(q){p.s('M.165 .0C.20 .028 .26 .03 .30 .005',k,.014,.9);for(const[a,b,c,d]of[[.14,-.05,.085,-.075],[.138,-.03,.078,-.03],[.142,-.01,.09,.018]])p.s(`M${a} ${b}L${c} ${d}`,k,.011,.85);p.soft('M.17 .055C.22 .025 .30 .04 .315 .09','#ffc49a',.07,.8);p.s('M.315 .125C.285 .13 .235 .17 .205 .245',SKIN.dark,.014,.7)}}
    const by=eye==='squint'?-.022:0;p.f(`M.125 ${-.125+by}C.18 ${-.19+by} .28 ${-.205+by} .352 ${-.168+by}L.345 ${-.143+by}C.28 ${-.165+by} .20 ${-.158+by} .132 ${-.105+by}Z`,hair[0]);for(let i=0;i<9;i++)p.s(`M${.14+i*.024} ${-.125+by-Math.sin(i/8*3)*.03}l.022 -.022`,hair[i%2?1:2],.007,.7);
    if(hair===HAIR.white||eye==='lined')for(const d of['M.16 -.30C.22 -.32 .28 -.315 .32 -.29','M.15 -.25C.21 -.27 .28 -.265 .33 -.24','M.13 .02C.10 .04 .07 .03 .05 .05'])p.s(d,k,.010,.6);
    if(!wide){drawBeard();if(mouth==='slack'){p.f('M.27 .226C.31 .205 .36 .20 .388 .208C.395 .235 .385 .262 .36 .268C.32 .268 .285 .25 .27 .226Z','#2c0a08');p.s('M.272 .222C.31 .198 .36 .192 .39 .204',SKIN.lip,.016)}}else if(beard!=='none'){const[a,b,c]=hair;p.f('M.165 .215C.20 .165 .28 .128 .372 .142C.402 .15 .412 .172 .396 .186C.32 .176 .24 .19 .19 .232Z',a);for(let i=0;i<12;i++)p.s(`M${.38-i*.016} ${.150+i*.002}q-.02 .02 -.018 .045`,i%3?b:c,.008,.6);p.f('M-.13 .0C-.10 .10 -.03 .17 .06 .215C.12 .232 .16 .226 .19 .236L.12 .36L-.06 .36C-.12 .30 -.158 .20 -.155 .10Z',a);p.in('M-.13 .0C-.10 .10 -.03 .17 .06 .215C.12 .232 .16 .226 .19 .236L.12 .36L-.06 .36C-.12 .30 -.158 .20 -.155 .10Z',()=>{for(let i=0;i<22;i++){const u=i/21;p.s(`M${-.14+u*.30} ${.02+u*.20}q.0 .08 ${.02} .16`,i%3?b:c,.010,.5)}})}
    // ear
    p.f('M-.075 -.055C-.01 -.10 .055 -.045 .038 .04C.03 .09 .0 .135 -.038 .125C-.065 .10 -.09 .02 -.075 -.055Z',m);p.s('M-.055 -.04C-.01 -.07 .03 -.035 .018 .03M-.04 .0C-.01 -.02 .01 .0 .0 .03C-.01 .06 -.02 .06 -.03 .09',k,.013,.9);
    // hair, combed back from the forehead
    {const[a,b,c]=hair,H='M.33 -.285C.345 -.43 .20 -.60 -.02 -.585C-.29 -.575 -.50 -.38 -.495 -.10C-.49 .10 -.44 .27 -.30 .41C-.24 .42 -.19 .37 -.18 .30C-.15 .22 -.13 .14 -.135 .06C-.13 -.03 -.07 -.05 -.035 -.09C-.005 -.14 .0 -.21 .06 -.25C.14 -.29 .25 -.265 .33 -.285Z';p.f(H,p.lin(.3,-.5,-.45,.2,a,a,b));p.in(H,()=>{for(let i=0;i<46;i++){const k=.66+R()*.35,t=q=>`${(-.05+(q[0]+.05)*k).toFixed(3)} ${(q[1]*k).toFixed(3)}`;p.s(`M${t([.33,-.285])}C${t([.345,-.43])} ${t([.20,-.60])} ${t([-.02,-.585])}C${t([-.29,-.575])} ${t([-.50,-.38])} ${t([-.495,-.10])}C${t([-.49,.10])} ${t([-.44,.27])} ${t([-.30,.41])}`,i%4===0?c:b,.007+R()*.010,i%4===0?.5:.42)}for(let i=0;i<30;i++){const u=i/29,X=.32-u*.40,Y=-.29-Math.sin(u*2.4)*.20+R()*.12,e=-.24-R()*.24,E=.05+R()*.36;p.s(`M${X} ${Y}C${X-.16} ${Y-.12+u*.06} ${-.44+R()*.16} ${-.32+R()*.2} ${e} ${E}`,i%4===0?c:b,.008+R()*.012,i%4===0?.55:.5)}});for(let i=0;i<9;i++)p.s(`M${.325-i*.034} ${-.275+Math.sin(i*2)*.010}q-.03 -.03 -.075 -.045`,i%3?b:c,.010,.7)}
    if(band)p.s('M.345 -.265C.22 -.33 .0 -.30 -.16 -.20C-.30 -.12 -.40 -.04 -.475 .03',band,.055).s('M.345 -.275C.22 -.34 .0 -.31 -.16 -.21','#ffffff',.012,.35);
    if(rim)p.in(wide?open:face,()=>p.s('M.325 -.27C.345 -.24 .352 -.19 .356 -.155'+top.slice(top.indexOf('C.362')),rim,.045,.9));
  },flip?-1:1)}
// a hand: grip (a fist round cloth), point, rest (laid flat), limp. One unit long, reaching right from the wrist at 0,0
function handOf(g,x,y,s,r,how,skin=SKIN.mid,m=1){const p=PEN(g),[l,c,k]=skin;p.at(x,y,s,r,()=>{const q=p.lin(0,-.3,0,.3,l,c,k);
  if(how==='point'){p.f('M-.1 -.20C.10 -.26 .30 -.27 .44 -.22L.92 -.20C.99 -.19 1.0 -.09 .93 -.07L.52 -.05C.56 .02 .56 .20 .46 .25C.30 .30 .05 .26 -.1 .20Z',q);p.s('M.50 -.05C.40 -.04 .30 -.02 .26 .02M.54 .03C.46 .03 .36 .05 .32 .08M.53 .12C.45 .12 .36 .13 .33 .16',k,.03,.9);p.s('M.05 -.22C.16 -.34 .30 -.36 .38 -.30',c,.12);p.s('M.90 -.17l.05 .02',l,.05);p.s('M.66 -.19V-.08',k,.02,.6)}
  else if(how==='grip'){p.f('M-.12 -.20C.05 -.28 .20 -.34 .36 -.32C.54 -.30 .62 -.16 .60 .04C.58 .22 .44 .32 .28 .32C.10 .32 -.02 .24 -.12 .20Z',q);for(const[a,b]of[[-.20,.0],[-.04,.02],[.11,.0]])p.s(`M.60 ${a}C.50 ${a-.01} .40 ${a+.02} .34 ${a+.05}`,k,.032,.9);p.s('M.20 -.30C.34 -.42 .50 -.40 .54 -.28',c,.12);p.s('M.36 -.26C.46 -.27 .54 -.20 .56 -.10',l,.03,.7)}
  else if(how==='rest'){for(const[a,e,w]of[[-.20,.86,.12],[-.06,.98,.13],[.09,.94,.13],[.22,.78,.11]])p.s(`M.30 ${a*.8}Q.6 ${a*1.1} ${e} ${a*1.25+.06}`,c,w+.02).s(`M.30 ${a*.8}Q.6 ${a*1.1} ${e} ${a*1.25+.05}`,l,w*.4,.55).s(`M.34 ${a*.8+.075}Q.6 ${a*1.1+.08} ${e-.08} ${a*1.25+.13}`,k,.022,.8);p.f('M-.12 -.19C.10 -.28 .32 -.28 .44 -.20C.50 -.06 .48 .16 .40 .26C.22 .30 .02 .26 -.12 .19Z',q);p.s('M.04 -.18C.14 -.30 .28 -.38 .42 -.38',c,.12)}
  else{for(const[a,e,f]of[[-.14,.80,.10],[-.02,.90,.18],[.10,.86,.26],[.20,.72,.32]])p.s(`M.34 ${a}Q.62 ${a-.05} ${e} ${f}`,c,.12).s(`M.36 ${a-.02}Q.62 ${a-.08} ${e} ${f-.03}`,l,.04,.6);p.f('M-.12 -.17C.10 -.24 .30 -.24 .42 -.17C.48 -.04 .46 .16 .38 .24C.20 .28 .02 .24 -.12 .17Z',q);p.s('M.06 -.18C.18 -.30 .34 -.30 .46 -.22',c,.11)}},m)}
// cloth: a filled shape with soft folds. folds and lights are lists of [path, width, strength]
function clothOf(g,d,cs,folds=[],lights=[],{dark='#1a0c10',lite='#ffe6c0',edge=1}={}){const p=PEN(g),q=new Path2D(d);p.f(q,cs);p.in(q,()=>{for(const[a,w,s=.6]of folds)p.soft(a,dark,w,s);for(const[a,w,s=.4]of lights)p.soft(a,lite,w,s)});if(edge)p.s(q,dark,.9,.35)}
// paint something drawn with plain canvas into a scene, colors and nearness both
function press(o,z,fn){const c=document.createElement('canvas');c.width=W*Z;c.height=H*Z;const g=c.getContext('2d');g.scale(Z,Z);g.lineCap=g.lineJoin='round';fn(g);o.c.save();o.c.setTransform(1,0,0,1,0,0);o.c.drawImage(c,0,0);o.c.restore();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-in';g.fillStyle=`rgb(${Math.round(z*255)},38,0)`;g.fillRect(0,0,c.width,c.height);o.d.save();o.d.setTransform(1,0,0,1,0,0);o.d.drawImage(c,0,0);o.d.restore();c.width=c.height=0}

// ---- the second Rainbow Covenant picture: Noah's tent. The people are drawn close up (people.js); Ham and the wine move (alive.tent).
// A brother walking backward: faces left, both fists up at the shoulder holding the cloak. h is his height, x,y the ground under him.
function backing(g,x,y,h,{robe,sash,hair,seed,trim,band}){const p=PEN(g),q=(d,m='')=>d;p.at(x,y,h/100,0,()=>{
  // far leg and near leg, bare below the hem: the front foot flat, the back foot feeling for the floor
  const leg=(d,w)=>p.s(d,SKIN.mid[2],w+1).s(d,SKIN.mid[1],w).s(d,SKIN.mid[0],w*.35,.6);leg('M8 -20C11 -14 14 -8 17 -4',4.400);leg('M-8 -20C-9 -13 -10 -8 -10 -4',4.600);
  p.f('M15.500 -6C19 -5.500 22 -2.500 21.500 -.6C20 .6 17 .4 13.500 -.2C10 0 8.500 .6 7.500 -.4C8 -2 12 -3 15.500 -6Z',SKIN.mid[1]);p.f('M-7.500 -6C-7 -2 -7.500 0 -9 .3C-13 .6 -18 .8 -19.500 -.4C-19.500 -2 -15 -3 -12.500 -6Z',SKIN.mid[1]);for(const d of['M-17 -.9L-9 -1.400L-8 -5','M-15 -2.600L-11.500 -.6','M20 -1.200L13 -1.600L15 -5.500'])p.s(d,'#4a2a18',.9);
  // the far arm
  clothOf(g,'M-3 -80C-9 -78 -14 -72 -17 -67C-17.500 -63.500 -14 -62 -11 -64C-7 -67 -3 -70 0 -73Z',robe[2]);p.s('M-14.500 -66.500L-10 -77',SKIN.mid[2],4);handOf(g,-10,-76.500,5.600,-1.25,'grip');
  // neck, tunic, sash
  p.f('M-6 -88L4 -87L6 -78L-7 -77Z',SKIN.mid[2]);
  clothOf(g,'M-5.500 -82C-9 -80 -10.500 -76 -10.500 -71C-10 -64 -9.500 -58 -9 -52C-11 -42 -15 -28 -17.500 -13C-9 -10 3 -9.500 15 -12C15.500 -26 12 -40 10 -52C11 -60 12 -68 10.500 -75C9 -80 5 -82.500 1 -83Z',p.lin(-14,0,14,0,...robe),
    [['M-4 -51C-7 -38 -10 -24 -11 -11',3,.7],['M0 -51C0 -38 -1 -24 -3 -10',3.400,.75],['M4 -51C6 -38 8 -26 8 -11',3.400,.8],['M7 -50C10 -40 13 -26 13.500 -12',2.600,.7],['M9 -74C6 -66 6 -58 8 -52',5,.7],['M-8 -56C-3 -58 3 -57 8 -55',2.400,.6],['M-2 -80C1 -72 1 -64 -1 -56',2.400,.45]],
    [['M-9 -50C-12 -36 -14.500 -24 -15.500 -13',2.600,.5],['M-2.500 -50C-4 -36 -6 -24 -7 -12',1.600,.4],['M-8.500 -76C-8.500 -68 -8 -62 -7.500 -56',2.200,.5],['M2.500 -49C3 -36 3 -24 2.500 -12',1.300,.35]]);
  p.s('M-17.200 -14.600C-9 -11.800 3 -11.300 14.800 -13.800',trim,1.500).s('M-16.800 -17C-9 -14.400 3 -13.800 14.500 -16.200',trim,.5,.8);p.s('M-4.500 -82.500C-3 -79 1 -78 4 -82',trim,1.300);
  p.s('M-9.200 -54.500C-3 -52.500 4 -52.500 10 -54.500',sash[1],4.600).s('M-9.200 -55.200C-3 -53.200 4 -53.200 10 -55.200',sash[0],2.600);p.f('M-7 -53C-9 -46 -9 -40 -10.500 -36L-7.500 -35.500C-6 -41 -5 -47 -4.500 -53Z',sash[0]).s('M-6 -52C-7.500 -46 -8 -41 -9 -36.500',sash[1],.7);
  headOf(g,-3.500,-92.500,15.500,{flip:1,rot:-.24,hair,beard:'short',eye:'down',seed,band,rim:'#ffd9a0'});
  // the near arm, up to the shoulder
  clothOf(g,'M6 -80C2 -76 -4 -70 -9 -65.500C-12.500 -62.500 -16.500 -63.500 -16.500 -67.500C-15 -72.500 -9 -78.500 -3 -82C1 -83.500 5 -83 6 -80Z',p.lin(-14,-80,2,-62,robe[0],robe[1],robe[2]),[['M4 -78C-1 -73 -6 -68 -11 -64.500',3.400,.7],['M-13 -71C-11 -69 -10 -67 -10 -65',1.600,.6]],[['M-14 -71C-10 -76 -5 -80 0 -82',2,.55]]);
  p.s('M-13.500 -67C-11 -71 -8 -75 -5.500 -78',SKIN.mid[2],5.200).s('M-13.500 -67C-11 -71 -8 -75 -5.500 -78',SKIN.mid[1],4.200).s('M-14.500 -67.500C-12 -72 -9 -76 -6.500 -79',SKIN.mid[0],1.300,.7);p.s('M-15.800 -66.500L-11.500 -64.200',trim,1.300)})}
add('noahtent','GEN.9','Ham laughs. Shem and Japheth walk in backward with a cloak, so they will not see (9:20-23)','sunset',[.30,.60],'tent',o=>{
  o.put(ridge(268,18,41,{f:x=>bump(40,90,26)(x)}).d,'#b0705a',.1);const v=ridge(292,8,12,{f:x=>bump(20,120,14)(x)});o.put(v.d,{y:[274,380],c:['#6a5a3c','#2e2622']},.2);
  vineRow(o,-6,170,310,22,.24,4);vineRow(o,-10,170,336,34,.32,9);ground(o,346,GR.sand,.42,23);
  // the tent, open toward us
  o.put('M150 108Q232 92 292 44Q346 86 420 94V440H156Z',{y:[60,400],c:['#4a2c22','#42241c','#1c1114']},.5,{s:1});for(let i=0;i<14;i++){const x=160+i*19.500,k=(i*7)%5;o.tone(`M${x} ${108-Math.max(0,46-Math.abs(x-292)*.42)}C${x-5+k*2} 190 ${x+6-k*3} 270 ${x-6+i*.6+k} 356`,['#8a4634','#0e080a','#0e080a'][i%3],i%3?.34:.42,i%3?[2,5][i%2]:9)}
  o.put('M142 360C220 348 330 346 420 350V440H128Z',{y:[348,430],c:['#8a4234','#5a2824','#3a1c1e']},.56,{s:1});for(let i=0;i<7;i++){o.tone(`M136 ${368+i*9}Q290 ${356+i*10} 420 ${360+i*9.500}`,['#d8a050','#2e5a70','#1c0c10'][i%3],.55,[2.200,3,1][i%3])}for(let i=0;i<22;i++)o.tone(`M${142+i*13} ${376-Math.sin(i/22*3)*7}l5 -3 5 3-5 3Z`,'#e8b860',.45);
  pool(o,336,290,150,130,'#ffb45e',.55);o.put('M292 50V352','#4a2e1c',.57,{lw:6,s:1});o.put('M352 74V166','#1a0e0c',.58,{lw:1.300});o.put('M337 176C339 189 365 189 367 176L377 172 369 169H336Z','#c8904a',.6,{s:1});o.flame(374,172,5,15,1);puff(o,370,164,46,'#ffc878',.6);
  o.put('M146 120L178 112C182 176 154 214 160 246C162 290 146 326 152 362H130C136 318 142 276 142 240C142 200 142 158 146 120Z',{x:[130,180],c:['#b07a54','#5a3a30']},.60,{s:1});o.tone('M141 238Q152 244 161 240','#e0b060',.9,4);
  press(o,.70,g=>backing(g,150,374,206,{robe:['#a8a468','#7c7a44','#46462a'],sash:['#d87a44','#8a3e20'],hair:HAIR.brown,seed:4,trim:'#e8d8a0'}));
  // the cloak behind and between them
  const wool=(g,d,f)=>{const p=PEN(g);clothOf(g,d,p.lin(150,190,320,390,'#5a9ae0','#2f66ac','#183a6c'),f,[['M172 196C212 226 250 290 282 352',10,.32]]);p.in(d,()=>{for(let i=0;i<60;i++)p.s(`M${140+i*4} 180C${170+i*4} 250 ${190+i*4} 320 ${200+i*4} 400`,'#0c2040',.5,.35);for(const[a,c,w]of[[0,'#f4dca4',4],[9,'#c8402c',5],[18,'#f4dca4',4],[52,'#f4dca4',2.200],[60,'#c8402c',2.200]])p.s(`M${150+a*1.100} ${188+a*.1}C${186+a} ${232-a*.3} ${222+a} ${300-a*.4} ${236+a*1.050} ${388-a*.5}`,c,w,.95)})};
  press(o,.735,g=>wool(g,'M144 196C162 184 196 184 212 198C246 226 276 290 316 344C306 362 276 366 250 360C230 300 186 240 144 196Z',[['M150 198C190 240 232 300 252 360',7,.7],['M196 190C236 226 268 290 300 356',8,.55]]));
  press(o,.76,g=>backing(g,196,388,220,{robe:['#a07ca4','#70507a','#3e2a48'],sash:['#e8b85a','#94642a'],hair:HAIR.black,seed:9,trim:'#f0d090',band:'#c8402c'}));
  // Noah on his rug: bare, white-haired, fast asleep
  press(o,.80,g=>{const p=PEN(g),[a,b,c]=SKIN.old;
    p.f('M330 372C330 344 356 334 384 336C402 336 414 342 416 352L418 384H336Z',p.lin(0,336,0,384,'#b08ac0','#74508a','#3a2648'));p.soft('M340 376C346 356 362 346 380 344','#1a0c20',9,.6);p.s('M334 374C336 350 356 340 384 340','#e8c878',1.200,.7);
    const limb=(d,w)=>{p.s(d,c,w+1.600).s(d,b,w);p.soft(d,a,w*.55,.8)};
    // legs, crossed at the ankle
    limb('M286 372C262 366 248 368 232 380',15);limb('M232 380C222 386 216 390 210 393',10);limb('M288 382C264 384 246 390 226 394',15);limb('M228 393C218 396 210 398 202 399',10);
    for(const[x,y]of[[206,391],[198,397]]){p.f(`M${x+7} ${y+5}C${x+2} ${y+7} ${x-5} ${y+4} ${x-6} ${y-3}C${x-8} ${y-9} ${x-8} ${y-14} ${x-4} ${y-15}C${x} ${y-15} ${x+2} ${y-9} ${x+7} ${y-5}Z`,p.lin(x-7,0,x+7,0,a,b,c));for(let i=0;i<4;i++)p.s(`M${x-7+i*1.600} ${y-13.500+i*1.300}l-.6 -2.600`,b,1.900)}
    // body
    const T='M352 350C340 344 322 344 308 348C296 350 284 352 276 358C268 366 270 384 280 390C296 396 322 396 340 392C352 388 360 376 358 362Z';p.f(T,p.lin(0,344,0,394,a,b,c));p.in(T,()=>{p.soft('M276 390C300 398 330 398 352 388',c,12,.8);p.soft('M340 354C332 362 330 372 334 382',c,6,.6);for(let i=0;i<4;i++)p.soft(`M${326-i*7} ${356+i*.6}C${322-i*7} ${364} ${322-i*7} ${372} ${326-i*7} ${380}`,c,2.400,.45);p.soft('M284 356C292 352 304 350 314 351','#ffe0bc',6,.6);p.s('M289 367C291 366 293 367 293 369',SKIN.dark,1.200,.6);const R=rng(6);for(let i=0;i<14;i++){const x=324+R()*18,y=353+R()*11;p.s(`M${x} ${y}q-2 1 -3 ${1+R()*2}`,'#f4f0ea',.5,.55)}});p.s('M322 368h.1',SKIN.dark,2.400,.6);
    headOf(g,374,350,40,{flip:1,rot:1.32,skin:SKIN.old,hair:HAIR.white,beard:'full',mouth:'slack',eye:'shut',seed:7});
    // the near arm flung out toward the jar
    limb('M344 366C342 380 334 390 322 396',12);limb('M322 396C330 399 342 399 350 397',9);handOf(g,350,397,13,.12,'limp',SKIN.old)});
  // the front of the cloak, coming down across him
  press(o,.83,g=>{const d='M190 196C204 186 224 190 234 204C262 240 288 296 318 346C316 364 306 384 292 392C280 392 268 388 262 378C250 318 224 252 190 196Z';wool(g,d,[['M198 200C232 252 262 320 270 386',8,.75],['M222 194C258 240 286 300 308 366',7,.55],['M264 356C280 366 300 366 316 350',5,.5]]);const p=PEN(g);for(let i=0;i<17;i++){const u=i/16,x=262+u*56-Math.sin(u*3.140)*-6,y=379+Math.sin(u*3.140)*13-u*30+(u>.6?(u-.6)*8:0);p.s(`M${x} ${y}l${-1+u*2} 6`,'#f4dca4',1.100)}handOf(g,190,201,12,-.5,'grip');});
  // the jar on its side
  press(o,.87,g=>{const p=PEN(g);p.at(300,404,1,-.10,()=>{const d='M-22 -7L-17 -8C-10 -17 10 -19 20 -10C26 -3 24 8 17 12C6 18 -9 15 -17 6L-22 6C-24 2 -24 -3 -22 -7Z';p.f(d,p.lin(0,-17,0,15,'#e8a878','#b4683e','#5c2c1a'));p.in(d,()=>{p.soft('M-14 11C0 17 14 14 21 4','#2a100a',9,.7);p.soft('M-12 -10C0 -16 12 -14 18 -7','#ffe4c4',4,.6);for(const x of[-6,-2,8])p.s(`M${x} -17C${x-3} -6 ${x-3} 6 ${x} 16`,'#6a2a18',1.200,.7)});p.f('M-24 -7.500C-21 -9 -19 -8 -18.500 -.5C-18.500 5 -20 7.500 -23 7C-26 5 -26 -5 -24 -7.500Z','#d8925e');p.f('M-24 -5.500C-22.500 -6.500 -21 -5.500 -21 -.4C-21 4 -22 5.500 -23.500 5C-25 3 -25 -4 -24 -5.500Z','#3a0a14');p.s('M12 -13C20 -22 30 -14 22 -5','#b4683e',3).s('M12 -13.600C20 -22 29 -14.500 22 -6','#eab488',1)})});
  // the edge of the roof
  o.put('M292 26V44','#3a2618',.79,{lw:2.200,s:1});o.put('M116 118Q226 98 292 30Q350 76 426 84V104C414 110 404 102 392 104C378 108 370 98 358 96C346 98 336 86 324 78C312 76 302 64 292 54C282 66 270 72 260 80C250 92 234 94 224 102C210 110 196 108 186 116C170 124 156 120 144 128C134 134 126 132 118 130Z',{y:[30,132],c:['#cc946a','#6a4638']},.8,{s:1});for(let i=0;i<8;i++)o.tone(`M292 32Q${254-i*13} ${78+i*2} ${268-i*19} ${76+i*6.800}`,'#2a1814',.30,1.300);for(let i=0;i<6;i++)o.tone(`M292 32Q${324+i*14} ${66+i*3} ${318+i*20} ${74+i*4.500}`,'#2a1814',.30,1.300)});
// Ham rocks with laughter, and the wine keeps running out of the jar.
ALIVE.tent=(()=>{let body=null,arm=null,head=null,drops=null;
const S=3,sheet=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w*S;c.height=h*S;const g=c.getContext('2d');g.scale(S,S);g.lineCap=g.lineJoin='round';fn(g);return c};
const R0=['#e07a44','#a8452a','#5a1e16'];
const make=()=>{
  body=sheet(150,230,g=>{const p=PEN(g);g.translate(20,20);// neck at (50,24)
    p.f('M41 -18L66 -12C66 6 67 20 70 40L31 40C38 24 41 6 41 -18Z',p.lin(30,0,68,0,SKIN.mid[2],SKIN.mid[2],SKIN.mid[1]));p.soft('M36 -6C44 6 58 8 66 2','#2a120a',12,.8);
    clothOf(g,'M36 26C20 30 6 40 0 56C-6 78 -8 110 -14 210H104C108 172 106 140 100 112C100 92 98 74 92 58C88 42 78 32 66 28C58 36 44 36 36 26Z',p.lin(-8,0,104,0,R0[2],R0[1],R0[1],R0[0]),
      [['M10 60C14 90 10 130 4 200',12,.7],['M34 120C32 150 28 180 26 210',9,.75],['M56 124C58 150 60 180 58 210',10,.8],['M80 122C86 150 88 180 88 210',8,.7],['M30 40C36 62 34 84 26 108',9,.5],['M60 40C62 60 66 80 76 104',7,.45],['M20 112C44 120 74 118 98 108',6,.6]],
      [['M94 62C99 80 100 96 100 110',5,.75],['M100 122C104 150 104 180 102 206',5,.75],['M46 124C46 150 44 180 42 208',4,.35],['M70 122C74 150 76 180 74 208',4,.4],['M46 40C50 56 52 72 54 90',5,.3]]);
    p.s('M37 27C42 38 58 40 66 29','#f0c868',3.400).s('M37 28C42 39.500 58 41.500 66 30.500','#7a3a18',.9);p.s('M51 38V72','#f0c868',3).s('M51 38V72','#7a3a18',.7);for(let i=0;i<5;i++)p.s(`M51 ${43+i*6.500}h.1`,'#7a2a18',2.200);
    p.s('M-4 112C24 124 72 122 101 108','#7a4a18',12).s('M-4 110.500C24 122.500 72 120.500 101 106.500','#e8b048',8);for(let i=0;i<13;i++)p.s(`M${2+i*7.500} ${113+Math.sin(i/12*3.100)*8-i*.5}l4 -5`,'#8a4e1a',1.200,.8);p.f('M28 118C24 140 26 156 20 172L32 174C36 156 36 140 40 120Z',p.lin(20,0,40,0,'#b87a28','#f0c060')).s('M30 122C28 142 29 156 25 172','#7a4a18',1,.7);for(let i=0;i<5;i++)p.s(`M${21+i*2.600} 173l-.5 7`,'#e8b048',1.300);
    // the near arm: elbow out behind, hand on his belly
    clothOf(g,'M34 30C16 32 2 46 -6 66C-14 84 -12 100 0 106C14 112 34 108 48 102L44 84C34 84 26 82 24 76C28 64 38 54 42 44Z',p.lin(-10,40,44,100,R0[1],R0[1],R0[2]),[['M36 44C26 56 18 66 16 78',9,.75],['M-4 78C4 92 20 98 44 92',7,.55],['M0 60C-2 74 2 84 8 92',5,.5]],[['M28 34C14 40 4 52 -2 68',5,.45],['M8 104C20 107 34 105 46 100',2.400,.4]]);p.s('M48 102L44 84','#f0c868',3).s('M48.600 102L44.600 84','#7a3a18',.7);
    p.s('M46 93C54 92 60 90 66 88',SKIN.mid[2],13).s('M46 92.500C54 91.500 60 89.500 66 87.500',SKIN.mid[1],11).s('M46 89C54 88 60 86 66 84.500',SKIN.mid[0],3.400,.7);handOf(g,65,87.500,22,-.10,'rest')});
  arm=sheet(110,70,g=>{const p=PEN(g);// shoulder at (8,44), reaching up and right
    p.s('M52 27C64 22 74 17 82 13',SKIN.mid[2],12).s('M52 26.500C64 21.500 74 16.500 82 12.500',SKIN.mid[1],10).s('M54 29.500C66 24.500 76 19.500 83 15.500','#ffd9a4',2,.8);handOf(g,82,13,21,-.36,'point');
    clothOf(g,'M6 30C22 22 40 16 54 14L62 36C48 42 34 52 20 62L4 58Z',p.lin(0,20,20,62,R0[1],R0[1],R0[0]),[['M10 36C24 34 40 30 54 24',6,.6],['M14 46C28 44 42 38 56 32',4,.5]],[['M22 60C34 50 48 41 61 35',3,.8]]);p.s('M54 14L62 36','#f0c868',3.200).s('M55 13.800L63 35.800','#7a3a18',.7)});
  head=[0,.35,.7,1].map((j,i)=>sheet(110,110,g=>headOf(g,55,55,56,{beard:'short',mouth:'laugh',jaw:.10+j*.34,eye:'squint',band:'#e8b048',seed:2,rim:'#ffd9a0'})));
  const R=rng(21);drops=Array.from({length:26},()=>[R(),R(),R()])};
const put=(f,c,x,y,r,ox,oy)=>{f.save();f.translate(x,y);f.rotate(r);f.drawImage(c,-ox,-oy,c.width/S,c.height/S);f.restore()};
return(f,t)=>{if(!body)make();const p=PEN(f);
  // wine: a rope of it out of the lip, a pool that creeps along the rug, and drips
  const g0=.5+.5*Math.sin(t*2.300),wob=Math.sin(t*7)*.8;f.save();
  const P=`M280 409C264 404 240 403 222 408C206 411 196 417 210 421C232 427 262 427 282 421C296 417 294 412 280 409Z`;p.f(P,p.lin(200,0,290,0,'#5a0c20','#8a1630','#6a0f26'));p.in(P,()=>{for(let i=0;i<5;i++){const u=((t*.22+i/5)%1);f.globalAlpha=.55*(1-u);f.strokeStyle='#e8788a';f.lineWidth=1.300;f.beginPath();f.ellipse(272-u*34,413,6+u*46,1.600+u*7,0,0,7);f.stroke()}f.globalAlpha=1;p.s(`M${216+g0*8} 412Q244 407 268 411`,'#ffb0b8',1.500,.6)});
  p.s(`M277 403C272 ${403+wob} 270 407 ${270+wob} 413`,'#5a0c20',6.500+g0*1.500).s(`M277 402.500C272 ${402.500+wob} 270 407 ${270+wob} 412`,'#a81c3a',4.200+g0*1.200).s(`M276 401.500C272 ${402+wob} 269 406 ${268.500+wob} 411`,'#ff9aa8',1.200,.8);
  for(const[a,b,c]of drops){const P=.5+a*.5,u=((t/P+b)%1)*P,x=270+(c-.5)*46*u*2.200,y=410-34*u*(1+a)+120*u*u;if(y<417){f.fillStyle='#a81c3a';f.beginPath();f.arc(x,y,.8+a*1.300,0,7);f.fill()}}f.restore();
  // Ham: bursts of laughter, shoulders shaking, head going back
  const c=(t%4.200)/4.200,burst=c<.72?Math.min(1,c*9)*Math.min(1,(.72-c)*7):0,sh=Math.abs(Math.sin(t*11)),lean=-.022-.012*burst,y0=-burst*sh*1.100,bx=48,by=436;
  f.save();f.translate(bx,by);f.rotate(lean);f.scale(1,1+burst*sh*.004);f.translate(-bx,-by+y0);
  f.save();f.translate(66,268);f.scale(.82,.82);put(f,arm,0,0,-.13-burst*.03+Math.sin(t*11+1)*.008*burst,8,44);f.restore();
  put(f,body,3,226,0,20,20);const j=burst*(.45+.55*sh);put(f,head[Math.min(3,Math.floor(j*3.990))],57,230,-.10-burst*.06+Math.sin(t*11)*.007*burst,49,72);f.restore();
  const q=f.createLinearGradient(0,404,0,430);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(1,'#000');f.globalCompositeOperation='destination-out';f.fillStyle=q;f.fillRect(0,404,400,36);f.globalCompositeOperation='source-over'}})();

const v=document.createElement('canvas'),fx=document.createElement('canvas'),box=document.createElement('div');box.className='live';box.append(v,fx);
const shoot=!!window.__shoot,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;let f=null,g=null,U={},dead=false,name='',raf=0,last=0,t0=0,flash=0,seen=true,bits=[],n=0,since=0,held=0;const sky=[];
v.addEventListener('webglcontextlost',e=>{e.preventDefault();dead=true;stop()});
function ready(){if(g)return true;if(dead)return false;f=fx.getContext('2d');g=v.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power',preserveDrawingBuffer:shoot});if(!g){dead=true;return false}
  const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));return x},pr=g.createProgram();
  try{g.attachShader(pr,sh(g.VERTEX_SHADER,VS));g.attachShader(pr,sh(g.FRAGMENT_SHADER,FS));g.linkProgram(pr);g.useProgram(pr)}catch(e){dead=true;g=null;if(shoot)throw e;return false}
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const a=g.getAttribLocation(pr,'a');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
  for(const k of['C','D','t','cloud','rays','fogA','flash','wind','hor','disc','dark','L','s0','s1','s2','lc','fogc','cl'])U[k]=g.getUniformLocation(pr,k);
  for(let i=0;i<2;i++){g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,g.createTexture());for(const[k,x]of[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,k,x)}g.uniform1i(U.C,0);g.uniform1i(U.D,1);return true}
function over(t){const k=fx.width/400,s=LOOK[name];f.setTransform(k,0,0,k,0,0);f.clearRect(0,0,400,430);const gold='';
  if(s.fx==='stars'){if(!sky.length){const q=rng(77);for(let i=0;i<620;i++){const m=i<330,x=q()*400,y=m?300-x*.62+(q()+q()+q()-1.5)*70:q()*300;sky.push([x,y,.35+q()*q()*1.5*(m?.7:1),q()*7,q()])}}for(const[x,y,r,p,b]of sky){if(y<0||y>322)continue;f.fillStyle=`rgba(${b>.8?'255,226,190':'222,234,255'},${(.35+.5*b)*(.75+.25*Math.sin(t*1.6+p))*Math.min(1,(330-y)/70)})`;f.beginPath();f.arc(x,y,r,0,7);f.fill()}}
  if(ALIVE[s.fx]){ALIVE[s.fx](f,t);if(s.fx!=='shine')return}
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
const frame=()=>{const w=box.clientWidth,r=Math.min(devicePixelRatio||1,2);if(w)paint(Math.round(w*r),Math.round(w*1.075*r),((held||performance.now())-t0)/1000+6)};
// Thirty pictures a second at most. A phone that cannot manage about twelve keeps the still picture instead.
function loop(now){raf=requestAnimationFrame(loop);if(now-last<32)return;if(now-last<400){since+=now-last;if(++n===40&&since>3300&&!window.__slowok){dead=true;return stop()}}last=now;frame()}
const run=()=>{cancelAnimationFrame(raf);if(box.isConnected&&seen&&!document.hidden){if(held)return frame();n=since=0;raf=requestAnimationFrame(loop)}};
new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting;run()}).observe(box);document.addEventListener('visibilitychange',run);
function stop(){cancelAnimationFrame(raf);box.classList.remove('on');box.remove()}
const hold=on=>{if(on===!!held)return;if(on)held=performance.now();else{t0+=performance.now()-held;held=0}run()};
return{hold,start(el,id,still=false){if(calm||!LOOK[id]||!ready())return false;hold(false);if(name!==id){load(id);t0=performance.now()}if(still)held=performance.now();if(box.parentNode!==el){box.classList.remove('on');el.append(box)}seen=true;frame();box.offsetWidth;box.classList.add('on');run();return true},stop,get on(){return box.isConnected?name:''},get dead(){return dead},ids:()=>Object.keys(LOOK),say:id=>LOOK[id].say,
  still(id,w=800){if(!ready())return'';load(id);paint(w,Math.round(w*1.075),6);const c=document.createElement('canvas');c.width=v.width;c.height=v.height;const x=c.getContext('2d');x.drawImage(v,0,0);x.drawImage(fx,0,0);return c.toDataURL('image/webp',.84)}}})();
// A picture can also be a short silent film. It lies over the still like a scene does, loops, and stops for the same reasons.
// It is loaded whole first, so it plays without a connection the next time. If the phone will not play it, the still picture stays.
window.Film=(F=>{const CLIPS={fireonly:'art/GEN.15.mp4'},url={};let v=null,id='',held=false,seen=true;
const sync=()=>{if(!v?.isConnected)return;if(held||!seen||document.hidden)return v.pause();const x=v;x.play().then(()=>{if(x===v&&!held)x.classList.add('on')}).catch(e=>{if(x===v&&e.name==='NotAllowedError')off()})};
const eye=new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting;sync()});document.addEventListener('visibilitychange',sync);
const off=()=>{if(!v)return;const x=v;v=null;id='';eye.unobserve(x);x.pause();x.remove();x.removeAttribute('src');x.load()};
const get=k=>url[k]??=fetch(CLIPS[k]).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>URL.createObjectURL(new Blob([b],{type:'video/mp4'}))).catch(e=>{delete url[k];throw e});
return Object.create(F,{start:{value(el,k,still=false){if(!CLIPS[k]){off();return F.start(el,k,still)}if(matchMedia('(prefers-reduced-motion:reduce)').matches)return false;F.stop();held=still;if(v&&id===k&&v.parentNode===el){sync();return true}
  off();const x=v=document.createElement('video');id=k;seen=true;x.className='live';x.muted=x.loop=x.playsInline=true;for(const a of['muted','playsinline','disablepictureinpicture','disableremoteplayback'])x.setAttribute(a,'');x.setAttribute('aria-hidden','true');x.tabIndex=-1;x.style.cssText='pointer-events:none;object-fit:cover';el.append(x);eye.observe(x);
  get(k).then(u=>{if(x!==v)return;x.src=u;sync()}).catch(()=>{if(x===v)off()});return true}},
hold:{value(on){held=on;if(v)sync();F.hold(on)}},stop:{value(){off();F.stop()}},on:{get:()=>v?id:F.on}})})(window.Film);
