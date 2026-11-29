/* ===================================================== OF!İŞ v2 ===================================================== */
const $=id=>document.getElementById(id);
const TAU=Math.PI*2, clamp=(v,a,b)=>v<a?a:v>b?b:v, pick=a=>a[Math.floor(Math.random()*a.length)];
const T_END=900;
const clockStr=t=>{const m=540+Math.floor(540*clamp(t,0,T_END)/T_END);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
function seeded(s){return ()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};}

/* ---------------- extra sprites ---------------- */
function mk(w,h,fn){const b=new Buf(w,h);b.ox=0;b.oy=0;fn(b);b.outline(C.ol);return {n:toCanvas(b),w:toCanvas(b,'white'),k:toCanvas(b,'black')};}
const SP={};
SP.wa=[0,1].map(f=>mk(16,15,b=>{const y=f;blob(b,1,1+y,13,9,'#25d366');b.r(2,10+y,2,1,'#25d366');b.s(2,11+y,'#25d366');b.r(5,3+y,4,2,'#e23a5a');b.s(6,2+y,'#e23a5a');b.s(7,5+y,'#1f8a4c');b.s(7,6+y,'#1f8a4c');b.s(10,4+y,'#fff');b.s(12,4+y,'#fff');b.s(10,6+y,'#fff');}));
SP.mail=[0,1].map(f=>mk(18,13,b=>{const wy=f?2:5;b.r(0,wy,3,2,'#cfe6ff');b.r(15,wy,3,2,'#cfe6ff');b.r(3,3,12,8,'#f7f7f2');line(b,3,3,9,7,'#b9bec8');line(b,14,3,9,7,'#b9bec8');b.s(5,9,'#ff4d5e');b.s(6,9,'#ff4d5e');b.s(7,9,'#ff4d5e');b.s(7,5,'#15171c');b.s(11,5,'#15171c');}));
SP.cal=[0,1].map(f=>mk(16,19,b=>{b.r(4+f,15,2,3,'#15171c');b.r(10-f,15,2,3,'#15171c');b.r(2,4,12,11,'#f7f7f2');b.r(2,4,12,3,'#ff4d5e');b.r(4,2,1,3,'#2a2d36');b.r(11,2,1,3,'#2a2d36');b.s(4,8,'#15171c');b.s(5,9,'#15171c');b.s(11,8,'#15171c');b.s(10,9,'#15171c');b.r(5,11,6,2,'#3a1a1a');b.s(6,11,'#fff');b.s(8,11,'#fff');b.s(10,11,'#fff');}));
/* ofis dekoru (IT şirketi, Ataşehir 24. kat "Kartal Yuvası"). Hepsi SP → Phaser atlasına da gider. */
SP.pdesk=[mk(36,24,b=>{b.r(0,10,36,8,'#c9b79a');b.r(0,10,36,1,'#e0d2b8');b.r(0,18,36,3,'#9c876a');b.r(1,21,2,3,'#5b5560');b.r(33,21,2,3,'#5b5560');
  b.r(4,1,13,9,'#14161b');b.r(5,2,11,6,'#0f2a1f');b.r(6,3,5,1,'#5be0a3');b.r(7,4,7,1,'#ffd84d');b.r(7,5,4,1,'#5be0a3');b.r(6,6,6,1,'#9fd8ff');b.r(9,9,3,2,'#2a2d36');
  b.r(19,1,13,9,'#14161b');b.r(20,2,11,6,'#2a3550');b.r(21,3,3,4,'#ff5d73');b.r(25,3,3,4,'#ffd84d');b.r(29,3,2,4,'#5be0a3');b.r(24,9,3,2,'#2a2d36');
  b.s(17,2,'#ffd84d');b.s(3,3,'#ffd84d');b.r(10,12,12,2,'#2a2d36');b.r(11,12,10,1,'#4a4f5c');b.r(24,12,2,2,'#e7eaf0');b.r(29,11,3,3,'#ff5d8f');b.s(32,12,'#ff5d8f');})];
SP.pchair=[mk(12,14,b=>{b.r(2,0,8,7,'#2a2d36');b.r(3,1,6,5,'#3a3f4b');b.r(1,7,10,3,'#2a2d36');b.r(5,10,2,2,'#5b5560');b.r(1,12,10,1,'#5b5560');b.s(1,13,'#15171c');b.s(10,13,'#15171c');b.s(5,13,'#15171c');})];
SP.prack=[0,1].map(f=>mk(14,28,b=>{b.r(0,0,14,28,'#1c1f27');b.r(1,1,12,25,'#2a2e3a');for(let y=2,k=0;y<22;y+=4,k++){b.r(2,y,10,3,'#3a3f4b');b.r(3,y+1,5,1,'#22252e');b.s(10,y+1,(k+f)%3?'#5be0a3':'#1f3a2c');b.s(11,y+1,(k+f)%2?'#ffd84d':'#ff5d73');}
  for(let x=1;x<13;x+=2){b.s(x,24,'#ffd84d');b.s(x+1,24,'#15171c');}b.r(1,26,12,1,'#14161b');}));
SP.pboard=[mk(30,22,b=>{b.r(0,0,30,18,'#e7eaf0');b.r(0,17,30,1,'#8e96a3');b.r(10,2,1,15,'#c3c9d2');b.r(20,2,1,15,'#c3c9d2');b.r(2,2,6,1,'#2f6bff');b.r(12,2,6,1,'#ffb020');b.r(22,2,6,1,'#5be0a3');
  for(const [x,y,c] of [[2,4,'#ffd84d'],[5,4,'#ff8095'],[2,7,'#ffd84d'],[5,7,'#9fd8ff'],[2,10,'#ff8095'],[5,10,'#ffd84d'],[2,13,'#ffd84d'],[5,13,'#ffd84d'],[12,4,'#ffd84d'],[15,4,'#ff8095'],[12,7,'#9fd8ff'],[22,4,'#5be0a3']])b.r(x,y,2,2,c);
  b.r(3,18,1,4,'#5b5560');b.r(26,18,1,4,'#5b5560');})];
SP.pplant=[mk(12,20,b=>{b.r(3,14,6,6,'#d9d4c7');b.r(3,14,6,1,'#b9b3a3');b.r(1,6,4,5,'#2e8555');b.r(7,5,4,6,'#2e8555');b.r(4,1,4,8,'#3fa66b');b.r(2,9,8,5,'#3fa66b');b.s(5,2,'#7ad19a');b.s(8,6,'#7ad19a');b.s(2,7,'#7ad19a');})];
SP.pcooler=[mk(10,24,b=>{b.r(2,0,6,8,'#9fd8ff');b.r(2,3,6,5,'#6fc2ff');b.r(3,1,1,6,'#e0f4ff');b.r(1,8,8,16,'#e7eaf0');b.r(7,8,2,16,'#c3c9d2');b.s(3,11,'#2f6bff');b.s(6,11,'#ff5d73');b.r(2,13,6,1,'#8e96a3');b.r(3,12,2,1,'#ffffff');})];
SP.pcoffee=[mk(12,16,b=>{b.r(1,2,10,14,'#2a2d36');b.r(0,0,12,3,'#4a4f5c');b.r(2,3,8,3,'#14161b');b.s(3,4,'#ff5d73');b.s(5,4,'#5be0a3');b.r(5,7,2,2,'#8e96a3');b.r(4,11,4,3,'#ffffff');b.r(2,14,8,1,'#5b5560');b.r(7,8,4,2,'#ffd84d');})];
SP.pbean=[mk(16,11,b=>{blob(b,0,2,16,9,'#ff5d73');b.r(1,8,14,2,'#c43a52');b.r(5,3,6,2,'#ff8095');b.s(3,3,'#ffb3c0');})];
SP.pprinter=[mk(18,16,b=>{b.r(0,4,18,10,'#d6d8de');b.r(1,2,16,3,'#e7eaf0');b.r(12,5,5,2,'#14161b');b.s(13,5,'#ff5d73');b.r(3,0,12,3,'#ffffff');b.r(5,9,6,2,'#ffffff');b.s(7,8,'#ffffff');b.s(9,8,'#ffffff');b.r(0,14,18,2,'#8e96a3');})];
SP.psign=[mk(40,22,b=>{b.r(0,0,40,16,'#1e2540');b.r(0,0,40,1,'#e6b422');b.r(0,15,40,1,'#e6b422');b.r(0,0,1,16,'#e6b422');b.r(39,0,1,16,'#e6b422');
  const G='#e6b422';b.r(8,6,3,5,G);b.r(9,4,2,2,G);b.s(11,5,'#ff9a3c');line(b,8,7,2,4,G,2);line(b,10,7,16,4,G,2);b.s(1,2,G);b.s(3,2,G);b.s(17,2,G);b.s(15,2,G);b.r(2,6,2,1,G);b.r(15,6,2,1,G);b.r(8,11,3,2,G);b.s(7,13,G);b.s(11,13,G);
  let x=22;for(const m of ['111001111100111','101101111001001']){for(let i=0;i<15;i++)if(m[i]==='1')b.r(x+(i%3)*2,3+Math.floor(i/3)*2,2,2,'#ffffff');x+=8;}
  b.r(4,16,2,6,'#5b5560');b.r(34,16,2,6,'#5b5560');})];
SP.hbub=[mk(13,10,b=>{b.r(1,0,11,6,'#ffffff');b.r(0,1,13,4,'#ffffff');b.s(3,6,'#ffffff');b.s(2,7,'#ffffff');b.s(3,3,'#2c3e66');b.s(6,3,'#2c3e66');b.s(9,3,'#2c3e66');})];
SP.bot=[0,1].map(f=>mk(16,12,b=>{b.r(2,9,3,2,'#26232c');b.r(11,9,3,2,'#26232c');blob(b,1,3,14,7,'#5b6577');b.r(3,3,10,2,'#7a8497');b.r(6,5,4,2,f?'#4fd3ff':'#bff1ff');b.s(0,3+f,'#5b6577');b.s(15,4-f,'#5b6577');b.s(8,1,'#4fd3ff');b.s(8,2,'#7a8497');}));
/* AI Ajan Bedo: a corporate chatbot that became a colleague. Body = speech bubble, eyes = screen pixels, mouth = typing dots, loading-spinner halo, tie + badge, mouse-cursor hands. */
function bedo(b,f,angry){
  const y=[0,1,1,0][f], body=angry?'#ffd6de':'#eeeaff', sh=angry?'#f09aab':'#c9c1f5', hi='#ffffff', eye=angry?'#ff2d55':'#2fd0ff', dim=angry?'#7a2a3a':'#7c76b0';
  // loading spinner halo (one segment lit, rotating)
  const ring=[[0,-3],[2,-2],[3,0],[2,2],[0,3],[-2,2],[-3,0],[-2,-2]];
  ring.forEach(([dx,dy],i)=>b.s(20+dx,4+dy+y,(i===(f*2)%8||i===(f*2+1)%8)?eye:dim));
  // speech-bubble body + tail
  blob(b,7,10+y,26,17,body);b.r(8,23+y,24,3,sh);b.r(8,11+y,10,1,hi);b.s(8,12+y,hi);
  b.r(10,27+y,4,1,body);b.r(9,28+y,3,1,body);b.s(8,29+y,body);
  // screen-face panel
  b.r(11,13+y,18,10,angry?'#2a0f18':'#1b1d3a');
  if(angry){line(b,13,15+y,16,17+y,eye);line(b,26,15+y,23,17+y,eye);b.r(14,18+y,3,2,eye);b.r(23,18+y,3,2,eye);
    for(let i=0;i<5;i++)b.s(15+i*2,21+y-(i%2),eye);}
  else{const blink=f===3;
    if(blink){b.r(14,17+y,3,1,eye);b.r(23,17+y,3,1,eye);}else{b.r(14,15+y,3,4,eye);b.r(23,15+y,3,4,eye);b.s(14,15+y,hi);b.s(23,15+y,hi);}
    for(let i=0;i<3;i++)b.r(17+i*2,21+y-((f%3)===i?1:0),1,1,'#9be8ff');}
  // tie hanging under the bubble
  b.r(19,27+y,3,1,'#16224a');b.r(19,28+y,3,1,'#2f6bff');b.r(20,29+y,2,3,'#2f6bff');b.s(20,32+y,'#2f6bff');b.s(21,32+y,'#1f4fc7');
  // badge clipped on the bubble
  b.r(29,18+y,4,5,'#ffffff');b.r(29,18+y,4,1,'#2f6bff');b.s(30,20+y,'#2f6bff');b.s(31,21+y,'#9aa6b8');
  // mouse-cursor hands
  const hy=[0,-1,0,1][f];
  const cur=(x,yy,m)=>{const P=[[0,0],[0,1],[1,1],[0,2],[1,2],[2,2],[0,3],[1,3],[2,3],[3,3],[0,4],[1,4],[0,5],[2,5]];P.forEach(([px_,py_])=>b.s(x+m*px_,yy+py_,'#ffffff'));};
  cur(2,14+y+hy,1);cur(37,14+y-hy,-1);
  // data trail under the hover
  const bits=angry?['#ff2d55','#ff8fa3']:['#5be0a3','#2fd0ff'];
  for(let i=0;i<4;i++){const xx=14+i*4+((f+i)%2),yy=33+((f+i*3)%4);b.s(xx,yy,bits[i%2]);}
  if(angry){for(let i=0;i<3;i++){const ry=12+i*5+y;b.r(5+(f+i)%3,ry,4,1,'#2fd0ff');b.r(31-(f+i)%3,ry+2,4,1,'#ff2d55');}}
}
SP.bedo=[0,1,2,3].map(f=>mk(41,38,b=>bedo(b,f,false)));SP.bedoA=[0,1,2,3].map(f=>mk(41,38,b=>bedo(b,f,true)));
SP.cay=[mk(9,12,b=>{b.r(0,10,9,1,'#f7f7f2');b.r(1,11,7,1,'#c9c9c9');b.r(2,2,5,1,'#f0d9c0');b.r(2,3,5,2,'#c0392b');b.r(3,5,3,2,'#c0392b');b.r(2,7,5,3,'#a93226');b.s(3,3,'#ff9a7a');})];
SP.simit=[mk(11,11,b=>{blob(b,1,1,9,9,'#c77d3a');b.r(4,4,3,3,null);b.s(3,2,'#fff1d6');b.s(7,3,'#fff1d6');b.s(2,6,'#fff1d6');b.s(8,7,'#fff1d6');b.s(5,8,'#fff1d6');})];
SP.zarf=[mk(13,9,b=>{b.r(0,0,13,9,'#e6b422');line(b,0,0,6,5,'#b8891a');line(b,12,0,6,5,'#b8891a');b.r(5,6,3,2,'#fff3c4');})];
SP.mailpick=[mk(12,9,b=>{b.r(0,0,12,9,'#2f6bff');line(b,0,0,6,5,'#cfe0ff');line(b,11,0,6,5,'#cfe0ff');})];
SP.atas=[mk(7,4,b=>{b.r(0,0,7,1,'#d6dde7');b.r(0,3,7,1,'#d6dde7');b.s(0,1,'#d6dde7');b.s(0,2,'#d6dde7');b.s(6,1,'#d6dde7');b.r(2,2,4,1,'#d6dde7');})];
SP.postit=[mk(8,8,b=>{b.r(0,0,8,8,'#ffe14d');b.r(1,2,5,1,'#c9a800');b.r(1,4,4,1,'#c9a800');b.s(7,7,'#e0c22f');b.s(6,7,'#e0c22f');b.s(7,6,'#e0c22f');})];
SP.latte=[mk(5,8,b=>{b.r(0,2,5,6,'#9c6038');b.r(0,2,5,1,'#ecd6b6');b.r(0,1,5,1,'#fff');b.s(2,0,'#3fa66b');})];
SP.weekend=[mk(9,9,b=>{b.r(0,0,9,9,'#ff5d73');b.r(4,1,1,4,'#fff');b.r(4,6,1,2,'#fff');})];
SP.prompt=[mk(5,5,b=>{b.r(0,0,5,5,'#4fd3ff');b.r(1,1,3,3,'#bff1ff');})];
SP.tray=[mk(12,3,b=>{b.r(0,1,12,1,'#b9bec8');b.r(2,0,2,1,'#c0392b');b.r(7,0,2,1,'#e9c46a');})];
function pers(b,p,o){const y=p.bob||0;
  leg(b,13+p.lb[0],25,p.lb[1],o.pantsS||o.pants,o.shoe,C.dark,5);leg(b,17+p.la[0],25,p.la[1],o.pants,o.shoe,C.dark,5);
  line(b,13,17+y,12,23+y,o.jacketS,2);b.r(11,24+y,2,2,o.skin);
  b.r(12,16+y,8,9,o.jacket);b.r(12,16+y,1,9,o.jacketS);if(o.shirt)b.r(15,16+y,2,3,o.shirt);if(o.tie)b.r(15,17+y,2,5,o.tie);
  if(o.apron){b.r(13,19+y,7,6,'#f4f1ea');b.s(13,18+y,'#f4f1ea');b.s(19,18+y,'#f4f1ea');}
  if(o.hold==='tray'){line(b,18,17+y,21,21+y,o.jacket,2);b.r(19,21+y,10,1,'#b9bec8');b.r(20,18+y,2,3,'#c0392b');b.r(24,18+y,2,3,'#c0392b');b.s(20,17+y,'#f0d9c0');b.s(24,17+y,'#f0d9c0');b.r(22,21+y,2,2,o.skin);}
  else if(o.hold==='note'){line(b,18,17+y,21,20+y,o.jacket,2);b.r(21,16+y,4,5,'#ffd84d');b.r(22,17+y,2,1,'#8a6d00');b.r(21,20+y,2,2,o.skin);}
  else if(o.hold==='phone'){line(b,18,17+y,20,12+y,o.jacket,2);b.r(19,8+y,2,5,'#111');b.s(19,9+y,'#4fd3ff');b.r(20,12+y,2,2,o.skin);}
  else if(o.hold==='mug'){line(b,18,17+y,21,21+y,o.jacket,2);b.r(21,17+y,4,4,'#f4f1ea');b.s(25,18+y,'#f4f1ea');b.s(25,19+y,'#f4f1ea');b.r(22,18+y,2,1,'#c0392b');b.r(21,21+y,2,2,o.skin);}
  else if(o.hold==='bulb'){line(b,18,17+y,22,10+y,o.jacket,2);blob(b,21,1+y,6,6,'#ffe14d');b.s(22,2+y,'#fffbe0');b.r(22,7+y,4,2,'#9aa6b8');b.r(22,9+y,2,2,o.skin);}
  else if(o.hold==='env'){line(b,18,17+y,21,20+y,o.jacket,2);b.r(20,16+y,6,4,'#f7f7f2');b.s(21,17+y,'#c9c9c9');b.s(24,17+y,'#c9c9c9');b.s(22,18+y,'#e23a5a');b.s(23,18+y,'#e23a5a');b.r(20,20+y,2,2,o.skin);}
  else if(o.hold==='laptop'){line(b,18,17+y,21,21+y,o.jacket,2);b.r(19,20+y,9,1,'#9aa6b8');b.r(21,14+y,6,6,'#3a3f52');b.r(22,15+y,4,4,'#6fc2ff');b.s(22,15+y,'#fff');b.r(20,21+y,2,1,o.skin);}
  else{line(b,18,17+y,19,23+y,o.jacket,2);b.r(19,24+y,2,2,o.skin);}
  const hx=11,hy=4+y;blob(b,hx,hy,11,11,o.skin);b.r(hx+2,hy+10,7,1,o.skinS);
  if(o.hair==='net'){blob(b,hx,hy-1,11,4,'#f4f1ea');b.s(hx+3,hy,'#c9c9c9');b.s(hx+6,hy,'#c9c9c9');b.s(hx+8,hy+1,'#c9c9c9');}
  else if(o.hair==='bald'){b.r(hx,hy+2,2,4,o.hairC);b.s(hx+3,hy+1,'#fff3e0');}
  else{blob(b,hx,hy-1,11,4,o.hairC);b.r(hx,hy,3,5,o.hairC);if(o.hair==='bun')blob(b,hx-1,hy-4,5,5,o.hairC);if(o.hair==='slick')b.r(hx+2,hy-1,8,1,'#5a3a2a');}
  b.r(hx+3,hy+5,2,2,o.skinS);
  if(o.eyes==='shades'){b.r(hx+5,hy+4,6,2,'#0b0b0d');}else if(o.eyes==='glasses'){b.r(hx+4,hy+4,7,1,'#1b1724');b.s(hx+5,hy+5,C.dark);b.s(hx+8,hy+5,C.dark);b.s(hx+4,hy+5,'#1b1724');b.s(hx+7,hy+5,'#1b1724');}else if(o.eyes==='zombie'){b.r(hx+7,hy+4,3,3,C.eyeW);b.s(hx+8,hy+5,C.pupil);b.r(hx+5,hy+4,2,2,C.eyeW);}else{b.s(hx+8,hy+5,C.dark);b.s(hx+5,hy+5,C.dark);}
  if(o.must)b.r(hx+7,hy+7,4,1,o.must);
  if(o.smile)b.r(hx+7,hy+8,3,1,C.lip);else b.r(hx+7,hy+8,2,1,C.mouth);
}
function buildPers(key,o){SP[key]=walkLegs.map(w=>{const b=new Buf();pers(b,{la:w[0],lb:w[1],bob:w[2]},o);b.outline(C.ol);return {n:toCanvas(b),w:toCanvas(b,'white'),k:toCanvas(b,'black'),big:1};});}
buildPers('murat',{skin:C.skin,skinS:C.skinS,jacket:'#2c3e6b',jacketS:'#223055',pants:'#2a2f3a',shoe:C.dark,apron:1,hold:'tray',hairC:'#8b8b93',must:'#5a5a60',smile:1});
buildPers('gm',{skin:'#e2b08c',skinS:'#c4916d',jacket:'#141418',jacketS:'#0a0a0c',shirt:'#fff',tie:'#e6b422',pants:'#141418',shoe:'#000',hairC:'#d4d4d4',eyes:'shades'});
buildPers('dakika',{skin:C.skin,skinS:C.skinS,jacket:'#2f8f83',jacketS:'#226b62',shirt:'#fff',pants:'#3a3f4a',shoe:C.dark,hold:'note',hairC:'#6b3f2a',smile:1});
buildPers('kuyruk',{skin:C.zskin,skinS:C.zskinS,jacket:'#f4f1ea',jacketS:'#c9c9c9',pants:'#5c6270',shoe:C.dark,hold:'tray',hair:'net',eyes:'zombie'});
buildPers('guard',{skin:'#e2b08c',skinS:'#c4916d',jacket:'#1f2a44',jacketS:'#151d30',shirt:'#a9c6e8',pants:'#1f2a44',shoe:'#000',hairC:'#1d1a22',must:'#1d1a22'});
SP.kseg=walkLegs.map(w=>{const b=new Buf();zombie(b,{la:w[0],lb:w[1],bob:w[2]});b.r(20,13,12,1,'#b9bec8');b.r(22,12,2,1,'#c0392b');b.r(27,12,2,1,'#e9c46a');b.outline(C.ol);return {n:toCanvas(b),w:toCanvas(b,'white'),k:toCanvas(b,'black'),big:1};});
/* --- v2.4 new cast: Torpilli, Kıdemli, Fikir Hırsızı, Hediye Parası, 17:55 Müdürü, Onay Zinciri, Çan Eğrisi --- */
buildPers('torpilli',{skin:'#f0c39e',skinS:'#d9a27a',jacket:'#6b4fb8',jacketS:'#523b94',shirt:'#fff',tie:'#e6b422',pants:'#3a2d66',shoe:'#000',hold:'phone',hairC:'#2a1a12',hair:'slick',eyes:'shades',smile:1});
buildPers('kidemli',{skin:C.zskin,skinS:C.zskinS,jacket:'#7a5a3a',jacketS:'#5e4329',shirt:'#e9e4d6',pants:'#4a4a52',shoe:C.dark,hold:'mug',hairC:'#c9c9cf',eyes:'glasses',must:'#9a9aa2'});
buildPers('fikir',{skin:C.skin,skinS:C.skinS,jacket:'#2f8f5a',jacketS:'#226b43',shirt:'#fff',pants:'#2a2f3a',shoe:C.dark,hold:'bulb',hairC:'#d48a2a',eyes:'zombie',smile:1});
buildPers('hediye',{skin:C.skin,skinS:C.skinS,jacket:'#e07aa8',jacketS:'#b85e88',shirt:'#fff',pants:'#3a3346',shoe:'#7a2a4a',hold:'env',hairC:'#6b3f2a',hair:'bun',smile:1});
buildPers('m55',{skin:'#e2b08c',skinS:'#c4916d',jacket:'#e9eef7',jacketS:'#c3ccd9',tie:'#c0392b',pants:'#2a2f3a',shoe:'#000',hold:'laptop',hairC:'#3a3a42',hair:'bald',must:'#3a3a42'});
SP.onay=[0,1].map(f=>mk(15,16,b=>{b.r(3+f,13,2,3,C.dark);b.r(10-f,13,2,3,C.dark);b.r(1,1,6,2,'#d9b064');b.r(1,2,13,11,'#e6c27a');b.r(1,2,13,1,'#f2d79a');b.r(3,5,9,1,'#fff');b.r(3,7,6,1,'#fff');
  blob(b,8,7,5,5,'#d63a52');b.s(10,9,'#ffd6dc');b.s(4,10,C.dark);b.s(6,10,C.dark);b.r(4,12,3,1,'#8a5a2a');b.s(0,6+f,'#e6c27a');b.s(14,7-f,'#e6c27a');}));
function canSpr(b,f){const y=[0,1,1,0][f],bell=x=>Math.round(25*Math.exp(-(((x-23)/7.2)**2)))+2;
  b.r(10+(f%2)*2,31,3,3,C.dark);b.r(31-(f%2)*2,31,3,3,C.dark);
  for(let x=4;x<43;x++){const h=bell(x);const c=Math.abs(x-23)<5?'#ffd84d':x<23?(x<15?'#ff5d73':'#ff9f6b'):(x>31?'#5be0a3':'#9fe0b8');b.r(x,30+y-h,1,h,c);if(h>4)b.s(x,30+y-h,'#ffffff');}
  for(const gx of [15,19,27,31])for(let yy=31+y-bell(gx);yy<30+y;yy+=2)b.s(gx,yy,'#00000030');
  b.r(2,30+y,42,1,'#e9e4d6');b.s(2,29+y,'#e9e4d6');b.s(43,29+y,'#e9e4d6');
  b.r(19,10+y,3,3,'#fff');b.r(25,10+y,3,3,'#fff');b.s(20+(f>1?1:0),11+y,C.dark);b.s(26+(f>1?1:0),11+y,C.dark);line(b,18,8+y,21,9+y,C.dark);line(b,28,8+y,25,9+y,C.dark);
  b.r(21,15+y,5,1,C.dark);b.s(20,14+y,C.dark);b.s(26,14+y,C.dark);
  b.r(22,17+y,3,1,'#16224a');b.r(22,18+y,3,5,'#2f6bff');b.s(23,23+y,'#2f6bff');
  const ay=[0,-1,0,1][f];line(b,12,22+y,7,16+y+ay,'#ff5d73');b.r(1,10+y+ay,7,8,'#c9a06a');b.r(2,9+y+ay,5,1,'#9aa6b8');b.r(2,12+y+ay,5,1,'#fff');b.r(2,14+y+ay,4,1,'#fff');b.r(2,16+y+ay,3,1,'#ff5d73');
  line(b,34,22+y,39,16+y-ay,'#5be0a3');b.r(39,10+y-ay,1,7,'#2f6bff');b.s(39,9+y-ay,'#ffd84d');}
