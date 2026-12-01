// Karakter güç dengesi (docs/design/gdd.md "Güç dengesi"): bot × seed × stres, sessiz (--mute-audio, ?test).
// Bot düşmandan kaçar, yakın puanı toplar, terfi kartını seed'li rastgele seçer; K = alınan hasar çarpanı.
// Mesai gerçekten bitene kadar (G.over) koşar; 700 gerçek sn'de bitmeyen run "takılı" sayılır (denetim 2026-11-30:
// eski t<890 sınırı Son Dakika Müdürü kilidini görmüyordu; 600 → 700: tam mesai 600 sn sınırına takılıyordu, Bedo). Önce `npm run game:dev` (ya da OFIS_URL). Örnek: P=pinar,mahmut N=32 K=2.5 npm run game:balance
// OVR='{"pinar":{"hp":110}}' ile kayıt etmeden persona değeri denenir. NOMOM=1: momentum kapalı (karşılaştırma).
// AG=<gündem id> CU=<lanet id>: günün gündemi / mesai laneti (data/agenda.json; bilinmeyen id yok sayılır).
// ULTI=1 (varsayılan): bot ultiyi otomatik ulti kuralıyla kullanır (systems/ulti.ts autoDecide); ULTI=0 hiç basmaz.
// Timur (ULTI=1): ultisi dururken işler, yürürken otomatik kural asla basmaz. Bot ulti aktifken durur; hazırken
// boss görüşte ya da 90 px'te ≥12 düşman varken durup basar (Bedo B ölçümü, docs/design/ulti-and-choices.md §8).
// QUICK=0|1: koşu başında of_quick yazar (0 = tam mesai 10 dk, 1 = kısa 5 dk); yoksa oyunun varsayılanı (kısa).
// Her koşu of_mute=1 ile başlar (ses yok).
// MODE=overtime (docs/design/overtime-mode.md §9): Fazla Mesai. ENTRY=title (başlıktan, yeni build) | stay (1. hafta
// Cuma'sını oyna, kazanınca "Kal"). Bot eve hiç gitmez, nefeste lanet adaylarından seed'li rastgele seçer; koşu 24:00'e
// ya da ölüme kadar (koşul + üst sınır OT_LIMIT gerçek sn). Çıktı: ulaşılan saat dağılımı, ölüm saati, saat başı süre,
// boss TTK, seçilen lanetler, 24:00 oranı. STAY_NIGHT=1: 24:00'te Sabahla (09:00'a kadar; Sabahçı oranı).
// CH=listen|a|b|cut|rand: diyalog seçimi (systems/choices.ts; onay beklerken de zorla açık): ara sahne anında seçim
// uygulanır (rand: seed + sahne ile tohumlu). Yoksa seçim yok (bugünkü oyun gibi).
// Çıktı: ulti (run başı kullanım), ultiBoss (ultiden gelen boss hasarı / toplam boss hasarı; hedef ≤ %12).
// Kart tablosu (R1): kart başı teklif (kaç terfide göründü) / seçim (bot seçti) / seçim oranı / run başı teklif;
// sonunda K başına evrim görme (teklif edilen run) ve evrim alma oranı. Sayım bot tarafında (G.options), oyun kodu yok.
import { chromium } from 'playwright';
const URL = process.env.OFIS_URL || 'http://localhost:5173';
const PERSONAS = (process.env.P || 'pinar,mahmut,ibo,serkan').split(',');
const SEEDS = +(process.env.N || 8);
const STRESS = (process.env.K || '1,2.5').split(',').map(Number);
const FIGHT = !!process.env.FIGHT;
const OVR = process.env.OVR ? JSON.parse(process.env.OVR) : null; // persona istatistik denemesi
const AG = process.env.AG || null,
  CU = process.env.CU || null;
const ULTI = process.env.ULTI !== '0';
const CH = process.env.CH || null;
const QUICK = process.env.QUICK === '0' || process.env.QUICK === '1' ? process.env.QUICK : null;
const NIGHT = process.env.STAY_NIGHT === '1'; // 24:00 kararında Sabahla (yoksa Eve git = 24:00 zaferi)
const OTM = process.env.MODE === 'overtime',
  ENTRY = process.env.ENTRY === 'stay' ? 'stay' : 'title';
