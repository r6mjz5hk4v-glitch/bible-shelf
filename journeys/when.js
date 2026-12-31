/* ---------- which words move the pieces ---------- */
// For each scene: [from these words, to these words (or for so many seconds, or at the scene's own pace), where the clock then stands].
// '@ham' is the moment the first piece in the scene reaches Ham. Between two entries everyone waits where they are.
const WHEN={
'11:27–28; Acts 7:2–3':[['11:27',,2]],
'11:31–32':[['11:31 and they set out','11:32 and he died',1],['11:32 and he died',,2]],
'12:1–7':[['12:1',5,.03],['12:4 So Abram departed','12:6 And at that time',.9],['12:7',2,1],['12:7 So Abram built',,2]],
'12:8–9':[['12:8','12:8 and pitched his tent',.3],['12:8 There he built','12:8 and he called',.52],['12:9',,1]],
'12:10–20':[['12:10 So Abram went down','12:11 he said to',.95],['12:14 So when Abram',2,1]],
'13:1–9':[['13:1 So Abram went up','13:3 his tent had formerly',1]],
'13:10–18':[['13:11 set out toward','13:12 toward Sodom',.48],['13:18 So Abram moved','13:18 where he built',1],['13:18 where he built',,2]],
'14:1–4':[['14:1','14:4',.4],['14:4','14:4 but in the',.8],['14:4 but in the',,2]],
'14:5':[['14:5 Chedorlaomer and the',9,1]],
'14:5–7':[['14:5 the Zuzites','14:5 the Emites','@ham'],['14:5 the Emites','14:6 and the Horites','@kiriathaim'],['14:6 and the Horites','14:6 as far as','@seir'],['14:6 as far as','14:7','@elparan'],['14:7 to invade','14:7 and they conquered','@kadeshb'],['14:7 as well as',,1]],
'14:8–12':[['14:8 marched out','14:9',.27],['14:9','14:10',.5],['14:10 and as the kings','14:10 but the survivors',.68],['14:10 but the survivors','14:11',.72],['14:11 and they went','14:12 since Lot',1]],
'14:13–16':[['14:13 Then an escapee','14:13 Now Abram was',.15],['14:14 he mobilized','14:15 Abram divided',.64],['14:15 Abram divided','14:15 pursuing them',.75],['14:15 pursuing them','14:16 as well as',1]],
'14:17–24':[['14:17 After Abram returned','14:17 that is',.45],['14:18 brought out bread',2.5,.62],['14:24 Eshcol',,1]],
'15':[['15:1',,2]],
'16':[['16:6 so harshly that','16:7 spring along the',.45],['16:7 spring along the',1.5,.57],['16:14 Therefore the well','16:15 and Abram gave',1]],
'17':[['17:1',,2]],
'18':[['18:1',4,.18],['18:10 Then the LORD said',2.6,.42],['18:22 And the two men','18:23 Will You really',1]],
'19':[['19:16 And they led','19:17 Run for your',.15],['19:22 Hurry','19:24',.43],['19:24 the LORD rained','19:26 and she became',.76],['19:30 Lot and his','19:30 they lived in',1]],
'20':[['20:1 Now Abraham','20:1 and settled between','@kadesh'],['20:1 and settled between','20:2 So Abimelech',1]],
'21:1–8, 22–34':[['21:22 At that time','21:23 that you will',1]],
'21:9–21':[['21:14 and sent her','21:15 she left the',.45],['21:20 and he grew','21:21 his mother got',1]],
'22:1–18':[['22:3 and set out','22:4 and saw the',.55],['22:6 and the two','22:9 the place God',.96],['22:9 Abraham built the','22:10',1.65],['22:13 So he went',,2]],
'22:19':[['22:19 and they got',,1]],
'23':[['23:1','23:2 in the land',1],['23:2 in the land',,2]],
'24:1–60':[['24:10 and departed with','24:11 near the well',1]],
'24:61–67':[['24:61 Then Rebekah','24:63 he saw the',1]],
'25:1–10':[['25:7','25:8 and died',.8],['25:8 and died',,2]],
'25:11–34':[['25:11 God blessed','25:12 whom Hagar',1]],
'26:1–17':[['26:1 And Isaac went','26:2 and said',1]],
'26:18–33':[['26:22 He moved on','26:22 and they did',.33],['26:23 From there',,.67],['26:25 So Isaac built','26:25 His servants also',.82],['26:26 Abimelech came',,1]],
'27':[['27:1',,2]],
'28':[['28:10','28:11 because the sun',1],['28:12 And Jacob had',3,1.25],['28:18 and he set',,2]],
'29':[['29:1','29:2 because the sheep',1]],
'30':[['30:1',,2]],
'31':[['31:18 and he drove','31:19',.12],['31:21 So he fled','31:22',.36],['31:23 So he took','31:25 camped there',1],['31:45 So Jacob picked','31:46 and there by',1.75],['31:54',,2]],
'32':[['32:1 Jacob also went','32:2 So he named',.46],['32:22 During the night','32:23 along with all',.97],['32:24 and there a',2,1]],
'33:1–15':[['33:1 saw Esau coming','33:4 and embraced him',1]],
'33:16–20':[['33:16 Esau started','33:17 where he built',.42],['33:18 After Jacob had','33:18 and he camped',1],['33:20 There he set',,2]],
'34':[['34:1',3,.6],['34:26 They killed Hamor',,2]],
'35:1–15':[['35:5 As they set','35:6 in the land',1],['35:7 There Jacob built','35:7 because it was',1.42],['35:8 and was buried',3,1.6],['35:14 So Jacob set',5,1.88],['35:15',,2]],
'35:16–27':[['35:16 Later, they set','35:16 and her labor',.42],['35:18 And with her','35:19',.57],['35:20 Jacob set up','35:20 it marks',.65],['35:21 Israel again set','35:22',.8],['35:27 Jacob returned',,1]],
'35:28–36:8':[['35:28','35:29 Then he breathed',.42],['35:29 Then he breathed','35:29 And his sons',.6],['36:6 and he moved','36:8 settled in the',1]],
'37:1–24':[['37:12 Some time later','37:13 Get ready',.3],['37:14 So he sent','37:15 a man found',.68],['37:17 So Joseph set','37:18',1]],
'37:25–36':[['37:25 they looked up','37:26',.23],['37:28 to the Ishmaelites','37:31',.66],['37:36 Meanwhile the Midianites',,1]],
'39–41':[['39:1',5,.55],['41:41 I hereby place','41:43 with men calling',1.2],['41:43 with men calling',,2]],
'42':[['42:3','42:6 Now Joseph was',.47],['42:26 and they loaded','42:29 in the land',1]],
'43–44':[['43:15 So the men','43:16 When Joseph saw',1]],
'45':[['45:24 Then Joseph sent','45:25 in the land',1]],
'46:1–4':[['46:1','46:1 he offered',1]],
'46:5–47:12':[['46:5 Then Jacob departed','46:28 Now Jacob had',.63],['46:28 When Jacob’s family','46:29 to meet his',1]]};
// Two scenes share one verse, so each reads its half of it.
const HALF='14:5 and defeated the',HALVES={'14:5':[,HALF],'14:5–7':[HALF]};
const RANGE=STEPS.map(s=>{ // what each scene reads: [chapter, first verse, last verse], 0 for the last verse of the chapter
  const o=[];let c=0;for(const p of s.r.replace('Genesis ','').split(';')[0].split(', ')){
    const[,ca,a,cz,z]=/^(?:(\d+):)?(\d+)(?:–(?:(\d+):)?(\d+))?$/.exec(p).map(x=>+x||0);
    if(!ca&&!c)for(let k=a;k<=(z||a);k++)o.push([k,1,0]);
    else{c=ca||c;const end=cz||c;for(let k=c;k<=end;k++)o.push([k,k===c?a:1,k===end?z||a:0]);c=end}}
  return o});
const SPLIT=t=>t.split(/\s+/).filter(Boolean),PLAIN=x=>x.replace(/[^\p{L}\p{N}]/gu,'').toLowerCase();
// Where words stand in a chapter as it was recorded: three words of heading, then the verses. '14:4 but in the' finds that phrase.
const BOOK={};
function chapterOf(G,c){return BOOK[c]??=(()=>{let n=3;const v=[],w=[];for(const t of G[c-1]){v.push(n);const k=SPLIT(t);w.push(k);n+=k.length}return{v,w,n}})()}
function wordAt(G,ref){const[,c,v,say]=/^(\d+):(\d+)\s*(.*)$/.exec(ref),B=chapterOf(G,+c),k=B.w[v-1];if(!say)return{c:+c,n:B.v[v-1]};
  const l=SPLIT(say).map(PLAIN),w=k.flatMap(x=>[PLAIN(x)]);for(let i=0;i+l.length<=w.length;i++)if(l.every((x,q)=>w[i+q]===x))return{c:+c,n:B.v[v-1]+i};return null}