SP.can=[0,1,2,3].map(f=>mk(46,36,b=>canSpr(b,f)));
const letter=(b,pat,c)=>{for(let i=0;i<15;i++)if(pat[i]==='1')b.s(2+(i%3),2+Math.floor(i/3),c);};
SP.gradeD=[mk(7,9,b=>{b.r(0,0,7,9,'#ff5d73');letter(b,'110101101101110','#fff');})];
SP.gradeC=[mk(7,9,b=>{b.r(0,0,7,9,'#ff9f6b');letter(b,'111100100100111','#fff');})];
SP.kv=[mk(7,5,b=>{b.r(0,0,7,5,'#f7f7f2');b.r(1,1,3,1,'#2f6bff');b.r(1,3,5,1,'#9aa6b8');})];
SP.altinkv=[mk(7,5,b=>{b.r(0,0,7,5,'#ffd84d');b.r(1,1,3,1,'#8a6d00');b.r(1,3,5,1,'#fff3c4');})];
SP.yaka=[mk(6,8,b=>{b.r(2,0,2,1,'#2f6bff');b.r(0,1,6,7,'#f7f7f2');b.r(0,1,6,2,'#2f6bff');b.r(1,4,2,3,'#c4916d');b.s(4,4,'#9aa6b8');b.s(4,6,'#9aa6b8');})];
SP.vip=[mk(6,8,b=>{b.r(2,0,2,1,'#141418');b.r(0,1,6,7,'#1b1724');b.r(0,1,6,2,'#e6b422');b.r(1,4,2,3,'#e2b08c');b.s(4,4,'#e6b422');})];
SP.lipost=[mk(11,11,b=>{b.r(0,0,11,11,'#0a66c2');b.r(2,4,1,5,'#fff');b.s(2,2,'#fff');b.r(4,4,1,5,'#fff');b.r(5,4,3,1,'#fff');b.r(8,5,1,4,'#fff');})];
/* tiny 3x5 digit font for scenes */
const DIG={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001001001001','8':'111101111101111','9':'111101111001111',':':'000010000010000'};
function digits(g,str,x,y,c,s=1){g.fillStyle=c;for(const ch of str){const m=DIG[ch];if(m)for(let i=0;i<15;i++)if(m[i]==='1')g.fillRect(x+(i%3)*s,y+Math.floor(i/3)*s,s,s);x+=4*s;}}

/* ---------------- audio ---------------- */
let AC=null,muted=false,pc=0;const lastS={};
try{muted=localStorage.getItem('of_mute')==='1';}catch(e){}
function initAudio(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();}
function tone(f,t0,d,type,v,f2){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t0);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t0+d);g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g);g.connect(AC.destination);o.start(t0);o.stop(t0+d+.02);}
function sfx(n){if(muted||!AC||AC.state!=='running')return;const now=AC.currentTime,lim={zap:.1,laser:.15,hit:.06,pick:.035,hurt:.3,boom:.08,pickup:.1,swing:.12}[n];if(lim){if(now-(lastS[n]||0)<lim)return;lastS[n]=now;}
  switch(n){case 'hit':tone(220+Math.random()*80,now,.05,'square',.02,110);break;case 'pick':pc=(pc+1)%14;tone(660+pc*45,now,.06,'sine',.04);break;
  case 'hurt':tone(160,now,.18,'sawtooth',.045,70);break;case 'boom':tone(120,now,.22,'triangle',.08,40);break;case 'swing':tone(500,now,.08,'triangle',.04,180);break;
  case 'lvl':[523,659,784,1047].forEach((f,i)=>tone(f,now+i*.07,.16,'triangle',.07));break;case 'evo':[392,523,659,784,1047,1319].forEach((f,i)=>tone(f,now+i*.08,.25,'triangle',.08));break;
  case 'boss':tone(98,now,.6,'sawtooth',.05,65);tone(147,now,.6,'sawtooth',.035,98);break;case 'pickup':tone(880,now,.12,'sine',.07,1320);break;case 'zap':tone(1200,now,.07,'square',.025,300);tone(900,now+.04,.06,'square',.02,240);break;case 'laser':tone(1800,now,.25,'sine',.025,1500);break;
  case 'win':[523,659,784,1047,1319].forEach((f,i)=>tone(f,now+i*.1,.3,'triangle',.08));break;case 'lose':[392,330,262,196].forEach((f,i)=>tone(f,now+i*.14,.3,'triangle',.07));break;}}

/* ---------------- canvas / camera ---------------- */
const cv=$('cv'),ctx=cv.getContext('2d'),low=document.createElement('canvas'),lg=low.getContext('2d');
let W=0,H=0,DPR=1,K=3,LW=160,LH=300;
function resize(){DPR=Math.min(window.devicePixelRatio||1,3);W=innerWidth;H=innerHeight;K=Math.max(2,Math.round(H*DPR/370));LW=Math.ceil(W*DPR/K);LH=Math.ceil(H*DPR/K);
  cv.width=LW*K;cv.height=LH*K;cv.style.width=(LW*K/DPR)+'px';cv.style.height=(LH*K/DPR)+'px';low.width=LW;low.height=LH;}
window.addEventListener('resize',resize);resize();

/* ---------------- data ---------------- */
const PERSONA={
  pinar:{lakap:'Ice Latte Pınar',name:'Pınar · yeni mezun (23)',spr:'pinar',hp:90,spd:62,start:'latte',xpMul:1.2,dmgTaken:.9,
    txt:'Hızlı, kırılgan. Başlangıç: Ice Latte. +%20 XP, hasarın %10\'unu fark etmez.',q:'"Bu toplantı neden mail değil?"'},
  mahmut:{lakap:'EYT Mahmut',name:'Mahmut · emekli, geri dönen (52)',spr:'mahmut',hp:125,spd:52,start:'faks',xpMul:1,dmgTaken:.85,revive:1,
    txt:'Yavaş, sağlam. Başlangıç: Faks Makinesi. Bir kez ölmez: "Ben emekliyim, beni kim kovacak?"',q:'"Bizim zamanımızda faks vardı evladım."'},
  ibo:{lakap:'Gedikli İbo',name:'İbrahim · kıdemli yazılımcı (41)',spr:'ibo',hp:110,spd:54,start:'legacy',xpMul:1,dmgTaken:.95,cdMul:.9,
    txt:'Orta hızlı, dayanıklı. Başlangıç: Legacy Kod. Silahları %10 daha sık çalışır: sistemi o yazdı.',q:'"Ona dokunmayın. Neden çalıştığını ben de bilmiyorum."'},
  serkan:{lakap:'Hallederiz Serkan',name:'Serkan · danışman, 3. yıl (27)',spr:'serkan',hp:90,spd:66,start:'kartvizit',start2:'hallederiz',xpMul:1.1,dmgTaken:1,magnet:1.4,
    txt:'Hızlı, kırılgan. Başlangıç: Kartvizit + "Hallederiz" (yalnızca onda). Puanları %40 uzaktan kapar, +%10 XP.',q:'"Abi sen hiç dert etme, hallederiz."'},
};
const WD={
  latte:{name:'Ice Latte',icon:'🧋',desc:['En yakın düşmana latte fırlatır, buzlar etrafa saçılır.','Hasar artar, daha sık.','+1 bardak.','Sıçrama alanı büyür.','+1 bardak, en yüksek hasar.'],
    dmg:[12,15,19,24,30],cd:[1.1,1,.9,.8,.7],n:[1,1,2,2,3],r:[14,15,17,19,22]},
  faks:{name:'Faks Makinesi',icon:'📠',desc:['Cızırtılı faks sesi halka halka yayılır: yakar, geri iter, kısa sersemletir.','Hasar artar.','Halka genişler.','Daha sık çeker.','"Kâğıt sıkıştı." Herkes sıkıştı.'],
    dmg:[9,12,15,19,24],cd:[1.5,1.4,1.3,1.15,1],r:[34,37,41,45,50],push:[110,115,120,130,140],stun:[.1,.1,.15,.15,.25]},
  legacy:{name:'Legacy Kod',icon:'🍝',desc:['Ayak izine spagetti kod bırakır: basan takılır, yavaşlar, hasar alır.','Hasar artar.','Kod alanı büyür.','Kod daha uzun yaşar. Hep yaşar.','İki yama birden. Kimse dokunamaz, sen de.'],
    dmg:[4,5,6,8,10],cd:[1.1,1,.95,.9,.8],r:[18,20,23,25,28],life:[3,3.5,4,4.5,5],n:[1,1,1,1,2]},
  hallederiz:{name:'"Hallederiz"',icon:'🤝',only:'serkan',desc:['En yakına söz balonu fırlatır, isabette patlar. %20 ihtimalle "sonra bakarız" olur.','Hasar artar.','+1 balon.','Patlama büyür, daha sık.','+1 balon. Söz verdi, bir kısmını tuttu.'],
    dmg:[14,17,21,26,32],cd:[1.4,1.3,1.2,1.1,.95],n:[1,1,2,2,3],r:[16,18,20,22,26]},
  atas:{name:'Ataş Tabancası',icon:'📎',desc:['En yakın düşmana ataş atar.','+1 ataş.','Ataşlar 2 düşmanı deler.','+1 ataş, daha hızlı.','3 düşmanı deler.'],
    dmg:[8,10,12,15,18],cd:[.7,.62,.55,.48,.4],n:[1,2,2,3,3],pierce:[1,1,2,2,3]},
  cay:{name:'İnce Belli Çay',icon:'🫖',desc:['Etrafına sıcak çay saçar, yakındakileri haşlar.','Alan ve hasar büyür.','Alan ve hasar büyür.','Alan ve hasar büyür.','Tavşan kanı: en geniş alan.'],
    dmg:[3,4,6,8,10],r:[24,28,32,36,42]},
  postit:{name:'Post-it Yörüngesi',icon:'🗒️',desc:['Etrafında dönen post-it\'ler.','+1 post-it.','Daha hızlı döner.','+1 post-it.','+1 post-it, en yüksek hız.'],
    dmg:[7,9,11,13,16],n:[2,3,3,4,5],r:[22,24,26,28,30],sp:[3,3.2,3.6,3.9,4.3]},
  kase:{name:'Kaşe Damgası',icon:'🔴',desc:['Rastgele düşmana "RED" damgası basar, sersemletir.','+1 damga.','Alan büyür.','+1 damga.','En büyük damga, 1,5 sn sersemletme.'],
    dmg:[18,22,28,34,42],cd:[2.4,2.2,2,1.8,1.6],n:[1,2,2,3,3],r:[14,15,18,20,24],stun:[1,1,1.1,1.2,1.5]},
  kart:{name:'Yaka Kartı Kırbacı',icon:'🪪',desc:['Yaka kartını kırbaç gibi savurur, önündeki hattı vurur.','Hasar artar.','Arkasına da savurur.','Menzil uzar.','En sert savuruş. Kart artık okutulmuyor, vuruyor.'],
    dmg:[14,18,22,27,34],cd:[1.3,1.2,1.1,1,.9],r:[44,48,50,56,62],back:[0,0,1,1,1]},
  kartvizit:{name:'Kartvizit',icon:'📇',desc:['Rastgele yönlere kartvizit fırlatır, düşmanları deler.','+1 kartvizit.','Daha sert.','+1 kartvizit.','+1 kartvizit. Kimse aramadı ama hepsi yaralandı.'],
    dmg:[9,10,13,15,18],cd:[1.2,1.15,1.05,1,.9],n:[2,3,3,4,5],pierce:[2,2,2,3,3]},
  excel:{name:'Excel Makrosu',icon:'📊',desc:['Düşmandan düşmana sıçrayan makro: 3 hedef.','+1 sıçrama.','Hasar artar.','+1 sıçrama, daha sık.','+2 sıçrama. #DEĞER! hatası artık bir silah.'],
    dmg:[10,11,14,16,20],cd:[1.6,1.5,1.45,1.3,1.2],j:[3,4,4,5,7]},
  lazer:{name:'Sunum Lazeri',icon:'🎯',desc:['En yakın düşmana lazer tutar: "Bu slayda dikkat."','Hasar artar.','Işın uzar, kalınlaşır.','Daha sık.','İki ışın. Kimse slayta bakmıyordu zaten.'],
    dmg:[5,6,7,8,10],cd:[2,1.9,1.7,1.5,1.35],len:[120,125,140,145,160],w:[4,4,6,6,7],n:[1,1,1,1,2]},
  post:{name:'LinkedIn Postu',icon:'📣',desc:['En kalabalık noktaya "Heyecanla duyuruyorum" postu atar; patlar.','Alan büyür.','+1 post.','Hasar artar.','+1 post. Etkileşim patlaması.'],
    dmg:[20,24,28,34,40],cd:[3,2.8,2.6,2.4,2.1],n:[1,1,2,2,3],r:[26,30,32,34,38]},
  semaver:{name:'SEMAVER',icon:'♨️',evo:1,desc:['Dev çay alanı, içindeki herkes yavaşlar.'],dmg:[14],r:[60]},
  vipkart:{name:'YÖNETİCİ KARTI',icon:'💳',evo:1,base:'kart',spr:'vip',desc:['Tüm katlara erişim: iki yöne dev savuruş, vurduğunu sersemletir.'],dmg:[52],cd:[.8],r:[86],back:[1],stun:.4},
  altinkv:{name:'ALTIN KARTVİZİT',icon:'✨',evo:1,base:'kartvizit',desc:['Bumerang gibi geri döner, her şeyi deler. "Biz sizi ararız."'],dmg:[24],cd:[.9],n:[6],pierce:[999],boom:1},
  pivot:{name:'PİVOT TABLO',icon:'🧮',evo:1,base:'excel',desc:['Makro tüm ofise yayılır: 14 sıçrama, durmaksızın.'],dmg:[24],cd:[.75],j:[14]},
  projeksiyon:{name:'PROJEKSİYON',icon:'📽️',evo:1,base:'lazer',desc:['Üç geniş ışın. Toplantı odası değil, tüm kat aydınlanıyor.'],dmg:[12],cd:[1.1],len:[190],w:[12],n:[3]},
  viral:{name:'VİRAL POST',icon:'🚀',evo:1,base:'post',desc:['Her post üç yeniden paylaşım doğurur. Algoritma seni seviyor.'],dmg:[44],cd:[1.9],n:[3],r:[44],viral:1},
};
const EVOS=[{w:'cay',p:'tepsi',to:'semaver',txt:'Murat Bey\'in tepsisi ve ince belli çay birleşti.'},{w:'kart',p:'terfi',to:'vipkart',txt:'Terfi hırsı yaka kartına işledi. Artık tüm kapılar açılıyor.'},
  {w:'kartvizit',p:'ayakkabi',to:'altinkv',txt:'Kartvizitler geri dönüyor. Senin aramaların asla dönmedi ama olsun.'},{w:'excel',p:'espresso',to:'pivot',txt:'Çift espresso ile makro uyumayı bıraktı.'},
  {w:'lazer',p:'monitor',to:'projeksiyon',txt:'Geniş monitör projeksiyona bağlandı. Herkes ekranını görüyor.'},{w:'post',p:'linkedin',to:'viral',txt:'Ağın büyüdü, postun viral oldu. "Agree?"'}];

const PD={
  espresso:{name:'Çift Espresso',icon:'☕',desc:'Tüm silahlar %8 daha sık çalışır. (Excel ile evrimleşir)'},
  ayakkabi:{name:'Rahat Ayakkabı',icon:'👟',desc:'Hareket hızı %10 artar. (Kartvizit ile evrimleşir)'},
  tepsi:{name:'Murat Bey\'in Tepsisi',icon:'🍵',desc:'Saniyede 0,3 can yenilersin. (Çay ile evrimleşir)'},
  linkedin:{name:'LinkedIn Ağı',icon:'🤝',desc:'Puanları %35 daha uzaktan toplarsın. (LinkedIn Postu ile evrimleşir)'},
  monitor:{name:'Geniş Monitör',icon:'🖥️',desc:'Silah alanları %12 büyür. (Sunum Lazeri ile evrimleşir)'},
  terfi:{name:'Terfi Hırsı',icon:'📈',desc:'Tüm hasar %12 artar. (Yaka Kartı ile evrimleşir)'},
};
const ED={
  zombie:{hp:12,spd:16,dmg:8,r:7,xp:1,spr:'zombie'},
  yalaka:{hp:7,spd:24,dmg:5,r:6,xp:1,spr:'yalaka'},
  wa:{hp:8,spd:21,dmg:5,r:6,xp:1,spr:'wa',wob:1},
  mail:{hp:9,spd:31,dmg:6,r:6,xp:2,spr:'mail',wob:1},
  cal:{hp:40,spd:13,dmg:12,r:8,xp:4,spr:'cal'},
  dakika:{hp:22,spd:22,dmg:3,r:7,xp:3,spr:'dakika',freeze:1},
  bot:{hp:14,spd:30,dmg:4,r:6,xp:2,spr:'bot',thief:1},
  kseg:{hp:55,spd:0,dmg:8,r:7,xp:2,spr:'kseg',seg:1},
  torpilli:{hp:30,spd:20,dmg:9,r:7,xp:4,spr:'torpilli',armor:.4},
  kidemli:{hp:90,spd:8,dmg:10,r:8,xp:6,spr:'kidemli',aura:34},
  fikir:{hp:16,spd:34,dmg:4,r:6,xp:3,spr:'fikir',thief:1,flee:1},
  onay:{hp:28,spd:22,dmg:7,r:6,xp:2,spr:'onay'},
  hediye:{hp:26,spd:40,dmg:0,r:7,xp:5,spr:'hediye',collect:1},
  can:{hp:1800,spd:14,dmg:16,r:14,xp:90,spr:'can',boss:1,sc:1.2,name:'ÇAN EĞRİSİ'},
  m55:{hp:900,spd:26,dmg:12,r:8,xp:60,spr:'m55',boss:1,sc:1.3,name:'17:55 MÜDÜRÜ'},
  kuyruk:{hp:500,spd:17,dmg:16,r:11,xp:40,spr:'kuyruk',boss:1,sc:1.5,name:'YEMEKHANE KUYRUĞU'},
  bedo:{hp:3500,spd:16,dmg:14,r:13,xp:80,spr:'bedo',boss:1,sc:1.25,name:'AI AJAN BEDO'},
  gm:{hp:5000,spd:20,dmg:20,r:11,xp:120,spr:'gm',boss:1,sc:1.6,name:'GENEL MÜDÜR'},
};
const SAY={
  zombie:['Bir toplantı daha…','Mail attım, görmedin mi?','Pazartesi…','Sistemde görünmüyor.','Kahve… kahve…','Bu iş acil mi?','Excel dondu.','Bilginize.'],
  yalaka:['Müdürüm, çok haklısınız!','Harika fikir müdürüm!','Kravatınız çok şık!','Ben de tam onu diyecektim!','Siz bilirsiniz efendim.','Vizyonunuz muhteşem.'],
  wa:['Günaydın 🌹','Hayırlı cumalar 🌷','Tatlı getiren var mı?','Doğum günün kutlu olsun!!!','Bu linke tıklayın.'],
  mail:['RE: RE: FW: RE:','Herkese yanıtla!','Listeden çıkarın beni!','+1','Bilginize.'],
  cal:['5 dk sürecek.','Bu bir mail olabilirdi.','Ekranımı görüyor musunuz?','Sesim geliyor mu?','Bir senkron yapalım.'],
  dakika:['Bir dakikan var mı?','Çok kısa, söz.','Hızlıca bir şey soracağım.','Müsait misin?'],
  torpilli:['Dayım genel müdür yardımcısı.','Ben mülakata girmedim, sohbet ettik.','Bu proje bana verildi, sorgulamayın.','Babam arayacak birazdan.'],
  kidemli:['Biz bu işi böyle yapıyoruz.','Ben bu şirketin demirbaşıyım.','2003\'te de denedik, olmadı.','O prosedür bende, kimseye vermem.','Emekliliğime 11 ay var.'],
  fikir:['Aslında bu benim fikrimdi.','Toplantıda ben söyledim bunu.','Sunuma adımı da ekledim.','"Biz" diyelim, olur mu?'],
  onay:['İmza lazım.','Bir üst onaya gidiyor.','Islak imza olsun.','Müdür izinde, onay yok.','Paraf atar mısın?'],
  hediye:['Ayşe Hanım\'ın doğum günü!','Kişi başı 200 TL, IBAN attım.','Hediye seçildi bile: kupa.','Herkes verdi, bir sen kaldın.'],
  can:['Herkes ortalama olacak.','%20 kotası dolmadı.','Bu sene kimse üstün değil.','Dağılım zorunludur.','Hedefler revize edildi.'],
  m55:['Çıkmadan önce kısa bir şey…','Yarına değil, bugüne lazım.','5 dakikalık iş.','Sen zaten çıkıyordun, değil mi?'],
  bot:['Bu görevi otomatikleştirdim.','İşinizi devraldım.','Verimlilik %40 arttı.'],
  kuyruk:['Bugün kuru fasulye var!','Sıra bende!','Pilav bitmesin!'],
  bedo:['Ben Bedo, yeni dijital çalışanınız.','Bu işi 3 saniyede yaptım.','Prompt\'unuzu netleştirir misiniz?','Maaş istemiyorum, sadece GPU.'],
  gm:['Cuma 17:30\'da kısa bir toplantı.','Hafta sonu bir bakarsınız.','Bu gece lazım!','Hedeflerin %140\'ı nerede?'],
};
const LOSE={
  zombie:'Plaza zombileri seni de aralarına aldı. Pazartesi sendromu kalıcı oldu.',yalaka:'Yalakalar etrafını sardı. Artık sen de "Harika fikir müdürüm!" diyorsun.',
  wa:'Departman grubunda 412 okunmamış "Günaydın" mesajı. Telefonun ve sen aynı anda kapandınız.',mail:'Reply-all yağmurunun altında kaldın. Gelen kutun 9.999+.',
  cal:'Toplantı odasına sürüklendin. Kimse seni bir daha görmedi.',dakika:'"Bir dakikan var mı?" diye başladı. Üç saat sürdü. Hâlâ sürüyor.',
  bot:'Otomasyon botu işini devraldı. Pozisyonun "verimlilik" kapsamında kaldırıldı.',kseg:'Yemekhane kuyruğunda ezildin. Kuru fasulye bitti.',kuyruk:'Yemekhane kuyruğunda ezildin. Kuru fasulye bitti.',torpilli:'Torpilli seni ezip geçti. Yerine dayısının oğlu alındı.',kidemli:'Kıdemli seni prosedüre boğdu. "Biz bu işi böyle yapıyoruz."',
  fikir:'Fikir hırsızı son fikrini de aldı. Sunumda teşekkür bile etmedi.',onay:'Onay zinciri sana yedi imza attırdı. Sekizincisi istifa dilekçesiydi.',hediye:'Hediye parası toplayan son kuruşunu da aldı. Kupa çok güzelmiş.',
  m55:'17:55 Müdürü "kısa bir şey" dedi. Saat 03:00, hâlâ ofistesin.',can:'Çan Eğrisi seni %20\'lik dilime yerleştirdi. Performans: "Geliştirilmeli". Ertesi gün: "Fesih".',gradeD:'Çan Eğrisi seni %20\'lik dilime yerleştirdi. Performans: "Geliştirilmeli". Ertesi gün: "Fesih".',gradeC:'Çan Eğrisi seni %20\'lik dilime yerleştirdi. Performans: "Geliştirilmeli". Ertesi gün: "Fesih".',
  bedo:'Bedo senin yerine çalışmaya başladı. Daha hızlı, daha ucuz ve hiç izin almıyor.',gm:'Genel Müdür "hafta sonu bakarsın" dedi. Baktın.',weekend:'"Hafta sonu bir bakarsın" maili seni buldu.',prompt:'Bedo\'nun prompt yağmuruna yakalandın.'
};
const REPLY={
  pinar:{zombie:['Bu toplantı neden mail değil?','Bunu LinkedIn\'e yazmam lazım.','Kariyer hedefim bu değildi.','Siz de mi MT programındandınız?'],
    yalaka:['Müdür burada değil, rahat ol.','Bu kadar onay Excel\'de bile yok.','Terfi istiyorum ama böyle değil.'],
    wa:['Grubu 2027\'ye kadar sessize aldım.','Gül emojisi enflasyona dahil mi?','Günaydın\'a günaydın yazan da siz.'],
    mail:['Reply-all\'a reply-all yapmayacağım.','Spam klasörü sizi bekliyor.','Beni CC\'den çıkarın.'],
    cal:['Takvimimde boşluk yok, ruhumda da.','Kameram bozuk, sesim de.','Bu bir mail olabilirdi.'],
    dakika:['Dakikam yok ama latte\'m var.','Toplantı daveti atın.','Kulaklık taktım, duymuyorum.'],
    bot:['O puanlar benim staj kredim!','Senin prompt\'unu da ben yazdım.'],
    kuyruk:['Ben diyetteyim zaten.','Pilav için zombileşilir mi? Evet.'],
    bedo:['Bedo, ben senin eğitim verinim.','Seni IT\'ye şikayet edeceğim.','Sen de mi staj yapıyorsun?'],
    gm:['Hafta sonu Kapadokya\'dayım, çekmiyor.','%140 mı? Ben %20 zammı bekliyorum.'],
    torpilli:['Benim dayım yok, dayanağım da.','LinkedIn bağlantın dayın mı?'],kidemli:['Sizin prosedürünüz benden yaşlı.','Bu Excel\'in sürümü 97.'],
    fikir:['O fikir Notion\'umda tarihli.','Sunuma "kaynak" yazdım, bak.'],onay:['DocuSign diye bir şey var.','Dijital imza 2004\'te çıktı.'],
    hediye:['Kupa mı? Yine mi kupa?','Stajyer maaşından mı?'],can:['Ben ortalamanın altında doğmadım ki!','Çan eğrisi mi, çan sesi mi?'],m55:['Benim mesaim 17:54\'te bitti.','Takvimimde "çıkış" bloğu var.']},
  mahmut:{zombie:['Bizim zamanımızda toplantı yoktu, çay vardı.','Kalk evladım, bir çay iç.','Bu sendromu 30 yıl önce atlattım.'],
    yalaka:['Müdür emekli olunca kime yağ çekeceksin?','Dalkavukluk da emek ister, helal.','Ben de müdürü severdim. Sonra müdür oldum.'],
    wa:['Gözlüğüm yok, okumadım.','Bu grubu kim kurdu? Ben kurmadım.','Günaydın. Tamam mı? Günaydın.'],
    mail:['Faks olsa bu kadar kopya çıkmazdı.','Kapatıp açtım, geçmedi.'],
    cal:['Ben duvar takvimine bakarım.','1994\'ten beri toplantıya geç kalıyorum.'],
    dakika:['Dakikam yok evladım, emekliliğim var.','Senin bir dakikan 45 dakika.'],
    bot:['Beni de otomatikleştirecekti, EYT çıktı.'],
    kuyruk:['Ben SSK kuyruğundan geliyorum.','Pilavın yanına cacık var mı?'],
    bedo:['Evladım sen fiş kesebiliyor musun?','Seni prize takan da benim yaşımda biri.','Çay demlemeyi biliyor musun?'],
    gm:['Ben senin babanla çalıştım.','Hafta sonu torunla parktayım.'],
    torpilli:['Senin dayını ben işe aldım evladım.'],kidemli:['Ben senden kıdemliyim, otur.','2003\'te ben de oradaydım. Olmadı çünkü sen vardın.'],
    fikir:['Fikir benim, hırsızlık senin.'],onay:['Biz kaşeyle hallederdik.'],hediye:['30 yıldır hediye parası veriyorum, bir kere almadım.'],
    can:['Ben 30 yıldır "beklentiyi karşılıyor"um.'],m55:['Ben 17:30\'da paltomu giydim zaten.']},
  ibo:{zombie:['Ben de böyleydim. Sonra kahve makinesini tamir ettim.'],yalaka:['Övgüyle bug kapanmıyor.'],wa:['Bildirimleri kapattım. 2014\'te.'],mail:['Spam klasörüne kural yazdım. Sen de girdin.'],
    cal:['Takvimim "derin çalışma" ile dolu. Yalan ama dolu.'],dakika:['Senin bir dakikan bir sprint sürüyor.'],bot:['Kaynak kodunu bilen biri var: ben.'],kuyruk:['Queue overflow. Kimse dinlemedi.'],
    bedo:['Seni eğiten veride benim kodum var.','Sen hallüsinasyon görüyorsun, ben 20 yıldır.'],gm:['Sistem çökünce beni arayacaksınız.'],torpilli:['Senin yetkini ben verdim. Geri de alırım.'],
    kidemli:['Senin yazdığın kodu hâlâ ben ayakta tutuyorum.'],fikir:['Git log yalan söylemez.'],onay:['Onaya ihtiyacım yok, prod şifresi bende.'],hediye:['Doğum günü botunu ben yazdım.'],
    can:['Dağılım normal değil, veri kirli.'],m55:['"Kısa bir şey" = hotfix. Biliyorum.']},
  serkan:{zombie:['Abi kendine gel, hallederiz.'],yalaka:['Amatör. Ben müdürün annesini tanıyorum.'],wa:['Grubu ben kurdum abi.'],mail:['Beni CC\'den çıkarma da ne yaparsan yap.'],
    cal:['O toplantıya yerime birini yollarım.'],dakika:['Dakikam yok abi, bağlantım var.'],bot:['Seni de müşteriye satarız.'],kuyruk:['Ben kuyruğa girmem, tanıdık var.'],
    bedo:['Seninle de bir projemiz olur.','Abi seni de faturaya yazarız.'],gm:['Abi geçen hafta beraber kahve içtik ya.'],torpilli:['Dayın kim? Ortak tanıdığımız çıkar.'],
    kidemli:['Abi tecrübe güzel ama hız lazım.'],fikir:['O fikir zaten benimdi, sunumda gördün.'],onay:['İmzayı ben alırım, sen bekleme.'],hediye:['Ben 50 koyarım, adımı başa yaz.'],
    can:['Ben zaten üst %10\'dayım, slaytta öyle.'],m55:['Kısa bir şey mi? Yarın sabah hallederiz.']}};