/** fazla mesai gerçek süre üst sınırı (sn; stay'de günün süresi dahil) */
const OT_LIMIT = 2400;
/** gerçek süre sınırı (sn): tam mesai ~600 sn sürer */
const LIMIT = 700;
const b = await chromium.launch({ args: ['--mute-audio'] });
const pg = await b.newPage({ viewport: { width: 393, height: 852 } });
const errs = [];
pg.on('pageerror', (e) => errs.push(e.message));
await pg.goto(URL + (process.env.NOMOM ? '/?test&nomom' : '/?test'));
await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 20000 });
const res = [];
for (const K of STRESS)
  for (const persona of PERSONAS)
    for (let seed = 1; seed <= SEEDS; seed++) {
      await pg.evaluate(
        ([q, stay]) => {
          localStorage.clear();
          localStorage.setItem('of_mute', '1');
          if (q !== null) localStorage.setItem('of_quick', q);
          // ENTRY=stay: 1. hafta Cuma'sı, kilit açık (Kal kartı çıkar)
          if (stay)
            localStorage.setItem(
              'of_save_phaser_v1',
              JSON.stringify({
                seenTut: true,
                seenProlog: true,
                day: 4,
                runs: 4,
                wins: 4,
                earned: 240,
                ot: { open: true },
              }),
            );
        },
        [QUICK, OTM && ENTRY === 'stay'],
      );
      await pg.reload();
      await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 20000 });
      await pg.evaluate(
        ([persona, seed, OVR, agenda, curse, ot]) => {
          if (OVR?.[persona]) Object.assign(window.__ofisData.PERSONA[persona], OVR[persona]);
          window.__ofis.scene
            .getScene('Title')
            .scene.start('Game', { persona, seed, manual: true, agenda, curse, ot: ot || undefined });
        },
        [persona, seed, OVR, AG, CU, OTM && ENTRY === 'title' ? 'title' : null],
      );
      await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
      const r = await pg.evaluate(
        ([K, seed, FIGHT, ULTI, LIMIT, CH, persona, OTM, ENTRY, NIGHT]) => {
          const G = window.__ofis.scene.getScene('Game'),
            p = G.p,
            dt = 1 / 20;
          // diyalog seçimi: ara sahne (mid) anında, olay eyleminden önce (systems/choices-fx.ts botChoose)
          if (CH && window.__ofisChoices) {
            const PICK = ['listen', 'a', 'b', 'cut'],
              oe = G.runEvent.bind(G);
            G.runEvent = (ev) => {
              if (ev.mid) {
                const h = [...ev.mid].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, seed * 7919);
                window.__ofisChoices.botChoose(G, ev.mid, CH === 'rand' ? PICK[h % 4] : CH);
              }
              return oe(ev);
            };
          }
          G.ultiAuto = ULTI; // otomatik ulti kuralı (Ayarlar'dakiyle aynı)
          const orig = G.recompute.bind(G);
          G.recompute = () => {
            orig();
            G.p.dtk *= K;
          };
          G.recompute();
          // boss'a verilen hasar ve yenilen boss sayısı (Cenk: "Serkan'la hiçbir boss'u kesemedim")
          let bossDmg = 0;
          const oh = G.hit.bind(G);
          G.hit = (e, ...a) => {
            const h = e.hp;
            oh(e, ...a);
            if (e.boss && !e.seg) bossDmg += Math.max(0, h - e.hp);
          };
          let s = seed * 9301 + 49297;
          const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
          let evoOffer = 0,
            evoTaken = 0,
            perkPick = 0,
            picks = 0;
          const cards = {}; // kart anahtarı → [teklif, seçim]
          const key = (x) => (x.kind === 'heal' ? `heal:${x.amt}` : `${x.kind}:${x.id}`);
          let hurt = 0,
            minHp = 1,
            f = 0,
            lastHp = p.hp;
          // fazla mesai ölçümü: saat başı süre (sn), boss süresi, seçilen lanetler, gün kazanıldı mı (stay)
          const ot = { hourAt: [0], bossAt: {}, bossSecs: {}, curses: [], dayWin: false, lastHour: 1 };
          for (; f < LIMIT / dt; f++) {
            if (G.over) {
              // ENTRY=stay: gün kazanıldı → "Kal" (kart beklenmez)
              if (OTM && ENTRY === 'stay' && !G.ot && G.t >= 900) {
                ot.dayWin = true;
                ot.hourAt = [f * dt];
                G.otStay();
                lastHp = p.hp;
                continue;
              }
              break;
            }
            if (G.ot) {
              const R = G.ot.run;
              if (R.phase === 'breather' && R.final && !NIGHT) {
                G.otGoHome(); // 24:00: Eve git (zafer)
                continue;
              }
              if (R.phase === 'breather') {
                const c = G.ot.offer.length ? G.ot.offer[Math.floor(rnd() * G.ot.offer.length)] : null;
                if (c) ot.curses.push(c);
                G.otPick(c);
                continue;
              }
              if (R.hour !== ot.lastHour) {
                ot.hourAt.push(f * dt);
                ot.lastHour = R.hour;
              }
              if (R.phase === 'boss' && ot.bossAt[R.hour] == null) ot.bossAt[R.hour] = f * dt;
              if (R.phase !== 'boss' && ot.bossAt[R.hour] != null && ot.bossSecs[R.hour] == null)
                ot.bossSecs[R.hour] = Math.round(f * dt - ot.bossAt[R.hour]);
            }
            if (G.choosing) {
              const o = G.options[Math.floor(rnd() * G.options.length)];
              if (G.options.some((x) => x.kind === 'evo')) evoOffer++;
              if (o.kind === 'evo') evoTaken++;
              if (o.kind === 'perk') perkPick++;
              for (const x of G.options) (cards[key(x)] ??= [0, 0])[0]++;
              cards[key(o)][1]++;
              picks++;
              G.choose(o);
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
              // FIGHT=1: boss'tan kaçmaz, 70 px'e kadar yaklaşıp etrafında dolanır (oyuncu gibi dövüşür)
              const near = FIGHT && e.boss ? 45 : 110;
              if (d2 < near * near) {
                const w = (e.boss && !FIGHT ? 3 : 1) / Math.max(40, d2);
                vx += dx * w;
                vy += dy * w;
              }
            }
            const bo = FIGHT && G.bosses.find((b) => !b.dead && !b.seg);
            if (bo) {
              const dx = bo.x - p.x,
                dy = bo.y - p.y,
                d = Math.hypot(dx, dy);
              if (d > 70) {
                vx += (dx / d) * 0.01;
                vy += (dy / d) * 0.01;
              } else {
                vx += (-dy / d) * 0.006;
                vy += (dx / d) * 0.006;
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
            // Timur dur-bas: ulti aktifken dur; hazırken boss görüşte (≤ 220 px) ya da 90 px'te ≥ 12 düşman → dur + bas
            const U = G.ultiBar;
            if (ULTI && persona === 'timur' && U) {
              if (U.active > 0) G.joy = null;
              else if (U.ready) {
                let crowd = 0;
                for (const e of G.en) if (!e.dead && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 90 * 90) crowd++;
                const boss = G.bosses.some(
                  (b) => !b.dead && !b.seg && (b.x - p.x) ** 2 + (b.y - p.y) ** 2 < 220 * 220,
                );
                if (boss || crowd >= 12) {
                  G.joy = null; // bu adım durur (hız < 5 px/sn): ulti dünya ×0,1 ile başlar
                  if (G.canPressUlti()) G.fireUlti();
                }
              }
            }
            G.step(dt);
            if (p.hp < lastHp) hurt += lastHp - p.hp;
            lastHp = p.hp;
            minHp = Math.min(minHp, p.hp / p.maxHp);
          }
          const bossSeen = G.bosses.filter((b) => !b.seg).length,
            bossDead = G.bosses.filter((b) => !b.seg && b.dead).length;
          const R = G.ot?.run;
          return {
            ot: R
              ? {
                  min: R.clockMin(),
                  hour: R.hour,
                  how: R.phase,
                  hoursDone: R.hoursDone,
                  hourAt: ot.hourAt,
                  end: f * dt,
                  bossSecs: ot.bossSecs,
                  curses: ot.curses,
                  dayWin: ot.dayWin,
                  stalls: R.stalls,
                }
              : { dayWin: ot.dayWin, min: -1 },
            bossDmg: Math.round(bossDmg),
            bossSeen,
            bossDead,
            win: G.over && G.t >= 900,
            stuck: !G.over,
            secs: Math.round(f * dt),
            t: Math.round(G.t),
            kills: p.kills,
            lv: p.level,
            hurt: Math.round(hurt),
            minHp: +minHp.toFixed(2),
            revUsed: p.revive,
            evo: evoTaken,
            evoOffer: evoOffer > 0,
            perkShare: picks ? perkPick / picks : 0,
            ulti: G.ultiBar?.used ?? 0,
            ultiBossDmg: Math.round(G.ultiBar?.bossDmg ?? 0),
            cards,
          };
        },
        [K, seed, FIGHT, ULTI, OTM ? OT_LIMIT : LIMIT, CH, persona, OTM, ENTRY, NIGHT],
      );
      res.push({ K, persona, seed, ...r });
    }
