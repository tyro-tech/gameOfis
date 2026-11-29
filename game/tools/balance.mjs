// Karakter güç dengesi (docs/GDD.md "Güç dengesi"): bot × seed × stres, sessiz (--mute-audio, ?test).
// Bot düşmandan kaçar, yakın puanı toplar, terfi kartını seed'li rastgele seçer; K = alınan hasar çarpanı.
// Önce `npm run game:dev` (ya da OFIS_URL). Örnek: P=pinar,mahmut N=32 K=2.5 npm run game:balance
// OVR='{"pinar":{"hp":110}}' ile kayıt etmeden persona değeri denenir.
import { chromium } from 'playwright';
const URL = process.env.OFIS_URL || 'http://localhost:5173';
const PERSONAS = (process.env.P || 'pinar,mahmut,ibo,serkan').split(',');
const SEEDS = +(process.env.N || 8);
const STRESS = (process.env.K || '1,2.5').split(',').map(Number);
const OVR = process.env.OVR ? JSON.parse(process.env.OVR) : null; // persona istatistik denemesi
const b = await chromium.launch({ args: ['--mute-audio'] });
const pg = await b.newPage({ viewport: { width: 393, height: 852 } });
const errs = [];
pg.on('pageerror', (e) => errs.push(e.message));
await pg.goto(URL + '/?test');
await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 20000 });
const res = [];
for (const K of STRESS)
  for (const persona of PERSONAS)
    for (let seed = 1; seed <= SEEDS; seed++) {
      await pg.evaluate(() => localStorage.clear());
      await pg.reload();
      await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 20000 });
      await pg.evaluate(
        ([persona, seed, OVR]) => {
          if (OVR?.[persona]) Object.assign(window.__ofisData.PERSONA[persona], OVR[persona]);
          window.__ofis.scene.getScene('Title').scene.start('Game', { persona, seed, manual: true });
        },
        [persona, seed, OVR],
      );
      await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
      const r = await pg.evaluate(
        ([K, seed]) => {
          const G = window.__ofis.scene.getScene('Game'),
            p = G.p,
            dt = 1 / 20;
          const orig = G.recompute.bind(G);
          G.recompute = () => {
            orig();
            G.p.dtk *= K;
          };
          G.recompute();
          let s = seed * 9301 + 49297;
          const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
          let hurt = 0,
            minHp = 1,
            f = 0,
            lastHp = p.hp;
          for (; f < 60000 && !G.over && G.t < 890; f++) {
            if (G.choosing) {
              G.choose(G.options[Math.floor(rnd() * G.options.length)]);
              continue;
            }
            // kaçış: 110 px içindeki düşmanlardan itme, yoksa en yakın puana git, hafif merkeze dönüş
            let vx = 0,
              vy = 0;
            for (const e of G.en) {
              if (e.dead) continue;
              const dx = p.x - e.x,
                dy = p.y - e.y,
                d2 = dx * dx + dy * dy;
              if (d2 < 110 * 110) {
                const w = (e.boss ? 3 : 1) / Math.max(40, d2);
                vx += dx * w;
                vy += dy * w;
              }
            }
            if (Math.hypot(vx, vy) < 0.004) {
              let best = null,
                bd = 1e9;
              for (const g of G.gems) {
                if (g.got) continue;
                const d = Math.hypot(g.x - p.x, g.y - p.y);
                if (d < bd) {
                  bd = d;
                  best = g;
                }
              }
              if (best && bd < 160) {
                vx = best.x - p.x;
                vy = best.y - p.y;
              }
            }
            vx += -p.x * 0.0004;
            vy += -p.y * 0.0004;
            const L = Math.hypot(vx, vy) || 1;
            G.joy = { ox: 0, oy: 0, x: (vx / L) * 44, y: (vy / L) * 44 };
            G.step(dt);
            if (p.hp < lastHp) hurt += lastHp - p.hp;
            lastHp = p.hp;
            minHp = Math.min(minHp, p.hp / p.maxHp);
          }
          return {
            win: G.t >= 890 && !G.over,
            t: Math.round(G.t),
            kills: p.kills,
            lv: p.level,
            hurt: Math.round(hurt),
            minHp: +minHp.toFixed(2),
            revUsed: p.revive,
          };
        },
        [K, seed],
      );
      res.push({ K, persona, seed, ...r });
    }
await b.close();
const agg = {};
for (const r of res) {
  const k = r.K + ' ' + r.persona;
  const a = (agg[k] ??= { n: 0, win: 0, t: 0, kills: 0, lv: 0, hurt: 0, minHp: 0 });
  a.n++;
  a.win += r.win ? 1 : 0;
  a.t += r.t;
  a.kills += r.kills;
  a.lv += r.lv;
  a.hurt += r.hurt;
  a.minHp += r.minHp;
}
for (const [k, a] of Object.entries(agg))
  console.log(
    k.padEnd(12),
    'win',
    `${a.win}/${a.n}`,
    'saat',
    Math.round(a.t / a.n),
    'kill',
    Math.round(a.kills / a.n),
    'sv',
    (a.lv / a.n).toFixed(1),
    'hasar',
    Math.round(a.hurt / a.n),
    'minCan',
    (a.minHp / a.n).toFixed(2),
  );
console.log('ERR', errs);