const QUIP={
  pinar:{boss:['Bu toplantıya kamera kapalı katılıyorum.','Bu seviye LinkedIn\'de yazmıyordu.'],low:['Şarjım %3, ruhum %1.','Bir mental health day hakkım var mı?'],
    lvl:['Terfi! LinkedIn\'e yazıyorum.','Unvan değişti, maaş aynı.','Junior\'dan junior plus\'a.'],cay:['Latte değil ama olur.','Teşekkürler Murat Bey!'],
    evo:['Evrim geçirdim, maaşım geçirmedi.','Upgrade! LinkedIn\'e "lifelong learner" yazıyorum.'],streak:['Bu performans değerlendirmede yazsın.','Bunun sertifikası var mı?']},
  mahmut:{boss:['Geldi bizim zamanın patronu.','Bunlardan çok gördüm evladım.'],low:['Tansiyon… çay… getirin.','Emekli maaşı buna değmez.'],
    lvl:['Terfi mi? Maaş da artıyor mu?','Bunu 1998\'de istemiştim.','Kıdem tazminatına sayılır mı?'],cay:['Murat sağ olsun.','İşte bu, tavşan kanı.'],
    evo:['İşte bu, gerçek teknoloji.','Biz bunu 1996\'da faksla yapıyorduk.'],streak:['Daha ısınıyorum.','Bizim zamanımızda buna mesai denirdi.']},
  ibo:{boss:['Bunu hangi stajyer deploy etti?','Bu boss değil, teknik borç.'],low:['Bellek sızıntısı. Bende.','Kernel panic. Ruhsal.'],
    lvl:['Terfi değil, unvan değişikliği. Maaş aynı.','Senior oldum. Junior maaşıyla.','Yeni yetki: daha çok toplantı.'],cay:['Murat Bey, tek çalışan servis sensin.','Çay: production-ready.'],
    evo:['Refactor ettim. Kimse fark etmeyecek.','Versiyon 2.0: aynı bug\'lar, daha hızlı.'],streak:['Bunu da otomatikleştirdim.','Bu hızda kimse kapatamaz. Kimse nasıl olduğunu da bilmiyor.']},
  serkan:{boss:['Abi bu da müşteri gibi, hallederiz.','Bunu tanıyorum, LinkedIn\'de bağlantımız var.'],low:['Sıkıntı yok… sıkıntı var abi.','Bir telefon açayım, birileri halletsin.'],
    lvl:['Unvanı LinkedIn\'e hemen yazıyorum.','Terfi! Müdürle bir kahve içtim, bitti.','Ben demiştim abi, hallederiz.'],cay:['Murat abi sağ olsun, bağlantımız sağlam.','Çay geldi, toplantı başlar.'],
    evo:['Upgrade! Faturaya ekleriz.','Danışman dokunuşu abi.'],streak:['Bu tempoda yıl sonu primini kopartırım.','Sayıyorum abi, hepsi KPI.']}};
// Duruma göre kahraman replikleri (kara ofis/IT mizahı, persona sesine göre). Anahtar = tetikleyici: start, hurt, crowd, idle, late, bossdown, simit, mail, zarf, ev_* (olay).
const QUIP_MORE={
  pinar:{start:['Günaydın. Ruhumu turnikede okuttum, geçmedi.','09:00. Asgari ücret, maksimum beklenti.','Kartal Yuvası. Kartal yok, yuva yok, mesai var.'],
    hurt:['Bu da performans primime yansımaz.','Mobbing değil, "yoğun dönem".','İK "aile gibiyiz" dedi. Haklı, kimse kimseyi seçmedi.'],
    crowd:['Açık ofis: herkes yakın, kimse faydalı değil.','Bu kalabalık toplantı değildir umarım.'],idle:['Çalışıyormuş gibi durmak da bir yetkinlik.','Durdum. Hayallerim de durdu.'],
    late:['17:30. Herkes meşgul görünme moduna geçti.','Son yarım saat. Müdürün aklına bir şey gelmesin.'],bossdown:['Bunu LinkedIn\'e "liderlik deneyimi" diye yazıyorum.','Kazandım. Maaşım yine aynı.'],
    simit:['Öğle yemeği bütçem: bu.','Simit. Kariyerimin en istikrarlı öğesi.'],mail:['Hepsini okundu yaptım. Hiçbirini okumadım.','Inbox sıfır. Ruh da sıfır.'],zarf:['İkramiye! Enflasyon şimdiden yedi.','Zarfta "teşekkürler" yazıyor. O kadar.'],
    ev_yalaka:['Yalakalık: zammın en kısa yolu.'],ev_wa:['Sessize aldım. Sessize alınamayan tek şey kira.'],ev_mail:['Reply-all\'a basan kovulsun, ben terfi alayım.'],ev_murat:['Bu şirketin tek insan kaynağı Murat Bey.'],
    ev_halka:['Bu kadar övgüyü performans görüşmemde görmedim.'],ev_toplanti:['Bu toplantı bir mail olabilirdi. Mail de olmayabilirdi.'],ev_fikir:['Fikrimi çaldılar. Maaşımı da çalsalar fark etmezdim.'],
    ev_dakika:['"Bir dakikan var mı" = akşamın gitti.'],ev_torpil:['Ben üç dil biliyorum, onun dayısı var. Dayı kazandı.'],ev_hediye:['Tanımadığım birinin doğum günü: maaşımın yüzde biri.'],
    ev_kidemli:['Kırk yıldır aynı yöntem, kırk yıldır aynı sonuç.'],ev_firtina:['Liste kendini çoğaltıyor. Maaşım çoğalmıyor.'],ev_onay:['Yedi imza. Bir Excel dosyası için.'],ev_bot:['Beni yapay zekâ değil, ondan ucuz stajyer kovacak.']},
  mahmut:{start:['Emekli oldum, maaş kiraya yetmedi, geri geldim. Plan buydu zaten.','Otuz yıl çalıştım. Ödülü: bir otuz yıl daha.','24. kat. Asansör bozuksa emekliliğim erken gelir.'],
    hurt:['Belim! İş kazası sayılır mı bu?','SGK bunu karşılamaz evladım.','Tansiyon 18\'e 11. Mesai 9\'a 6.'],
    crowd:['Bu kalabalığı en son SSK kuyruğunda gördüm.','Hepsi bana mı soracak? Sırayla evladım.'],idle:['Hareket etmiyorum, kıdemimi koruyorum.','Ben burada otururken bile tecrübe kazanıyorum.'],
    late:['En tehlikeli saat: müdür hatırlar.','Ceketimi giydim. Sandalyemi bırakmadım.'],bossdown:['Gördün mü evladım, kıdem bu.','Ben neler gördüm, bu ne ki.'],
    simit:['Simit, çay: Türk emeklisinin yakıtı.','Susamı halıya dökmeyin.'],mail:['Hepsi gelsin, hiçbirine bakmayacağım.','Eskiden mektup yazardık, cevap gelirdi.'],zarf:['Eskiden zarfın içinde para olurdu.','Açmadım. Açınca hayal kırıklığı başlıyor.'],
    ev_yalaka:['Bunlar "evet efendim" diye doğmuş.'],ev_wa:['Günaydın gülü atmazsam fark ediyorlar, iş yapmazsam etmiyorlar.'],ev_mail:['Faksın tek iyi yanı: kimse tüm şirkete faks çekemezdi.'],ev_murat:['Murat\'la bir tek biz kaldık. Bir de demlik.'],
    ev_halka:['Koltuğu seviyorlar evladım, müdürü değil.'],ev_toplanti:['Toplantı: saatlerce konuşup kimsenin karar vermediği tören.'],ev_fikir:['Fikrini söyleme evladım. Sunumunu yap, adını yaz.'],
    ev_dakika:['Bir dakika dediler, 1998\'de başladı.'],ev_torpil:['Torpil eskiden gizli olurdu. Edep vardı.'],ev_hediye:['Her ay biri doğuyor, maaş bir kere yatıyor.'],
    ev_kidemli:['Bunlar benim devrem. Hâlâ aynı yerdeler. Ben de.'],ev_firtina:['Bir yanıtla bütün şirket karıştı. Eskiden bunun için savaş gerekirdi.'],ev_onay:['Islak imza istemezler mi bir de?'],ev_bot:['Otomasyon dediler, beni otomatik emekli ettiler.']},
  ibo:{start:['Sunucuyu ben kurdum, şirketi üstüne kurdular.','Günaydın. Prod ayakta mı? Peki ya ben?','Bu şirketin dokümantasyonu benim kafam.'],
    hurt:['Hata bende değil, ortamda.','Bu bir bug değil, feature. Acıtan feature.','Kimse test yazmadı, sonuç ortada.'],
    crowd:['Hepsi aynı anda "bir şey soracaktım" diyor.','Load balancer yok, hepsi bana geliyor.'],idle:['Derleniyor. Ben de.','Kahvemi bekliyorum, kod da beni bekliyor.'],
    late:['Bu saat Cuma deploy\'u gibi kokuyor.','18:00\'de çıkarım. Hangi günün 18:00\'i, belli değil.'],bossdown:['Kapattım. Ticket\'ı da ben kapatırım.','Root cause: ben değilim.'],
    simit:['Simit: tek dependency\'si susam.','Öğle arası yok, simit var.'],mail:['Hepsine kural yazdım. Kural benim.','Toplu mail mi? Unsubscribe.'],zarf:['Prim mi? Bug bounty bile daha çok verir.','Zarf geldi. Teknik borçtan düşerler herhalde.'],
    ev_yalaka:['Bunlar kod yazmaz, kodu yazanı da övmez.'],ev_wa:['Grubun admini benim. Kapatma yetkim yok.'],ev_mail:['Mail sunucusunu ben kurdum. Pişmanım.'],ev_murat:['Murat Bey\'in uptime\'ı benden yüksek.'],
    ev_halka:['Çember: kimse çıkamıyor. Tıpkı legacy sistem.'],ev_toplanti:['Daily standup: 45 dakika ayakta oturma.'],ev_fikir:['Benim kodumu kendi PR\'ı diye açtılar.'],
    ev_dakika:['Bir dakika = bir sprint.'],ev_torpil:['Onların yetkisi admin, benimki read-only.'],ev_hediye:['Doğum günü listesi Excel\'de. Excel\'i ben yazdım.'],
    ev_kidemli:['Bunlar "hep böyle yaptık" diye commit atıyor.'],ev_firtina:['Mail loop. Ben demiştim, kimse dinlemedi.'],ev_onay:['Yedi onay. Bir satır kod için.'],ev_bot:['O botları ben yazdım. Şimdi beni optimize ediyorlar.']},
  serkan:{start:['Abi günaydın. Bugün hallederiz.','Sabah toplantısı mı? Hallederiz, sen gelme.','Kartal Yuvası\'na hoş geldin. Kartal benim.'],
    hurt:['Sıkıntı yok abi, sıkıntı yok.','Bunu raporda "öğrenim fırsatı" yazarız.','Acıdı ama müşteriye çaktırmayacağız.'],
    crowd:['Network bu abi, network.','Hepsini LinkedIn\'e eklerim, sonra hallederiz.'],idle:['Strateji geliştiriyorum. Gözüm kapalı.','Durmak değil bu, pozisyon almak.'],
    late:['17:45\'te "sabaha hallederiz" maili atıyorum.','Mesai bitiyor. Ben çoktan bitirmiştim.'],bossdown:['Hallettik abi. Ben dedim.','Bu başarıyı ekip olarak… yani ben.'],
    simit:['Simitle networking, en iyisi.','Yarısını yerim, yarısını müşteriye ikram ederim.'],mail:['Hepsine "konuyu sahiplendim" yazdım.','Toplu mail = toplu fırsat abi.'],zarf:['Zarf geldi abi. Biri bana borçlandı.','Bu ikramiye değil, komisyon.'],
    ev_yalaka:['Bunlar rakibim değil abi, amatörler.'],ev_wa:['Grupta herkese kalp attım. Bağlantı bu.'],ev_mail:['CC\'de olmak yeter abi, gerisi gelir.'],ev_murat:['Murat abi, sana da bir kartvizit.'],
    ev_halka:['Bu halkayı ben kursam komisyon alırdım.'],ev_toplanti:['Toplantıları severim, çalışmak zorunda kalmıyorsun.'],ev_fikir:['Çalmak değil abi, ilham almak.'],
    ev_dakika:['Dakikam yok abi ama sana var.'],ev_torpil:['Torpil değil abi, referans.'],ev_hediye:['Hediyeyi ben alırım, parayı sizden toplarım.'],
    ev_kidemli:['Kıdemliler yavaş abi. Ben sağdan geçerim.'],ev_firtina:['Fırtına mı? Ben buna görünürlük derim.'],ev_onay:['Yedi imza mı? Bir telefonla hallederiz.'],ev_bot:['Botlar rakip değil abi, slayt malzemesi.']}};
for(const k in QUIP_MORE)QUIP[k]=Object.assign(QUIP[k]||{},QUIP_MORE[k]);
// İşe alışma dönemi: ilk 240 oyun saniyesi (09:00→11:24) temas hasarı %40tan %100e, düşman doğma sıklığı da aynı oranda artar.
const EASE={t:240,from:.4};const ease=t=>Math.min(1,EASE.from+(1-EASE.from)*t/EASE.t);
const xpNeed=l=>Math.round(5+(l-1)*10+Math.pow(l-1,1.85));

/* ---------------- meta: save, days, upgrades, twists ---------------- */
const DAYS=['Pazartesi','Salı','Çarşamba','Perşembe','Cuma'];
const DAYRULE=[
  {id:'pzt',rule:'Normal gün.',line:'Anlatıcı: "Pazartesi, haftanın en dürüst günüdür. Kimse iyi olduğunu iddia etmez."'},
  {id:'sal',rule:'Metrobüs arızalı: ilk 2 saat %15 daha yavaşsın.',line:'Metrobüs Avcılar\'da arızalandı. 40 dakika yürüdün. Bacakların hâlâ Avcılar\'da.'},
  {id:'car',rule:'Kuru fasulye günü: Yemekhane Kuyruğu iki kat uzun.',line:'Yemekhane menüsü sızdı: kuru fasulye, pilav, cacık. Ofiste gerilim yüksek.'},
  {id:'per',rule:'İK eğitim günü: toplantı davetleri iki kat ve erken geliyor.',line:'İK bugün "Etkili İletişim" eğitimi düzenliyor. Katılım zorunlu, iletişim yok.'},
  {id:'cum',rule:'Cuma 17:30: Genel Müdür %50 daha güçlü. Kazanırsan çifte prim.',line:'Cuma. Herkes 17:30\'dan korkuyor. Kimse söylemiyor ama herkes biliyor.'},
];
const UPG={
  sigorta:{name:'Sağlık Sigortası',icon:'🩺',desc:'Maksimum can +10',max:5,base:60},
  yemek:{name:'Yemek Kartı',icon:'🍽️',desc:'Saniyede +0,1 can yenileme',max:5,base:70},
  yol:{name:'Yol Parası',icon:'🚌',desc:'Hareket hızı +%5',max:5,base:60},
  prim:{name:'Performans Primi',icon:'💰',desc:'Hasar +%6',max:5,base:80},
  kidem:{name:'Kıdem',icon:'🎖️',desc:'Alınan hasar -%4',max:5,base:80},
  premium:{name:'LinkedIn Premium',icon:'🔗',desc:'Puan toplama mesafesi +%12',max:5,base:50},
  reroll:{name:'Yeniden Değerlendir',icon:'🔄',desc:'Terfi kartlarını run başına +1 kez yenile',max:3,base:120},
  rapor:{name:'Raporlu Gün',icon:'🤒',desc:'Run başına bir kez %50 canla dirilme',max:1,base:300},
};
const TWISTS=[
  {id:'mudur',sc:'metro',meta:'18:45 · METROBÜS',t:'Müdürünle aynı kapıdan bindin. Anlatıcı: "İnsan cehennemi ateş sanar. Oysa cehennem, müdürünle Avcılar\'a kadar yapılan sohbettir."',next:'mudur',eff:'Yarın müdür seni tanıyor: yalakalar iki kat.'},
  {id:'maas',sc:'inbox',meta:'18:05 · BİLDİRİM',t:'18:05: "Maaşınız yatırıldı." 18:06: "Kredi kartı borcunuz otomatik ödendi." Bakiye: 12 TL.',eff:'Bugünkü prim iki katı.'},
  {id:'zam',sc:'inbox',meta:'18:00 · İK',t:'İK\'dan tüm şirkete: "Enflasyon farkı olarak %3 iyileştirme yapılmıştır." Anlatıcı bir süre sessiz kaldı.',next:'zam',eff:'Yarın herkesin morali düşük: düşmanlar %10 yavaş.'},
  {id:'murat',sc:'cay',meta:'18:01 · ÇAY OCAĞI',t:'Murat Bey\'in yerinde bir kahve otomatı duruyor. Üstünde not: "Murat Bey\'in yerine Bedo\'yu aldık."',next:'murat',eff:'Yarın Murat Bey dönüyor ("İzindeydim evladım"): çaylar iki kat iyileştiriyor.'},
  {id:'uyku',sc:'metro',meta:'20:15 · METROBÜS',t:'Uyuyakaldın. Son duraktan geri dönen sefere kadar uyudun. Eve 22:10\'da vardın.',next:'uyku',eff:'Yarın uykusuzsun: maksimum can -%10.'},
  {id:'kpss',who:'pinar',sc:'home',meta:'21:30 · TELEFON',t:'Annen aradı: "Kızım, KPSS\'ye girsene. Devlet kapısı garantidir." Kırk dakika sürdü.',next:'kpss',eff:'Yarın "Kamu Hayali": maksimum can +%20, hız -%10.'},
  {id:'kahve',who:'mahmut',sc:'street',meta:'19:50 · MAHALLE KAHVESİ',t:'Kahvede eski iş arkadaşına rastladın. O da geri dönmüş, başka bir plazada. "Biz bu işi 30 yıldır böyle yapıyoruz" diye güldünüz.',next:'kahve',eff:'Yarın moralin yüksek: saniyede +0,3 can yenileme.'},
];
const NEXTFX={mudur:'Müdür seni tanıyor: yalakalar iki kat.',zam:'Moral düşük: düşmanlar %10 yavaş.',murat:'Murat Bey döndü: çaylar iki kat.',uyku:'Uykusuzsun: maksimum can -%10.',kpss:'Kamu Hayali: can +%20, hız -%10.',kahve:'Moralin yüksek: +0,3 can yenileme.'};
const SAVE_KEY='of_save_v1';
function defSave(){return {seenTut:false,day:0,gold:0,earned:0,up:{},runs:0,wins:0,fesih:0,kills:0,seenProlog:false,next:null,lastTwist:null};}
function loadSave(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(s)return Object.assign(defSave(),s);}catch(e){}return defSave();}
let SV=loadSave();
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(SV));}catch(e){}}
const dayIdx=()=>SV.day%5, weekNo=()=>Math.floor(SV.day/5)+1, dayName=()=>DAYS[dayIdx()];
const upL=id=>SV.up[id]||0, upCost=id=>Math.round(UPG[id].base*Math.pow(1.6,upL(id)));
function payout(win){const p=S.p;const base=Math.round((p.kills/24+p.level*1.5+(S.t/T_END)*45+(win?45:0))*(quick?.5:1));let mult=1;const why=[];
  if(win&&S.rule==='cum'){mult*=2;why.push('Cuma çifte prim');}if(S.twist&&S.twist.id==='maas'){mult*=2;why.push('Maaş yattı');}return {base,mult,total:base*mult,why};}

/* ---------------- state ---------------- */
let S=null, persona='pinar', quick=false, skipCuts=false;
try{quick=localStorage.getItem('of_quick')==='1';skipCuts=localStorage.getItem('of_skip')==='1';}catch(e){}
function newGame(){
  const P=PERSONA[persona];
  S={t:0,rt:0,scale:quick?3:1,demo:false,paused:false,choosing:false,over:false,win:false,
    p:{x:0,y:0,hp:P.hp,maxHp:P.hp,r:6,spd:P.spd,magnet:26,level:1,xp:0,xpNext:xpNeed(1),kills:0,regen:0,dmgMul:1,cdMul:1,areaMul:1,face:1,dx:1,dy:0,moving:false,hurt:0,freeze:0,revive:P.revive||0,anim:'idle',animT:0,f:0,ft:0,atkT:0},
    w:Object.assign({[P.start]:1},P.start2?{[P.start2]:1}:{}),pas:{},wt:{},en:[],bosses:[],shots:[],ebul:[],gems:[],picks:[],fx:[],ps:[],texts:[],bubbles:[],npcs:[],orbit:[],code:[],
    spawnT:.6,events:makeEvents(),pendingLv:0,evoReady:false,beams:[],posts:[],bands:[],orbitA:0,bubbleT:3,hint:true,moved:0,shake:0,flash:0,bank:0,killer:'zombie',stats:{},
    rule:DAYRULE[dayIdx()].id,mod:SV.next,rerolls:upL('reroll')};
  S.p.revive+=upL('rapor');recompute();S.p.hp=S.p.maxHp;
}
function recompute(){const p=S.p,L=id=>S.pas[id]||0,P=PERSONA[persona],m=S.mod;
  p.cdMul=Math.pow(.92,L('espresso'))*(P.cdMul||1);p.spd=P.spd*(1+.1*L('ayakkabi'))*(1+.05*upL('yol'))*(m==='kpss'?.9:1);p.regen=.3*L('tepsi')+.1*upL('yemek')+(m==='kahve'?.3:0);
  p.magnet=26*(1+.35*L('linkedin'))*(1+.12*upL('premium'))*(P.magnet||1);p.areaMul=1+.12*L('monitor');p.dmgMul=(1+.12*L('terfi'))*(1+.06*upL('prim'));
  p.dtk=P.dmgTaken*(1-.04*upL('kidem'));const oldMax=p.maxHp;p.maxHp=Math.round((P.hp+10*upL('sigorta'))*(m==='uyku'?.9:1)*(m==='kpss'?1.2:1));if(p.maxHp>oldMax)p.hp+=p.maxHp-oldMax;}

/* ---------------- grid ---------------- */
const CELL=32,grid=new Map(),gk=(a,b)=>(a+50000)*100000+(b+50000);
function buildGrid(){grid.clear();for(const e of S.en){if(e.dead||e.boss)continue;const k=gk(Math.floor(e.x/CELL),Math.floor(e.y/CELL));let a=grid.get(k);if(!a){a=[];grid.set(k,a);}a.push(e);}}
function query(x,y,R,cb){const m=R+14,x0=Math.floor((x-m)/CELL),x1=Math.floor((x+m)/CELL),y0=Math.floor((y-m)/CELL),y1=Math.floor((y+m)/CELL);
  for(let a=x0;a<=x1;a++)for(let b=y0;b<=y1;b++){const arr=grid.get(gk(a,b));if(!arr)continue;for(const e of arr){if(e.dead)continue;const q=R+e.r;if((e.x-x)**2+(e.y-6-y)**2<q*q)cb(e);}}
  for(const e of S.bosses){if(e.dead)continue;const q=R+e.r;if((e.x-x)**2+(e.y-10-y)**2<q*q)cb(e);}}
