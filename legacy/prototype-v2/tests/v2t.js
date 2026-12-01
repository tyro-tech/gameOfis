const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--mute-audio']});const pg=await b.newPage({...devices['iPhone 14 Pro'],deviceScaleFactor:2});
const errs=[];pg.on('pageerror',e=>errs.push('PAGE '+e.message+' '+(e.stack||'').split('\n')[1]));pg.on('console',m=>{if(m.type()==='error'&&!m.text().includes('ERR_TUNNEL'))errs.push(m.text())});
await pg.goto('file://'+require('path').resolve(__dirname,'../index.html'));await pg.waitForTimeout(1200);await pg.screenshot({path:'v2_title.png'});
await pg.evaluate(()=>{SV.seenTut=true;});await pg.click('#startBtn');await pg.waitForTimeout(500);await pg.screenshot({path:'v2_pick.png'});
await pg.click('#pickGo');await pg.waitForTimeout(1500);await pg.screenshot({path:'v2_cut1.png'});
for(let i=0;i<5;i++){await pg.click('#cutNext');await pg.waitForTimeout(80);await pg.click('#cutNext');await pg.waitForTimeout(400);}
await pg.screenshot({path:'v2_cut2.png'});
await pg.click('#cutSkip');await pg.waitForTimeout(600);await pg.evaluate(()=>{skipCuts=true;});
const sim=async(secs,tag)=>pg.evaluate(([secs])=>{const log=[];let lv=0;const steps=Math.round(secs/0.05);
  for(let f=0;f<steps&&!S.over;f++){joy={id:1,ox:200,oy:400,x:200+Math.cos(f/90)*50,y:400+Math.sin(f/70)*50};update(0.05);if(S.p.hp<40)S.p.hp=S.p.maxHp;
    if(S.choosing){choose(rollOptions()[0]);lv++;}if(f%1200===0)log.push([clockStr(S.t),S.en.length,S.p.level,S.p.kills,S.bosses.map(b=>b.type+':'+Math.round(b.hp)).join(',')]);}
  joy=null;return {log,over:S.over,win:S.win,t:Math.round(S.t),lv,kit:kitItems().map(k=>k[1]+k[2]).join(', ')};},[secs]);
let r=await sim(330,'a');console.log(JSON.stringify(r));
await pg.evaluate(()=>render());await pg.waitForTimeout(100);await pg.screenshot({path:'v2_game1.png'});
r=await sim(1200,'b');console.log(JSON.stringify(r));
await pg.waitForTimeout(1500);await pg.screenshot({path:'v2_evening.png'});
console.log('cut open',await pg.evaluate(()=>!!cut&&cut.ev));
await pg.evaluate(()=>cutEnd());await pg.waitForTimeout(400);await pg.screenshot({path:'v2_over.png'});
// Mahmut quick mode run
await pg.click('#menuBtn');await pg.waitForTimeout(300);
await pg.evaluate(()=>{quick=true;persona='mahmut';skipCuts=true;});await pg.click('#startBtn');await pg.waitForTimeout(200);await pg.evaluate(()=>{persona='mahmut';});await pg.click('#pickGo');await pg.waitForTimeout(300);
r=await sim(320,'c');console.log('MAHMUT QUICK',JSON.stringify(r));
console.log('ERR',JSON.stringify(errs.slice(0,8)));await b.close();})();
