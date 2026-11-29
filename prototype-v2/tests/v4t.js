const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--mute-audio']});const pg=await b.newPage({...devices['iPhone 14 Pro'],deviceScaleFactor:2});
const errs=[];pg.on('pageerror',e=>errs.push('PAGE '+e.message+' '+(e.stack||'').split('\n')[1]));pg.on('console',m=>{if(m.type()==='error'&&!m.text().includes('ERR_TUNNEL'))errs.push(m.text())});
await pg.goto('file://'+require('path').resolve(__dirname,'../index.html'));await pg.waitForTimeout(800);
// sprite sheet
await pg.evaluate(()=>{const c=document.createElement('canvas');c.id='dbgc';c.width=360;c.height=120;c.style.cssText='position:fixed;left:0;top:0;z-index:999;width:360px;height:120px;image-rendering:pixelated;background:#29233a';document.body.appendChild(c);const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  const ks=['torpilli','kidemli','fikir','hediye','m55','onay','can','gradeD','gradeC','kv','altinkv','yaka','vip','lipost'];let x=4;for(const k of ks){const im=SP[k][0].n;g.drawImage(im,x,4,im.width*2,im.height*2);x+=im.width*2+4;if(x>320){x=4;}}
  let x2=4;for(const k of ['torpilli','kidemli','fikir','hediye','m55']){for(let f=0;f<6;f+=2){const im=SP[k][f].n;g.drawImage(im,x2,80-im.height+30);x2+=im.width;}}});
await pg.waitForTimeout(200);await pg.screenshot({path:'n_sheet.png',clip:{x:0,y:0,width:360,height:120}});
await pg.evaluate(()=>document.getElementById('dbgc').remove());
await pg.evaluate(()=>{quick=false;skipCuts=true;localStorage.removeItem('of_save_v1');SV=defSave();SV.seenProlog=true;});
await pg.click('#startBtn');await pg.waitForTimeout(200);await pg.click('#pickGo');await pg.waitForTimeout(300);
// give all new weapons
await pg.evaluate(()=>{S.w={kart:5,kartvizit:5,excel:5,lazer:5,post:5,latte:1};S.pas={terfi:1,ayakkabi:1,espresso:1,monitor:1,linkedin:1};recompute();});
const sim=async(secs,cheat=true,shotAt=[])=>pg.evaluate(([secs,cheat])=>{const steps=Math.round(secs/0.05);const ev=[];let seen={};
  for(let f=0;f<steps&&!S.over;f++){joy={id:1,ox:200,oy:400,x:200+Math.cos(f/90)*50,y:400+Math.sin(f/70)*50};update(0.05);if(cheat&&S.p.hp<40)S.p.hp=S.p.maxHp;
    if(S.choosing){const o=rollOptions();const evo=o.find(x=>x.kind==='evo');choose(evo||o[0]);if(evo)ev.push(clockStr(S.t)+' '+evo.id);}
    for(const e of S.en){if(!seen[e.type]){seen[e.type]=clockStr(S.t);}}}
  joy=null;return {over:S.over,win:S.win,t:Math.round(S.t),clock:clockStr(S.t),evos:ev,seen,kit:kitItems().map(k=>k[1]+k[2]).join(', ')};},[secs,cheat]);
let r=await sim(250);console.log(JSON.stringify(r));
await pg.evaluate(()=>render());await pg.waitForTimeout(100);await pg.screenshot({path:'n_weap.png'});
r=await sim(240);console.log(JSON.stringify(r));
await pg.evaluate(()=>render());await pg.screenshot({path:'n_mid.png'});
// jump to can boss
r=await sim(130);console.log('can',JSON.stringify(r),await pg.evaluate(()=>S.bosses.map(b=>b.type+':'+Math.round(b.hp)).join(',')));
await pg.evaluate(()=>{const c=S.bosses.find(b=>b.type==='can');if(c){c.x=S.p.x+40;c.y=S.p.y;c.st=0.01;}});await sim(1.2);await pg.evaluate(()=>render());await pg.screenshot({path:'n_can.png'});
r=await sim(310);console.log('late',JSON.stringify(r),await pg.evaluate(()=>S.bosses.map(b=>b.type+':'+Math.round(b.hp)).join(',')+' hold='+S.hold));
await pg.evaluate(()=>{const c=S.bosses.find(b=>b.type==='m55');if(c){c.x=S.p.x+30;c.y=S.p.y;}render();updHUD();});await pg.screenshot({path:'n_m55.png'});
r=await sim(80);console.log('end',JSON.stringify(r));
console.log('ERR',JSON.stringify(errs.slice(0,8)));await b.close();})();