function nearest(x,y,n,maxD){const best=[],md=maxD*maxD;for(const e of S.en){if(e.dead)continue;const d=(e.x-x)**2+(e.y-y)**2;if(d>md)continue;if(best.length<n){best.push([d,e]);best.sort((a,b)=>a[0]-b[0]);}else if(d<best[n-1][0]){best[n-1]=[d,e];best.sort((a,b)=>a[0]-b[0]);}}return best.map(b=>b[1]);}
const viewR=()=>Math.hypot(LW,LH)/2+24;
const onScreen=(e,m=0)=>Math.abs(e.x-S.p.x)<LW/2+m&&Math.abs(e.y-S.p.y)<LH/2+m;

/* ---------------- spawn / events ---------------- */
function spawn(type,x,y){const d=ED[type],hm=d.boss?(quick?.6:1):(1+S.t/220);
  const e={type,x,y,hp:d.hp*hm,maxhp:d.hp*hm,spd:d.spd*(1.02+Math.random()*.22)*(S.mod==='zam'?.9:1),dmg:d.dmg,r:d.r,xp:d.xp,spr:d.spr,sc:d.sc||1,wob:d.wob||0,boss:!!d.boss,kbx:0,kby:0,flash:0,anim:Math.random()*10,ph:Math.random()*TAU,face:1,stun:0,slow:0};
  if(e.boss){Object.assign(e,{name:d.name,ct:3,wind:0,dash:0,st:4,learn:{},imm:{},sayT:2,path:[],segs:[],shotT:3});S.bosses.push(e);}
  if(d.thief)e.stolen=0;
  S.en.push(e);return e;}
function spawnRing(type){const R=viewR(),a=Math.random()*TAU;return spawn(type,S.p.x+Math.cos(a)*R,S.p.y+Math.sin(a)*R);}
function pickType(t){const pool=[['zombie',10]];if(t>45)pool.push(['yalaka',S.mod==='mudur'?12:6]);if(t>60)pool.push(['wa',4]);if(t>120)pool.push(['mail',4]);if(t>(S.rule==='per'?90:210))pool.push(['cal',S.rule==='per'?6:3]);if(t>270)pool.push(['dakika',2]);if(t>550)pool.push(['bot',2.5]);if(t>240)pool.push(['fikir',1.3]);if(t>330)pool.push(['torpilli',2]);if(t>400)pool.push(['kidemli',1.2]);
  let s=pool.reduce((a,b)=>a+b[1],0)*Math.random();for(const [k,w] of pool){s-=w;if(s<=0)return k;}return 'zombie';}
function ring(type,n,R){for(let i=0;i<n;i++){const a=i/n*TAU;spawn(type,S.p.x+Math.cos(a)*R,S.p.y+Math.sin(a)*R);}}
function storm(n){const p=S.p,R=viewR(),a=Math.random()*TAU,ux=Math.cos(a),uy=Math.sin(a);for(let i=0;i<n;i++){const off=(i-(n-1)/2)*12;const e=spawn('mail',p.x-ux*R-uy*off,p.y-uy*R+ux*off);e.line={vx:ux*60,vy:uy*60};e.life=R*2/60+1;e.wob=0;}}
function boss(type,time,quote){const e=spawnRing(type);bossIntro(e,time,quote);quip('boss',2.6);if(type==='gm'&&S.rule==='cum'){e.hp*=1.5;e.maxhp*=1.5;}if(type==='kuyruk'){for(let i=0;i<(S.rule==='car'?24:12);i++){const s=spawn('kseg',e.x,e.y);s.hp*=quick?.6:1;s.head=e;s.idx=i;e.segs.push(s);}}}
function murat(){const a=Math.random()*TAU,R=viewR();S.npcs.push({x:S.p.x+Math.cos(a)*R,y:S.p.y+Math.sin(a)*R,st:'in',t:0,anim:0});}
// Gün içi olay zaman çizelgesi (veri). do: banner|ring|storm|hediye|onay|boss|murat|end; mid: önce oynanacak MID ara sahnesi; title/sub: eylemden sonra banner.
// game/'e export edilir (EVENTS) — metin ve zamanlama burada değişir.
const EVENTS=[
  {t:.6,do:'banner',title:'MESAİ BAŞLADI',sub:'Ataşehir, 24. kat: Kartal Yuvası. Açık ofis zombilerle dolu. 18:00\'e kadar dayan.',q:'start'},
  {t:45,do:'banner',title:'YALAKALAR GELDİ',sub:'"Müdürüm, çok haklısınız!" Hızlılar ama kırılganlar.',q:'ev_yalaka'},
  {t:60,do:'banner',title:'DEPARTMAN WHATSAPP GRUBU',sub:'412 okunmamış "Günaydın 🌹" mesajı yaklaşıyor.',q:'ev_wa'},
  {t:120,do:'banner',title:'REPLY-ALL MAİLLERİ',sub:'Biri tüm şirkete yanıt verdi. Zikzak çizerek uçuyorlar.',q:'ev_mail'},
  {t:150,do:'murat',mid:'murat',title:'MURAT BEY ÇAY GETİRDİ',sub:'"Evladım, sıcakken iç. Bugün zor geçecek."',q:'ev_murat'},
  {t:180,do:'ring',type:'yalaka',n:20,R:90,title:'YALAKA HALKASI',sub:'Etrafın sarıldı. Bir çıkış yolu aç!',q:'ev_halka'},
  {t:210,do:'banner',title:'TOPLANTI DAVETLERİ',sub:'Dayanıklılar. Takvimini yerler.',q:'ev_toplanti'},
  {t:240,do:'banner',title:'FİKİR HIRSIZLARI',sub:'Yerdeki puanlarını kapıp kaçarlar. Yakalarsan fazlasıyla geri alırsın.',q:'ev_fikir'},
  {t:270,do:'banner',title:'"BİR DAKİKAN VAR MI?"',sub:'Değerse seni yarım saniye dondurur. Çok kısa sürecekmiş.',q:'ev_dakika'},
  {t:300,do:'boss',mid:'kuyruk',type:'kuyruk',time:'12:00',quote:'"Bugün kuru fasulye var!" Kuyruğu kes, başını vur.'},
  {t:330,do:'banner',title:'TORPİLLİLER',sub:'Dayıları var: hasarın %60\'ını yemezler. Kaşe damgasıyla sersemlet, torpil düşer.',q:'ev_torpil'},
  {t:380,do:'hediye',n:1,title:'HEDİYE PARASI',sub:'Muhasebeden Ayşe Hanım\'ın doğum günü için para toplanıyor. Yakalarsa puanının dörtte birini alır.',q:'ev_hediye'},
  {t:400,do:'banner',title:'KIDEMLİLER',sub:'Yavaş ve kalın. Yakınlarında "biz bu işi böyle yapıyoruz" alanı seni yavaşlatır.',q:'ev_kidemli'},
  {t:420,do:'storm',n:26,title:'REPLY-ALL FIRTINASI',sub:'Liste kendini çoğaltıyor.',q:'ev_firtina'},
  {t:470,do:'onay',n:7,title:'ONAY ZİNCİRİ',sub:'7 imza gerekiyor. Sırayla gelirler; hepsini bitirirsen onay çıkar.',q:'ev_onay'},
  {t:500,do:'murat',title:'MURAT BEY ÇAY GETİRDİ',sub:'"Evladım, sıcakken iç. Bugün zor geçecek."',q:'ev_murat'},
  {t:550,do:'banner',title:'OTOMASYON BOTLARI',sub:'Yerdeki puanlarını topluyorlar. "Bu görevi otomatikleştirdim."',q:'ev_bot'},
  {t:600,do:'boss',mid:'can',type:'can',time:'15:00',quote:'"Kotalar belli: %10 üstün, %70 ortalama, %20 yolcu." Kırmızı banttan uzak dur.'},
  {t:640,do:'hediye',n:2,title:'HEDİYE PARASI',sub:'Muhasebeden Ayşe Hanım\'ın doğum günü için para toplanıyor. Yakalarsa puanının dörtte birini alır.',q:'ev_hediye'},
  {t:690,do:'ring',type:'yalaka',n:30,R:85,title:'YALAKA HALKASI',sub:'Bu sefer daha kalabalık.',q:'ev_halka'},
  {t:750,do:'boss',mid:'bedo',type:'bedo',time:'16:30',quote:'"Merhaba! Ben Bedo, bu departmanın yeni dijital çalışanıyım." Aynı silahla vurursan öğrenir.'},
  {t:850,do:'boss',mid:'gm',type:'gm',time:'17:30',quote:'"Cuma 17:30\'da kısa bir toplantı yapalım." Hafta sonu mailleri seni takip eder.'},
  {t:891,do:'boss',type:'m55',time:'17:55',quote:'"Çıkmadan önce kısa bir şey…" O ayakta kaldıkça saat ilerlemez.'},
  {t:T_END,do:'end'},
];
function runEvent(ev){const go=()=>{
    if(ev.do==='ring')ring(ev.type,ev.n,ev.R);else if(ev.do==='storm')storm(ev.n);else if(ev.do==='hediye'){for(let i=0;i<ev.n;i++)hediye();}
    else if(ev.do==='onay')onayZinciri(ev.n);else if(ev.do==='boss')boss(ev.type,ev.time,ev.quote);else if(ev.do==='murat')murat();else if(ev.do==='end'){endGame(true);return;}
    if(ev.title)banner(ev.title,ev.sub);if(ev.q)quip(ev.q,1.6,.85);};
  if(ev.mid)midCut(MID[ev.mid],go);else go();}
function makeEvents(){return EVENTS.map(ev=>({t:ev.t,f:()=>runEvent(ev)})).sort((a,b)=>a.t-b.t);}
function hediye(){const e=spawnRing('hediye');e.hst='in';}
function onayZinciri(n){const R=viewR(),a=Math.random()*TAU;let prev=null;const ch={left:n};for(let i=0;i<n;i++){const e=spawn('onay',S.p.x+Math.cos(a)*(R+i*12),S.p.y+Math.sin(a)*(R+i*12));e.follow=prev;e.chain=ch;prev=e;}}
function say(e,txt){const L=SAY[e.type];if(!L&&!txt)return;S.bubbles=S.bubbles.filter(b=>b.e!==e);S.bubbles.push({e,txt:txt||pick(L),t:2.6});
  const R=REPLY[persona][e.type];if(!S.demo&&R&&Math.random()<.25&&S.rt>(S.plCd||0)&&!S.plPend){const t=freshLine(R);if(t){S.plPend={t:S.rt+1.1,txt:t};S.plCd=S.rt+12;}}}
// Kahramanın son repliklerini hatırla; aynı satırı kısa sürede tekrar etme. Hepsi yakın zamanda söylendiyse sus.
function freshLine(L){const recent=S.saidRecent||(S.saidRecent=[]);const c=L.filter(x=>!recent.includes(x));if(!c.length)return null;const t=pick(c);recent.push(t);if(recent.length>24)recent.shift();return t;}
function playerSay(txt){S.bubbles=S.bubbles.filter(b=>!b.hero);S.bubbles.push({e:S.p,txt,t:2.8,hero:1});}
// quipC: başka bir replik beklerken/soğumadayken susar (sık tetiklenen durumlar için)
function quipC(kind,delay=.3,chance=1){if(S.plPend||S.rt<(S.plCd||0))return;quip(kind,delay,chance);}
function quip(kind,delay=.3,chance=1){const L=QUIP[persona][kind];if(!L||S.demo||Math.random()>chance)return;const t=freshLine(L);if(!t)return;S.plPend={t:S.rt+delay,txt:t};S.plCd=S.rt+8;}

/* ---------------- combat ---------------- */
const BOSSC={kuyruk:'#ffd84d',bedo:'#2fd0ff',gm:'#ff5d73',can:'#b98cff',m55:'#ff9a3c'};
let biTO=null;
function bossIntro(e,time,quote){S.slowmo=1.6;const el=$('bossIntro');el.style.setProperty('--bc',BOSSC[e.type]);$('biTime').textContent=time;$('biName').textContent=e.name;$('biQ').textContent=quote;
  const c=$('biCv'),g=c.getContext('2d');g.imageSmoothingEnabled=false;g.clearRect(0,0,c.width,c.height);const img=SP[e.spr][0].n,sc=Math.min(c.width/img.width,c.height/img.height);g.drawImage(img,(c.width-img.width*sc)/2,(c.height-img.height*sc)/2,img.width*sc,img.height*sc);
  el.hidden=false;el.classList.remove('show');void el.offsetWidth;el.classList.add('show');clearTimeout(biTO);biTO=setTimeout(()=>{el.classList.remove('show');setTimeout(()=>{el.hidden=true;},300);},2600);sfx('boss');S.shake=5;}
function floatText(x,y,v,c){if(S.texts.length<60)S.texts.push({x,y,v,t:.7,c});}
function hitEnemy(e,dmg,kx,ky,wid,quiet){if(e.dead)return;
  if(e.type==='bedo'&&wid){if(e.imm[wid]>0){if(Math.random()<.2)floatText(e.x,e.y-34,'ÖĞRENDİ','#4fd3ff');return;}
    e.learn[wid]=(e.learn[wid]||0)+1;if(e.learn[wid]>28){e.imm[wid]=12;e.learn[wid]=0;say(e,'Bunu öğrendim. ('+WD[wid].name+')');}}
  let d=dmg*S.p.dmgMul*(.9+Math.random()*.2);if(ED[e.type].armor&&!(e.stun>0)){d*=ED[e.type].armor;if(Math.random()<.05)floatText(e.x,e.y-30,'TORPİL','#e6b422');}e.hp-=d;e.flash=.08;
  if(!e.boss&&!e.line&&!e.seg&&(kx||ky)){const L=Math.hypot(kx,ky)||1;e.kbx+=kx/L*60;e.kby+=ky/L*60;}
  if(!quiet||Math.random()<.3)floatText(e.x+(Math.random()-.5)*6,e.y-(e.boss?36:20),Math.round(d));
  S.stats[wid]=(S.stats[wid]||0)+d;sfx('hit');if(e.hp<=0)kill(e);}
function kill(e,silent){if(e.dead)return;e.dead=true;if(silent)return;const p=S.p;p.kills++;if(p.kills%150===0)quip('streak');
  const v=Math.max(1,Math.round(e.xp*(1+S.t/900)))+(e.stolen?Math.round(e.stolen*1.5):0);
  S.gems.push({x:e.x,y:e.y-4,v});if(S.gems.length>300){const g=S.gems.shift();S.bank+=g.v;}
  if(FR[e.spr]&&!e.boss){S.fx.push({k:'corpse',spr:e.spr,x:e.x,y:e.y,face:e.face,t:0});}
  killBurst(e);
  if(e.chain&&--e.chain.left===0){S.picks.push({k:'zarf',x:e.x,y:e.y});banner('ONAYLANDI','Yedi imza tamam. İkramiye zarfı düştü.');}
  if(e.took){for(let i=0;i<5;i++)S.gems.push({x:e.x+(Math.random()-.5)*20,y:e.y+(Math.random()-.5)*14,v:Math.max(1,Math.round(e.took/5))});floatText(e.x,e.y-30,'Para iade!','#5be0a3');}
  if(S.ps.length>420)S.ps.splice(0,S.ps.length-420);
  if(e.boss){S.picks.push({k:'zarf',x:e.x,y:e.y});for(let i=0;i<10;i++)S.gems.push({x:e.x+(Math.random()-.5)*40,y:e.y+(Math.random()-.5)*30,v:10});S.shake=6;sfx('boss');
    banner('KAZANDIN: '+e.name,'İkramiye zarfını topla.');quip('bossdown',.8);if(e.type==='kuyruk')for(const s of e.segs)if(!s.dead)kill(s);}
  else if(S.picks.length<12){const r=Math.random();if(r<.007)S.picks.push({k:'cay',x:e.x,y:e.y});else if(r<.01)S.picks.push({k:'simit',x:e.x,y:e.y});else if(r<.013)S.picks.push({k:'mailpick',x:e.x,y:e.y});}}
function killBurst(e){const n=e.boss?24:4,c=e.type==='yalaka'?[C.heart,C.heartH]:e.type==='bot'?['#4fd3ff','#bff1ff']:e.type==='wa'?['#25d366','#ffffff']:[C.paper,'#ffd84d'];
  for(let i=0;i<n;i++)S.ps.push({k:e.type==='yalaka'?'heart':'paper',x:e.x+(Math.random()-.5)*6,y:e.y-12,vx:(Math.random()-.5)*60,vy:-30-Math.random()*50,t:0,life:.8,c:c[i%2],g:120,floor:e.y+2});}
function applyPick(k){const p=S.p;sfx('pickup');
  if(k==='cay'){const h=S.mod==='murat'?60:30;p.hp=Math.min(p.maxHp,p.hp+h);floatText(p.x,p.y-30,'+'+h+' çay','#ff9a7a');quip('cay',.2,.5);}
  else if(k==='simit'){p.hp=Math.min(p.maxHp,p.hp+60);floatText(p.x,p.y-30,'+60 simit','#e9c46a');quip('simit',.2,.6);}
  else if(k==='mailpick'){for(const g of S.gems)g.mag=true;floatText(p.x,p.y-30,'Toplu mail!','#a9d8ff');quip('mail',.2,.6);}
  else if(k==='zarf'){S.pendingLv+=1;floatText(p.x,p.y-30,'İkramiye!','#ffc94d');quip('zarf',.3,.8);}}
function damagePlayer(d,src){const p=S.p;p.hp-=d*p.dtk;p.hurt=.15;S.killer=src;sfx('hurt');}

function updWeapons(dt){const p=S.p;S.orbit.length=0;
  for(const id in S.w){const i=Math.min(S.w[id],WD[id].dmg.length)-1,W=WD[id],kind=W.base||id;S.wt[id]=(S.wt[id]||0)-dt;const ready=S.wt[id]<=0;
    if(id==='latte'){if(ready){const ts=nearest(p.x,p.y,W.n[i],140);if(ts.length){for(const t of ts){S.shots.push({k:'latte',x:p.x,y:p.y-14,tx:t.x,ty:t.y-8,t:0,T:Math.max(.25,Math.hypot(t.x-p.x,t.y-p.y)/130),dmg:W.dmg[i],r:W.r[i]*p.areaMul});}
        p.anim='attack';p.f=0;p.ft=0;S.wt[id]=W.cd[i]*p.cdMul;}else S.wt[id]=.15;}}
    else if(id==='faks'){if(ready){const R=W.r[i]*p.areaMul;query(p.x,p.y-8,R,e=>{hitEnemy(e,W.dmg[i],e.x-p.x,e.y-p.y,'faks');if(!e.boss&&!e.line&&!e.seg){const dx=e.x-p.x,dy=e.y-p.y,L=Math.hypot(dx,dy)||1;e.kbx+=dx/L*W.push[i];e.kby+=dy/L*W.push[i];e.stun=Math.max(e.stun||0,W.stun[i]);}});
        S.fx.push({k:'fring',x:p.x,y:p.y-8,R,t:0});for(let k=0;k<10;k++){const a=k/10*TAU+Math.random()*.4;S.ps.push({k:'paper',x:p.x+Math.cos(a)*6,y:p.y-12,vx:Math.cos(a)*R*1.5,vy:Math.sin(a)*R*1.0-15,t:0,life:.5,c:k%2?'#f7f4ea':'#9fd8b0',g:50,floor:p.y+4});}
        p.anim='attack';p.f=0;p.ft=0;sfx('zap');S.wt[id]=W.cd[i]*p.cdMul;}}
    else if(id==='legacy'){if(ready){for(let k=0;k<W.n[i];k++){const a=Math.random()*TAU,off=k?10:0;S.code.push({x:p.x+Math.cos(a)*off,y:p.y+Math.sin(a)*off*.6,R:W.r[i]*p.areaMul,t:0,life:W.life[i],tick:0,dmg:W.dmg[i],seed:Math.floor(Math.random()*1e6)});}
        if(S.code.length>40)S.code.splice(0,S.code.length-40);p.anim='attack';p.f=0;p.ft=0;S.wt[id]=W.cd[i]*p.cdMul;}}
    else if(id==='hallederiz'){if(ready){const ts=nearest(p.x,p.y,W.n[i],150);if(!ts.length)S.wt[id]=.2;else{for(const t of ts){const a=Math.atan2(t.y-8-(p.y-14),t.x-p.x);S.shots.push({k:'hbub',w:'hallederiz',x:p.x,y:p.y-14,vx:Math.cos(a)*130,vy:Math.sin(a)*130,life:1.3,dmg:W.dmg[i],R:W.r[i]*p.areaMul,pierce:1,hit:new Set(),rot:0,bub:1});}
        p.anim='attack';p.f=0;p.ft=0;S.wt[id]=W.cd[i]*p.cdMul;}}}
    else if(id==='atas'){if(ready){const t=nearest(p.x,p.y,1,150)[0];if(t){const base=Math.atan2(t.y-8-(p.y-12),t.x-p.x);for(let k=0;k<W.n[i];k++){const a=base+(k-(W.n[i]-1)/2)*.18;S.shots.push({k:'atas',x:p.x,y:p.y-12,vx:Math.cos(a)*170,vy:Math.sin(a)*170,life:1.1,dmg:W.dmg[i],pierce:W.pierce[i],hit:new Set(),rot:a});}S.wt[id]=W.cd[i]*p.cdMul;}else S.wt[id]=.12;}}
    else if(id==='cay'||id==='semaver'){if(ready){const R=W.r[Math.min(i,W.r.length-1)]*p.areaMul;query(p.x,p.y-8,R,e=>{hitEnemy(e,W.dmg[Math.min(i,W.dmg.length-1)],e.x-p.x,e.y-p.y,id,true);if(id==='semaver')e.slow=.6;});S.wt[id]=.5;}}
    else if(id==='postit'){S.orbitA+=W.sp[i]*dt;const n=W.n[i],R=W.r[i]*p.areaMul;for(let k=0;k<n;k++){const a=S.orbitA+k*TAU/n,x=p.x+Math.cos(a)*R,y=p.y-10+Math.sin(a)*R*.8;S.orbit.push({x,y});
        query(x,y,5*p.areaMul,e=>{if((e.pt||0)<=S.rt){e.pt=S.rt+.4;hitEnemy(e,W.dmg[i],e.x-p.x,e.y-p.y,'postit');}});}}
    else if(kind==='kart'){if(ready){const R=W.r[i]*p.areaMul,dirs=[p.face];if(W.back[i])dirs.push(-p.face);
        for(const dir of dirs){for(const e of S.en){if(e.dead)continue;const dx=(e.x-p.x)*dir;if(dx>-4&&dx<R&&Math.abs(e.y-p.y)<14+(e.r||6)){hitEnemy(e,W.dmg[i],dir,0,id);if(W.stun)e.stun=Math.max(e.stun||0,W.stun);}}S.fx.push({k:'lash',x:p.x,y:p.y-12,dir,R,t:0,spr:W.spr||'yaka'});}
        p.anim='attack';p.f=0;p.ft=0;sfx('swing');S.wt[id]=W.cd[i]*p.cdMul;}}
    else if(kind==='kartvizit'){if(ready){for(let k=0;k<W.n[i];k++){const a=Math.random()*TAU;S.shots.push({k:W.boom?'altinkv':'kv',w:id,x:p.x,y:p.y-12,vx:Math.cos(a)*150,vy:Math.sin(a)*150,life:W.boom?1.6:1,L:1.6,dmg:W.dmg[i],pierce:W.pierce[i],hit:new Set(),rot:a,spin:1,boom:W.boom});}S.wt[id]=W.cd[i]*p.cdMul;}}
    else if(kind==='excel'){if(ready){let cur=nearest(p.x,p.y,1,130)[0];if(!cur)S.wt[id]=.2;else{const pts=[[p.x,p.y-12]],seen=new Set();
        for(let j=0;j<W.j[i]&&cur;j++){seen.add(cur);pts.push([cur.x,cur.y-8]);hitEnemy(cur,W.dmg[i],0,0,id);let nb=null,bd=75*75;for(const o of S.en){if(o.dead||seen.has(o))continue;const d=(o.x-cur.x)**2+(o.y-cur.y)**2;if(d<bd){bd=d;nb=o;}}cur=nb;}
        S.fx.push({k:'chain',pts,t:0});sfx('zap');S.wt[id]=W.cd[i]*p.cdMul;}}}
    else if(kind==='lazer'){if(ready){const t=nearest(p.x,p.y,1,150)[0];if(!t)S.wt[id]=.2;else{const a0=Math.atan2(t.y-8-(p.y-12),t.x-p.x),n=W.n[i];
        for(let k=0;k<n;k++){const a=a0+(k-(n-1)/2)*(n>2?.38:.22);S.beams.push({a,len:W.len[i]*p.areaMul,w:W.w[i]*p.areaMul,t:0,T:.45,tick:0,dmg:W.dmg[i],id,big:n>2});}sfx('laser');S.wt[id]=W.cd[i]*p.cdMul;}}}
    else if(kind==='post'){if(ready){const c=S.en.filter(e=>!e.dead&&onScreen(e,-8));if(!c.length)S.wt[id]=.3;else{for(let k=0;k<W.n[i];k++){let best=null,bn=-1;for(let q=0;q<10;q++){const e=pick(c);let nb=0;query(e.x,e.y,30,()=>nb++);if(nb>bn){bn=nb;best=e;}}
        S.posts.push({x:best.x+(Math.random()-.5)*8,y:best.y,t:0,T:.8,R:W.r[i]*p.areaMul,dmg:W.dmg[i],viral:W.viral,id});}S.wt[id]=W.cd[i]*p.cdMul;}}}
    else if(id==='kase'){if(ready){const c=S.en.filter(e=>!e.dead&&onScreen(e,-10));if(!c.length)S.wt[id]=.3;else{for(let k=0;k<W.n[i];k++){const e=pick(c);const R=W.r[i]*p.areaMul;S.fx.push({k:'stamp',x:e.x,y:e.y-8,R,t:0});query(e.x,e.y-8,R,o=>{hitEnemy(o,W.dmg[i],0,0,'kase');o.stun=W.stun[i];});}sfx('boom');S.wt[id]=W.cd[i]*p.cdMul;}}}
  }}
