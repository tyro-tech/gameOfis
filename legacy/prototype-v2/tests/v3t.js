const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--mute-audio']});const pg=await b.newPage({...devices['iPhone 14 Pro'],deviceScaleFactor:2});
const errs=[];pg.on('pageerror',e=>errs.push('PAGE '+e.message+' '+(e.stack||'').split('\n')[1]));pg.on('console',m=>{if(m.type()==='error'&&!m.text().includes('ERR_TUNNEL'))errs.push(m.text())});
await pg.goto('file://'+require('path').resolve(__dirname,'../index.html'));await pg.waitForTimeout(1000);await pg.screenshot({path:'m_title0.png'});
await pg.evaluate(()=>{quick=true;SV.seenTut=true;});
const sim=async(secs,cheat=true)=>pg.evaluate(([secs,cheat])=>{const steps=Math.round(secs/0.05);
  for(let f=0;f<steps&&!S.over;f++){joy={id:1,ox:200,oy:400,x:200+Math.cos(f/90)*50,y:400+Math.sin(f/70)*50};update(0.05);if(cheat&&S.p.hp<40)S.p.hp=S.p.maxHp;
    if(S.choosing){choose(rollOptions()[0]);}}
  joy=null;return {over:S.over,win:S.win,t:Math.round(S.t),rule:S.rule,mod:S.mod,lv:S.p.level,maxHp:S.p.maxHp,segs:S.en.filter(e=>e.type==='kseg').length};},[secs,cheat]);
await pg.click('#startBtn');await pg.waitForTimeout(300);await pg.screenshot({path:'m_pick.png'});
await pg.click('#pickGo');await pg.waitForTimeout(300);
console.log('prolog cut len',await pg.evaluate(()=>cut&&cut.list.length));
await pg.click('#cutSkip');await pg.waitForTimeout(300);
for(let d=0;d<5;d++){
  // 17:55 Müdürü saati durdurabilir; sabit 330 sn yetmeyebilir → gün bitene kadar (en çok 4×) simüle et
  let r=await sim(330);for(let k=0;k<3&&!r.over;k++)r=await sim(330);console.log('day',d,JSON.stringify(r),await pg.evaluate(()=>JSON.stringify({day:SV.day,gold:SV.gold,next:SV.next,tw:S.twist&&S.twist.id})));
  await pg.waitForTimeout(1200);
  const ev=await pg.evaluate(()=>cut&&cut.list.map(c=>c.sc).join(','));console.log(' evening',ev);
  if(d===0||d===4){await pg.evaluate(()=>{cut.i=5;cutNext();});await pg.waitForTimeout(2500);await pg.screenshot({path:'m_twist'+d+'.png'});}
  await pg.evaluate(()=>cutEnd());await pg.waitForTimeout(300);
  if(d===0||d===4)await pg.screenshot({path:'m_over'+d+'.png'});
  console.log(' again:',await pg.textContent('#againBtn'),'|',await pg.textContent('#oText'));
  await pg.click('#againBtn');await pg.waitForTimeout(400);
  if(d<4){console.log(' morning',await pg.evaluate(()=>cut&&cut.list.map(c=>c.meta+' / '+(typeof c.t==='string'?c.t:'')).join(' || ')));if(d===0)await pg.screenshot({path:'m_morning.png'});await pg.evaluate(()=>cutEnd());await pg.waitForTimeout(200);}
}
await pg.waitForTimeout(2200);await pg.screenshot({path:'m_shop.png'});
console.log('shop visible',await pg.isVisible('#shop'),await pg.textContent('#shopCd'));
const buys=await pg.$$('.upg .buy:not([disabled])');console.log('buyable',buys.length);if(buys.length){await buys[0].click();await pg.waitForTimeout(200);}
console.log('after buy',await pg.evaluate(()=>JSON.stringify({gold:SV.gold,up:SV.up})));
await pg.evaluate(()=>{SV.gold+=2000;SV.up.reroll=2;SV.up.sigorta=2;save();renderShop();});await pg.screenshot({path:'m_shop2.png'});
await pg.click('#shopGo');await pg.waitForTimeout(300);console.log('monday cut',await pg.evaluate(()=>cut&&cut.list[0].meta));await pg.evaluate(()=>cutEnd());await pg.waitForTimeout(200);
console.log('run state',await pg.evaluate(()=>JSON.stringify({rerolls:S.rerolls,maxHp:S.p.maxHp,day:dayIdx(),chip:document.getElementById('dayChip').textContent})));
// reroll test
await pg.evaluate(()=>{S.p.xp=S.p.xpNext;update(0.05);});await pg.waitForTimeout(400);
const before=await pg.evaluate(()=>[...document.querySelectorAll('#cards .nm')].map(x=>x.textContent).join('|'));
await pg.click('#rerollBtn');await pg.waitForTimeout(400);await pg.screenshot({path:'m_reroll.png'});
const after=await pg.evaluate(()=>[...document.querySelectorAll('#cards .nm')].map(x=>x.textContent).join('|'));console.log('reroll',before,'=>',after,await pg.evaluate(()=>S.rerolls));
await pg.evaluate(()=>choose(rollOptions()[0]));
// lose path
await sim(60);await pg.evaluate(()=>{S.killer='yalaka';endGame(false);});await pg.waitForTimeout(1300);await pg.screenshot({path:'m_lose.png'});
console.log(' lose again:',await pg.textContent('#againBtn'),await pg.evaluate(()=>JSON.stringify({day:SV.day,fesih:SV.fesih,gold:SV.gold,earned:SV.earned})));
await pg.click('#menuBtn');await pg.waitForTimeout(400);await pg.screenshot({path:'m_title1.png'});
console.log('ERR',JSON.stringify(errs.slice(0,8)));await b.close();})();