await b.close();
if (OTM) {
  // Fazla Mesai raporu (§9 hedef bantları)
  const hh = (m) =>
    m === 360
      ? '24:00'
      : `${String((18 + Math.floor(m / 60)) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const pct = (xs, q) => [...xs].sort((x, y) => x - y)[Math.min(xs.length - 1, Math.floor(q * xs.length))];
  const by = {};
  for (const r of res) (by[`${r.K} ${r.persona}`] ??= []).push(r);
  const all = res.filter((r) => r.ot.min >= 0);
  for (const [k, rs] of Object.entries(by)) {
    const ok = rs.filter((r) => r.ot.min >= 0),
      mins = ok.map((r) => r.ot.min);
    console.log(
      k.padEnd(12),
      `${ENTRY}`,
      'gün',
      ENTRY === 'stay' ? `${rs.filter((r) => r.ot.dayWin).length}/${rs.length}` : '-',
      'saat(med/p25/p75)',
      mins.length ? `${hh(pct(mins, 0.5))}/${hh(pct(mins, 0.25))}/${hh(pct(mins, 0.75))}` : '-',
      '24:00',
      `${ok.filter((r) => r.ot.how === 'won' || r.ot.min >= 360).length}/${ok.length}`,
      'Sabahçı',
      `${ok.filter((r) => r.ot.how === 'dawn').length}/${ok.length}`,
      'takılı',
      ok.filter((r) => !['won', 'dead', 'dawn'].includes(r.ot.how)).length,
    );
  }
  const deaths = {},
    dur = {},
    ttk = {},
    cur = {};
  for (const r of all) {
    if (r.ot.how === 'dead') deaths[r.ot.hour] = (deaths[r.ot.hour] ?? 0) + 1;
    const H = [...r.ot.hourAt, r.ot.end];
    for (let i = 0; i + 1 < H.length && i < r.ot.hoursDone; i++) (dur[i + 1] ??= []).push(H[i + 1] - H[i]);
    for (const [h, s] of Object.entries(r.ot.bossSecs)) (ttk[h] ??= []).push(s);
    for (const c of r.ot.curses) cur[c] = (cur[c] ?? 0) + 1;
  }
  const nd = Object.values(deaths).reduce((a, b) => a + b, 0);
  console.log(
    'ölüm saati',
    Object.entries(deaths)
      .map(([h, n]) => `s${h} ${n} (%${Math.round((100 * n) / nd)})`)
      .join(' · ') || '-',
  );
  console.log(
    'saat süresi med (sn)',
    Object.entries(dur)
      .map(([h, xs]) => `s${h} ${Math.round(pct(xs, 0.5))}`)
      .join(' · '),
  );
  console.log(
    'boss TTK med (sn)',
    Object.entries(ttk)
      .map(([h, xs]) => `s${h} ${pct(xs, 0.5)}`)
      .join(' · '),
  );
  console.log(
    'lanet',
    JSON.stringify(cur),
    'takviye/koşu',
    (all.reduce((a, r) => a + (r.ot.stalls ?? 0), 0) / Math.max(1, all.length)).toFixed(1),
  );
  console.log('ERR', errs);
  process.exit(0);
}
const agg = {};
for (const r of res) {
  const k = r.K + ' ' + r.persona;
  const a = (agg[k] ??= {
    n: 0,
    win: 0,
    stuck: 0,
    secs: [],
    evo: 0,
    evoRun: 0,
    evoOff: 0,
    perk: 0,
    t: 0,
    kills: 0,
    lv: 0,
    hurt: 0,
    minHp: 0,
    bd: 0,
    bs: 0,
    bk: 0,
    ul: 0,
    ub: 0,
  });
  a.ul += r.ulti;
  a.ub += r.ultiBossDmg;
  a.bd += r.bossDmg;
  a.bs += r.bossSeen;
  a.bk += r.bossDead;
  a.n++;
  a.win += r.win ? 1 : 0;
  a.stuck += r.stuck ? 1 : 0;
  a.evo += r.evo;
  a.evoRun += r.evo > 0 ? 1 : 0;
  a.evoOff += r.evoOffer ? 1 : 0;
  a.perk += r.perkShare;
  a.secs.push(r.secs);
  a.t += r.t;
  a.kills += r.kills;
  a.lv += r.lv;
  a.hurt += r.hurt;
  a.minHp += r.minHp;
}
const pct = (xs, q) => [...xs].sort((x, y) => x - y)[Math.min(xs.length - 1, Math.floor(q * xs.length))];
for (const [k, a] of Object.entries(agg))
  console.log(
    k.padEnd(12),
    'win',
    `${a.win}/${a.n}`,
    'takılı',
    a.stuck,
    'süre(med/p90)',
    `${pct(a.secs, 0.5)}/${pct(a.secs, 0.9)}`,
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
    'boss',
    `${a.bk}/${a.bs}`,
    'bossHasar',
    Math.round(a.bd / a.n),
    'evrim(run/teklif)',
    `${a.evoRun}/${a.evoOff}`,
    'özelKart',
    `%${Math.round((100 * a.perk) / a.n)}`,
    'ulti',
    (a.ul / a.n).toFixed(1),
    'ultiBoss',
    `%${a.bd + a.ub ? Math.round((100 * a.ub) / (a.bd + a.ub)) : 0}`,
  );
// kart başı teklif/seçim (tüm persona ve K birlikte; seed'li rastgele seçen bot)
const cardAgg = {};
for (const r of res)
  for (const [c, [o, s]] of Object.entries(r.cards)) {
    const a = (cardAgg[c] ??= [0, 0, 0]);
    a[0] += o;
    a[1] += s;
    a[2]++;
  }
console.log('\nkart'.padEnd(26), 'teklif', 'seçim', 'seçim%', 'teklif/run', 'run%');
for (const [c, [o, s, rn]] of Object.entries(cardAgg).sort((x, y) => y[1][0] - x[1][0]))
  console.log(
    c.padEnd(25),
    String(o).padStart(6),
    String(s).padStart(5),
    `%${Math.round((100 * s) / o)}`.padStart(6),
    (o / res.length).toFixed(2).padStart(10),
    `%${Math.round((100 * rn) / res.length)}`.padStart(5),
  );
const kinds = {};
for (const [c, [o, s]] of Object.entries(cardAgg)) {
  const k = (kinds[c.split(':')[0]] ??= [0, 0]);
  k[0] += o;
  k[1] += s;
}
console.log(
  'tür',
  Object.entries(kinds)
    .map(([k, [o, s]]) => `${k} ${s}/${o}`)
    .join(' · '),
);
for (const K of STRESS) {
  const rs = res.filter((r) => r.K === K),
    off = rs.filter((r) => r.evoOffer).length,
    tak = rs.filter((r) => r.evo > 0).length;
  console.log(
    `evrim K=${K}`,
    `gördü ${off}/${rs.length} (%${Math.round((100 * off) / rs.length)})`,
    `aldı ${tak}/${rs.length} (%${Math.round((100 * tak) / rs.length)})`,
  );
}
console.log('ERR', errs);