function updShots(dt){
  for(const s of S.shots){
    if(s.k==='latte'){s.t+=dt;if(s.t>=s.T){s.dead=1;burst(S.ps,s.tx,s.ty,'splash',s.ty+8);query(s.tx,s.ty,s.r,e=>hitEnemy(e,s.dmg,e.x-s.tx,e.y-s.ty,'latte'));S.fx.push({k:'ring',x:s.tx,y:s.ty,R:s.r,t:0,c:'#dff4ff'});}}
    else{if(s.boom&&!s.back&&s.life<s.L/2){s.back=1;s.hit=new Set();}if(s.back){const dx=S.p.x-s.x,dy=S.p.y-12-s.y,d=Math.hypot(dx,dy)||1;s.vx=dx/d*190;s.vy=dy/d*190;if(d<8){s.dead=1;continue;}}
      if(s.spin)s.rot+=dt*14;s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;if(s.life<=0&&!s.back){s.dead=1;continue;}if(s.life<-3){s.dead=1;continue;}
      if(s.bub){let hitOne=null;query(s.x,s.y,4,e=>{if(!hitOne)hitOne=e;});if(hitOne){s.dead=1;if(Math.random()<.2){floatText(s.x,s.y-10,'Sonra bakarız','#b9bec8');}else{query(s.x,s.y,s.R,e=>hitEnemy(e,s.dmg,e.x-s.x,e.y-s.y,'hallederiz'));S.fx.push({k:'ring',x:s.x,y:s.y,R:s.R,t:0,c:'#ffffff'});if(Math.random()<.1)floatText(s.x,s.y-12,'Hallettik','#5be0a3');}}continue;}
      query(s.x,s.y,3,e=>{if(s.dead||s.hit.has(e))return;s.hit.add(e);hitEnemy(e,s.dmg,s.vx,s.vy,s.w||'atas');if(--s.pierce<=0)s.dead=1;});}}
  S.shots=S.shots.filter(s=>!s.dead);
  {const p=S.p;for(const b of S.beams){b.t+=dt;b.tick-=dt;if(b.tick<=0){b.tick=.09;const ca=Math.cos(b.a),sa=Math.sin(b.a),ox=p.x,oy=p.y-12;
      for(const e of S.en){if(e.dead)continue;const rx=e.x-ox,ry=e.y-8-oy,along=rx*ca+ry*sa;if(along<0||along>b.len)continue;if(Math.abs(-rx*sa+ry*ca)<b.w/2+(e.r||6)*.7)hitEnemy(e,b.dmg,0,0,b.id,true);}}}
    S.beams=S.beams.filter(b=>b.t<b.T);
    for(const q of S.posts){q.t+=dt;if(q.t>=q.T&&!q.done){q.done=1;query(q.x,q.y-6,q.R,e=>hitEnemy(e,q.dmg,e.x-q.x,e.y-q.y,q.id));S.fx.push({k:'ring',x:q.x,y:q.y-6,R:q.R,t:0,c:'#4ea3ff'});sfx('boom');
      for(let k=0;k<10;k++)S.ps.push({k:'heart',x:q.x,y:q.y-8,vx:(Math.random()-.5)*90,vy:-40-Math.random()*60,t:0,life:.9,c:k%2?'#4ea3ff':'#ffffff',g:120,floor:q.y+2});
      if(q.viral)for(let k=0;k<3;k++){const a=k/3*TAU+Math.random();S.posts.push({x:q.x+Math.cos(a)*q.R*.9,y:q.y+Math.sin(a)*q.R*.6,t:0,T:.35,R:q.R*.6,dmg:q.dmg*.6,id:q.id});}}}
    S.posts=S.posts.filter(q=>!q.done);
    for(const c of S.code){c.t+=dt;c.tick-=dt;if(c.tick<=0){c.tick=.4;query(c.x,c.y-4,c.R,e=>{hitEnemy(e,c.dmg,0,0,'legacy',true);e.slow=Math.max(e.slow||0,.5);});}}S.code=S.code.filter(c=>c.t<c.life);
    for(const b of S.bands){b.t+=dt;if(b.t>=b.T&&!b.hit){b.hit=1;S.shake=4;sfx('boom');if(Math.abs(p.x-b.x)<b.w/2)damagePlayer(22,'can');}}S.bands=S.bands.filter(b=>b.t<b.T+.3);}
  const p=S.p;
  for(const b of S.ebul){b.t+=dt;if(b.home){const a=Math.atan2(p.y-10-b.y,p.x-b.x),c=Math.atan2(b.vy,b.vx);let d=a-c;while(d>Math.PI)d-=TAU;while(d<-Math.PI)d+=TAU;const na=c+clamp(d,-1.6*dt,1.6*dt),sp=Math.hypot(b.vx,b.vy);b.vx=Math.cos(na)*sp;b.vy=Math.sin(na)*sp;}
    b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.t>b.life)b.dead=1;if(Math.hypot(b.x-p.x,b.y-(p.y-10))<7){b.dead=1;damagePlayer(b.dmg,b.k);}}
  S.ebul=S.ebul.filter(b=>!b.dead);}
function bossAI(e,dt){const p=S.p;e.sayT-=dt;if(e.sayT<=0){e.sayT=4+Math.random()*3;say(e);}
  for(const k in e.imm)e.imm[k]-=dt;
  if(e.type==='kuyruk'){const last=e.path[e.path.length-1];if(!last||Math.hypot(last[0]-e.x,last[1]-e.y)>3){e.path.push([e.x,e.y]);if(e.path.length>200)e.path.shift();}
    e.segs.forEach((s,i)=>{const q=e.path[e.path.length-1-(i+1)*4];if(q&&!s.dead){s.face=q[0]<s.x?-1:1;s.x=q[0];s.y=q[1];}});return 'walk';}
  if(e.type==='bedo'){e.st-=dt;if(e.st<=0){e.st=6;for(let i=0;i<3;i++){const a=i/3*TAU;spawn('bot',e.x+Math.cos(a)*30,e.y+Math.sin(a)*20);}}
    if(e.hp<e.maxhp*.5){e.angry=true;e.shotT-=dt;if(e.shotT<=0){e.shotT=2.6;for(let i=0;i<10;i++){const a=i/10*TAU+e.anim;S.ebul.push({k:'prompt',x:e.x,y:e.y-20,vx:Math.cos(a)*42,vy:Math.sin(a)*42,t:0,life:5,dmg:10});}}}
    return 'walk';}
  if(e.type==='can'){e.shotT-=dt;if(e.shotT<=0){e.shotT=2.8;const a0=Math.atan2(p.y-e.y,p.x-e.x);for(let k=-2;k<=2;k++){const a=a0+k*.22;S.ebul.push({k:k%2?'gradeC':'gradeD',x:e.x,y:e.y-20,vx:Math.cos(a)*55,vy:Math.sin(a)*55,t:0,life:4,dmg:9});}}
    e.st-=dt;if(e.st<=0){e.st=6.5;const xs=[p.x];if(e.hp<e.maxhp*.5)xs.push(p.x+(Math.random()<.5?-1:1)*58);for(const x of xs)S.bands.push({x,w:40,t:0,T:1.5});say(e,'Zorunlu dağılım!');}
    return 'walk';}
  if(e.type==='m55'){e.st-=dt;if(e.st<=0){e.st=5;for(let i=0;i<3;i++){const a=i/3*TAU;spawn('cal',e.x+Math.cos(a)*26,e.y+Math.sin(a)*20);}say(e,'Bir toplantı daveti attım, 5 dk.');}return 'walk';}
  if(e.type==='gm'){e.st-=dt;if(e.st<=0){e.st=5;for(let i=0;i<6;i++){const a=i/6*TAU;spawn('yalaka',e.x+Math.cos(a)*30,e.y+Math.sin(a)*24);}}
    e.shotT-=dt;if(e.shotT<=0){e.shotT=4;for(const s of [-1,1])S.ebul.push({k:'weekend',x:e.x,y:e.y-24,vx:s*30,vy:-30,t:0,life:7,dmg:12,home:1});say(e,'Hafta sonu bir bakarsınız.');}
    if(e.dash>0){e.dash-=dt;return 'dash';}if(e.wind>0){e.wind-=dt;if(e.wind<=0){e.dash=.6;const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;e.ddx=dx/d;e.ddy=dy/d;S.shake=4;sfx('boss');return 'dash';}return 'wind';}
    e.ct-=dt;if(e.ct<=0){e.ct=4+Math.random()*1.5;e.wind=.6;}return 'walk';}
  return 'walk';}
function updEnemies(dt){const p=S.p,R=viewR();let touch=0,worst=0,src='zombie',kAura=0;
  for(const e of S.en){if(e.dead)continue;e.anim+=dt;if(e.flash>0)e.flash-=dt;if(e.stun>0){e.stun-=dt;continue;}if(e.slow>0)e.slow-=dt;
    if(e.line){e.x+=e.line.vx*dt;e.y+=e.line.vy*dt;e.life-=dt;e.face=e.line.vx<0?-1:1;if(e.life<=0)kill(e,true);}
    else if(e.seg){if(e.head.dead)kill(e,true);}
    else{let tx=p.x,ty=p.y;
      if(e.follow){if(!e.follow.dead){tx=e.follow.x;ty=e.follow.y;}else e.follow=null;}
      if(ED[e.type].collect){if(e.hst==='out'){tx=e.x*2-p.x;ty=e.y*2-p.y;if(Math.hypot(e.x-p.x,e.y-p.y)>R*1.3){kill(e,true);continue;}}
        else if(Math.hypot(e.x-p.x,e.y-p.y)<12){e.hst='out';const tk=Math.floor(p.xp*.25);p.xp-=tk;e.took=tk+4;say(e,'Kişi başı 200 TL, teşekkürler!');floatText(p.x,p.y-30,'-%25 puan','#e07aa8');e.spd*=1.15;}}
      if(e.stolen!==undefined&&ED[e.type].flee&&e.stolen>=4&&Math.hypot(e.x-p.x,e.y-p.y)<90){tx=e.x*2-p.x;ty=e.y*2-p.y;}
      else if(e.stolen!==undefined){let bg=null,bd=1e9;for(const g of S.gems){const d=(g.x-e.x)**2+(g.y-e.y)**2;if(d<bd&&d<130*130){bd=d;bg=g;}}if(bg){tx=bg.x;ty=bg.y;if(bd<16){bg.got=1;e.stolen+=bg.v;if(Math.random()<.3)say(e);}}}
      let dx=tx-e.x,dy=ty-e.y;const d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;let sp=e.spd*(e.slow>0?.55:1),vx=dx*sp,vy=dy*sp;
      if(e.boss){const m=bossAI(e,dt);if(m==='dash'){vx=e.ddx*e.spd*4.5;vy=e.ddy*e.spd*4.5;}else if(m==='wind'){vx=vy=0;}}
      else if(e.wob){const w=Math.sin(e.anim*5+e.ph)*20;vx+=-dy*w;vy+=dx*w;}
      e.x+=(vx+e.kbx)*dt;e.y+=(vy+e.kby)*dt;const dec=Math.min(1,dt*9);e.kbx-=e.kbx*dec;e.kby-=e.kby*dec;if(Math.abs(dx)>.15)e.face=dx<0?-1:1;
      if(!e.boss&&!e.chain&&!ED[e.type].collect&&Math.hypot(e.x-p.x,e.y-p.y)>R*1.5){const a=Math.atan2(p.dy,p.dx)+(Math.random()-.5)*2;e.x=p.x+Math.cos(a)*R;e.y=p.y+Math.sin(a)*R;}}
    const cd=Math.hypot(p.x-e.x,(p.y-e.y)*1.4);if(ED[e.type].aura&&cd<ED[e.type].aura){kAura=1;if((e.auT||0)<=S.rt&&Math.random()<.02){e.auT=S.rt+6;say(e,'Biz bu işi böyle yapıyoruz.');}}if(cd<e.r+p.r&&e.dmg>0){touch+=e.dmg;if(e.dmg>worst){worst=e.dmg;src=e.type;}
      if(ED[e.type].freeze&&(e.fz||0)<=S.rt){e.fz=S.rt+2.5;p.freeze=.5;say(e,'Bir dakikan var mı?');}}}
  S.kAura=kAura;if(touch>0){p.hp-=touch*dt*p.dtk*ease(S.t);p.hurt=.12;S.killer=src;sfx('hurt');}
  for(const a of grid.values())for(let i=0;i<a.length;i++){const e=a[i];if(e.dead||e.seg)continue;for(let j=i+1;j<a.length;j++){const o=a[j];if(o.dead||o.seg)continue;let dx=o.x-e.x,dy=o.y-e.y;const q=(e.r+o.r)*.8,d2=dx*dx+dy*dy;if(d2<q*q&&d2>.01){const d=Math.sqrt(d2),pu=(q-d)*.5;dx/=d;dy/=d;e.x-=dx*pu;e.y-=dy*pu;o.x+=dx*pu;o.y+=dy*pu;}}}
  S.en=S.en.filter(e=>!e.dead);S.bosses=S.bosses.filter(e=>!e.dead);}
function updGems(dt){const p=S.p;for(const g of S.gems){if(g.got)continue;const dx=p.x-g.x,dy=p.y-8-g.y,d=Math.hypot(dx,dy)||1;if(g.mag||d<p.magnet){g.mag=true;g.sp=(g.sp||60)+400*dt;const st=Math.min(g.sp*dt,d);g.x+=dx/d*st;g.y+=dy/d*st;}
    if(d<7){g.got=1;p.xp+=(g.v+S.bank)*PERSONA[persona].xpMul*(quick?3.2:1);S.bank=0;sfx('pick');}}
  S.gems=S.gems.filter(g=>!g.got);
  for(const k of S.picks){k.a=(k.a||0)+dt;if(Math.hypot(p.x-k.x,p.y-k.y)<12){k.got=1;applyPick(k.k);}}S.picks=S.picks.filter(k=>!k.got);
  for(const n of S.npcs){n.t+=dt;n.anim+=dt;const dx=p.x-n.x,dy=p.y-n.y,d=Math.hypot(dx,dy)||1;
    if(n.st==='in'){n.face=dx<0?-1:1;if(d>34){n.x+=dx/d*40*dt;n.y+=dy/d*40*dt;}else{n.st='drop';n.t=0;S.picks.push({k:'cay',x:n.x+n.face*8,y:n.y});S.picks.push({k:'cay',x:n.x-n.face*4,y:n.y+6});S.bubbles.push({e:n,txt:'Evladım, çayın!',t:2.4,npc:1});}}
    else if(n.st==='drop'){if(n.t>1.4)n.st='out';}
    else{n.face=dx<0?1:-1;n.x-=dx/d*44*dt;n.y-=dy/d*44*dt;if(d>viewR()+20)n.gone=1;}}
  S.npcs=S.npcs.filter(n=>!n.gone);}
function updFx(dt){for(const f of S.fx)f.t+=dt;S.fx=S.fx.filter(f=>f.t<(f.k==='corpse'?1.4:f.k==='stamp'?.5:f.k==='fring'?.3:.25));S.ps=stepParticles(S.ps,dt);
  for(const t of S.texts){t.t-=dt;t.y-=16*dt;}S.texts=S.texts.filter(t=>t.t>0);
  for(const b of S.bubbles)b.t-=dt;S.bubbles=S.bubbles.filter(b=>b.t>0&&!b.e.dead&&!b.e.gone);if(S.flash>0)S.flash-=dt;S.shake=Math.max(0,S.shake-dt*14);}

/* ---------------- update ---------------- */
let joy=null;const keys={};
function update(dt){const p=S.p,hp0=p.hp;if(S.slowmo>0){S.slowmo-=dt;dt*=.3;}S.rt+=dt;if(S.plPend&&S.rt>=S.plPend.t){playerSay(S.plPend.txt);S.plPend=null;}
  if(p.hp/p.maxHp<.3&&S.rt>(S.lowCd||0)){S.lowCd=S.rt+25;quip('low');}S.hold=S.bosses.some(b=>b.type==='m55'&&!b.dead);const gdt=S.hold?0:dt*S.scale;S.t+=gdt;
  while(S.events.length&&S.t>=S.events[0].t){S.events.shift().f();if(S.over)return;}
  S.spawnT-=dt;if(S.spawnT<=0){const n=1+Math.floor(S.t/(quick?170:130));for(let i=0;i<n&&S.en.length<220;i++)spawnRing(pickType(S.t));S.spawnT=Math.max(.16,1-S.t*.001)/ease(S.t);}
  let ix=0,iy=0;if(joy){const dx=joy.x-joy.ox,dy=joy.y-joy.oy,L=Math.hypot(dx,dy);if(L>6){const m=Math.min(1,L/44);ix=dx/L*m;iy=dy/L*m;}}
  const kx=((keys.ArrowRight||keys.KeyD)?1:0)-((keys.ArrowLeft||keys.KeyA)?1:0),ky=((keys.ArrowDown||keys.KeyS)?1:0)-((keys.ArrowUp||keys.KeyW)?1:0);if(kx||ky){const L=Math.hypot(kx,ky);ix=kx/L;iy=ky/L;}
  const il=Math.hypot(ix,iy);if(p.freeze>0){p.freeze-=dt;ix=iy=0;}p.moving=il>.05&&p.freeze<=0;
  if(p.moving){const sm=((S.rule==='sal'&&S.t<200)?.85:1)*(S.kAura?.7:1);p.x+=ix*p.spd*sm*dt;p.y+=iy*p.spd*sm*dt;p.dx=ix/il;p.dy=iy/il;if(Math.abs(ix)>.1)p.face=ix<0?-1:1;S.moved+=dt;if(S.hint&&S.moved>.8){S.hint=false;$('hint').classList.add('off');}}
  p.hp=Math.min(p.maxHp,p.hp+p.regen*dt);
  buildGrid();updWeapons(dt);updShots(dt);updEnemies(dt);updGems(dt);updFx(dt);if(S.tut){tutStep(dt);if(S.over)return;}
  S.bubbleT-=dt;if(S.bubbleT<=0){S.bubbleT=1.8+Math.random()*1.4;const vis=S.en.filter(e=>!e.line&&!e.boss&&!e.seg&&onScreen(e,-20));if(vis.length&&S.bubbles.length<3)say(pick(vis));}
  if(p.hurt>0)p.hurt-=dt;
  // durum replikleri: ağır hasar, kalabalık, uzun duruş, son yarım saat
  if(!S.tut){if(p.hp<hp0)S.hurtAcc=(S.hurtAcc||0)+hp0-p.hp;S.hurtAcc=(S.hurtAcc||0)*Math.max(0,1-dt*.6);
    if(S.hurtAcc>p.maxHp*.15&&S.rt>(S.hurtCd||0)){S.hurtCd=S.rt+14;S.hurtAcc=0;quipC('hurt',.2);}
    S.crowdT=(S.crowdT||0)-dt;if(S.crowdT<=0){S.crowdT=1;let n=0;for(const e of S.en)if(!e.dead&&Math.abs(e.x-p.x)<48&&Math.abs(e.y-p.y)<40)n++;if(n>=16&&S.rt>(S.crowdCd||0)){S.crowdCd=S.rt+30;quipC('crowd',.2);}}
    S.idleT=p.moving?0:(S.idleT||0)+dt;if(S.idleT>7&&S.rt>(S.idleCd||0)){S.idleCd=S.rt+35;quipC('idle',.2);}
    if(S.t>=840&&!S.lateQ){S.lateQ=1;quip('late',.4);}}
  // player anim
  p.ft+=dt;const pa=p.anim==='attack'?'attack':(p.moving?'walk':'idle');if(p.anim!=='attack')p.anim=pa;const frs=FR[PERSONA[persona].spr][p.anim],fdt=DEF[PERSONA[persona].spr].anims[p.anim].dt;
  while(p.ft>=fdt){p.ft-=fdt;p.f++;if(p.f>=frs.length){if(p.anim==='attack'){p.anim=p.moving?'walk':'idle';}p.f=0;}}
  if(S.tut&&p.hp<p.maxHp*.3)p.hp=p.maxHp*.3;
  if(p.hp<=0){if(p.revive>0){p.revive--;p.hp=p.maxHp*.6;S.flash=.5;for(const e of S.en)if(!e.boss&&onScreen(e,20))e.kbx+=(e.x-p.x)*4;const em=persona==='mahmut'&&!S.emUsed;if(em){S.emUsed=1;banner('EMEKLİ KALKANI','Mahmut ayağa kalktı. Etrafındakiler geri savruldu.');playerSay('Ben emekliyim, beni kim kovacak?');}else{banner('RAPORLU GÜN','Doktor üç gün rapor yazdı. Sen yarım saatte döndün.');playerSay('Rapor da bir yetkinliktir.');}}else{p.hp=0;endGame(false);return;}}
  while(p.xp>=p.xpNext){p.xp-=p.xpNext;p.level++;p.xpNext=xpNeed(p.level);S.pendingLv++;}
  if(S.pendingLv>0&&!S.choosing)openLevelUp();}

/* ---------------- render ---------------- */
function hash(a,b){let h=Math.imul(a,374761393)+Math.imul(b,668265263);h=Math.imul(h^(h>>>13),1274126177);return(h^(h>>>16))>>>0;}
// Ofis zemini: 32 px halı karolar + IT dekoru. Yerleşim, Phaser'daki systems/office.ts ile aynı (hash'e bağlı, deterministik).
const OFFICE_D=96;
// Her 3. hücre satırı koridor (mobilyasız, açık halı). Tabelanın hücresi (-1,-1) boş.
const isCorridor=j=>((j%3)+3)%3===1;
function officeProps(i,j){if(i===-1&&j===-1)return [];if(isCorridor(j))return [];const h=hash(i,j),k=h%12,ox=i*OFFICE_D+8+((h>>>4)%18),oy=j*OFFICE_D+30+((h>>>12)%30);
  const extra=(h>>>20)%3===0?[['pplant',ox+82,oy-4]]:[];
  if(k<=4)return [['pdesk',ox+18,oy],['pchair',ox+20,oy+16],['pdesk',ox+56,oy],['pchair',ox+54,oy+16],...extra];
  if(k===5)return [['floorRaised',ox,oy],['prack',ox+8,oy],['prack',ox+24,oy],['prack',ox+40,oy]];
  if(k===6)return [['pboard',ox+20,oy],['pchair',ox+8,oy+12],['pchair',ox+34,oy+14],...extra];
  if(k===7)return [['pcooler',ox+10,oy],['pplant',ox+26,oy],['pdesk',ox+62,oy+6],['pchair',ox+64,oy+22]];
  if(k===8)return [['pcoffee',ox+10,oy],['pplant',ox+26,oy+2],['pdesk',ox+62,oy],['pchair',ox+64,oy+16]];
  if(k===9)return [['pbean',ox+12,oy],['pbean',ox+32,oy+4],['pplant',ox+50,oy-2],['pboard',ox+76,oy]];
  if(k===10)return [['pprinter',ox+12,oy],['pdesk',ox+50,oy],['pchair',ox+52,oy+16],...extra];
  return [['pdesk',ox+18,oy],['pchair',ox+20,oy+16],['pplant',ox+44,oy],...extra];}
function drawFloor(g,cx,cy){const T=16,x0=Math.floor(cx/T),x1=Math.floor((cx+LW)/T),y0=Math.floor(cy/T),y1=Math.floor((cy+LH)/T);
  for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++){const X=i*T-cx,Y=j*T-cy;const cor=isCorridor(Math.floor(j*T/OFFICE_D));g.fillStyle=cor?((((i>>1)+(j>>1))&1)?'#35304a':'#38334d'):(((i>>1)+(j>>1))&1)?'#2b2739':'#2f2a3e';g.fillRect(X,Y,T,T);const h=hash(i+7,j-3);
    g.fillStyle='#38324a';g.fillRect(X+(h%16),Y+((h>>>4)%16),1,1);if(h&32){g.fillStyle='#26222f';g.fillRect(X+((h>>>8)%16),Y+((h>>>12)%16),1,1);}}
  g.fillStyle='rgba(0,0,0,.22)';for(let i=x0;i<=x1;i++)if(!(i&1))g.fillRect(i*T-cx,0,1,LH);for(let j=y0;j<=y1;j++)if(!(j&1))g.fillRect(0,j*T-cy,LW,1);
  const D=OFFICE_D,a0=Math.floor(cx/D)-1,a1=Math.floor((cx+LW)/D),b0=Math.floor(cy/D)-1,b1=Math.floor((cy+LH)/D);
  for(let i=a0;i<=a1;i++)for(let j=b0;j<=b1;j++)for(const [k,x,y] of officeProps(i,j)){
    if(k==='floorRaised'){g.fillStyle='#3a3f4b';g.fillRect(x-cx,y-cy-30,56,36);g.fillStyle='#2e323c';for(let q=0;q<56;q+=8)g.fillRect(x-cx+q,y-cy-30,1,36);for(let q=0;q<36;q+=8)g.fillRect(x-cx,y-cy-30+q,56,1);continue;}
    const fr=SP[k],img=fr[k==='prack'?((Math.floor(performance.now()/400)+i+x)%fr.length+fr.length)%fr.length:0].n;g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(x-cx,y-cy,img.width*.45,2.5,0,0,TAU);g.fill();blit(g,img,x-cx,y-cy,1,1);}
  // Spawn tabelası: Kartal Yuvası
  const sx=-24-cx,sy=-46-cy;if(sx>-60&&sx<LW+20&&sy>-30&&sy<LH+30){g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(sx,sy,18,3,0,0,TAU);g.fill();blit(g,SP.psign[0].n,sx,sy,1,1);}}
function sprImg(e){const fl=e.flash>0;if(FR[e.spr]){const fr=FR[e.spr].walk;const f=fr[Math.floor(Math.max(0,e.anim*8+e.ph))%fr.length];return fl?f.w:f.n;}
  const arr=e.spr==='bedo'&&e.angry?SP.bedoA:SP[e.spr];const f=arr[Math.floor(Math.max(0,e.anim)*(arr[0].big?8:5))%arr.length];return fl?f.w:f.n;}
function blit(g,img,x,y,face,sc=1,big){const w=img.width*sc,h=img.height*sc;g.save();g.translate(Math.round(x),Math.round(y));if(face<0)g.scale(-1,1);g.drawImage(img,Math.round(-w/2),Math.round(-h+(big?3*sc:0)),Math.round(w),Math.round(h));g.restore();}
function render(){const g=lg;g.imageSmoothingEnabled=false;
  if(!S){g.fillStyle='#29233a';g.fillRect(0,0,LW,LH);return blitUp();}
  const p=S.p,sx=S.shake?Math.round((Math.random()-.5)*S.shake):0,sy=S.shake?Math.round((Math.random()-.5)*S.shake):0;const cx=Math.round(p.x-LW/2)+sx,cy=Math.round(p.y-LH/2-6)+sy;S.cam=[cx,cy];
  if(S.tut)drawBus(g,cx,cy);else drawFloor(g,cx,cy);
  const aura=S.w.semaver?'semaver':S.w.cay?'cay':null;
  if(aura&&!S.demo){const W=WD[aura],i=Math.min(S.w[aura]-1,W.r.length-1),R=W.r[i]*p.areaMul;g.fillStyle=aura==='semaver'?'rgba(192,57,43,.16)':'rgba(192,57,43,.1)';g.beginPath();g.ellipse(p.x-cx,p.y-8-cy,R,R*.8,0,0,TAU);g.fill();
    const n=aura==='semaver'?26:16;for(let k=0;k<n;k++){const a=S.rt*(aura==='semaver'?1.6:1.1)+k*TAU/n;g.fillStyle=k%3?'#c0392b':'#ff9a7a';g.fillRect(Math.round(p.x-cx+Math.cos(a)*R),Math.round(p.y-8-cy+Math.sin(a)*R*.8),1,1);}
    for(let k=0;k<(aura==='semaver'?6:3);k++){const a=S.rt*.7+k*2.1;g.fillStyle='rgba(255,255,255,.35)';g.fillRect(Math.round(p.x-cx+Math.cos(a)*R*.5),Math.round(p.y-20-cy-((S.rt*12+k*7)%14)),1,2);}}
  for(const c of S.code){const a=Math.min(1,(c.life-c.t)/.6),x=c.x-cx,y=c.y-cy;g.globalAlpha=.16*a;g.fillStyle='#5be0a3';g.beginPath();g.ellipse(x,y,c.R,c.R*.7,0,0,TAU);g.fill();g.globalAlpha=.85*a;
    const r=seeded(c.seed);for(let k=0;k<7;k++){let px0=x+(r()-.5)*c.R*1.5,py0=y+(r()-.5)*c.R;g.fillStyle=k%3?'#e9c46a':'#c98f2a';for(let j=0;j<8;j++){px0+=Math.cos(k+j*1.3)*2;py0+=Math.sin(k*2+j)*1.2;g.fillRect(Math.round(px0),Math.round(py0),1,1);}}
    g.fillStyle='#5be0a3';g.fillRect(Math.round(x-1),Math.round(y-1),1,3);g.fillRect(Math.round(x+2),Math.round(y-1),1,3);g.globalAlpha=1;}
  for(const gm of S.gems){const x=Math.round(gm.x-cx),y=Math.round(gm.y-cy);if(x<-4||y<-4||x>LW+4||y>LH+4)continue;const c=gm.v>=10?'#ffb020':gm.v>=3?'#5be0a3':'#5aa9ff';g.fillStyle=c;g.fillRect(x-1,y-2,3,5);g.fillRect(x-2,y-1,5,3);g.fillStyle='rgba(255,255,255,.7)';g.fillRect(x-1,y-1,1,1);}
  for(const k of S.picks){const img=SP[k.k][0].n;g.fillStyle='rgba(255,216,77,'+(.15+.1*Math.sin((k.a||0)*5))+')';g.beginPath();g.ellipse(k.x-cx,k.y-cy,8,4,0,0,TAU);g.fill();blit(g,img,k.x-cx,k.y-cy-Math.abs(Math.sin((k.a||0)*3))*3,1,1);}
  for(const b of S.bands){const u=Math.min(1,b.t/b.T),x0=Math.round(b.x-b.w/2-cx);g.fillStyle=b.hit?'rgba(255,93,115,.55)':'rgba(255,93,115,'+(.1+.22*u)+')';g.fillRect(x0,0,Math.round(b.w),LH);
    g.fillStyle='#ff5d73';g.fillRect(x0,0,1,LH);g.fillRect(x0+Math.round(b.w)-1,0,1,LH);if(!b.hit&&Math.floor(b.t*8)%2===0){g.fillStyle='#fff';digitsWord(g,'D',Math.round(b.x-cx-1),Math.round(p.y-cy-40));}}
  for(const q of S.posts){const u=q.t/q.T;g.strokeStyle='rgba(78,163,255,'+(.4+.5*u)+')';g.lineWidth=1;g.beginPath();g.ellipse(q.x-cx,q.y-cy,q.R*u,q.R*.7*u,0,0,TAU);g.stroke();g.beginPath();g.ellipse(q.x-cx,q.y-cy,q.R,q.R*.7,0,0,TAU);g.stroke();
    blit(g,SP.lipost[0].n,q.x-cx,q.y-cy-40*(1-u)-4,1,1);}
  for(const f of S.fx)if(f.k==='corpse'){const fr=FR[f.spr].death,i=Math.min(fr.length-1,Math.floor(f.t/.09));g.globalAlpha=f.t>1?(1.4-f.t)/.4:1;blit(g,fr[i].n,f.x-cx,f.y-cy,f.face,1,1);g.globalAlpha=1;}
  const list=[];for(const e of S.en){if(Math.abs(e.x-p.x)<LW/2+40&&Math.abs(e.y-p.y)<LH/2+50)list.push(e);}for(const n of S.npcs)list.push(n);if(S.crowd)for(const c of S.crowd)if(Math.abs(c.x-p.x)<LW/2+30)list.push(c);list.push(p);list.sort((a,b)=>a.y-b.y);
  for(const o of list){
    g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(o.x-cx,o.y-cy,o===p?6:(o.r||6)*(o.sc||1)*.9,2.5*(o.sc||1),0,0,TAU);g.fill();
    if(o===p){g.strokeStyle='rgba(255,216,77,.75)';g.lineWidth=1;g.beginPath();g.ellipse(o.x-cx,o.y-cy,8,3.5,0,0,TAU);g.stroke();const fr=FR[PERSONA[persona].spr][p.anim][Math.min(p.f,FR[PERSONA[persona].spr][p.anim].length-1)];const fl=p.hurt>0&&Math.floor(S.rt*30)%2===0;blit(g,fl?fr.w:fr.n,p.x-cx,p.y-cy,p.face,1,1);
      const r=p.hp/p.maxHp;g.fillStyle='rgba(0,0,0,.6)';g.fillRect(Math.round(p.x-cx-9),Math.round(p.y-cy+3),18,3);g.fillStyle=r>.5?'#5be0a3':r>.25?'#ffd84d':'#ff5d73';g.fillRect(Math.round(p.x-cx-8),Math.round(p.y-cy+4),Math.round(16*r),1);}
    else if(!o.type){const f=SP.murat[Math.floor(o.anim*8)%6];blit(g,f.n,o.x-cx,o.y-cy,o.face,1,1);}
    else{if(o.boss){const bc=BOSSC[o.type],pu=.5+.5*Math.sin(S.rt*6);g.strokeStyle=bc;g.globalAlpha=.45+.4*pu;g.lineWidth=1;g.beginPath();g.ellipse(o.x-cx,o.y-cy,18+pu*3,7+pu,0,0,TAU);g.stroke();g.beginPath();g.ellipse(o.x-cx,o.y-cy,24+pu*4,9+pu*1.5,0,0,TAU);g.stroke();g.globalAlpha=1;}
      if(o.boss&&o.wind>0){g.strokeStyle='#ff5d73';g.lineWidth=1;g.beginPath();g.ellipse(o.x-cx,o.y-cy,16,7,0,0,TAU);g.stroke();}
      if(o.type==='kidemli'){g.strokeStyle='rgba(200,160,110,.35)';g.setLineDash&&g.setLineDash([2,2]);g.beginPath();g.ellipse(o.x-cx,o.y-cy,34,34/1.4,0,0,TAU);g.stroke();g.setLineDash&&g.setLineDash([]);}
      if(o.type==='torpilli'&&!(o.stun>0)&&Math.floor(S.rt*6+o.ph)%5===0){g.fillStyle='#ffe08a';g.fillRect(Math.round(o.x-cx+5),Math.round(o.y-cy-22),1,1);g.fillRect(Math.round(o.x-cx-6),Math.round(o.y-cy-12),1,1);}
      if(o.stun>0){g.fillStyle='#ffd84d';g.fillRect(Math.round(o.x-cx-3+Math.sin(S.rt*10)*3),Math.round(o.y-cy-26),2,2);}
      const big=!!FR[o.spr]||(SP[o.spr]&&SP[o.spr][0].big);blit(g,sprImg(o),o.x-cx,o.y-cy-(o.spr==='bedo'?6+Math.sin(o.anim*3)*2:0),o.face,o.sc,big);}}
  for(const o of S.orbit)blit(g,SP.postit[0].n,o.x-cx,o.y-cy+4,1,1);
  if(S.tut){const ax=Math.round(p.x-cx),ay=Math.round(p.y-cy-38+Math.sin(S.rt*6)*2);g.fillStyle='#ffd84d';for(let k=0;k<4;k++)g.fillRect(ax-3+k,ay+k,7-k*2,1);g.fillRect(ax-1,ay-4,3,4);}
  for(const s of S.shots){if(s.k==='latte'){const u=s.t/s.T,x=p.x+(s.tx-p.x)*u,y=(s.sy??(s.sy=s.y))+(s.ty-(s.sy))*u-Math.sin(u*Math.PI)*18;s.cx=x;blit(g,SP.latte[0].n,x-cx,y-cy+4,Math.floor(u*8)%2?1:-1,1);}
    else{const im=SP[s.k==='atas'?'atas':s.k][0].n;g.save();g.translate(Math.round(s.x-cx),Math.round(s.y-cy));g.rotate(Math.round(s.rot/(Math.PI/4))*(Math.PI/4));g.drawImage(im,-Math.floor(im.width/2),-Math.floor(im.height/2));g.restore();}}
  for(const b of S.beams){const ox=p.x-cx,oy=p.y-12-cy,ex=ox+Math.cos(b.a)*b.len,ey=oy+Math.sin(b.a)*b.len,al=1-b.t/b.T;g.globalAlpha=.35*al+.2;g.strokeStyle=b.big?'#ffb3c0':'#ff5d73';g.lineWidth=Math.max(1,b.w);g.beginPath();g.moveTo(ox,oy);g.lineTo(ex,ey);g.stroke();g.globalAlpha=1;g.strokeStyle='#fff';g.lineWidth=1;g.beginPath();g.moveTo(ox,oy);g.lineTo(ex,ey);g.stroke();g.fillStyle='#ff2d55';g.fillRect(Math.round(ex)-1,Math.round(ey)-1,3,3);}
  for(const b of S.ebul)blit(g,SP[b.k][0].n,b.x-cx,b.y-cy+4,1,1);
  for(const f of S.fx){if(f.k==='arc'){const n=12;for(let k=0;k<=n;k++){const a=-1.3+k/n*2.2,r=f.R*(.7+.1*Math.sin(k));g.fillStyle=k<4?'#e9eef7':'#ffffff';g.globalAlpha=1-f.t/.25;g.fillRect(Math.round(f.x-cx+f.dir*Math.cos(a)*r),Math.round(f.y-cy+Math.sin(a)*r*.7),2,2);}g.globalAlpha=1;}
    else if(f.k==='stamp'){const a=1-f.t/.5,R=Math.round(f.R);g.globalAlpha=a;g.strokeStyle='#d63a52';g.lineWidth=2;g.strokeRect(Math.round(f.x-cx-R),Math.round(f.y-cy-R*.7),R*2,Math.round(R*1.4));g.fillStyle='#d63a52';digitsWord(g,'RED',Math.round(f.x-cx-5),Math.round(f.y-cy-2));g.globalAlpha=1;}
    else if(f.k==='lash'){const u=f.t/.25,ex=f.x-cx+f.dir*f.R*Math.min(1,u*2.2),ey=f.y-cy;g.globalAlpha=1-u;g.fillStyle=f.spr==='vip'?'#e6b422':'#2f6bff';const n=14;for(let k=0;k<=n;k++){const x=f.x-cx+(ex-(f.x-cx))*k/n,y=ey+Math.sin(k/n*Math.PI)*-6*(1-u)+Math.sin(k*1.3+f.t*30)*1;g.fillRect(Math.round(x),Math.round(y),1,f.spr==='vip'?2:1);}
      g.drawImage(SP[f.spr][0].n,Math.round(ex-3),Math.round(ey-4));if(f.spr==='vip'){g.fillStyle='rgba(230,180,34,.18)';g.fillRect(Math.round(Math.min(f.x-cx,ex)),Math.round(ey-12),Math.round(Math.abs(ex-(f.x-cx))),24);}g.globalAlpha=1;}
    else if(f.k==='chain'){g.globalAlpha=1-f.t/.25;for(let k=1;k<f.pts.length;k++){const [x1,y1]=f.pts[k-1],[x2,y2]=f.pts[k];const steps=Math.max(2,Math.round(Math.hypot(x2-x1,y2-y1)/4));for(let j=0;j<=steps;j++){const u=j/steps,jx=(j%2?1:-1)*(j&&j<steps?1:0);g.fillStyle=j%3?'#21a366':'#9cf0c0';g.fillRect(Math.round(x1+(x2-x1)*u-cx+jx),Math.round(y1+(y2-y1)*u-cy-jx),2,2);}g.fillStyle='#fff';g.fillRect(Math.round(x2-cx)-2,Math.round(y2-cy)-2,4,4);g.fillStyle='#21a366';g.fillRect(Math.round(x2-cx)-1,Math.round(y2-cy)-1,2,2);}g.globalAlpha=1;}
    else if(f.k==='ring'){g.strokeStyle=f.c;g.globalAlpha=1-f.t/.25;g.lineWidth=1;g.beginPath();g.ellipse(f.x-cx,f.y-cy,f.R*(f.t/.25+.3),f.R*.7*(f.t/.25+.3),0,0,TAU);g.stroke();g.globalAlpha=1;}
    else if(f.k==='fring'){const u=Math.min(1,f.t/.3);g.globalAlpha=(1-u)*.25;g.fillStyle='#9fd8b0';g.beginPath();g.ellipse(f.x-cx,f.y-cy,f.R*u,f.R*.8*u,0,0,TAU);g.fill();g.globalAlpha=1-u;g.strokeStyle='#9fd8b0';g.lineWidth=2;g.beginPath();g.ellipse(f.x-cx,f.y-cy,f.R*u,f.R*.8*u,0,0,TAU);g.stroke();g.strokeStyle='#e9f5ec';g.lineWidth=1;g.beginPath();g.ellipse(f.x-cx,f.y-cy,f.R*u*.82,f.R*.8*u*.82,0,0,TAU);g.stroke();g.globalAlpha=1;}}
  const pcopy=S.ps.map(q=>Object.assign({},q,{x:q.x-cx,y:q.y-cy}));drawParticles(g,pcopy,false);
  const low2=p.hp/p.maxHp<.3;if(p.hurt>0||low2){g.fillStyle='rgba(255,60,80,'+(p.hurt>0?.18:.07+.05*Math.sin(S.rt*6))+')';g.fillRect(0,0,LW,LH);}
  if(S.flash>0){g.fillStyle='rgba(255,255,255,'+S.flash+')';g.fillRect(0,0,LW,LH);}
  blitUp();overlay();}
const MINI={R:'111101110101101',E:'111100111100111',D:'110101101101110',C:'111100100100111',I:'111010010010111',N:'101111111111101'};
function digitsWord(g,w,x,y){for(const ch of w){const m=MINI[ch];for(let i=0;i<15;i++)if(m[i]==='1')g.fillRect(x+(i%3),y+Math.floor(i/3),1,1);x+=4;}}
function blitUp(){ctx.imageSmoothingEnabled=false;ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(low,0,0,LW*K,LH*K);}
function overlay(){if(!S||!S.cam)return;const [cx,cy]=S.cam;const fs=Math.round(11*DPR);ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font=`700 ${Math.round(12*DPR)}px 'Pixelify Sans', monospace`;ctx.lineWidth=3*DPR;ctx.strokeStyle='rgba(18,16,25,.9)';
  for(const t of S.texts){const x=(t.x-cx)*K,y=(t.y-cy)*K;ctx.globalAlpha=Math.min(1,t.t*3);ctx.strokeText(t.v,x,y);ctx.fillStyle=t.c||'#fff';ctx.fillText(t.v,x,y);}ctx.globalAlpha=1;
  ctx.font=`600 ${fs}px Rubik, system-ui, sans-serif`;
  for(const b of S.bubbles){const e=b.e,top=b.hero?36:e.boss?(e.spr==='bedo'?52:52):b.npc?36:(SP[e.spr]&&!SP[e.spr][0].big?18:34);const x=(e.x-cx)*K,y=(e.y-cy-top*(e.sc||1))*K-8*DPR;
    const tw=ctx.measureText(b.txt).width,w=tw+14*DPR,h=20*DPR;const bx=clamp(x-w/2,4,cv.width-w-4),by=y-h;ctx.globalAlpha=Math.min(1,b.t*3);
    ctx.fillStyle=b.hero?'#5be0a3':e.boss?BOSSC[e.type]:b.npc?'#ffd84d':'#f7f4ea';rr(ctx,bx,by,w,h,8*DPR);ctx.fill();ctx.beginPath();ctx.moveTo(x-5*DPR,by+h-1);ctx.lineTo(x,by+h+6*DPR);ctx.lineTo(x+5*DPR,by+h-1);ctx.fill();
    ctx.fillStyle=b.hero?'#0e2a1d':e.boss?'#120e1c':'#1b1724';ctx.fillText(b.txt,bx+w/2,by+h/2+DPR);ctx.globalAlpha=1;}
  {const lx=(-24-cx)*K,ly=(-40-cy)*K;if(lx>-200&&lx<cv.width+200&&ly>-40&&ly<cv.height+40){ctx.font=`800 ${Math.round(9*DPR)}px Rubik, system-ui, sans-serif`;ctx.lineWidth=3*DPR;ctx.strokeStyle='rgba(18,16,25,.9)';ctx.strokeText('ATAŞEHİR · 24. KAT · KARTAL YUVASI',lx,ly);ctx.fillStyle='#e6b422';ctx.fillText('ATAŞEHİR · 24. KAT · KARTAL YUVASI',lx,ly);}}
  ctx.font=`600 ${fs}px Rubik, system-ui, sans-serif`;
  // boss nameplates + off-screen arrows
  for(const e of S.bosses){if(e.seg||e.dead)continue;const bc=BOSSC[e.type],sx=(e.x-cx)*K,sy=(e.y-cy-14*(e.sc||1))*K;const mT=150*DPR,mB=110*DPR,mS=34*DPR;
    const on=sx>mS&&sx<cv.width-mS&&sy>mT*.6&&sy<cv.height-mB*.6;
    if(on){const w=70*DPR,y=(e.y-cy-46*(e.sc||1))*K;ctx.fillStyle='rgba(10,8,18,.75)';rr(ctx,sx-w/2-4*DPR,y-16*DPR,w+8*DPR,24*DPR,6*DPR);ctx.fill();
      ctx.font=`700 ${Math.round(10*DPR)}px 'Pixelify Sans', monospace`;ctx.fillStyle=bc;ctx.fillText(e.name,sx,y-8*DPR);ctx.fillStyle='rgba(255,255,255,.15)';ctx.fillRect(sx-w/2,y-1*DPR,w,4*DPR);ctx.fillStyle=bc;ctx.fillRect(sx-w/2,y-1*DPR,w*Math.max(0,e.hp/e.maxhp),4*DPR);}
    else{const cxs=cv.width/2,cys=cv.height/2,a=Math.atan2(sy-cys,sx-cxs),ca=Math.cos(a),sa=Math.sin(a);
      const tx=Math.abs(ca)>1e-3?(cv.width/2-mS)/Math.abs(ca):1e9,ty=sa<0?(cys-mT)/Math.abs(sa):(cv.height-cys-mB)/Math.max(1e-3,Math.abs(sa));const t=Math.min(tx,ty),ax=cxs+ca*t,ay=cys+sa*t;
      const pu=1+.12*Math.sin(S.rt*8),r=20*DPR*pu;ctx.save();ctx.translate(ax,ay);ctx.rotate(a);ctx.fillStyle=bc;ctx.beginPath();ctx.moveTo(r+12*DPR,0);ctx.lineTo(r-2*DPR,-9*DPR);ctx.lineTo(r-2*DPR,9*DPR);ctx.closePath();ctx.fill();ctx.restore();
      ctx.fillStyle='rgba(10,8,18,.9)';ctx.beginPath();ctx.arc(ax,ay,r,0,TAU);ctx.fill();ctx.lineWidth=3*DPR;ctx.strokeStyle=bc;ctx.stroke();
      const img=SP[e.spr][0].n,sc2=(r*1.5)/Math.max(img.width,img.height);ctx.imageSmoothingEnabled=false;ctx.drawImage(img,ax-img.width*sc2/2,ay-img.height*sc2/2,img.width*sc2,img.height*sc2);
      const dist=Math.round(Math.hypot(e.x-S.p.x,e.y-S.p.y)/8);ctx.font=`700 ${Math.round(10*DPR)}px 'Pixelify Sans', monospace`;ctx.lineWidth=3*DPR;ctx.strokeStyle='rgba(10,8,18,.9)';const ly=ay+r+11*DPR;ctx.strokeText(dist+' m',ax,ly);ctx.fillStyle=bc;ctx.fillText(dist+' m',ax,ly);}}
  if(joy&&!S.paused&&!S.choosing&&!S.over){const ox=joy.ox*DPR,oy=joy.oy*DPR;ctx.fillStyle='rgba(255,255,255,.08)';ctx.strokeStyle='rgba(255,255,255,.3)';ctx.lineWidth=2*DPR;ctx.beginPath();ctx.arc(ox,oy,52*DPR,0,TAU);ctx.fill();ctx.stroke();
    let dx=joy.x-joy.ox,dy=joy.y-joy.oy;const L=Math.hypot(dx,dy);if(L>44){dx=dx/L*44;dy=dy/L*44;}ctx.fillStyle='rgba(255,255,255,.38)';ctx.beginPath();ctx.arc(ox+dx*DPR,oy+dy*DPR,22*DPR,0,TAU);ctx.fill();}}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}

/* ---------------- demo background ---------------- */
function demo(){newGame();S.demo=true;const types=['zombie','zombie','yalaka','wa','mail','cal','zombie','dakika'];for(let i=0;i<30;i++){const e=spawn(types[i%types.length],(Math.random()-.5)*LW,(Math.random()-.5)*LH);const a=Math.random()*TAU;e.vx=Math.cos(a)*e.spd*.5;e.vy=Math.sin(a)*e.spd*.5;}}
function updDemo(dt){S.rt+=dt;S.p.x+=8*dt;const hw=LW/2+30,hh=LH/2+30;for(const e of S.en){e.anim+=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.face=e.vx<0?-1:1;if(e.x<S.p.x-hw)e.x+=hw*2;if(e.x>S.p.x+hw)e.x-=hw*2;if(e.y<S.p.y-hh)e.y+=hh*2;if(e.y>S.p.y+hh)e.y-=hh*2;}
  S.bubbleT-=dt;if(S.bubbleT<=0){S.bubbleT=1.4;if(S.bubbles.length<3)say(pick(S.en));}for(const b of S.bubbles)b.t-=dt;S.bubbles=S.bubbles.filter(b=>b.t>0);}
function renderDemo(){const g=lg;const cx=Math.round(S.p.x-LW/2),cy=Math.round(S.p.y-LH/2);S.cam=[cx,cy];drawFloor(g,cx,cy);const l=[...S.en].sort((a,b)=>a.y-b.y);for(const e of l){g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(e.x-cx,e.y-cy,6,2.5,0,0,TAU);g.fill();blit(g,sprImg(e),e.x-cx,e.y-cy,e.face,1,!!FR[e.spr]||(SP[e.spr]&&SP[e.spr][0].big));}
  g.fillStyle='rgba(10,8,18,.35)';g.fillRect(0,0,LW,LH);blitUp();overlay();}

/* ---------------- UI ---------------- */
const show=id=>{$(id).hidden=false;},hide=id=>{$(id).hidden=true;};
const hc={};function setT(id,v){if(hc[id]!==v){hc[id]=v;$(id).textContent=v;}}
function updHUD(){const p=S.p;setT('clock',S.tut?'06:'+String(20+Math.min(39,Math.floor(S.rt/2))).padStart(2,'0'):clockStr(S.t));setT('lvl','SV '+p.level);setT('kills','☠ '+p.kills);$('xpFill').style.width=(100*Math.min(1,p.xp/p.xpNext)).toFixed(1)+'%';
  const b=S.bosses.find(e=>!e.seg);$('clock').classList.toggle('alert',!!b);$('clock').classList.toggle('hold',!!S.hold);if(b){$('bossbar').hidden=false;setT('bossName',b.name);$('bossFill').style.width=(100*Math.max(0,b.hp/b.maxhp)).toFixed(1)+'%';}else $('bossbar').hidden=true;}
function kitItems(){const o=[];for(const id in S.w)o.push([WD[id].icon,WD[id].name,WD[id].evo?'★':S.w[id]]);for(const id in S.pas)o.push([PD[id].icon,PD[id].name,S.pas[id]]);return o;}
function updateKit(){$('kit').innerHTML=kitItems().map(([i,n,l])=>`<span title="${n}">${i}<small>${l}</small></span>`).join('');}
let bTO=null;function banner(t,s,danger){const el=$('banner');el.querySelector('.bt').textContent=S&&S.tut?$('clock').textContent:clockStr(S?S.t:0);el.querySelector('b').textContent=t;el.querySelector('.sub').textContent=s;el.classList.toggle('danger',!!danger);el.classList.remove('show');void el.offsetWidth;el.classList.add('show');clearTimeout(bTO);bTO=setTimeout(()=>el.classList.remove('show'),3400);if(danger)sfx('boss');}
function rollOptions(){const out=[];
  for(const v of EVOS)if(S.w[v.w]>=5&&S.pas[v.p]&&!S.w[v.to]&&!out.length)out.push({kind:'evo',id:v.to,from:v.w});
  const pool=[];const wc=Object.keys(S.w).length;for(const id in WD){if(WD[id].evo)continue;if(WD[id].only&&WD[id].only!==persona)continue;if(EVOS.some(v=>v.w===id&&S.w[v.to]))continue;const lv=S.w[id]||0;if(lv<5&&(lv||wc<6))pool.push({kind:'w',id,lv,wg:lv?2.2:WD[id].only?2.5:1});}
  for(const id in PD){const lv=S.pas[id]||0;if(lv<5)pool.push({kind:'p',id,lv,wg:lv?1.6:(EVOS.some(v=>v.p===id&&S.w[v.w])?2:1)});}
  while(out.length<3&&pool.length){let r=Math.random()*pool.reduce((a,b)=>a+b.wg,0),k=0;for(;k<pool.length-1;k++){r-=pool[k].wg;if(r<=0)break;}out.push(pool.splice(k,1)[0]);}
  while(out.length<3)out.push({kind:'heal',amt:out.length===2?999:40});
  return out.map(o=>{if(o.kind==='evo'){const v=EVOS.find(x=>x.to===o.id);return{...o,icon:WD[o.id].icon,name:'EVRİM: '+WD[o.id].name,tag:'ALTIN',desc:WD[v.w].name+' + '+PD[v.p].name+': '+WD[o.id].desc[0]};}
    if(o.kind==='w'){const d=WD[o.id];return{...o,icon:d.icon,name:d.name,tag:o.lv?'SV '+(o.lv+1):'YENİ',desc:d.desc[o.lv]};}
    if(o.kind==='p'){const d=PD[o.id];return{...o,icon:d.icon,name:d.name,tag:o.lv?'SV '+(o.lv+1):'YENİ',desc:d.desc};}
    return{...o,icon:o.amt>100?'🏖️':'🥯',name:o.amt>100?'Yıllık İzin':'Simit Molası',tag:'',desc:o.amt>100?'Canın tamamen dolar.':'40 can yenilenir.'};});}
function openLevelUp(){S.choosing=true;joy=null;renderCards(true);show('levelup');}
function renderCards(first){const box=$('cards');box.innerHTML='';$('lvSub').textContent='Seviye '+S.p.level+' · Bir kart seç';const opts=rollOptions();
  const rb=$('rerollBtn');rb.hidden=!(S.rerolls>0);rb.textContent='🔄 Yeniden değerlendir ('+S.rerolls+')';
  opts.forEach((o,i)=>{const b=document.createElement('button');b.className='card'+(o.kind==='p'?' pas':'')+(o.kind==='heal'?' heal':'')+(o.kind==='evo'?' evo':'');b.style.setProperty('--r',((i%2?1:-1)*(.4+Math.random()*.9)).toFixed(2)+'deg');b.style.animationDelay=(i*.06)+'s';
    b.innerHTML=`<span class="ic">${o.icon}</span><span><span class="nm">${o.name}${o.tag?`<em class="tg">${o.tag}</em>`:''}</span><span class="ds">${o.desc}</span></span>`;b.addEventListener('click',()=>choose(o));box.appendChild(b);});
  box.classList.add('locked');setTimeout(()=>box.classList.remove('locked'),260);sfx(opts[0].kind==='evo'?'evo':'lvl');}
function choose(o){if(!S||!S.choosing)return;const p=S.p;
  if(o.kind==='evo'){const v=EVOS.find(x=>x.to===o.id);delete S.w[v.w];S.w[v.to]=1;banner('EVRİM: '+WD[v.to].name,v.txt);quip('evo',.5);}else if(o.kind==='w')S.w[o.id]=(S.w[o.id]||0)+1;else if(o.kind==='p'){S.pas[o.id]=(S.pas[o.id]||0)+1;recompute();}else p.hp=Math.min(p.maxHp,p.hp+o.amt);
  if(o.kind!=='evo'&&Math.random()<.3)quip('lvl',.4);S.pendingLv--;hide('levelup');S.choosing=false;updateKit();}

/* ---------------- cutscenes ---------------- */
const cutCv=$('cutCv'),cg=cutCv.getContext('2d');cg.imageSmoothingEnabled=false;
function px(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);}
function personaFr(an,t,dt=.1){const fr=FR[PERSONA[persona].spr][an];return fr[Math.floor(t/dt)%fr.length].n;}
// Karanlık sahnelerde kalabalık simsiyah siluet değil, loş/mavimsi çizilir (siyah siluet hata gibi görünüyordu).
const dimCache=new Map();function dim(img){let c=dimCache.get(img);if(c)return c;c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d');x.drawImage(img,0,0);x.globalCompositeOperation='source-atop';x.fillStyle='rgba(22,26,52,.55)';x.fillRect(0,0,c.width,c.height);dimCache.set(img,c);return c;}
function crowd(g,t,y,n,seed,dark){const r=seeded(seed);for(let i=0;i<n;i++){const k=r()<.6?'zombie':'yalaka';const fr=FR[k].idle;const f=fr[Math.floor(t*4+i)%fr.length].n;const img=dark?dim(f):f;g.drawImage(img,Math.round(r()*150-10+Math.sin(t*2+i)*1),Math.round(y+r()*14));}}
const SC={
  home(g,t,o){px(g,0,0,160,90,o.ev?'#0b0c1c':'#0f1022');px(g,96,10,44,30,'#1b2347');const r=seeded(3);for(let i=0;i<16;i++){const x=98+Math.floor(r()*40),y=12+Math.floor(r()*26);px(g,x,y,1,1,Math.sin(t*2+i)>-.3?'#ffd84d':'#6a5a2a');}
    px(g,96,10,44,1,'#3a3f66');px(g,117,10,1,30,'#3a3f66');px(g,96,25,44,1,'#3a3f66');
    px(g,10,58,74,14,'#3b2f55');px(g,10,50,20,10,'#e8e0f0');px(g,28,52,56,12,'#5b4a8a');px(g,34,50,10,4,'#5b4a8a');px(g,10,72,4,10,'#2a2140');px(g,80,72,4,10,'#2a2140');
    px(g,88,62,24,20,'#4a3a2a');const ring=!o.ev&&Math.floor(t*4)%2===0;px(g,89,55,22,7,ring?'#6fc2ff':'#5a6a9a');digits(g,o.ev?'23:50':'05:40',90,56,'#0b0c1c',1);
    if(ring){px(g,88,52,2,2,'#ffd84d');px(g,108,52,2,2,'#ffd84d');px(g,98,49,2,2,'#ffd84d');}
    if(ring){px(g,30+Math.sin(t*30)*1,50,2,2,'#c4b6e8');}},
  street(g,t,o){px(g,0,0,160,90,'#0c0e1d');for(let i=0;i<6;i++)px(g,i*28,20+((i*13)%20),24,70,'#151a30');for(let i=0;i<30;i++){const r=seeded(i+9);px(g,r()*160,20+r()*60,1,1,r()<.5?'#ffd84d':'#30365a');}
    px(g,120,22,3,60,'#2a2f44');px(g,112,20,16,3,'#2a2f44');g.fillStyle='rgba(255,170,80,.18)';g.beginPath();g.moveTo(114,23);g.lineTo(100,82);g.lineTo(140,82);g.lineTo(126,23);g.fill();px(g,114,22,12,2,'#ffb35a');
    px(g,0,82,160,8,'#1c2138');for(let i=0;i<40;i++){const x=(i*37+t*60)%160,y=(i*23+t*140)%90;px(g,x,y,1,3,'rgba(160,180,255,.5)');}
    g.drawImage(personaFr('idle',t,.25),40,48);},
  metro(g,t,o){px(g,0,0,160,90,'#20253a');px(g,0,8,160,30,'#0d1022');for(let i=0;i<8;i++){const x=((i*31)-t*(o.ev?40:70))%180+180;px(g,x%180-10,14+(i%3)*6,8,2,o.ev?'#ff9a5a':'#ffd84d');}
    for(let x=0;x<160;x+=40)px(g,x,8,3,30,'#3a3f5a');px(g,0,6,160,2,'#9aa6b8');px(g,0,38,160,2,'#9aa6b8');for(let x=8;x<160;x+=22)px(g,x,4,2,12,'#c3c9d2');
    const sh=Math.round(Math.sin(t*9)*1);crowd(g,t,40+sh,9,o.ev?5:2,true);g.drawImage(personaFr(o.ev?'idle':'walk',t,.15),58,44+sh);crowd(g,t,50+sh,6,o.ev?7:4,true);px(g,0,84,160,6,'#14172a');},
  escal(g,t,o){px(g,0,0,160,90,'#1c2033');for(let i=0;i<9;i++){px(g,20+i*12,78-i*8,30,3,'#5b6577');px(g,20+i*12,81-i*8,30,1,'#2a2f44');}
    px(g,60,10,44,12,'#ffd84d');g.fillStyle='#1b1724';g.font='700 8px monospace';g.fillText(o.ev?'ÇALIŞIYOR':'ARIZALI',63,19);
    const k=(t*0.35)%1;g.drawImage(personaFr('walk',t,.12),Math.round(30+k*60),Math.round(48-k*40));crowd(g,t,56,4,11,true);},
  levent(g,t,o){const sky=g.createLinearGradient(0,0,0,90);sky.addColorStop(0,o.ev?'#140c22':'#2b2a55');sky.addColorStop(1,o.ev?'#3a1d2e':'#ff9a5a');g.fillStyle=sky;g.fillRect(0,0,160,90);
    if(!o.ev){px(g,74,58,12,12,'#ffd84d');}for(const [x,w,h] of [[10,22,70],[36,18,82],[58,28,88],[92,20,76],[116,30,84],[146,14,60]]){px(g,x,90-h,w,h,'#12101d');for(let y=90-h+4;y<86;y+=5)for(let xx=x+3;xx<x+w-2;xx+=4)px(g,xx,y,2,2,(xx*y)%7<2?'#ffd84d':'#262238');}
    px(g,0,80,160,10,'#0b0a14');g.drawImage(personaFr('walk',t,.1),Math.round(10+(t*14)%130),50);},
  turnike(g,t,o){px(g,0,0,160,90,'#2a2f44');px(g,0,70,160,20,'#3a4056');for(const x of [40,80,120]){px(g,x,46,8,26,'#9aa6b8');px(g,x+1,48,6,3,o.ev||Math.floor(t*3)%2?(o.ev?'#5be0a3':'#ff5d73'):'#3a2a2a');px(g,x+8,56,22,2,'#c3c9d2');}
    g.drawImage(personaFr('idle',t,.25),58,40);g.drawImage(SP.guard[Math.floor(t*2)%2].n,104,40);px(g,10,10,50,14,'#e9e4d6');g.fillStyle='#1b1724';g.font='700 8px monospace';g.fillText('PLAZA A.Ş.',14,20);},
  cay(g,t,o){px(g,0,0,160,90,'#3a2a22');px(g,0,62,160,28,'#5a4030');px(g,10,46,90,16,'#8a6a4a');px(g,10,44,90,3,'#a8845e');
    px(g,22,34,12,12,'#c9c9c9');px(g,24,30,8,4,'#c9c9c9');for(let i=0;i<4;i++)px(g,26+Math.sin(t*3+i)*2,24-i*4-((t*10)%4),2,2,'rgba(255,255,255,.4)');
    for(let i=0;i<5;i++){px(g,42+i*8,38,4,6,'#c0392b');px(g,42+i*8,37,4,1,'#f0d9c0');px(g,41+i*8,44,6,1,'#f7f7f2');}
    g.drawImage(SP.murat[o.ev?Math.floor(t*8)%6:0].n,100,36);if(!o.ev)g.drawImage(personaFr('idle',t,.25),126,40);g.fillStyle='rgba(255,180,90,.12)';g.fillRect(0,0,160,90);},
  inbox(g,t,o){px(g,0,0,160,90,'#1a1d2c');px(g,14,8,132,74,'#e9edf3');px(g,14,8,132,10,'#2f6bff');g.fillStyle='#fff';g.font='700 7px monospace';g.fillText(o.ev?'GELEN KUTUSU (1.311)':'GELEN KUTUSU (1.248)',18,15);
    for(let i=0;i<6;i++){const y=22+i*10;px(g,18,y,124,8,i===0?(Math.floor(t*3)%2?'#ffd6dc':'#fff'):'#fff');px(g,20,y+2,30,2,i===0?'#d63a52':'#9aa6b8');px(g,54,y+2,80,2,'#c3ccd9');}
    g.fillStyle='#d63a52';g.font='700 6px monospace';g.fillText(o.ev?'GM: Yarın sabah ilk iş':'RE:RE:FW: ACİL!!! Q4',54,26);},
  office(g,t,o){px(g,0,0,160,90,'#29233a');for(let x=0;x<160;x+=16)for(let y=0;y<90;y+=16)px(g,x,y,16,16,((x+y)/16)%2?'#2d2738':'#29233a');
    if(Math.floor(t*7)%9===0)px(g,0,0,160,90,'rgba(255,255,255,.06)');desk(g,10,20);desk(g,70,20);desk(g,10,56);desk(g,110,56);
    const zs=[[30,24],[90,24],[30,60],[130,60]];zs.forEach(([x,y],i)=>g.drawImage(FR.zombie.idle[Math.floor(t*4+i)%4].n,x-20,y-28));
    if(!o.ev)g.drawImage(personaFr('idle',t,.25),62,52);g.fillStyle=o.ev?'rgba(10,10,40,.35)':'rgba(0,0,0,0)';g.fillRect(0,0,160,90);},
  yemek(g,t,o){px(g,0,0,160,90,'#3a3346');px(g,0,62,160,28,'#4a4256');for(let x=0;x<160;x+=16)px(g,x,62,1,28,'#3f384c');
    px(g,104,40,56,24,'#9aa6b8');px(g,104,38,56,3,'#c3c9d2');px(g,108,26,50,10,'rgba(200,230,255,.28)');
    [116,132,148].forEach((x,i)=>{px(g,x-6,32,12,7,'#5b6577');px(g,x-5,32,10,2,i===0?'#8a3b1f':i===1?'#f4f1ea':'#e9c46a');for(let k=0;k<3;k++)px(g,x-2+Math.sin(t*3+k+i)*2,26-k*4-((t*8+i*3)%4),2,2,'rgba(255,255,255,.45)');});
    px(g,4,4,98,14,'#1b1724');g.fillStyle='#ffd84d';g.font='700 7px monospace';g.fillText('YEMEKHANE · KURU FASULYE',7,13);
    px(g,118,4,24,11,'#111');digits(g,o.clk||'12:00',120,7,'#ff5d73',1);
    for(let i=0;i<6;i++){const x=-24+((t*14)+i*22)%132;g.drawImage(SP.kseg[Math.floor(t*8+i)%6].n,Math.round(x),34);}},
  yemek2(g,t,o){px(g,0,0,160,90,'#3a3346');px(g,0,52,160,38,'#9aa6b8');px(g,0,50,160,3,'#c3c9d2');
    px(g,62,30,48,22,'#5b6577');px(g,64,30,44,6,'#8a3b1f');for(let i=0;i<14;i++)px(g,66+(i*7)%40,31+(i*3)%4,2,1,'#c0562f');
    for(let k=0;k<4;k++){px(g,68+k*11+Math.sin(t*3+k)*2,18-((t*10+k*5)%10),2,2,'rgba(255,255,255,.5)');}
    const up=Math.min(1,t/1.5);px(g,98,40-up*22,3,18,'#c3c9d2');px(g,94,58-up*22,10,4,'#c3c9d2');
    const k=SP.kuyruk[Math.floor(t*6)%6].n;g.drawImage(k,4,8,60,51);g.drawImage(personaFr('idle',t,.25),124,14);},
  bedoMail(g,t,o){px(g,0,0,160,90,'#1a1d2c');px(g,14,8,132,74,'#e9edf3');px(g,14,8,132,10,'#2f6bff');g.fillStyle='#fff';g.font='700 7px monospace';g.fillText('GELEN KUTUSU (1.312)',18,15);
    for(let i=0;i<6;i++){const y=22+i*10;px(g,18,y,124,8,i===0?(Math.floor(t*3)%2?'#e4f5ff':'#fff'):'#fff');px(g,20,y+2,30,2,i===0?'#2f6bff':'#9aa6b8');px(g,54,y+2,80,2,'#c3ccd9');}
    g.fillStyle='#2f6bff';g.font='700 6px monospace';g.fillText("İK: Bedo'ya hoş geldin!",54,26);
    const r=seeded(4);for(let i=0;i<26;i++){const x=r()*160,y=((r()*90)+t*30*(0.6+r()))%96-4;px(g,x,y,2,1,['#ffd84d','#ff5d8f','#5be0a3','#2fd0ff'][i%4]);}},
  bedoArr(g,t,o){px(g,0,0,160,90,'#29233a');for(let x=0;x<160;x+=16)for(let y=0;y<90;y+=16)px(g,x,y,16,16,((x+y)/16)%2?'#2d2738':'#29233a');
    desk(g,6,52);desk(g,124,52);[[22,56],[140,56]].forEach(([x,y],i)=>g.drawImage(FR.zombie.idle[Math.floor(t*4+i)%4].n,x-20,y-30));
    g.fillStyle='rgba(47,208,255,.14)';g.beginPath();g.moveTo(70,0);g.lineTo(90,0);g.lineTo(112,90);g.lineTo(48,90);g.fill();
    const img=SP.bedo[Math.floor(t*6)%4].n;g.drawImage(img,80-31,18+Math.round(Math.sin(t*3)*2),62,57);
    if(t>1.2){[[16,12],[134,12],[60,4]].forEach(([x,y],i)=>{if(t>1.2+i*.35)g.drawImage(SP.cal[Math.floor(t*4)%2].n,x,y);});}},
  gmElev(g,t,o){px(g,0,0,160,90,'#20232f');px(g,0,70,160,20,'#2c2f3d');px(g,46,14,68,62,'#3a3f52');px(g,50,18,30,58,'#9aa6b8');px(g,80,18,30,58,'#8a95a8');px(g,79,18,2,58,'#5b6577');
    px(g,68,4,24,9,'#111');digits(g,'24',73,6,'#ff9a3c',1);px(g,128,8,26,11,'#111');digits(g,'17:29',130,11,'#ff5d73',1);
    if(Math.random()<.25)px(g,0,0,160,90,'rgba(0,0,0,.35)');
    g.drawImage(FR.zombie.idle[0].n,4,40);g.drawImage(FR.yalaka.idle[Math.floor(t*6)%4].n,118,40);},
  gmRev(g,t,o){px(g,0,0,160,90,'#20232f');px(g,0,70,160,20,'#2c2f3d');px(g,46,14,68,62,'#3a3f52');const gap=Math.min(28,t*16);
    px(g,80-gap,18,gap*2,58,'#fff3c4');px(g,50,18,30-gap,58,'#9aa6b8');px(g,80+gap,18,30-gap,58,'#8a95a8');
    const gm=SP.gm[Math.floor(t*4)%6];g.drawImage(t>2.6?gm.n:gm.k,56,10,48,41);
    px(g,128,8,26,11,'#111');digits(g,'17:30',130,11,'#ff5d73',1);
    const yf=FR.yalaka.attack;g.drawImage(yf[Math.min(yf.length-1,Math.floor(t*6)%yf.length)].n,2,40);g.drawImage(yf[Math.floor(t*6+3)%yf.length].n,118,40);},
  perf(g,t,o){px(g,0,0,160,90,'#24202f');px(g,0,66,160,24,'#33293f');px(g,22,6,116,52,'#e9edf3');px(g,22,6,116,3,'#9aa6b8');
    for(let x=0;x<104;x++){const u=(x-52)/16,h=Math.round(36*Math.exp(-u*u));const c=Math.abs(x-52)<10?'#ffd84d':x<52?(x<34?'#ff5d73':'#ff9f6b'):(x>70?'#5be0a3':'#9fe0b8');if(!o.walk||t<.6)px(g,28+x,52-h,1,h,c);}
    px(g,28,52,104,1,'#3a3f52');g.fillStyle='#3a3f52';g.font='700 6px monospace';g.fillText('%20',34,49);g.fillText('%70',74,49);g.fillText('%10',118,49);
    px(g,40,62,80,6,'#5a4030');for(let i=0;i<4;i++)g.drawImage(FR.zombie.idle[Math.floor(t*4+i)%4].n,30+i*26,40);
    if(o.walk&&t>.6){const k=Math.min(1,(t-.6)/1.6),img=SP.can[Math.floor(t*6)%4].n;g.drawImage(img,Math.round(56),Math.round(8+k*30),46,36);}},
  black(g,t,o){px(g,0,0,160,90,'#000');if(o.alarm&&t>1.2){const ring=Math.floor(t*4)%2;px(g,60,30,40,24,'#111');px(g,62,32,36,20,ring?'#6fc2ff':'#2a3550');digits(g,'05:40',66,36,'#0b0c1c',2);}},
};
const MORNING=[
  {sc:'home',meta:'05:40 · EV, BEYLİKDÜZÜ',t:{pinar:'Alarm 05:40\'ta çaldı. Pınar duymadı; gece "5 AM sabah rutini" videosu izlerken uyuyakalmıştı. 06:15\'te panikle fırladı.',mahmut:'Mahmut 05:00\'te alarmsız uyandı. Otuz yıl çalışmış, üç ay emekli kalmış, maaş yetmemişti. Vücut hâlâ mesaiye ayarlıydı.',ibo:'İbo gece 03:00\'te prod alarmıyla uyandı, 05:40 alarmına kadar uyumadı. Alarmı da kendi yazdığı scriptle erteledi.',serkan:'Serkan 05:40\'ta uyandı. Önce LinkedIn\'e \"Erken kalkan yol alır\" yazdı, sonra 07:30\'a kadar uyudu.'}},
  {sc:'street',meta:'06:05 · KAPI ÖNÜ',t:'Dışarısı zifiri karanlık. Kasımda İstanbul\'da güneş beyaz yakalılara yalnızca hafta sonları görünür. O da yağmur yağmıyorsa.'},
  {sc:'metro',meta:'06:20 · METROBÜS',t:{pinar:'Metrobüs, fiziğin "iki cisim aynı yerde bulunamaz" ilkesini her sabah yeniden yargılar. Pınar "ilk iş günüm" story\'si çekti. Story\'de sadece birinin dirseği görünüyor.',mahmut:'Metrobüs, fiziğin "iki cisim aynı yerde bulunamaz" ilkesini her sabah yeniden yargılar. Mahmut\'a kimse yer vermedi. Vermeyenlerin çoğu da EYT\'liydi.',ibo:'Metrobüste İbo laptopu açıp prod loglarını okudu. Yanındaki amca \"Hacker mısın evladım?\" dedi. Keşke.',serkan:'Metrobüste Serkan üç kişiye kartvizit verdi. Biri şofördü. Şoför de \"hallederiz\" dedi.'}},
  {sc:'escal',meta:'07:55 · ÜNALAN AKTARMASI',t:'İkinci aktarma. Yürüyen merdiven yine bozuk; tamir ekibi 2019\'dan beri "yolda".'},
  {sc:'levent',meta:'08:40 · ATAŞEHİR',t:'Metrodan çıktığında güneş doğmuştu. Göremedin; plazanın gölgesindeydin. 24. kat: herkesin "Kartal Yuvası" dediği, kartalın uğramadığı yer. 2 saat 35 dakikada 38 kilometre. Bir at bunu daha hızlı yapardı, ama atın SGK\'sı yok.'},
  {sc:'turnike',meta:'08:52 · TURNİKE',t:'Kartın ilk gün okumuyor. Güvenlik "İK\'dan arasınlar" diyor. İK 10:00\'da açılıyor.'},
  {sc:'cay',meta:'08:58 · ÇAY OCAĞI',t:{pinar:'Murat Bey ince belli bardakta çay uzatıyor: "Hoş geldin evladım, ilk günün mü? Al çayını… Ama dikkat et, bu katta işler değişti."',mahmut:'Murat Bey bardağı bırakıp bakıyor: "Mahmut Abi, sen de mi döndün?" Çay ikram ediyor. "Dikkat et abi, bu katta işler değişti."',ibo:'Murat Bey çayı uzatıyor: \"İbo, dün gece yine sunucu mu düştü? Yüzün düşmüş evladım.\"',serkan:'Murat Bey çayı uzatıyor: \"Serkan, geçen ay bana da bir iş halledecektin.\" Serkan: \"Bu hafta hallederiz abi.\"'}},
  {sc:'inbox',meta:'08:59 · GELEN KUTUSU',t:'Genel Müdürlük\'ten "RE: RE: FW: ACİL!!!" maili: 5 dakikalık kısa bir toplantı. Gün boyu sürecek.'},
  {sc:'office',meta:'09:00 · AÇIK OFİS',t:'Herkes dönüşmüş. Anlatıcı: "Ve böylece, saatlerdir ayakta olan kahramanımızın iş günü resmen başladı." Murat Bey: "Ben çay ocağındayım. 18:00\'e kadar dayan."'},
];
const EVENING=[
  {sc:'office',meta:'17:59 · AÇIK OFİS',t:'Zombiler monitörlerinin başında kıpırdamadan duruyor; mesaiye kalıyorlar. "Bazıları hiç gitmez. Biz onlara kıdemli deriz."'},
  {sc:'inbox',meta:'18:00 · GELEN KUTUSU (1.311)',t:'17:58\'de Genel Müdür\'den "Yarın sabah ilk iş" maili. Okumadan kapatıyorsun. Okundu bilgisi gitti bile.'},
  {sc:'cay',meta:'18:01 · ÇAY OCAĞI',t:'Murat Bey bardakları yıkıyor. "Yarın yine gel evladım. Gelirsin, biliyorum."'},
  {sc:'turnike',meta:'18:03 · TURNİKE',t:'Kart ilk seferde okuyor. Anlatıcı: "Sistemin tek güvenilir anı, seni dışarı bıraktığı andır."'},
  {sc:'escal',meta:'18:45 · ÜNALAN',t:'Yürüyen merdiven çalışıyor. Yukarı doğru. Sen aşağı ineceksin.'},
  {sc:'metro',meta:'19:40 · AVCILAR',t:'Yağmur başlıyor. Şemsiyen ofiste. Şemsiyeler plazaların doğal yaşam alanıdır.'},
  {sc:'home',meta:'23:50 · YATAK',t:'Alarmı 05:40\'a kuruyorsun. Sonra 05:45\'e. Sonra 05:50\'ye.'},
  {sc:'black',meta:'',t:'Anlatıcı: "Ve döngü tamamlandı. Biyologlar bu davranışı göç olarak sınıflandırır. İnsan kaynakları ise kariyer olarak."',alarm:1},
];
const MID={
  can:[{sc:'perf',meta:'14:58 · TOPLANTI ODASI 3',t:'İK yıllık değerlendirme sonuçlarını projeksiyona yansıttı. %70 "beklentiyi karşılıyor", %20 "geliştirilmeli", %10 "üstün". Üstün kotası, Genel Müdür\'ün yeğenine ayrılmış.'},
    {sc:'perf',meta:'15:00 · PERFORMANS DÖNEMİ',t:'Grafik projeksiyondan indi ve masaların arasında yürümeye başladı. Anlatıcı: "İstatistik yalan söylemez. Ama İK\'nın elinde, susmayı öğrenir."',walk:1}],
  murat:[{sc:'cay',meta:'10:30 · ÇAY SAATİ',t:'Murat Bey tepsisiyle açık ofisin ortasına yürüdü. Zombiler bile yol verdi. Anlatıcı: "Bazı otoriteler unvandan gelmez. Demlikten gelir."'}],
  kuyruk:[{sc:'yemek',clk:'11:58',meta:'11:58 · YEMEKHANE KAPISI',t:'Kapı açılmadan iki dakika önce kuyrukta kırk kişi var. Anlatıcı: "Ofiste tek gerçek demokrasi yemekhane kuyruğudur. Müdür de sıraya girer. Girer, ama öne geçer."'},
    {sc:'yemek2',meta:'12:00 · KURU FASULYE GÜNÜ',t:{pinar:'Kepçe havaya kalktı, kuyruk canlandı. Pınar diyette olduğunu hatırladı. Kuyruk umursamadı; ona doğru geliyordu.',mahmut:'Kepçe havaya kalktı, kuyruk canlandı. Mahmut SSK kuyruklarından yetişme bir ustaydı. Ama bu kuyruk ona doğru geliyordu.'}}],
  bedo:[{sc:'bedoMail',meta:'16:25 · GELEN KUTUSU',t:'İK\'dan tüm şirkete: "Yeni dijital çalışanımız Bedo\'ya hoş geldin diyelim! Bedo bugünden itibaren raporlarınızı, maillerinizi ve bazılarınızı devralacak."'},
    {sc:'bedoArr',meta:'16:30 · AÇIK OFİS',t:'Bedo süzülerek geldi ve kimseye sormadan herkesin takvimine "Bedo ile tanışın" toplantısı koydu. Anlatıcı: "Evrim milyonlarca yıl sürer. Dijital dönüşüm ise bir pazartesi öğleden sonrası."'}],
  gm:[{sc:'gmElev',meta:'17:29 · ASANSÖR',t:'Asansör 24. katta durdu. Işıklar bir an titredi. Açık ofiste herkes aynı anda ekranına eğildi; meşgul görünmek de bir hayatta kalma becerisidir.'},
    {sc:'gmRev',meta:'17:30 · GENEL MÜDÜR',t:()=>dayIdx()===4?'Kapılar açıldı. "Arkadaşlar, kısa bir toplantı yapalım. Hafta sonu da bir bakarsınız artık." Bugün cumaydı. Kimse şaşırmadı; şaşırmak mesai saatleri içinde yapılmaz.':'Kapılar açıldı. "Arkadaşlar, Cuma 17:30\'da kısa bir toplantı yapalım. Hafta sonu da bir bakarsınız artık." Bugün '+['pazartesiydi','salıydı','çarşambaydı','perşembeydi'][dayIdx()]+'. Hafta sonu ise çoktan onundu.'}],
};
function midCut(list,fn){if(skipCuts||!S||S.demo){fn();return;}joy=null;playCut(list,false,fn,'Mesaiye dön');}
let cut=null;
function playCut(list,ev,done,last){if(cut)clearInterval(cut.typing);cut={list,ev,i:0,t:0,done,typing:null,last};show('cut');renderCutText();}
function renderCutText(){const c=cut.list[cut.i];$('cutMeta').textContent=c.meta;const txt=typeof c.t==='function'?c.t():typeof c.t==='string'?c.t:(c.t[persona]??c.t.pinar);const el=$('cutText');clearInterval(cut.typing);let k=0;el.textContent='';el.classList.add('typing');
  const C=cut;C.full=txt;C.typing=setInterval(()=>{k+=2;el.textContent=txt.slice(0,k);if(k>=txt.length||cut!==C){clearInterval(C.typing);C.typing=null;el.classList.remove('typing');}},24);
  $('cutDots').innerHTML=cut.list.map((_,j)=>`<i class="${j<=cut.i?'on':''}"></i>`).join('');$('cutNext').textContent=cut.i===cut.list.length-1?(cut.last||(cut.ev?'Yarına':'Kartını bas')):'Devam';cut.t=0;}
function cutNext(){if(!cut)return;if(cut.typing){clearInterval(cut.typing);cut.typing=null;$('cutText').textContent=cut.full;$('cutText').classList.remove('typing');return;}
  cut.i++;if(cut.i>=cut.list.length){const d=cut.done;hide('cut');cut=null;d&&d();}else renderCutText();}
function cutEnd(){if(!cut)return;clearInterval(cut.typing);const d=cut.done;hide('cut');cut=null;d&&d();}
function drawCut(dt){if(!cut)return;cut.t+=dt;const c=cut.list[cut.i];cg.imageSmoothingEnabled=false;cg.save();SC[c.sc](cg,cut.t,{ev:cut.ev,alarm:c.alarm,clk:c.clk,walk:c.walk});cg.restore();
  // letterbox vignette
  cg.fillStyle='rgba(0,0,0,.35)';cg.fillRect(0,0,160,3);cg.fillRect(0,87,160,3);}



/* ---------------- metrobüs tutorial (playable) ---------------- */
const SAYY=['Arkaya ilerleyelim!','Ayağıma bastın.','İnecek var mı?','Kapı kapı!','Çantanı önüne al.','Ünalan\'da iniyorum, dur.','Bu sefer de doldu.','Kimin teri bu?'];
const TUT_DOOR=430,TUT_Y=36;
function startTutorial(){initAudio();['title','pick','cut','over','pause','levelup','shop'].forEach(hide);newGame();S.tut={ph:0,sayT:2};S.scale=0;S.spawnT=1e9;S.events=[];S.crowd=[];
  const sprs=['dakika','guard','kidemli','hediye','torpilli','fikir','m55'];const r=seeded(7);
  for(let x=34;x<TUT_DOOR-20;x+=11){const n=1+Math.floor(r()*3);for(let k=0;k<n;k++){const y=-30+r()*60;if(Math.abs(x)<20&&Math.abs(y)<14)continue;S.crowd.push({type:'yolcu',spr:sprs[Math.floor(r()*sprs.length)],x,y,hx:x,hy:y,r:6,anim:0,ph:r()*TAU,face:r()<.5?-1:1,flash:0,sc:1});}}
  $('hud').hidden=false;$('dayChip').textContent='EĞİTİM';$('tutSkip').hidden=false;updateKit();
  $('hint').textContent='☝️ Parmağını sürükle · Kapıya kadar ilerle →';$('hint').classList.remove('off');
  banner('06:20 · METROBÜS','Ünalan\'da inmen lazım. Kapı sağda. Aradaki 140 kişi bunu bilmiyor.');}
function tutStep(dt){const p=S.p,T=S.tut;p.y=clamp(p.y,-TUT_Y,TUT_Y);
  for(const c of S.crowd){const dx=p.x-c.x,dy=(p.y-c.y)*1.3,d=Math.hypot(dx,dy);if(d<9&&d>.01){const pu=(9-d);p.x+=dx/d*pu*.55;p.y+=dy/d*pu*.4;c.x-=dx/d*pu*.45;c.y-=dy/d*pu*.3;c.face=dx<0?-1:1;}
    c.x+=(c.hx-c.x)*Math.min(1,dt*.8);c.y+=(c.hy-c.y)*Math.min(1,dt*.8);c.y=clamp(c.y,-TUT_Y,TUT_Y);}
  for(const e of S.en)e.y=clamp(e.y,-TUT_Y,TUT_Y);
  T.sayT-=dt;if(T.sayT<=0){T.sayT=1.6+Math.random()*1.5;const near=S.crowd.filter(c=>Math.abs(c.x-p.x)<70);if(near.length&&S.bubbles.length<3)S.bubbles.push({e:pick(near),txt:pick(SAYY),t:2.4});}
  if(T.ph===0&&p.x>140){T.ph=1;for(let i=0;i<7;i++){const e=spawn('zombie',p.x+60+i*14,-28+Math.random()*56);e.spd*=.8;}$('hint').classList.add('off');
    banner('UYUYAN YOLCULAR UYANDI','Saldırı otomatik. Sen sadece yürü ve onlara yaklaşma.');playerSay(persona==='pinar'?'Kulaklığım nerede?!':'Evladım bir yer verin, belim.');}
  if(T.ph===1&&S.en.length===0){T.ph=2;p.xp=p.xpNext;banner('TERFİ!','Her seviyede bir kart seç. Silahlar ve yetenekler birikir.');}
  if(T.ph===2&&!S.choosing&&p.level>1){T.ph=3;banner('ÜNALAN','Kapı açılıyor. 3 saniye. Koş.');}
  if(T.ph<3&&p.x>TUT_DOOR-16){p.x=TUT_DOOR-16;if(!T.shut){T.shut=1;playerSay(persona==='pinar'?'Kapı açılmıyor, önce şu zombiler.':'Durakta değiliz daha evladım.');}}
  if(T.ph>=3&&p.x>=TUT_DOOR-6){tutDone(true);}}
function tutDone(reached){if(!S||!S.tut)return;S.over=true;hide('levelup');hide('pause');$('tutSkip').hidden=true;$('hint').textContent='☝️ Parmağını sürükle ve yürü · Saldırı otomatik';$('hint').classList.add('off');
  SV.seenTut=true;save();$('hud').hidden=true;
  const rest=MORNING.slice(3);if(reached)rest.unshift({sc:'metro',meta:'07:55 · ÜNALAN',t:'Kapıdan fırlatıldın. Ceketinin bir düğmesi metrobüste kaldı. Anlatıcı: "Her sabah biraz eksik inersin. Buna kariyer denir."'});
  if(skipCuts)startRun();else playCut(rest,false,startRun);}
function drawBus(g,cx,cy){g.fillStyle='#14172a';g.fillRect(0,0,LW,LH);const top=Math.round(-50-cy),bot=Math.round(50-cy);
  g.fillStyle='#0d1022';g.fillRect(0,top-34,LW,30);for(let i=0;i<14;i++){const x=((i*53-S.rt*90-cx*.2)%(LW+60)+LW+60)%(LW+60)-30;g.fillStyle=i%3?'#ffd84d':'#ff9a5a';g.fillRect(Math.round(x),top-24+(i%3)*6,8,2);}
  g.fillStyle='#e9e4d6';g.fillRect(0,top-38,LW,4);g.fillRect(0,top-4,LW,4);g.fillRect(0,bot+2,LW,6);g.fillStyle='#d63a52';g.fillRect(0,bot+4,LW,1);
  g.fillStyle='#4a4f63';g.fillRect(0,top,LW,bot-top+2);g.fillStyle='#454a5d';for(let x=-((cx%6)+6)%6;x<LW;x+=6)g.fillRect(x,top,1,bot-top);
  g.fillStyle='#e6c84d';g.fillRect(0,Math.round(-40-cy),LW,1);g.fillRect(0,Math.round(40-cy),LW,1);
  for(let x=Math.floor(cx/26)*26;x<cx+LW+26;x+=26){g.fillStyle='#2f6bff';g.fillRect(x-cx,top+1,16,7);g.fillRect(x-cx,bot-7,16,7);g.fillStyle='#1f4fc7';g.fillRect(x-cx,top+7,16,1);g.fillRect(x-cx,bot-1,16,1);}
  for(let x=Math.floor(cx/48)*48;x<cx+LW+48;x+=48){g.fillStyle='#c3c9d2';g.fillRect(x-cx+20,top-4,1,bot-top+4);g.fillRect(x-cx+19,Math.round(-cy)-1,3,3);}
  const dx=Math.round(TUT_DOOR-cx),bl=Math.floor(S.rt*4)%2;g.fillStyle='#9aa6b8';g.fillRect(dx,top-38,22,bot-top+40);g.fillStyle='#c3c9d2';g.fillRect(dx+2,top-34,8,bot-top+30);g.fillRect(dx+12,top-34,8,bot-top+30);
  g.fillStyle=bl?'#5be0a3':'#1f8a4c';g.fillRect(dx+6,top-44,10,5);g.fillStyle='#0e2a1d';digitsWord(g,'IN',dx+7,top-43);}

/* ---------------- music: tiny procedural chiptune (asansör müziği, bozulmuş) ---------------- */
const MUS={next:0,step:0,nb:null};const NOTE=n=>440*Math.pow(2,(n-69)/12);
const BASS=[45,45,52,45,41,41,48,41,43,43,50,43,40,40,47,40];
const LEAD=[69,0,72,0,76,0,74,72,71,0,0,67,69,0,0,0];
const LEAD2=[76,0,74,72,71,0,72,74,76,0,79,0,76,0,0,0];
const LEADB=[69,72,76,72,69,72,76,79,68,71,76,71,68,71,76,80];
function hat(t,v){if(!MUS.nb){const b=AC.createBuffer(1,Math.floor(AC.sampleRate*.05),AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;MUS.nb=b;}
  const s=AC.createBufferSource();s.buffer=MUS.nb;const f=AC.createBiquadFilter();f.type='highpass';f.frequency.value=7000;const g=AC.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+.04);s.connect(f);f.connect(g);g.connect(AC.destination);s.start(t);s.stop(t+.05);}
function musTick(){if(!AC||muted||!S||S.demo||S.over||S.paused||cut||AC.state!=='running'){MUS.next=0;return;}
  const boss=S.bosses.some(b=>!b.seg&&!b.dead),spb=boss?.2:.268,now=AC.currentTime;if(MUS.next<now)MUS.next=now+.05;
  while(MUS.next<now+.3){const i=MUS.step%16,bar=Math.floor(MUS.step/16)%4,t=MUS.next,q=S.choosing?.4:1;
    tone(NOTE(BASS[i]-(bar===3&&!boss?2:0)),t,spb*.85,boss?'square':'triangle',(boss?.028:.045)*q);
    const L=boss?LEADB[i]:(bar%2?LEAD2:LEAD)[i];if(L)tone(NOTE(L),t,spb*(boss?.5:.75),'square',(boss?.014:.016)*q);
    if(S.t>150||boss||S.tut)hat(t,(i%2?.01:.018)*q);if(boss&&i%4===0)tone(70,t,.12,'sine',.07*q,40);if(S.hold&&i%8===0)tone(NOTE(81),t,.05,'square',.02);
    MUS.next+=spb;MUS.step++;}}
setInterval(musTick,90);

/* ---------------- meta flow ---------------- */
const DAYSHORT=['PZT','SAL','ÇAR','PER','CUM'];
function pickTwist(){const pool=TWISTS.filter(x=>(!x.who||x.who===persona)&&x.id!==SV.lastTwist);return pool[Math.floor(Math.random()*pool.length)];}
function buildEvening(tw,fri){const L=EVENING.slice(0,6);if(tw)L.push({sc:tw.sc,meta:tw.meta,t:tw.t});
  if(fri){L.push({sc:'home',meta:'23:50 · CUMA GECESİ',t:'Alarmı kapatıyorsun. İki gün. Kırk sekiz saat. Bunun on altısını Pazar akşamı sendromu yiyecek, ama şimdilik bunu bilmiyorsun.'});
    L.push({sc:'black',meta:'',t:'Anlatıcı: "Hafta sonu, beyaz yakanın şartlı tahliyesidir. Pazartesi 05:40\'ta imza vermeye dönmek kaydıyla."'});}
  else L.push(EVENING[6],EVENING[7]);return L;}
function morningShort(){const r=DAYRULE[dayIdx()],m=SV.next;const L=[{sc:'home',meta:'05:40 · '+dayName().toLocaleUpperCase('tr')+' · HAFTA '+weekNo(),t:r.line}];
  const sc={pzt:'street',sal:'escal',car:'yemek',per:'inbox',cum:'gmElev'}[r.id];
  L.push({sc,clk:'08:59',meta:'09:00 · BUGÜNÜN KURALI',t:r.rule+(m?' Ayrıca: '+NEXTFX[m]:'')});return L;}
function goMorning(){if(!SV.seenTut&&SV.day===0){SV.seenProlog=true;save();if(skipCuts)startTutorial();else playCut(MORNING.slice(0,3),false,startTutorial,'Metrobüse bin');return;}
  if(skipCuts){startRun();return;}if(!SV.seenProlog){SV.seenProlog=true;save();playCut(MORNING,false,startRun);}else playCut(morningShort(),false,startRun);}
function updTitle(){$('dayLine').innerHTML=`<b>Hafta ${weekNo()} · ${dayName()}</b><span>₺${SV.gold.toLocaleString('tr')} prim</span>`;$('shopBtn').hidden=SV.runs===0&&SV.gold===0;}
function renderShop(){$('shopGold').textContent='₺'+SV.gold.toLocaleString('tr');const box=$('upgList');box.innerHTML='';
  for(const id in UPG){const u=UPG[id],lv=upL(id),max=lv>=u.max,c=upCost(id);const row=document.createElement('div');row.className='upg';
    row.innerHTML=`<span class="ic">${u.icon}</span><span class="tx"><b>${u.name}</b><small>${u.desc}</small><i>${'■'.repeat(lv)}${'□'.repeat(u.max-lv)}</i></span>`;
    const b=document.createElement('button');b.className='buy';b.textContent=max?'TAMAM':'₺'+c;b.disabled=max||SV.gold<c;
    b.addEventListener('click',()=>{if(upL(id)>=u.max||SV.gold<upCost(id))return;SV.gold-=upCost(id);SV.up[id]=upL(id)+1;save();sfx('lvl');renderShop();});row.appendChild(b);box.appendChild(row);}}
let shopTimer=null;
function openShop(weekend){['title','over'].forEach(hide);$('shopHead').textContent=weekend?'HAFTA SONU · CUMARTESİ 11:20':'İK PORTALI · ÖZLÜK HAKLARI';
  $('shopTitle').textContent=weekend?'Hafta sonu':'Özlük Hakları';$('shopGo').textContent=weekend?'Pazartesi\'ye dön':'Kapat';$('shopGo').dataset.w=weekend?'1':'';
  $('shopText').textContent=weekend?'Uyandın ve hemen telefona baktın. Kimse yazmamış. Bu daha da endişe verici. Biriktirdiğin primi özlük haklarına yatır; İK bunlara "yan haklar" diyor, çünkü asıl haklar yan odada.':'İK portalı. Primlerini kalıcı haklara çevir. Her şey hak edilir; bazı şeyler sadece daha pahalıya hak edilir.';
  const cd=$('shopCd');clearInterval(shopTimer);cd.hidden=!weekend;
  if(weekend){let m=30*60+40;const tick=()=>{m=Math.max(0,m-23);const h=Math.floor(m/60),mm=m%60;cd.innerHTML=m>0?`Pazar akşamı sendromuna <b>${h}:${String(mm).padStart(2,'0')}</b>`:'<b>Pazar 18:00.</b> Sendrom başladı. Midende bir Pazartesi var.';if(!m)clearInterval(shopTimer);};tick();shopTimer=setInterval(tick,1000);}
  renderShop();show('shop');}
/* ---------------- flow ---------------- */
function updBest(){let b=0;try{b=+localStorage.getItem('of_best')||0;}catch(e){}$('best').textContent=b>0?(b>=T_END?'En iyi mesai: 18:00 · Tamamlandı':'En iyi mesai: '+clockStr(b)+'\'e kadar'):'';}
function toTitle(){['pick','cut','over','pause','levelup','shop'].forEach(hide);$('tutSkip').hidden=true;clearInterval(shopTimer);updTitle();$('hud').hidden=true;$('hint').classList.add('off');$('banner').classList.remove('show');demo();updBest();show('title');}
function buildPick(){const r=DAYRULE[dayIdx()];$('pickRule').innerHTML=`<b>${dayName()} · Hafta ${weekNo()}</b>${r.rule}${SV.next?'<br><em>'+NEXTFX[SV.next]+'</em>':''}`;
  const U=$('lockGrid').children;const prog=[[SV.runs,25,'run'],null,null,null,[SV.earned,5000,'₺'],[SV.fesih,10,'Fesih']];prog.forEach((q,i)=>{if(q&&U[i])U[i].querySelector('small').textContent=Math.min(q[0],q[1]).toLocaleString('tr')+' / '+q[1].toLocaleString('tr');});
  const box=$('pcards');box.innerHTML='';for(const k of Object.keys(PERSONA)){const P=PERSONA[k];const b=document.createElement('button');b.className='pcard'+(k===persona?' on':'');b.dataset.k=k;
  b.innerHTML=`<canvas width="40" height="34"></canvas><span><span class="lk">${P.lakap}</span><span class="nm">${P.name}</span><span class="tx">${P.txt}</span><span class="q">${P.q}</span></span>`;
  b.addEventListener('click',()=>{persona=k;box.querySelectorAll('.pcard').forEach(x=>x.classList.toggle('on',x.dataset.k===k));});box.appendChild(b);}}
function drawPick(t){$('pcards').querySelectorAll('.pcard').forEach(b=>{const c=b.querySelector('canvas'),g=c.getContext('2d');g.clearRect(0,0,40,34);const fr=FR[PERSONA[b.dataset.k].spr][b.dataset.k===persona?'walk':'idle'];g.drawImage(fr[Math.floor(t*10)%fr.length].n,0,0);});}
function startRun(){initAudio();$('tutSkip').hidden=true;['title','pick','cut','over','pause','levelup','shop'].forEach(hide);newGame();$('hud').hidden=false;updateKit();$('dayChip').textContent=DAYSHORT[dayIdx()];setTimeout(()=>{if(S&&!S.demo&&!S.over&&S.t<20)banner(dayName().toLocaleUpperCase('tr')+' · HAFTA '+weekNo(),DAYRULE[dayIdx()].rule+(S.mod?' '+NEXTFX[S.mod]:''));},1600);$('hint').classList.remove('off');setTimeout(()=>$('hint').classList.add('off'),6000);}
function endGame(win){if(S.over)return;S.over=true;S.win=win;joy=null;sfx(win?'win':'lose');
  const wasFri=dayIdx()===4,tw=win?pickTwist():null;S.twist=tw;const pay=payout(win);SV.gold+=pay.total;SV.earned+=pay.total;SV.runs++;SV.kills+=S.p.kills;
  if(win){SV.wins++;SV.next=tw.next||null;SV.lastTwist=tw.id;SV.day++;}else{SV.fesih++;SV.next=null;}S.weekEnd=win&&wasFri;save();
  let best=0;try{best=+localStorage.getItem('of_best')||0;}catch(e){}const surv=Math.min(S.t,T_END);if(surv>best){best=surv;try{localStorage.setItem('of_best',String(surv));}catch(e){}}
  const fill=()=>{$('oHead').textContent=win?'MESAİ TUTANAĞI · 18:00':'FESİH BİLDİRİMİ';const st=$('oStamp');st.textContent=win?'ONAYLANDI':'REDDEDİLDİ';st.classList.toggle('ok',win);
    $('oTitle').textContent=win?'Mesai bitti!':'Yaka paça uğurlandınız';$('oText').textContent=win?(S.weekEnd?'Haftayı bitirdin. Hafta sonu seni bekliyor; Pazartesi de seni bekliyor, ama daha sabırlı.':'Yarın: '+dayName().toLocaleUpperCase('tr')+'. '+DAYRULE[dayIdx()].rule)+(tw&&tw.eff?' '+tw.eff:''):(LOSE[S.killer]||LOSE.zombie)+' Anlatıcı: "Kovulmak, İstanbul\'da oturarak eve dönmenin bilinen tek yoludur." Yarın aynı gün, başka bir plazada yeniden başvuruyorsun.';
    $('oPrim').innerHTML=`<span>Prim</span><b>+₺${pay.total}</b>${pay.why.length?`<em>${pay.why.join(' · ')} (×${pay.mult})</em>`:''}<span class="tot">Kasa: ₺${SV.gold.toLocaleString('tr')}</span>`;
    $('againBtn').textContent=S.weekEnd?'Hafta sonu':win?'Ertesi sabah':'Yeniden başvur';
    $('sClock').textContent=clockStr(S.t);$('sLvl').textContent=S.p.level;$('sKills').textContent=S.p.kills;$('sBest').textContent=clockStr(best);
    $('oKit').innerHTML=kitItems().map(([i,n,l])=>`<span>${i} ${n} · ${l}</span>`).join('');$('hud').hidden=true;show('over');};
  setTimeout(()=>{if(!S||!S.over)return;if(win&&!skipCuts){$('hud').hidden=true;playCut(buildEvening(tw,S.weekEnd),true,fill);}else fill();},win?600:900);}
function pauseGame(){if(!S||S.demo||S.over||S.choosing||S.paused||cut)return;S.paused=true;joy=null;$('pClock').textContent=clockStr(S.t);$('pKit').innerHTML=kitItems().map(([i,n,l])=>`<span>${i} ${n} · ${l}</span>`).join('');show('pause');}

$('startBtn').addEventListener('click',()=>{initAudio();hide('title');buildPick();show('pick');});
$('pickGo').addEventListener('click',()=>{initAudio();hide('pick');goMorning();});
$('shopBtn').addEventListener('click',()=>openShop(false));$('tutBtn').addEventListener('click',()=>{initAudio();hide('title');startTutorial();});$('tutSkip').addEventListener('click',()=>tutDone(false));$('shopGo').addEventListener('click',()=>{clearInterval(shopTimer);hide('shop');if($('shopGo').dataset.w)goMorning();else toTitle();});
$('rerollBtn').addEventListener('click',()=>{if(!S||!S.choosing||S.rerolls<=0)return;S.rerolls--;renderCards();});
$('cutNext').addEventListener('click',cutNext);$('cutCv').addEventListener('click',cutNext);$('cutSkip').addEventListener('click',cutEnd);
const setOpt=()=>{$('optFull').classList.toggle('on',!quick);$('optQuick').classList.toggle('on',quick);$('optSound').textContent='Ses: '+(muted?'kapalı':'açık');$('optSound').classList.toggle('on',!muted);$('optSkip').textContent='Ara sahneler: '+(skipCuts?'kapalı':'açık');$('optSkip').classList.toggle('on',!skipCuts);
  try{localStorage.setItem('of_quick',quick?'1':'0');localStorage.setItem('of_mute',muted?'1':'0');localStorage.setItem('of_skip',skipCuts?'1':'0');}catch(e){}};
$('optFull').addEventListener('click',()=>{quick=false;setOpt();});$('optQuick').addEventListener('click',()=>{quick=true;setOpt();});
$('optSound').addEventListener('click',()=>{muted=!muted;initAudio();setOpt();});$('optSkip').addEventListener('click',()=>{skipCuts=!skipCuts;setOpt();});
$('pauseBtn').addEventListener('click',pauseGame);$('resumeBtn').addEventListener('click',()=>{S.paused=false;hide('pause');initAudio();});$('quitBtn').addEventListener('click',toTitle);
$('againBtn').addEventListener('click',()=>{hide('over');if(S&&S.weekEnd)openShop(true);else goMorning();});$('menuBtn').addEventListener('click',toTitle);
cv.addEventListener('pointerdown',e=>{if(!S||S.demo||S.over||S.paused||S.choosing||joy)return;joy={id:e.pointerId,ox:e.clientX,oy:e.clientY,x:e.clientX,y:e.clientY};e.preventDefault();});
window.addEventListener('pointermove',e=>{if(!joy||e.pointerId!==joy.id)return;joy.x=e.clientX;joy.y=e.clientY;const dx=joy.x-joy.ox,dy=joy.y-joy.oy,L=Math.hypot(dx,dy);if(L>60){joy.ox=joy.x-dx/L*60;joy.oy=joy.y-dy/L*60;}});
const endJoy=e=>{if(joy&&e.pointerId===joy.id)joy=null;};window.addEventListener('pointerup',endJoy);window.addEventListener('pointercancel',endJoy);
document.addEventListener('touchmove',e=>{if(e.target===cv)e.preventDefault();},{passive:false});document.addEventListener('gesturestart',e=>e.preventDefault());
window.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Escape'||e.code==='KeyP'){if(S&&S.paused){S.paused=false;hide('pause');}else pauseGame();}});
window.addEventListener('keyup',e=>{keys[e.code]=false;});document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame();});

let last=performance.now(),pt=0;
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;pt+=dt;
  if(S){if(S.demo){updDemo(dt);renderDemo();}else{if(!S.paused&&!S.choosing&&!S.over&&!cut)update(dt);else if(S.over)updFx(dt);const frozen=S.choosing||S.paused||!!cut;if(!frozen||!S.frz){render();updHUD();}S.frz=frozen;}}
  if(!$('pick').hidden)drawPick(pt);drawCut(dt);requestAnimationFrame(frame);}
setOpt();toTitle();requestAnimationFrame(frame);
